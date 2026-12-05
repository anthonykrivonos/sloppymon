// bun tools/fieldmark.js            write public/fieldmark.svg, the site's icon, from the look of the ball
// bun tools/fieldmark.js --check    say whether the file is what the look gives, and exit 1 when not
// The PNG icons are drawn from the file: run `bun run og` after it changes.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fieldmark } from '../src/site/fieldmark.js';

const file = fileURLToPath(new URL('../public/fieldmark.svg', import.meta.url));
if (process.argv.includes('--check')) {
  const fresh = readFileSync(file, 'utf8') === fieldmark();
  console.log(
    fresh
      ? 'public/fieldmark.svg is fresh.'
      : 'public/fieldmark.svg is stale. Run: bun tools/fieldmark.js',
  );
  process.exitCode = fresh ? 0 : 1;
} else {
  writeFileSync(file, fieldmark());
  console.log('Wrote public/fieldmark.svg');
}
