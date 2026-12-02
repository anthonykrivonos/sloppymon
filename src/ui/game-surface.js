// Suppress browser gestures only inside the game. Inner sheets keep native one-finger
// scrolling and form pickers. Independent Pointer Events still own movement and sprint.
export function lockGameSurface(game) {
  if (!game) return;
  const editable = (el) => el?.closest?.('input,textarea,select,[contenteditable="true"]');
  const scroller = (el) =>
    el?.closest?.('.pk-body,.pk-dex-ledger,.pk-start-list,.pk-choices,.sp-card,[data-scroll]');
  game.addEventListener('selectstart', (e) => {
    if (!editable(e.target)) e.preventDefault();
  });
  game.addEventListener('dragstart', (e) => {
    if (!editable(e.target)) e.preventDefault();
  });
  game.addEventListener('contextmenu', (e) => {
    if (!editable(e.target)) e.preventDefault();
  });
  for (const type of ['gesturestart', 'gesturechange', 'gestureend'])
    game.addEventListener(
      type,
      (e) => {
        if (e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
  let finger = null,
    lastY = 0;
  game.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) {
        finger = e.touches[0].identifier;
        lastY = e.touches[0].clientY;
      }
    },
    { passive: true },
  );
  game.addEventListener(
    'touchmove',
    (e) => {
      if (!e.cancelable) return;
      // A select keeps its native single-finger picker, not a two-finger page pinch.
      if (e.touches.length !== 1) {
        e.preventDefault();
        return;
      }
      if (editable(e.target)) return;
      const point = e.touches[0],
        dy = point.identifier === finger ? point.clientY - lastY : 0;
      finger = point.identifier;
      lastY = point.clientY;
      // Do not chain or rubber-band at either boundary. If the nearest list cannot scroll,
      // a containing sheet can still handle one finger (e.g. a short Sloppydex ledger).
      for (let s = scroller(e.target); s && game.contains(s); s = scroller(s.parentElement)) {
        const max = s.scrollHeight - s.clientHeight;
        if (
          max > 1 &&
          ((dy < 0 && s.scrollTop < max - 1) || (dy > 0 && s.scrollTop > 1) || dy === 0)
        )
          return;
      }
      e.preventDefault();
    },
    { passive: false },
  );
  // Chromium reports a trackpad pinch as a Ctrl+wheel. Ordinary list wheels stay native.
  game.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey && e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
  game.addEventListener('dblclick', (e) => {
    if (!editable(e.target) && e.cancelable) e.preventDefault();
  });
}
