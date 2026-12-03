// What the art costs in the game itself, and how it looks there: builds the game (the working
// tree, or the tree of a commit) into a scratch folder, opens it in a headless browser view,
// continues a staged save in the field and in fights, and reads `kantoBench()` and
// `kantoDiagnostics()` in each, at a desk size and at the thin-device size (the phone path).
//
//   bun tools/character-bench.js                     the working tree
//   bun tools/character-bench.js --rev 31f2734       a commit, to compare with
//   bun tools/character-bench.js --only field,fight  some scenes   --shots  keep each picture
//   bun tools/character-bench.js --scene 'name|x=2&z=70&party=Pikachu&battle=wild:route1:Pidgey'
//
// Pictures go to .playtest/art/bench/ (ignored by git). The figures are of this machine's
// headless WebKit: compare two runs of this tool with each other, not with a browser's numbers.
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BADGES, createGame, createMonster, encounter, interact, serialize } from '../src/core/game.js';
import { buildings, towns } from '../src/atlas.js';

const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
const args = process.argv.slice(2),
  flag = (name) => args.includes(name),
  value = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const rev = value('--rev'),
  label = rev || 'tree',
  only = value('--only')?.split(',');
const scenes = [
  // Route 1 by day, the partner at the player's heels, at the camera's own distance
  ['field', 'x=2&z=70&level=5&party=Pikachu&day=0'],
  // the partner on the player's side of a fight (seen from behind) against a bird
  ['fight', 'x=2&z=70&level=5&party=Pikachu&day=0&battle=wild:route1:Pidgey'],
  // and on the far side (seen from the front)
  ['fight-far', 'x=2&z=70&level=5&party=Rattata&day=0&battle=wild:forest:Pikachu'],
  // a leader and his room: people at a fight's distance
  ['gym', (({ x, z }) => `x=${x}&z=${z}&badges=0&level=14&party=Pikachu&battle=gym-pewter&room=gym-pewter`)(buildings.find((b) => b.id === 'gym-pewter').door)],
];
if (value('--scene')) {
  const [name, q] = value('--scene').split('|');
  scenes.length = 0;
  scenes.push([name, q]);
}
const sizes = [
  ['desk', 1920, 1080],
  ['phone', 390, 844],
];

// A save staged with the game's own rules, as the QA server's /fixtures/at stages one.
function stagedSave(q) {
  const num = (key, fallback) => (q.get(key) !== null && q.get(key) !== '' && Number.isFinite(Number(q.get(key))) ? Number(q.get(key)) : fallback);
  const s = createGame();
  interact(s, 'mart');
  interact(s, 'oak');
  s.badges = BADGES.slice(0, Math.max(0, Math.min(8, num('badges', 0))));
  const level = num('level', 12),
    party = (q.get('party') || 'Pikachu').split(',').slice(0, 6).map((name) => createMonster(name, level)).filter(Boolean);
  s.party = party.length ? party : [createMonster('Pikachu', level)];
  for (const mon of s.party) for (const list of [s.dex.seen, s.dex.caught]) if (!list.includes(mon.species)) list.push(mon.species);
  s.bag.balls = 20;
  s.bag.potions = 9;
  s.player.x = num('x', 0);
  s.player.z = num('z', 99);
  const battle = q.get('battle');
  if (battle) {
    const [kind, biome, species] = battle.split(':');
    const r = kind === 'wild' ? encounter(s, biome, () => 0.5, species) : interact(s, kind);
    if (!s.battle) throw new Error(`No battle for "${battle}": ${r.text}`);
  }
  const room = q.get('room');
  return { game: serialize(s), visited: towns.map((t) => t.id), day: num('day', 0), room: room || null, roomPos: room ? { x: num('rx', 0), z: num('rz', 2.2) } : null, floor: num('floor', 1), facing: num('facing', Math.PI) };
}

// Build into a scratch folder: never into dist/, which other work may be serving.
const scratch = mkdtempSync(path.join(os.tmpdir(), 'sloppymon-bench-'));
let out = path.join(scratch, 'out');
try {
  let tree = root;
  if (rev) {
    tree = path.join(scratch, 'tree');
    mkdirSync(tree);
    const tar = Bun.spawnSync(['sh', '-c', `git -C "${root}" archive ${rev} | tar -x -C "${tree}"`]);
    if (tar.exitCode) throw new Error(`No tree at ${rev}: ${tar.stderr}`);
    symlinkSync(path.join(root, 'node_modules'), path.join(tree, 'node_modules'));
  }
  const built = Bun.spawnSync(['bun', '-e', `import { build } from './tools/build.js'; await build(false, ${JSON.stringify(out)});`], { cwd: tree });
  if (built.exitCode) throw new Error(`The build failed: ${built.stderr}`);

  const shots = path.join(root, '.playtest/art/bench');
  mkdirSync(shots, { recursive: true });
  let current = null;
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname === '/stage') return new Response(`<!doctype html><meta charset="utf-8"><script>${current ? `localStorage.setItem('kanto.field.journey.v1', ${JSON.stringify(JSON.stringify(current))});` : `localStorage.removeItem('kanto.field.journey.v1');`}localStorage.setItem('kanto.field.preferences.v1', JSON.stringify({ mute: true, reduced: false }));document.title='staged';</script>`, { headers: { 'Content-Type': 'text/html' } });
      if (url.pathname.startsWith('/shot/') && request.method === 'PUT') {
        writeFileSync(path.join(shots, path.basename(url.pathname)), new Uint8Array(await request.arrayBuffer()));
        return new Response('ok');
      }
      // The same dice in every run, so that two builds are measured on the same scene.
      if (url.pathname === '/index.html')
        return new Response((await Bun.file(path.join(out, 'index.html')).text()).replace('<head>', '<head><script>{let s=20231;Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);}</script>'), { headers: { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' } });
      const file = Bun.file(path.join(out, url.pathname === '/' ? 'index.html' : url.pathname.slice(1)));
      return (await file.exists()) ? new Response(file, { headers: { 'Cache-Control': 'no-store' } }) : new Response('Not found', { status: 404 });
    },
  });
  const rows = [];
  for (const [size, width, height] of sizes) {
    for (const [name, q] of scenes) {
      if (only && !only.includes(name)) continue;
      current = q.startsWith('opening') ? null : stagedSave(new URLSearchParams(q));
      const view = new Bun.WebView({ width, height });
      const wait = async (expression, what, ms = 90000) => {
        const from = performance.now();
        while (!(await view.evaluate(expression))) {
          if (performance.now() - from > ms) throw new Error(`Timed out: ${what} (${name}, ${size})`);
          await Bun.sleep(60);
        }
      };
      try {
        await view.navigate(server.url.href + 'stage');
        await wait('document.title === "staged"', 'staging the save');
        await view.navigate(server.url.href + 'index.html');
        await wait('!!(window.kantoDiagnostics && kantoDiagnostics().ready && kantoDiagnostics().mode === "title")', 'the title screen');
        const opening = q.startsWith('opening');
        if (opening) {
          // the scene at the northern grass: the Professor, the rival and the player's first partner
          await view.evaluate('document.querySelector(\'[data-fu="prologue"]\').click()');
          await wait('!!document.querySelector(".pk-talk.pk-scene:not([hidden])")', 'the opening');
          for (let cut = Number(q.split('=')[1]) || 0; cut > 0; cut--) {
            await wait('document.querySelector(".pk-talk.pk-scene .pk-more")?.hidden === false', 'a cut of the opening');
            await view.evaluate('document.querySelector(".pk-talk.pk-scene .pk-more").click()');
          }
        } else {
          await view.evaluate('document.querySelector(\'[data-fu="continue"]\').click()');
          await wait('kantoDiagnostics().playing', 'continue');
        }
        const wantFight = q.includes('battle=');
        if (wantFight) await wait('kantoDiagnostics().mode === "battle"', 'the fight');
        // let the game draw the scene, then move the picture past the entrance of a fight
        await Bun.sleep(wantFight ? 5000 : 1500);
        if (!opening) await view.evaluate('kantoStep(0.5)');
        const runs = [];
        for (let i = 0; i < 9; i++) runs.push(await view.evaluate('kantoBench(40)'));
        runs.sort((a, b) => a - b);
        const d = JSON.parse(await view.evaluate('JSON.stringify((({ triangles, calls, mode, low }) => ({ triangles, calls, mode, low }))(kantoDiagnostics()))'));
        rows.push({ size, name, ms: runs[4], best: runs[0], ...d });
        if (flag('--shots')) {
          await view.evaluate(`(async () => { kantoStep(1 / 60); const c = document.querySelector('#world'); const b = await new Promise((r) => c.toBlob(r, 'image/png')); await fetch('/shot/${label}-${name}-${size}.png', { method: 'PUT', body: b }); document.title = 'shot'; })()`);
          await wait('document.title === "shot"', 'the picture');
        }
      } finally {
        view.close();
      }
    }
  }
  server.stop(true);
  console.log(`${label}`);
  for (const r of rows) console.log(`${r.size.padEnd(5)} ${r.name.padEnd(10)} ${String(r.ms).padStart(6)} ms a frame (best ${r.best})  ${r.calls} draw calls  ${Math.round(r.triangles / 1000)}k triangles  ${r.mode}`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
