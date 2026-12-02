// Private origin only. Never use the LAN server or a default game port. Production dist is served
// byte-for-byte, except test.html, which adds the project's opt-in frame clock to the document.
import path from 'node:path';
import { mkdir } from 'node:fs/promises';
const root = path.resolve(import.meta.dir, '..'),
  out = process.env.LAVENDER_EVIDENCE || path.join(root, '.playtest/lavender');
const port = Number(process.env.LAVENDER_PORT);
if (!Number.isInteger(port) || port < 48000 || port > 65535)
  throw Error('Choose an unused private port in 48000–65535.');
async function driver() {
  const bundle = await Bun.build({
    entrypoints: [path.join(root, 'tools/qa-lavender.js')],
    target: 'browser',
    minify: true,
  });
  if (!bundle.success) throw Error(bundle.logs.join('\n'));
  return bundle.outputs[0].text();
}
await mkdir(out, { recursive: true });
const file = (p, type) =>
  new Response(Bun.file(p), { headers: { 'Content-Type': type, 'Cache-Control': 'no-store' } });
Bun.serve({
  hostname: '127.0.0.1',
  port,
  async fetch(req) {
    const u = new URL(req.url),
      p = u.pathname;
    if (req.headers.get('host') !== `127.0.0.1:${port}`)
      return new Response('Not this origin', { status: 403 });
    if (req.method === 'POST' && p === '/evidence' && req.headers.get('origin') === u.origin) {
      const s = await req.text();
      if (s.length > 160000) return new Response('Too long', { status: 413 });
      const o = JSON.parse(s);
      if (!['pass', 'fail'].includes(o.result)) return new Response('Bad report', { status: 400 });
      await Bun.write(path.join(out, 'browser-run.json'), JSON.stringify(o, null, 2) + '\n');
      return new Response('recorded');
    }
    if (req.method !== 'GET') return new Response('Method not allowed', { status: 405 });
    if (p === '/')
      return file(path.join(root, 'tools/qa-lavender.html'), 'text/html;charset=utf-8');
    if (p === '/driver.js')
      return new Response(await driver(), {
        headers: { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' },
      });
    if (p === '/clock.js')
      return file(path.join(root, 'tools/qa-frame-clock.js'), 'text/javascript');
    if (p === '/test.html') {
      const text = await Bun.file(path.join(root, 'dist/index.html')).text();
      return new Response(text.replace('</head>', '<script src="/clock.js"></script></head>'), {
        headers: { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' },
      });
    }
    if (['/app.js', '/app.css', '/fieldmark.svg', '/index.html', '/event-plates.json'].includes(p))
      return file(
        path.join(root, 'dist', p.slice(1)),
        {
          '.js': 'text/javascript',
          '.css': 'text/css',
          '.svg': 'image/svg+xml',
          '.json': 'application/json',
          '.html': 'text/html',
        }[path.extname(p)],
      );
    return new Response('Not found', { status: 404 });
  },
});
console.log(`Lavender private check: http://127.0.0.1:${port}/`);
