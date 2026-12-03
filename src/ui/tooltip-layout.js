// Where a stack of tooltips goes. Pure geometry: rectangles in, rectangles out, so that it can
// be checked without a screen. All numbers are CSS pixels in the space of the interface.
//
// The stack is laid beside the menu the option belongs to: to its right, else to its left, else
// above it, else below it (a finger looks above first). Where the menu leaves no room on any
// side, it is laid beside the option itself, over the menu but never over the option. It reads
// downwards in a column; what does not fit continues in a second column; what does not fit in
// two is shown as further pages, each with the option's own card kept at the top.

/** The width of a card for a screen of this size. */
export function cardWidth(view) {
  if (view.w < view.h && view.w < 600) return Math.max(180, Math.min(340, view.w - 16)); // one wide column on a phone held upright
  if (view.h < 430) return Math.round(Math.max(230, Math.min(280, view.w * 0.3))); // a phone on its side
  return Math.round(Math.max(240, Math.min(320, view.w * 0.23)));
}
const rect = (r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom });
const overlap = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

/** The four free rectangles round `avoid`, by side. */
function sides(view, avoid, gap, margin) {
  const box = { left: margin, top: margin, right: view.w - margin, bottom: view.h - margin };
  return {
    right: { ...box, left: Math.max(box.left, avoid.right + gap) },
    left: { ...box, right: Math.min(box.right, avoid.left - gap) },
    above: { ...box, bottom: Math.min(box.bottom, avoid.top - gap) },
    below: { ...box, top: Math.max(box.top, avoid.bottom + gap) },
  };
}
/**
 * Cards into pages of columns for a space `height` tall that holds `columns` columns. A page
 * starts with card 0, the option's own, and goes on with the next cards. Where not even one
 * more card fits beside card 0, the cards that are left get a page each, by themselves.
 * Returns [[[index, …], …], …]: pages of columns of card indexes.
 */
export function paginate(heights, height, columns, gap) {
  const pages = [];
  let next = 1;
  do {
    const page = [[0]];
    let used = heights[0];
    while (next < heights.length) {
      const h = heights[next];
      if (used + gap + h <= height) {
        page.at(-1).push(next++);
        used += gap + h;
      } else if (page.length < columns && h <= height) {
        page.push([next++]);
        used = h;
      } else break;
    }
    if (next < heights.length && page.length === 1 && page[0].length === 1) {
      if (!pages.length) pages.push(page);
      pages.push([[next++]]);
    } else pages.push(page);
  } while (next < heights.length);
  return pages;
}
const columnHeight = (column, heights, gap) =>
  column.reduce((sum, i) => sum + heights[i], 0) + gap * (column.length - 1);

/**
 * view     { w, h }: the interface
 * anchor   the option pointed at
 * menu     the window it belongs to, or null
 * heights  the height of each card at `width`
 * touch    a finger holds the option: look above it first
 * Returns { side, over, pages: [[{ index, left, top, width, height }]], width }.
 * `over` is 'menu' when the stack had to be laid over the menu, 'option' when it could not even
 * avoid the option (a screen with no room at all), else ''.
 */
export function placeStack({ view, anchor, menu = null, heights, width, gap = 6, margin = 8, columns = 2, touch = false }) {
  const order = touch ? ['above', 'right', 'left', 'below'] : ['right', 'left', 'above', 'below'];
  const attempt = (avoid) => {
    let best = null;
    for (const side of order) {
      const space = sides(view, avoid, gap, margin)[side],
        w = space.right - space.left,
        h = space.bottom - space.top,
        fit = Math.min(columns, Math.floor((w + gap) / (width + gap)));
      if (fit < 1 || h < heights[0]) continue;
      const pages = paginate(heights, h, fit, gap),
        shown = pages[0].reduce((n, column) => n + column.length, 0),
        tall = Math.max(...pages.flat().map((column) => columnHeight(column, heights, gap)));
      if (tall > h) continue; // the forced card of a page does not fit here
      const option = { side, space, pages, shown };
      if (pages.length === 1) return option;
      if (!best || shown > best.shown) best = option;
    }
    return best;
  };
  let over = '',
    found = menu && attempt(rect(menu));
  if (!found) {
    found = attempt(rect(anchor));
    over = menu && found ? 'menu' : '';
  }
  if (!found) {
    // No room that avoids the option: the larger of the spaces above and below it, clamped.
    const up = anchor.top > view.h - anchor.bottom,
      space = { left: margin, right: view.w - margin, top: margin, bottom: view.h - margin };
    found = { side: up ? 'above' : 'below', space, pages: paginate(heights, space.bottom - space.top, 1, gap), shown: 1 };
    over = 'option';
  }
  const { side, space, pages } = found,
    step = width + gap;
  const laid = pages.map((page) => {
    const tall = page.map((column) => columnHeight(column, heights, gap)),
      most = Math.max(...tall),
      across = page.length * step - gap;
    const top =
      side === 'above'
        ? Math.max(space.top, space.bottom - most)
        : side === 'below'
          ? space.top
          : clamp(anchor.top, space.top, Math.max(space.top, space.bottom - most));
    const start =
      side === 'right'
        ? space.left
        : side === 'left'
          ? space.right - width
          : clamp(anchor.left, space.left, Math.max(space.left, space.right - across));
    return page.flatMap((column, c) => {
      let y = top;
      return column.map((index) => {
        const card = { index, left: side === 'left' ? start - c * step : start + c * step, top: y, width, height: heights[index] };
        y += heights[index] + gap;
        return card;
      });
    });
  });
  return { side, over, pages: laid, width };
}
/** True when a laid card covers `r`. */
export const covers = (card, r) =>
  overlap({ left: card.left, top: card.top, right: card.left + card.width, bottom: card.top + card.height }, r);
/** True when a laid card is wholly inside the interface. */
export const inside = (card, view) =>
  card.left >= 0 && card.top >= 0 && card.left + card.width <= view.w && card.top + card.height <= view.h;
