// Private review fixtures, never imported by the release entry point. No saves and no new
// gameplay commands. Every one of the 165 moves is a move of the rules (src/core/moves.js):
// a case is a real fight between a creature that learns the move and a quiet opponent, set up
// so that the move can do what it does, and played for as many turns as the move takes.
import { MOVES, SPECIES } from '../src/core/content.js';
import { createGame, createMonster, moveSlot } from '../src/core/state.js';
import { startBattle, battleAction } from '../src/core/battle.js';
import { MOVE_SCORES } from '../src/moves/scores.js';
/** For each move, a species, a level and a slot at which a creature made by the rules knows it. */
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
  learned.has(name) ? 'learned' : name === 'Struggle' ? 'PP fallback' : MOVES[name] ? 'defined only' : 'art only';
/** How many turns the telling of a move takes when nothing stops it. */
export const turnsOf = (name) => (MOVES[name]?.charge ? 2 : 1);
/**
 * A fight in which `name` is used. `option` sets the scene: 'normal' (the move works), 'miss',
 * 'immune', 'faint', 'recoil faint', 'already asleep', 'stuck', 'full HP', 'capped', 'copy fail'.
 * Returns { source, initial, after, beats, index }: the beats of every turn played, and the
 * index of the beat in which the move does what it does (its strike, for a two-turn move).
 */
export function makeCase(name, option = 'normal', who = 'own') {
  const score = MOVE_SCORES[name];
  if (!score) throw Error('No score for ' + name);
  const move = MOVES[name],
    source = availability(name),
    proof = learned.get(name),
    g = createGame();
  const user = createMonster(proof?.sp || (name === 'Struggle' ? 'Rattata' : 'Pikachu'), proof?.l || 24);
  const sp =
    option === 'immune'
      ? move?.type === 'ground'
        ? 'Pidgey'
        : move?.type === 'electric'
          ? 'Sandshrew'
          : 'Gastly'
      : option === 'copy fail'
        ? 'Ditto'
        : 'Wartortle';
  const target = createMonster(sp, 32);
  // A quiet opponent: incidental damage must not cut a study short. Counter needs a blow to answer.
  target.moves = [moveSlot(move?.family === 'counter' && option === 'normal' ? 'Tackle' : 'Splash')];
  if (name === 'Struggle') for (const m of user.moves) m.pp = 0;
  if (option === 'faint') target.hp = 1;
  if (option === 'recoil faint') user.hp = 1;
  if (option === 'already asleep' || (move?.dream && option === 'normal')) {
    target.status = 'sleep';
    target.sleepTurns = 7;
  }
  if (option === 'stuck') {
    user.status = 'sleep';
    user.sleepTurns = 7;
  }
  if (move?.drain || move?.family === 'heal')
    user.hp = option === 'full HP' ? user.maxHp : Math.max(1, Math.floor(user.maxHp * 0.46));
  // A knock-out move never lands on something faster; a study of it is of the blow that lands.
  if (move?.ohko) user.speed = 999;
  // The QA fixture may reverse the natural fighter's side; enemy AI picks its only usable slot.
  if (who === 'foe' && source === 'learned') for (const m of user.moves) if (m.name !== name) m.pp = 0;
  const own = who === 'foe' ? target : user,
    foe = who === 'foe' ? user : target;
  g.party = [own];
  startBattle(g, 'wild', [foe], 'route1');
  const b = g.battle,
    mine = who === 'own' ? ['playerStages', 'playerVol', 'enemyStages', 'enemyVol'] : ['enemyStages', 'enemyVol', 'playerStages', 'playerVol'];
  if (option === 'capped' && move?.family === 'stat')
    b[move.on === 'self' ? mine[0] : mine[2]][move.stat] = Math.sign(move.change) * 6;
  // Mirror Move answers the opponent's last move: it has just used one.
  if (move?.family === 'mirror' && option === 'normal') b[mine[3]].lastMove = 'Tackle';
  const initial = structuredClone(g),
    i = who === 'foe' ? Math.max(0, own.moves.findIndex((m) => m.pp > 0)) : proof?.i || 0;
  // One number for the whole case. Low enough for a 30% move to land, high enough that
  // nothing else happens by luck; a miss is asked for by a number no move lands on.
  const roll = option === 'miss' ? 0.9999 : move?.ohko ? 0.29 : 0.41,
    beats = [];
  for (let turn = 0; turn < turnsOf(name) && g.battle; turn++) {
    const r = battleAction(g, { type: 'move', index: i }, () => roll);
    if (!r.ok) throw Error(r.text);
    beats.push(...r.beats);
  }
  const uses = beats.map((beat, at) => [beat, at]).filter(([beat]) => beat.kind === 'move' && beat.move === name && beat.side === who);
  // The strike of a two-turn move is its last beat; of a move that hits several times, its first.
  const index = !uses.length ? beats.findIndex((beat) => beat.side === who) : move?.charge ? uses.at(-1)[1] : uses[0][1];
  return { source, initial, after: g, beats, index, charge: move?.charge && uses.length > 1 ? uses[0][1] : -1 };
}
