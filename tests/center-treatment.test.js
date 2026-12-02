import { expect, test } from 'bun:test';
import { createGame, createMonster, interact, serialize, deserialize } from '../src/core/game.js';
import {
  planTreatment,
  registeredCenter,
  sockets,
  treatmentFrame,
  treatmentSession,
} from '../src/center/treatment.js';
import { buildings } from '../src/atlas.js';
const species = ['Pikachu', 'Eevee', 'Pidgey', 'Mankey', 'Butterfree', 'Spearow'];
function sample(n) {
  const g = createGame();
  g.party = species.slice(0, n).map((s) => createMonster(s, 11));
  g.party.forEach((m, i) => {
    m.hp = i ? 0 : 1;
    m.status = 'sleep';
    m.sleepTurns = 2;
    m.moves[0].pp = 0;
  });
  return g;
}
for (const n of [1, 2, 3, 6])
  test(`${n} real party slots: load, treat, unload in order; an old motion option changes nothing`, () => {
    for (const reduced of [false, true]) {
      const g = sample(n),
        plan = planTreatment(g),
        counts = [],
        lamps = [],
        returned = [];
      let heals = 0,
        cues = 0;
      const tx = treatmentSession(plan, {
        reduced,
        restore() {
          heals++;
          interact(g, 'center');
        },
        cue() {
          cues++;
        },
      });
      expect(tx.accept()).toBe(true);
      expect(tx.accept()).toBe(false);
      // One length, whatever is asked for: the moving treatment.
      expect(tx.frame().duration).toBe(treatmentFrame(n, 0).duration);
      expect(treatmentFrame(n, 1.3, true)).toEqual(treatmentFrame(n, 1.3));
      for (let i = 0; i < 1500; i++) {
        const f = tx.step(0.01);
        const on = f.slots.filter((s) => s.seated).length,
          lit = f.slots.filter((s) => s.light > 0.1).length;
        if (f.phase === 'loading' || f.phase === 'treating') counts.push(on);
        if (f.phase === 'treating') lamps.push(lit);
        if (f.phase === 'returning' || f.phase === 'handover') returned.push(on);
        if (!f.ready) expect(g.party[0].hp).toBe(1);
        if (f.done) break;
      }
      expect([...new Set(counts)]).toEqual(Array.from({ length: n + 1 }, (_, i) => i));
      expect([...new Set(lamps)]).toEqual(Array.from({ length: n + 1 }, (_, i) => i));
      expect(returned.at(-1)).toBe(0);
      expect(tx.frame().handover).toBe(1);
      expect(tx.frame().slots.some(s => s.seated || s.light > 0)).toBe(false);
      expect(tx.state).toBe('finished');
      for (let j = 0; j < 25; j++) {
        tx.accept();
        tx.step(500);
        tx.leave();
      }
      expect(tx.state).toBe('closed');
      expect([heals, cues, tx.visits]).toEqual([1, 1, 1]);
      expect(
        g.party.every(
          (m) => m.hp === m.maxHp && !m.status && m.moves.every((v) => v.pp === v.maxPp),
        ),
      ).toBe(true);
    }
  });
test('cancel, a played treatment and a blackout recovery have one owner; unsupported party is refused', () => {
  const g = sample(3),
    p = planTreatment(g);
  let counter = 0,
    cues = 0;
  const options = {
    restore() {
      counter++;
    },
    cue() {
      cues++;
    },
  };
  // Play a session to its end the only way there is: one rendered frame after another.
  const play = (tx) => {
    for (let i = 0; i < 4000 && !tx.frame().done; i++) tx.step(1 / 60);
    return tx.frame().done;
  };
  const no = treatmentSession(p, options);
  expect(no.state).toBe('offer');
  no.step(50); // nothing was agreed: time does not start a treatment
  expect(no.leave()).toBe(true);
  no.accept();
  no.step(50);
  expect([counter, cues, no.state]).toEqual([0, 0, 'closed']);
  const yes = treatmentSession(p, options);
  yes.accept();
  expect(yes.leave()).toBe(false); // accepted: it cannot be left before it has been played
  expect(play(yes)).toBe(true);
  expect(yes.leave()).toBe(true);
  yes.step(80);
  expect([counter, cues]).toEqual([1, 1]);
  const recovery = treatmentSession(p, { ...options, recovery: true });
  expect(recovery.state).toBe('pending');
  expect(recovery.leave()).toBe(false);
  expect(play(recovery)).toBe(true);
  expect(recovery.leave()).toBe(true);
  expect([counter, cues, recovery.visits]).toEqual([1, 2, 0]);
  expect(treatmentSession({ party: [] }, options)).toBeNull();
});
test('choose the actual party, not boxes, first occupied index or an unowned follower', () => {
  const g = sample(6);
  g.box = [createMonster('Mewtwo', 45)];
  g.party[2] = createMonster('Pikachu', 8);
  g.party[2].palletPartner = true;
  g.flags.pallet = 'walking';
  const p = planTreatment(g);
  expect(p.buddy).toBe(2);
  expect(p.party.map((m) => m.species)).toEqual(g.party.map((m) => m.species));
  expect(p.party.length).toBe(6);
  g.party.splice(2, 1);
  expect(planTreatment(g).buddy).toBe(-1);
  delete g.flags.pallet;
  expect(planTreatment(g).buddy).toBe(0);
});
test('registered center accepts its actual approach radius on reload, not home, another town, or the mart', () => {
  const g = createGame(),
    b = buildings.find((b) => b.id === 'center-viridian');
  expect(registeredCenter(g, buildings)).toBeNull();
  g.player.x = b.door.x + 1.8;
  g.player.z = b.door.z;
  interact(g, 'center');
  expect(registeredCenter(deserialize(serialize(g)), buildings).id).toBe(b.id);
  interact(g, 'mom');
  expect(registeredCenter(g, buildings)).toBeNull();
  g.lastCenter = buildings.find((b) => b.id === 'mart-viridian').door;
  expect(registeredCenter(g, buildings)).toBeNull();
  expect(new Set(sockets.map((s) => s.x)).size).toBe(2);
  expect(new Set(sockets.map((s) => s.z)).size).toBe(3);
  expect(treatmentFrame(6, 0).slots.every((s) => !s.visible)).toBe(true);
});
