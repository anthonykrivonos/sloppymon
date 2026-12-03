import { mkdir, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { standalone } from './standalone.js';
import { measuredPlates, packPlateBook } from './evolution-measures.js';
import { renderShell } from '../src/page-shell.js';
import { buildSite } from './site.js';
const root = fileURLToPath(new URL('../', import.meta.url));
/** Builds the game into `out` (dist by default; a test builds into a folder of its own). */
export async function build(dev = false, out = path.join(root, 'dist')) {
  await mkdir(out, { recursive: true });
  const plates = await Bun.file(path.join(root, 'src/presentation/plates.generated.json')).json();
  const book = packPlateBook(measuredPlates(plates));
  const result = await Bun.build({
    entrypoints: [path.join(root, 'src/main.js')],
    outdir: out,
    target: 'browser',
    format: 'esm',
    minify: !dev,
    sourcemap: dev ? 'linked' : 'none',
    naming: 'app.[ext]',
    define: {
      __DEV__: dev ? 'true' : 'false',
      __EVENT_PLATE_RANGES__: JSON.stringify(book.ranges),
    },
  });
  if (!result.success) throw new Error(result.logs.map(String).join('\n'));
  const app = result.outputs.find((o) => path.basename(o.path) === 'app.js');
  // The pictures first (public/ holds the share images), then the pages that name them: the
  // Sloppydex and the rest of the public site, the sitemap and robots.txt (tools/site.js).
  await cp(path.join(root, 'public'), out, { recursive: true });
  const site = await buildSite(out, new Uint8Array(await app.arrayBuffer()));
  await Promise.all([
    Bun.write(path.join(out, 'event-plates.json'), book.text),
    // index.html holds tokens for its words; they are filled from the catalogs (src/page-shell.js).
    // The loading screen in it says how much game is on its way: the size of app.js as built.
    Bun.write(
      path.join(out, 'index.html'),
      renderShell(await Bun.file(path.join(root, 'index.html')).text(), {
        megabytes: result.outputs.find((o) => path.basename(o.path) === 'app.js').size / 1e6,
        images: site.images,
        shots: site.shots,
      }),
    ),
  ]);
  if (!dev) await standalone(out);
  return result.outputs
    .map((o) => `${path.basename(o.path)} ${(o.size / 1024).toFixed(0)} KiB`)
    .join(', ');
}
if (import.meta.main) {
  try {
    console.log('Built:', await build());
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  }
}
