import { expect, test } from 'bun:test';
import * as T from 'three';
import { createEffects, effectKinds } from '../src/render/effects.js';

// The fifteen types of the first generation, and what a fight shows besides its moves.
const types = [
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
  ],
  events = ['ball', 'catch', 'send', 'faint', 'heal'],
  from = new T.Vector3(-1.5, 0.4, 0.7),
  to = new T.Vector3(1.7, 0.5, -0.7);

function stage() {
  const scene = new T.Scene(),
    cast = new T.Group();
  scene.add(cast);
  return createEffects(cast);
}

test('every type and every event of a fight has an effect of its own', () => {
  for (const kind of [...types, ...events]) expect(effectKinds, kind).toContain(kind);
});

test('an effect shows, and is gone soon after the time the game gives it', () => {
  for (const kind of effectKinds) {
    const fx = stage(),
      duration = kind === 'catch' ? 1.7 : 0.39;
    expect(fx.busy, kind).toBe(false);
    fx.play(kind, { from, to, size: 0.7, fromSize: 0.4, duration });
    fx.update(0, 1 / 60);
    expect(fx.busy, kind).toBe(true);
    let seconds = 1 / 60;
    while (fx.busy && seconds < 6) {
      fx.update(seconds, 1 / 60);
      seconds += 1 / 60;
    }
    // Smoke and falling leaves outlast the hit, but not by long.
    expect(seconds, kind).toBeGreaterThan(duration * 0.9);
    expect(seconds, kind).toBeLessThan(duration + 1.4);
    fx.dispose();
  }
});

test('the picture shakes the same whatever an old caller asks: there is no calmer telling', () => {
  for (const kind of effectKinds) {
    // Played twice: as the game plays it, and as an old caller that still passed a motion flag.
    const shakes = [undefined, true].map((flag) => {
      const fx = stage(),
        seen = [];
      fx.update(0, 1 / 60, flag);
      fx.play(kind, { from, to, size: 1.6, duration: 0.39, reduced: flag });
      for (let i = 0; i < 60; i++) {
        fx.update(i / 60, 1 / 60, flag);
        seen.push(fx.shake);
        expect(fx.shake, kind).toBeGreaterThanOrEqual(0);
        expect(fx.shake, kind).toBeLessThanOrEqual(1);
      }
      fx.clear();
      expect(fx.busy, kind).toBe(false);
      fx.dispose();
      return seen;
    });
    expect(shakes[1], kind).toEqual(shakes[0]);
    // The ground heaves under an earthquake.
    if (kind === 'ground') expect(Math.max(...shakes[0])).toBeGreaterThan(0.5);
  }
});

test('a broken catch lets go of the ball sooner than a held one', () => {
  const life = (o) => {
    const fx = stage();
    fx.play('catch', { from, to, size: 0.7, duration: 1.7, ...o });
    let seconds = 0;
    while (fx.busy && seconds < 6) {
      fx.update(seconds, 1 / 60);
      seconds += 1 / 60;
    }
    return seconds;
  };
  const held = life({ shakes: 3 }),
    oneShake = life({ shakes: 1, held: false }),
    noShake = life({ shakes: 0, held: false });
  expect(held).toBeGreaterThan(1.7);
  expect(noShake).toBeLessThanOrEqual(oneShake);
  expect(oneShake).toBeLessThan(held + 1e-6);
});
