// Served only by the loopback QA server when the tester explicitly selects stepped replay.
// Normal index.html and Pokemon-Yellow.html never load this file. The browser still handles
// real keyboard events, DOM, WebGL, storage, promises and turn timers. Only requested frames
// receive a reproducible 1/30 s tick; it does not move actors or set results. Not an FPS test.
(() => {
  let queue = new Map(),
    id = 0,
    stamp = performance.now();
  window.requestAnimationFrame = (fn) => {
    queue.set(++id, fn);
    return id;
  };
  window.cancelAnimationFrame = (key) => queue.delete(key);
  window.kantoQAFrame = () => {
    stamp += 1000 / 30;
    const batch = queue;
    queue = new Map();
    for (const fn of batch.values()) fn(stamp);
  };
})();
