// Where a stack of tooltips goes. Pure geometry: rectangles in, rectangles out, so that it can
// be checked without a screen. All numbers are CSS pixels in the space of the interface.
//
// The stack is laid beside the menu the option belongs to: to its right, else to its left, else
// above it, else below it (a finger looks above first). Where the menu leaves no room on any
// side, it is laid beside the option itself, over the menu but never over the option. It reads
// downwards in one column (in the wide, low strip above or below a menu, two side by side), and
// never more than PAGE_CARDS cards at once: the rest are further pages (with the option's own
// card kept at the top of each where the screen is large enough to spare the room).

/** The width of a card for a screen of this size. */
export function cardWidth(view) {
  if (view.w < view.h && view.w < 600) return Math.max(180, Math.min(340, view.w - 16)); // one wide column on a phone held upright
  if (view.h < 430) return Math.round(Math.max(230, Math.min(280, view.w * 0.3))); // a phone on its side
  return Math.round(Math.max(240, Math.min(320, view.w * 0.23)));
}
/**
 * The width of a card in a low strip above or below a menu, on a screen too low to stack many:
 * half the strip, so that two stand side by side. 0 where the ordinary width is to be kept.
 */
export function stripWidth(view, gap = 6, margin = 8) {
  if (view.h >= 430 || view.w <= view.h) return 0;
  return Math.max(0, Math.min(420, Math.floor((view.w - 2 * margin - gap) / 2)));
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
/** The option's own card stays at the top of every page when it takes no more of the space than this. */
export const PIN_SHARE = 0.25;
/**
 * The most cards that are up at once: the option's own and two of its keywords. The rest
 * follow as pages while the option is still pointed at. (A move used to bring ten cards at
 * once on a large screen, in two columns that covered the fight it was to be chosen in.)
 */
export const PAGE_CARDS = 3;
/**
 * The most of the screen's height a page of cards stands over: three fifths. (Three long cards
 * in a column still stood over the whole height of a fight.) A card that is taller than that
 * by itself is shown by itself.
 */
export const PAGE_SHARE = 0.6;
/**
 * Cards into pages of columns for a space `height` tall that holds `columns` columns. The first
 * page starts with card 0, the option's own. On a large screen every further page starts with
 * it too; where it would take more than PIN_SHARE of the space (a phone), the further pages
 * hold only the cards that are still to come. A card that fits beside nothing gets a page to
 * itself. No page holds more than `most` cards. Returns [[[index, …], …], …]: pages of
 * columns of card indexes.
 */
export function paginate(heights, height, columns, gap, most = Infinity) {
  const pages = [],
    pin = heights[0] <= height * PIN_SHARE;
  let next = 1;
  do {
    const lead = pin || !pages.length,
      page = lead ? [[0]] : [[next++]];
    let used = heights[page[0][0]],
      count = 1;
    // A card taller than the space stands by itself.
    while (next < heights.length && used <= height && count < most) {
      const h = heights[next];
      count++;
      if (used + gap + h <= height) {
        page.at(-1).push(next++);
        used += gap + h;
      } else if (page.length < columns && h <= height) {
        page.push([next++]);
        used = h;
      } else {
        count--;
        break;
      }
    }
    if (lead && pages.length && next < heights.length && page.length === 1 && page[0].length === 1) pages.push([[next++]]);
    else pages.push(page);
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
 * `over` is 'menu' when the stack had to be laid over the menu, 'option' when a card could not
 * even avoid the option (it is taller than the room above and below it and wider than the room
 * beside it), else ''.
 */
export function placeStack({ view, anchor, menu = null, heights, width, gap = 6, margin = 8, columns = 1, most = PAGE_CARDS, share = PAGE_SHARE, touch = false }) {
  const order = touch ? ['above', 'right', 'left', 'below'] : ['right', 'left', 'above', 'below'],
    step = width + gap;
  // The side of `avoid` that holds the whole stack, else the first side in order that holds
  // the option's own card: beside a menu before above it, so that a menu at the foot of a
  // fight keeps its stack out of the fight. (It used to be the side that showed the most.)
  const plan = (avoid) => {
    let best = null;
    for (const side of order) {
      const space = sides(view, avoid, gap, margin)[side],
        w = space.right - space.left,
        room = space.bottom - space.top,
        // What a page may stand over: the room there is, and no more than PAGE_SHARE of the
        // screen. (A card longer than that stands by itself: `paginate` gives it its own page.)
        h = Math.min(room, Math.round(view.h * share)),
        // Beside a menu the stack is one column, so that what the menu is about stays in
        // sight. A strip above or below one is wide and low: there two cards stand side by side.
        fit = Math.min(side === 'above' || side === 'below' ? columns * 2 : columns, Math.floor((w + gap) / step));
      if (fit < 1 || room < heights[0]) continue;
      const pages = paginate(heights, h, fit, gap, most),
        option = { side, space, pages, shown: pages[0].reduce((n, column) => n + column.length, 0) };
      if (pages.length === 1) return option;
      best ??= option;
    }
    return best;
  };
  let over = '',
    found = menu && plan(rect(menu));
  if (!found) {
    found = plan(rect(anchor));
    over = menu && found ? 'menu' : '';
  }
  // Not even the option's own card fits on a side of the option: pages of one card each.
  if (!found) found = { side: 'below', space: null, pages: heights.map((_, i) => [[i]]) };
  const lay = (page, side, space) => {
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
  };
  const laid = found.pages.map((page) => {
    const most = Math.max(...page.map((column) => columnHeight(column, heights, gap)));
    if (found.space && most <= found.space.bottom - found.space.top) return lay(page, found.side, found.space);
    // A card that stands by itself and is too tall for the side the stack is on: any side of
    // the option that holds it.
    for (const side of order) {
      const space = sides(view, rect(anchor), gap, margin)[side];
      if (space.right - space.left >= width && space.bottom - space.top >= most) {
        if (menu && !over) over = 'menu';
        return lay(page, side, space);
      }
    }
    // No room that keeps clear of the option. Over the end of it that holds no words: a row
    // is read from its left, so a card on the left half of the screen goes to the right.
    over = 'option';
    const left = anchor.left + anchor.right < view.w + 1 ? view.w - margin - width : margin,
      top = clamp(anchor.top, margin, Math.max(margin, view.h - margin - most));
    return page.flat().map((index) => ({ index, left, top, width, height: heights[index] }));
  });
  return { side: found.side, over, pages: laid, width };
}
/** True when a laid card covers `r`. */
export const covers = (card, r) =>
  overlap({ left: card.left, top: card.top, right: card.left + card.width, bottom: card.top + card.height }, r);
/** True when a laid card is wholly inside the interface. */
export const inside = (card, view) =>
  card.left >= 0 && card.top >= 0 && card.left + card.width <= view.w && card.top + card.height <= view.h;
