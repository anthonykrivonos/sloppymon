// A time model, not a second healing implementation. Effects have exactly one owner:
// interact(game, 'center') for a visit; core.blackout() already healed a blackout party.
export const machine = Object.freeze({ x: -1.95, y: 1.01, z: -2.47 });
export const sockets = Object.freeze(
  Array.from({ length: 6 }, (_, i) =>
    Object.freeze({
      x: 0.2 + (i % 2 ? 0.172 : -0.172),
      z: (Math.floor(i / 2) - 1) * 0.181,
    }),
  ),
);
export const counterPos = Object.freeze({ x: 0, z: -1.4 });
export function registeredCenter(game, buildings) {
  // A normal service saves Red's world coordinates while he is indoors: the doorstep
  // used to enter, not a room-space coordinate. Mom/never-healed must stay at home.
  const p = game.lastCenter;
  if (!p) return null;
  return (
    buildings.find(
      (b) =>
        b.kind === 'center' &&
        b.service === 'center' &&
        Math.hypot(b.door.x - p.x, b.door.z - p.z) <= 2.32,
    ) || null
  );
}
export function planTreatment(g) {
  const party = g.party
    .slice(0, 6)
    .map((m, i) => ({ index: i, species: m.species, down: m.hp <= 0, partner: !!m.palletPartner }));
  // The previous edition did not tag its first Pikachu. Its follower is an untagged
  // party Pikachu; do not infer a missing partner for a save from the Pallet patch.
  const buddy =
    party.find((p) => p.partner)?.index ??
    (!g.flags?.pallet ? party.find((p) => p.species === 'Pikachu')?.index : undefined);
  return { party, buddy: buddy ?? -1 };
}
const clamp = (x) => Math.max(0, Math.min(1, x));
// Seconds for each part of a treatment. There is one pace: the treatment always moves.
const PACE = Object.freeze({ hand: 0.82, load: 0.4, light: 0.27, hold: 0.68, back: 0.3, end: 0.69 });
export const treatmentPace = () => PACE;
/** The longest interval one rendered frame may add, the same limit as the game loop. */
export const MAX_FRAME = 0.075;
export function treatmentFrame(n, t) {
  const { hand, load, light, hold, back, end } = PACE;
  const seat = hand + n * load,
    take = seat + n * light + hold,
    returnEnd = take + n * back,
    duration = returnEnd + end;
  const phase =
    t < hand
      ? 'handoff'
      : t < seat
        ? 'loading'
        : t < take
          ? 'treating'
          : t < returnEnd
            ? 'returning'
            : t < duration
              ? 'handover'
              : 'done';
  const slots = Array.from({ length: n }, (_, i) => {
    const into = clamp((t - hand - i * load) / load),
      away = clamp((t - take - (n - 1 - i) * back) / back);
    const glow = t >= seat ? clamp((t - seat - i * light) / (light * 0.65)) : 0;
    return {
      into,
      away,
      seated: into === 1 && away === 0,
      visible: into > 0 && away < 1,
      light: away === 0 ? glow : glow * (1 - away),
    };
  });
  return {
    phase,
    slots,
    duration,
    hand: clamp(t / hand),
    handover: t >= duration ? 1 : clamp((t - returnEnd) / end),
    ready: t >= seat,
    done: t >= duration,
  };
}
// A treatment is a required beat (src/presentation/required-beat.js). Its states:
//   offer    nothing has been agreed. `leave()` declines; nothing is healed, charged or played.
//   pending  accepted (or a blackout recovery). Only `step(dt)` moves it. `leave()` is refused.
//   finished every part has been played. `leave()` returns the party.
//   closed   the visit is over; every call is inert.
// There is no call that jumps to the end. The party is restored and the cue played exactly
// once, when the last ball is seated, whatever is pressed and however often.
export function treatmentSession(plan, options) {
  if (!plan.party.length) return null;
  let t = 0,
    accepted = !!options.recovery,
    paid = !!options.recovery,
    cued = false,
    closed = false,
    visits = 0;
  const read = () => treatmentFrame(plan.party.length, t);
  function settle() {
    if (!paid) {
      paid = true;
      visits++;
      options.restore();
    }
    if (!cued) {
      cued = true;
      options.cue?.();
    }
  }
  return {
    plan,
    get accepted() {
      return accepted;
    },
    get paid() {
      return paid;
    },
    get visits() {
      return visits;
    },
    get closed() {
      return closed;
    },
    get state() {
      return closed ? 'closed' : !accepted ? 'offer' : read().done ? 'finished' : 'pending';
    },
    frame: read,
    accept() {
      if (accepted || closed) return false;
      accepted = true;
      return true;
    },
    step(dt) {
      if (!accepted || closed) return read();
      // One call is one rendered frame. A frame after a stall is clamped by the game loop, and
      // here as well: no caller can hand in a long interval to run past what was not shown.
      const frame = Math.min(MAX_FRAME, Number.isFinite(dt) ? Math.max(0, dt) : 0);
      t = Math.min(read().duration, t + frame);
      const f = read();
      if (f.ready) settle();
      return f;
    },
    leave() {
      if (closed || (accepted && !read().done)) return false;
      closed = true;
      options.end?.(accepted);
      return true;
    },
  };
}
