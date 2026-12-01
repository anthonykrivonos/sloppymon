import { mkdir, copyFile, cp } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { standalone } from './standalone.js';
const root = fileURLToPath(new URL('../', import.meta.url));
export async function build(dev = false) {
  await mkdir(path.join(root, 'dist'), { recursive: true });
  const result = await Bun.build({
    entrypoints: [path.join(root, 'src/main.js')],
    outdir: path.join(root, 'dist'),
    target: 'browser',
    format: 'esm',
    minify: !dev,
    sourcemap: dev ? 'linked' : 'none',
    naming: 'app.[ext]',
    define: { __DEV__: dev ? 'true' : 'false' },
  });
  if (!result.success) throw new Error(result.logs.map(String).join('\n'));
  await Promise.all([
    copyFile(path.join(root, 'index.html'), path.join(root, 'dist/index.html')),
    cp(path.join(root, 'public'), path.join(root, 'dist'), { recursive: true }),
  ]);
  if (!dev) await standalone(path.join(root, 'dist'));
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
