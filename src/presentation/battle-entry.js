import './battle-entry.css';
import { battleSlate, entryGate, entryTiming } from './battle-slate.js';

// A HUD-only wipe on the already-created, saved battle. No scene/camera reference, second
// renderer, animation-frame loop, game callback, save marker or input that resolves a turn.
//
// The intro is a required beat (docs/REQUIRED-BEATS.md): the bars come in, the name is held
// for its reading time, the bars leave. It always moves, on every device and whatever a
// system or an old save asks for, and it leaves by itself. It has no control at all: no
// button, key, pad, pointer or preference ends it sooner, holds it or brings it back. Only a
// hidden page makes it wait, because nobody can read it then; it gets its whole reading time
// when the page returns.
export function createBattleEntry(root) {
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
    const plane = doc.createElement('dialog');
    if (!plane.showModal) return false;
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
      root.inert = false;
      if (plane.open) plane.close();
      plane.remove();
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
      plane.setAttribute('aria-modal', 'true');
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
      // Escape on a native dialog would close it. The intro is not something to cancel.
      plane.addEventListener('cancel', (e) => e.preventDefault(), listen);
      // A browser may still close a dialog itself (a second Back on some phones). That is not
      // the end of the intro: put it back. If it cannot be put back, never strand the fight.
      plane.addEventListener(
        'close',
        () => {
          if (closed) return;
          try {
            plane.showModal();
          } catch {
            finish();
          }
        },
        listen,
      );
      win.addEventListener(
        'keydown',
        (e) => {
          if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
          // Every key is taken, so that none reaches the game beneath, and none does anything.
          e.stopImmediatePropagation();
          e.preventDefault();
        },
        { ...listen, capture: true },
      );
      root.parentElement.append(plane);
      root.classList.add('be-covered');
      root.inert = true;
      play(true);
      plane.showModal();
      return true;
    } catch {
      finish();
      return false;
    } // Unsupported UI cannot strand a real fight behind a modal.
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
