// bun tools/og.js            draw every share image that is stale (docs/SEO.md), drop the old files
// bun tools/og.js --check    say what is stale and exit 1; draws nothing
// bun tools/og.js --all      draw everything again
// bun tools/og.js --only mon-025,home-025 --out /tmp/cards    draw a few into a folder, to look at
//                                          (--png keeps each picture as drawn beside it)
//
// The pictures are drawn from the game's 3D models, which needs WebGL: Bun opens a headless
// browser view (Bun.WebView: the system's WebKit on macOS, no browser to install), the page
// tools/og-page.js draws each picture and hands it back over a local port that closes at the end.
// The results are committed under public/, so the build on Vercel needs no browser.
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { JPEG, WEBP, manifestPath, readManifest, root, staleImages, wanted } from './og-fingerprint.js';

const args = process.argv.slice(2),
  flag = (name) => args.includes(name),
  value = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const only = value('--only')?.split(','),
  preview = value('--out');
const want = wanted(),
  manifest = readManifest();
const stale = staleImages(manifest, want);
if (flag('--check')) {
  if (!stale.length) console.log('Share images are fresh.');
  else {
    for (const s of stale.slice(0, 20)) console.log(`stale (${s.why}): ${s.kind} ${s.key}`);
    console.log(`${stale.length} share image${stale.length === 1 ? ' is' : 's are'} stale. Run: bun run og`);
    process.exitCode = 1;
  }
  process.exit();
}

const outDir = preview ? path.resolve(preview) : path.join(root, 'public');
const pick = (kind, key) => (only ? only.includes(key) : flag('--all') || stale.some((s) => s.kind === kind && s.key === key));
const svg = readFileSync(path.join(root, 'public/fieldmark.svg'), 'utf8');
const jobs = [
  ...Object.entries(want.cards).filter(([key]) => pick('cards', key)).map(([key, e]) => ({ kind: 'card', key: `cards/${key}`, file: e.file, card: e.card })),
  ...Object.entries(want.portraits).filter(([key]) => pick('portraits', key)).map(([key, e]) => ({ kind: 'portrait', key: `portraits/${key}`, file: e.file, thumb: e.thumb, species: e.species })),
  ...Object.entries(want.icons).filter(([key]) => pick('icons', key)).map(([key, e]) => ({ kind: 'icon', key: `icons/${key}`, file: e.file, size: e.size, inset: e.inset, svg })),
];
if (!jobs.length) {
  console.log('Share images are fresh: nothing to draw.');
  process.exit();
}
if (typeof Bun.WebView !== 'function' || typeof Bun.Image !== 'function') throw new Error('This Bun has no Bun.WebView or Bun.Image: update Bun (1.4 or later) to draw the share images.');

const bundle = await Bun.build({ entrypoints: [path.join(root, 'tools/og-page.js')], target: 'browser', format: 'esm', minify: false, define: { __DEV__: 'false' } });
if (!bundle.success) throw new Error(bundle.logs.map(String).join('\n'));
const script = await bundle.outputs[0].text();
const written = new Set(),
  problems = [];
let finish;
const finished = new Promise((resolve) => (finish = resolve));
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/') return new Response('<!doctype html><meta charset="utf-8"><title>share images</title><script type="module" src="/page.js"></script>', { headers: { 'Content-Type': 'text/html' } });
    if (url.pathname === '/page.js') return new Response(script, { headers: { 'Content-Type': 'text/javascript' } });
    if (url.pathname === '/jobs') return Response.json(jobs);
    if (url.pathname === '/log') return problems.push(await request.text()), new Response('ok');
    if (url.pathname === '/done') return finish(JSON.parse(await request.text())), new Response('ok');
    const name = /^\/out\/((?:og|img\/mon|icons)\/[\w.-]+\.(?:jpg|webp|png))$/.exec(url.pathname)?.[1];
    if (request.method === 'PUT' && name) {
      const file = path.join(outDir, name),
        drawn = await request.arrayBuffer();
      mkdirSync(path.dirname(file), { recursive: true });
      if (preview && flag('--png')) writeFileSync(`${file}.png`, new Uint8Array(drawn)); // as drawn, to try an encoding on
      // The page hands over PNG; the tool encodes it for its name. An icon stays as drawn.
      writeFileSync(file, name.endsWith('.jpg') ? await new Bun.Image(drawn).jpeg(JPEG).bytes() : name.endsWith('.webp') ? await new Bun.Image(drawn).webp(WEBP).bytes() : new Uint8Array(drawn));
      written.add(name);
      return new Response('ok');
    }
    return new Response('Not found', { status: 404 });
  },
});
const started = performance.now();
const view = new Bun.WebView({ width: 1280, height: 720 });
let done;
try {
  await view.navigate(server.url.href);
  // The page's module may still be on its way when navigate() returns.
  for (let i = 0; i < 200 && !(await view.evaluate('typeof window.ogRun === "function"')); i++) await Bun.sleep(50);
  view.evaluate('window.ogRun().catch((e) => fetch("/log", { method: "POST", body: String(e && e.stack || e) }).then(() => fetch("/done", { method: "POST", body: "[]" })))');
  let alarm;
  done = await Promise.race([finished, new Promise((resolve) => (alarm = setTimeout(resolve, 600000, null)))]);
  clearTimeout(alarm);
} finally {
  view.close();
  server.stop(true);
}
if (!done) throw new Error('The browser view did not finish in ten minutes.');
for (const problem of problems) console.error(problem);
const ok = new Set(done);
if (!preview) {
  for (const job of jobs) {
    if (!ok.has(job.key)) continue;
    const [kind, ...rest] = job.key.split('/'),
      key = rest.join('/'),
      entry = want[kind][key];
    manifest[kind] ??= {};
    manifest[kind][key] = { fp: entry.fp, file: entry.file, ...(entry.thumb && { thumb: entry.thumb }) };
  }
  // Entries and files of things that no longer exist, and pictures a newer one replaced.
  for (const kind of ['cards', 'portraits', 'icons'])
    for (const key of Object.keys(manifest[kind] ?? {})) if (!want[kind][key]) delete manifest[kind][key];
  const kept = new Set(Object.values(manifest).flatMap((group) => Object.values(group).flatMap((e) => [e.file, e.thumb])));
  let pruned = 0;
  for (const dir of ['og', 'img/mon', 'icons'])
    for (const name of readdirSync(path.join(outDir, dir), { withFileTypes: true }))
      if (name.isFile() && /\.(jpg|webp|png)$/.test(name.name) && !kept.has(`${dir}/${name.name}`)) {
        unlinkSync(path.join(outDir, dir, name.name));
        pruned++;
      }
  const sorted = Object.fromEntries(['cards', 'portraits', 'icons'].map((kind) => [kind, Object.fromEntries(Object.entries(manifest[kind] ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)))]));
  writeFileSync(manifestPath, JSON.stringify(sorted, null, 1) + '\n');
  kept.delete(undefined);
  const total = [...kept].reduce((sum, file) => sum + statSync(path.join(outDir, file)).size, 0);
  console.log(`Drew ${ok.size} of ${jobs.length} in ${((performance.now() - started) / 1000).toFixed(1)} s, dropped ${pruned} old file${pruned === 1 ? '' : 's'}. ${kept.size} pictures, ${(total / 1e6).toFixed(1)} MB.`);
} else console.log(`Drew ${ok.size} of ${jobs.length} into ${outDir} in ${((performance.now() - started) / 1000).toFixed(1)} s.`);
if (ok.size !== jobs.length) {
  console.error(`${jobs.length - ok.size} picture${jobs.length - ok.size === 1 ? ' was' : 's were'} not drawn.`);
  process.exitCode = 1;
}
