// A new fight opens with its send-out (the `arrive` beat). A command chosen while that is
// still playing is neither dropped nor allowed to cut it short: the first one is kept, any
// later one is ignored, and the kept one is handed back when the arrival has been played.
// It belongs to one fight: a command kept for a fight that has since ended is forgotten.
export function firstCommandGate(arriving) {
  let kept = null;
  return {
    /** True when the command was taken to wait (or ignored because one already waits). */
    hold(cmd, bout) {
      if (!arriving()) return false;
      kept ??= { cmd, bout };
      return true;
    },
    /** Call every frame. Returns the kept command once, when the arrival is over. */
    release(bout) {
      if (!kept || arriving()) return null;
      const { cmd, bout: owner } = kept;
      kept = null;
      return owner === bout ? cmd : null;
    },
    clear() {
      kept = null;
    },
    get waiting() {
      return !!kept;
    },
  };
}
