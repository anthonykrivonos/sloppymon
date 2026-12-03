import { planTreatment, treatmentSession } from './treatment.js';
import { makeStage } from './stage.js';
import { copy } from '../locales/ui/index.js';
import { copy as careCopy } from '../locales/battle/index.js';
import { placeName } from '../locales/names/index.js';

// One visit, one timeline, one normal restore. No timer can outlive a visit.
// The counter has no window of its own: the offer, the treatment status and the return are
// drawn by the shared Game Boy interface (src/interface.js `service`), in the ordinary text
// window and the ordinary choice window. This file decides what they say, never how they look.
const title = placeName('SloppyMon Center');
const choices = Object.freeze([
  Object.freeze({ id: 'heal', label: copy('center.heal'), tip: 'center:heal' }),
  Object.freeze({ id: 'cancel', label: copy('center.cancel') }),
]);
export function centerVisit({
  ui,
  world,
  room,
  at,
  game,
  lock,
  restore,
  cue,
  returned,
  stage = makeStage(), // the 3D counter; a test may stand in for it
}) {
  let tx = null,
    clock = 0,
    phase = '',
    count = '',
    recent = null,
    blackout = false,
    failed = false;
  function sameCounter() {
    if (!recent) return false;
    const p = at();
    if (room()?.id !== recent.id || Math.hypot(p.x - recent.x, p.z - recent.z) > 0.22)
      recent = null;
    return !!recent;
  }
  function refresh(f) {
    if (!tx) return;
    const key = tx.accepted ? f.phase : 'offer';
    const seats = f.slots.filter((s) => s.seated).length,
      party = tx.plan.party.length,
      resting = key === 'offer' || key === 'done';
    // The window changes with the phase and the count beside it. Its text is read from the
    // catalog only then, not on every frame.
    const tally = resting ? `${party}` : `${seats}/${party}`;
    if (key === phase && tally === count) return;
    phase = key;
    count = tally;
    const labels = {
      offer: careCopy('centerVisit.offer'),
      handoff: careCopy('centerVisit.handoff'),
      loading: careCopy('centerVisit.loading'),
      treating: careCopy('centerVisit.treating'),
      returning: careCopy('centerVisit.returning'),
      handover: careCopy('centerVisit.handover'),
      done: failed ? careCopy('centerVisit.doneUnsaved') : careCopy('centerVisit.done'),
    };
    const note = resting
      ? careCopy('centerVisit.inParty', { party })
      : careCopy('centerVisit.onMachine', { seated: seats, party });
    // Declining is offered only before the service begins. Once it is accepted there is
    // nothing to choose until every part has been played; then one Continue returns the party.
    ui().service({
      key,
      name: title,
      text: labels[key],
      note,
      choices: key === 'offer' ? choices : [],
      cancel: key === 'offer' ? 'cancel' : key === 'done' ? 'done' : null,
      more: key === 'done' ? { id: 'done', label: copy('center.done') } : null,
    });
  }
  function action(id) {
    if (!tx) return false;
    if (id === 'heal') {
      if (!tx.accept()) return false;
      refresh(tx.frame());
      return true;
    }
    if (id === 'cancel') return !tx.accepted && tx.leave();
    if (id === 'done') return tx.frame().done && tx.leave();
    return false;
  }
  function begin(recovery = false) {
    if (
      tx ||
      game().battle ||
      room()?.kind !== 'center' ||
      room()?.service !== 'center' ||
      !game().party.length ||
      (!recovery && sameCounter())
    )
      return false;
    const plan = planTreatment(game());
    blackout = recovery;
    clock = 0;
    phase = count = '';
    failed = false;
    lock(true);
    const w = world();
    w.centerCare = this;
    tx = treatmentSession(plan, {
      recovery,
      restore() {
        failed = !restore();
      },
      cue,
      end(accepted) {
        const p = at();
        if (accepted) recent = { id: room().id, x: p.x, z: p.z };
        stage.stop(w, plan, accepted);
        tx = null;
        ui().service(null);
        lock(false);
        returned(recovery, accepted);
      },
    });
    stage.start(w, at());
    refresh(tx.frame());
    return true;
  }
  return {
    begin,
    get active() {
      return !!tx;
    },
    blocked: sameCounter,
    /** A choice or Continue from the shared interface: 'heal', 'cancel' or 'done'. */
    action,
    /**
     * While a visit is on, the counter takes every game action and uses two: a choice from the
     * shared interface, and a pad's A as Confirm. Returns false when no visit is on.
     */
    route(name, payload) {
      if (!tx) return false;
      if (name === 'service') action(payload);
      else if (name === 'interact') ui().confirm();
      return true;
    },
    frame(dt, day) {
      if (!tx) return;
      clock += dt;
      const f = tx.step(dt);
      // Whatever else closed the text window, a visit in progress is never left without it.
      if (!ui().serving()) phase = count = '';
      refresh(f);
      stage.paint(world(), tx, f, clock, day, blackout);
    },
    perch(w, at) {
      stage.afterBuddy(w, at);
    },
    inspect() {
      return {
        phase: tx ? phase : null,
        state: tx?.state ?? null,
        party: tx?.plan.party.map((p) => p.species) ?? [],
        station: stage.state(),
        perched: stage.perched,
        paid: tx?.paid ?? false,
        normalRestores: tx?.visits ?? 0,
        blackout: !!tx && blackout,
      };
    },
  };
}
