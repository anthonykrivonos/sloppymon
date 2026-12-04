// The matched before/after portraits of the art pass (docs/ART-DIRECTION.md, "What counts as a
// visual pass"). One saved setup per character (tools/character-review-setups.js): the same
// camera, lens, pose, moment, light and exposure draw the baseline and the revision.
//
//   bun tools/character-review.js pikachu              draw the revision and the labelled sheet
//                                                      docs/screens/art-pikachu-before-after.jpg
//   bun tools/character-review.js pikachu --baseline   keep the working tree's picture as "before"
//   bun tools/character-review.js pikachu --baseline --rev 31f2734
//                                                      draw "before" from the models of a commit
//   bun tools/character-review.js pikachu --look back:yaw=3.3 --mood attack --at 0.2 --motion 2
//        --detail 0.6 --low --size 900x900             other pictures of the same setup, to look
//                                                      at (kept in .playtest/art/, not in the sheet)
//   bun tools/character-review.js all                  every character that has a baseline
//
// The stills are kept in .playtest/art/<id>/ (ignored by git); only the sheet is committed.
// Needs WebGL: Bun opens a headless browser view, as tools/og.js does.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setups } from './character-review-setups.js';
import { personName, speciesName, trainerClassName } from '../src/locales/names/index.js';

const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
const args = process.argv.slice(2),
  flag = (name) => args.includes(name),
  value = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const named = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] || '').match(/^--(rev|look|mood|at|motion|detail|size|time|uncast)$/));
const baseline = flag('--baseline'),
  rev = value('--rev'),
  look = value('--look'),
  [W, H] = (value('--size') || '880x880').split('x').map(Number);
const stills = (id) => path.join(root, '.playtest/art', id);
const ids = named.includes('all') ? Object.keys(setups).filter((id) => baseline || existsSync(path.join(stills(id), 'before-close.png'))) : named;
if (!ids.length) throw new Error('Name a character: ' + Object.keys(setups).join(', '));
for (const id of ids) if (!setups[id]) throw new Error(`No setup for "${id}".`);

// The name a player reads, not the stable ID.
const shown = (setup) => {
  if (setup.kind === 'creature') return speciesName(setup.name);
  try {
    return personName(setup.shown);
  } catch {
    return trainerClassName(setup.shown);
  }
};
// What to draw.
const jobs = [],
  sheets = [];
const variant = flag('--low') || value('--uncast') || flag('--no-shadow') || value('--detail') || value('--mood') || value('--motion') || value('--time') || look;
for (const id of ids) {
  const setup = setups[id],
    pose = { ...setup.pose };
  if (value('--mood')) Object.assign(pose, { mood: value('--mood'), moodAt: Number(value('--at') ?? 0.2) });
  if (value('--motion')) pose.motion = Number(value('--motion'));
  if (value('--time')) pose.time = Number(value('--time'));
  const base = { id, kind: setup.kind, name: setup.name, pose, day: setup.day, sun: setup.sun, place: setup.place, low: flag('--low'), noShadow: flag('--no-shadow'), uncast: value('--uncast')?.split(','), detail: Number(value('--detail')) || 0, w: W, h: H };
  if (variant) {
    // A look: a named view of the setup with some of its numbers changed.
    const [from, ...changes] = (look || 'full').split(':'),
      view = { ...(setup.views[from] || setup.views.full) };
    for (const change of changes.join(':').split(',').filter(Boolean)) {
      const [key, v] = change.split('=');
      view[key] = key === 'at' ? v.split('/').map(Number) : Number(v);
    }
    const tag = [look || 'full', value('--mood') && `${value('--mood')}${value('--at') ?? 0.2}`, value('--motion') && `m${value('--motion')}`, value('--time') && `t${value('--time')}`, value('--detail') && `d${value('--detail')}`, flag('--low') && 'low', flag('--no-shadow') && 'noshadow', value('--uncast') && `uncast-${value('--uncast')}`, baseline && 'before'].filter(Boolean).join('-').replace(/[^\w.-]+/g, '_');
    jobs.push({ ...base, view, file: `${id}/look-${tag}.png` });
    continue;
  }
  const side = baseline ? 'before' : 'after';
  for (const [name, view] of Object.entries(setup.views)) jobs.push({ ...base, view, file: `${id}/${side}-${name}.png` });
  if (!baseline && existsSync(path.join(stills(id), 'before-close.png')))
    sheets.push({
      id,
      file: `art-${id}-before-after.jpg`,
      labels: ['before', 'after'].map((side) => `${shown(setup)} · ${side}`),
      rows: Object.keys(setup.views).map((name) => [`/still/${id}/before-${name}.png`, `/still/${id}/after-${name}.png`]),
    });
}

// The page, built from the working tree or, for a baseline of a commit, from that commit's src/.
let entry = path.join(root, 'tools/character-review-page.js'),
  scratch = null;
if (rev) {
  if (!baseline) throw new Error('--rev belongs to --baseline.');
  scratch = mkdtempSync(path.join(os.tmpdir(), 'sloppymon-art-'));
  const tar = Bun.spawnSync(['sh', '-c', `git -C "${root}" archive ${rev} src | tar -x -C "${scratch}"`]);
  if (tar.exitCode) throw new Error(`No src at ${rev}: ${tar.stderr}`);
  mkdirSync(path.join(scratch, 'tools'));
  cpSync(entry, path.join(scratch, 'tools/character-review-page.js'));
  symlinkSync(path.join(root, 'node_modules'), path.join(scratch, 'node_modules'));
  entry = path.join(scratch, 'tools/character-review-page.js');
}
let script;
try {
  const bundle = await Bun.build({ entrypoints: [entry], target: 'browser', format: 'esm', minify: false, define: { __DEV__: 'false' } });
  if (!bundle.success) throw new Error(bundle.logs.map(String).join('\n'));
  script = await bundle.outputs[0].text();
} finally {
  if (scratch) rmSync(scratch, { recursive: true, force: true });
}

const problems = [];
let finish;
const finished = new Promise((resolve) => (finish = resolve));
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/') return new Response('<!doctype html><meta charset="utf-8"><title>character review</title><script type="module" src="/page.js"></script>', { headers: { 'Content-Type': 'text/html' } });
    if (url.pathname === '/page.js') return new Response(script, { headers: { 'Content-Type': 'text/javascript' } });
    if (url.pathname === '/jobs') return Response.json({ jobs, sheets });
    if (url.pathname === '/log') return problems.push(await request.text()), new Response('ok');
    if (url.pathname === '/done') return finish(JSON.parse(await request.text())), new Response('ok');
    const still = /^\/(?:out|still)\/([\w-]+\/[\w.-]+\.png)$/.exec(decodeURIComponent(url.pathname))?.[1];
    if (still && request.method === 'PUT') {
      const file = path.join(root, '.playtest/art', still);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, new Uint8Array(await request.arrayBuffer()));
      return new Response('ok');
    }
    if (still) return new Response(readFileSync(path.join(root, '.playtest/art', still)), { headers: { 'Content-Type': 'image/png' } });
    const sheet = /^\/sheet\/(art-[\w-]+-before-after\.jpg)$/.exec(decodeURIComponent(url.pathname))?.[1];
    if (sheet && request.method === 'PUT') {
      writeFileSync(path.join(root, 'docs/screens', sheet), new Uint8Array(await request.arrayBuffer()));
      return new Response('ok');
    }
    return new Response('Not found', { status: 404 });
  },
});
const view = new Bun.WebView({ width: 1280, height: 720 });
let done;
try {
  await view.navigate(server.url.href);
  for (let i = 0; i < 200 && !(await view.evaluate('typeof window.reviewRun === "function"')); i++) await Bun.sleep(50);
  view.evaluate('window.reviewRun().catch((e) => fetch("/log", { method: "POST", body: String(e && e.stack || e) }).then(() => fetch("/done", { method: "POST", body: "[]" })))');
  let alarm;
  done = await Promise.race([finished, new Promise((resolve) => (alarm = setTimeout(resolve, 600000, null)))]);
  clearTimeout(alarm);
} finally {
  view.close();
  server.stop(true);
}
if (!done) throw new Error('The browser view did not finish in ten minutes.');
for (const problem of problems) console.error(problem);
for (const r of done) console.log(`.playtest/art/${r.file}  ${r.calls} draw calls, ${r.triangles} triangles, ${r.ms.toFixed(1)} ms, sun ${r.sun.toFixed(2)} at ${r.height.toFixed(2)} rad up`);
for (const sheet of sheets) console.log(`docs/screens/${sheet.file}`);
if (problems.length) process.exitCode = 1;
