// The approach card: one wild SloppyMon, as the fight would meet it. A display in the field
// interface, in the family of the battle plates and the party summary. It takes no input and
// no focus, and nothing waits for it. The facts come from src/approach.js; every word here is
// looked up in the catalogs. Its figures, moves, mood, aura and odds carry marks for the
// tooltips (data-tip, docs/TOOLTIPS.md): attributes only, the card itself still takes no input.
//
// It is written once for each individual. A frame on which nothing changed writes nothing:
// `show` compares the facts it was given with the ones on the card and returns.
//
// Rows, top to bottom: lid, name, number and level, types, the five figures, a word on its own
// EVs, moves, what it is doing, the odds. Each figure has its bar (against the one the player
// would send out), this individual's IV and the EVs it gives when beaten
// (docs/INDIVIDUAL-VALUES.md).
import { APPROACH_QUIET } from '../approach.js';
import { ball, dexNo, esc, icon, num, typeBadge } from './handheld.js';
import { slug, typeIcon } from './marks.js';
import {
  TEMPERAMENT_KEYS,
  moveName,
  speciesName,
  temperamentName,
  term,
  typeName,
} from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';

/** The card and the line a screen reader is told, as they stand in the field interface. */
export const approachShell = () =>
  `<aside class="pk-approach pk-box" aria-label="${esc(copy('approach.label'))}" aria-hidden="true" data-side="left" data-beat="0"></aside><span class="pk-sr pk-approach-say" aria-live="polite" aria-atomic="true"></span>`;

const statLabel = (stat) =>
  stat === 'hp'
    ? copy('roster.statHp')
    : stat === 'attack'
      ? copy('roster.statAttack')
      : stat === 'defense'
        ? copy('roster.statDefense')
        : stat === 'special'
          ? copy('roster.statSpecial')
          : copy('roster.statSpeed');
// Three letters, for a card as narrow as a phone.
const statShort = (stat) =>
  stat === 'hp'
    ? copy('approach.shortHp')
    : stat === 'attack'
      ? copy('approach.shortAttack')
      : stat === 'defense'
        ? copy('approach.shortDefense')
        : stat === 'special'
          ? copy('approach.shortSpecial')
          : copy('approach.shortSpeed');
/** What it is doing, in one line. A wild one's temperament leads the line. */
export function doingLine(doing, temperament) {
  if (doing === 'asleep') return copy('approach.doingAsleep');
  if (doing === 'shrine') return copy('approach.doingShrine');
  if (!Object.hasOwn(TEMPERAMENT_KEYS, temperament)) return copy('approach.doingQuiet');
  const t = temperamentName(temperament);
  switch (doing) {
    case 'alert':
      return copy('approach.doingAlert', { temperament: t });
    case 'chase':
      return copy('approach.doingChase', { temperament: t });
    case 'follow':
      return copy('approach.doingFollow', { temperament: t });
    case 'watch':
      return copy('approach.doingWatch', { temperament: t });
    case 'flee':
      return copy('approach.doingFlee', { temperament: t });
    case 'return':
      return copy('approach.doingReturn', { temperament: t });
    default:
      return copy('approach.doingRoam', { temperament: t });
  }
}
const gapLong = (gap) =>
  gap > 0
    ? copy('approach.gapAbove', { gap })
    : gap < 0
      ? copy('approach.gapBelow', { gap: -gap })
      : copy('approach.gapLevel');
const gapShort = (gap) =>
  gap > 0
    ? copy('approach.gapUp', { gap })
    : gap < 0
      ? copy('approach.gapDown', { gap: -gap })
      : copy('approach.gapSame');
const markOf = (mark) =>
  mark === 'owned'
    ? `${ball()}<span class="pk-sr">${esc(copy('approach.markOwned'))}</span>`
    : mark === 'seen'
      ? `<i class="pk-seen-dot"></i><span class="pk-sr">${esc(copy('approach.markSeen'))}</span>`
      : `<i class="pk-approach-new"></i><span class="pk-sr">${esc(copy('approach.markNew'))}</span>`;
const typeMark = (type) => {
  const t = slug(type || 'normal');
  return `<i class="pk-approach-movetype" title="${esc(typeName(t))}">${icon(typeIcon(t))}</i>`;
};
/** The bars share one scale: the largest figure on the card, the player's own included. */
function rows(stats) {
  const top = Math.max(1, ...stats.flatMap((s) => [num(s.value), num(s.mine)])),
    iv = esc(term('iv')),
    ev = esc(copy('approach.evGiven'));
  return stats
    .map((s) => {
      const fill = (100 * num(s.value)) / top,
        mine = s.mine == null ? '' : `<b style="left:${((100 * num(s.mine)) / top).toFixed(1)}%"></b>`,
        // More than the player's own figure: the number is printed in reverse.
        over = s.mine != null && s.value > s.mine ? ' class="over"' : '';
      return `<div${over} data-tip="kw:stat.${esc(s.stat)}"><dt><span>${esc(statLabel(s.stat))}</span><abbr aria-hidden="true">${esc(statShort(s.stat))}</abbr></dt><dd>${num(s.value)}</dd><span class="pk-approach-bar" aria-hidden="true"><i style="width:${fill.toFixed(1)}%"></i>${mine}</span><dd class="pk-approach-iv"><span class="pk-sr">${iv} </span>${
        s.iv == null
          ? `<span aria-label="${esc(copy('values.unknownLabel'))}">${esc(copy('values.unknown'))}</span>`
          : num(s.iv)
      }</dd><dd class="pk-approach-ev"><span class="pk-sr">${ev} </span>${
        s.gives == null ? '' : esc(copy('approach.evPlus', { ev: num(s.gives) }))
      }</dd></div>`;
    })
    .join('');
}
export function approachMarkup(f) {
  const name = speciesName(f.species),
    pips = f.tier
      ? `<span class="pk-approach-aura" data-tier="${num(f.tier)}" data-tip="kw:aura.${['blue', 'pink', 'red'][num(f.tier) - 1]}" title="${esc(copy('approach.aura'))}">${'<i></i>'.repeat(num(f.tier))}<span class="pk-sr">${esc(copy('approach.aura'))}</span></span>`
      : '';
  return `<div class="pk-approach-lid"><i></i><small>${esc(copy('fight.roleWild'))}</small></div><div class="pk-approach-name"><span class="pk-approach-id"><span class="pk-approach-mark">${markOf(f.mark)}</span><strong>${esc(name)}</strong></span>${pips}</div><div class="pk-approach-rank"><small>${esc(copy('roster.summaryNumber', { number: dexNo(num(f.number)) }))}</small><b class="pk-level" data-tip="kw:stat.level">${esc(copy('fight.level', { level: num(f.level) }))}</b>${
    f.gap == null
      ? ''
      : `<span class="pk-approach-gap"><b aria-hidden="true">${esc(gapShort(f.gap))}</b><span>${esc(gapLong(f.gap))}</span></span>`
  }</div><div class="pk-approach-types">${f.types.map(typeBadge).join('')}</div><p class="pk-approach-heads">${
    f.lead ? `<span class="pk-approach-key"><b aria-hidden="true"></b>${esc(copy('approach.yours', { species: speciesName(f.lead) }))}</span>` : '<span></span>'
  }<abbr aria-hidden="true" data-tip="kw:term.iv">${esc(term('iv'))}</abbr><abbr aria-hidden="true" data-tip="kw:term.ev">${esc(term('ev'))}</abbr></p><dl class="pk-approach-stats">${rows(f.stats)}</dl>${
    // Its own EVs. A wild one has earned none, so there is no row of zeros: one word says it.
    f.evs ? '' : `<p class="pk-approach-note" data-tip="kw:term.ev"><b>${esc(copy('approach.untrained'))}</b> <span>${esc(copy('approach.evNote'))}</span></p>`
  }<ul class="pk-approach-moves">${f.moves
    .map((m) => `<li data-tip="wild-move:${esc(m.move)}">${typeMark(m.type)}<span>${esc(moveName(m.move))}</span></li>`)
    .join('')}</ul><p class="pk-approach-mood"${
    Object.hasOwn(TEMPERAMENT_KEYS, f.temperament) ? ` data-tip="kw:temper.${esc(String(f.temperament).toLowerCase())}"` : ''
  }>${esc(doingLine(f.doing, f.temperament))}</p><p class="pk-approach-odds"><span data-tip="kw:term.catch">${esc(copy('approach.catch', { percent: num(f.catchPercent) }))}</span>${
    f.xp == null ? '' : `<span data-tip="kw:stat.xp">${esc(copy('approach.exp', { xp: num(f.xp) }))}</span>`
  }</p>`;
}
/** What a screen reader is told, once for each individual. */
export function approachSummary(f) {
  const stat = (i) => num(f.stats[i]?.value);
  return copy('approach.announce', {
    species: speciesName(f.species),
    level: num(f.level),
    types: f.types.map((t) => typeName(slug(t))).join(copy('approach.listJoin')),
    hp: stat(0),
    attack: stat(1),
    defense: stat(2),
    special: stat(3),
    speed: stat(4),
    moves: f.moves.map((m) => moveName(m.move)).join(copy('approach.listJoin')),
    doing: doingLine(f.doing, f.temperament),
  });
}
/**
 * `el` is the card, `say` the polite line beside it. show(facts, { side, time }) puts the card
 * up, hide(time) takes it down; both may be called on every frame. `side` is 'left' or 'right'
 * (or a function that gives one) and is read when a new individual takes the card. `time` is a
 * clock in seconds that runs only while the field does.
 */
export function approachCard(el, say) {
  let shown = null, // the facts on the card
    id = null,
    figures = '',
    doing = '',
    on = false,
    beat = 0,
    told = null,
    clock = 0,
    downAt = -Infinity;
  return {
    get on() {
      return on;
    },
    get facts() {
      return on ? shown : null;
    },
    show(facts, { side = 'left', time = 0 } = {}) {
      if (!facts) return this.hide(time);
      clock = time;
      if (on && facts === shown) return;
      const fresh = facts.id !== id;
      if (fresh || facts.figures !== figures) {
        el.innerHTML = approachMarkup(facts);
        figures = facts.figures;
        doing = facts.doing;
      } else if (facts.doing !== doing) {
        doing = facts.doing;
        el.querySelector('.pk-approach-mood').textContent = doingLine(doing, facts.temperament);
      }
      if (fresh) {
        id = facts.id;
        el.dataset.side = (typeof side === 'function' ? side() : side) === 'right' ? 'right' : 'left';
        // The stamp plays again for the one that takes the card over.
        el.dataset.beat = String((beat ^= 1));
      }
      if ((fresh || !on) && (told !== id || time - downAt >= APPROACH_QUIET)) {
        told = id;
        say.textContent = approachSummary(facts);
      }
      shown = facts;
      if (!on) {
        on = true;
        el.classList.add('on');
        el.setAttribute('aria-hidden', 'false');
      }
    },
    hide(time = clock) {
      if (!on) return;
      on = false;
      downAt = time;
      el.classList.remove('on');
      el.setAttribute('aria-hidden', 'true');
    },
  };
}
