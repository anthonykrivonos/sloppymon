import { test, expect } from 'bun:test';
import { mkdtemp, writeFile, rm, readFile, readdir, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { artifacts, packageReview, verifyPackage } from '../tools/release-package.js';
test('local package excludes QA and source, verifies every byte, and refuses to clobber a previous delivery', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'kanto-package-test-'));
  try {
    const d = path.join(root, 'dist'),
      out = path.join(root, 'out');
    await mkdir(d);
    const inputs = {
      'index.html': './app.js ./app.css',
      'NOTICE.txt': 'Test notice',
      'Pokemon-Yellow.html': 'Test notice<script type="module">/*example*/</script>',
    };
    for (const n of artifacts) await writeFile(path.join(d, n), inputs[n] ?? 'sample');
    await writeFile(path.join(d, 'qa-seed.json'), 'not for distribution');
    await packageReview(d, out);
    expect((await readdir(out)).sort()).toEqual([...artifacts, 'SHA256SUMS'].sort());
    await expect(packageReview(d, out)).rejects.toThrow();
    expect(await readFile(path.join(out, 'app.js'), 'utf8')).toBe('sample');
    await writeFile(path.join(out, 'app.js'), 'changed');
    await expect(verifyPackage(out)).rejects.toThrow(/checksum/i);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
