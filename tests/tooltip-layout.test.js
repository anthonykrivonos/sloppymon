// Where a stack of tooltips goes (src/ui/tooltip-layout.js), on made-up screens: the four sizes
// the game is checked at, the menus where they stand at each, options in every corner, and
// stacks from one card to more than two columns hold. Nothing here is drawn; the browser replay
// in docs/TOOLTIPS.md is where the look is judged.
import { expect, test } from 'bun:test';
import { PIN_SHARE, cardWidth, covers, inside, paginate, placeStack, stripWidth } from '../src/ui/tooltip-layout.js';

const SIZES = [
  { w: 390, h: 844 },
  { w: 844, h: 390 },
  { w: 568, h: 320 },
  { w: 1440, h: 900 },
];
const box = (left, top, w, h) => ({ left, top, right: left + w, bottom: top + h });
/** Menus as the interface places them, roughly: [name, menu box, rows of that menu]. */
function menus(view) {
  const { w, h } = view,
    narrow = w < 600,
    startW = Math.min(260, w * 0.62),
    out = [];
  const rows = (m, n) => Array.from({ length: n }, (_, i) => box(m.left + 8, m.top + 36 + (i * (m.bottom - m.top - 44)) / n, m.right - m.left - 16, Math.min(40, (m.bottom - m.top - 44) / n)));
  const start = box(w - startW - 16, Math.min(60, h * 0.07), startW, Math.min(h * 0.8, 380));
  out.push(['start', start, rows(start, 7)]);
  const sheet = narrow ? box(8, 20, w - 16, h - 40) : box((w - Math.min(980, w - 40)) / 2, 30, Math.min(980, w - 40), h - 60);
  out.push(['sheet', sheet, rows(sheet, 6)]);
  const half = box(w * 0.2, h * 0.2, w * 0.45, h * 0.5);
  out.push(['small sheet', half, rows(half, 4)]);
  const choices = narrow ? box(8, h - 190, w - 16, 180) : box(w * 0.45, h - Math.min(190, h * 0.45) - 12, w * 0.55 - 16, Math.min(190, h * 0.45));
  out.push(['fight', choices, rows(choices, 4)]);
  const plate = box(16, 30, Math.min(300, w * 0.5), 70);
  out.push(['plate', plate, [plate]]);
  const title = box(24, h * 0.5, Math.min(300, w - 48), Math.min(190, h * 0.42));
  out.push(['title', title, rows(title, 4)]);
  return out;
}
/** Card heights of a stack: an option's own card, then keywords of mixed length. */
const stack = (n, view) => Array.from({ length: n }, (_, i) => Math.min(view.h - 16, 70 + ((i * 53) % 110)));
const cards = (laid) => laid.pages.flat();
const disjoint = (a, b) => a.left + a.width <= b.left || b.left + b.width <= a.left || a.top + a.height <= b.top || b.top + b.height <= a.top;

test('a card is wide enough to read at every size, and a phone held upright gets one wide column', () => {
  expect(SIZES.map(cardWidth)).toEqual([340, 253, 230, 320]);
  // A phone on its side lays a strip above a full-width menu in two wide columns.
  expect(SIZES.map((view) => stripWidth(view))).toEqual([0, 411, 273, 0]);
  for (const view of SIZES) {
    if (stripWidth(view)) expect(2 * stripWidth(view) + 6).toBeLessThanOrEqual(view.w - 16);
    expect(cardWidth(view)).toBeGreaterThanOrEqual(180);
    expect(cardWidth(view)).toBeLessThanOrEqual(view.w - 16);
  }
});

test('at the four sizes every card of every page is on the screen and none covers the option pointed at', () => {
  let laidOut = 0,
    covered = 0;
  for (const view of SIZES)
    for (const [name, menu, rows] of menus(view))
      for (const anchor of rows)
        for (const n of [1, 2, 5, 9, 14, 20])
          for (const touch of [false, true]) {
            const heights = stack(n, view),
              width = cardWidth(view),
              laid = placeStack({ view, anchor, menu, heights, width, touch }),
              at = `${view.w}x${view.h} ${name} ${n} cards${touch ? ' (touch)' : ''}`;
            laidOut++;
            // Every card is shown on some page, the first page starts with the option's own.
            expect([...new Set(cards(laid).map((c) => c.index))].sort((a, b) => a - b), at).toEqual(heights.map((_, i) => i));
            expect(laid.pages[0][0].index, at).toBe(0);
            // Room for a card that stands by itself, clear of the option: above, below or beside it.
            const room = (card) =>
              anchor.top - 14 >= card.height ||
              view.h - anchor.bottom - 14 >= card.height ||
              anchor.left - 14 >= card.width ||
              view.w - anchor.right - 14 >= card.width;
            for (const page of laid.pages) {
              for (const card of page) {
                expect(inside(card, view), `${at}: card ${card.index} at ${card.left},${card.top}`).toBe(true);
                // A card covers the option only when the screen leaves it nowhere else to stand.
                if (covers(card, anchor)) {
                  covered++;
                  expect(laid.over, at).toBe('option');
                  expect(page.length, at).toBe(1);
                  expect(room(card), `${at}: card ${card.index} covers the option though there was room`).toBe(false);
                  // And then it keeps off the half of the row its words start in.
                  expect(card.left >= (anchor.left + anchor.right) / 2 || card.left + card.width <= (anchor.left + anchor.right) / 2, at).toBe(true);
                }
                if (!laid.over) expect(covers(card, menu), `${at}: card ${card.index} covers the menu`).toBe(false);
                expect(card.height).toBe(heights[card.index]);
              }
              for (const a of page) for (const b of page) if (a !== b) expect(disjoint(a, b), `${at}: cards ${a.index} and ${b.index} overlap`).toBe(true);
              // Two columns at most beside a menu, four in the strip above or below one.
              expect(new Set(page.map((c) => c.left)).size, at).toBeLessThanOrEqual(['above', 'below'].includes(laid.side) ? 4 : 2);
            }
            // The option's own card never covers the option where its menu leaves any room.
            if (laid.over !== 'option') expect(cards(laid).some((c) => covers(c, anchor)), at).toBe(false);
          }
  // Covering happens, but only in the cramped corners of the two phone sizes held sideways.
  expect(covered).toBeGreaterThan(0);
  expect(covered).toBeLessThan(laidOut / 4);
  expect(laidOut).toBeGreaterThan(1000);
});

test('beside the menu when there is room, on the other side near an edge, and over the menu only when it leaves none', () => {
  const view = { w: 1440, h: 900 },
    width = cardWidth(view),
    heights = [120, 90, 90];
  // A menu on the right: the stack goes to its left. One on the left: to its right.
  const right = box(1100, 80, 300, 400),
    left = box(40, 80, 300, 400);
  expect(placeStack({ view, anchor: box(1110, 120, 280, 40), menu: right, heights, width }).side).toBe('left');
  expect(placeStack({ view, anchor: box(50, 120, 280, 40), menu: left, heights, width }).side).toBe('right');
  // The first card stands level with the option, and is pulled up when it would leave the screen.
  const mid = placeStack({ view, anchor: box(50, 300, 280, 40), menu: left, heights, width });
  expect(mid.pages[0][0].top).toBe(300);
  const low = placeStack({ view, anchor: box(50, 860, 280, 30), menu: box(40, 500, 300, 392), heights, width });
  expect(low.pages[0].at(-1).top + low.pages[0].at(-1).height).toBeLessThanOrEqual(view.h - 8);
  // A menu across the whole width leaves the space above or below it.
  const band = box(0, 600, 1440, 300);
  expect(placeStack({ view, anchor: box(20, 640, 300, 40), menu: band, heights, width }).side).toBe('above');
  // A sheet that fills the screen: beside the option, over the sheet, and it says so.
  const full = box(8, 8, 1424, 884),
    over = placeStack({ view, anchor: box(40, 400, 300, 40), menu: full, heights, width });
  expect(over.over).toBe('menu');
  expect(over.pages.flat().some((c) => covers(c, box(40, 400, 300, 40)))).toBe(false);
  // A finger looks above first.
  const phone = { w: 390, h: 844 },
    pad = box(8, 650, 374, 186);
  expect(placeStack({ view: phone, anchor: box(16, 700, 170, 50), menu: pad, heights, width: cardWidth(phone), touch: true }).side).toBe('above');
});

test('what does not fit in one column goes on in a second, and what does not fit in two is paged', () => {
  const gap = 6;
  expect(paginate([100, 100, 100], 400, 2, gap)).toEqual([[[0, 1, 2]]]);
  expect(paginate([100, 100, 100, 100, 100], 320, 2, gap)).toEqual([[[0, 1, 2], [3, 4]]]);
  // A screen with room to spare keeps the option's own card on top of every page.
  expect(paginate([60, 100, 100, 100, 100, 100, 100, 100], 320, 2, gap)).toEqual([
    [[0, 1, 2], [3, 4, 5]],
    [[0, 6, 7]],
  ]);
  expect(paginate([50, 100, 100, 100], 220, 1, gap)).toEqual([[[0, 1]], [[0, 2]], [[0, 3]]]);
  // Where that card would take more than PIN_SHARE of the space, the later pages do without it.
  expect(100 > 320 * PIN_SHARE).toBe(true);
  expect(paginate([100, 100, 100, 100, 100, 100, 100, 100], 320, 2, gap)).toEqual([
    [[0, 1, 2], [3, 4, 5]],
    [[6, 7]],
  ]);
  expect(paginate([100, 100, 100, 100], 220, 1, gap)).toEqual([[[0, 1]], [[2, 3]]]);
  // A card too tall to stand under another gets a page to itself.
  expect(paginate([150, 200, 60], 260, 1, gap)).toEqual([[[0]], [[1]], [[2]]]);
  expect(paginate([60, 250, 60], 260, 1, gap)).toEqual([[[0]], [[1]], [[0, 2]]]);
  // Every card is on a page, whatever the sizes.
  for (let seed = 1; seed < 200; seed++) {
    const n = 1 + (seed % 17),
      heights = Array.from({ length: n }, (_, i) => 40 + ((seed * 31 + i * 97) % 200)),
      pages = paginate(heights, 260, 1 + (seed % 2), gap),
      seen = new Set(pages.flat(2));
    expect(seen.size).toBe(n);
    for (const page of pages) for (const column of page) {
      const tall = column.reduce((sum, i) => sum + heights[i], 0) + gap * (column.length - 1);
      expect(tall).toBeLessThanOrEqual(260);
    }
  }
});
