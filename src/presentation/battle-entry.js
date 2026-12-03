import './battle-entry.css';
import { battleSlate, entryGate, entryTiming } from './battle-slate.js';

// A HUD-only wipe on the already-created, saved battle. No scene/camera reference, second
// renderer, animation-frame loop, game callback, save marker or input that resolves a turn.
//
// It is a slate of the game's own interface (docs/MENU-SYSTEM-AUDIT.md): two bands in the
// darkest shade with the fight's name in the menu's lettering, put over the whole interface
// with `curtain` (src/interface.js). While it is up the interface takes every key and does
// nothing with it; the slate covers every control, so no tap reaches one.
//
// The intro is a required beat (docs/REQUIRED-BEATS.md): the bars come in, the name is held
// for its reading time, the bars leave. It always moves, on every device and whatever a
// system or an old save asks for, and it leaves by itself. It has no control at all: no
// button, key, pad, pointer or preference ends it sooner, holds it or brings it back. Only a
// hidden page makes it wait, because nobody can read it then; it gets its whole reading time
// when the page returns.
// `ui` returns the interface: curtain(node | null).
export function createBattleEntry(root, ui = () => null) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    first = entryGate();
  let current = null;
  const close = () => current?.close();
  doc.addEventListener('visibilitychange', () => (doc.hidden ? current?.away() : current?.back()));
  win.addEventListener('pagehide', () => current?.away());
  win.addEventListener('pageshow', () => current?.back());
  function show(bout, { fresh, location, low }) {
    if (!first(bout, fresh) || doc.hidden || root.inert || current)
      return false;
    const slate = battleSlate(bout, location);
    if (!slate) return false;
    const screen = ui();
    if (!screen) return false;
    const plane = doc.createElement('section');
    const previous = doc.activeElement,
      abort = new AbortController(),
      listen = { signal: abort.signal },
      timing = entryTiming(slate.kind);
    let timers = [],
      closed = false,
      away = false; // the page is hidden
    const stop = () => {
      for (const t of timers) win.clearTimeout(t);
      timers = [];
    };
    const finish = () => {
      if (closed) return;
      closed = true;
      stop();
      abort.abort();
      current = null;
      root.classList.remove('be-covered');
      screen.curtain(null);
      plane.remove?.();
      const back =
        root.contains(previous) && !previous.closest('[hidden]')
          ? previous
          : root.querySelector('.pk-fight:not([hidden]) [data-fu=fight]');
      back?.focus?.({ preventScroll: true });
    };
    try {
      plane.className = 'be-plane';
      plane.dataset.kind = slate.kind;
      // Detail only: a low device leaves out the decorative stripes. The bars move the same.
      plane.dataset.detail = low ? 'low' : 'full';
      // Announced once, like a notice: it names the fight and asks for nothing.
      plane.setAttribute('role', 'status');
      plane.setAttribute('aria-labelledby', 'be-kind be-name');
      plane.setAttribute('aria-describedby', 'be-place be-partner');
      plane.innerHTML = `<header class="be-band be-north"><div class="be-copy"><div class="be-category" id="be-kind"></div><h2 id="be-name"></h2></div><i class="be-rails" aria-hidden="true"></i></header><footer class="be-band be-south"><div class="be-bill"><strong id="be-place"></strong><span id="be-partner"></span></div></footer>`;
      const q = (s) => plane.querySelector(s);
      q('#be-kind').textContent = slate.category;
      q('#be-name').textContent = slate.name;
      q('#be-place').textContent = slate.location;
      q('#be-partner').textContent = slate.detail;
      plane.style.setProperty('--be-in', timing.enter + 'ms');
      plane.style.setProperty('--be-out', timing.leave + 'ms');
      // The reading time, from its start. `entering` adds the bars' way in before it.
      const play = (entering) => {
        stop();
        if (away) {
          plane.dataset.phase = 'read';
          return;
        }
        plane.dataset.phase = entering ? 'enter' : 'read';
        const reading = (entering ? timing.enter : 0) + timing.hold;
        timers.push(
          win.setTimeout(() => {
            if (!closed) plane.dataset.phase = 'leave';
          }, reading),
          win.setTimeout(finish, reading + timing.leave),
        );
      };
      current = {
        close: finish,
        away() {
          away = true;
          play(false);
        },
        back() {
          if (!away) return;
          away = false;
          play(false);
        },
      };
      // A tap lands on the slate and goes no further.
      for (const type of ['click', 'pointerdown', 'pointerup'])
        plane.addEventListener(type, (e) => e.stopPropagation(), listen);
      // The interface puts the slate over everything it draws and takes every key meanwhile.
      screen.curtain(plane);
      root.classList.add('be-covered');
      play(true);
      return true;
    } catch {
      finish();
      return false;
    } // A slate that cannot be drawn never strands a real fight behind it.
  }
  return {
    show,
    close,
    /** A pad's A button. The intro takes it and does nothing with it: it leaves by itself. */
    confirm: () => !!current,
    get active() {
      return !!current;
    },
  };
}
