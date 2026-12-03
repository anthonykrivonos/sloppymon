// "Forget which move?" (docs/MOVES.md, Four moves). A party member that knows four moves and
// meets a fifth waits for its trainer's answer (the rules: `pendingMove`, `settleMove` in
// src/core/state.js). This file asks, as the original does:
//
//   1. "X wants to learn M. But X already knows four moves. Forget one to make room for M?"
//      Yes / No
//   2. Yes:  "Which move should X forget?"  the four moves, Cancel
//      one of them:  "1, 2 and... Poof! X forgot O. And... X learned M!"
//   3. No, or Cancel at the list:  "Stop learning M?"  Yes / No
//      Yes:  "X did not learn M."      No: back to 1.
//
// One move at a time, in the order they were met. It has no window of its own: the question,
// the rows and the Continue are the shared text window and the shared choice window of the
// interface (src/interface.js `service`), so it works with keys, a pad and a finger like every
// other menu. This file decides what they say, never how they look. The choice that is
// waiting is in the save (`learning` on the party member), so closing the game in the middle
// loses nothing: the question is asked again when the journey is continued.
import { MOVES } from '../core/moves.js';
import { pendingMove, settleMove } from '../core/state.js';
import { copy } from '../locales/battle/index.js';
import { moveName, speciesName, typeName } from '../locales/names/index.js';

const title = () => copy('learnPrompt.title');
/** The line under the question: what the new move is, in the figures of the move table. */
export function moveFacts(id) {
  const move = MOVES[id];
  return copy('learnPrompt.newMove', {
    move: moveName(id),
    type: typeName(move.type),
    detail:
      move.damaging && move.power > 1
        ? copy('learnPrompt.power', { power: move.power, accuracy: move.accuracy })
        : copy('learnPrompt.noPower'),
    pp: move.maxPp,
  });
}
/**
 * `ui()` is the interface, `game()` the rules' state. `saved()` is called after every answer
 * (the journey is written), `sound(kind)` when a move is learned or given up.
 */
export function learnPrompt({ ui, game, saved = () => {}, sound = () => {} }) {
  let step = null, // 'ask' | 'which' | 'abandon' | 'told'
    asked = null, // { index, species, move }
    told = '';
  const names = () => ({ species: speciesName(asked.species), move: moveName(asked.move) });
  const yesNo = () => [
    { id: 'yes', label: copy('learnPrompt.yes') },
    { id: 'no', label: copy('learnPrompt.no') },
  ];
  function show() {
    const key = `learn:${asked.index}:${asked.move}:${step}`,
      note = step === 'told' ? '' : moveFacts(asked.move),
      mon = game().party[asked.index];
    if (step === 'ask')
      return ui().service({ key, name: title(), text: copy('learnPrompt.ask', names()), note, choices: yesNo(), cancel: 'no', act });
    if (step === 'which')
      return ui().service({
        key,
        name: title(),
        text: copy('learnPrompt.which', names()),
        note,
        choices: [
          ...mon.moves.map((slot, i) => ({
            id: 'forget:' + i,
            label: copy('learnPrompt.row', { move: moveName(slot.name), pp: slot.pp, maxPp: slot.maxPp }),
            tip: 'move:' + slot.name,
          })),
          { id: 'back', label: copy('learnPrompt.cancel') },
        ],
        cancel: 'back',
        act,
      });
    if (step === 'abandon')
      return ui().service({ key, name: title(), text: copy('learnPrompt.abandon', names()), note, choices: yesNo(), cancel: 'no', act });
    // What happened, read like speech; Continue goes on to the next move or back to the game.
    return ui().service({ key, name: title(), text: told, typed: true, hurry: true, more: { id: 'next', label: copy('learnPrompt.next') }, cancel: 'next', act });
  }
  function begin() {
    const next = pendingMove(game());
    if (!next) return false;
    asked = { index: next.index, species: next.mon.species, move: next.move };
    step = 'ask';
    show();
    return true;
  }
  function end() {
    step = asked = null;
    ui().service(null);
  }
  /** An answer from the shared interface. */
  function act(id) {
    if (!step) return false;
    // The party may have changed under a question that was left open: ask about what is true.
    const now = pendingMove(game());
    if (step !== 'told' && (!now || now.index !== asked.index || now.move !== asked.move)) {
      if (!begin()) end();
      return true;
    }
    if (step === 'ask') {
      step = id === 'yes' ? 'which' : 'abandon';
    } else if (step === 'which') {
      const slot = /^forget:([0-3])$/.exec(String(id));
      if (slot) {
        const old = game().party[asked.index].moves[Number(slot[1])]?.name,
          r = settleMove(game(), asked.index, Number(slot[1]));
        if (!r.ok) return false;
        told = copy('learnPrompt.poof', { ...names(), old: moveName(old) });
        step = 'told';
        sound('learned');
        saved();
      } else step = 'abandon';
    } else if (step === 'abandon') {
      if (id === 'yes') {
        const r = settleMove(game(), asked.index, null);
        if (!r.ok) return false;
        told = copy('learnPrompt.gaveUp', names());
        step = 'told';
        sound('gaveUp');
        saved();
      } else step = 'ask';
    } else if (step === 'told') {
      if (id !== 'next') return false;
      if (!begin()) end();
      return true;
    }
    show();
    return true;
  }
  return {
    /** Asks about the first move that is waiting. False when none is. */
    open: () => !step && begin(),
    get active() {
      return !!step;
    },
    /** What is being asked, for diagnostics and tests: { step, index, species, move } or null. */
    inspect: () => (step ? { step, ...asked } : null),
    /**
     * While a question is open it takes every game action and uses one: a pad's A, which is
     * Confirm on the text window. Nothing else can close the question or reach the field.
     */
    route(name) {
      if (!step) return false;
      if (name === 'interact') ui().confirm();
      return true;
    },
    /** Whatever else took the text window away, an open question is put back. */
    frame() {
      if (step && !ui().serving()) show();
    },
    /** A journey was loaded or left: nothing is open; what waits is in the save. */
    reset() {
      step = asked = null;
    },
  };
}
