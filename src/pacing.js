/**
 * Picks the render scale (device pixels per CSS pixel) from measured frame rates.
 * Feed it one average frame rate for roughly every 1.3 seconds of play.
 *
 * - Three slow samples in a row give up 15% of the resolution, down to `floor`.
 * - A long smooth stretch wins it back, so a few bad seconds do not blur the whole session.
 * - A scale that proved too slow twice is not tried again.
 * - A browser that is rationing frames (covered window, locked screen, 30 fps power saving)
 *   says nothing about the device, so those samples never lower the scale.
 */
export function createPacer(best, floor = 0.66) {
  const at = (step) => Math.max(Math.min(best, floor), best * 0.85 ** step),
    strikes = [];
  let last = 0;
  while (at(last) > at(last + 1) + 1e-9) last++;
  let step = 0,
    slow = 0,
    smooth = 0;
  return {
    get scale() {
      return at(step);
    },
    /** Returns the new scale when it changes, otherwise null. */
    sample(fps) {
      if (!Number.isFinite(fps) || fps < 8) {
        slow = smooth = 0;
        return null;
      }
      if (fps < 26) {
        smooth = 0;
        if (++slow < 3 || step >= last) return null;
        slow = 0;
        strikes[step] = (strikes[step] || 0) + 1;
        return at(++step);
      }
      slow = Math.max(0, slow - 1);
      if (fps < 50 || step === 0 || (strikes[step - 1] || 0) >= 2) {
        smooth = 0;
        return null;
      }
      if (++smooth < 12) return null;
      smooth = 0;
      return at(--step);
    },
  };
}
