// The real ground for the sight and walk tests: the scenery's collision shapes as the game
// builds them (no picture is drawn), everybody who stands outdoors, and every floor of every
// building with its cast. Built once a process.
import * as T from 'three';
import { createSets } from '../../src/setpieces.js';
import { buildings, people } from '../../src/atlas.js';
import * as rooms from '../../src/interiors.js';
import { registerTrainer } from '../../src/core/game.js';
import { approaches, fieldEnv, roomEnv } from '../../src/trainer-sight.js';

// As the game does on start-up (src/main.js): the rules learn who carries a team.
for (const p of people)
  if (p.team) registerTrainer({ id: p.id, name: p.name, team: p.team, payout: p.payout, role: p.role });
for (const b of buildings) for (const t of rooms.trainersIn(b) || []) registerTrainer(t);

let field = null;
/** { sets, npcs, env }: the open world. `npcs` are fresh copies, as World makes them. */
export function fieldStage() {
  if (!field) {
    const old = globalThis.document,
      ctx = { fillRect() {}, strokeRect() {}, fillText() {}, createRadialGradient: () => ({ addColorStop() {} }) };
    let sets;
    try {
      globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
      sets = createSets(new T.Scene(), true);
    } finally {
      if (old) globalThis.document = old;
      else delete globalThis.document;
    }
    field = { sets };
  }
  const npcs = people.map((p) => ({ ...p }));
  return { sets: field.sets, npcs, env: fieldEnv(field.sets, npcs) };
}
let built = null;
const construct = () =>
  (built ??= buildings.map((b) => {
    const floors = [];
    for (let f = 1; f <= rooms.floorsOf(b); f++) floors.push(rooms.interiorFor(b, f));
    return { b, floors };
  }));
/** Everybody who stands in any room of the game. */
export const everyCast = () => construct().flatMap(({ floors }) => floors.flatMap((f) => f.cast));
/** Every floor that has somebody who comes over: [{ b, floor, floors, room, env, trainers }]. */
export function roomStages() {
  construct();
  const out = [];
  for (const { b, floors } of built)
    floors.forEach((made, i) => {
      // A cast of its own each time: a test may walk people about.
      const room = { ...made, cast: made.cast.map((c) => ({ ...c })) },
        trainers = room.cast.filter(approaches);
      if (trainers.length) out.push({ b, floor: i + 1, floors, room, env: roomEnv(room), trainers });
    });
  return out;
}
