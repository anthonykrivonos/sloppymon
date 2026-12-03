// The list of partners in a fight (SLOPPYMON, and the target of a Potion) on a phone held
// sideways. Nothing lays a page out in these tests, so this reads the sheets and the markup:
// the list is a grid whose rows are 44px controls, the window that holds it is at most 28% of
// the screen high, and seven cells (six partners and Cancel) must fit without a fold.
// (Found in play at 844 x 390: two columns showed four partners; the other two and Cancel were
// below a fold with nothing to say so.)
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
const layout = read('ui/handheld-layout.css'),
  base = read('interface.css'),
  fight = read('ui/fight.js'),
  ui = read('interface.js');

test('a short sideways screen lays the fight’s partners out four to a row', () => {
  const rule = layout.match(/@media \(orientation: landscape\) and \(max-height: 480px\) \{\s*\.gb-ui \.pk-bpartners \{([^}]*)\}/);
  expect(rule).not.toBeNull();
  expect(rule[1]).toMatch(/grid-template-columns:\s*repeat\(4,/);
  // The D-pad moves by the same four columns (src/interface.js reads --nav-cols).
  expect(rule[1]).toMatch(/--nav-cols:\s*4/);
  expect(ui).toContain("getPropertyValue('--nav-cols')");
});
test('six partners and Cancel fit the two rows a 390px-high screen has room for', () => {
  // The window: at most 28vh, scrolling beyond that.
  expect(base).toMatch(/\.pk-choices:has\(\.pk-bpartners\)\s*\{[^}]*max-height:\s*28vh/);
  // The list is the partners and one Cancel row.
  expect(fight).toMatch(/pk-bpartners[^`]*\$\{party\.map\([\s\S]*?menuRow\('bback'/);
  const cells = 6 + 1,
    columns = 4,
    rows = Math.ceil(cells / columns),
    rowHeight = 44 + 3, // a 44px control and the grid's row gap
    room = Math.floor(390 * 0.28);
  expect(rows).toBe(2);
  expect(rows * rowHeight - 3).toBeLessThanOrEqual(room);
});
