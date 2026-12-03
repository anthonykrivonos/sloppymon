// Review of the approach card (src/ui/approach-card.js) in the game's own interface, over a
// plain backdrop: every species at the sizes of a desktop window and a phone. Nothing here is
// in the game; the QA server bundles it for /card.
//   /card?species=Kakuna&level=30&top=5&lead=Pikachu&temperament=Bold&doing=chase&side=left&mark=owned&set&dress&stream
// window.review: { ui, show(species, level, {top, lead, temperament, doing, side, mark, set}), hide(),
//   fits(), audit() }
// `fits()` measures the card as it stands: whether any text is cut or runs out of its box, and
// whether the card touches the MENU button, the place board, the commentary, the A prompt, the
// stick or the A and B buttons and their captions (all of them put up for the measurement). `audit()` does that for
// all 151 species at three levels, with one type and with the longest move names, and returns
// the worst of each; `audit({ stream: true })` with the pad's optional P button above B.
import { createUI } from '../src/interface.js';
import { approachFacts } from '../src/approach.js';
import { speciesNames } from '../src/core/content.js';
import { createGame, createMonster, wildIvs } from '../src/core/game.js';
import { placeName, speciesName, temperamentName } from '../src/locales/names/index.js';
import { copy } from '../src/locales/ui/index.js';

const q = new URLSearchParams(location.search),
  root = document.querySelector('#interface'),
  ui = createUI(root, () => {}, {}),
  state = createGame();
ui.play();
ui.sync(state);
let serial = 0;
function show(species = 'Mankey', level = 12, o = {}) {
  state.party = [createMonster(o.lead || 'Pikachu', o.top ?? 5)];
  if (o.mark === 'owned') state.dex.caught = [species];
  else if (o.mark === 'seen') state.dex.seen = [species];
  else state.dex = { seen: ['Pikachu'], caught: ['Pikachu'] };
  // IVs of its own, as a wild one of the field has; `set` for a set encounter, which has none.
  const mon = createMonster(species, level, false, o.set ? null : { ivs: wildIvs(species, (serial % 97) / 97) });
  const facts = approachFacts(state, {
    id: 'review' + serial++,
    mon,
    temperament: o.temperament || 'Bold',
    doing: o.doing || 'chase',
  });
  ui.approach(facts, { side: o.side || 'left', time: serial * 10 });
  return facts;
}
const hide = () => ui.approach(null);
const box = (el) => {
  const r = el.getBoundingClientRect();
  return { l: r.left, t: r.top, r: r.right, b: r.bottom };
};
const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
/** Everything else the field can have on screen, put up at once; `stream` adds the pad's P button. */
function dress({ stream = false } = {}) {
  const species = speciesName('Kakuna');
  if (stream) ui.sync(state, { streamButton: true });
  ui.area(placeName('Viridian City'));
  ui.prompt(copy('field.encounter', { species, temperament: temperamentName('Curious') }));
  ui.toast(copy('field.chaseTouch', { species }));
}
function fits() {
  const card = root.querySelector('.pk-approach'),
    c = box(card),
    problems = [];
  // The stamp is over: measure where the card rests.
  for (const a of card.getAnimations()) a.finish();
  const rest = box(card);
  for (const el of card.querySelectorAll('strong, small, b, span, dt, dd, li, p')) {
    // Words kept only for a screen reader (clipped to a point) are not on the card.
    if (!el.getClientRects().length || el.closest('.pk-sr') || getComputedStyle(el).clip !== 'auto') continue;
    const e = box(el);
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline')
      problems.push(`cut: ${el.className || el.localName} "${el.textContent.slice(0, 24)}"`);
    if (e.l < rest.l - 0.5 || e.r > rest.r + 0.5 || e.t < rest.t - 0.5 || e.b > rest.b + 0.5)
      problems.push(`out: ${el.className || el.localName} "${el.textContent.slice(0, 24)}"`);
  }
  const others = {
    menu: '.pk-field-open button',
    board: '.pk-placeboard',
    toast: '.pk-toast',
    prompt: '.fu-prompt',
    stick: '.fu-stick',
    // The A and B buttons with the captions over them.
    buttons: '.pk-thumb-buttons',
  };
  for (const [name, selector] of Object.entries(others)) {
    const el = root.querySelector(selector);
    if (el?.getClientRects().length && hit(rest, box(el))) problems.push(`touches ${name}`);
  }
  // The P button above B, when Options has it on the pad, with the caption over it.
  const p = root.querySelector('.fu-touch-stream');
  if (p?.getClientRects().length) {
    const b = box(p);
    if (hit(rest, { ...b, t: b.t - 18 })) problems.push('touches the P button');
  }
  // The middle of the picture, where the player stands.
  const mid = { l: innerWidth / 2 - 30, r: innerWidth / 2 + 30, t: innerHeight * 0.42, b: innerHeight * 0.7 };
  if (hit(rest, mid)) problems.push('covers the player');
  if (rest.l < 0 || rest.t < 0 || rest.r > innerWidth || rest.b > innerHeight) problems.push('off the screen');
  return { box: Object.values(rest).map(Math.round), height: Math.round(rest.b - rest.t), problems, moving: c.l !== rest.l };
}
function audit(o) {
  dress(o);
  const worst = { height: 0, of: '', problems: [], seen: 0 };
  for (const side of ['left', 'right'])
    for (const species of speciesNames)
      for (const level of [3, 34, 70]) {
        show(species, level, { side, top: 5 });
        const r = fits();
        worst.seen++;
        if (r.height > worst.height) Object.assign(worst, { height: r.height, of: `${species} ${level} ${side}` });
        for (const p of r.problems) if (worst.problems.length < 40) worst.problems.push(`${species} ${level} ${side}: ${p}`);
      }
  return { size: [innerWidth, innerHeight], ...worst };
}
window.review = { ui, state, show, hide, fits, audit, dress };
if (q.has('dress')) dress({ stream: q.has('stream') });
show(q.get('species') || 'Mankey', Number(q.get('level')) || 12, {
  top: Number(q.get('top')) || 5,
  lead: q.get('lead') || 'Pikachu',
  temperament: q.get('temperament') || 'Bold',
  doing: q.get('doing') || 'chase',
  side: q.get('side') || 'left',
  mark: q.get('mark') || '',
  set: q.has('set'),
});
