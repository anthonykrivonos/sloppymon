import { planTreatment, treatmentSession } from './treatment.js';
import { makeStage } from './stage.js';
import './visit.css';

// One modal, one timeline, one normal restore. No timer can outlive a visit.
export function centerVisit({
  root,
  world,
  room,
  at,
  game,
  reduced,
  lock,
  restore,
  cue,
  returned,
}) {
  const stage = makeStage();
  let modal = null,
    tx = null,
    clock = 0,
    phase = '',
    recent = null,
    blackout = false,
    failed = false;
  const button = (id) => modal?.querySelector(`[data-care="${id}"]`);
  function sameCounter() {
    if (!recent) return false;
    const p = at();
    if (room()?.id !== recent.id || Math.hypot(p.x - recent.x, p.z - recent.z) > 0.22)
      recent = null;
    return !!recent;
  }
  function refresh(f) {
    if (!modal) return;
    const key = tx.accepted ? f.phase : 'offer';
    const labels = {
      offer: 'Heal your party?',
      handoff: 'Receiving party',
      loading: 'Placing Poké Balls',
      treating: 'Healing party',
      returning: 'Returning Poké Balls',
      handover: 'Returning party',
      done: failed ? 'Party restored · save unavailable' : 'Party restored',
    };
    if (key !== phase) {
      const old = phase;
      phase = key;
      modal.dataset.phase = key;
      modal.querySelector('[role=status]').textContent = labels[key];
      button('heal').hidden = button('cancel').hidden = key !== 'offer';
      button('skip').hidden = key === 'offer' || key === 'done';
      button('done').hidden = key !== 'done';
      if (key === 'offer') button('heal').focus();
      else if (key === 'done') button('done').focus();
      else if (old === 'offer' || !old) button('skip').focus();
    }
    const label = modal.querySelector('small');
    const seats = f.slots.filter((s) => s.seated).length;
    const text =
      key === 'offer' || key === 'done'
        ? `${tx.plan.party.length} in party`
        : `${seats} / ${tx.plan.party.length} on machine`;
    if (label.textContent !== text) label.textContent = text;
  }
  function action(id) {
    if (!tx) return;
    if (id === 'heal') {
      tx.accept();
      refresh(tx.frame());
    } else if (id === 'cancel' && !tx.accepted) tx.leave();
    else if (id === 'skip' && tx.accepted) refresh(tx.skip());
    else if (id === 'done' && tx.frame().done) tx.leave();
  }
  function key(e) {
    if (!tx || e.ctrlKey || e.altKey || e.metaKey) return;
    const allowed = [
      'Tab',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'KeyE',
      'Enter',
      'Space',
      'KeyZ',
      'Escape',
      'KeyX',
      'Backspace',
    ];
    if (!allowed.includes(e.code)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    const buttons = [...modal.querySelectorAll('button:not([hidden])')];
    if (['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) {
      const i = buttons.indexOf(document.activeElement);
      buttons[
        (i +
          (e.shiftKey || e.code === 'ArrowLeft' || e.code === 'ArrowUp' ? -1 : 1) +
          buttons.length) %
          buttons.length
      ].focus();
      return;
    }
    if (['Escape', 'KeyX', 'Backspace'].includes(e.code))
      action(!tx.accepted ? 'cancel' : tx.frame().done ? 'done' : 'skip');
    else
      action(
        modal.contains(document.activeElement)
          ? document.activeElement.dataset.care
          : buttons[0]?.dataset.care,
      );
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
    phase = '';
    failed = false;
    lock(true);
    const w = world();
    w.centerCare = this;
    tx = treatmentSession(plan, {
      reduced: reduced(),
      recovery,
      restore() {
        failed = !restore();
      },
      cue,
      end(accepted) {
        const p = at();
        if (accepted) recent = { id: room().id, x: p.x, z: p.z };
        stage.stop(w, plan, accepted);
        window.removeEventListener('keydown', key, true);
        modal.remove();
        modal = null;
        root.inert = false;
        root.style.visibility = '';
        tx = null;
        lock(false);
        returned(recovery, accepted);
        document.querySelector('#world')?.focus({ preventScroll: true });
      },
    });
    root.inert = true;
    root.style.visibility = 'hidden';
    modal = document.createElement('section');
    modal.className = 'center-care';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'center-care-title');
    modal.innerHTML =
      '<div class="center-care-card pk-box"><header id="center-care-title">Pokémon Center</header><p role="status" aria-live="polite"></p><small></small><div><button type="button" data-care="heal">Heal</button><button type="button" data-care="cancel">Cancel</button><button type="button" data-care="skip">Skip animation</button><button type="button" data-care="done">Done</button></div></div>';
    modal.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-care]');
      if (b && !b.hidden) action(b.dataset.care);
    });
    window.addEventListener('keydown', key, true);
    root.parentElement.append(modal);
    stage.start(w, at(), reduced());
    refresh(tx.frame());
    return true;
  }
  return {
    begin,
    get active() {
      return !!tx;
    },
    blocked: sameCounter,
    input() {
      const b = modal?.querySelector('button:focus');
      if (b && !b.hidden) action(b.dataset.care);
    },
    frame(dt, day) {
      if (!tx) return;
      clock += dt;
      const f = tx.step(dt);
      refresh(f);
      stage.paint(world(), tx, f, clock, day, blackout);
    },
    perch(w, at) {
      stage.afterBuddy(w, at);
    },
    inspect() {
      return {
        phase: tx ? phase : null,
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
