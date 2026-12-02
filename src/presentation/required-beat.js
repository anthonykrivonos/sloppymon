// The one rule for every animation and cutscene in the game (docs/REQUIRED-BEATS.md).
// A beat is `pending` until its own clock has run to its end, then `finished`. Only time moves
// it. There is deliberately no method here that a button, key, pad, held input or preference
// could call to end it early: a caller can only ask whether it has been played.
export function requiredBeat(seconds) {
  const length = Math.max(0, Number(seconds) || 0);
  let t = 0;
  return {
    get seconds() {
      return length;
    },
    get elapsed() {
      return t;
    },
    get remaining() {
      return Math.max(0, length - t);
    },
    get finished() {
      return t >= length;
    },
    get state() {
      return t >= length ? 'finished' : 'pending';
    },
    /** Moves the beat on by one rendered frame. A hidden page renders none, so the beat waits. */
    step(dt) {
      if (dt > 0 && Number.isFinite(dt)) t = Math.min(length, t + dt);
      return t >= length;
    },
  };
}
// What a control does while its beat is pending: it stays where it is, keeps the focus and
// is announced as unavailable. `disabled` would drop the focus and strand a keyboard player.
export function offerContinue(button, ready) {
  if (!button) return;
  if (ready) button.removeAttribute('aria-disabled');
  else button.setAttribute('aria-disabled', 'true');
}
export const continueReady = (button) =>
  !!button && !button.hidden && button.getAttribute('aria-disabled') !== 'true';
