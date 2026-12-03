import {
  ball,
  btn,
  menuRow,
  clamp,
  num,
  esc,
  speciesName,
  partnerArt,
  typeBadge,
  icon,
  meter,
  updateMeter,
  statusTag,
  expStrip,
  words,
  printer,
} from './handheld.js';
import { displayName, itemName, moveName, term } from '../locales/names/index.js';
import { copy } from '../locales/ui/index.js';
import { copy as battleCopy } from '../locales/battle/index.js';
import { forcedMove, isLocked, usableSlots } from '../core/battle.js';
const summary = (m) =>
  `<strong>${esc(speciesName(m))}</strong><small>${copy('fight.targetStats', { level: num(m.level), hp: num(m.hp), max: num(m.maxHp) })}</small>`;
// Read when a battle window is made, so the commands follow the catalogs as they are then.
const battleCommands = () => [
  ['fight', copy('fight.commandFight'), 'electric'],
  ['bbag', copy('fight.commandBag'), 'bag'],
  ['switch', term('monCaps'), 'ball'],
  ['run', copy('fight.commandRun'), 'run'],
];
const balls = (b) =>
  Array.from({ length: 6 }, (_, i) =>
    ball(i >= b.total ? 'empty' : i < num(b.defeated) ? 'spent' : ''),
  ).join('');
export function fightView(root, dispatch, cursor, info) {
  const doc = root.ownerDocument,
    win = doc.defaultView,
    commands = battleCommands();
  root.innerHTML = `<section class="pk-plate foe" data-tip="plate:foe" aria-label="${copy('fight.opponentLabel')}"></section><section class="pk-plate ally" data-tip="plate:ally" aria-label="${esc(copy('fight.allyLabel'))}"></section><div class="fu-command-box"><div class="pk-box pk-btext"><div class="pk-bcaption"></div><p class="pk-bline" aria-hidden="true"><span class="pk-btold"></span><span class="pk-btail"></span></p><span class="pk-sr pk-bannounce" aria-live="polite"></span></div><section class="pk-box pk-choices" aria-label="${copy('fight.choicesLabel')}"></section></div>`;
  const el = (s) => root.querySelector(s),
    foe = el('.foe'),
    ally = el('.ally'),
    choices = el('.pk-choices'),
    caption = el('.pk-bcaption'),
    told = el('.pk-bline .pk-btold'),
    tail = el('.pk-bline .pk-btail'),
    out = printer(win, tail),
    ann = el('.pk-bannounce'),
    frame = el('.fu-command-box');
  // The move / bag list can grow on a phone. Keep the ally plate above the actual
  // command window, even if the turn text wraps or a larger type size is used.
  if (win.ResizeObserver) {
    new win.ResizeObserver(([entry]) => {
      const h = entry.borderBoxSize?.[0]?.blockSize || frame.offsetHeight;
      if (h > 0) root.style.setProperty('--command-px', Math.ceil(h) + 'px');
    }).observe(frame);
  }
  let stage = null,
    mode = 'command',
    busy = false,
    line = '',
    last = '',
    active = false,
    temporary = 0;
  function plates(b, party) {
    const h = party[b.active || 0],
      e = b.enemy;
    if (!h || !e) return;
    function plate(node, m, isFoe, role, other) {
      const identity = speciesName(m) + '|' + (isFoe ? b.trainer || 'wild' : b.active);
      if (node.dataset.creature !== identity) {
        node.dataset.creature = identity;
        node.innerHTML = `<div class="pk-plate-lid"><i></i><small class="pk-plate-role"></small><span class="pk-partyballs"></span></div><div class="pk-plate-name"><strong></strong><div class="pk-status-slot"></div><span class="pk-level"></span></div>${meter(m, true)}${!isFoe ? '<div class="pk-plate-exp"></div>' : ''}`;
      }
      node.querySelector('.pk-plate-role').textContent = role;
      node.querySelector('.pk-plate-name strong').textContent = speciesName(m);
      node.querySelector('.pk-level').textContent = copy('fight.level', { level: m.level });
      const st = node.querySelector('.pk-status-slot');
      if (st.dataset.s !== (m.status || '') + '|' + (m.hp === 0)) {
        st.dataset.s = (m.status || '') + '|' + (m.hp === 0);
        st.innerHTML = statusTag(m);
      }
      const ba = node.querySelector('.pk-partyballs');
      if (ba.dataset.mark !== other) {
        ba.dataset.mark = other;
        ba.innerHTML = other;
      }
      updateMeter(node, m);
      if (!isFoe) {
        const xp = node.querySelector('.pk-plate-exp'),
          key = m.xp + '/' + m.xpNext;
        if (xp.dataset.key !== key) {
          xp.dataset.key = key;
          xp.innerHTML = expStrip(m);
        }
      }
    }
    plate(foe, e, true, b.trainer ? displayName(String(b.trainer)) : copy('fight.roleWild'), b.trainer ? balls(b) : '');
    plate(ally, h, false, copy('fight.roleYours'), '');
  }
  // A line that goes on from the one on screen (a move's result after its "used") is typed on
  // from where that one ends: what was told stays, and only the new words are typed.
  function say(s) {
    const next = words(s),
      goesOn = line && next !== line && next.startsWith(line) && told.textContent + tail.textContent !== '';
    told.textContent = goesOn ? line : '';
    line = next;
    out.set(goesOn ? next.slice(told.textContent.length) : next, info().textSpeed);
    ann.textContent = line;
  }
  function guide() {
    const m = stage?.party?.[stage.battle.active || 0];
    if (!m) return;
    caption.textContent =
      mode === 'moves'
        ? copy('fight.captionFight')
        : mode === 'bag'
          ? copy('fight.captionBag')
          : mode === 'potion'
            ? itemName('potions').toUpperCase()
            : mode === 'switch'
              ? term('monCaps')
              : copy('fight.captionBattle');
    // Gathering a move, locked into one or recharging: the original shows no menu at all.
    // Here FIGHT is the one command left, and it goes on with the move.
    const vol = stage.battle.playerVol,
      going = forcedMove(vol);
    if (mode === 'command' && isLocked(vol))
      say(
        going
          ? battleCopy('fightMenu.goesOn', { species: speciesName(m).toUpperCase(), move: moveName(going) })
          : battleCopy('fightMenu.mustRecharge', { species: speciesName(m).toUpperCase() }),
      );
    else if (mode === 'command') say(copy('fight.whatWill', { species: speciesName(m).toUpperCase() }));
    else if (mode === 'moves') say(copy('fight.whichMove'));
    else if (mode === 'bag') say(copy('fight.chooseItem'));
    else
      say(
        mode === 'potion' ? copy('fight.potionTarget') : copy('fight.sendOut'),
      );
  }
  function draw(force = false) {
    if (!active || !stage?.battle) return;
    const b = stage.battle,
      h = stage.party[b.active || 0],
      bag = stage.bag || {},
      party = stage.party || [];
    choices.hidden = busy;
    frame.classList.toggle('busy', busy);
    if (busy) {
      caption.textContent = copy('fight.captionBattle');
      if (doc.activeElement !== root) root.focus({ preventScroll: true });
      return;
    }
    let html = '';
    if (mode === 'command') {
      const locked = isLocked(b.playerVol);
      html = `<div class="pk-command-grid" data-cols="2">${commands.map(([op, n, ic], i) => menuRow(op, `<span>${icon(ic)}${n}</span>`, undefined, { cls: 'pk-command tone' + i, disabled: (op === 'run' && !!b.trainer) || (locked && op !== 'fight'), title: locked && op !== 'fight' ? battleCopy('fightMenu.lockedIn') : op === 'run' && b.trainer ? copy('fight.cannotRun') : n })).join('')}</div>`;
    } else if (mode === 'moves') {
      const moves = h.moves || [],
        // Nothing left to choose (no PP, or the one move with PP is disabled): Struggle.
        out = moves.length && !usableSlots(h, b.playerVol).length,
        disabled = b.playerVol?.disabled;
      const slots = Array.from({ length: 4 }, (_, i) => {
        const m = moves[i];
        if (i === 0 && out)
          return menuRow('move', esc(moveName('Struggle')), 0, { cls: 'pk-move', title: moveName('Struggle') });
        return m
          ? menuRow('move', esc(moveName(m.name)), i, { cls: 'pk-move', disabled: !m.pp || m.name === disabled })
          : `<span class="pk-unused" aria-hidden="true">—</span>`;
      });
      html = `<div class="pk-moves" data-cols="2">${slots.join('')}</div><div class="pk-move-foot"><span class="pk-move-help"></span>${btn('bback', copy('fight.back'))}</div>`;
    } else if (mode === 'bag')
      html = `<div class="pk-bagcommands">${menuRow('ball', `${esc(itemName('balls'))} <small>×${num(bag.balls)}</small>`, undefined, { disabled: !!b.trainer || !bag.balls, title: b.trainer ? copy('fight.trainerNoCatch') : copy('fight.throwBall') })}${menuRow('potion', `${esc(itemName('potions'))} <small>×${num(bag.potions)}</small>`, undefined, { disabled: !bag.potions || !party.some((m) => m.hp > 0 && m.hp < m.maxHp) })}${menuRow('bback', copy('fight.bagCancel'))}</div>`;
    else
      html = `<div class="pk-bpartners" data-cols="2">${party.map((m, i) => menuRow('btarget', `<span class="pk-small-art">${partnerArt(m)}</span><span>${summary(m)}</span>`, i, { disabled: !m.hp || (mode === 'switch' ? i === b.active : m.hp >= m.maxHp) })).join('')}${menuRow('bback', copy('fight.partnersCancel'))}</div>`;
    if (last !== html || force) {
      last = html;
      choices.innerHTML = html;
      cursor('battle-' + mode, choices);
      moveHelp();
    }
  }
  function moveHelp() {
    if (mode !== 'moves' || !stage) return;
    const el = choices.querySelector('.pk-move-help'),
      b =
        doc.activeElement?.closest?.('[data-fu=move]') ||
        choices.querySelector('[data-fu=move]:not(:disabled)'),
      moves = stage.party[stage.battle.active || 0].moves,
      m = moves[Number(b?.dataset.val) || 0];
    if (!el || !m) return;
    const vol = stage.battle.playerVol;
    el.innerHTML = !usableSlots({ moves }, vol).length
      ? copy('fight.noPp', { move: `<b>${esc(moveName('Struggle').toUpperCase())}</b>` })
      : m.name === vol?.disabled
        ? esc(battleCopy('fightMenu.disabled', { move: moveName(m.name) }))
        : `${typeBadge(m.type)} <b data-tip="kw:term.pp">${copy('fight.pp')}</b> ${num(m.pp)} / ${num(m.maxPp)}`;
  }
  function sub(next) {
    win.clearTimeout(temporary);
    mode = next;
    guide();
    draw(true);
  }
  function command(type, index) {
    if (busy) return;
    mode = 'command';
    dispatch('battle', index == null ? { type } : { type, index });
  }
  return {
    get active() {
      return active;
    },
    get busy() {
      return busy;
    },
    get mode() {
      return mode;
    },
    region: choices,
    focus: moveHelp,
    show(s, msg, opts = {}) {
      if (!s || !s.battle) {
        active = false;
        busy = false;
        mode = 'command';
        last = '';
        stage = null;
        told.textContent = '';
        line = '';
        out.clear();
        win.clearTimeout(temporary);
        root.hidden = true;
        delete foe.dataset.creature;
        delete ally.dataset.creature;
        return;
      }
      const was = active,
        isNew = !!(s.battle && (!was || (busy && !opts.busy))),
        wasBusy = busy;
      active = true;
      root.hidden = false;
      stage = s;
      busy = !!opts.busy;
      mode = 'command';
      win.clearTimeout(temporary);
      plates(s.battle, s.party);
      if (busy) {
        say(msg || '');
        draw();
        return;
      }
      guide();
      draw(!was || wasBusy || isNew);
      if (msg && was && !wasBusy && words(msg) !== line) {
        say(msg);
        temporary = win.setTimeout(
          () => {
            if (active && !busy && mode === 'command') guide();
          },
          Math.max(2100, Math.min(6500, words(msg).length * 36)),
        );
      }
    },
    sync(s) {
      if (!active || busy || !s?.battle) return;
      stage = s;
      plates(s.battle, s.party);
      draw();
    },
    beat(ev) {
      if (!active || !ev) return;
      busy = true;
      draw();
      if (ev.text) say(ev.text);
      if (ev.own) {
        updateMeter(ally, ev.own);
      }
      if (ev.foe) {
        updateMeter(foe, ev.foe);
      }
    },
    back() {
      if (busy) return;
      if (mode === 'command') return;
      sub(mode === 'potion' ? 'bag' : 'command');
    },
    click(op, val) {
      if (!active || busy) return false;
      // Locked in: FIGHT goes on with the move; there is nothing to choose.
      if (op === 'fight' && isLocked(stage?.battle?.playerVol)) command('move', 0);
      else if (op === 'fight') sub('moves');
      else if (op === 'bbag') sub('bag');
      else if (op === 'switch' || op === 'potion') sub(op);
      else if (op === 'bback') this.back();
      else if (op === 'move') command('move', Number(val));
      else if (op === 'ball' || op === 'run') command(op);
      else if (op === 'btarget') command(mode === 'switch' ? 'switch' : 'potion', Number(val));
      else return false;
      return true;
    },
  };
}
