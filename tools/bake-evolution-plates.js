// Authoring only: recreate the original portraits from this source's own meshes. Run with a
// NEW output file, open the printed private URL, wait for Done, and then review the result.
import path from 'node:path';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { SPECIES } from '../src/core/content.js';
const out = process.argv[2];
if (!out || (await Bun.file(out).exists()))
  throw Error('Pass a new output .json path; earlier art is not overwritten.');
const names = [
  ...new Set(
    Object.values(SPECIES)
      .filter((x) => x.evolution)
      .flatMap((x) => [x.name, x.evolution.species]),
  ),
].sort();
const root = fileURLToPath(new URL('.', import.meta.url));
const bundle = await Bun.build({
  entrypoints: [path.join(root, 'evolution-camera.js')],
  target: 'browser',
  format: 'esm',
  minify: true,
});
if (!bundle.success) throw Error(bundle.logs.join('\n'));
const pics = {},
  server = Bun.serve({
    port: 0,
    hostname: '127.0.0.1',
    async fetch(req) {
      const u = new URL(req.url);
      if (u.pathname === '/' && req.method === 'GET')
        return new Response(
          '<!doctype html><meta charset=utf-8><title>Original Kanto plate bake</title><p>Preparing…</p><script type=module src=/camera.js></script>',
          { headers: { 'Content-Type': 'text/html' } },
        );
      if (u.pathname === '/camera.js')
        return new Response(bundle.outputs[0], { headers: { 'Content-Type': 'text/javascript' } });
      if (u.pathname === '/names') return Response.json(names);
      if (req.method === 'POST' && req.headers.get('origin') === server.url.origin) {
        if (u.pathname === '/plate') {
          const s = await req.json();
          if (
            !names.includes(s.name) ||
            pics[s.name] ||
            !/^UklGR[A-Za-z0-9+/=]+$/.test(s.webp) ||
            s.webp.length > 250000 ||
            ![...s.box, ...s.at].every(Number.isFinite)
          )
            return new Response('bad plate', { status: 400 });
          pics[s.name] = { box: s.box, at: s.at, webp: s.webp };
          return new Response('ok');
        }
        if (u.pathname === '/done' && names.every((n) => pics[n])) {
          await writeFile(
            out,
            JSON.stringify(Object.fromEntries(names.map((n) => [n, pics[n]]))) + '\n',
            { flag: 'wx' },
          );
          console.log(`Wrote ${names.length} original exposures to ${out}`);
          setTimeout(() => server.stop(true), 3000);
          return new Response('done');
        }
      }
      return new Response('Not found', { status: 404 });
    },
  });
console.log(server.url.href);
