// The battle entrance slate (src/presentation/battle-entry.css): its lower band has a slanted
// top edge with a light line along it, and the place name is set at the left, where that edge
// is lowest. Nothing lays the page out in these tests, so this reads the sheet: at every size
// the band's words must begin below the line. (Found in play at 844 x 390: the place name was
// cut across its top.)
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/presentation/battle-entry.css', import.meta.url), 'utf8');
const px = (text, re) => {
  const m = text.match(re);
  return m ? Number(m[1]) : null;
};

test('the light line of the lower band ends 9px under its slanted edge', () => {
  const line = css.match(/\.be-south::after\s*\{[^}]*\}/)[0];
  expect(line).toContain('calc(var(--be-rise) + 9px)');
});
test('the place name of the entrance starts below that line at every size', () => {
  const blocks = [...css.matchAll(/\.be-south\s*\{([^}]*)\}/g)].map((m) => m[1]);
  expect(blocks.length).toBeGreaterThanOrEqual(2); // the band, and a phone held sideways
  let checked = 0;
  for (const block of blocks) {
    const top =
      px(block, /padding-top:\s*calc\(var\(--be-rise\) \+ (\d+)px\)/) ??
      px(block, /padding:\s*calc\(var\(--be-rise\) \+ (\d+)px\)/);
    if (top === null) continue; // a rule that leaves the top alone
    checked++;
    expect(top, block.trim()).toBeGreaterThanOrEqual(12);
  }
  expect(checked).toBeGreaterThanOrEqual(2);
});
