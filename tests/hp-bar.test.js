// A health bar is empty only for one that has fainted: any health left shows at least a sliver.
// In a fight both sides show their figures, the opponent's too.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { hpValues, meter } from '../src/ui/handheld.js';
import { hpBar, MIN_FILL } from '../src/ui/marks.js';

const width = (html) => Number(/width:([\d.]+)%/.exec(html)[1]);

test('one point of health still shows; none shows nothing; the rest is to scale', () => {
  expect(MIN_FILL).toBeGreaterThanOrEqual(4);
  expect(MIN_FILL).toBeLessThanOrEqual(10);
  for (const max of [12, 65, 157, 703]) {
    expect(hpValues({ hp: 0, maxHp: max }).fill, max + ': fainted').toBe(0);
    expect(hpValues({ hp: 1, maxHp: max }).fill, max + ': one left').toBeGreaterThanOrEqual(MIN_FILL);
    expect(hpValues({ hp: max, maxHp: max }).fill, max + ': full').toBe(100);
    const half = Math.round(max / 2);
    expect(hpValues({ hp: half, maxHp: max }).fill).toBeCloseTo((100 * half) / max, 9);
    expect(width(meter({ hp: 1, maxHp: max }))).toBeGreaterThanOrEqual(MIN_FILL);
    expect(width(meter({ hp: 0, maxHp: max }))).toBe(0);
    expect(width(hpBar({ hp: 1, maxHp: max }))).toBeGreaterThanOrEqual(MIN_FILL);
    expect(width(hpBar({ hp: 0, maxHp: max }))).toBe(0);
  }
  // the sliver never changes what the bar says: the colour and the figures are the true ones
  const low = hpValues({ hp: 1, maxHp: 703 });
  expect(low.pct).toBeCloseTo(100 / 703, 9);
  expect(low.color).toBe(hpValues({ hp: 100, maxHp: 703 }).color);
  expect(meter({ hp: 1, maxHp: 703 })).toContain('1 / 703');
  expect(meter({ hp: 1, maxHp: 703 })).toContain('aria-valuenow="1"');
});

test('both plates of a fight carry their figures', () => {
  const fight = readFileSync(new URL('../src/ui/fight.js', import.meta.url), 'utf8');
  expect(fight).toContain('${meter(m, true)}');
  expect(fight).not.toContain('meter(m, !isFoe)');
});
