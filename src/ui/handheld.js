// Shared controls and original vector emblems. There is no polling input loop.
import {
  action,
  esc,
  icon,
  num,
  clamp,
  speciesName,
  speciesOf,
  typeOf,
  typeBadge,
  partnerArt,
  slug,
  MIN_FILL,
} from './marks.js';
import {
  STATUS_KEYS,
  displayName,
  personName,
  statusCode,
  statusName,
} from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';
import { SHELL, STRIPE, EDGE, PLATES, ballDrawing } from '../art/ball-look.js';
export { esc, icon, num, clamp, speciesName, speciesOf, typeOf, typeBadge, partnerArt, slug };
export const btn = (op, label, value, opts = {}) => action(op, label, null, { value, ...opts });
export const menuRow = (op, label, value, opts = {}) =>
  btn(op, `<i class="pk-cursor" aria-hidden="true"></i><span>${label}</span>`, value, {
    ...opts,
    cls: `pk-row ${opts.cls || ''}`,
  });
export const dexNo = (n) => String(n).padStart(3, '0');
// The ball as a mark: the shell in its outline, the four stripes, the plate and its number.
// The stripes stop inside the outline. A sheet that shows the mark small hides `.pk-ball-no`.
const mark = ballDrawing(14, 14, 11.3, 10.1);
export const ball = (style = '') =>
  `<svg class="pk-ball ${style}" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><circle cx="14" cy="14" r="11.3" fill="var(--ball-base,${SHELL})" stroke="var(--ball-ink,${EDGE})" stroke-width="2.4"/><path d="${mark.stripes}" fill="var(--ball-stripe,${STRIPE})"/><rect ${mark.edge} fill="var(--ball-stripe,${EDGE})"/><rect ${mark.ground} fill="var(--ball-plate,${PLATES.ordinary})"/><path class="pk-ball-no" d="${mark.number}" fill="var(--ball-no,#fff)"/></svg>`;
const statusColors = {
  sleep: '#575d94',
  paralysis: '#92640d',
  poison: '#824776',
  burn: '#a04b32',
  freeze: '#34718a',
  fainted: '#85474b',
};
export function statusTag(m) {
  const key = m && m.hp === 0 ? 'fainted' : m?.status;
  if (!key) return '';
  // A status this edition does not know (an older save) is shown as it was written.
  const known = Object.hasOwn(STATUS_KEYS, key),
    code = known ? statusCode(key) : String(key).slice(0, 3).toUpperCase(),
    color = statusColors[key] || '#52687a',
    label = known ? statusName(key) : key;
  return `<svg class="pk-status"${known ? ` data-tip="kw:status.${key}"` : ''} role="img" aria-label="${esc(label)}" viewBox="0 0 39 18"><rect x=".8" y=".8" width="37.4" height="16.4" fill="${color}"/><text x="19.5" y="13" text-anchor="middle" fill="white" font-size="11" font-family="PocketInk,ui-monospace,monospace" font-weight="400">${esc(code)}</text></svg>`;
}
export function hpValues(m) {
  const max = Math.max(1, num(m?.maxHp, 1)),
    hp = clamp(m?.hp ?? max, 0, max),
    pct = (100 * hp) / max;
  // `fill` is the width that is drawn: one that still stands shows a sliver, however little is
  // left, so only a fainted one has an empty bar.
  return {
    max,
    hp,
    pct,
    fill: hp > 0 ? Math.max(pct, MIN_FILL) : 0,
    color: pct <= 20 ? '#dd444b' : pct <= 50 ? '#e9ac27' : '#38a875',
  };
}
export function meter(m, figures = true) {
  const { max, hp, fill, color } = hpValues(m);
  return `<div class="pk-vitals" data-tip="kw:stat.hp"><span class="pk-meter"><b>${copy('handheld.hp')}</b><span class="pk-track" role="meter" aria-label="${copy('handheld.hitPoints')}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${hp}"><i style="width:${fill}%;background:${color}"></i></span></span>${figures ? `<span class="pk-hpnum">${hp} / ${max}</span>` : ''}</div>`;
}
export function updateMeter(root, m) {
  if (!m) return;
  const { max, hp, fill, color } = hpValues(m),
    track = root.querySelector('.pk-track'),
    bar = track.firstElementChild,
    number = root.querySelector('.pk-hpnum');
  track.setAttribute('aria-valuenow', hp);
  track.setAttribute('aria-valuemax', max);
  bar.style.width = fill + '%';
  bar.style.backgroundColor = color;
  if (number) number.textContent = `${hp} / ${max}`;
}
export function expStrip(m) {
  const max = num(m?.xpNext),
    pct = max ? clamp((num(m.xp) / max) * 100, 0, 100) : 100;
  return `<div class="pk-exp" data-tip="kw:stat.xp" aria-label="${copy('handheld.experience', { xp: num(m?.xp), next: max })}"><b>${copy('handheld.exp')}</b><span><i style="width:${pct}%"></i></span></div>`;
}
/** The ID of a place (its English name in the atlas); placeLabel is what the player reads. */
export function labelOf(place) {
  return typeof place === 'string' ? place : place?.name || place?.town?.name || 'Pallet Town';
}
export const placeLabel = (place) => displayName(labelOf(place));
export function trainerName(state, info) {
  // 'Red' is the player's ID in the cast; a name the player was given would be shown as written.
  return String(info.trainerName || state.trainerName || state.player?.name || personName('Red'));
}
export function duration(sec) {
  sec = Math.max(0, Math.floor(num(sec)));
  return `${Math.floor(sec / 3600)}:${String(Math.floor(sec / 60) % 60).padStart(2, '0')}`;
}
export const words = (x) =>
  typeof x === 'string'
    ? x
    : Array.isArray(x)
      ? x.map(words).join(' ')
      : String(x?.text ?? x?.message ?? x ?? '');
export function focus(node, reveal = true) {
  if (!node || node.disabled || !node.isConnected) return;
  try {
    node.focus({ preventScroll: true });
  } catch {
    node.focus?.();
  }
  if (reveal) node.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
}
/** Milliseconds a letter of dialogue takes at each typed text speed. Instant has none. */
export const TEXT_PACE = Object.freeze({ slow: 36, normal: 21, fast: 10 });
export function printer(win, node) {
  let timer = 0,
    value = '',
    pos = 0,
    onDone = null;
  const stop = () => {
    win.clearTimeout(timer);
    timer = 0;
  };
  // Tells a waiting owner, once, that the whole line is on screen.
  const fire = () => {
    const f = onDone;
    onDone = null;
    f?.();
  };
  function finish() {
    stop();
    node.textContent = value;
    pos = value.length;
    fire();
  }
  return {
    set(s, speed = 'normal', instant = false, done = null) {
      s = words(s);
      if (s === value) {
        onDone = done;
        if (pos >= value.length) fire();
        return;
      }
      stop();
      value = s;
      pos = 0;
      onDone = done;
      if (instant || speed === 'instant') {
        finish();
        return;
      }
      node.textContent = '';
      const start = Date.now(),
        interval = TEXT_PACE[speed] || TEXT_PACE.normal;
      function tick() {
        pos = Math.min(value.length, 1 + Math.floor((Date.now() - start) / interval));
        node.textContent = value.slice(0, pos);
        if (pos < value.length) timer = win.setTimeout(tick, Math.max(12, interval));
        else {
          timer = 0;
          fire();
        }
      }
      tick();
    },
    finish,
    writing: () => pos < value.length,
    clear() {
      stop();
      value = '';
      pos = 0;
      onDone = null;
      node.textContent = '';
    },
  };
}
// Where a sentence ends inside a line: its mark, a closing quote if any, then a space. A
// period after a short capitalised word is a title or a measure ("Mr.", "Mt.", "Lv.", "No.",
// "Pvt.", "S.S."), not an end.
const SENTENCE_END = /([^\s]*)([.!?…]["”’)]?) (?=\S)/g;
const abbreviated = (word) => /^[A-Z][A-Za-z]{0,2}$/.test(word) || word.includes('.');
/**
 * Speech as pages of at most `length` characters. A page that cannot hold the rest ends with
 * a sentence where one ends in its second half, and otherwise at its last whole word: a page
 * is never turned in the middle of "I am only telling / you." when it need not be.
 */
export function splitSpeech(s, length) {
  const parts = [];
  let rest = words(s).trim().replace(/\s+/g, ' ');
  while (rest.length > length) {
    // The last word that fits (or the whole of a word longer than a page).
    let cut = rest.lastIndexOf(' ', length);
    if (cut <= 0) cut = rest.indexOf(' ', length);
    if (cut < 0) break;
    const head = rest.slice(0, cut + 1);
    let end = -1;
    for (const m of head.matchAll(SENTENCE_END))
      if (!(m[2][0] === '.' && abbreviated(m[1]))) end = m.index + m[0].length - 1;
    if (end >= length * 0.5) cut = end;
    else {
      // Cut at a word: a title is not left behind without its name ("…said Mr." / "Fuji").
      const before = rest.lastIndexOf(' ', cut - 1),
        last = rest.slice(before + 1, cut);
      if (before > 0 && last.endsWith('.') && abbreviated(last.slice(0, -1))) cut = before;
    }
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut + 1);
  }
  if (rest || !parts.length) parts.push(rest);
  return parts;
}
export function thumbInput(root, dispatch) {
  const stick = root.querySelector('.fu-stick'),
    run = root.querySelector('.fu-touch-run');
  let move = null,
    sprint = null;
  function resetMove() {
    if (move === null) return;
    move = null;
    stick.style.setProperty('--x', '0px');
    stick.style.setProperty('--y', '0px');
    dispatch('joystick', { x: 0, z: 0 });
  }
  function resetRun() {
    if (sprint === null) return;
    sprint = null;
    run.classList.remove('held');
    dispatch('sprint', false);
  }
  function track(e) {
    if (move !== e.pointerId) return;
    let r = stick.getBoundingClientRect(),
      rad = Math.max(1, r.width * 0.32),
      x = (e.clientX - r.left - r.width / 2) / rad,
      z = (e.clientY - r.top - r.height / 2) / rad,
      len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    if (len < 0.1) x = z = 0;
    stick.style.setProperty('--x', x * rad + 'px');
    stick.style.setProperty('--y', z * rad + 'px');
    dispatch('joystick', { x, z });
  }
  function capture(node, e) {
    try {
      node.setPointerCapture(e.pointerId);
    } catch {}
    e.preventDefault();
  }
  stick.onpointerdown = (e) => {
    if (move !== null || e.button !== 0) return;
    move = e.pointerId;
    capture(stick, e);
    track(e);
  };
  stick.onpointermove = track;
  run.onpointerdown = (e) => {
    if (sprint !== null || e.button !== 0) return;
    sprint = e.pointerId;
    capture(run, e);
    run.classList.add('held');
    dispatch('sprint', true);
  };
  const win = root.ownerDocument.defaultView;
  const release = (e) => {
    if (e.pointerId === move) resetMove();
    if (e.pointerId === sprint) resetRun();
  };
  // Capture can fail or be transferred. End only the finger which lifted, even outside the pad.
  for (const evt of ['pointerup', 'pointercancel', 'lostpointercapture'])
    win.addEventListener(evt, release, true);
  run.addEventListener('keydown', (e) => {
    if (!['Space', 'Enter'].includes(e.code)) return;
    e.preventDefault();
    if (sprint !== null || e.repeat) return;
    sprint = e.code;
    run.classList.add('held');
    dispatch('sprint', true);
  });
  run.addEventListener('keyup', (e) => {
    if (e.code === sprint) resetRun();
  });
  run.addEventListener('blur', () => {
    if (typeof sprint === 'string') resetRun();
  });
  const reset = () => {
    resetMove();
    resetRun();
  };
  win.addEventListener('blur', reset);
  win.addEventListener('pagehide', reset);
  root.ownerDocument.addEventListener('visibilitychange', () => {
    if (root.ownerDocument.hidden) reset();
  });
  return reset;
}
