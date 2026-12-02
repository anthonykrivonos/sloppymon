// What each move of a fight looks like. A recipe is told where the move starts and lands and how
// long it lasts, and writes the sprites and solid pieces of it, each with the moment it appears.
// The engine in effects.js draws them.
import { releaseFilaments } from '../presentation/ball-release.js';
import {
  GLOW,
  PUFF,
  STAR,
  RING,
  BURST,
  DROP,
  BUBBLE,
  CRESCENT,
  STREAK,
  BEAM,
  PLUS,
  TONGUE,
  LEAF,
  FACING,
  ALONG,
  SPAN,
  FLOOR,
  ACROSS,
  CRYSTAL,
  BALL,
  hoverAbove,
  ballRise,
  ROCK_FROM,
  ROCK_EACH,
  TAU,
  UP,
  add,
  sub,
  mul,
  mid,
  len,
  unit,
  hue,
  clear,
} from './effect-kit.js';

/** The kinds play() knows: the fifteen types, then the ball and what happens to a Pokémon. */
export const effectKinds = [
  'normal',
  'fire',
  'water',
  'electric',
  'grass',
  'ice',
  'fighting',
  'poison',
  'ground',
  'flying',
  'psychic',
  'bug',
  'rock',
  'ghost',
  'dragon',
  'ball',
  'catch',
  'send',
  'faint',
  'heal',
];

// Each takes `e`: A and B (where the move starts and lands), f (the way from A to B), s and u
// (to the side and up from that way), D (how long), hit (when it lands), k and Rb (how large,
// from the size of the target), and the helpers sprite(), piece(), R(a, b), n(count).
// Colours are strong and mostly cover what is behind them, as paint does: light alone, added to
// a sunlit lawn, comes out pale. A little light is added round them for the glow.
const WHITE = '#ffffff';
// A quick light where a move lands, on the target and on the ground. Not under reduced motion.
function flash(e, at, css, radius, t, power = 1) {
  if (e.calm) return;
  e.sprite({
    at,
    t,
    life: 0.11,
    size: radius * 0.5,
    grow: radius * 0.85,
    c0: hue(css, power, 0.7),
  });
  e.sprite({
    at: [at[0], e.floor + 0.04, at[2]],
    t,
    life: 0.22,
    size: radius * 0.8,
    grow: radius * 1.3,
    lie: FLOOR,
    c0: hue(css, power * 0.45, 0.7),
  });
}
// Sparks that fly out from a point, each a streak along its flight.
function sparks(e, at, count, css, t, o = {}) {
  for (let i = 0; i < e.n(count); i++)
    e.sprite({
      at,
      v: mul(e.out(o.lift || 0), e.R(o.slow || 2.5, o.fast || 6)),
      a: [0, o.fall ?? -4, 0],
      drag: o.drag ?? 4,
      t: t + e.R(0, o.over || 0.03),
      life: e.R(0.16, o.life || 0.3),
      size: (o.size || 0.034) * e.k,
      stretch: o.stretch ?? 0.045,
      shape: STREAK,
      lie: ALONG,
      param: 1,
      cover: 0.4,
      c0: hue(css, o.power || 3.5),
    });
}
// Sparkles that hang about a point and twinkle out.
function twinkles(e, at, radius, count, css, t, o = {}) {
  for (let i = 0; i < e.n(count); i++)
    e.sprite({
      at: e.near(at, radius),
      v: [0, o.rise || 0, 0],
      t: t + e.R(0, o.over || 0.15),
      life: e.R(0.2, o.life || 0.4),
      size: e.R(0.07, 0.14) * e.k * (o.scale || 1),
      grow: 0.01,
      shape: STAR,
      angle: e.R(0, 1.5),
      spin: e.R(-3, 3),
      cover: 0.3,
      c0: hue(css, o.power || 3.2),
      c1: hue(css, o.power || 3.2, 0.6),
    });
}
// A ring that opens (or, from large to small, closes) facing the camera.
function ring(e, at, from, to, css, t, o = {}) {
  e.sprite({
    at,
    t,
    life: o.life || 0.24,
    size: from,
    grow: to,
    shape: RING,
    lie: o.lie || FACING,
    a: o.axis,
    param: o.thick || 0.12,
    own: o.own ?? 1,
    cover: o.cover ?? 0.55,
    c0: hue(css, o.power || 1.5, o.alpha ?? 1),
  });
}
// The star of a hit, in two colours: the outer one first, so that the bright one lies on it.
function star(e, at, radius, points, outer, inner, t, life = 0.2) {
  const angle = e.R(0, 1);
  e.sprite({
    at,
    t,
    life,
    size: radius * 0.35,
    grow: radius,
    shape: BURST,
    param: points,
    angle,
    cover: 0.92,
    c0: hue(outer, 1.25),
    c1: hue(outer, 1.05, 0),
  });
  e.sprite({
    at,
    t,
    life: life * 0.9,
    size: radius * 0.22,
    grow: radius * 0.68,
    shape: BURST,
    param: points,
    angle: angle + Math.PI / points,
    cover: 0.95,
    c0: hue(inner, 1.7),
    c1: hue(inner, 1.5, 0),
  });
}
// The light a move gathers at its user before it leaves.
function charge(e, css, power = 2.2) {
  e.sprite({
    at: e.A,
    life: Math.min(0.15, e.hit),
    size: 0.34 * e.k,
    grow: 0.05 * e.k,
    shape: STAR,
    angle: e.R(0, 1.5),
    spin: 7,
    cover: 0.4,
    c0: hue(css, power),
    c1: hue(css, power, 0.7),
  });
}
// Lines of speed from the user towards the target.
function rush(e, count, css, power = 2) {
  const T = e.hit * 0.9;
  for (let i = 0; i < e.n(count); i++)
    e.sprite({
      at: add(add(e.A, e.s, e.R(-0.25, 0.25) * e.k), e.u, e.R(-0.25, 0.25) * e.k),
      v: mul(e.f, (e.dist * e.R(0.8, 1)) / T),
      t: i * 0.008,
      life: T,
      size: 0.04 * e.k,
      stretch: 0.07,
      shape: STREAK,
      lie: ALONG,
      param: 0.6,
      cover: 0.5,
      c0: hue(css, power, 0.9),
    });
}
// Dust that rolls out over the ground from a point and thins away.
function dust(e, at, count, css, t, o = {}) {
  for (let i = 0; i < e.n(count); i++) {
    const way = e.out(0.3),
      far = (o.spread || 0.3) * e.Rb;
    e.sprite({
      at: add(at, [way[0] * far, 0.12, way[2] * far]),
      v: [way[0] * e.R(0.5, 1.5), e.R(0.3, o.rise || 1.2), way[2] * e.R(0.5, 1.5)],
      drag: 2,
      t: t + e.R(0, o.over || 0.06),
      life: e.R(0.42, o.life || 0.65),
      size: (o.size || 0.26) * e.Rb,
      grow: (o.grow || 1) * e.R(0.8, 1.1) * e.Rb,
      shape: PUFF,
      own: 0,
      cover: 1,
      angle: e.R(0, TAU),
      spin: e.R(-1, 1),
      c0: hue(css, 1, o.alpha || 0.7),
    });
  }
}
// A jagged line of light from p to q, with forks: one flicker of a bolt.
function bolt(e, p, q, t, life, width, css, power, forks) {
  let pts = [p, q];
  const span = len(sub(q, p));
  for (let level = 0, sway = span * 0.17; level < 3; level++, sway *= 0.52) {
    const fine = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const m = mid(pts[i - 1], pts[i], 0.5);
      fine.push(add(add(m, e.s, e.R(-sway, sway)), e.u, e.R(-sway, sway)), pts[i]);
    }
    pts = fine;
  }
  const line = (list, w, k) => {
    for (let i = 1; i < list.length; i++)
      e.sprite({
        at: list[i - 1],
        v: sub(list[i], list[i - 1]),
        t,
        life,
        size: w,
        shape: BEAM,
        lie: SPAN,
        param: 1,
        cover: 0.5,
        c0: hue(css, power * k),
        c1: hue(css, power * k * 0.5, 0),
      });
  };
  line(pts, width, 1);
  for (let j = 0; j < forks; j++) {
    // a fork leaves the bolt part of the way along and dies in the air
    const from = pts[1 + Math.floor(e.rnd() * (pts.length - 2))],
      way = unit(add(add(mul(e.f, e.R(0.3, 1)), e.s, e.R(-1, 1)), e.u, e.R(-1, 1))),
      reach = span * e.R(0.14, 0.28),
      branch = [from];
    for (let i = 1; i <= 3; i++)
      branch.push(add(add(from, way, (reach * i) / 3), e.near([0, 0, 0], reach * 0.12)));
    line(branch, width * 0.6, 0.7);
  }
}
// Flames that stand on a point and lick upwards.
function flames(e, at, radius, count, hot, cool, t, over) {
  for (let i = 0; i < e.n(count); i++)
    e.sprite({
      at: e.near(at, 0.45 * radius),
      v: add(mul(e.out(0.5), e.R(0.3, 1.1)), UP, e.R(0.8, 2.2)),
      a: [0, 2.2, 0],
      drag: 2,
      t: t + e.R(0, over),
      life: e.R(0.26, 0.46),
      size: 0.24 * radius,
      grow: e.R(0.6, 0.85) * radius,
      shape: PUFF,
      param: 0.3,
      angle: e.R(0, TAU),
      spin: e.R(-3, 3),
      cover: 0.85,
      c0: hue(hot, 1.25),
      c1: hue(cool, 1, 0),
    });
  for (let i = 0; i < e.n(count / 3); i++)
    e.sprite({
      at: e.near(at, 0.4 * radius),
      v: [e.R(-0.4, 0.4), e.R(1.6, 3), e.R(-0.4, 0.4)],
      t: t + e.R(0, over),
      life: e.R(0.22, 0.36),
      size: 0.2 * radius,
      grow: 0.07 * radius,
      shape: TONGUE,
      lie: ALONG,
      param: 0.5,
      cover: 0.85,
      c0: hue(hot, 1.5),
      c1: hue(cool, 1.1, 0),
    });
}

/** The recipes, by kind. */
export const recipes = {
  // A blow: lines of speed, then the star of a hit.
  normal(e) {
    rush(e, 10, WHITE);
    flash(e, e.B, '#fff3cf', e.Rb * 1.8, e.hit);
    star(e, e.B, e.Rb * 1.5, 8, '#ffa41a', '#fffbe6', e.hit);
    ring(e, e.B, e.Rb * 0.3, e.Rb * 2, WHITE, e.hit + 0.02);
    sparks(e, e.B, 14, '#ffe9a8', e.hit);
    twinkles(e, e.B, e.Rb, 6, '#fff7d6', e.hit + 0.05);
    e.jolt(e.hit, 0.6);
  },
  // A stream of flame that washes over the target and burns on it.
  fire(e) {
    charge(e, '#ffb347');
    // the light of the fire on the target
    e.sprite({
      at: e.B,
      t: e.hit * 0.8,
      life: 0.6 * e.D + 0.2,
      size: e.Rb,
      grow: e.Rb * 1.7,
      c0: hue('#ff7a1a', 0.55, 0.8),
    });
    const N = e.n(36);
    for (let i = 0; i < N; i++) {
      const T = e.R(0.42, 0.56) * e.D,
        from = e.near(e.A, 0.05 * e.k),
        to = e.near(e.B, 0.3 * e.Rb),
        t = (i / N) * 0.56 * e.D,
        v = mul(sub(to, from), 1 / T);
      e.sprite({
        at: from,
        v,
        t,
        life: T * 1.12,
        size: 0.12 * e.k,
        grow: e.R(0.34, 0.5) * e.k,
        shape: PUFF,
        param: 0.3,
        angle: e.R(0, TAU),
        spin: e.R(-4, 4),
        wob: [e.R(0.03, 0.09), e.R(0.03, 0.09), e.R(24, 40), e.R(0, TAU)],
        cover: 0.88,
        c0: hue('#ffc52e', 1.25),
        c1: hue('#e63a0a', 1, 0),
      });
      // tongues of flame that lick along the stream
      if (i % 3 === 0)
        e.sprite({
          at: from,
          v,
          t,
          life: T,
          size: 0.11 * e.k,
          grow: 0.2 * e.k,
          shape: TONGUE,
          lie: ALONG,
          param: 0.5,
          wob: [0.1 * e.k, 0.1 * e.k, e.R(20, 30), e.R(0, TAU)],
          cover: 0.9,
          c0: hue('#ffe46a', 1.5),
          c1: hue('#ff6a10', 1.1, 0.4),
        });
    }
    // sparks that leave the stream and fall
    for (let i = 0; i < e.n(10); i++) {
      const w = e.R(0.15, 0.85);
      e.sprite({
        at: mid(e.A, e.B, w),
        v: add(mul(e.f, e.R(2, 5)), e.out(0.6), e.R(1, 2.5)),
        a: [0, -3, 0],
        drag: 3,
        t: w * e.hit + e.R(0, 0.3) * e.D,
        life: e.R(0.25, 0.45),
        size: 0.028 * e.k,
        stretch: 0.04,
        shape: STREAK,
        lie: ALONG,
        param: 1,
        cover: 0.4,
        c0: hue('#ffd27a', 4),
        c1: hue('#ff5a10', 2, 0),
      });
    }
    flash(e, e.B, '#ff9a3c', e.Rb * 2, e.hit);
    flames(e, e.B, e.Rb, 18, '#ffb52e', '#d8260a', e.hit, 0.5 * e.D);
    // and the smoke it leaves
    for (let i = 0; i < e.n(5); i++)
      e.sprite({
        at: e.near(add(e.B, UP, 0.3 * e.Rb), 0.3 * e.Rb),
        v: [e.R(-0.2, 0.2), e.R(0.7, 1.2), e.R(-0.2, 0.2)],
        t: e.hit + e.R(0.4, 0.8) * e.D,
        life: e.R(0.45, 0.65),
        size: 0.3 * e.Rb,
        grow: 0.8 * e.Rb,
        shape: PUFF,
        own: 0,
        cover: 1,
        angle: e.R(0, TAU),
        c0: hue('#3a3432', 1, 0.42),
      });
    sparks(e, e.B, 10, '#ffcf70', e.hit, { lift: 0.7, fall: -2, life: 0.42, over: 0.2 });
    e.jolt(e.hit, 0.45);
  },
  // A jet of water, and the splash where it lands.
  water(e) {
    charge(e, '#8fd4ff', 1.2);
    const N = e.n(44);
    for (let i = 0; i < N; i++) {
      const T = e.R(0.4, 0.5) * e.D,
        from = e.near(e.A, 0.05 * e.k),
        to = e.near(e.B, 0.22 * e.Rb),
        fly = e.throwTo(from, to, T, 0.1),
        t = (i / N) * 0.56 * e.D;
      // the white of the jet, then the blue of the water in it
      if (i % 2)
        e.sprite({
          at: from,
          ...fly,
          t,
          life: T,
          size: 0.1 * e.k,
          grow: 0.17 * e.k,
          cover: 0.5,
          c0: hue('#e3f4ff', 1.5, 0.6),
          c1: hue('#a9dcff', 1.2, 0.4),
        });
      e.sprite({
        at: from,
        ...fly,
        t,
        life: T,
        size: e.R(0.075, 0.11) * e.k,
        stretch: 0.03,
        param: 0.8,
        shape: STREAK,
        lie: ALONG,
        own: 0.6,
        cover: 0.9,
        c0: hue(i % 3 ? '#1f7dff' : '#9fd8ff', i % 3 ? 1.2 : 1.7),
        c1: hue('#5fb0ff', 1.3, 0.8),
      });
    }
    flash(e, e.B, '#bfe6ff', e.Rb * 1.8, e.hit, 1);
    // the splash: drops thrown up and out, falling back
    for (let i = 0; i < e.n(30); i++)
      e.sprite({
        at: e.near(e.B, 0.2 * e.Rb),
        v: mul(e.out(0.75), e.R(1.8, 4.2)),
        a: [0, -9.8, 0],
        drag: 0.6,
        t: e.hit + e.R(0, 0.5) * e.D,
        life: e.R(0.34, 0.56),
        size: e.R(0.04, 0.085) * Math.sqrt(e.k),
        shape: DROP,
        own: 0.6,
        cover: 0.9,
        c0: hue('#3a98ff', 1.25),
        c1: hue('#b5e0ff', 1.4, 0),
      });
    ring(e, e.B, e.Rb * 0.25, e.Rb * 1.8, '#e3f4ff', e.hit, { life: 0.26 });
    ring(e, e.B, e.Rb * 0.2, e.Rb * 1.5, '#a9dcff', e.hit + 0.3 * e.D, { life: 0.26 });
    for (let i = 0; i < e.n(8); i++)
      e.sprite({
        at: e.near(e.B, 0.3 * e.Rb),
        v: mul(e.out(0.4), e.R(0.3, 0.9)),
        t: e.hit + e.R(0, 0.4) * e.D,
        life: e.R(0.35, 0.5),
        size: 0.25 * e.Rb,
        grow: 0.75 * e.Rb,
        shape: PUFF,
        own: 0.6,
        cover: 0.8,
        angle: e.R(0, TAU),
        c0: hue('#e9f7ff', 1.2, 0.45),
      });
    ring(e, [e.B[0], e.floor + 0.04, e.B[2]], e.Rb * 0.3, e.Rb * 1.9, '#d9efff', e.hit + 0.05, {
      lie: FLOOR,
      own: 0.6,
      life: 0.42,
      alpha: 0.8,
      thick: 0.16,
    });
    e.jolt(e.hit, 0.35);
  },
  // A forked bolt that leaps to the target and crackles on it.
  electric(e) {
    charge(e, '#ffe76a', 2.2);
    const css = '#ffd21a',
      w = 0.05 * e.k;
    if (e.calm) bolt(e, e.A, e.B, e.hit * 0.5, 0.75 * e.D, w, css, 3, 2);
    else {
      // it reaches out in two bounds, then stands and flickers
      const step = 0.115 * e.D,
        reach = [0.45, 0.82, 1, 1, 1, 1];
      reach.forEach((part, g) =>
        bolt(
          e,
          e.A,
          part < 1 ? e.near(mid(e.A, e.B, part), 0.12) : e.near(e.B, 0.1 * e.Rb),
          g * step,
          step * 1.45,
          w * (g === 2 ? 1.5 : 1),
          css,
          g === 2 ? 5 : 3.4,
          part < 1 ? 1 : 3,
        ),
      );
    }
    flash(e, e.B, '#fff3a6', e.Rb * 2.2, e.hit * 0.52, 1.8);
    e.sprite({
      at: e.B,
      t: e.hit * 0.5,
      life: 0.3 * e.D + 0.12,
      size: e.Rb * 0.6,
      grow: e.Rb * 1.4,
      param: e.calm ? 0 : 1,
      c0: hue('#ffe76a', e.calm ? 0.6 : 1.6, 0.9),
    });
    sparks(e, e.B, 18, '#fff09a', e.hit * 0.55, { fast: 7.5, drag: 5, power: 4.5 });
    // small arcs that jump about the target
    for (let i = 0; i < e.n(7); i++) {
      const p = e.near(e.B, 0.75 * e.Rb);
      bolt(
        e,
        p,
        e.near(p, 0.5 * e.Rb),
        e.hit * 0.6 + e.R(0, 0.5) * e.D,
        0.06,
        w * 0.6,
        css,
        3.4,
        0,
      );
    }
    twinkles(e, e.B, e.Rb, 6, '#fff6b8', e.hit, { life: 0.3 });
    e.jolt(e.hit * 0.5, 0.7);
  },
  // A flight of leaves that cuts across the target and scatters.
  grass(e) {
    charge(e, '#9be86a', 1.2);
    const green = () => (e.rnd() < 0.3 ? '#c9f05a' : e.rnd() < 0.5 ? '#4fc23a' : '#8fe03a'),
      leaf = (o) => {
        const c = hue(green(), 1.5);
        // each leaf carries a little light with it, so that it shows against a lawn
        e.sprite({ ...o, size: o.size * 1.5, param: 0, c0: hue('#9bff5a', 0.5, 0.8) });
        e.sprite({ ...o, shape: LEAF, own: 0.4, cover: 1, c0: c, c1: o.fade ? clear(c) : c });
      };
    for (let i = 0; i < e.n(20); i++) {
      const T = e.R(0.42, 0.6) * e.D,
        from = e.near(e.A, 0.14 * e.k),
        to = e.near(e.B, 0.3 * e.Rb),
        bend = add(mul(e.s, e.R(-0.7, 0.7)), e.u, e.R(-0.2, 0.75));
      leaf({
        at: from,
        ...e.bendTo(from, to, T, bend),
        t: e.R(0, 0.32) * e.D,
        life: T,
        size: e.R(0.12, 0.17) * e.k,
        angle: e.R(0, TAU),
        spin: e.R(9, 20) * (e.rnd() < 0.5 ? -1 : 1),
        param: e.R(10, 24),
      });
    }
    flash(e, e.B, '#d6ffb0', e.Rb * 1.6, e.hit, 0.9);
    // the cuts
    for (let j = 0; j < 2; j++)
      e.sprite({
        at: add(e.B, e.u, (j ? -0.1 : 0.12) * e.Rb),
        t: e.hit + j * 0.16 * e.D,
        life: 0.16,
        size: 0.7 * e.Rb,
        grow: 1.6 * e.Rb,
        shape: CRESCENT,
        angle: j ? 2.5 : 0.7,
        cover: 0.7,
        c0: hue('#eaffc8', 1.8),
        c1: hue('#7fe04a', 1.3, 0),
      });
    // leaves that carry on past the target, tumble and fall
    for (let i = 0; i < e.n(16); i++)
      leaf({
        at: e.near(e.B, 0.3 * e.Rb),
        v: add(mul(e.out(0.3), e.R(1, 2.6)), e.f, e.R(0.5, 2)),
        a: [0, -3.4, 0],
        drag: 2.6,
        t: e.hit + e.R(0, 0.45) * e.D,
        life: e.R(0.42, 0.72),
        size: e.R(0.09, 0.14) * e.k,
        angle: e.R(0, TAU),
        spin: e.R(5, 12) * (e.rnd() < 0.5 ? -1 : 1),
        param: e.R(7, 16),
        wob: [e.R(0.05, 0.12), 0, -e.R(7, 11), e.R(0, TAU)],
        fade: true,
      });
    twinkles(e, e.B, e.Rb, 8, '#e4ffb0', e.hit, { power: 2.6 });
    e.jolt(e.hit, 0.35);
  },
  // Shards of ice that fly point first, and shatter in a puff of frost.
  ice(e) {
    charge(e, '#c9f1ff', 1.4);
    const ice = hue('#bfe9ff', 1),
      N = e.n(10);
    for (let i = 0; i < N; i++) {
      const T = e.R(0.36, 0.48) * e.D,
        t = i * 0.035 * e.D,
        from = e.near(e.A, 0.14 * e.k),
        to = e.near(e.B, 0.24 * e.Rb),
        v = mul(sub(to, from), 1 / T),
        long = e.R(0.24, 0.34) * e.k;
      e.piece({
        at: from,
        v,
        t,
        life: T,
        scale: [long, long * 0.75, long * 0.75],
        form: CRYSTAL,
        pointed: true,
        spin: e.R(-9, 9),
        tint: ice,
        own: 0.7,
      });
      // frost left hanging where a shard has passed
      for (let j = 1; j <= 2; j++)
        e.sprite({
          at: e.near(mid(from, to, j / 3), 0.05),
          t: t + (T * j) / 3,
          life: 0.26,
          size: 0.1 * e.k,
          grow: 0.01,
          shape: STAR,
          angle: e.R(0, 1.5),
          cover: 0.3,
          c0: hue('#e2f7ff', 3),
        });
    }
    for (let i = 0; i < e.n(5); i++)
      e.sprite({
        at: e.near(mid(e.A, e.B, e.R(0.2, 0.9)), 0.1),
        v: mul(e.f, 0.5),
        t: e.R(0.1, 0.5) * e.D,
        life: 0.36,
        size: 0.1 * e.k,
        grow: 0.24 * e.k,
        shape: PUFF,
        own: 0.7,
        cover: 0.6,
        angle: e.R(0, TAU),
        c0: hue('#f2fbff', 1.3, 0.22),
      });
    flash(e, e.B, '#d4f3ff', e.Rb * 2, e.hit, 1.3);
    // the snowflake of the hit
    star(e, e.B, e.Rb * 1.5, 6, '#7fd0ff', '#f2fcff', e.hit, 0.22);
    for (let i = 0; i < e.n(16); i++) {
      const long = e.R(0.07, 0.12) * e.k;
      e.piece({
        at: e.near(e.B, 0.2 * e.Rb),
        v: mul(e.out(0.55), e.R(1.8, 4.4)),
        a: [0, -9.8, 0],
        t: e.hit + e.R(0, 0.3) * e.D,
        life: e.R(0.34, 0.6),
        scale: [long, long * 0.75, long * 0.75],
        form: CRYSTAL,
        axis: e.out(),
        spin: e.R(8, 20),
        tint: ice,
        own: 0.7,
      });
    }
    for (let i = 0; i < e.n(8); i++)
      e.sprite({
        at: e.near(e.B, 0.3 * e.Rb),
        v: mul(e.out(0.3), e.R(0.3, 1)),
        t: e.hit + e.R(0, 0.25) * e.D,
        life: e.R(0.32, 0.48),
        size: 0.22 * e.Rb,
        grow: 0.72 * e.Rb,
        shape: PUFF,
        own: 0.7,
        cover: 0.8,
        angle: e.R(0, TAU),
        c0: hue('#f4fcff', 1.3, 0.55),
      });
    twinkles(e, e.B, 1.1 * e.Rb, 12, '#e9faff', e.hit, { power: 3.4, life: 0.5 });
    e.jolt(e.hit, 0.5);
  },
  // Three blows in a row, each with its star and its ring.
  fighting(e) {
    rush(e, 10, '#ffb45a', 1.5);
    const spots = [
      [0, 0, 1],
      [-0.5, 0.42, 1],
      [0.4, -0.3, 1.3],
    ];
    spots.forEach(([sx, sy, big], j) => {
      const at = add(add(e.B, e.s, sx * e.Rb), e.u, sy * e.Rb),
        t = e.hit + j * 0.16 * e.D;
      star(e, at, e.Rb * 1.25 * big, 9, '#ff4a12', '#fff0c4', t, 0.18);
      ring(e, at, e.Rb * 0.3, e.Rb * 1.8 * big, '#ffd9a0', t + 0.02, { life: 0.2, thick: 0.1 });
      sparks(e, at, 6, '#ffb060', t, { fast: 7 });
      e.jolt(t, j === 2 ? 0.7 : 0.4);
    });
    flash(e, e.B, '#ffd0a0', e.Rb * 2.2, e.hit + 0.32 * e.D);
    // dust kicked up from under the target
    const feet = [e.B[0], e.floor + 0.04, e.B[2]];
    ring(e, feet, e.Rb * 0.4, e.Rb * 2.1, '#d9c7a4', e.hit + 0.3 * e.D, {
      lie: FLOOR,
      own: 0,
      cover: 1,
      life: 0.36,
      alpha: 0.7,
      thick: 0.2,
    });
    dust(e, feet, 5, '#cdbb98', e.hit + 0.28 * e.D, { size: 0.16, grow: 0.5, alpha: 0.5 });
  },
  // Lobbed sludge that bursts into drops, bubbles and a foul mist.
  poison(e) {
    charge(e, '#b55cff', 1.3);
    for (let i = 0; i < e.n(5); i++) {
      const T = e.R(0.42, 0.52) * e.D,
        t = i * 0.05 * e.D,
        from = e.near(e.A, 0.06 * e.k),
        to = e.near(e.B, 0.2 * e.Rb),
        fly = e.throwTo(from, to, T, e.R(0.3, 0.5)),
        size = e.R(0.12, 0.17) * e.k;
      // each glob leads a string of smaller ones
      for (let j = 3; j >= 0; j--)
        e.sprite({
          at: from,
          ...fly,
          t: t + j * 0.022,
          life: T,
          size: size / (1 + j * 0.7),
          shape: DROP,
          own: 0.6,
          cover: 1,
          c0: hue(j ? '#8a34d6' : '#a445ee', 1.3),
          c1: hue('#a445ee', 1.3, 1),
        });
    }
    flash(e, e.B, '#c77dff', e.Rb * 1.8, e.hit, 1);
    // the mist first, so that the drops and bubbles show in front of it
    for (let i = 0; i < e.n(8); i++)
      e.sprite({
        at: e.near(e.B, 0.35 * e.Rb),
        v: [e.R(-0.3, 0.3), e.R(0.15, 0.5), e.R(-0.3, 0.3)],
        t: e.hit + e.R(0, 0.3) * e.D,
        life: e.R(0.45, 0.62),
        size: 0.3 * e.Rb,
        grow: 1.0 * e.Rb,
        shape: PUFF,
        own: 0.6,
        cover: 1,
        angle: e.R(0, TAU),
        c0: hue('#8a2fd0', 1.2, 0.55),
      });
    for (let i = 0; i < e.n(18); i++)
      e.sprite({
        at: e.near(e.B, 0.2 * e.Rb),
        v: mul(e.out(0.7), e.R(1.4, 3.4)),
        a: [0, -9.8, 0],
        t: e.hit + e.R(0, 0.35) * e.D,
        life: e.R(0.32, 0.5),
        size: e.R(0.045, 0.085) * Math.sqrt(e.k),
        shape: DROP,
        own: 0.6,
        cover: 1,
        c0: hue('#9a3de6', 1.3),
        c1: hue('#c58cff', 1.3, 0),
      });
    // bubbles that rise and burst
    for (let i = 0; i < e.n(14); i++) {
      const size = e.R(0.07, 0.14) * e.k;
      e.sprite({
        at: e.near(e.B, 0.6 * e.Rb),
        v: [0, e.R(0.4, 1.1), 0],
        t: e.hit + e.R(0, 0.6) * e.D,
        life: e.R(0.34, 0.66),
        size,
        grow: size * 1.35,
        shape: BUBBLE,
        wob: [e.R(0.03, 0.07), 0, -e.R(6, 10), e.R(0, TAU)],
        cover: 0.6,
        c0: hue('#e2b8ff', 1.8, 0.95),
        c1: hue('#f0d9ff', 1.8, 0.75),
      });
    }
    e.sprite({
      at: [e.B[0], e.floor + 0.04, e.B[2]],
      t: e.hit + 0.1 * e.D,
      life: 0.7,
      size: 0.3 * e.Rb,
      grow: 1.15 * e.Rb,
      lie: FLOOR,
      own: 0.5,
      cover: 1,
      c0: hue('#8a2fd0', 1.2, 0.65),
    });
    e.jolt(e.hit, 0.35);
  },
  // The earth breaks open in a line from the user and erupts under the target.
  ground(e) {
    const ga = [e.A[0], e.floorFrom + 0.04, e.A[2]],
      gb = [e.B[0], e.floor + 0.04, e.B[2]],
      earth = () => hue(e.rnd() < 0.5 ? '#7a5a3a' : '#96724a', e.R(0.8, 1.1)),
      K = e.n(6);
    for (let i = 0; i < K; i++) {
      const at = mid(ga, gb, (i + 1) / (K + 1.4)),
        t = ((i + 0.5) / K) * e.hit;
      dust(e, at, 2, '#b89a6c', t, { size: 0.3, grow: 0.7, alpha: 0.8, spread: 0.15, life: 0.5 });
      for (let j = 0; j < 3; j++) {
        const s = e.R(0.06, 0.11) * e.k;
        e.piece({
          at,
          v: [e.R(-0.9, 0.9), e.R(2.2, 3.8), e.R(-0.9, 0.9)],
          a: [0, -12, 0],
          t,
          life: 0.5,
          scale: [s, s * 0.8, s],
          axis: e.out(),
          spin: e.R(6, 14),
          tint: earth(),
        });
      }
    }
    flash(e, gb, '#ffe9bf', e.Rb * 1.6, e.hit, 0.8);
    // spikes of rock thrust up round the target and sink back
    for (let i = 0; i < e.n(6); i++) {
      const turn = (i / 6) * TAU + e.R(-0.3, 0.3),
        far = e.R(0.45, 0.75) * e.Rb,
        tall = e.R(0.32, 0.52) * (0.5 + 0.5 * e.size);
      e.piece({
        at: add(gb, [Math.cos(turn) * far, -tall, Math.sin(turn) * far]),
        v: [0, 16 * tall, 0],
        a: [0, -100 * tall, 0],
        t: e.hit + e.R(0, 0.04),
        life: 0.33,
        scale: [tall, tall * 0.42, tall * 0.42],
        form: CRYSTAL,
        // upright, leaning a little outwards
        axis: mul([0, 0, 1], Math.PI / 2 - Math.cos(turn) * 0.3),
        spin: 0,
        tint: hue(i % 2 ? '#b39a78' : '#9c8466', 1),
      });
    }
    for (let i = 0; i < e.n(14); i++) {
      const s = e.R(0.08, 0.17) * e.k,
        way = e.out(0);
      e.piece({
        at: add(gb, [way[0] * 0.3 * e.Rb, 0, way[2] * 0.3 * e.Rb]),
        v: [way[0] * e.R(0.4, 2.2), e.R(3, 5.8), way[2] * e.R(0.4, 2.2)],
        a: [0, -13, 0],
        t: e.hit + e.R(0, 0.12) * e.D,
        life: e.R(0.5, 0.75),
        scale: [s, s * e.R(0.6, 0.9), s * e.R(0.7, 1)],
        axis: e.out(),
        spin: e.R(5, 13),
        tint: earth(),
      });
    }
    dust(e, gb, 12, '#b89a6c', e.hit, { over: 0.2 * e.D, alpha: 0.6, life: 0.7, spread: 0.6 });
    ring(e, gb, e.Rb * 0.4, e.Rb * 2.5, '#c9b48c', e.hit, {
      lie: FLOOR,
      own: 0,
      cover: 1,
      life: 0.4,
      thick: 0.3,
      alpha: 0.75,
    });
    e.jolt(e.hit, 1);
  },
  // Blades of wind that wheel to the target and spin up round it, with feathers.
  flying(e) {
    for (let i = 0; i < e.n(7); i++) {
      const T = e.R(0.4, 0.5) * e.D,
        from = e.near(e.A, 0.1 * e.k),
        to = e.near(e.B, 0.25 * e.Rb),
        size = e.R(0.24, 0.34) * e.k;
      e.sprite({
        at: from,
        v: mul(sub(to, from), 1 / T),
        t: i * 0.05 * e.D,
        life: T,
        size: size * 0.7,
        grow: size * 1.2,
        shape: CRESCENT,
        lie: ALONG,
        param: -0.5,
        wob: [0.12, 0.12, TAU / T, e.R(0, TAU)],
        cover: 0.75,
        c0: hue('#f2fdff', 2, 0.95),
        c1: hue('#bfeaff', 1.7, 0.6),
      });
    }
    for (let i = 0; i < e.n(12); i++) {
      const T = e.R(0.38, 0.52) * e.D;
      e.sprite({
        at: e.near(e.A, 0.1),
        v: mul(sub(e.B, e.A), 1 / T),
        t: e.R(0, 0.4) * e.D,
        life: T,
        size: 0.022 * e.k,
        stretch: 0.05,
        param: 1,
        shape: STREAK,
        lie: ALONG,
        wob: [e.R(0.15, 0.32), e.R(0.15, 0.32), (TAU * e.R(1, 1.6)) / T, e.R(0, TAU)],
        cover: 0.5,
        c0: hue('#ffffff', 2, 0.85),
      });
    }
    // the whirl round the target: hoops of wind that climb and widen, and gusts round them
    const foot = [e.B[0], e.floor + 0.1, e.B[2]],
      tall = e.size * 1.15;
    for (let i = 0; i < e.n(6); i++) {
      const w = i / 5,
        r = (0.5 + 0.7 * w) * e.Rb;
      e.sprite({
        at: add(foot, UP, w * tall * 0.7),
        v: [0, 0.3 * tall, 0],
        a: UP,
        t: e.hit + i * 0.045 * e.D,
        life: 0.3,
        size: r * 0.75,
        grow: r * 1.25,
        shape: RING,
        lie: ACROSS,
        param: 0.09,
        cover: 0.65,
        c0: hue('#f4fdff', 2, 0.95),
      });
    }
    for (let i = 0; i < e.n(12); i++) {
      const r = e.R(0.5, 1.1) * e.Rb;
      e.sprite({
        at: add(foot, UP, e.R(0, 0.6) * tall),
        v: [0, e.R(0.9, 1.9), 0],
        t: e.hit + e.R(0, 0.4) * e.D,
        life: e.R(0.3, 0.46),
        size: 0.034 * e.k,
        stretch: 0.11,
        param: 1,
        shape: STREAK,
        lie: ALONG,
        wob: [r, r, -e.R(15, 21), e.R(0, TAU)],
        cover: 0.5,
        c0: hue('#f2fdff', 2.2, 0.9),
      });
    }
    for (let i = 0; i < e.n(6); i++) {
      const c = hue(i % 2 ? '#f4f6fa' : '#dfe6f2', 1.2);
      e.sprite({
        at: e.near(add(e.B, UP, 0.3 * e.size), 0.5 * e.Rb),
        v: mul(e.out(0.4), e.R(0.5, 1.4)),
        a: [0, -1.6, 0],
        drag: 2,
        t: e.hit + e.R(0, 0.3) * e.D,
        life: e.R(0.6, 0.85),
        size: e.R(0.1, 0.14) * e.k,
        shape: LEAF,
        angle: e.R(0, TAU),
        spin: e.R(-5, 5),
        param: e.R(5, 9),
        wob: [e.R(0.08, 0.16), 0, -e.R(5, 8), e.R(0, TAU)],
        own: 0.3,
        cover: 1,
        c0: c,
        c1: clear(c),
      });
    }
    e.jolt(e.hit, 0.3);
  },
  // Rings of thought that travel to the target and close on it.
  psychic(e) {
    charge(e, '#ff7ad1', 1.8);
    const T = 0.46 * e.D,
      v = mul(sub(e.B, e.A), 1 / T),
      N = e.n(6);
    e.sprite({
      at: e.A,
      v: sub(e.B, e.A),
      t: 0.06 * e.D,
      life: 0.6 * e.D,
      size: 0.05 * e.k,
      grow: 0.12 * e.k,
      shape: BEAM,
      lie: SPAN,
      cover: 0.4,
      c0: hue('#ff8fd8', 1.3, 0.75),
    });
    for (let i = 0; i < N; i++)
      e.sprite({
        at: e.A,
        v,
        a: e.f,
        t: i * 0.075 * e.D,
        life: T,
        size: 0.16 * e.k,
        grow: 0.55 * e.k,
        shape: RING,
        lie: ACROSS,
        param: 0.17,
        cover: 0.9,
        c0: hue(i % 2 ? '#9a5cff' : '#ff3fb8', 1.3),
        c1: hue(i % 2 ? '#8a5cff' : '#ff4fb0', 1.2, 0.6),
      });
    flash(e, e.B, '#ff9fe0', e.Rb * 2, e.hit, 1.3);
    // a star of light as the first ring arrives, and rings that close on the target
    if (!e.calm)
      e.sprite({
        at: e.B,
        t: e.hit,
        life: 0.2,
        size: e.Rb * 1.6,
        grow: e.Rb * 0.4,
        shape: STAR,
        cover: 0.5,
        c0: hue('#ffd3f2', 3),
      });
    for (let j = 0; j < 3; j++)
      ring(e, e.B, e.Rb * 1.8, e.Rb * 0.15, j % 2 ? '#b98cff' : '#ff5cc6', e.hit + j * 0.17 * e.D, {
        life: 0.22,
        power: 1.3,
        thick: 0.14,
        cover: 0.9,
      });
    ring(e, e.B, e.Rb * 0.2, e.Rb * 1.9, '#ffc1ec', e.hit + 0.55 * e.D, {
      life: 0.26,
      thick: 0.08,
    });
    twinkles(e, e.B, 1.1 * e.Rb, 12, '#ffd3f2', e.hit, { power: 3.6, life: 0.45, over: 0.3 });
    e.jolt(e.hit, 0.3);
  },
  // Volleys of stingers, each with its prick, and a swarm about the target.
  bug(e) {
    charge(e, '#d8ff5a', 1.2);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < e.n(4); i++) {
        const T = 0.34 * e.D,
          t = j * 0.17 * e.D + i * 0.012,
          from = e.near(e.A, 0.12 * e.k),
          to = e.near(e.B, 0.24 * e.Rb);
        e.sprite({
          at: from,
          v: mul(sub(to, from), 1 / T),
          t,
          life: T,
          size: 0.046 * e.k,
          stretch: 0.016,
          param: 0.35,
          shape: STREAK,
          lie: ALONG,
          cover: 0.9,
          c0: hue('#c2ee2a', 1.6),
          c1: hue('#c2ee2a', 1.6, 1),
        });
        // the prick
        e.sprite({
          at: to,
          t: t + T,
          life: 0.14,
          size: 0.05 * e.Rb,
          grow: 0.42 * e.Rb,
          shape: BURST,
          param: 5,
          angle: e.R(0, 1),
          cover: 0.85,
          c0: hue('#d4f542', 1.25),
          c1: hue('#b9e645', 1.1, 0),
        });
        sparks(e, to, 3, '#d9ff6a', t + T, { fast: 4, size: 0.024, life: 0.22 });
      }
    for (let i = 0; i < e.n(14); i++)
      e.sprite({
        at: e.near(e.B, 0.7 * e.Rb),
        v: mul(e.out(), e.R(0.2, 0.7)),
        t: e.hit * 0.7 + e.R(0, 0.4) * e.D,
        life: e.R(0.36, 0.6),
        size: 0.04 * e.k,
        wob: [e.R(0.07, 0.2), e.R(0.07, 0.2), -e.R(28, 48), e.R(0, TAU)],
        param: 1,
        cover: 0.5,
        c0: hue('#e4ff70', 3),
        c1: hue('#b9e645', 2.5, 0.6),
      });
    e.jolt(e.hit, 0.3);
  },
  // Rocks thrown in a high arc that break on the target.
  rock(e) {
    const stone = () => hue(e.rnd() < 0.5 ? '#8f8272' : '#a69a88', e.R(0.85, 1.1));
    for (let i = 0; i < e.n(6); i++) {
      const T = e.R(0.36, 0.44) * e.D,
        t = i * 0.075 * e.D,
        from = add(e.near(e.A, 0.2 * e.k), UP, e.R(0.25, 0.6) * e.k),
        to = e.near(e.B, 0.2 * e.Rb),
        s = e.R(0.14, 0.25) * e.k,
        fly = e.throwTo(from, to, T, e.R(0.2, 0.5));
      // the dust it trails, then the rock
      for (let j = 1; j <= 2; j++)
        e.sprite({
          at: from,
          ...fly,
          t: t + j * 0.02,
          life: T - j * 0.02,
          size: s * 0.9,
          grow: s * 1.5,
          shape: PUFF,
          own: 0,
          cover: 1,
          angle: e.R(0, TAU),
          c0: hue('#bfb29c', 1, 0.35),
        });
      e.piece({
        at: from,
        ...fly,
        t,
        life: T,
        scale: [s, s * e.R(0.7, 0.95), s * e.R(0.8, 1)],
        axis: e.out(),
        spin: e.R(7, 15),
        tint: stone(),
      });
      // where it lands: dust, chips and a knock
      const land = t + T;
      for (let j = 0; j < 4; j++) {
        const c = e.R(0.04, 0.08) * e.k;
        e.piece({
          at: to,
          v: mul(e.out(0.5), e.R(1.5, 3.6)),
          a: [0, -11, 0],
          t: land,
          life: e.R(0.32, 0.5),
          scale: c,
          axis: e.out(),
          spin: e.R(8, 18),
          tint: stone(),
        });
      }
      dust(e, to, 2, '#bfb29c', land, {
        size: 0.18,
        grow: 0.6,
        alpha: 0.6,
        spread: 0.1,
        life: 0.45,
      });
      star(e, to, 0.6 * e.Rb, 7, '#ffd9a0', '#fff6e0', land, 0.13);
      e.jolt(land, 0.45);
    }
  },
  // A dark wisp that snakes to the target and unravels over it.
  ghost(e) {
    charge(e, '#8a5cff', 1.4);
    const T = 0.5 * e.D,
      v = mul(sub(e.B, e.A), 1 / T),
      wave = (TAU * 1.5) / T,
      N = e.n(16),
      wob = [0.1 * e.k, 0.26 * e.k, wave, 0];
    // from the tail forwards, so that the head lies on top: light first, then the dark in it
    for (let i = N - 1; i >= 0; i--) {
      const w = i / N,
        fly = { at: e.A, v, t: i * 0.011, life: T, wob };
      e.sprite({
        ...fly,
        size: (0.42 - 0.26 * w) * e.k,
        c0: hue('#8a4cff', 1.5 - w, 0.8),
        c1: hue('#a45cff', 1.3 - 0.9 * w, 0.6),
      });
      e.sprite({
        ...fly,
        size: (0.25 - 0.17 * w) * e.k,
        shape: i ? PUFF : GLOW,
        cover: 1,
        angle: e.R(0, TAU),
        c0: hue('#2a0f52', 1, 1 - 0.6 * w),
        c1: hue('#2a0f52', 1, 0.9 - 0.6 * w),
      });
    }
    // its eyes
    for (const side of [-1, 1])
      e.sprite({
        at: add(add(e.A, e.f, side * 0.07 * e.k), e.u, 0.04 * e.k),
        v,
        life: T,
        wob,
        size: 0.045 * e.k,
        param: 1,
        cover: 0.5,
        c0: hue('#ff5ad8', 3),
        c1: hue('#ff5ad8', 3, 1),
      });
    // the dark opens over the target
    e.sprite({
      at: e.B,
      t: e.hit,
      life: 0.34,
      size: 0.5 * e.Rb,
      grow: 1.6 * e.Rb,
      cover: 1,
      c0: hue('#1c0a3a', 1, 0.88),
    });
    ring(e, e.B, e.Rb * 0.3, e.Rb * 1.9, '#a77bff', e.hit + 0.03, { power: 2.4, life: 0.28 });
    for (let i = 0; i < e.n(12); i++) {
      const r = e.R(0.25, 0.7) * e.Rb;
      e.sprite({
        at: e.near(e.B, 0.2 * e.Rb),
        v: [0, e.R(1, 2.2), 0],
        t: e.hit + e.R(0, 0.35) * e.D,
        life: e.R(0.36, 0.6),
        size: 0.13 * e.k,
        grow: 0.04 * e.k,
        shape: TONGUE,
        lie: ALONG,
        param: 0.5,
        wob: [r, r, -e.R(8, 13), e.R(0, TAU)],
        cover: 0.7,
        c0: hue('#9a5cff', 1.35, 0.95),
        c1: hue('#3b1a80', 1, 0),
      });
    }
    twinkles(e, e.B, e.Rb, 5, '#d9c4ff', e.hit + 0.05, { power: 2.6 });
    e.jolt(e.hit, 0.4);
  },
  // Two strands of dragon fire wound round each other, with sparks of gold.
  dragon(e) {
    charge(e, '#6a7bff', 1.8);
    const T = 0.42 * e.D,
      v = mul(sub(e.B, e.A), 1 / T),
      N = e.n(20);
    for (let i = 0; i < e.n(10); i++)
      e.sprite({
        at: e.A,
        v,
        t: (i / 10) * 0.5 * e.D,
        life: T,
        size: 0.1 * e.k,
        grow: 0.2 * e.k,
        param: 1,
        cover: 0.4,
        c0: hue('#d9d2ff', 2.4, 0.9),
        c1: hue('#9a8cff', 1.6, 0.3),
      });
    for (let strand = 0; strand < 2; strand++)
      for (let i = 0; i < N; i++)
        e.sprite({
          at: e.A,
          v,
          t: (i / N) * 0.52 * e.D,
          life: T * 1.08,
          size: 0.13 * e.k,
          grow: 0.3 * e.k,
          shape: PUFF,
          angle: e.R(0, TAU),
          spin: e.R(-3, 3),
          wob: [0.22 * e.k, 0.22 * e.k, (TAU * 2) / T, strand * Math.PI],
          cover: 0.75,
          c0: hue(strand ? '#1fd6c4' : '#4a5cff', strand ? 1.2 : 1.35),
          c1: hue(strand ? '#1a66d0' : '#3a1fc0', 1.1, 0),
        });
    for (let i = 0; i < e.n(14); i++) {
      const w = e.R(0.1, 0.9);
      e.sprite({
        at: mid(e.A, e.B, w),
        v: mul(e.out(0.3), e.R(1.5, 3.5)),
        drag: 3,
        t: w * e.hit + e.R(0, 0.3) * e.D,
        life: e.R(0.2, 0.34),
        size: 0.1 * e.k,
        grow: 0.01,
        shape: STAR,
        angle: e.R(0, 1.5),
        cover: 0.4,
        c0: hue('#ffd25a', 4),
      });
    }
    flash(e, e.B, '#9a8cff', e.Rb * 2.2, e.hit, 1.5);
    flames(e, e.B, e.Rb, 16, '#5a6cff', '#2a18a0', e.hit, 0.45 * e.D);
    flames(e, e.B, e.Rb * 0.8, 8, '#35e0d0', '#1a66d0', e.hit + 0.1 * e.D, 0.4 * e.D);
    ring(e, e.B, e.Rb * 0.3, e.Rb * 2, '#49e0d8', e.hit + 0.02, { power: 2.4 });
    ring(e, e.B, e.Rb * 0.25, e.Rb * 1.6, '#8a7bff', e.hit + 0.2 * e.D, { power: 2.4 });
    sparks(e, e.B, 12, '#ffd66a', e.hit, { fast: 6.5, power: 4.5 });
    e.jolt(e.hit, 0.6);
  },
  // The ball in flight leaves a thin white trail. (The ball itself is moved in moveBall.)
  ball(e) {
    const fly = e.throwTo(e.A, e.B, e.D, ballRise(e.dist));
    for (let i = 1; i <= e.n(14); i++)
      e.sprite({
        at: e.A,
        ...fly,
        t: i * 0.007,
        life: e.D - i * 0.007,
        size: 0.1 - i * 0.006,
        cover: 0.3,
        c0: hue('#ffffff', 1.5, 0.5 - i * 0.033),
        c1: hue('#ffffff', 1.5, 0.5 - i * 0.033),
      });
    // it strikes the target
    star(e, e.B, 0.6 * e.Rb, 6, '#ffb8b8', '#ffffff', e.D, 0.16);
    sparks(e, e.B, 6, '#ffffff', e.D, { fast: 4, power: 3 });
  },
  // The open ball draws the target in as red light, snaps shut, falls, rocks and clicks.
  catch(e) {
    const hover = add(e.B, UP, hoverAbove(e.size)),
      shut = 0.2 * e.D,
      rest = [e.B[0], e.floor + BALL, e.B[2]];
    // the target turns to red light, which is drawn up into the ball
    e.sprite({
      at: e.B,
      v: mul(sub(hover, e.B), 1 / shut),
      t: 0.03 * e.D,
      life: shut - 0.03 * e.D,
      size: 0.6 * e.size,
      grow: 0.05,
      param: 1,
      cover: 0.6,
      c0: hue('#ff6a78', 1.5, 0.9),
      c1: hue('#ffd0d4', 2, 0.6),
    });
    for (let i = 0; i < e.n(26); i++) {
      const from = add(e.B, mul(e.out(), e.R(0.2, 0.6) * e.size)),
        T = e.R(0.07, 0.11) * e.D;
      e.sprite({
        at: from,
        v: mul(sub(hover, from), 1 / T),
        t: e.R(0.04, 0.09) * e.D,
        life: T,
        size: 0.04 * e.k,
        stretch: 0.05,
        param: 1,
        shape: STREAK,
        lie: ALONG,
        cover: 0.5,
        c0: hue(i % 3 ? '#ff5a6a' : '#ffffff', 3.2),
        c1: hue('#ff8a94', 2.4, 0.8),
      });
    }
    if (!e.calm)
      e.sprite({
        at: hover,
        t: shut,
        life: 0.14,
        size: 0.26,
        grow: 0.02,
        shape: STAR,
        cover: 0.5,
        c0: hue('#ffffff', 3.6),
      });
    // it lands
    ring(e, [rest[0], e.floor + 0.04, rest[2]], 0.08, 0.5, '#e9dcc0', 0.4 * e.D, {
      lie: FLOOR,
      own: 0,
      cover: 1,
      alpha: 0.6,
      thick: 0.2,
      life: 0.3,
    });
    if (!e.held) {
      // it bursts open again
      const t = (ROCK_FROM + ROCK_EACH * e.shakes) * e.D;
      if (e.enhanced) return releaseFilaments(e, rest, t);
      flash(e, rest, '#ffffff', 0.8, t, 1.6);
      star(e, rest, 0.5, 7, '#ff9aa0', '#ffffff', t, 0.18);
      sparks(e, rest, 10, '#ffffff', t, { fast: 5, power: 3.5, lift: 0.6 });
      return;
    }
    // the click: it stays shut
    const click = 0.96 * e.D;
    for (let i = 0; i < 3; i++)
      e.sprite({
        at: add(rest, [(i - 1) * 0.16, 0.16, 0.06]),
        v: [(i - 1) * 0.5, 0.9, 0],
        a: [0, -2.4, 0],
        t: click + i * 0.03,
        life: 0.42,
        size: 0.11,
        grow: 0.02,
        shape: STAR,
        angle: e.R(0, 1.5),
        spin: 3,
        cover: 0.5,
        c0: hue('#ffe36a', 3.4),
      });
    ring(e, rest, 0.1, 0.42, '#fff3b8', click, { life: 0.22, thick: 0.1 });
  },
  // A Pokémon comes out of its ball in a burst of light.
  send(e) {
    const S = e.size,
      foot = [e.B[0], e.floor + 0.04, e.B[2]];
    if (!e.calm)
      e.sprite({
        at: e.B,
        life: 0.55 * e.D,
        size: 0.4 * S,
        grow: 1.2 * S,
        param: 1,
        cover: 0.6,
        c0: hue('#f2f9ff', 3),
        c1: hue('#9fd4ff', 1.6, 0),
      });
    else
      e.sprite({
        at: e.B,
        life: 0.8 * e.D,
        size: 0.5 * S,
        grow: 0.9 * S,
        c0: hue('#eaf6ff', 1, 0.6),
      });
    // a pillar of light that thins away
    e.sprite({
      at: foot,
      v: [0, 2 * S + 0.6, 0],
      life: 0.6 * e.D,
      size: 0.3 * S,
      grow: 0.03,
      shape: BEAM,
      lie: SPAN,
      param: 1,
      cover: 0.5,
      c0: hue('#ffffff', 2.2, 0.85),
      c1: hue('#bfe4ff', 1.6, 0),
    });
    ring(e, e.B, 0.2 * S, 1.5 * S, '#cfeaff', 0.08 * e.D, {
      life: 0.6 * e.D,
      power: 2.4,
      thick: 0.1,
    });
    ring(e, foot, 0.2 * S, 1.5 * S, '#ffffff', 0.05 * e.D, {
      lie: FLOOR,
      life: 0.7 * e.D,
      thick: 0.12,
    });
    sparks(e, e.B, 16, '#e8f6ff', 0.04 * e.D, { fast: 5, life: 0.5, power: 4 });
    twinkles(e, e.B, 0.7 * S, 10, '#ffffff', 0.1 * e.D, { rise: 0.7, life: 0.6, over: 0.3 * e.D });
    // the red of the ball's own light
    twinkles(e, e.B, 0.5 * S, 5, '#ff8a94', 0, { rise: 0.4, life: 0.4, over: 0.2 * e.D });
  },
  // A Pokémon that can fight no more sinks away.
  faint(e) {
    const S = e.size,
      foot = [e.B[0], e.floor + 0.04, e.B[2]],
      long = Math.max(e.D, 0.5);
    e.sprite({
      at: foot,
      life: long * 1.2,
      size: 0.5 * S,
      grow: 0.95 * S,
      lie: FLOOR,
      own: 0,
      cover: 1,
      c0: hue('#05060c', 1, 0.5),
    });
    e.sprite({
      at: add(e.B, UP, 0.45 * S),
      v: [0, -(0.45 + 0.55) * S, 0],
      life: 0.8 * long,
      size: 0.3 * S,
      grow: 0.05,
      shape: BEAM,
      lie: SPAN,
      c0: hue('#aab6e8', 0.9, 0.4),
    });
    ring(e, foot, 1.15 * S, 0.2 * S, '#cfd9ff', 0.1 * e.D, {
      lie: FLOOR,
      life: 0.8 * long,
      alpha: 0.7,
      power: 1.4,
    });
    for (let i = 0; i < e.n(16); i++)
      e.sprite({
        at: e.near(e.B, 0.45 * S),
        v: [e.R(-0.1, 0.1), -e.R(0.2, 0.7), e.R(-0.1, 0.1)],
        a: [0, -1.6, 0],
        t: e.R(0, 0.5) * e.D,
        life: e.R(0.5, 0.9) * long,
        size: e.R(0.045, 0.08) * e.k,
        param: 0.5,
        cover: 0.4,
        c0: hue('#cfd9ff', 1.8, 0.9),
        c1: hue('#8f9bd0', 1, 0),
      });
  },
  // Healing: green light that rises, with small crosses.
  heal(e) {
    const S = e.size,
      foot = [e.B[0], e.floor + 0.04, e.B[2]],
      long = Math.max(e.D, 0.5);
    e.sprite({
      at: e.B,
      life: 0.8 * long,
      size: 0.5 * S,
      grow: 1.05 * S,
      c0: hue('#6dff9a', 0.9, 0.6),
    });
    ring(e, foot, 0.2 * S, 1.25 * S, '#8dffb0', 0, { lie: FLOOR, life: 0.6 * long, thick: 0.12 });
    // a ring that climbs the body
    e.sprite({
      at: foot,
      v: [0, (1.05 * S) / (0.8 * long), 0],
      a: UP,
      life: 0.8 * long,
      size: 0.6 * S,
      grow: 0.45 * S,
      shape: RING,
      lie: ACROSS,
      param: 0.1,
      cover: 0.6,
      c0: hue('#7dffa6', 1.4, 0.95),
    });
    for (let i = 0; i < e.n(8); i++) {
      const a = e.R(0, TAU),
        r = e.R(0.3, 0.55) * S;
      e.sprite({
        at: add(e.B, [Math.cos(a) * r, e.R(-0.35, 0.15) * S, Math.sin(a) * r * 0.6 + 0.2 * S]),
        v: [0, e.R(0.5, 1), 0],
        t: i * 0.07 * long,
        life: e.R(0.5, 0.8) * long,
        size: e.R(0.08, 0.11) * e.k,
        shape: PLUS,
        wob: [0.04, 0, -6, e.R(0, TAU)],
        cover: 0.85,
        c0: hue('#5cf58a', 1.35),
        c1: hue('#d9ffe2', 1.4, 0),
      });
    }
    twinkles(e, e.B, 0.6 * S, 8, '#eafff0', 0.1 * long, { rise: 0.5, life: 0.5, over: 0.5 * long });
  },
};
