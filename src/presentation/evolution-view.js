import './evolution.css';
import { enhancedEvents, evolutionQueue, stillEvents } from './event-edition.js';
import { preparePlates } from './evolution-plates.js';
import { pokedexHeight } from '../scale.js';
import { recordFor } from '../ui/register.js';

const CHANGE_AT = 1100,
  SETTLED_AT = 2400;
const number = (name) => 'No. ' + String(recordFor(name).id).padStart(3, '0');
const size = (name) => `${pokedexHeight(name).toFixed(1)} m`;

export function createEvolutionView(root) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    queue = evolutionQueue(),
    prepared = new WeakMap();
  let active = null;
  const reset = () => {
    queue.clear();
    active?.finish();
  };
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) reset();
  });
  win.addEventListener('pagehide', reset);

  function show(bout, reduced, low) {
    const changes = queue.take(bout);
    if (!changes.length || active || root.inert || doc.hidden || !enhancedEvents()) return;
    const modal = doc.createElement('dialog');
    if (!modal.showModal) return; // original report remains usable, including on an old WebView
    const focus = doc.activeElement,
      abort = new AbortController(),
      options = { signal: abort.signal };
    let timers = [],
      i = 0,
      settled = false,
      finished = false;
    const cancelTimers = () => {
      timers.forEach(clearTimeout);
      timers = [];
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      cancelTimers();
      abort.abort();
      active = null;
      root.inert = false;
      root.classList.remove('ev-presenting');
      if (modal.open) modal.close();
      modal.remove();
      if (focus?.isConnected) focus.focus({ preventScroll: true });
    };
    active = { finish };
    try {
      modal.className = 'ev-film';
      modal.setAttribute('aria-labelledby', 'ev-kind');
      modal.innerHTML = `<article><header><b id="ev-kind">POKÉDEX <i>/</i> EVOLUTION</b><small>Enhanced scene</small></header>
        <div class="ev-plate" aria-hidden="true"><span class="ev-mark"></span><div class="ev-photos"></div><div class="ev-dust"></div><span class="ev-index"></span><span class="ev-rule" hidden></span></div>
        <footer><div class="ev-meta"></div><p class="ev-name" aria-live="polite" aria-atomic="true"></p><p class="ev-note"></p>
        <div class="ev-actions"><button type="button" class="ev-next" autofocus>Skip scene</button><button type="button" class="ev-end" hidden>Skip remaining</button></div></footer></article>`;
      const q = (s) => modal.querySelector(s),
        next = q('.ev-next'),
        end = q('.ev-end');
      root.parentElement.append(modal);
      root.inert = true;
      root.classList.add('ev-presenting');
      modal.showModal();
      const step = async () => {
        cancelTimers();
        settled = false;
        const current = i,
          change = changes[i],
          { from, to, level, slot } = change,
          calm = stillEvents(reduced),
          photos = q('.ev-photos'),
          dust = q('.ev-dust');
        modal.dataset.motion = calm ? 'still' : low ? 'low' : 'full';
        modal.dataset.phase = 'before';
        q('.ev-meta').textContent = `PARTY ${String(slot + 1).padStart(2, '0')}   /   LV. ${level}`;
        q('.ev-index').textContent =
          `FIELD RECORD   ${String(i + 1).padStart(2, '0')} / ${String(changes.length).padStart(2, '0')}`;
        q('.ev-name').textContent = from;
        q('.ev-note').textContent = `${number(from)}   ·   Pokédex measure ${size(from)}`;
        next.textContent = changes.length > 1 ? 'Skip scenes' : 'Skip scene';
        end.hidden = true;
        photos.replaceChildren();
        dust.replaceChildren();
        // Failure to make a portrait is not a failed evolution. Show the true receipt instead.
        const plates = await prepared.get(change);
        if (finished || i !== current) return; // skipped/reset while images were decoding
        const bar = q('.ev-rule');
        bar.hidden = !plates;
        if (plates) {
          photos.append(...plates.images);
          bar.style.width = plates.rule.width + '%';
          bar.textContent = plates.rule.label;
        } else {
          const word = doc.createElement('strong');
          word.textContent = `${from} → ${to}`;
          photos.append(word);
        }
        const reveal = () => {
          if (finished) return;
          cancelTimers();
          dust.replaceChildren();
          settled = true;
          modal.dataset.phase = 'after';
          q('.ev-name').textContent = to;
          q('.ev-note').textContent = `${from} → ${to}   ·   Pokédex measure ${size(to)}`;
          next.textContent = i + 1 < changes.length ? 'Next evolution' : 'Return to report';
          end.hidden = i + 1 >= changes.length;
        };
        if (calm || !plates) {
          modal.dataset.motion = 'still';
          reveal();
          return;
        }
        timers.push(
          win.setTimeout(() => {
            if (finished) return;
            modal.dataset.phase = 'change';
            // A single release from the *old body's projected centre* to the new outline.
            const [a, b] = plates.centers,
              n = low ? 3 : 7;
            for (let j = 0; j < n; j++) {
              const fleck = doc.createElement('i'),
                az = j * 2.39996 + 0.7;
              for (const [v, k] of Object.entries({
                x: a[0],
                y: a[1],
                u: b[0] + 0.17 * Math.cos(az),
                v: b[1] + 0.14 * Math.sin(az),
              }))
                fleck.style.setProperty('--' + v, (100 * k).toFixed(2) + '%');
              fleck.style.setProperty('--delay', (j % 3) * 45 + 'ms');
              dust.append(fleck);
            }
          }, CHANGE_AT),
          win.setTimeout(reveal, SETTLED_AT),
        );
      };
      const advance = () => {
        if (!settled || ++i >= changes.length) return finish();
        try {
          step().catch(finish);
        } catch {
          finish();
        }
      };
      next.addEventListener('click', advance, options);
      end.addEventListener('click', finish, options);
      modal.addEventListener(
        'cancel',
        (e) => {
          e.preventDefault();
          finish();
        },
        options,
      );
      modal.addEventListener('close', finish, options);
      const media = win.matchMedia('(prefers-reduced-motion: reduce)');
      media.addEventListener(
        'change',
        (e) => {
          if (e.matches) finish();
        },
        options,
      );
      win.addEventListener(
        'keydown',
        (e) => {
          if (e.ctrlKey || e.altKey || e.metaKey) return;
          e.stopImmediatePropagation();
          if (e.code === 'Tab') {
            e.preventDefault();
            (end.hidden || doc.activeElement === end ? next : end).focus();
            return;
          }
          e.preventDefault();
          if (e.repeat) return;
          if (['Escape', 'Backspace', 'KeyX'].includes(e.code)) finish();
          else if (['Enter', 'Space', 'KeyZ', 'KeyE'].includes(e.code))
            (doc.activeElement === end ? end : next).click();
        },
        { ...options, capture: true },
      );
      step().catch(finish);
      next.focus({ preventScroll: true });
    } catch {
      finish();
    } // Optional presentation must never mask the already-installed report.
  }
  return {
    get active() { return !!active; },
    reset,
    show,
    record(bout, result) {
      if (doc.hidden || !enhancedEvents() || !result?.evolutions?.length) return;
      queue.record(bout, result);
      for (const change of result.evolutions)
        if (!prepared.has(change))
          prepared.set(
            change,
            preparePlates(doc, change.from, change.to).catch(() => null),
          );
    },
  };
}
