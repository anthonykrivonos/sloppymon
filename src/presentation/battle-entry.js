import './battle-entry.css';
import { battleSlate, entryGate, entryTiming } from './battle-slate.js';
import { enhancedEvents, stillEvents } from './event-edition.js';

// A HUD-only wipe on the already-created, saved battle. No scene/camera reference, second
// renderer, animation-frame loop, game callback, save marker or input that resolves a turn.
export function createBattleEntry(root) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    first = entryGate();
  let current = null;
  const close = () => current?.close();
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) close();
  });
  win.addEventListener('pagehide', close);
  function show(bout, { fresh, location, reduced, low }) {
    if (!first(bout, fresh) || !enhancedEvents() || doc.hidden || root.inert || current)
      return false;
    const slate = battleSlate(bout, location);
    if (!slate) return false;
    const plane = doc.createElement('dialog');
    if (!plane.showModal) return false;
    const previous = doc.activeElement,
      abort = new AbortController(),
      listen = { signal: abort.signal },
      timing = entryTiming(slate.kind, low),
      os = win.matchMedia('(prefers-reduced-motion: reduce)');
    let timers = [],
      closed = false,
      held = stillEvents(reduced);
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
    current = { close: finish };
    try {
      plane.className = 'be-plane';
      plane.dataset.kind = slate.kind;
      plane.dataset.motion = held ? 'still' : low ? 'low' : 'full';
      plane.setAttribute('aria-modal', 'true');
      plane.setAttribute('aria-labelledby', 'be-kind be-name');
      plane.setAttribute('aria-describedby', 'be-place be-partner be-edition');
      plane.innerHTML = `<header class="be-band be-north"><div class="be-copy"><div class="be-category" id="be-kind"></div><h2 id="be-name"></h2></div><i class="be-rails" aria-hidden="true"></i></header><footer class="be-band be-south"><div class="be-bill"><small id="be-edition">SloppyMon · Enhanced intro</small><strong id="be-place"></strong><span id="be-partner"></span></div></footer><div class="be-controls"><button type="button" class="be-go" autofocus></button><button class="be-hold" type="button" aria-pressed="false">Hold text</button></div>`;
      const q = (s) => plane.querySelector(s),
        go = q('.be-go'),
        hold = q('.be-hold');
      q('#be-kind').textContent = slate.category;
      q('#be-name').textContent = slate.name;
      q('#be-place').textContent = slate.location;
      q('#be-partner').textContent = slate.detail;
      plane.style.setProperty('--be-in', timing.enter + 'ms');
      plane.style.setProperty('--be-out', timing.leave + 'ms');
      const setButtons = () => {
        const still = plane.dataset.motion === 'still';
        hold.hidden = still;
        hold.setAttribute('aria-pressed', String(held));
        hold.textContent = held ? 'Resume intro' : 'Hold text';
        go.textContent = held ? 'Enter battle' : 'Skip intro';
      };
      const schedule = (entering) => {
        stop();
        held = false;
        plane.dataset.phase = entering ? 'enter' : 'read';
        setButtons();
        timers.push(
          win.setTimeout(
            () => {
              if (!closed) plane.dataset.phase = 'leave';
            },
            (entering ? timing.enter : 0) + timing.hold,
          ),
        );
        timers.push(
          win.setTimeout(finish, (entering ? timing.enter : 0) + timing.hold + timing.leave),
        );
      };
      const holdStill = () => {
        stop();
        held = true;
        plane.dataset.phase = 'read';
        setButtons();
      };
      go.addEventListener('click', finish, listen);
      hold.addEventListener('click', () => (held ? schedule(false) : holdStill()), listen);
      plane.addEventListener(
        'cancel',
        (e) => {
          e.preventDefault();
          finish();
        },
        listen,
      );
      plane.addEventListener('close', finish, listen);
      os.addEventListener(
        'change',
        (e) => {
          if (e.matches) {
            plane.dataset.motion = 'still';
            holdStill();
            go.focus({ preventScroll: true });
          }
        },
        listen,
      );
      win.addEventListener(
        'keydown',
        (e) => {
          if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
          e.stopImmediatePropagation();
          e.preventDefault();
          if (e.repeat) return;
          if (e.code === 'Tab') {
            // Once the player navigates the slate, the text will not vanish while being read.
            holdStill();
            (hold.hidden || doc.activeElement === hold ? go : hold).focus({ preventScroll: true });
          } else if (['Escape', 'Backspace', 'KeyX'].includes(e.code)) finish();
          else if (['Enter', 'Space', 'KeyZ', 'KeyE'].includes(e.code))
            (doc.activeElement === hold ? hold : go).click();
        },
        { ...listen, capture: true },
      );
      root.parentElement.append(plane);
      root.classList.add('be-covered');
      root.inert = true;
      if (held) holdStill();
      else schedule(true);
      plane.showModal();
      go.focus({ preventScroll: true });
      return true;
    } catch {
      finish();
      return false;
    } // Unsupported UI cannot strand a real fight behind a modal.
  }
  return {
    show,
    close,
    get active() {
      return !!current;
    },
  };
}
