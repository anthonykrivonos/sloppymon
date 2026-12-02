// Assemble local artifacts only: never opens a port, deploys, or overwrites an earlier package.
import { mkdir, lstat, readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { build } from './build.js';
export const artifacts = [
  'index.html',
  'app.js',
  'app.css',
  'fieldmark.svg',
  'event-plates.json',
  'NOTICE.txt',
  'Pokemon-Yellow.html',
];
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
async function inventory(dir) {
  return Promise.all(
    artifacts.map(async (name) => {
      const p = path.join(dir, name),
        s = await lstat(p);
      if (!s.isFile() || !s.size) throw Error('Expected a nonempty ordinary file: ' + name);
      const bytes = await readFile(p);
      return { name, bytes, hash: digest(bytes) };
    }),
  );
}
const sums = (list) => list.map((row) => `${row.hash}  ${row.name}\n`).join('');
export async function verifyPackage(dir) {
  const names = (await readdir(dir)).sort(),
    expected = [...artifacts, 'SHA256SUMS'].sort();
  if (JSON.stringify(names) !== JSON.stringify(expected))
    throw Error('Unexpected or missing package file');
  if (sums(await inventory(dir)) !== (await readFile(path.join(dir, 'SHA256SUMS'), 'utf8')))
    throw Error('Package checksum mismatch');
  return true;
}
export async function packageReview(dist, out) {
  const entries = await inventory(dist),
    text = (n) => entries.find((x) => x.name === n).bytes.toString(),
    portable = text('Pokemon-Yellow.html');
  if (!text('index.html').includes('./app.js') || !text('index.html').includes('./app.css'))
    throw Error('Static entry does not point to the expected bundle');
  if (
    !portable.includes(text('NOTICE.txt').trim().replaceAll('--', '—')) ||
    !portable.includes('<script type="module">') ||
    /<script[^>]*\bsrc=["']\.\/app\.js|<link[^>]*\bhref=["']\.\/app\.css/i.test(portable)
  )
    throw Error('Portable edition is missing its program, style or notice');
  await mkdir(out); // existing folder (even empty) is never replaced
  for (const row of entries) await writeFile(path.join(out, row.name), row.bytes, { flag: 'wx' });
  await writeFile(path.join(out, 'SHA256SUMS'), sums(entries), { flag: 'wx' });
  await verifyPackage(out);
  return out;
}
if (import.meta.main) {
  const dest = process.argv[2];
  if (!dest) throw Error('Usage: bun run package:review <new-output-directory>');
  const dist = fileURLToPath(new URL('../dist/', import.meta.url));
  await build();
  console.log('Verified local package:', await packageReview(dist, path.resolve(dest)));
}
