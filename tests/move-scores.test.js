import { test, expect } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Group, Vector3 } from 'three';
import { MOVES } from '../src/core/content.js';
import { directMove } from '../src/moves/stage.js';
import { MOVE_SCORES, scoreFor, moveTiming, resolution } from '../src/moves/scores.js';
import { hasInk, drawMove, drawCondition, MOVE_BUDGET, MARK } from '../src/moves/draw.js';
import { performanceAt, hasTake } from '../src/moves/acting.js';
import { markIndex } from '../src/moves/marks.js';
import { createEffects } from '../src/render/effects.js';
import { add, sub, mul, mid } from '../src/render/effect-kit.js';
import { beatSeconds, impact, moveStarts, lead } from '../src/turn.js';
import { makeCase, availability, learned } from '../tools/move-cases.js';
import * as N from '../src/locales/names/index.js';
const ref = readFileSync(new URL('fixtures/yellow-moves.tsv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split('\t'));
const all = Object.values(MOVE_SCORES),
  at = (name, opt = 'normal', side = 'own') => {
    const c = makeCase(name, opt, side);
    return c.beats[c.index];
  };
// Same analytic record format as the renderer, before its final protective caps.
function trace(
  b,
  {
    low = false,
    reduced = false,
    A = [-1.54, 0.68, 0.66],
    B = [1.68, 0.37, -0.67],
    groundA = 0.12,
    groundB = 0.04,
  } = {},
) {
  const rows = [],
    pieces = [],
    g = sub(B, A),
    n = Math.hypot(...g) || 1,
    f = mul(g, 1 / n),
    out = [-f[2], 0, f[0]],
    s = mul(out, 1 / (Math.hypot(...out) || 1)),
    e = {
      A,
      B,
      f,
      s,
      size: 1.1,
      fromSize: 0.65,
      floor: groundB,
      floorFrom: groundA,
      calm: reduced,
      sprite: (r) => rows.push(r),
      piece: (r) => pieces.push(r),
      throwTo: (p, q, T, h = 0) => ({
        v: add(mul(sub(q, p), 1 / T), [0, 1, 0], (4 * h) / T),
        a: [0, (-8 * h) / T ** 2, 0],
      }),
      bendTo: (p, q, T, b) => {
        const c = add(mid(p, q, 0.5), b);
        return { v: mul(sub(c, p), 2 / T), a: mul(add(add(p, q), c, -2), 2 / T ** 2) };
      },
    };
  if (b.kind === 'stuck' || b.cause === 'poison') drawCondition(e, b);
  else drawMove(e, b, low);
  return { rows, pieces };
}

test('English Yellow index 1–165, cross-checked by numeric IDs; each move including every runtime key has a named score', () => {
  expect(ref).toHaveLength(165);
  expect(all).toHaveLength(165);
  const semantic = new Set();
  for (const [id, label, slug] of ref) {
    const s = scoreFor(label);
    expect(s, label).toBeTruthy();
    expect(s.id).toBe(+id);
    expect(scoreFor(slug)).toBe(s);
    expect(hasInk(s)).toBe(true);
    expect(hasTake(s.take)).toBe(true);
    const chord = [s.take, s.path, s.mark, s.landing].join(':');
    expect(semantic.has(chord), s.name).toBe(false);
    semantic.add(chord);
  }
  for (const name in MOVES) expect(MOVE_SCORES[name]?.name, name).toBe(name);
  expect(scoreFor('not a move')).toBeUndefined();
  expect(scoreFor('constructor')).toBeUndefined();
  // Every score is a move of the rules, and every move but Struggle is one some creature knows.
  expect(learned.size).toBe(164);
  expect(Object.keys(MOVES)).toHaveLength(165);
  expect(all.filter((s) => availability(s.name) !== 'learned').map((s) => s.name)).toEqual(['Struggle']);
  expect(availability('Struggle')).toBe('PP fallback');
  for (const s of all) expect(MOVES[s.name].number, s.name).toBe(s.id);
});

test('unique visible geometry/trajectories per name, not changes of color, text, ID, gesture name or timing alone', () => {
  const seen = new Map();
  for (const s of all) {
    const { rows, pieces } = trace({ kind: 'move', move: s.name, result: 'study' });
    const geom = JSON.stringify(
      [...rows, ...pieces].map(({ at, size, grow, shape, param, scale, lie, angle }) => [
        at,
        size,
        grow,
        shape,
        param,
        scale,
        lie,
        angle,
      ]),
      (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v),
    );
    expect(seen.has(geom), s.name + ' vs ' + seen.get(geom)).toBe(false);
    seen.set(geom, s.name);
  }
});

test('all recipes finite and bounded, and the same whatever motion an old caller asks for; start/rest synchronized on both sides', () => {
  for (const s of all)
    for (const side of ['own', 'foe'])
      for (const result of ['hit', 'miss', 'none', 'fail', 'charge', 'recharge']) {
        const b = {
          kind: 'move',
          move: s.name,
          result,
          side,
          text: 'A real rule would supply the result.',
        };
        for (const [low, reduced] of [
          [false, false],
          [true, false],
          [true, true],
        ]) {
          const { rows, pieces } = trace(b, { low, reduced });
          expect(rows.length).toBeGreaterThan(0);
          expect(rows.length).toBeLessThanOrEqual(low ? MOVE_BUDGET.low : MOVE_BUDGET.normal);
          expect(pieces.length).toBeLessThanOrEqual(MOVE_BUDGET.solids);
          expect(JSON.stringify([...rows, ...pieces])).not.toContain('null');
          const tm = moveTiming(b, reduced),
            start = moveStarts(b, reduced);
          expect(impact(b, reduced)).toBeCloseTo(start + tm.land, 7);
          expect(beatSeconds(b, reduced)).toBeGreaterThan(start + tm.end);
          expect(performanceAt(b, -0.001, reduced)).toBeNull();
          expect(performanceAt(b, tm.end + 0.001, reduced)).toBeNull();
          if (reduced) {
            // There is no stationary telling: the flag draws, times and acts exactly the same.
            const full = trace(b, { low });
            expect(rows).toEqual(full.rows);
            expect(pieces).toEqual(full.pieces);
            expect(tm).toEqual(moveTiming(b));
            expect(start).toBe(moveStarts(b));
            expect(beatSeconds(b, true)).toBe(beatSeconds(b));
            expect(performanceAt(b, tm.land, true)).toEqual(performanceAt(b, tm.land));
            expect(rows.some((r) => r.v || r.grow || r.spin)).toBe(true);
          }
        }
      }
});

test('all 165 moves produce real rules beats with their own score, lead and landing', () => {
  for (const name in MOVES) {
    const c = makeCase(name),
      b = c.beats[c.index],
      move = MOVES[name];
    expect(b.move, name).toBe(name);
    expect(c.source, name).toBe(name === 'Struggle' ? 'PP fallback' : 'learned');
    expect(lead(b)).toBe(`${N.speciesName(b.own.species)} used ${N.moveName(name)}.`);
    expect(b.text.startsWith(lead(b)), name).toBe(true);
    // Splash does nothing, by the original's own rule; Bide only begins. Everything else lands.
    expect(resolution(b), name).toBe(name === 'Splash' ? 'held' : name === 'Bide' ? 'hold' : 'land');
    // What lands draws the move's own mark; what is held stops at the user's side, drawn all the same.
    if (resolution(b) === 'land') expect(trace(b).rows.some((r) => r.param === markIndex[scoreFor(name).mark]), name).toBe(true);
    else expect(trace(b).rows.length, name).toBeGreaterThan(0);
    // A two-turn move is told twice: gathered at the user's side, then struck.
    if (move.charge) {
      const first = c.beats[c.charge];
      expect(first, name).toMatchObject({ kind: 'move', move: name, result: 'charge' });
      expect(resolution(first)).toBe('hold');
      expect(first.text.startsWith(lead(first)), name).toBe(true);
      expect(c.charge).toBeLessThan(c.index);
    } else expect(c.charge).toBe(-1);
  }
});
test('miss goes wide; immunity stops short; failure, charge, full health and stat cap do not stamp or hurt target', () => {
  for (const b of [
    at('Tackle', 'miss'),
    at('Dig', 'immune'),
    at('Thunder Wave', 'immune'),
    at('Harden', 'capped'),
    at('Recover', 'full HP'),
    at('Transform', 'copy fail'),
    at('Sleep Powder', 'already asleep'),
  ]) {
    expect(resolution(b)).not.toBe('land');
    const land = moveTiming(b).land;
    expect(trace(b).rows.filter((r) => r.t >= land)).toHaveLength(0);
    expect(performanceAt(b, land + 0.06)?.foe).toBeNull();
  }
  const dot = (b) => {
    const { rows } = trace(b);
    const s = scoreFor(b.move),
      r = rows.find((x) => x.shape === MARK && x.param === markIndex[s.mark] && x.v);
    const t = moveTiming(b).flight;
    return r.at.map((x, i) => x + r.v[i] * t + 0.5 * (r.a?.[i] || 0) * t * t);
  };
  const hit = dot(at('Tackle')),
    miss = dot(at('Tackle', 'miss'));
  expect(Math.hypot(...sub(hit, miss))).toBeGreaterThan(1);
  expect(trace(at('Dig', 'immune')).pieces.every((p) => p.at[0] < 0.8)).toBe(true);
});

test('separate drain, recoil, faint, stat, status, copy and failed-copy notes match actual outcomes', () => {
  for (const name of ['Absorb', 'Mega Drain', 'Leech Life']) {
    const c = makeCase(name),
      b = c.beats[c.index],
      back = c.beats[c.index + 1];
    expect(back).toMatchObject({ kind: 'heal', move: name, cause: 'drain', side: 'own' });
    expect(back.amount).toBe(back.own.hp - b.own.hp);
    const { rows } = trace(back);
    expect(rows[0].at[0]).toBeGreaterThan(0);
    expect(rows[0].v[0]).toBeLessThan(0);
    expect(makeCase(name, 'full HP').beats.some((b) => b.cause === 'drain')).toBe(false);
  }
  const c = makeCase('Submission', 'recoil faint'),
    seq = c.beats.slice(c.index);
  expect(seq.slice(0, 3).map((b) => b.kind)).toEqual(['move', 'hurt', 'faint']);
  expect(seq[1]).toMatchObject({ cause: 'recoil', side: 'own', amount: 1 });
  expect(at('Transform')).toMatchObject({ result: 'copy', copied: 'Wartortle' });
  expect(at('Transform', 'copy fail').copied).toBeUndefined();
  expect(at('Hypnosis')).toMatchObject({ result: 'status', status: 'sleep' });
  expect(at('Amnesia')).toMatchObject({ result: 'stat', on: 'self', change: 2 });
  const stuck = at('Tackle', 'stuck');
  expect(stuck.kind).toBe('stuck');
  expect(trace(stuck).rows.length).toBeGreaterThan(0);
  expect(trace(stuck, { reduced: true }).rows).toEqual(trace(stuck).rows);
  // One beat for each blow the rules report, and one for each turn of a two-turn move: the
  // original's Double Kick and Twineedle strike twice, Pin Missile two to five times (three on
  // the fixture's number), Dig and Fly take two turns, and Hyper Beam is one blow.
  for (const [name, beats] of [['Double Kick', 2], ['Twineedle', 2], ['Pin Missile', 3], ['Dig', 2], ['Fly', 2], ['Hyper Beam', 1]]) {
    const c = makeCase(name),
      uses = c.beats.filter((b) => b.move === name && b.side === 'own');
    expect(uses, name).toHaveLength(beats);
    if (MOVES[name].hits) {
      expect(uses.map((b) => [b.hit, b.of])).toEqual(uses.map((_, i) => [i + 1, beats]));
      expect(lead(uses[1])).toBe(`${N.speciesName(uses[1].own.species)} strikes again.`);
      expect(uses[1].text.startsWith(lead(uses[1]))).toBe(true);
      expect(c.beats.at(c.beats.indexOf(uses.at(-1)) + 1).text).toBe(`It hit ${beats} times.`);
    }
  }
});

test('director uses both fitted body sockets and separate floor elevations, even when the foe acts; copy uses the measured replacement only at landing', () => {
  const base = { a: new Vector3(-1, 2, 0.4), b: new Vector3(3, -0.5, -2) },
    tall = (w) => (w === 'a' ? 0.2 : 4.939);
  const mid = (w) =>
    base[w].clone().add(new Vector3(w === 'a' ? 0.08 : -0.3, tall(w) * 0.67, 0.12));
  const plays = [],
    swaps = [],
    view = {
      a: new Group(),
      b: new Group(),
      lowMoveDetail: true,
      down: {},
      setActor: (...args) => swaps.push(args),
      effects: { play: (k, o) => plays.push([k, o]) },
    },
    seen = new Set();
  const b = { ...at('Transform', 'normal', 'foe'), age: 0.001 };
  const once = (k, t, fn) => {
    if (!seen.has(k) && b.age >= t) {
      seen.add(k);
      fn();
    }
  };
  directMove(view, b, 0, base, mid, tall, {}, {}, once);
  expect(plays[0][1]).toMatchObject({
    from: mid('b'),
    to: mid('a'),
    ground: 2,
    fromGround: -0.5,
    fromSize: 4.939,
    size: 0.2,
    low: true,
  });
  expect(swaps).toHaveLength(0);
  b.age = impact(b) + 0.001;
  directMove(view, b, 0.001, base, mid, tall, {}, {}, once);
  directMove(view, b, b.age, base, mid, tall, {}, {}, once);
  expect(swaps).toEqual([['b', b.copied, true]]);
  expect(plays).toHaveLength(1);
});

test('actual instanced renderer: resource count constant, no jolt, interrupt clears live rows, and no motion flag stops or thins a move', () => {
  const cast = new Group(),
    fx = createEffects(cast),
    [sprites, , pieces] = cast.children,
    from = new Vector3(-1, 1, 0),
    to = new Vector3(1, 0.4, 0),
    live = (g) => {
      let n = 0;
      const a = g.geometry.getAttribute(g === pieces ? 'jVel' : 'iVel');
      for (let i = 0; i < g.geometry.instanceCount; i++) if (a.getW(i) > 0) n++;
      return n;
    };
  const run = (name, reduced = false) =>
    fx.play('move-score', {
      from,
      to,
      ground: -0.1,
      fromGround: 0.14,
      reduced,
      beat: { kind: 'move', move: name, result: 'hit' },
    });
  for (const s of all) {
    run(s.name);
    expect(live(sprites)).toBeGreaterThan(0);
    expect(live(sprites)).toBeLessThanOrEqual(MOVE_BUDGET.normal);
    fx.update(0, 0.01);
    expect(fx.shake).toBe(0);
    expect(cast.children).toHaveLength(4);
    fx.clearMove();
    expect(live(sprites) + live(pieces)).toBe(0);
  }
  // An old caller's flag neither clears a move that is playing nor starts a thinner one.
  run('Thunder');
  const full = [live(sprites), live(pieces)];
  expect(full[0]).toBeGreaterThan(1);
  fx.update(1, 0.1, true);
  expect([live(sprites), live(pieces)]).toEqual(full);
  fx.clearMove();
  run('Thunder', true);
  fx.update(2, 0.05, true);
  expect([live(sprites), live(pieces)]).toEqual(full);
  expect(MOVE_BUDGET.reduced).toBeUndefined();
  fx.dispose();
  expect(cast.children.length).toBe(0);
});
