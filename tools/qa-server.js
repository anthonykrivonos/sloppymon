// Runs on a separate origin so a test can never overwrite the normal game's save.
import path from 'node:path';
import { mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from './build.js';
import {
  BADGES,
  LEAGUE,
  createGame,
  createMonster,
  encounter,
  interact,
  serialize,
} from '../src/core/game.js';
import { buildings, towns } from '../src/atlas.js';
import { expeditionRoom } from '../src/expeditions.js';
const root = fileURLToPath(new URL('../', import.meta.url));
// QA_PORT moves the review server, so that two checkouts can be reviewed side by side.
// QA_NO_BUILD=1 serves the dist/ that is there: the model sheet does not need a new one.
const port = Number(process.env.QA_PORT) || 4174;
if (port === 4173) throw new Error('Port 4173 is the game with the real save; use another.');
if (!process.env.QA_NO_BUILD) await build();
// The review pages import the game's own modules, so each gets a small bundle that stays in memory.
async function bundle(file) {
  const result = await Bun.build({
    entrypoints: [path.join(root, 'tools', file)],
    target: 'browser',
    format: 'esm',
    minify: true,
  });
  if (!result.success) throw new Error(result.logs.map(String).join('\n'));
  return result.outputs[0].text();
}
const bundles = {
  '/qa-center.js': 'qa-center.js',
  '/models.js': 'models.js',
  '/tour.js': 'tour.js',
  '/qa.js': 'qa.js',
  '/wild-trail.js': 'wild-trail.js',
  '/aura-review.js': 'aura-review.js',
  '/stream-layout.js': 'stream-layout.js',
  '/card-review.js': 'card-review.js',
  '/menu-review.js': 'menu-review.js',
  '/audio-levels.js': 'audio-levels.js',
};
await Promise.all(Object.values(bundles).map(bundle)); // fail at start, not on first use
const pages = {
  '/': 'qa.html',
  '/tour': 'tour.html',
  '/center-scene': 'qa-center.html',
  '/models': 'models.html',
  '/music': 'qa-music.html',
  '/wild-trail': 'wild-trail.html',
  '/aura': 'aura-review.html',
  '/stream-layout': 'stream-layout.html',
  '/card': 'card-review.html',
  '/menus': 'menu-review.html',
  '/levels': 'audio-levels.html',
};
const shots = path.join(root, '.playtest/tour');

function baseGame() {
  const s = createGame();
  interact(s, 'mart');
  interact(s, 'oak');
  return s;
}
/** A save staged anywhere in Kanto, built only with the game's own rules. Used by the tour page.
 * x, z, facing, day (seconds on the day clock), badges (0–8), champion=1, league (0–4), level,
 * party=A,B,C, room=<building id>, battle=wild:<biome>:<species> | <interaction id>. */
function stagedSave(q) {
  const num = (key, fallback) => {
    const v = q.get(key);
    return v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : fallback;
  };
  const s = baseGame(),
    champion = q.get('champion') === '1',
    league = q.has('league');
  s.badges = BADGES.slice(
    0,
    champion || league ? BADGES.length : Math.max(0, Math.min(8, num('badges', 0))),
  );
  if (champion) {
    s.flags.leagueStep = LEAGUE.length;
    s.flags.champion = true;
  } else if (league)
    s.flags.leagueStep = Math.max(0, Math.min(LEAGUE.length - 1, num('league', 0)));
  const level = num('level', 12),
    party = (q.get('party') || 'Pikachu')
      .split(',')
      .slice(0, 6)
      .map((name) => createMonster(name, level))
      .filter(Boolean);
  s.party = party.length ? party : [createMonster('Pikachu', level)];
  for (const mon of s.party)
    for (const list of [s.dex.seen, s.dex.caught])
      if (!list.includes(mon.species)) list.push(mon.species);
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
  if (room && !buildings.some((b) => b.id === room) && !expeditionRoom(s, room))
    throw new Error(`Unknown or locked room "${room}"`);
  return {
    game: serialize(s),
    visited: towns.map((t) => t.id),
    day: num('day', 0),
    room: room || null,
    roomPos: room ? { x: num('rx', 0), z: num('rz', 2.2) } : null,
    floor: num('floor', 1),
    facing: num('facing', Math.PI),
  };
}
const server = Bun.serve({
  hostname: '127.0.0.1',
  port,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/replay.html') {
      const artifact = url.searchParams.has('standalone') ? 'SloppyMon.html' : 'index.html';
      const html = await Bun.file(path.join(root, 'dist', artifact)).text();
      return new Response(
        html.replace('</head>', '<script src="./qa-frame-clock.js"></script></head>'),
        { headers: { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' } },
      );
    }
    if (url.pathname === '/qa-frame-clock.js')
      return new Response(Bun.file(path.join(root, 'tools/qa-frame-clock.js')), {
        headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' },
      });
    if (pages[url.pathname])
      return new Response(Bun.file(path.join(root, 'tools', pages[url.pathname])));
    if (bundles[url.pathname])
      return new Response(await bundle(bundles[url.pathname]), {
        headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-cache' },
      });
    if (url.pathname === '/shots') return Response.json(await readdir(shots).catch(() => []));
    // The review pages hand their finished sheets back, to be read as files. Git ignores the folder.
    if (req.method === 'PUT' && /^\/shots\/[\w-]{1,60}\.(jpg|txt)$/.test(url.pathname)) {
      const data = await req.arrayBuffer();
      if (data.byteLength > 12_000_000) return new Response('Too large', { status: 413 });
      await mkdir(shots, { recursive: true });
      await Bun.write(path.join(shots, path.basename(url.pathname)), data);
      return new Response('saved');
    }
    if (url.pathname === '/fixtures/at') {
      try {
        return Response.json(stagedSave(url.searchParams));
      } catch (e) {
        return new Response(String(e.message || e), { status: 400 });
      }
    }
    if (url.pathname === '/fixtures/fossil') {
      const s = baseGame();
      s.player.x = 63.55;
      s.player.z = -89.6;
      return Response.json({
        game: serialize(s),
        visited: ['pallet', 'viridian', 'pewter', 'cinnabar'],
        day: 340,
      });
    }
    if (url.pathname === '/fixtures/brock') {
      const s = baseGame(),
        b = buildings.find((b) => b.id === 'gym-pewter');
      s.party.push(createMonster('Mankey', 12));
      s.party.reverse();
      s.dex.seen.push('Mankey');
      s.dex.caught.push('Mankey');
      s.player.x = b.door.x;
      s.player.z = b.door.z + 0.08;
      return Response.json({
        game: serialize(s),
        visited: ['pallet', 'viridian', 'pewter'],
        day: 240,
      });
    }
    if (!/^\/[\w.-]+$/.test(url.pathname)) return new Response('Not found', { status: 404 });
    const f = Bun.file(path.join(root, 'dist/' + url.pathname.slice(1)));
    return (await f.exists())
      ? new Response(f, { headers: { 'Cache-Control': 'no-cache' } })
      : new Response('Not found', { status: 404 });
  },
});
console.log(`Open ${server.url} for the interactive browser checks (separate test save).`);
console.log(`Visual review: ${server.url}tour (places and battles) and ${server.url}models.`);
