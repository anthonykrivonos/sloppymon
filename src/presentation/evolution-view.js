import './evolution.css';
import { evolutionQueue } from './event-edition.js';
import { preparePlates } from './evolution-plates.js';
import { continueReady, offerContinue } from './required-beat.js';
import { pokedexHeight } from '../scale.js';
import { recordFor } from '../ui/register.js';
import { speciesName, term } from '../locales/names/index.js';
import { copy } from '../locales/battle/index.js';

const CHANGE_AT = 1100,
  SETTLED_AT = 2400;
/** Milliseconds from the old form to the start of the change, and to the settled new form. */
export const evolutionTiming = () => ({ change: CHANGE_AT, settled: SETTLED_AT });
const number = (name) =>
  copy('evolutionView.dexNumber', { number: String(recordFor(name).id).padStart(3, '0') });
const size = (name) => copy('evolutionView.metres', { metres: pokedexHeight(name).toFixed(1) });

// Every reported evolution is a required beat (docs/REQUIRED-BEATS.md): the old form, the
// change, the new form. It always moves: there is no still telling, whatever a system or
// an old save asks for. The one control is Continue; it answers when the new form has
// settled and not before, for each evolution in turn. No key, pad, control or preference
// ends a scene early or passes over one that has not been shown.
export function createEvolutionView(root) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    queue = evolutionQueue(),
    prepared = new WeakMap();
  let active = null,
    waiting = null; // a scene that came due while the page was hidden
  const reset = () => {
    queue.clear();
    waiting = null;
    active?.finish();
  };
  const away = () => active?.away(),
    back = () => {
      if (active) return active.back();
      if (!waiting || doc.hidden) return;
      const args = waiting;
      waiting = null;
      show(...args);
    };
  doc.addEventListener('visibilitychange', () => (doc.hidden ? away() : back()));
  win.addEventListener('pagehide', away);
  win.addEventListener('pageshow', back);

  function show(bout, low) {
    if (active || root.inert) return;
    // Nobody can watch a hidden page. Keep the scene for the moment the player is back.
    if (doc.hidden) {
      waiting = [bout, low];
      return;
    }
    // Every evolution that was recorded is shown: no setting leaves one out.
    const changes = queue.take(bout);
    if (!changes.length) return;
    const modal = doc.createElement('dialog');
    if (!modal.showModal) return; // original report remains usable, including on an old WebView
    const focus = doc.activeElement,
      abort = new AbortController(),
      options = { signal: abort.signal };
    let timers = [],
      i = 0,
      settled = false,
      finished = false,
      hidden = false,
      take = 0; // which playing of the current evolution a late image decode belongs to
    const cancelTimers = () => {
      timers.forEach((t) => win.clearTimeout(t));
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
    try {
      modal.className = 'ev-film';
      modal.setAttribute('aria-labelledby', 'ev-kind');
      modal.innerHTML = `<article><header><b id="ev-kind">${term('pokedex').toUpperCase()} <i>/</i> ${copy('evolutionView.evolution')}</b><small>${copy('evolutionView.edition')}</small></header>
        <div class="ev-plate" aria-hidden="true"><span class="ev-mark"></span><div class="ev-photos"></div><div class="ev-dust"></div><span class="ev-index"></span><span class="ev-rule" hidden></span></div>
        <footer><div class="ev-meta"></div><p class="ev-name" aria-live="polite" aria-atomic="true"></p><p class="ev-note"></p>
        <div class="ev-actions"><button type="button" class="ev-next" aria-disabled="true"></button></div></footer></article>`;
      const q = (s) => modal.querySelector(s),
        next = q('.ev-next');
      root.parentElement.append(modal);
      root.inert = true;
      root.classList.add('ev-presenting');
      modal.showModal();
      const step = async () => {
        cancelTimers();
        settled = false;
        const current = ++take,
          change = changes[i],
          { from, to, level, slot } = change,
          photos = q('.ev-photos'),
          dust = q('.ev-dust');
        modal.dataset.phase = 'before';
        q('.ev-meta').textContent = copy('evolutionView.partySlot', {
          slot: String(slot + 1).padStart(2, '0'),
          level,
        });
        q('.ev-index').textContent = copy('evolutionView.fieldRecord', {
          index: String(i + 1).padStart(2, '0'),
          total: String(changes.length).padStart(2, '0'),
        });
        q('.ev-name').textContent = speciesName(from);
        q('.ev-note').textContent = copy('evolutionView.measure', {
          number: number(from),
          size: size(from),
        });
        // The control names what comes next, and waits until this evolution has been shown.
        next.textContent =
          i + 1 < changes.length
            ? copy('evolutionView.nextEvolution')
            : copy('evolutionView.returnToReport');
        offerContinue(next, false);
        photos.replaceChildren();
        dust.replaceChildren();
        // Failure to make a portrait is not a failed evolution. Show the true receipt instead.
        const plates = await prepared.get(change);
        if (finished || take !== current || hidden) return; // reset, replayed or hidden meanwhile
        const timing = evolutionTiming();
        // Detail only: a low device sends fewer flecks across. `art` says whether the two
        // photographs could be made; without them the same timing shows the written receipt.
        modal.dataset.detail = low ? 'low' : 'full';
        modal.dataset.art = plates ? 'plates' : 'text';
        const bar = q('.ev-rule');
        bar.hidden = !plates;
        if (plates) {
          photos.append(...plates.images);
          bar.style.width = plates.rule.width + '%';
          bar.textContent = plates.rule.label;
        } else {
          const word = doc.createElement('strong');
          word.textContent = `${speciesName(from)} → ${speciesName(to)}`;
          photos.append(word);
        }
        const reveal = () => {
          if (finished) return;
          cancelTimers();
          dust.replaceChildren();
          settled = true;
          modal.dataset.phase = 'after';
          q('.ev-name').textContent = speciesName(to);
          q('.ev-note').textContent = copy('evolutionView.measureAfter', {
            from: speciesName(from),
            to: speciesName(to),
            size: size(to),
          });
          offerContinue(next, true);
        };
        timers.push(
          win.setTimeout(() => {
            if (finished) return;
            modal.dataset.phase = 'change';
            if (!plates) return; // nothing to dissolve between: the receipt holds its place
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
          }, timing.change),
          win.setTimeout(reveal, timing.settled),
        );
      };
      const play = () => {
        try {
          step().catch(finish);
        } catch {
          finish();
        }
      };
      const advance = () => {
        if (finished || !settled || !continueReady(next)) return;
        if (++i >= changes.length) return finish();
        play();
      };
      active = {
        finish,
        confirm: advance,
        // A scene the page hid part-way is played again from its old form on return.
        away() {
          hidden = true;
          if (!settled) cancelTimers();
        },
        back() {
          if (!hidden) return;
          hidden = false;
          if (!settled) play();
        },
        get state() {
          return settled ? 'finished' : 'pending';
        },
        get index() {
          return i;
        },
      };
      next.addEventListener('click', advance, options);
      // Escape on a native dialog would close it. An evolution is not something to cancel.
      modal.addEventListener('cancel', (e) => e.preventDefault(), options);
      // A browser may still close a dialog itself (a second Back on some phones): put the
      // scene back. If it cannot be put back, return to the report rather than strand it.
      modal.addEventListener(
        'close',
        () => {
          if (finished) return;
          try {
            modal.showModal();
            next.focus({ preventScroll: true });
          } catch {
            finish();
          }
        },
        options,
      );
      win.addEventListener(
        'keydown',
        (e) => {
          if (e.ctrlKey || e.altKey || e.metaKey) return;
          e.stopImmediatePropagation();
          e.preventDefault();
          if (e.code === 'Tab') {
            next.focus({ preventScroll: true });
            return;
          }
          if (e.repeat) return;
          if (['Enter', 'Space', 'KeyZ', 'KeyE'].includes(e.code)) advance();
          // Escape, Backspace and X are taken and do nothing here.
        },
        { ...options, capture: true },
      );
      play();
      next.focus({ preventScroll: true });
    } catch {
      finish();
    } // Optional presentation must never mask the already-installed report.
  }
  return {
    get active() {
      return !!active;
    },
    /** 'pending' while an evolution is being shown, 'finished' when Continue will answer. */
    get state() {
      return active?.state ?? null;
    },
    /** A pad's A button. True when the scene took it, whether or not it had anything to do. */
    confirm() {
      if (!active) return false;
      active.confirm();
      return true;
    },
    reset,
    show,
    record(bout, result) {
      if (!result?.evolutions?.length) return;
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
