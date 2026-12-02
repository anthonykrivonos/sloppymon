// Private review fixtures, never imported by the release entry point. No saves and no new
// gameplay commands. Levels/slots come from the shipped factories; art studies have no rules.
import { MOVES, SPECIES } from '../src/core/content.js';
import { createGame, createMonster, moveSlot } from '../src/core/state.js';
import { startBattle, battleAction } from '../src/core/battle.js';
import { MOVE_SCORES } from '../src/moves/scores.js';
export function witnesses() {
  const found = new Map(),
    levels = [24, 16, 32, 8, 40, 5, ...Array.from({ length: 100 }, (_, i) => i + 1)];
  for (const l of new Set(levels))
    for (const sp of Object.keys(SPECIES))
      for (const [i, m] of createMonster(sp, l).moves.entries())
        if (!found.has(m.name)) found.set(m.name, { sp, l, i });
  return found;
}
export const learned = witnesses();
export const availability = (name) =>
  learned.has(name)
    ? 'learned'
    : name === 'Struggle'
      ? 'PP fallback'
      : MOVES[name]
        ? 'defined only'
        : 'art only';
export function makeCase(name, option = 'normal', who = 'own') {
  const score = MOVE_SCORES[name];
  if (!score) throw Error('No score for ' + name);
  const source = availability(name),
    proof = learned.get(name),
    g = createGame();
  const user = createMonster(
    proof?.sp || (name === 'Struggle' ? 'Rattata' : 'Pikachu'),
    proof?.l || 24,
  );
  const sp =
    option === 'immune'
      ? MOVES[name]?.type === 'ground'
        ? 'Pidgey'
        : MOVES[name]?.type === 'electric'
          ? 'Sandshrew'
          : 'Gastly'
      : option === 'copy fail'
        ? 'Ditto'
        : 'Wartortle';
  const target = createMonster(sp, 32);
  // Stop incidental damage from cutting a study short; Wartortle's Harden is its actual move.
  const quiet = target.moves.find((m) => ['Harden', 'Growl', 'Leer', 'Tail Whip'].includes(m.name));
  if (quiet) for (const m of target.moves) if (m !== quiet) m.pp = 0;
  if (name === 'Struggle') for (const m of user.moves) m.pp = 0;
  if (source === 'defined only') user.moves = [moveSlot(name)]; // explicitly labeled, isolated rule fixture
  if (option === 'faint') target.hp = 1;
  if (option === 'recoil faint') user.hp = 1;
  if (option === 'already asleep') {
    target.status = 'sleep';
    target.sleepTurns = 2;
  }
  if (option === 'stuck') {
    user.status = 'sleep';
    user.sleepTurns = 2;
  }
  if (MOVES[name]?.drain || MOVES[name]?.effect === 'heal')
    user.hp = option === 'full HP' ? user.maxHp : Math.max(1, Math.floor(user.maxHp * 0.46));
  // The QA fixture may reverse the natural fighter's side; enemy AI picks its only usable slot.
  if (who === 'foe' && source === 'learned')
    for (const m of user.moves) if (m.name !== name) m.pp = 0;
  const own = who === 'foe' ? target : user,
    foe = who === 'foe' ? user : target;
  g.party = [own];
  startBattle(g, 'wild', [foe], 'route1');
  if (option === 'capped' && MOVES[name]?.effect?.includes(':')) {
    const [side, stat, delta] = MOVES[name].effect.split(':');
    g.battle[(side === 'self') === (who === 'own') ? 'playerStages' : 'enemyStages'][stat] =
      Math.sign(+delta) * 6;
  }
  const initial = structuredClone(g),
    snapshots = { own: { species: own.species }, foe: { species: foe.species } };
  if (source === 'art only')
    return {
      source,
      initial,
      after: g,
      beats: [
        {
          kind: 'move',
          result: 'study',
          move: name,
          side: who,
          ...snapshots,
          text: 'Animation study only. No battle rule, damage or status is simulated.',
        },
      ],
      index: 0,
    };
  const i =
    who === 'foe'
      ? Math.max(
          0,
          own.moves.findIndex((m) => m.pp > 0),
        )
      : proof?.i || 0;
  const roll = option === 'miss' ? 0.9999 : 0.41;
  const r = battleAction(g, { type: 'move', index: i }, () => roll);
  if (!r.ok) throw Error(r.text);
  const index = r.beats.findIndex((b) => b.kind === 'move' && b.move === name && b.side === who);
  return {
    source,
    initial,
    after: g,
    beats: r.beats,
    index: index < 0 ? r.beats.findIndex((b) => b.side === who) : index,
  };
}
