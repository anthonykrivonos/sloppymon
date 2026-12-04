import './evolution.css';
import { evolutionQueue } from './event-edition.js';
import { preparePlates } from './evolution-plates.js';
import { dexHeight } from '../scale.js';
import { recordFor } from '../ui/register.js';
import { speciesName, term } from '../locales/names/index.js';
import { copy } from '../locales/battle/index.js';

const CHANGE_AT = 1100,
  SETTLED_AT = 2400;
/** Milliseconds from the old form to the start of the change, and to the settled new form. */
export const evolutionTiming = () => ({ change: CHANGE_AT, settled: SETTLED_AT });
const number = (name) =>
  copy('evolutionView.dexNumber', { number: String(recordFor(name).id).padStart(3, '0') });
const size = (name) => copy('evolutionView.metres', { metres: dexHeight(name).toFixed(1) });

// Every reported evolution is a required beat (docs/REQUIRED-BEATS.md): the old form, the
// change, the new form. It always moves: there is no still telling, whatever a system or
// an old save asks for.
//
// The scene is drawn by the game's own interface (docs/MENU-SYSTEM-AUDIT.md). Its words are in
// the shared text window: the name on the speaker tab, the measure printed letter by letter,
// the party slot on the note line. Its picture is a framed plate above that window, in colour:
// a window onto the 3D world, like the fight behind the battle menu. The one control is the
// text window's own ▼, and the interface offers it only when the new form has settled and its
// line is printed, for each evolution in turn. Until then there is nothing to press: no key,
// pad, tap or preference ends a scene early or passes over one that has not been shown.
//
// `ui` returns the interface (src/interface.js): scene(view | null) and confirm().
// `cue(phase, change)` is told of each part as it begins ('before', 'change', 'after') and
// when the scene is over ('end'): the sounds of the scene are the caller's.
export function createEvolutionView(root, ui = () => null, cue = () => {}) {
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
    const screen = ui();
    if (active || root.inert || !screen) return;
    // Nobody can watch a hidden page. Keep the scene for the moment the player is back.
    if (doc.hidden) {
      waiting = [bout, low];
      return;
    }
    // Every evolution that was recorded is shown: no setting leaves one out.
    const changes = queue.take(bout);
    if (!changes.length) return;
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
    // The picture: a box of the menu system with the scene's heading, and the plate in it.
    const stage = doc.createElement('div');
    stage.className = 'ev-stage';
    stage.innerHTML = `<section class="ev-film pk-box"><header class="ev-head"><b class="ev-kind"><span class="ev-book">${term('dex').toUpperCase()} <i>/</i> </span>${copy('evolutionView.evolution')}</b><span class="ev-index"></span></header><div class="ev-plate" aria-hidden="true"><div class="ev-photos"></div><div class="ev-dust"></div><span class="ev-rule" hidden></span></div></section>`;
    const film = stage.firstElementChild,
      q = (s) => stage.querySelector(s);
    // `lost`: the interface took the text window away itself (a new journey, a fight). The
    // evolution has long been saved; the scene ends rather than strand the game behind it.
    const finish = (lost = false) => {
      if (finished) return;
      finished = true;
      cancelTimers();
      active = null;
      cue('end');
      if (lost !== true) screen.scene(null); // hands the text window back to the report
      stage.remove();
    };
    // What the text window says. The old form and the change share one line; the new form has
    // its own, and only that one carries the control.
    const view = (after) => {
      const { from, to, level, slot } = changes[i];
      return {
        key: `evolution:${i}:${after ? 'after' : 'before'}`,
        name: speciesName(after ? to : from),
        text: after
          ? copy('evolutionView.measureAfter', {
              from: speciesName(from),
              to: speciesName(to),
              size: size(to),
            })
          : copy('evolutionView.measure', { number: number(from), size: size(from) }),
        note: copy('evolutionView.partySlot', {
          slot: String(slot + 1).padStart(2, '0'),
          level,
        }),
        typed: true,
        figure: stage,
        // The control names what comes next, and exists only once this evolution has been shown.
        more: after
          ? {
              id: 'next',
              label:
                i + 1 < changes.length
                  ? copy('evolutionView.nextEvolution')
                  : copy('evolutionView.returnToReport'),
            }
          : null,
        act: advance,
        lost: () => finish(true),
      };
    };
    const step = async () => {
      cancelTimers();
      settled = false;
      const current = ++take,
        change = changes[i],
        { from, to } = change,
        photos = q('.ev-photos'),
        dust = q('.ev-dust');
      film.dataset.phase = 'before';
      q('.ev-index').textContent = copy('evolutionView.fieldRecord', {
        index: String(i + 1).padStart(2, '0'),
        total: String(changes.length).padStart(2, '0'),
      });
      photos.replaceChildren();
      dust.replaceChildren();
      screen.scene(view(false));
      // Failure to make a portrait is not a failed evolution. Show the true receipt instead.
      const plates = await prepared.get(change);
      if (finished || take !== current || hidden) return; // reset, replayed or hidden meanwhile
      const timing = evolutionTiming();
      cue('before', change);
      // Detail only: a low device sends fewer flecks across. `art` says whether the two
      // photographs could be made; without them the same timing shows the written receipt.
      film.dataset.detail = low ? 'low' : 'full';
      film.dataset.art = plates ? 'plates' : 'text';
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
        film.dataset.phase = 'after';
        cue('after', change);
        screen.scene(view(true));
      };
      timers.push(
        win.setTimeout(() => {
          if (finished) return;
          film.dataset.phase = 'change';
          cue('change', change);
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
        step().catch(() => finish());
      } catch {
        finish();
      }
    };
    // Reached only through the text window's ▼, which the interface offers when the new form
    // has settled and its line has been printed.
    function advance() {
      if (finished || !settled) return;
      if (++i >= changes.length) return finish();
      play();
    }
    active = {
      finish,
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
    play(); // Optional presentation must never mask the already-installed report.
  }
  return {
    get active() {
      return !!active;
    },
    /** 'pending' while an evolution is being shown, 'finished' when Continue will answer. */
    get state() {
      return active?.state ?? null;
    },
    /**
     * A pad's A button: Confirm on the text window, like every other line. True when the scene
     * took it, whether or not it had anything to do.
     */
    confirm() {
      if (!active) return false;
      ui()?.confirm();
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
