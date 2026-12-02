import { test, expect } from 'bun:test';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
// These checks deliberately allocate hundreds of production scene actors and register all
// trainers. Isolate their registries, template caches and global idle clocks from unrelated
// campaign/animation specs; do not reset or weaken an existing test to accommodate the audit.
for (const name of [
  'actual room entry',
  'each shipped placement',
  'the same person at field',
  'actual field swaps',
]) {
  test(
    'cast: ' + name,
    () => {
      const r = Bun.spawnSync(
        [process.execPath, 'test', './tools/check-cast.case.js', '-t', name],
        { cwd: root, stdout: 'pipe', stderr: 'pipe' },
      );
      const log = r.stdout.toString() + r.stderr.toString();
      expect(r.exitCode, log).toBe(0);
      expect(log).toMatch(/\b1 pass\b/);
    },
    45000,
  );
}
