// Each moment of the game asks for the effect the original plays there (src/sound/moments.js,
// docs/sound-moments.tsv), and a turn of a fight asks for them in the original's order
// (src/sound/fight.js).
import { expect, test } from 'bun:test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { CRY_MOMENTS, MOMENTS } from '../src/sound/moments.js';
import { fightSounds } from '../src/sound/fight.js';
import { FieldSound } from '../src/sound.js';
import { EFFECT_IDS, animationSounds, ANIMATIONS, resolve } from '../src/music/yellow/effects.js';
import { MOVE_SCORES, moveTiming } from '../src/moves/scores.js';
import { BALL, ballLands, impact, moveStarts } from '../src/turn.js';
import { recordFor } from '../src/ui/register.js';
import { FakeAudioContext } from './fixtures/music-fake-audio.js';
import { interiorFor } from '../src/interiors.js';
import { bindHideout } from '../src/hideout.js';
import { buildings } from '../src/atlas.js';

const root = new URL('../', import.meta.url),
  read = (file) => readFileSync(new URL(file, root), 'utf8');
const described = Object.fromEntries(
  read('docs/sound-moments.tsv').trimEnd().split('\n').slice(1).map((l) => l.split('\t')).map(([moment, effect, where, source, before]) => [moment, { effect, where, source, before }]),
);
function sources(dir = 'src') {
  const out = [];
  for (const name of readdirSync(new URL(dir + '/', root))) {
    const file = `${dir}/${name}`;
    if (statSync(new URL(file, root)).isDirectory()) out.push(...sources(file));
    else if (file.endsWith('.js') && !file.endsWith('.test.js')) out.push(file);
  }
  return out;
}

test('every moment is described, with its source and what played before; the table and the game agree', () => {
  const keys = [...Object.keys(MOMENTS), ...Object.keys(CRY_MOMENTS)];
  expect(Object.keys(described).sort()).toEqual([...keys].sort());
  for (const [key, m] of Object.entries(MOMENTS)) {
    expect(described[key].effect, key).toBe(m.id);
    expect(EFFECT_IDS, key).toContain(m.id);
  }
  for (const key of Object.keys(CRY_MOMENTS)) expect(described[key].effect, key).toBe('CRY');
  for (const [key, d] of Object.entries(described)) {
    expect(d.where.length, key).toBeGreaterThan(8);
    expect(d.source, key).toMatch(/^(home|engine|scripts|data|audio)\/[\w~/.]+\.asm \w+/);
    expect(d.before, key).toMatch(/^(right|missing|wrong: .{8,})$/);
  }
});

test('the game asks only for moments that exist, and for every one of them; no stand-in is left', () => {
  const asked = new Set(),
    named = new Set(),
    files = sources();
  for (const file of files) {
    const text = read(file);
    for (const m of text.matchAll(file === 'src/sound.js' ? /this\.play\(\s*'([a-z.]+)'/g : /sound\.play\??\.?\(\s*'([a-z.]+)'/g)) asked.add(m[1]);
    for (const m of text.matchAll(/\.cry\??\.?\([^()]*(?:\([^()]*\))?[^()]*?,\s*'(cry\.[a-z.]+)'/g)) asked.add(m[1]);
    // (a moment may be chosen between two: any key named outside the table counts as asked for)
    if (file !== 'src/sound/moments.js') for (const m of text.matchAll(/'([a-z]+\.[a-z.]+)'/g)) named.add(m[1]);
    // The synthesised stand-ins are gone: nothing asks for one.
    expect(/\bsound\.fx\(|\.sound\.fx\(/.test(text), file).toBe(false);
  }
  const known = new Set([...Object.keys(MOMENTS), ...Object.keys(CRY_MOMENTS)]);
  for (const key of asked) expect(known.has(key), key).toBe(true);
  for (const key of known) expect(asked.has(key) || named.has(key), `${key} is never asked for`).toBe(true);
  expect(FieldSound.prototype.fx).toBeUndefined();
});

test('the moments the original is known by: effect and manner', () => {
  const is = (key, id, how = {}) => expect(MOMENTS[key], key).toEqual({ id, ...how });
  is('mart.purchase', 'SFX_PURCHASE', { after: true, wait: true });
  is('menu.press', 'SFX_PRESS_AB');
  is('text.next', 'SFX_PRESS_AB', { after: true });
  is('menu.start', 'SFX_START_MENU');
  is('menu.swap', 'SFX_SWAP', { after: true });
  is('menu.save', 'SFX_SAVE', { after: true, wait: true });
  is('pc.on', 'SFX_TURN_ON_PC', { wait: true });
  is('pc.off', 'SFX_TURN_OFF_PC', { wait: true });
  is('field.inside', 'SFX_GO_INSIDE');
  is('field.outside', 'SFX_GO_OUTSIDE');
  is('field.collision', 'SFX_COLLISION');
  is('field.arrow', 'SFX_ARROW_TILES');
  is('battle.hit', 'SFX_DAMAGE', { pitch: 0x20, tempo: 0x30, force: true, bank: 2 });
  is('battle.hit.super', 'SFX_SUPER_EFFECTIVE', { pitch: 0xe0, tempo: 0xff, force: true, bank: 2 });
  is('battle.hit.weak', 'SFX_NOT_VERY_EFFECTIVE', { pitch: 0x50, tempo: 0x01, force: true, bank: 2 });
  is('battle.fall', 'SFX_FAINT_FALL', { pitch: 0, tempo: 0, after: true, bank: 2 });
  is('battle.trainer', 'SFX_TRAINER_APPEARED', { pitch: 0, tempo: 0x80, wait: true, bank: 2 });
  is('battle.learned', 'SFX_GET_ITEM_1', { wait: true, bank: 2 });
  is('battle.forgot', 'SFX_SWAP', { after: true, wait: true, bank: 1 });
  is('evolve.done', 'SFX_GET_ITEM_2', { after: true, wait: true });
  expect(CRY_MOMENTS['cry.faint']).toEqual({ wait: true }); // its ordinary pitch: nothing is added
});

function soundStage() {
  const ctx = new FakeAudioContext(),
    sound = new FieldSound();
  sound.ctx = ctx;
  sound.main = ctx.createGain();
  sound.music.clock = sound.effects.clock = () => ctx.currentTime;
  const run = (seconds) => {
    for (let t = 0; t < seconds - 1e-9; t += 1 / 120) {
      ctx.advance(1 / 120);
      sound.music.tick();
      sound.effects.tick();
    }
  };
  return { ctx, sound, run, ids: () => sound.effects.recent.map((e) => e.id) };
}

test('menus: moving the cursor is silent; a choice and going back are the same press; Start has its own sound', () => {
  const { sound, ctx, run, ids } = soundStage();
  sound.menu('move');
  sound.menu('unknown');
  expect(ids()).toEqual([]);
  expect(ctx.started).toHaveLength(0);
  sound.menu('confirm');
  run(0.4);
  sound.menu('back');
  run(0.4);
  sound.menu('start');
  run(0.4);
  sound.menu('next');
  expect(ids()).toEqual(['SFX_PRESS_AB', 'SFX_PRESS_AB', 'SFX_START_MENU', 'SFX_PRESS_AB']);
  expect(sound.effects.recent.map((e) => e.why)).toEqual(['menu.press', 'menu.press', 'menu.start', 'text.next']);
  expect(ctx.started.length).toBeGreaterThan(0);
  expect(() => sound.play('no.such')).toThrow();
  expect(() => sound.cry(25, 'no.such')).toThrow();
});

test('the storage computer: no press in its menus, so a call is heard alone and its switching off is not refused', () => {
  const { sound, run, ids } = soundStage();
  sound.play('pc.on');
  run(1.3);
  // Somebody is put into storage: the press of the choice is silent, the call is not.
  expect(sound.menu('confirm', true)).toBeNull();
  sound.cry(recordFor('Rattata'), 'cry.deposit');
  run(0.6);
  // Leaving: the press would hold the channel the machine's sound needs (a higher number is refused).
  expect(sound.menu('back', true)).toBeNull();
  expect(sound.play('pc.off').ok).toBe(true);
  expect(ids()).toEqual(['SFX_TURN_ON_PC', 'SFX_CRY_22', 'SFX_TURN_OFF_PC']);
  expect(sound.effects.recent.some((e) => e.refused)).toBe(false);
  // Outside the computer the same press sounds, and the machine's sound right after it is refused.
  run(0.6);
  sound.menu('back');
  expect(sound.play('pc.off').ok).toBe(false);
  // The game tells the menus when the computer is on (src/main.js).
  expect(read('src/main.js')).toMatch(/sound\.menu\(payload, pcOpen\b/);
});

test('a lift rattles when a floor is chosen, not when the player walks into the cab or out of its door', () => {
  const corner = buildings.find((b) => b.id === 'game-corner'),
    floors = (id, n) => interiorFor(buildings.find((b) => b.id === id), n).spots.filter((s) => s.action === 'floor');
  // The cab is the Hideout's seventh room: each of its three panels is a ride.
  expect(floors('game-corner', 7).map((s) => [s.floor, !!s.lift])).toEqual([[2, true], [3, true], [6, true]]);
  // The ways into the cab, and every stair of the Hideout, are not.
  for (let n = 1; n <= 6; n++) for (const s of floors('game-corner', n)) expect(!!s.lift, `floor ${n} to ${s.floor}`).toBe(false);
  // Its door sets the player down where they came from: the lift has not moved.
  let dest;
  const g = { flags: { liftKey: true }, beaten: [] };
  bindHideout({ building: { ...corner }, game: () => g, field: () => ({ hideoutLiftFrom: 3 }), where: () => [corner.id, 7], floorTo: (s) => (dest = s), dialog() {} }).act('spot', { action: 'lift-back' });
  expect(dest.floor).toBe(3);
  expect(!!dest.lift).toBe(false);
  // The Silk Road office has one lift that is used: from the president's floor down to the lobby.
  const silph = buildings.find((b) => b.id === 'silph'),
    rides = [];
  for (let n = 1; n <= 12; n++) {
    let room;
    try {
      room = interiorFor(silph, n);
    } catch {
      break;
    }
    if (!room) break;
    for (const s of room.spots.filter((s) => s.action === 'floor' && s.lift)) rides.push(s.floor);
  }
  expect(rides).toEqual([1]);
  // Both lifts are under a song of the third bank, where the bell's number is another sound:
  // the original names the first bank for the rattle and the bell, and so does the game.
  expect(MOMENTS['lift.rattle']).toEqual({ id: 'SFX_COLLISION', force: true, bank: 1 });
  expect(MOMENTS['lift.arrive']).toEqual({ id: 'SFX_SAFARI_ZONE_PA', force: true, wait: true, bank: 1 });
  {
    const { sound, run } = soundStage();
    sound.music.select('MUSIC_DUNGEON1');
    run(0.2);
    expect(sound.effects.bank).toBe(3);
    sound.play('lift.rattle', { repeat: { every: 2, count: 100 }, quiet: true });
    sound.play('lift.arrive', { after: true, quiet: true });
    run(3.6);
    const heard = sound.effects.recent.map((e) => [e.id, e.plays, e.bank, e.refused]);
    expect(heard).toEqual([['SFX_COLLISION', undefined, 1, undefined], ['SFX_SAFARI_ZONE_PA', undefined, 1, undefined]]);
  }
  // The game plays the ride for such a spot and the ordinary way through for any other.
  expect(read('src/main.js')).toMatch(/if \(spot\.lift\) \{[^}]*sound\.play\('lift\.rattle', \{ repeat: \{ every: 2, count: 100 \}, quiet: true \}\);\s*sound\.play\('lift\.arrive', \{ after: true, quiet: true \}\);\s*\} else sound\.play\('field\.outside'\);/);
});

test('under a song of the first or the third bank every moment is its own effect, never the number of another', () => {
  for (const [key, m] of Object.entries(MOMENTS))
    for (const bank of m.bank ? [m.bank] : [1, 3]) {
      const hit = resolve(m.id, bank);
      // (a move learned in a fight is the level-up jingle: the original's own wrong bank)
      if (key === 'battle.learned') expect(hit.key).toBe('SFX_LEVEL_UP');
      else expect([m.id, `${m.id}@3`], `${key} in bank ${bank}`).toContain(hit?.key);
    }
});

test('a call is the species own, asked for by its register entry; an unknown one is nothing', () => {
  const { sound, run } = soundStage();
  const seen = new Set();
  for (let dex = 1; dex <= 151; dex++) {
    expect(sound.cry(dex, 'cry.dex').ok, String(dex)).toBe(true);
    const e = sound.effects.recent.at(-1);
    expect(e.why).toBe(`cry.dex:${dex}`);
    seen.add(`${e.id}/${e.pitch}/${e.tempo}`);
    run(2.5);
  }
  expect(seen.size).toBeGreaterThan(100);
  expect(sound.cry(recordFor('Pikachu'), 'cry.starter').ok).toBe(true);
  expect(sound.effects.recent.at(-1)).toMatchObject({ id: 'SFX_CRY_0F', pitch: 0xee, tempo: 0x01 });
  expect(sound.cry(null).ok).toBe(false);
  expect(sound.cry(recordFor('unknown')).ok).toBe(false);
});

// A fight, told to a recorder: [second, what was asked].
function fightStage() {
  const asked = [],
    queue = [];
  let now = 0;
  const sound = {
    play: (moment, more = {}) => asked.push([+now.toFixed(3), moment, more]),
    cry: (dex, moment, more = {}) => asked.push([+now.toFixed(3), moment, dex, more]),
    effects: {
      alarm: (on, why) => asked.push([+now.toFixed(3), on ? 'alarm.on' : 'alarm.off', why]),
      animation: (move, user) => animationSounds(move).map(([frames, sound]) => ({ seconds: frames / 59.7275, play: () => asked.push([+now.toFixed(3), 'animation', move, sound, user]) })),
    },
  };
  const fight = fightSounds({ sound, later: (seconds, fn) => queue.push([seconds, fn]), dexOf: (species) => recordFor(species)?.id });
  const run = () => {
    for (const [seconds, fn] of queue.splice(0).sort((a, b) => a[0] - b[0])) {
      now = seconds;
      fn();
    }
    now = 0;
    return asked.splice(0);
  };
  return { fight, run };
}
const own = { species: 'Pikachu' },
  foe = { species: 'Rattata' };

test('a fight opens with the sting of a trainer, the call of whoever is met, the ball, the call of the one sent out', () => {
  const { fight, run } = fightStage();
  fight.opening({ trainer: null, enemy: { species: 'Pidgey' } }, { species: 'Pikachu' });
  expect(run()).toEqual([
    [0, 'cry.wild', 16, { after: true }],
    [BALL.release, 'battle.poof', { after: true }],
    [BALL.release + 0.5, 'cry.own', 25, { after: true }],
  ]);
  fight.opening({ trainer: 'Lass', enemy: { species: 'Pidgey' } }, { species: 'Pikachu' });
  expect(run().map((a) => a[1])).toEqual(['battle.trainer', 'cry.foe', 'battle.poof', 'cry.own']);
});

test("a move plays its animation's sounds from its start and the sound of its effect when it lands", () => {
  const { fight, run } = fightStage();
  const beat = (more) => ({ kind: 'move', side: 'own', own, foe, trainer: false, ...more });
  for (const [effect, moment] of [[1, 'battle.hit'], [2, 'battle.hit.super'], [4, 'battle.hit.super'], [0.5, 'battle.hit.weak'], [0.25, 'battle.hit.weak']]) {
    const b = beat({ move: 'Thunderbolt', result: 'hit', damage: 12, effect });
    fight.beat(b, 2, {}, false);
    const said = run(),
      id = MOVE_SCORES.Thunderbolt.id;
    expect(said.at(-1)).toEqual([+(2 + impact(b)).toFixed(3), moment, {}]);
    const anim = said.filter((a) => a[1] === 'animation');
    expect(anim.map((a) => a.slice(2))).toEqual(animationSounds(id).map(([, sound]) => [id, sound, 25]));
    expect(anim[0][0]).toBeCloseTo(2 + moveStarts(b), 3); // the first with the move
    expect(anim.at(-1)[0]).toBeLessThan(2 + impact(b)); // the last before the blow
    expect(anim.at(-1)[0] - anim[0][0]).toBeLessThanOrEqual(0.7 * moveTiming(b).land + 1e-3);
  }
  // Every move asks for exactly the sounds of its animation in the original.
  for (const s of Object.values(MOVE_SCORES)) {
    fight.beat(beat({ move: s.name, result: 'hit', damage: 5, effect: 1, side: 'foe' }), 0, {}, true);
    const said = run();
    expect(said.filter((a) => a[1] === 'animation').map((a) => a.slice(2)), s.name).toEqual(animationSounds(s.id).map(([, sound]) => [s.id, sound, 19]));
    expect(said.filter((a) => a[1].startsWith('battle.hit')).length, s.name).toBe(1);
  }
  // A miss, a failure and a move with no effect are not shown in the original: no sound.
  for (const result of ['miss', 'fail', 'none']) {
    fight.beat(beat({ move: 'Tackle', result }), 0, {}, false);
    expect(run()).toEqual([]);
  }
  // No damage, no sound of a blow: a status move, a blow that does nothing.
  fight.beat(beat({ move: 'Growl', result: 'status' }), 0, {}, false);
  expect(run().map((a) => a[1])).toEqual(['animation']);
  fight.beat(beat({ move: 'Tackle', result: 'hit', damage: 0, effect: 1 }), 0, {}, false);
  expect(run().some((a) => a[1].startsWith('battle.hit'))).toBe(false);
});

test('a faint: the player own calls, a trainer one falls with two sounds, a wild one in silence', () => {
  const { fight, run } = fightStage();
  fight.beat({ kind: 'faint', side: 'own', own, foe }, 1, { own: 'Pikachu' }, false);
  expect(run()).toEqual([[1, 'alarm.off', 'fainted'], [1, 'cry.faint', 25, { after: true }]]);
  fight.beat({ kind: 'faint', side: 'foe', own, foe }, 1, { own: 'Pikachu' }, true);
  expect(run()).toEqual([[1, 'battle.fall', {}], [1, 'battle.thud', { after: true }]]);
  fight.beat({ kind: 'faint', side: 'foe', own, foe }, 1, { own: 'Pikachu' }, false);
  expect(run()).toEqual([]);
});

test('a ball: the toss, the pop as it closes, a tink for each rock, and the pop again when it breaks', () => {
  const { fight, run } = fightStage();
  for (const [caught, shakes] of [[true, 3], [false, 0], [false, 1], [false, 2], [false, 3]]) {
    const b = { kind: 'ball', caught, shakes };
    fight.beat(b, 0, {}, false);
    const said = run().map((a) => a[1]);
    expect(said, `${caught} ${shakes}`).toEqual(['battle.toss', 'battle.poof', ...Array(shakes).fill('battle.shake'), ...(caught ? [] : ['battle.poof'])]);
  }
  const b = { kind: 'ball', caught: false, shakes: 2 };
  fight.beat(b, 0, {}, false);
  const said = run();
  expect(said[0][0]).toBeCloseTo(BALL.release, 3);
  expect(said[1][0]).toBeCloseTo(ballLands(), 3);
  expect(said.at(-1)[0]).toBeCloseTo(impact(b), 3);
  expect(said.at(-1)[2]).toEqual({ after: true }); // it waits for the last tink, as the original's pause does
  for (const tink of said.filter((a) => a[1] === 'battle.shake')) expect(tink[0] > ballLands() && tink[0] < impact(b)).toBe(true);
});

test('the rest of a turn: a send-out, a potion, poison, sleep, confusion, a seed; nothing else makes a sound', () => {
  const { fight, run } = fightStage();
  const said = (beat, before = {}, trainer = false) => {
    fight.beat(beat, 0, before, trainer);
    return run().map((a) => (a[1] === 'animation' ? `animation:${a[2]}` : a[1]));
  };
  expect(said({ kind: 'send', side: 'own', own })).toEqual(['battle.poof', 'cry.own']);
  expect(said({ kind: 'switch', side: 'own', own })).toEqual(['battle.poof', 'cry.own']);
  expect(said({ kind: 'send', side: 'foe', foe })).toEqual(['cry.foe']);
  expect(said({ kind: 'item', side: 'own', item: 'potion' })).toEqual(['battle.heal']);
  for (const cause of ['poison', 'toxic', 'burn']) expect(said({ kind: 'hurt', side: 'own', cause })).toEqual(Array(2).fill(`animation:${ANIMATIONS.BURN_PSN_ANIM}`));
  expect(said({ kind: 'hurt', side: 'own', cause: 'seed' })[0]).toBe(`animation:${MOVE_SCORES.Absorb.id}`);
  expect(said({ kind: 'hurt', side: 'own', cause: 'confusion' })[0]).toBe(`animation:${MOVE_SCORES.Pound.id}`);
  expect(said({ kind: 'hurt', side: 'own', cause: 'recoil' })).toEqual([]);
  expect(said({ kind: 'stuck', side: 'own', cause: 'sleep' })).toEqual(Array(2).fill(`animation:${ANIMATIONS.SLP_ANIM}`));
  expect(said({ kind: 'stuck', side: 'own', cause: 'wake' })).toEqual([]);
  expect(said({ kind: 'ail', side: 'own', cause: 'confusion' })).toEqual(Array(2).fill(`animation:${ANIMATIONS.CONF_ANIM}`));
  expect(said({ kind: 'ail', side: 'own', cause: 'confusion' }, { rampage: true })).toEqual([]);
  expect(said({ kind: 'ail', side: 'foe', cause: 'burn' })).toEqual([]); // a side effect takes hold in silence
  expect(said({ kind: 'ail', side: 'foe', cause: 'stat' })).toEqual([]);
  expect(said({ kind: 'text', text: 'x' })).toEqual([]);
});

test('the alarm is on exactly while the one in the fight stands with a red bar', () => {
  const { fight, run } = fightStage();
  const state = (mon, allowed) => {
    fight.lowHealth(mon, allowed);
    return run()[0][1];
  };
  expect(state({ hp: 20, maxHp: 100 })).toBe('alarm.on');
  expect(state({ hp: 21, maxHp: 100 })).toBe('alarm.off');
  expect(state({ hp: 1, maxHp: 300 })).toBe('alarm.on');
  expect(state({ hp: 0, maxHp: 100 })).toBe('alarm.off'); // fainted
  expect(state({ hp: 5, maxHp: 100 }, false)).toBe('alarm.off'); // the fight is won
  expect(state(undefined)).toBe('alarm.off');
});
