// Later, on a disposable loopback origin only; NOT run in the construction phase. This
// fixture/driver is never imported by the production game. Destinations below deliberately
// do not come from the Tower planner; a wrong stair/link must fail an independent route.
import { createMonster } from '../src/core/game.js';
import examples from './tower7-03-examples.json';
import { said, placeName, personName } from './qa-names.js';
const floorAt = (a, n) =>
  a.assert(a.d().room === 'tower' && a.d().floor === n, 'Expected Tower ' + n + 'F');
const south = { x: 0, z: 3.8 };
// Return true only when walking should hand control to the specifically requested gate event.
export async function towerWalkingControl(a) {
  const d = a.d();
  if (d.room !== 'tower') return false;
  if (d.foe) {
    const id = a.g().battle?.opponentId;
    if (id === 'tower-spirit' || id === 'tower-rockets') return true;
    if (id === 'blue-tower' || id?.startsWith('tower:')) {
      // The entrance always moves and leaves by itself.
      if (a.doc().querySelector('dialog.be-plane[open]'))
        await a.until(() => !a.doc().querySelector('.be-plane'), 'Tower entrance leaves by itself');
      await a.bout();
      a.assert(
        id === 'blue-tower' ? a.g().flags.towerRival : a.g().beaten.includes(id),
        'Unresolved ' + id,
      );
      a.pass(
        d.floor +
          'F: finished ' +
          (id === 'blue-tower' ? 'Blue’s five-partner battle' : id) +
          ' using battle controls',
      );
    }
  } else if (!a.doc().querySelector('.pk-talk')?.hidden) {
    const speaker = a.who();
    if (speaker === 'Purified zone') {
      await a.dismiss();
    } else if (speaker === placeName('SloppyMon Tower')) return true;
  }
  return false;
}
export async function climbToTowerGhost(a, { focus = false } = {}) {
  const ends = [
    [6.02, -2.42],
    [-6.02, -2.42],
    [6.02, -2.42],
    [-6.02, -2.42],
    [6.02, -2.42],
  ];
  for (let n = 1; n <= 5; n++) {
    floorAt(a, n);
    if (n === 2 && !a.g().flags.towerRival) {
      await a.inside(4.42, -2.58);
      if (!a.g().flags.towerRival) {
        if (!a.g().battle) await a.talk(said`Talk to ${personName('Blue')}`);
        await towerWalkingControl(a);
      }
      a.assert(a.g().flags.towerRival, 'Missing actual rival battle');
    }
    if (n === 3 && focus && !a.g().beaten.includes('tower:hope')) {
      await a.inside(0.55, -2.4);
      if (!a.g().beaten.includes('tower:hope')) {
        if (!a.g().battle) await a.talk(said`Talk to ${personName('Channeler')}`);
        await towerWalkingControl(a);
      }
      a.assert(a.g().beaten.includes('tower:hope'), 'Wrong 3F Channeler');
    }
    if (n === 5) {
      const center = JSON.stringify(a.g().lastCenter);
      await a.inside(0, 0.35);
      if (!a.doc().querySelector('.pk-talk')?.hidden) await towerWalkingControl(a);
      const all = a.g().party;
      a.assert(
        all.every((m) => m.hp === m.maxHp && !m.status && m.moves.every((v) => v.pp === v.maxPp)),
        '5F walk-in ward did not restore party',
      );
      a.assert(JSON.stringify(a.g().lastCenter) === center, '5F ward registered a blackout center');
      if (focus) {
        a.assert(
          all.some((m) => m.species === 'Pidgey' && m.hp > 0),
          'Fainted second slot was not healed',
        );
        await a.load();
        floorAt(a, 5);
        a.assert(
          a.g().party.every((m) => m.hp === m.maxHp),
          'Ward restore lost on Continue',
        );
      }
      a.pass('5F purified zone restored the team without replacing the Center');
    }
    const [x, z] = ends[n - 1];
    await a.inside(x, z);
    await a.talk(new RegExp(`upstairs to ${n + 1}F`));
    floorAt(a, n + 1);
    if (focus && n === 3) {
      // Walk the same reciprocal stair back; no shortcut or second free battle.
      await a.talk(/downstairs to 3F/);
      floorAt(a, 3);
      await a.talk(/upstairs to 4F/);
      floorAt(a, 4);
    }
  }
  await a.inside(south.x, south.z);
  if (!a.d().foe && a.doc().querySelector('.pk-talk')?.hidden) await a.talk(/upstairs to 7F/);
}
export async function approachSummit(a) {
  await a.talk(/upstairs to 7F/);
  floorAt(a, 7);
  a.assert(!a.g().battle, 'Pair started on a load or on the staircase, not the summit approach');
  await a.inside(0, 1.23);
  a.assert(a.g().battle?.opponentId === 'tower-rockets', 'Missing summit encounter');
}
export async function focusedTower(a) {
  const p = a.fixture({
      room: 'tower',
      floor: 1,
      pos: { x: 0, z: 3 },
      field: { silphScope: true },
      player: { x: 225, z: -17.2 },
    }),
    g = JSON.parse(p.game);
  const second = createMonster('Pidgey', 14);
  second.hp = 0;
  second.status = 'poison';
  second.moves[0].pp = 0;
  g.party.push(second);
  g.dex.seen.push('Pidgey');
  g.dex.caught.push('Pidgey');
  p.game = JSON.stringify(g);
  p.towerLayout = 7;
  await a.stage(
    'Focused seven-floor fixture: pre-owned Scope, fainted Pidgey; no Tower victories',
    p,
  );
  await climbToTowerGhost(a, { focus: true });
  floorAt(a, 6);
  a.assert(a.g().battle?.enemy.species === 'Marowak', 'Scope did not identify Marowak');
  await a.merged?.fresh('6F gate', 'event');
  await a.load();
  a.merged?.resumed('6F Marowak');
  await a.bout();
  a.assert(a.g().flags.towerSpirit && !a.g().flags.flute, 'Ghost win inferred the gift');
  await approachSummit(a);
  await a.merged?.fresh('7F pair', 'rocket', 'MUSIC_MEET_JESSIE_JAMES', 'bgm');
  a.assert(a.g().battle.enemy.species === 'Meowth', 'Wrong new lead');
  await a.move();
  await a.load();
  a.assert(a.g().battle.enemy.species === 'Arbok', 'Wrong new second slot');
  await a.bout();
  await a.inside(0, -1.7);
  await a.talk(said`${personName('Mr. Fuji')}`);
  a.assert(!a.g().flags.flute && a.d().floor === 7, 'Item paid in tower');
  await a.dismiss();
  await a.load();
  a.assert(
    a.d().room === 'lavender-home' && a.g().flags.fujiHome && !a.g().flags.flute,
    'Escort or pending gift lost',
  );
  await a.inside(1.65, -1.5);
  await a.talk(said`${personName('Mr. Fuji')}`);
  a.assert(a.g().flags.flute, 'No home gift');
  await a.dismiss();
  await a.load();
  await a.talk(said`${personName('Mr. Fuji')}`);
  a.assert(!/Take this/.test(a.words()), 'Gift repeated');
  a.pass('Tower rescue and exactly one later home gift survive Continue');
  for (const [name, n] of [
    ['ghost', 6],
    ['rocketsStart', 7],
    ['rocketsMid', 7],
    ['hall', 7],
  ]) {
    const raw = structuredClone(examples.examples[name]),
      before = JSON.parse(raw.game);
    await a.stage('True 03 fixture · ' + name, raw);
    floorAt(a, n);
    a.assert(a.packet().towerLayout === 7, 'New save lacks Tower layout tag');
    if (before.battle) {
      a.assert(
        !a.doc().querySelector('dialog.be-plane[open]') &&
          a.g().battle.enemy.species === before.battle.enemy.species &&
          a.g().battle.turn === before.battle.turn,
        'Legacy battle changed or replayed intro',
      );
    } else
      a.assert(
        JSON.stringify(raw.field.induction) === JSON.stringify(a.packet().field.induction) &&
          a.g().flags.flute &&
          a.g().flags.snorlax &&
          a.g().flags.snorlax12,
        'Hall/Flute/road state changed',
      );
    a.pass('Continued 03 ' + name + ' on ' + n + 'F without awarding new milestones');
  }
}
