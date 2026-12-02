// Compile a named score into the battle renderer's existing two instance buffers. The ink is
// local to the actors: no camera callbacks, point lights, screen quads or random numbers.
import {
  UP,
  TAU,
  add,
  sub,
  mul,
  mid,
  len,
  hue,
  BEAM,
  SPAN,
  RING,
  FLOOR,
  PUFF,
  LEAF,
  DROP,
  STAR,
  CRYSTAL,
} from '../render/effect-kit.js';
import { markIndex } from './marks.js';
import { materialAccent } from './material-accents.js';
import { scoreFor, moveTiming, resolution } from './scores.js';
export const MARK = 13;
export const MOVE_BUDGET = Object.freeze({ normal: 84, low: 48, reduced: 1, solids: 8 });
const pigments = {
  ochre: ['#a55331', '#ffdf9b'],
  coral: ['#c94b44', '#ffce95'],
  ivory: ['#dba56e', '#fff4ce'],
  gold: ['#e6a71c', '#fff0a2'],
  ember: ['#ef6426', '#ffe071'],
  ice: ['#4cabc6', '#e6fbff'],
  amber: ['#edb627', '#fff4a0'],
  iron: ['#788294', '#ecded0'],
  mint: ['#65b6a9', '#dffbed'],
  leaf: ['#4e9b54', '#d4ed89'],
  sky: ['#4eacd3', '#dbf6ff'],
  sand: ['#ae8251', '#efdaac'],
  soil: ['#8e6949', '#dbc397'],
  plum: ['#8c57ad', '#ded0ff'],
  honey: ['#d99b33', '#fff1bb'],
  toxin: ['#9862b2', '#e1c9f3'],
  lilac: ['#9e85c7', '#f1e6ff'],
  lime: ['#8aab3d', '#e5f597'],
  mist: ['#a6bfcc', '#f2faff'],
  ocean: ['#297eae', '#bce9fa'],
  frost: ['#7faecd', '#effaff'],
  orchid: ['#ae6bb3', '#fbcef3'],
  polar: ['#59bcb7', '#edbded'],
  jade: ['#63a77c', '#d6f4c4'],
  silk: ['#c8c6a8', '#fff9d5'],
  rose: ['#ca7085', '#ffcfcd'],
  cobalt: ['#596fae', '#a4efe3'],
  ash: ['#80808a', '#cec3d4'],
  silver: ['#a0a7b3', '#eaf5ff'],
};
const paths = {
  // [upward arc, lateral arc, lateral wave count, floor share, lane separation]
  jab: [0, 0, 0, 0, 0.12],
  surge: [0.06, 0, 0, 0, 0.18],
  sweep: [0.25, 0.95, 0, 0, 0.42],
  rake: [0.64, -0.23, 0, 0, 0.32],
  scythe: [0.88, 0.72, 0, 0, 0.34],
  lob: [1.72, 0.14, 0, 0, 0.32],
  vault: [2.4, 0.23, 0, 0, 0.32],
  skim: [0.12, 0.28, 0, 0.9, 0.38],
  back: [0.57, 1.2, 0, 0, 0.55],
  pair: [0.32, 0.1, 0, 0, 0.64],
  fan: [0.35, 0.13, 0, 0, 1.12],
  tri: [0.38, 0.22, 0, 0, 1.12],
  coil: [0.33, 0.88, 1.5, 0, 0.63],
  wheel: [0.64, 0.92, 1, 0, 0.74],
  ribbon: [0.22, 0.86, 1, 0, 0.48],
  tether: [0.1, 0.44, 0.5, 0, 0.21],
  jet: [0.18, 0.08, 0, 0, 0.23],
  beam: [0, 0, 0, 0, 0.13],
  fork: [0.26, 0.45, 1.5, 0, 0.44],
  voice: [0.26, 0.08, 0, 0, 0.35],
  gaze: [0, 0, 0, 0, 0.08],
  powder: [0.98, 0.52, 0.5, 0, 1.4],
  wash: [0.64, 0.35, 0, 0.62, 1.4],
  drop: [1.25, 0.2, 0, 0, 0.45],
  sky: [1.9, 0.2, 0, 0, 0.7],
  seam: [0, 0.35, 1, 1, 0.36],
  burrow: [0, 0.52, 0.5, 1, 0.42],
  mirror: [0.42, 0.62, 0, 0, 0.45],
  shellcast: [0.32, 1.2, 0, 0, 0.8],
  pincer: [0.12, 1.1, 0, 0, 0.85],
  veil: [0.56, 0.55, 0.5, 0, 0.62],
  burst: [0.3, 0, 0, 0, 0.8],
  orbit: [0.8, 1.6, 1, 0, 0.8],
  rise: [0.9, 0.2, 0, 0, 0.4],
  shell: [0.4, 0.6, 0, 0, 0.65],
  plane: [0.6, 0.25, 0, 0, 0.55],
};
const finishes = {
  // [silhouette left at contact, spacing, fall or lift, count, secondary treatment]
  stamp: ['palm', 0.38, 0.1, 1, 'ring'],
  notch: ['claw', 0.51, -0.16, 2, 'cut'],
  cleft: ['edge', 0.72, -0.32, 2, 'cut'],
  split: ['edge', 0.62, 0.35, 2, 'part'],
  press: ['shock', 0.72, 0, 1, 'ring'],
  streak: ['arrow', 0.8, 0.14, 2, 'wake'],
  scatter: ['grain', 1.05, -0.62, 4, 'chips'],
  cinder: ['coal', 0.82, 1.05, 4, 'embers'],
  frost: ['flake', 0.8, 0.25, 3, 'chips'],
  spark: ['zig', 0.64, 0.46, 3, 'arcs'],
  clasp: ['brackets', 0.54, 0, 2, 'close'],
  slice: ['blade', 0.83, 0.22, 2, 'cut'],
  drift: ['feather', 0.8, -0.42, 3, 'fall'],
  lift: ['gust', 0.67, 0.94, 2, 'rise'],
  settle: ['ripple', 0.63, -0.17, 1, 'floor'],
  snap: ['spark', 0.62, 0.25, 2, 'snap'],
  crater: ['crack', 1.05, 0.32, 3, 'floor'],
  sweep: ['gust', 0.7, 0.15, 2, 'sweep'],
  skid: ['scuff', 0.76, -0.12, 2, 'floor'],
  prick: ['needle', 0.28, 0.16, 1, 'snap'],
  wane: ['ripple', 0.42, -0.68, 2, 'sink'],
  sleep: ['moon', 0.55, -0.23, 2, 'float'],
  wobble: ['spiral', 0.72, 0.35, 2, 'turn'],
  seal: ['aperture', 0.52, 0, 1, 'close'],
  etch: ['droplet', 0.65, -0.57, 3, 'pool'],
  splash: ['droplet', 1.02, 0.83, 4, 'splash'],
  foam: ['bubble', 0.98, 0.68, 4, 'foam'],
  iris: ['prism', 0.78, 0.48, 3, 'part'],
  siphon: ['bead', 0.46, 0, 2, 'join'],
  bloom: ['sprout', 0.54, 0.85, 2, 'rise'],
  rise: ['star', 0.48, 0.89, 3, 'rise'],
  wilt: ['grain', 0.58, -0.61, 3, 'sink'],
  bind: ['knot', 0.45, 0.06, 2, 'close'],
  chip: ['pebble', 0.86, 0.67, 3, 'chips'],
  ray: ['sun', 0.55, 0.06, 2, 'arcs'],
  fold: ['pane', 0.57, -0.17, 2, 'join'],
  eclipse: ['mask', 0.48, 0.12, 1, 'close'],
  mend: ['cross', 0.61, 0.7, 3, 'rise'],
  guard: ['facets', 0.69, 0.1, 2, 'close'],
  veil: ['cloud', 0.82, -0.3, 3, 'fall'],
  copy: ['twin', 0.66, 0.4, 2, 'join'],
};
// A residual/status turn is not another attack. Keep it on the affected actor only.
export function drawCondition(e, beat) {
  const pair = {
    sleep: ['moon', '#b097c2'],
    paralysis: ['zig', '#e5bd52'],
    poison: ['droplet', '#ad79af'],
  }[beat.cause];
  if (!pair) return;
  const k = Math.min(0.58, 0.22 + 0.14 * Math.sqrt(e.fromSize));
  e.sprite({
    at: add(e.A, UP, k * 0.4),
    life: 0.4,
    size: k,
    shape: MARK,
    param: markIndex[pair[0]],
    v: e.calm ? undefined : [0, 0.18, 0],
    cover: 0.9,
    own: 0.58,
    c0: hue(pair[1], 1, 0.8),
  });
}
export const hasInk = (s) =>
  !!(paths[s.path] && finishes[s.landing] && pigments[s.ink] && markIndex[s.mark] !== undefined);
const pi = Math.PI;
/** `e.A` and `e.B` always point to the user and the opponent (even on a self move).
 * `floorFrom` and `floor` are their independent stage elevations, not a single world y=0. */
export function drawMove(e, beat, low = false) {
  const s = scoreFor(beat.move);
  if (!s) return;
  const result = resolution(beat),
    reduced = e.calm,
    tm = moveTiming(beat, reduced),
    [body, light] = pigments[s.ink],
    self = beat.on === 'self' || s.target === 'self',
    me = e.A,
    other = e.B,
    toward = e.f[0] < 0 ? -1 : 1,
    size = self ? e.fromSize : e.size,
    k = Math.min(0.66, 0.23 + 0.16 * Math.sqrt(size)),
    ownK = Math.min(0.66, 0.23 + 0.16 * Math.sqrt(e.fromSize)),
    floorA = e.floorFrom + 0.038,
    floorB = self ? floorA : e.floor + 0.038,
    foot = (p, h) => [p[0], h, p[2]],
    move = (p, side = 0, up = 0, forth = 0) => add(add(add(p, e.s, side), UP, up), e.f, forth),
    sprite = (mark, pos, t, life, radius, options = {}) =>
      e.sprite({
        at: pos,
        t,
        life,
        shape: MARK,
        param: markIndex[mark],
        size: radius,
        angle: toward === 1 ? 0 : Math.PI,
        cover: 0.96,
        own: 0.7,
        c0: hue(body, 1.15, 0.95),
        ...options,
      }),
    line = (p, q, t, life, r, color = body, alpha = 0.87) => {
      if (len(sub(q, p)) < 0.002) return;
      e.sprite({
        at: p,
        v: sub(q, p),
        t,
        life,
        size: r,
        shape: BEAM,
        lie: SPAN,
        param: 0.08,
        cover: 0.84,
        own: 0.72,
        c0: hue(color, 1.12, alpha),
      });
    },
    hoop = (p, t, life, r, to, flat = false, color = light) =>
      e.sprite({
        at: p,
        t,
        life,
        size: r,
        grow: to,
        shape: RING,
        lie: flat ? FLOOR : 0,
        param: 0.12,
        cover: 0.74,
        own: 0.65,
        c0: hue(color, 1.05, 0.72),
      });
  // Reduced motion is a single stationary matte mark with a long fade, never a smaller barrage.
  // Use a failed/immune/miss mark at the actor, not on a target that never received the move.
  if (reduced) {
    const follow = beat.kind === 'heal' || beat.kind === 'hurt';
    const p = follow || result !== 'land' || self ? me : other;
    sprite(
      follow && beat.cause === 'drain' ? 'bead' : s.mark,
      move(p, 0, k * 0.25),
      follow ? 0 : tm.land,
      0.28,
      k * 0.82,
      {
        angle: 0,
        own: 0.42,
        cover: 0.93,
        c0: hue(result === 'land' || follow ? body : '#a3a7ab', 0.88, 0.75),
      },
    );
    return;
  }
  // These notes are emitted by the real rules, AFTER damage and only for an actual heal/recoil.
  if (beat.kind === 'heal' && beat.cause === 'drain') {
    const n = s.name === 'Mega Drain' ? 3 : s.name === 'Leech Life' ? 2 : 1,
      arrive = 0.32;
    for (let i = 0; i < n; i++) {
      const bend = move([0, 0, 0], (i - (n - 1) / 2) * k * 1.8, k * 0.8);
      sprite(
        s.name === 'Leech Life' ? 'barb' : 'bead',
        other,
        0,
        arrive,
        k * (n === 1 ? 0.76 : 0.55),
        {
          ...e.bendTo(other, me, arrive, bend),
          grow: ownK * 0.36,
          c1: hue(light, 1, 0.7),
        },
      );
    }
    hoop(me, arrive, 0.31, ownK * 0.8, ownK * 0.22);
    return;
  }
  if (beat.kind === 'hurt') {
    sprite('scuff', move(me, 0, ownK * 0.25), 0, 0.34, ownK * 0.95, { angle: -0.45 * toward });
    return;
  }
  const { wind, flight, tail, land } = tm,
    reverse = s.path === 'mirror';
  // Pose and local anticipation read even when the rules refuse the outcome.
  const origin = move(me, 0, Math.min(0.1, e.fromSize * 0.08), Math.min(0.2, e.fromSize * 0.1));
  const kindle = self ? 'bead' : s.path === 'sky' ? 'spark' : s.mark;
  sprite(kindle, origin, 0, wind + 0.07, ownK * 0.49, {
    grow: ownK * 0.74,
    angle: 0.08 * toward,
    spin: toward * 0.32,
    c0: hue(body, 1, 0.72),
  });
  if (result === 'held' || result === 'hold') {
    // Charge/recharge and failure are not hits. Stop the gesture at the user's side.
    if (result === 'hold') hoop(origin, wind, 0.36, ownK * 1.1, ownK * 0.48);
    return;
  }
  let a = reverse ? other : origin,
    b = self ? me : other;
  if (s.target === 'field') b = mid(me, other, 0.58);
  if (result === 'immune') b = mid(me, other, 0.59);
  if (result === 'miss')
    b = move(other, Math.min(1.7, 0.69 + 0.34 * e.size), 0.18 + e.size * 0.24, 0.23);
  const p = s.path,
    [arc, bend, waves, lowPath, spread] = paths[p];
  if (p === 'sky' || p === 'drop') {
    // A descending weather column still has a visible command at its source.
    a = move(b, -0.38 * k, Math.min(2.05, 0.74 + 0.42 * e.size), p === 'sky' ? -0.55 : -0.16);
  }
  const anchor = self && !reverse ? me : b,
    floorEnd = foot(b, floorB);
  function route(q, lane = 0) {
    const sin = Math.sin(pi * q),
      arch = 4 * q * (1 - q);
    if (self && !reverse) {
      let r = k * (0.8 + 0.38 * Math.abs(lane));
      const ph = (q * 1.1 + lane * 0.18) * TAU;
      if (p === 'rise') return move(me, lane * r * 0.65, (-0.55 + 1.5 * q) * k, 0);
      if (p === 'plane')
        return move(me, lane * r, (-0.55 + 1.15 * q) * k, 0.3 + r * (1 - 0.35 * q));
      if (p === 'shell') r *= 1.55 - 0.92 * q;
      if (p === 'veil') return move(me, lane * r, (0.82 - 1.26 * q) * k, 0.14);
      return move(me, r * Math.cos(ph), k * 0.32 * Math.sin(ph) + k * 0.52 * q, r * Math.sin(ph));
    }
    const u = mid(a, b, q),
      freq = waves ? Math.sin(TAU * waves * q) : 1;
    if (lowPath)
      u[1] = u[1] * (1 - lowPath * arch) + (floorA + (floorB - floorA) * q) * lowPath * arch;
    if (p === 'seam' || p === 'burrow') u[1] = floorA + (floorB - floorA) * q;
    if (p === 'drop' && s.take === 'stamp') u[1] = a[1] + (floorB - a[1]) * q;
    const loft =
      k *
      (arc * arch +
        lane * 0.29 * sin +
        (p === 'coil' || p === 'wheel' ? 0.64 * Math.sin(TAU * (q + lane * 0.21)) * sin : 0));
    const side =
      k * (arch * bend * freq + lane * spread * (p === 'powder' ? 0.55 + sin * 0.5 : sin));
    return move(u, side, loft);
  }
  const spriteFlight = (
    lane = 0,
    q0 = 0,
    q1 = 1,
    mark = s.mark,
    scale = 1,
    spin = 0,
    angle = 0,
  ) => {
    const f = route(q0, lane),
      t = route(q1, lane),
      midpoint = route((q0 + q1) / 2, lane),
      T = (q1 - q0) * flight;
    sprite(mark, f, wind + q0 * flight, T + 0.006, k * scale, {
      ...e.bendTo(f, t, T, mul(sub(midpoint, mid(f, t, 0.5)), 2)),
      angle: toward > 0 ? angle : pi - angle,
      spin: spin * toward,
      c1: hue(light, 1, 0.78),
    });
  };
  const ribbon = (lane, n, width, color = body, persist = 0.26, start = 0, end = 1) => {
    for (let i = 0; i < n; i++) {
      const q = start + ((end - start) * i) / n,
        u = start + ((end - start) * (i + 1)) / n;
      line(
        route(q, lane),
        route(u, lane),
        wind + q * flight,
        persist,
        k * width * (1 - 0.48 * q),
        color,
      );
    }
  };
  const sideCount = low ? 3 : 5;
  if (self && !reverse) {
    const n = low ? 3 : 5;
    for (let i = 0; i < n; i++)
      spriteFlight((i / (n - 1) - 0.5) * 2, 0.08 * (i % 2), 1, s.mark, 0.5 + 0.07 * (i % 2), 0.4);
    if (p === 'orbit') ribbon(-0.45, low ? 5 : 9, 0.14, light, 0.24);
    if (p === 'plane') {
      const x = route(1, -1),
        y = route(1, 1),
        z = route(0, -1),
        w = route(0, 1);
      for (const [i, j] of [
        [x, y],
        [y, w],
        [w, z],
        [z, x],
      ])
        line(i, j, wind + 0.08, flight + 0.1, k * 0.16);
    }
  } else if (
    p === 'beam' ||
    p === 'fork' ||
    p === 'jet' ||
    p === 'tether' ||
    p === 'ribbon' ||
    p === 'gaze' ||
    p === 'mirror' ||
    p === 'back'
  ) {
    const n = low ? 4 : 8;
    ribbon(
      0,
      n,
      p === 'beam' ? 0.54 : p === 'jet' ? 0.38 : p === 'gaze' ? 0.064 : 0.2,
      body,
      p === 'gaze' ? 0.18 : flight * 0.87,
    );
    if (p !== 'gaze')
      ribbon(p === 'ribbon' ? 0.8 : 0.09, n, p === 'beam' ? 0.16 : 0.083, light, flight * 0.68);
    if (p === 'fork') {
      for (const [q, sign] of [
        [0.32, 1],
        [0.61, -1],
      ]) {
        const h = route(q),
          j = move(route(q + 0.06), sign * 0.35 * k, sign * 0.52 * k),
          m = move(route(q + 0.13), sign * 0.63 * k, sign * 0.72 * k);
        line(h, j, wind + q * flight, 0.2, k * 0.15, light);
        line(j, m, wind + (q + 0.03) * flight, 0.17, k * 0.09, body);
      }
    }
    if (p === 'jet')
      for (let i = 0; i < (low ? 3 : 5); i++) {
        const q = (i + 1) / (low ? 4 : 6);
        sprite(
          s.mark,
          route(q, (i % 2 ? 1 : -1) * 0.36),
          wind + q * flight,
          flight * 0.62,
          k * (0.45 + 0.35 * q),
          { grow: k * 0.35 },
        );
      }
    spriteFlight(0, 0, 1, s.mark, p === 'gaze' ? 0.65 : 0.87);
    if (p === 'back' && result === 'land') {
      const T = tail * 0.89;
      sprite(s.mark, b, land, T, k * 0.7, {
        ...e.bendTo(b, a, T, mul(e.s, -k * 1.3)),
        spin: -5 * toward,
      });
    }
  } else if (
    p === 'powder' ||
    p === 'fan' ||
    p === 'pair' ||
    p === 'tri' ||
    p === 'pincer' ||
    p === 'shellcast'
  ) {
    const n =
      p === 'pair' || p === 'pincer' || p === 'shellcast'
        ? 2
        : p === 'tri'
          ? 3
          : p === 'powder'
            ? low
              ? 6
              : 9
            : sideCount;
    const tri = ['flame', 'crystal', 'bolt'];
    for (let i = 0; i < n; i++) {
      const z = (i / (n - 1) - 0.5) * 2,
        q = p === 'powder' ? (i % 3) * 0.054 : 0;
      if (p === 'pincer' || p === 'shellcast') {
        const side = i ? 1 : -1,
          start = move(mid(a, b, 0.7), side * k * 1.5, side * k * 0.68);
        sprite(s.mark, start, wind, flight, k * 0.97, {
          ...e.bendTo(start, b, flight, mul(UP, 0.48 * k)),
          angle: i ? pi : 0,
          spin: side * 0.4,
          c1: hue(light, 1, 0.72),
        });
      } else if (p === 'powder' || p === 'tri') {
        const end = move(
          b,
          z * k * (p === 'tri' ? 0.48 : 1.08),
          (p === 'tri' ? (i === 1 ? 0.56 : -0.24) : ((i % 3) - 1) * 0.45) * k,
        );
        const start = move(a, ((i % 3) - 1) * k * 0.32, 0),
          T = flight * (1 - q);
        sprite(
          p === 'tri' ? tri[i] : s.mark,
          start,
          wind + q * flight,
          T,
          k * (p === 'tri' ? 0.56 : 0.38),
          {
            ...e.bendTo(
              start,
              end,
              T,
              move([0, 0, 0], z * k * 0.9, k * (p === 'tri' ? 0.22 : 1.65)),
            ),
            spin: z * 0.8,
            angle: z * 0.7,
            c1: hue(p === 'tri' ? ['#ffb37c', '#a5d9ff', '#eac756'][i] : light, 1, 0.78),
          },
        );
      } else {
        // A salvo, not additional rules hits. Its tracks arrive together from separated sides.
        const start = move(a, z * k * 0.32, z * k * 0.33),
          end = move(b, z * k * 0.3, z * k * 0.33);
        sprite(s.mark, start, wind, flight, k * (p === 'pair' ? 0.69 : 0.57), {
          ...e.bendTo(start, end, flight, move([0, 0, 0], z * k * spread, k * (0.38 + z * 0.7))),
          angle: toward > 0 ? z * 0.41 : pi - z * 0.41,
          c1: hue(light, 1, 0.72),
        });
      }
    }
  } else if (p === 'seam' || p === 'burrow') {
    const n = low ? 5 : 8;
    ribbon(0, n, p === 'seam' ? 0.26 : 0.15, body, 0.3);
    for (let i = 0; i < n; i++) {
      const q = (i + 0.4) / n,
        z = i % 2 ? 1 : -1,
        pos = route(q);
      sprite(s.mark, move(pos, z * 0.08, 0.05), wind + q * flight, 0.27, k * (0.42 + 0.2 * q), {
        grow: k * 0.78,
        angle: z * 0.26,
      });
      if (i % 2 === 0)
        e.piece({
          at: pos,
          v: [0.14 * z, 0.86, 0],
          a: [0, -4, 0],
          t: wind + q * flight,
          life: 0.33,
          scale: k * 0.22,
          tint: hue(body),
        });
    }
  } else if (p === 'sky' || p === 'drop') {
    const n = s.mark === 'boulder' ? 3 : p === 'drop' && s.take === 'sow' ? (low ? 4 : 7) : 1;
    if (p === 'sky')
      line(origin, move(origin, 0, k * 0.97), wind * 0.3, wind * 0.95, k * 0.13, light);
    for (let i = 0; i < n; i++) {
      const z = i - (n - 1) / 2,
        f = move(a, z * k * 0.77, z * k * 0.16),
        end = move(b, z * k * 0.32, 0),
        T = flight * (1 - i * 0.037);
      const mark = s.mark === 'bolt' ? 'fork' : null;
      if (mark) {
        const bend = move(mid(f, end, 0.45), k * 0.81, 0, k * 0.51),
          elbow = move(mid(f, end, 0.67), -k * 0.45, k * 0.32);
        line(f, bend, wind, T * 0.96, k * 0.32);
        line(bend, elbow, wind + T * 0.29, T * 0.74, k * 0.3, light);
        line(elbow, end, wind + T * 0.55, T * 0.63, k * 0.22);
      }
      sprite(s.mark, f, wind + flight - T, T, k * (n > 1 ? 0.72 : 0.98), {
        ...e.throwTo(f, end, T, 0.04),
        angle: mark ? -0.35 : z * 0.29,
        spin: n > 1 ? z : 0,
        c1: hue(light, 1, 0.77),
      });
    }
  } else if (p === 'voice' || p === 'wash' || p === 'veil' || p === 'burst') {
    const n = low ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const q = (i + 0.6) / (n + 0.3),
        pos = route(q),
        t = wind + q * flight;
      if (p === 'voice' || p === 'burst')
        hoop(pos, t, flight * 0.7, k * 0.34, k * (0.72 + q * 0.95));
      else
        sprite(s.mark, pos, t, 0.29, k * (0.38 + q * 0.64), {
          grow: k * (0.65 + q * 0.84),
          angle: (p === 'wash' ? 0.13 : 0.42) * toward,
          c0: hue(i % 2 ? light : body, 1, 0.72),
        });
    }
    spriteFlight(0, 0, 1, s.mark, 0.77);
  } else {
    const spin =
      p === 'wheel' ? 3.25 : p === 'coil' ? 2 : p === 'lob' ? (s.mark === 'pebble' ? 3 : 0.65) : 0;
    ribbon(-0.16, low ? 3 : 5, p === 'surge' ? 0.21 : 0.13, light, 0.18);
    if (p === 'coil' || p === 'wheel') ribbon(0.6, low ? 5 : 8, 0.18, body, 0.25);
    spriteFlight(
      0,
      0,
      1,
      s.mark,
      p === 'scythe' || p === 'vault' ? 1.07 : 0.88,
      spin,
      p === 'rake' ? -0.58 : 0,
    );
    if (['pebble', 'boulder', 'crystal'].includes(s.mark) && p === 'lob')
      e.piece({
        at: a,
        ...e.throwTo(a, b, flight, k * arc),
        t: wind,
        life: flight,
        scale: k * 0.54,
        spin: 3.7,
        tint: hue(body),
        form: s.mark === 'crystal' ? CRYSTAL : 0,
      });
  }
  materialAccent(s.name, e, {
    a,
    b,
    k,
    body,
    light,
    wind,
    flight,
    tail,
    land,
    route,
    move,
    line,
    low,
    landed: result === 'land',
  });
  if (result !== 'land') return; // a miss/no-effect never stamps, recoils, sleeps or heals the recipient
  const [mark, spreadOut, rise, n0, style] = finishes[s.landing],
    n = Math.min(low ? 3 : 4, n0),
    floorStyle = ['floor', 'pool'].includes(style),
    center = floorStyle ? floorEnd : anchor;
  const radius = k * (['weight', 'storm', 'charge'].includes(s.meter) ? 1.18 : 1);
  if (['ring', 'floor', 'pool', 'foam', 'splash', 'close', 'join'].includes(style))
    hoop(
      center,
      land,
      tail * 0.92,
      radius * (style === 'close' || style === 'join' ? 1.15 : 0.31),
      radius * (style === 'close' || style === 'join' ? 0.35 : 1.38),
      floorStyle,
    );
  if (style === 'cut' || style === 'sweep') {
    line(
      move(center, -k * 0.49, k * 0.61, -k * 0.6),
      move(center, k * 0.49, -k * 0.55, k * 0.6),
      land,
      tail * 0.74,
      k * 0.14,
      light,
    );
  }
  const sourceMark = [
    'cinder',
    'foam',
    'drift',
    'siphon',
    'splash',
    'notch',
    'slice',
    'copy',
    'prick',
    'mend',
    'stamp',
    'press',
  ].includes(s.landing)
    ? s.mark
    : mark;
  for (let i = 0; i < n; i++) {
    const z = n === 1 ? 0 : (2 * i) / (n - 1) - 1,
      v = move(
        [0, 0, 0],
        z * k * spreadOut * 2.1,
        k * (rise + 0.21 * Math.abs(z)) * 2.1,
        z * k * 1.12,
      ),
      pos = move(center, z * k * 0.25, k * (floorStyle ? 0.14 : 0.09), z * k * 0.36);
    sprite(
      i === 0 ? sourceMark : mark,
      pos,
      land + i * 0.011,
      tail * (1 - i * 0.06),
      radius * (i === 0 ? 0.98 : 0.55),
      {
        v,
        a: ['chips', 'splash', 'fall', 'embers'].includes(style) ? [0, -1.85, 0] : undefined,
        grow: radius * (style === 'join' ? 0.19 : 0.63),
        angle: (i === 0 ? 0 : i % 2 ? -0.36 : 0.44) * toward,
        spin: style === 'turn' ? 1.65 * toward : z * 0.45,
        c0: hue(i === 0 ? body : light, 1.1, 0.91),
        c1: hue(body, 1, 0),
      },
    );
  }
  if (style === 'chips' || style === 'splash' || style === 'embers') {
    for (let i = 0; i < (low ? 2 : 4); i++) {
      const a = i * 2.4,
        v = [Math.cos(a) * k * 2, (1.1 + 0.34 * (i % 2)) * k * 3, Math.sin(a) * k * 2];
      if (style === 'chips')
        e.piece({
          at: center,
          v,
          a: [0, -5.4, 0],
          t: land,
          life: tail,
          scale: k * 0.17,
          form: s.landing === 'frost' ? CRYSTAL : 0,
          tint: hue(i % 2 ? light : body),
          spin: 4,
        });
      else
        e.sprite({
          at: center,
          v,
          a: [0, style === 'embers' ? 0.24 : -5.4, 0],
          t: land,
          life: tail,
          size: k * 0.14,
          shape: style === 'embers' ? STAR : DROP,
          cover: 0.8,
          c0: hue(light, 1.2, 0.87),
        });
    }
  }
}
