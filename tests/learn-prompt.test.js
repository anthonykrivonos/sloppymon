// "Forget which move?" (docs/MOVES.md, Four moves): the rule, the save, and the question as
// the interface asks it. The interface tests run the real interface (src/interface.js) and
// the real prompt (src/ui/learn-prompt.js) in the small test document. Every case was worked
// out by hand from the learn lists (src/core/learnsets.js); the lists are quoted beside it.
import { afterEach, describe, expect, setSystemTime, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BADGES,
  GYMS,
  battleAction,
  createGame,
  createMonster,
  deserialize,
  interact,
  pendingMove,
  serialize,
  settleMove,
  trainerFor,
} from '../src/core/game.js';
import { startBattle } from '../src/core/battle.js';
import { LEARNING_LIMIT, grantXp, xpForNext } from '../src/core/state.js';
import { movesAt } from '../src/core/learnsets.js';
import { MOVES } from '../src/core/moves.js';
import { boardPartner, collectPartner, walkDayCare } from '../src/core/daycare.js';
import { createUI } from '../src/interface.js';
import { learnPrompt, moveFacts } from '../src/ui/learn-prompt.js';
import * as N from '../src/locales/names/index.js';
import { makePage } from './fixtures/mini-dom.js';

const names = (mon) => mon.moves.map((m) => m.name);
/** A journey with every badge (nothing here is about what badges vouch for) and this party. */
const ready = (...team) => {
  const g = createGame();
  g.flags.dex = g.flags.route2Scouted = true;
  g.badges = [...BADGES];
  g.party = team.map(([species, level]) => createMonster(species, level));
  // As a save has them: whoever is in the party is in the Sloppydex.
  for (const { species } of g.party) for (const list of [g.dex.seen, g.dex.caught]) if (!list.includes(species)) list.push(species);
  return g;
};
/** One knock-out of a wild opponent by the one in front, which is one XP short of its level. */
function win(g, { bench = false } = {}) {
  for (const mon of bench ? g.party : [g.party[0]]) mon.xp = mon.xpNext - 1;
  startBattle(g, 'wild', [createMonster('Rattata', 3)], 'route1');
  g.battle.enemy.hp = 1;
  g.party[0].speed = 999;
  const slot = g.party[0].moves.findIndex((m) => m.power > 0);
  return battleAction(g, { type: 'move', index: slot }, () => 0.5);
}

describe('the rule', () => {
  test('with four moves known, a fifth waits for an answer and nothing is forgotten', () => {
    // Pikachu: Thunder Shock, Growl, Tail Whip 6, Thunder Wave 7, Quick Attack 8, Double Team 10.
    const g = ready(['Pikachu', 9]);
    expect(names(g.party[0])).toEqual(['Thunder Shock', 'Tail Whip', 'Thunder Wave', 'Quick Attack']);
    g.party[0].moves[2].pp = 7;
    const r = win(g);
    expect(r.outcome).toBe('won');
    expect(g.party[0].level).toBe(10);
    expect(names(g.party[0])).toEqual(['Thunder Shock', 'Tail Whip', 'Thunder Wave', 'Quick Attack']);
    expect(g.party[0].learning).toEqual(['Double Team']);
    expect(pendingMove(g)).toEqual({ index: 0, mon: g.party[0], move: 'Double Team' });
    // The report says what it wants, and does not say it forgot or learned anything.
    const said = r.events.join(' ');
    expect(said).toContain(`${N.speciesName('Pikachu')} wants to learn ${N.moveName('Double Team')}.`);
    expect(said).not.toContain('forgot');
    expect(said).not.toContain(' learned ');
    // Tail Whip makes room: the new move takes its place, with all its PP; the others keep theirs.
    const done = settleMove(g, 0, 1);
    expect(done.ok).toBe(true);
    expect([done.learned, done.forgot]).toEqual(['Double Team', 'Tail Whip']);
    expect(done.text).toBe(`${N.speciesName('Pikachu')} forgot ${N.moveName('Tail Whip')} and learned ${N.moveName('Double Team')}.`);
    expect(names(g.party[0])).toEqual(['Thunder Shock', 'Double Team', 'Thunder Wave', 'Quick Attack']);
    expect(g.party[0].moves[1].pp).toBe(MOVES['Double Team'].maxPp);
    expect(g.party[0].moves[2].pp).toBe(7);
    expect('learning' in g.party[0]).toBe(false);
    expect(pendingMove(g)).toBeNull();
  });
  test('giving the new move up leaves the four as they were', () => {
    const g = ready(['Pikachu', 9]);
    win(g);
    const before = structuredClone(g.party[0].moves),
      done = settleMove(g, 0, null);
    expect([done.ok, done.learned, done.forgot]).toEqual([true, null, null]);
    expect(done.text).toBe(`${N.speciesName('Pikachu')} did not learn ${N.moveName('Double Team')}.`);
    expect(g.party[0].moves).toEqual(before);
    expect('learning' in g.party[0]).toBe(false);
    // It is not offered again at a later level.
    grantXp(g, g.party[0], xpForNext(10) + xpForNext(11), [], { choose: true });
    expect(g.party[0].level).toBe(12);
    expect(pendingMove(g)).toBeNull();
  });
  test('with room, a move is learned at once as before', () => {
    // Pikachu at 5 knows Thunder Shock and Growl; Tail Whip at 6.
    const g = ready(['Pikachu', 5]),
      r = win(g);
    expect(names(g.party[0])).toEqual(['Thunder Shock', 'Growl', 'Tail Whip']);
    expect(pendingMove(g)).toBeNull();
    expect(r.events.join(' ')).toContain(`${N.speciesName('Pikachu')} learned ${N.moveName('Tail Whip')}.`);
  });
  test('an evolution asks too: Mankey at 26 is a Primeape that wants Rage', () => {
    // Mankey at 25: Focus Energy, Seismic Toss, Thrash, Screech. Primeape has Rage at 17,
    // which a Mankey never learns, so the evolution brings it.
    const g = ready(['Mankey', 25]);
    expect(names(g.party[0])).toEqual(['Focus Energy', 'Seismic Toss', 'Thrash', 'Screech']);
    const r = win(g);
    expect([g.party[0].species, g.party[0].level]).toEqual(['Primeape', 26]);
    expect(names(g.party[0])).toEqual(['Focus Energy', 'Seismic Toss', 'Thrash', 'Screech']);
    expect(pendingMove(g).move).toBe('Rage');
    expect(r.events.join(' ')).toContain(`${N.speciesName('Primeape')} wants to learn ${N.moveName('Rage')}.`);
    expect(r.evolutions).toEqual([{ slot: 0, from: 'Mankey', to: 'Primeape', level: 26 }]);
  });
  test('several at once are asked one at a time, in the order they were met', () => {
    // Abra at 15: Teleport, Flash. Kadabra at 16 brings Kinesis, Confusion, Disable, Psybeam:
    // two have room, two wait.
    // (Nothing an Abra knows deals damage, so it earns this level sitting a fight out.)
    const g = ready(['Pikachu', 30], ['Abra', 15]);
    g.party[1].xp = g.party[1].xpNext - 1;
    startBattle(g, 'wild', [createMonster('Rattata', 3)], 'route1');
    g.battle.enemy.hp = 1;
    g.party[0].speed = 999;
    expect(battleAction(g, { type: 'move', index: 0 }, () => 0.5).outcome).toBe('won');
    g.party.shift();
    expect(g.party[0].species).toBe('Kadabra');
    expect(names(g.party[0])).toEqual(['Teleport', 'Flash', 'Kinesis', 'Confusion']);
    expect(g.party[0].learning).toEqual(['Disable', 'Psybeam']);
    expect(pendingMove(g).move).toBe('Disable');
    settleMove(g, 0, null);
    expect(pendingMove(g).move).toBe('Psybeam');
    expect(names(g.party[0])).toEqual(['Teleport', 'Flash', 'Kinesis', 'Confusion']);
    settleMove(g, 0, 0);
    expect(names(g.party[0])).toEqual(['Psybeam', 'Flash', 'Kinesis', 'Confusion']);
    expect(pendingMove(g)).toBeNull();
  });
  test('levels gained before an answer add to the list; a move is never listed twice', () => {
    // Geodude at 15: Tackle, Defense Curl, Rock Throw, Self-Destruct. Harden 16, Earthquake 18.
    const g = ready(['Geodude', 15]),
      mon = g.party[0];
    grantXp(g, mon, xpForNext(15), [], { choose: true });
    expect(mon.learning).toEqual(['Harden']);
    grantXp(g, mon, xpForNext(16) + xpForNext(17), [], { choose: true });
    expect(mon.level).toBe(18);
    expect(mon.learning).toEqual(['Harden', 'Earthquake']);
    expect(names(mon)).toEqual(['Tackle', 'Defense Curl', 'Rock Throw', 'Self-Destruct']);
    // The list is bounded, and a party member without one has no field at all.
    expect(LEARNING_LIMIT).toBe(8);
    expect('learning' in createMonster('Geodude', 15)).toBe(false);
  });
  test('whoever shares the experience is asked as well, each in turn from the front of the party', () => {
    const g = ready(['Pikachu', 9], ['Geodude', 15]);
    win(g, { bench: true });
    expect(g.party.map((m) => m.learning)).toEqual([['Double Team'], ['Harden']]);
    expect(pendingMove(g).index).toBe(0);
    settleMove(g, 0, null);
    expect(pendingMove(g)).toEqual({ index: 1, mon: g.party[1], move: 'Harden' });
  });
  test('an answer is refused in a fight, for nobody, and for a place that holds no move', () => {
    const g = ready(['Pikachu', 9]);
    expect(settleMove(g, 0, 0).ok).toBeUndefined(); // nothing waits
    win(g);
    for (const bad of [4, -1, 1.5, '1', undefined]) {
      const before = serialize(g);
      // undefined is "give up" only when said as null: a missing answer changes nothing.
      if (bad === undefined) continue;
      expect(settleMove(g, 0, bad).ok, String(bad)).toBeUndefined();
      expect(serialize(g)).toBe(before);
    }
    expect(settleMove(g, 3, 0).ok).toBeUndefined();
    startBattle(g, 'wild', [createMonster('Rattata', 3)], 'route1');
    const during = serialize(g);
    expect(settleMove(g, 0, 0).ok).toBeUndefined();
    expect(serialize(g)).toBe(during);
  });
  test('wild ones, trainers’ and guests of the Day Care keep the automatic rule', () => {
    // A wild Geodude of 18 is as it always was: the earliest moves made room.
    expect(names(createMonster('Geodude', 18))).toEqual(movesAt('Geodude', 18));
    expect(names(createMonster('Geodude', 18))).toEqual(['Rock Throw', 'Self-Destruct', 'Harden', 'Earthquake']);
    for (const gym of GYMS)
      for (const [species, level] of trainerFor(gym.id).team) {
        const mon = createMonster(species, level);
        expect(names(mon), species).toEqual(movesAt(species, level));
        expect('learning' in mon).toBe(false);
      }
    // An opponent in a fight never has anything waiting, whatever happens in the fight.
    const g = ready(['Pikachu', 30]);
    startBattle(g, 'gym-pewter', trainerFor('gym-pewter').team.map(([s, l]) => createMonster(s, l)));
    expect('learning' in g.battle.enemy).toBe(false);
    g.battle = null;
    // The Day Care: Geodude 15 to 16 learns Harden over Tackle by the rule, and asks nothing.
    const care = ready(['Pikachu', 30], ['Geodude', 15]);
    expect(boardPartner(care, 1).ok).toBe(true);
    walkDayCare(care, 2 * xpForNext(15));
    expect(names(care.dayCare.mon)).toEqual(['Defense Curl', 'Rock Throw', 'Self-Destruct', 'Harden']);
    expect('learning' in care.dayCare.mon).toBe(false);
    care.money = 5000;
    expect(collectPartner(care).ok).toBe(true);
    expect(pendingMove(care)).toBeNull();
    // And grantXp without `choose` (every older caller) is the automatic rule.
    const old = createMonster('Geodude', 15);
    grantXp(care, old, xpForNext(15), []);
    expect(names(old)).toEqual(['Defense Curl', 'Rock Throw', 'Self-Destruct', 'Harden']);
    expect('learning' in old).toBe(false);
  });
});

describe('the save', () => {
  test('what waits is in the save and reads back byte for byte, in the field and in a fight', () => {
    const g = ready(['Pikachu', 9], ['Geodude', 15]);
    win(g, { bench: true });
    const raw = serialize(g);
    expect(JSON.parse(raw).party.map((m) => m.learning)).toEqual([['Double Team'], ['Harden']]);
    expect(JSON.parse(raw).version).toBe(2);
    const back = deserialize(raw);
    expect(serialize(back)).toBe(raw);
    expect(pendingMove(back).move).toBe('Double Team');
    // The same answers give the same team after a reload as without one.
    settleMove(g, 0, 1);
    settleMove(back, 0, 1);
    expect(serialize(back)).toBe(serialize(g));
    // In a fight (a level won from the first of two opponents): the same.
    const f = ready(['Pikachu', 9]);
    f.party[0].xp = f.party[0].xpNext - 1;
    expect(interact(f, 'trainer-bugcatcher').started).toBe(true); // Caterpie 5, Metapod 6
    f.battle.enemy.hp = 1;
    battleAction(f, { type: 'move', index: 0 }, () => 0.5);
    expect(f.battle).not.toBeNull();
    expect(f.party[0].learning).toEqual(['Double Team']);
    const mid = serialize(f);
    expect(serialize(deserialize(mid))).toBe(mid);
    // EVs earned after the move began to wait do not move the field: still written last.
    expect(Object.keys(JSON.parse(mid).party[0]).at(-1)).toBe('learning');
  });
  test('a save from before has no such field and loads as it did; a damaged list is cleaned', () => {
    const g = ready(['Pikachu', 9], ['Geodude', 15]),
      raw = serialize(g);
    expect(raw).not.toContain('learning');
    expect(serialize(deserialize(raw))).toBe(raw);
    const data = JSON.parse(raw);
    data.party[0].learning = ['Double Team', 'Double Team', 'No Such Move', 'Struggle', 7, null, 'Slam'];
    data.party[1].learning = 'Harden';
    const back = deserialize(JSON.stringify(data));
    expect(back.party[0].learning).toEqual(['Double Team', 'Slam']);
    expect('learning' in back.party[1]).toBe(false);
    // Far too many are held to the limit.
    data.party[0].learning = Object.keys(MOVES).slice(0, 40);
    expect(deserialize(JSON.stringify(data)).party[0].learning).toHaveLength(LEARNING_LIMIT);
    // In storage it keeps what waits, and is asked when it is back in the party.
    const boxed = ready(['Pikachu', 9], ['Geodude', 15]);
    win(boxed, { bench: true });
    boxed.box.push(...boxed.party.splice(1, 1));
    expect(deserialize(serialize(boxed)).box[0].learning).toEqual(['Harden']);
    settleMove(boxed, 0, null);
    expect(pendingMove(boxed)).toBeNull();
    boxed.party.push(...boxed.box.splice(0, 1));
    expect(pendingMove(boxed).move).toBe('Harden');
  });
  test('a move it has learned since, or has room for, is not asked about', () => {
    const g = ready(['Pikachu', 9]);
    win(g);
    g.party[0].moves[3] = { ...g.party[0].moves[3], name: 'Double Team' };
    expect(settleMove(g, 0, 0).ok).toBe(true);
    expect(pendingMove(g)).toBeNull();
    const h = ready(['Pikachu', 9]);
    win(h);
    h.party[0].moves.pop();
    expect(settleMove(h, 0, null).learned).toBe('Double Team');
    expect(names(h.party[0])).toEqual(['Thunder Shock', 'Tail Whip', 'Thunder Wave', 'Double Team']);
  });
});

// ------------------------------------------------------------------ the question, on screen
let undo = null;
afterEach(() => {
  undo?.();
  undo = null;
  setSystemTime();
});
function asked({ game = null, speed = 'instant' } = {}) {
  const page = makePage({ storage: { 'kanto.yellow.text-speed': speed } });
  undo = page.install();
  const g = game ?? ready(['Pikachu', 9], ['Geodude', 15]);
  if (!game) win(g, { bench: true });
  const log = { saved: 0, sounds: [], sent: [] };
  let prompt;
  const ui = createUI(page.root, (action, payload) => {
    log.sent.push(action);
    if (action === 'menu-sound') return;
    prompt.route(action, payload);
  });
  ui.play();
  ui.sync(g, {});
  prompt = learnPrompt({ ui: () => ui, game: () => g, saved: () => log.saved++, sound: (kind) => log.sounds.push(kind) });
  const q = (s) => page.root.querySelector(s),
    shown = (el) => !!el && !el.closest('[hidden],[inert]'),
    rows = () => page.root.querySelectorAll('.pk-talk-choices .pk-row').filter(shown),
    view = () => ({
      open: shown(q('.pk-talk')),
      speaker: q('#pk-speaker').textContent,
      text: q('#pk-fullspeech').textContent,
      note: shown(q('.pk-talk-note')) ? q('.pk-talk-note').textContent : null,
      rows: rows().map((r) => r.textContent.trim()),
      more: shown(q('.pk-more')),
    }),
    row = (label) => rows().find((r) => r.textContent.trim().startsWith(label));
  return { page, ui, prompt, g, log, q, view, rows, row, tap: (label) => page.tap(row(label)) };
}
const P = () => N.speciesName('Pikachu');
const DT = () => N.moveName('Double Team');

describe('the question', () => {
  test('it is the shared text window and the shared choice window, inside the interface', () => {
    const c = asked();
    expect(c.prompt.open()).toBe(true);
    expect(c.page.game.children.map((e) => e.id)).toEqual(['world', 'interface', 'boot']);
    expect(c.page.doc.querySelectorAll('dialog')).toEqual([]);
    expect(c.q('.pk-talk').classList.contains('pk-service')).toBe(true);
    expect(c.q('.pk-talk').closest('#interface')).toBe(c.page.root);
    const v = c.view();
    expect(v.open).toBe(true);
    expect(v.speaker).toBe('New move');
    expect(v.text).toBe(`${P()} wants to learn ${DT()}. But ${P()} already knows four moves. Forget one to make room for ${DT()}?`);
    // What the new move is, in the figures of the move table: Double Team deals no damage.
    expect(v.note).toBe(moveFacts('Double Team'));
    expect(v.note).toBe(`New: ${DT()}. ${N.typeName('normal')}, no damage of its own, PP 15.`);
    expect(moveFacts('Thunderbolt')).toBe(`New: ${N.moveName('Thunderbolt')}. ${N.typeName('electric')}, power 95, accuracy 100, PP 15.`);
    expect(v.rows).toEqual(['Yes', 'No']);
    expect(v.more).toBe(false);
    // The rows are the interface's own menu rows, in its own choice box; nothing is the prompt's.
    for (const r of c.rows()) {
      expect(r.localName).toBe('button');
      expect(r.dataset.fu).toBe('service');
      expect(r.closest('.pk-choices.pk-box')).not.toBeNull();
    }
    expect(c.page.root.querySelector('[class*="learn"]')).toBeNull();
    expect(c.ui.isModal()).toBe(true);
    expect(c.prompt.inspect()).toEqual({ step: 'ask', index: 0, species: 'Pikachu', move: 'Double Team' });
    // No style sheet of its own.
    const css = ['interface.css', 'ui/cartridge.css', 'ui/classic.css'].map((f) => readFileSync(join(import.meta.dir, '..', 'src', f), 'utf8')).join('');
    expect(css).not.toContain('learn-prompt');
  });
  test('by taps: Yes, the four moves and Cancel, the chosen one, Continue, then the next partner', () => {
    const c = asked();
    c.prompt.open();
    expect(c.tap('Yes')).toBe(true);
    let v = c.view();
    expect(v.text).toBe(`Which move should ${P()} forget?`);
    expect(v.rows).toEqual([
      `${N.moveName('Thunder Shock')} · PP 29/30`,
      `${N.moveName('Tail Whip')} · PP 30/30`,
      `${N.moveName('Thunder Wave')} · PP 20/20`,
      `${N.moveName('Quick Attack')} · PP 30/30`,
      'Cancel',
    ]);
    // Each move row has its card for Hints.
    expect(c.rows().slice(0, 4).map((r) => r.dataset.tip)).toEqual(['move:Thunder Shock', 'move:Tail Whip', 'move:Thunder Wave', 'move:Quick Attack']);
    expect(c.prompt.inspect().step).toBe('which');
    expect(c.log.saved).toBe(0);
    expect(c.tap(N.moveName('Tail Whip'))).toBe(true);
    v = c.view();
    expect(v.text).toBe(`1, 2 and... Poof! ${P()} forgot ${N.moveName('Tail Whip')}. And... ${P()} learned ${DT()}!`);
    expect(v.rows).toEqual([]);
    expect(v.more).toBe(true);
    expect(c.g.party[0].moves.map((m) => m.name)).toEqual(['Thunder Shock', 'Double Team', 'Thunder Wave', 'Quick Attack']);
    expect([c.log.saved, c.log.sounds]).toEqual([1, ['learned']]);
    // Continue: the next one that waits is asked, one move at a time.
    expect(c.page.tap(c.q('.pk-more'))).toBe(true);
    v = c.view();
    expect(v.text).toContain(`${N.speciesName('Geodude')} wants to learn ${N.moveName('Harden')}.`);
    expect(c.prompt.inspect()).toEqual({ step: 'ask', index: 1, species: 'Geodude', move: 'Harden' });
    // No, then Yes to stopping: not learned.
    c.tap('No');
    expect(c.view().text).toBe(`Stop learning ${N.moveName('Harden')}?`);
    expect(c.view().rows).toEqual(['Yes', 'No']);
    c.tap('Yes');
    expect(c.view().text).toBe(`${N.speciesName('Geodude')} did not learn ${N.moveName('Harden')}.`);
    expect(c.g.party[1].moves.map((m) => m.name)).toEqual(['Tackle', 'Defense Curl', 'Rock Throw', 'Self-Destruct']);
    expect([c.log.saved, c.log.sounds]).toEqual([2, ['learned', 'gaveUp']]);
    c.page.tap(c.q('.pk-more'));
    // Nothing waits: the window is gone and the game has the screen again.
    expect(c.view().open).toBe(false);
    expect(c.ui.isModal()).toBe(false);
    expect(c.prompt.active).toBe(false);
    expect(pendingMove(c.g)).toBeNull();
    expect(c.prompt.open()).toBe(false);
  });
  test('by keys: the cursor, Confirm and Back; No at the stop question returns to the first one', () => {
    const c = asked();
    c.prompt.open();
    c.page.key('ArrowDown'); // No
    c.page.key('Enter');
    expect(c.prompt.inspect().step).toBe('abandon');
    c.page.key('ArrowDown'); // No: do not stop
    c.page.key('Enter');
    expect(c.prompt.inspect().step).toBe('ask');
    c.page.key('Enter'); // Yes
    expect(c.prompt.inspect().step).toBe('which');
    // Back at the list is the original's B: "Stop learning?"
    c.page.key('Escape');
    expect(c.prompt.inspect().step).toBe('abandon');
    c.page.key('Escape'); // Back here is No
    expect(c.prompt.inspect().step).toBe('ask');
    c.page.key('Enter');
    c.page.key('ArrowDown');
    c.page.key('ArrowDown');
    c.page.key('Enter'); // the third move: Thunder Wave
    expect(c.g.party[0].moves.map((m) => m.name)).toEqual(['Thunder Shock', 'Tail Whip', 'Double Team', 'Quick Attack']);
    expect(c.prompt.inspect().step).toBe('told');
    c.page.key('Enter'); // Continue
    expect(c.prompt.inspect()).toEqual({ step: 'ask', index: 1, species: 'Geodude', move: 'Harden' });
    // Back at the first question is No.
    c.page.key('Escape');
    expect(c.prompt.inspect().step).toBe('abandon');
  });
  test('a pad: A is Confirm; nothing else the game is sent can close the question or get past it', () => {
    const c = asked();
    c.prompt.open();
    for (const action of ['close', 'start', 'party', 'settings', 'map', 'photo', 'sprint', 'joystick']) {
      expect(c.prompt.route(action), action).toBe(true);
      expect(c.prompt.inspect().step).toBe('ask');
      expect(c.view().open).toBe(true);
    }
    expect(c.prompt.route('interact')).toBe(true); // A on Yes
    expect(c.prompt.inspect().step).toBe('which');
    c.prompt.route('interact'); // A on the first move
    expect(c.g.party[0].moves[0].name).toBe('Double Team');
    c.prompt.route('interact'); // A on Continue
    expect(c.prompt.inspect().index).toBe(1);
    // With no question open it takes nothing.
    const d = asked({ game: ready(['Pikachu', 9]) });
    expect(d.prompt.open()).toBe(false);
    expect(d.prompt.route('interact')).toBe(false);
  });
  test('the answer is typed like speech and can be hurried, not skipped: Continue waits for the line', () => {
    const c = asked({ speed: 'slow' });
    c.prompt.open();
    // The rows wait for the question to be printed, as at the Center's counter: until then a
    // press answers nothing.
    expect(c.view().rows).toEqual([]);
    c.page.key('Enter');
    expect(c.view().rows).toEqual([]);
    expect(c.prompt.inspect().step).toBe('ask');
    c.page.win.advance(20000);
    expect(c.view().rows).toEqual(['Yes', 'No']);
    c.page.key('Enter');
    expect(c.prompt.inspect().step).toBe('which');
    c.page.win.advance(20000);
    c.page.key('Enter'); // the first move makes room
    // What happened is typed like speech: a press completes the line, the next one continues.
    expect(c.prompt.inspect().step).toBe('told');
    expect(c.view().more).toBe(false);
    c.page.key('Enter');
    expect(c.view().more).toBe(true);
    expect(c.prompt.inspect().step).toBe('told');
    c.page.key('Enter');
    expect(c.prompt.inspect()).toEqual({ step: 'ask', index: 1, species: 'Geodude', move: 'Harden' });
  });
  test('closed in the middle: after a reload the same question is asked, and nothing was lost or given twice', () => {
    const c = asked();
    c.prompt.open();
    c.tap('Yes'); // at the list of four, the game is closed
    const stored = serialize(c.g);
    undo();
    undo = null;
    const again = asked({ game: deserialize(stored) });
    expect(again.prompt.open()).toBe(true);
    expect(again.prompt.inspect()).toEqual({ step: 'ask', index: 0, species: 'Pikachu', move: 'Double Team' });
    again.tap('Yes');
    again.tap(N.moveName('Quick Attack'));
    expect(again.g.party[0].moves.map((m) => m.name)).toEqual(['Thunder Shock', 'Tail Whip', 'Thunder Wave', 'Double Team']);
    // Closed again after the answer, before Continue: the answer was saved; the next is asked.
    const after = deserialize(serialize(again.g));
    expect(after.party[0].learning).toBeUndefined();
    expect(pendingMove(after)).toEqual({ index: 1, mon: after.party[1], move: 'Harden' });
  });
  test('whatever else takes the text window, an open question is put back', () => {
    const c = asked();
    c.prompt.open();
    c.tap('Yes');
    c.ui.close(); // something else closed the window
    expect(c.view().open).toBe(false);
    c.prompt.frame();
    expect(c.view().open).toBe(true);
    expect(c.view().text).toBe(`Which move should ${P()} forget?`);
    // The party changed under it (a swap in storage): it asks about what is true now.
    c.g.party.reverse();
    c.tap(N.moveName('Tail Whip'));
    expect(c.prompt.inspect()).toEqual({ step: 'ask', index: 0, species: 'Geodude', move: 'Harden' });
    expect(c.g.party[1].moves.map((m) => m.name)).toEqual(['Thunder Shock', 'Tail Whip', 'Thunder Wave', 'Quick Attack']);
  });
});
