import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { build } from './build.js';
const root = fileURLToPath(new URL('../dist/', import.meta.url));
const dev = process.argv.includes('--dev'),
  arg = process.argv.indexOf('--port');
const port = Number(process.env.PORT || (arg >= 0 && process.argv[arg + 1]) || 4173),
  hostname = process.env.HOST || '127.0.0.1';
console.log('Building Kanto:', await build(dev));
const server = Bun.serve({
  hostname,
  port,
  async fetch(req) {
    let name;
    try {
      name = decodeURIComponent(new URL(req.url).pathname);
    } catch {
      return new Response('Bad path', { status: 400 });
    }
    if (name === '/') name = '/index.html';
    const headers = { 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' };
    // The pages of the public site (tools/site.js) are in folders and are addressed without
    // ".html", as Vercel serves them (cleanUrls); a path that is not there gets the 404 page.
    const missing = () => new Response(Bun.file(path.join(root, '404.html')), { status: 404, headers });
    if (!/^(\/[\w-][\w.-]*)+$/.test(name)) return missing();
    let file = Bun.file(path.join(root, name));
    if (!(await file.exists())) file = Bun.file(path.join(root, `${name}.html`));
    if (!(await file.exists())) return missing();
    return new Response(file, { headers });
  },
});
console.log(`Kanto is open at ${server.url}`);
if (dev) {
  const { watch } = await import('node:fs');
  let timer;
  watch(new URL('../src/', import.meta.url), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(
      () =>
        build(true)
          .then((x) => console.log('Rebuilt:', x))
          .catch(console.error),
      180,
    );
  });
}
