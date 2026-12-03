// The approach card: who it is about (src/approach.js), that its numbers are the ones the fight
// then uses, and the card itself in the game's own interface (src/ui/approach-card.js), in the
// small document of tests/fixtures/mini-dom.js. Nothing here measures pixels: sizes and overlap
// are measured on a screen by /card on the QA server (TESTING.md).
import { afterEach, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  APPROACH_LINGER,
  APPROACH_MARGIN,
  APPROACH_QUIET,
  APPROACH_REACH,
  approachBlocked,
  approachFacts,
  approachOffer,
  approachSubject,
  approachWatch,
  arrival,
  isApproaching,
  monsterOf,
} from '../src/approach.js';
import { approachMarkup, approachSummary, doingLine } from '../src/ui/approach-card.js';
import { createUI } from '../src/interface.js';
import {
  auraTier,
  baseStats,
  battleAction,
  catchChance,
  createGame,
  createMonster,
  encounter,
  individualValues,
  interact,
  wildPreview,
} from '../src/core/game.js';
import { temperaments } from '../src/core/temperament.js';
import { sleeperLevel, sleeperSpecies } from '../src/core/lavender-sites.js';
import { people } from '../src/atlas.js';
import { sites, useSite } from '../src/expeditions.js';
import { fieldBook } from '../src/fieldbook.js';
import { fieldFlute } from '../src/lavender.js';
import { advanceWildlife, wildApproach, wildIndividual, wildRoll } from '../src/wild-behavior.js';
import { trailResidents } from '../src/world.js';
import { resource as uiCopy } from '../src/locales/ui/index.js';
import { overrideCopy } from '../src/locales/messages.js';
import * as N from '../src/locales/names/index.js';
import { makePage } from './fixtures/mini-dom.js';

const root = join(import.meta.dir, '..');
const read = (file) => readFileSync(join(root, file), 'utf8');
const FRAME = 1 / 60;
const open = () => true; // open ground: nothing in the way
let undo = [];
afterEach(() => {
  for (const f of undo.splice(0)) f();
});
/** A save past the opening, with a party of these levels. */
function ready(...levels) {
  const g = createGame();
  g.flags.dex = true;
  g.flags.route2Scouted = true;
  g.party = levels.map((level) => createMonster('Pikachu', level));
  return g;
}
let serial = 0;
/** An individual of the field at x, z; `set` writes over what it is doing. */
function wild(species, temperament, x, z, set = {}) {
  return Object.assign(
    { key: 'test' + serial++, ...wildIndividual(species, 'route1', x, z, 1.3, temperament), pad: 0.3 },
    set,
  );
}
/** A Bold (or Curious) individual that does come over when it notices: its own roll decides. */
function comer(temperament, x, z) {
  for (let i = 0; i < 400; i++) {
    const e = wild('Rattata', temperament, x + i * 1e-3, z),
      herd = [e],
      player = { x: 0, z: 0 };
    advanceWildlife(herd, player, FRAME, FRAME, open);
    if (e.behavior === 'alert') return wild('Rattata', temperament, x + i * 1e-3, z);
  }
  throw new Error('none came');
}
const player = { x: 0, z: 0 };

describe('who the card is about', () => {
  test('one that is coming on purpose has it; one that is only near, or only looks, has none', () => {
    const near = wild('Pidgey', 'Calm', 0, -4), // foraging four metres off
      looking = wild('Spearow', 'Bold', 3, -3, { behavior: 'watch', until: 9 }), // it turned to look and stayed
      bolting = wild('Rattata', 'Timid', -3, 2, { behavior: 'flee' }),
      startled = wild('Rattata', 'Timid', -2, 3, { behavior: 'alert', until: 1 }),
      homing = wild('Mankey', 'Bold', 5, 0, { behavior: 'return' });
    for (const e of [near, looking, bolting, startled, homing]) {
      expect(isApproaching(e, 0)).toBe(false);
      expect(approachSubject({ herd: [e], player })).toBeNull();
    }
    const charging = wild('Mankey', 'Bold', 0, -6, { behavior: 'chase' }),
      nosing = wild('Pidgey', 'Curious', 4, 0, { behavior: 'follow' }),
      squaring = wild('Mankey', 'Bold', 0, -6, { behavior: 'alert', until: 0.5 }),
      perking = wild('Pidgey', 'Curious', 4, 0, { behavior: 'alert', until: 0.5 });
    for (const e of [charging, nosing, squaring, perking]) {
      expect(isApproaching(e, 0)).toBe(true);
      expect(approachSubject({ herd: [near, looking, bolting, e, homing], player })).toBe(e);
    }
    // Not for something far away, whatever it is doing, and not for one that is out of sight.
    const far = wild('Mankey', 'Bold', 0, -(APPROACH_REACH + 0.1), { behavior: 'chase' });
    expect(approachSubject({ herd: [far], player })).toBeNull();
    far.z = -(APPROACH_REACH - 0.1);
    expect(approachSubject({ herd: [far], player })).toBe(far);
    far.hidden = 40;
    expect(approachSubject({ herd: [far], player, time: 2 })).toBeNull();
    expect(approachSubject({ herd: [far], player, time: 41 })).toBe(far);
    expect(approachSubject({ herd: [], player })).toBeNull();
    expect(approachSubject({ herd: [charging], player: null })).toBeNull();
  });

  test('a Bold one in the field: the card from the moment it notices, through the charge, until it has gone', () => {
    const e = comer('Bold', 0, -6.2),
      herd = [e, wild('Pidgey', 'Calm', 6, 5)],
      watch = approachWatch(),
      state = ready(5),
      me = { x: 0, z: 0 },
      seen = [];
    let t = 0,
      up = 0,
      first = null,
      arrived = null;
    for (let i = 0; i < 60 * 14; i++) {
      t += FRAME;
      advanceWildlife(herd, me, FRAME, t, open);
      const facts = watch.step({ state, herd, player: me, time: t });
      if (facts) {
        up++;
        first ??= { t, doing: facts.doing, d: Math.hypot(e.x - me.x, e.z - me.z) };
        expect(facts.species).toBe('Rattata');
        expect(watch.subject).toBe(e);
      }
      if (!seen.length || seen.at(-1) !== (facts ? facts.doing : null)) seen.push(facts ? facts.doing : null);
      if (arrived === null && e.behavior === 'chase' && e.speed === 0) arrived = t;
    }
    // Up on the frame it noticed, before it moved; it charged; it stayed up while it stood by
    // the player and for the first steps of its way home; then it was down for good.
    expect(first.t).toBeCloseTo(FRAME, 5);
    expect(first.doing).toBe('alert');
    expect(first.d).toBeGreaterThan(6);
    expect(seen).toEqual(['alert', 'chase', 'return', null]);
    // Standing still, the player has the card for more than a second and a half before it is there.
    expect(arrived - first.t).toBeGreaterThan(1.5);
    expect(arrival(comer('Bold', 0, -6.2), me, 0)).toBeGreaterThan(1.0);
    expect(up * FRAME).toBeGreaterThan(4.6); // the whole charge, and the way out of reach
    expect(Math.hypot(e.x - me.x, e.z - me.z)).toBeGreaterThan(APPROACH_LINGER);
  });

  test('of two that are coming, the one that will be there first; the card changes hands once, not back and forth', () => {
    const slow = wild('Pidgey', 'Curious', 4, 0, { behavior: 'follow' }),
      fast = wild('Mankey', 'Bold', 0, -7, { behavior: 'chase' }),
      herd = [slow, fast];
    const due = (e) => arrival(e, player, 0);
    expect(due(slow)).toBeCloseTo((4 - wildApproach(slow).stop) / wildApproach(slow).speed, 9);
    expect(due(slow)).toBeLessThan(due(fast));
    expect(approachSubject({ herd, player })).toBe(slow);
    expect(approachSubject({ herd: [fast, slow], player })).toBe(slow); // not the order of the herd
    // The other closes: it is due sooner, but not by enough to take the card from its holder.
    fast.z = -(1.08 + (due(slow) - APPROACH_MARGIN / 2) * 4.8);
    expect(due(fast)).toBeLessThan(due(slow));
    expect(approachSubject({ herd, player, current: slow })).toBe(slow);
    expect(approachSubject({ herd, player, current: fast })).toBe(fast);
    expect(approachSubject({ herd, player })).toBe(fast); // with no holder, simply the first
    // Clearly sooner now: the card changes to it, and stays.
    fast.z = -(1.08 + (due(slow) - APPROACH_MARGIN - 0.05) * 4.8);
    expect(approachSubject({ herd, player, current: slow })).toBe(fast);
    expect(approachSubject({ herd, player, current: fast })).toBe(fast);
    // One that is still making up its mind is due after its pause.
    const pausing = wild('Mankey', 'Bold', 0, -3, { behavior: 'alert', until: 0.58 });
    expect(arrival(pausing, player, 0)).toBeCloseTo(0.58 + (3 - 1.08) / 4.8, 9);
    expect(arrival(pausing, player, 0.58)).toBeCloseTo((3 - 1.08) / 4.8, 9);
    // The holder gives up: the other has the card at once.
    slow.behavior = 'return';
    slow.x = 6;
    expect(approachSubject({ herd, player, current: slow })).toBe(fast);
    // The watch keeps the holder from frame to frame.
    const watch = approachWatch(),
      state = ready(5),
      a = wild('Pidgey', 'Curious', 4, 0, { behavior: 'follow' }),
      b = wild('Mankey', 'Bold', 0, -8.9, { behavior: 'chase' }),
      ids = [];
    for (let i = 0; i < 40; i++) {
      b.z += 0.2; // it comes on while the other stands
      const facts = watch.step({ state, herd: [a, b], player, time: 0 });
      if (ids.at(-1) !== facts.id) ids.push(facts.id);
    }
    expect(ids).toEqual([`${a.key}:0`, `${b.key}:0`]);
  });

  test('the one the A prompt offers has the card, also when it stands still; it keeps it until it is out of reach', () => {
    const still = wild('Metapod', 'Calm', 0, -2),
      coming = wild('Mankey', 'Bold', 0, 6, { behavior: 'chase' }),
      herd = [still, coming];
    // Pressing A would fight the one the prompt names: the card is about that one.
    expect(approachSubject({ herd, player, offered: still })).toBe(still);
    expect(approachSubject({ herd, player, offered: null })).toBe(coming);
    expect(approachSubject({ herd: [still], player, offered: null })).toBeNull(); // never had it
    // The prompt lets go at 2.85 m; the card stays to 3.4 m, then goes.
    still.z = -3.2;
    expect(approachSubject({ herd: [still], player, current: still })).toBe(still);
    still.z = -(APPROACH_LINGER + 0.01);
    expect(approachSubject({ herd: [still], player, current: still })).toBeNull();
    // Fought: it is out of sight, and its card is down, wherever it was.
    still.z = -1;
    still.hidden = 99;
    expect(approachSubject({ herd: [still], player, current: still, time: 61 })).toBeNull();
    expect(approachSubject({ herd: [], player, current: still, time: 100 })).toBeNull();
  });

  test('never in a room, a fight, a menu or a text window, photo mode, a scene or on the title screen', () => {
    const e = wild('Mankey', 'Bold', 0, -3, { behavior: 'chase' }),
      state = ready(5);
    expect(approachBlocked({})).toBe(false);
    expect(approachBlocked()).toBe(false);
    const reasons = {
      playing: false, // the title screen
      room: { id: 'center-viridian' },
      battle: { enemy: {} },
      staged: true,
      locked: true,
      photo: true,
      modal: true, // the Start menu, a page of it, or a text window
      opening: true,
      pending: true,
      riding: true,
      scene: true,
    };
    for (const [reason, value] of Object.entries(reasons)) {
      expect(approachBlocked({ [reason]: value }), reason).toBe(true);
      const watch = approachWatch();
      expect(watch.step({ state, herd: [e], player, time: 0, offered: e, blocked: false })).not.toBeNull();
      expect(
        watch.step({ state, herd: [e], player, time: 0, offered: e, blocked: approachBlocked({ [reason]: value }) }),
        reason,
      ).toBeNull();
      expect(watch.subject).toBeNull();
    }
    expect(approachSubject({ herd: [e], player, offered: e, current: e, blocked: true })).toBeNull();
    // src/main.js gives the card every one of them.
    const main = read('src/main.js'),
      call = main.slice(main.indexOf('approachBlocked({'), main.indexOf('approachFacts = approach.step'));
    for (const reason of Object.keys(reasons)) expect(call, reason).toMatch(new RegExp(`\\b${reason}\\b`));
  });

  test('what the prompt offers: a wild one of the field, a sleeper that is still there, a shrine that would call', () => {
    const state = ready(40),
      e = wild('Pidgey', 'Curious', 1, 1);
    expect(approachOffer(state, null)).toBeNull();
    expect(approachOffer(state, { kind: 'wild', v: e })).toBe(e);
    for (const kind of ['person', 'building', 'sign', 'ferry', 'buddy', 'site', 'exit', 'service', 'company', 'spot'])
      expect(approachOffer(state, { kind, v: kind === 'buddy' ? null : { id: 'x', x: 0, z: 0 } }), kind).toBeNull();
    const sleeper = people.find((p) => p.sleepFlag),
      asleep = approachOffer(state, { kind: 'person', v: sleeper });
    expect(asleep).toMatchObject({ special: 'asleep', species: sleeperSpecies, level: sleeperLevel, x: sleeper.x, z: sleeper.z });
    expect(approachOffer(state, { kind: 'person', v: sleeper })).toBe(asleep); // one stand-in, kept
    state.flags[sleeper.sleepFlag] = true;
    expect(approachOffer(state, { kind: 'person', v: sleeper })).toBeNull();
    const shrines = sites.filter((s) => s.species && s.id !== 'legendary-mewtwo');
    expect(shrines.length).toBeGreaterThanOrEqual(3);
    for (const shrine of shrines) {
      const closed = createGame(); // no badges: the shrine is only read
      expect(approachOffer(closed, { kind: 'site', v: shrine }), shrine.id).toBeNull();
      const able = ready(40);
      able.badges = shrine.requires === 'champion' ? [] : [shrine.requires];
      able.flags.champion = true;
      const offer = approachOffer(able, { kind: 'site', v: shrine });
      expect(offer, shrine.id).toMatchObject({ special: 'shrine', species: shrine.species, level: shrine.level });
      able.flags[shrine.flag] = true; // settled
      expect(approachOffer(able, { kind: 'site', v: shrine })).toBeNull();
    }
    // The cave seal and the other sites call nothing.
    for (const other of sites.filter((s) => !s.species || s.id === 'legendary-mewtwo'))
      expect(approachOffer(ready(60), { kind: 'site', v: other }), other.id).toBeNull();
  });
});

describe('the numbers are the ones the fight uses', () => {
  const stats = (m) => [m.maxHp, m.attack, m.defense, m.special, m.speed];
  test('every resident of the trail, many appearances: level, stats, moves and IVs of the opponent', () => {
    const herd = trailResidents();
    let fights = 0,
      own = 0,
      differ = 0;
    const biomes = new Set();
    for (const e of herd)
      for (let appearance = 0; appearance < 10; appearance++) {
        const g = ready(appearance % 3 ? 2 + ((appearance * 7) % 30) : 2);
        if (appearance === 4) g.flags.route2Scouted = false; // the first Route 2 fight is a set one
        const watch = approachWatch(),
          at = { x: e.x, z: e.z + 1.5 },
          facts = watch.step({ state: g, herd: [e], player: at, time: e.hidden, offered: e });
        expect(facts).not.toBeNull();
        // Asked again on the next frames: the same object, nothing made again.
        expect(watch.step({ state: g, herd: [e], player: at, time: e.hidden, offered: e })).toBe(facts);
        // The card is the rules' own preview of this individual, and the fight then gives it.
        const preview = wildPreview(g, e.biome, e.species, wildRoll(e)),
          previewed = individualValues(preview);
        expect(facts.level).toBe(preview.level);
        expect(facts.stats.map((s) => s.value)).toEqual(stats(preview));
        expect(facts.moves.map((m) => m.move)).toEqual(preview.moves.map((m) => m.name));
        expect(facts.stats.map((s) => s.iv)).toEqual(
          facts.stats.map((s) => (previewed.neutral ? null : previewed.ivs[s.stat])),
        );
        const r = encounter(g, e.biome, () => wildRoll(e), e.species, e.temperament);
        expect(r.started).toBe(true);
        const foe = g.battle.enemy;
        expect(facts.species).toBe(foe.species);
        expect(facts.level).toBe(foe.level);
        expect(facts.stats.map((s) => s.stat)).toEqual(['hp', 'attack', 'defense', 'special', 'speed']);
        expect(facts.stats.map((s) => s.value)).toEqual(stats(foe));
        expect(facts.moves.map((m) => m.move)).toEqual(foe.moves.map((m) => m.name));
        expect(facts.moves.map((m) => m.type)).toEqual(foe.moves.map((m) => m.type));
        expect(facts.moves.length).toBeLessThanOrEqual(4);
        expect(facts.types).toEqual(foe.types);
        expect(facts.temperament).toBe(foe.temperament);
        expect(temperaments).toContain(facts.temperament);
        // The IVs it will keep when caught; none for the set fight.
        const values = individualValues(foe);
        expect(facts.stats.map((s) => s.iv)).toEqual(
          facts.stats.map((s) => (values.neutral ? null : values.ivs[s.stat])),
        );
        // Its own EVs: none, as the opponent has none.
        expect(Object.values(values.evs)).toEqual([0, 0, 0, 0, 0]);
        expect(facts.evs).toBe(0);
        if (!values.neutral) own++;
        if (String(stats(foe)) !== String(stats(createMonster(foe.species, foe.level)))) differ++;
        expect(facts.catchPercent).toBe(Math.round(catchChance(foe) * 100));
        expect(facts.tier).toBe(auraTier(foe.level, Math.max(...g.party.map((m) => m.level))));
        expect(facts.gap).toBe(foe.level - Math.max(...g.party.map((m) => m.level)));
        e.hidden = 38 + appearance * 61.5; // out of sight; the one that comes back draws again
        biomes.add(e.biome);
        fights++;
      }
    expect(fights).toBe(herd.length * 10);
    expect(fights).toBeGreaterThan(700);
    expect(biomes.size).toBeGreaterThanOrEqual(10);
    expect(own).toBeGreaterThan(fights * 0.9);
    expect(differ).toBeGreaterThan(fights / 4); // an individual is not simply its species and level
  });

  test('the first Route 2 fight, a sleeper and a shrine are set encounters: the card shows them as they are fought', () => {
    const mankey = trailResidents().find((e) => e.species === 'Mankey' && e.biome === 'route2'),
      first = ready(5);
    first.flags.route2Scouted = false;
    const watch = approachWatch(),
      step = (state) => watch.step({ state, herd: [mankey], player: { x: mankey.x, z: mankey.z + 1 }, time: 0, offered: mankey });
    const set = step(first);
    expect(set.level).toBe(7);
    expect(set.stats.every((s) => s.iv === null)).toBe(true);
    // Once that fight is over the same individual is itself again, and the card says so.
    first.flags.route2Scouted = true;
    const own = step(first);
    expect(own).not.toBe(set);
    expect(own.stats.some((s) => s.iv !== null)).toBe(true);
    expect(own.level).toBe(wildPreview(first, 'route2', 'Mankey', wildRoll(mankey)).level);

    const sleeper = people.find((p) => p.sleepFlag),
      g = ready(34);
    Object.assign(g.player, { x: sleeper.x + 1, z: sleeper.z });
    g.flags.flute = true;
    const asleep = approachWatch().step({
      state: g,
      herd: [],
      player: g.player,
      time: 0,
      offered: approachOffer(g, { kind: 'person', v: sleeper }),
    });
    expect(asleep).toMatchObject({ species: sleeperSpecies, level: sleeperLevel, doing: 'asleep', temperament: null });
    expect(fieldFlute(g).started).toBe(true);
    expect(asleep.stats.map((s) => s.value)).toEqual(stats(g.battle.enemy));
    expect(asleep.moves.map((m) => m.move)).toEqual(g.battle.enemy.moves.map((m) => m.name));
    expect(asleep.stats.every((s) => s.iv === null)).toBe(true);

    const shrine = sites.find((s) => s.species && s.id !== 'legendary-mewtwo'),
      h = ready(45);
    h.badges = [shrine.requires];
    h.flags.champion = true;
    const called = approachWatch().step({
      state: h,
      herd: [],
      player: h.player,
      time: 0,
      offered: approachOffer(h, { kind: 'site', v: shrine }),
    });
    expect(called).toMatchObject({ species: shrine.species, level: shrine.level, doing: 'shrine', catchPercent: 8 });
    const use = useSite(h, fieldBook(), shrine);
    interact(h, use.interactionId);
    expect(h.battle.enemy.species).toBe(shrine.species);
    expect(called.stats.map((s) => s.value)).toEqual(stats(h.battle.enemy));
    expect(called.moves.map((m) => m.move)).toEqual(h.battle.enemy.moves.map((m) => m.name));
  });

  test('the experience and the EVs the card promises are what beating it gives the one sent out', () => {
    const herd = trailResidents();
    let wins = 0;
    for (const e of herd.slice(0, 24)) {
      const g = ready(70);
      g.party = [createMonster('Mewtwo', 70), createMonster('Pikachu', 99)]; // the first that can stand fights
      const facts = approachWatch().step({ state: g, herd: [e], player: { x: e.x, z: e.z + 1 }, time: e.hidden, offered: e });
      expect(facts.lead).toBe('Mewtwo');
      expect(facts.stats.map((s) => s.mine)).toEqual([g.party[0].maxHp, g.party[0].attack, g.party[0].defense, g.party[0].special, g.party[0].speed]);
      encounter(g, e.biome, () => wildRoll(e), e.species, e.temperament);
      const foe = g.battle.enemy.species;
      let r;
      for (let turn = 0; turn < 12 && g.battle; turn++) r = battleAction(g, { type: 'move', index: 0 }, () => 0.5, { expShare: false });
      if (r.outcome !== 'won') continue;
      wins++;
      expect(g.party[0].level).toBe(70);
      expect(g.party[0].xp).toBe(facts.xp);
      const gained = individualValues(g.party[0]).evs,
        base = baseStats(foe);
      for (const s of facts.stats) {
        expect(s.gives).toBe(base[s.stat]);
        expect(gained[s.stat]).toBe(s.gives);
      }
    }
    expect(wins).toBeGreaterThan(15);
    // A party that cannot stand has no bars to compare with and nothing to gain.
    const down = ready(12);
    down.party[0].hp = 0;
    const none = approachFacts(down, { id: 'x', mon: createMonster('Pidgey', 4) });
    expect(none.lead).toBeNull();
    expect(none.xp).toBeNull();
    expect(none.stats.every((s) => s.mine === null)).toBe(true);
    const top = ready(100);
    expect(approachFacts(top, { id: 'x', mon: createMonster('Pidgey', 4) }).xp).toBeNull();
    expect(approachFacts(top, { id: 'x', mon: null })).toBeNull();
    expect(monsterOf(top, wild('Pidgey', 'Calm', 0, 0, { biome: 'nowhere' }))).toBeNull();
  });

  test('owned, seen and not yet recorded, as the Sloppydex counts them', () => {
    const g = ready(9),
      mark = (species) => approachFacts(g, { id: species, mon: createMonster(species, 5) }).mark;
    g.dex = { seen: ['Pikachu', 'Pidgey', 'Rattata'], caught: ['Pikachu', 'Rattata'] };
    g.box = [createMonster('Oddish', 8)];
    expect(mark('Pikachu')).toBe('owned');
    expect(mark('Rattata')).toBe('owned');
    expect(mark('Oddish')).toBe('owned'); // in storage, though the list was never told
    expect(mark('Pidgey')).toBe('seen');
    expect(mark('Mankey')).toBe('new');
    // Meeting it records it; catching it owns it. The card of the next one follows.
    encounter(g, 'route2', () => 0.5, 'Mankey', 'Bold');
    expect(mark('Mankey')).toBe('seen');
    const watch = approachWatch(),
      e = wild('Mankey', 'Bold', 0, -2, { biome: 'route2' }),
      before = watch.step({ state: g, herd: [e], player, time: 0, offered: e });
    g.battle = null;
    g.dex.caught.push('Mankey');
    const after = watch.step({ state: g, herd: [e], player, time: 0, offered: e });
    expect([before.mark, after.mark]).toEqual(['seen', 'owned']);
    expect(after.id).toBe(before.id);
    expect(after.figures).not.toBe(before.figures);
  });
});

/** The game's interface in the field, with a count of everything written to its document. */
function fieldInterface() {
  const p = makePage();
  undo.push(p.install());
  const sent = [],
    ui = createUI(p.root, (a, v) => sent.push([a, v]), {}),
    state = ready(5);
  ui.play();
  ui.sync(state, {});
  const card = p.root.querySelector('.pk-approach'),
    say = p.root.querySelector('.pk-approach-say'),
    proto = Object.getPrototypeOf(card),
    writes = { card: 0, say: 0, all: 0 },
    restore = [];
  for (const method of ['setAttribute', 'removeAttribute', 'append', 'replaceChildren', 'remove', 'replaceWith']) {
    const real = proto[method];
    proto[method] = function (...a) {
      if (p.root.contains(this)) writes.all++;
      if (card.contains(this)) writes.card++;
      if (this === say) writes.say++;
      return real.apply(this, a);
    };
    restore.push(() => (proto[method] = real));
  }
  undo.push(() => restore.forEach((f) => f()));
  return { p, ui, state, card, say, sent, writes };
}
const IVS = { attack: 3, defense: 15, speed: 0, special: 9 };
/** Facts for a monster of this species and level, with IVs of its own unless it is a set one. */
const factsOf = (state, species, level, o = {}) =>
  approachFacts(state, {
    id: o.id ?? `${species}:${level}`,
    mon: createMonster(species, level, false, o.set ? null : { ivs: IVS }),
    temperament: o.temperament === undefined ? 'Bold' : o.temperament,
    doing: o.doing ?? 'chase',
  });
const textOf = (el) => el.textContent.replace(/\s+/g, ' ').trim();

describe('the card in the interface', () => {
  test('what it shows: name, number, mark, level and gap, types, five figures with IV and EV, moves, what it is doing, the odds', () => {
    const { ui, state, card } = fieldInterface(),
      facts = factsOf(state, 'Bulbasaur', 17);
    ui.approach(facts, { side: 'left', time: 0 });
    expect(card.classList.contains('on')).toBe(true);
    expect(card.getAttribute('aria-hidden')).toBe('false');
    expect(card.classList.contains('pk-box')).toBe(true); // the double border of every window
    expect(textOf(card.querySelector('.pk-approach-name strong'))).toBe(N.speciesName('Bulbasaur'));
    expect(textOf(card.querySelector('.pk-approach-rank small'))).toBe('No. 001');
    expect(textOf(card.querySelector('.pk-level'))).toBe('Lv. 17');
    expect(textOf(card.querySelector('.pk-approach-gap > span'))).toBe('12 above your best');
    expect(textOf(card.querySelector('.pk-approach-gap > b'))).toBe('+12');
    expect(card.querySelectorAll('.pk-approach-aura > i').length).toBe(1); // more than 10 above: the first tier
    expect(card.querySelectorAll('.fu-type').map(textOf)).toEqual([N.typeName('grass'), N.typeName('poison')]);
    const mon = createMonster('Bulbasaur', 17, false, { ivs: IVS }),
      rows = card.querySelectorAll('.pk-approach-stats > div');
    expect(rows.map((r) => textOf(r.querySelector('dt > span')))).toEqual(['HP', 'Attack', 'Defense', 'Special', 'Speed']);
    expect(rows.map((r) => textOf(r.querySelector('dt > abbr')))).toEqual(['HP', 'ATK', 'DEF', 'SPC', 'SPD']);
    expect(rows.map((r) => Number(textOf(r.querySelector('dd'))))).toEqual([mon.maxHp, mon.attack, mon.defense, mon.special, mon.speed]);
    // HP's IV is made of the low bits of the others: 3, 15, 0, 9 give 8 + 4 + 0 + 1.
    expect(rows.map((r) => textOf(r.querySelector('.pk-approach-iv')))).toEqual(['IV 13', 'IV 3', 'IV 15', 'IV 9', 'IV 0']);
    expect(rows.map((r) => textOf(r.querySelector('.pk-approach-ev')))).toEqual(
      ['hp', 'attack', 'defense', 'special', 'speed'].map((s) => `EV for beating it +${baseStats('Bulbasaur')[s]}`),
    );
    expect(card.querySelectorAll('.pk-approach-heads > abbr').map(textOf)).toEqual([N.term('iv'), N.term('ev')]);
    // A wild one's own EVs are all 0: no row of zeros, one line that says so and what the + is.
    expect(facts.evs).toBe(0);
    expect(textOf(card.querySelector('.pk-approach-note'))).toBe(`Untrained: ${N.term('ev')} 0. The + is what beating it gives.`);
    expect(textOf(card.querySelector('.pk-approach-note > b'))).toBe(`Untrained: ${N.term('ev')} 0.`);
    expect(textOf(card.querySelector('.pk-approach-key'))).toBe(`Your ${N.speciesName('Pikachu')}`);
    // One scale for all the bars: the largest figure is the whole bar, and the notch is the player's.
    const top = Math.max(mon.maxHp, mon.attack, mon.defense, mon.special, mon.speed, ...['maxHp', 'attack', 'defense', 'special', 'speed'].map((k) => state.party[0][k]));
    expect(rows[0].querySelector('.pk-approach-bar > i').getAttribute('style')).toBe(`width:${((100 * mon.maxHp) / top).toFixed(1)}%`);
    expect(rows[1].querySelector('.pk-approach-bar > b').getAttribute('style')).toBe(`left:${((100 * state.party[0].attack) / top).toFixed(1)}%`);
    expect(rows.every((r) => r.classList.contains('over'))).toBe(true); // every figure beats a level 5 partner
    expect(card.querySelectorAll('.pk-approach-moves li span').map(textOf)).toEqual(mon.moves.map((m) => N.moveName(m.name)));
    expect(card.querySelectorAll('.pk-approach-movetype').map((n) => n.getAttribute('title'))).toEqual(mon.moves.map((m) => N.typeName(m.type)));
    expect(textOf(card.querySelector('.pk-approach-mood'))).toBe(`${N.temperamentName('Bold')}. It is charging you.`);
    expect(card.querySelectorAll('.pk-approach-odds span').map(textOf)).toEqual(['Catch 49%', `EXP +${facts.xp}`]);
    expect(textOf(card.querySelector('.pk-approach-lid small'))).toBe(`Wild ${N.term('sloppymon')}`);
    // A set encounter has no IVs of its own: a dash, read out as unknown. No temperament either.
    ui.approach(factsOf(state, 'Snorlax', 30, { set: true, temperament: null, doing: 'asleep' }), { time: 1 });
    expect(card.querySelectorAll('.pk-approach-iv span[aria-label]').map((n) => n.getAttribute('aria-label'))).toEqual(Array(5).fill('Unknown'));
    expect(textOf(card.querySelector('.pk-approach-mood'))).toBe('Fast asleep. It will not wake by itself.');
    expect(card.querySelector('.pk-approach-note')).not.toBeNull(); // a set one is untrained too
    expect(card.querySelectorAll('.pk-approach-aura > i').length).toBe(2);
    expect(textOf(card.querySelector('.pk-approach-odds span'))).toBe('Catch 20%');
    // Below the party's best, level with it, and three tiers above it.
    state.party = [createMonster('Pikachu', 30)];
    ui.approach(factsOf(state, 'Pidgey', 4), { time: 2 });
    expect(textOf(card.querySelector('.pk-approach-gap'))).toBe('-2626 below your best');
    expect(card.querySelector('.pk-approach-aura')).toBeNull();
    expect(card.querySelectorAll('.over').length).toBe(0);
    ui.approach(factsOf(state, 'Pidgey', 30), { time: 3 });
    expect(textOf(card.querySelector('.pk-approach-gap > span'))).toBe('Level with your best');
    state.party = [createMonster('Pikachu', 2)];
    ui.approach(factsOf(state, 'Dragonite', 34), { time: 4 });
    expect(card.querySelectorAll('.pk-approach-aura > i').length).toBe(3);
  });

  test('every line a wild one can be doing, with its temperament in front', () => {
    const lines = {
      alert: 'It has spotted you.',
      chase: 'It is charging you.',
      follow: 'It is coming over for a look.',
      watch: 'It is watching you.',
      flee: 'It is backing away.',
      return: 'It is heading home.',
      roam: 'It is minding its own business.',
    };
    for (const temperament of temperaments)
      for (const [doing, line] of Object.entries(lines))
        expect(doingLine(doing, temperament)).toBe(`${N.temperamentName(temperament)}. ${line}`);
    expect(doingLine('chase', null)).toBe('It is keeping to itself.');
    expect(doingLine('shrine', null)).toBe('It answers a call at this shrine.');
    for (const message of Object.values(uiCopy.approach)) expect(message).not.toMatch(/—/);
  });

  test('owned, seen and new each have their mark, and a name is whatever the names catalog says today', () => {
    const { ui, state, card } = fieldInterface();
    state.dex = { seen: ['Pikachu', 'Pidgey'], caught: ['Pikachu'] };
    const mark = () => card.querySelector('.pk-approach-mark');
    ui.approach(factsOf(state, 'Pikachu', 6), { time: 0 });
    expect(mark().querySelector('svg.pk-ball')).not.toBeNull(); // the small ball of the Sloppydex list
    expect(textOf(mark())).toBe('Owned');
    ui.approach(factsOf(state, 'Pidgey', 6), { time: 1 });
    expect(mark().querySelector('.pk-seen-dot')).not.toBeNull();
    expect(mark().querySelector('svg')).toBeNull();
    expect(textOf(mark())).toBe('Seen');
    ui.approach(factsOf(state, 'Kakuna', 6), { time: 2 });
    expect(mark().querySelector('.pk-approach-new')).not.toBeNull();
    expect(textOf(mark())).toBe('Not recorded');
    // Renamed in the catalog, the card follows; nothing was keyed on a name.
    const long = 'Substitute Teacher Of The Year',
      facts = factsOf(state, 'Kakuna', 30, { id: 'renamed' }),
      move = facts.moves[0].move,
      back = overrideCopy({
        [`names:${N.SPECIES_KEYS.Kakuna}`]: long,
        [`names:${N.MOVE_KEYS[move]}`]: 'An Extremely Long Name For A Move',
        [`names:${N.TEMPERAMENT_KEYS.Bold}`]: 'Insufferable',
        [`names:${N.TYPE_KEYS.bug}`]: 'Creepy-Crawly',
      });
    try {
      ui.approach(facts, { time: 3 });
      expect(textOf(card.querySelector('.pk-approach-name strong'))).toBe(long);
      expect(textOf(card.querySelector('.pk-approach-moves li span'))).toBe('An Extremely Long Name For A Move');
      expect(textOf(card.querySelector('.pk-approach-mood'))).toBe('Insufferable. It is charging you.');
      expect(textOf(card.querySelector('.fu-type'))).toBe('Creepy-Crawly');
      expect(approachSummary(facts)).toContain(`Wild ${long}, level 30, Creepy-Crawly`);
    } finally {
      back();
    }
    expect(approachMarkup(facts)).toContain(`<strong>${N.speciesName('Kakuna')}</strong>`);
  });

  test('a long name goes on to another line: nothing on the card is cut, clipped or held to one line', () => {
    const css = read('src/ui/approach-card.css'),
      rule = (selector) => {
        const at = css.indexOf(`\n${selector} {`);
        expect(at, selector).toBeGreaterThan(-1);
        return css.slice(at, css.indexOf('}', at));
      };
    for (const selector of ['.gb-ui .pk-approach-name strong', '.gb-ui .pk-approach-moves span', '.gb-ui .pk-approach-mood', '.gb-ui .pk-approach-key', '.gb-ui .pk-approach-note']) {
      expect(rule(selector), selector).toContain('overflow-wrap: anywhere');
      expect(rule(selector), selector).not.toMatch(/nowrap|ellipsis|overflow: hidden|max-height|line-clamp/);
    }
    expect(css).not.toMatch(/text-overflow|line-clamp/);
    // The card has a width and no height: it grows downwards with what is on it.
    const box = rule('.gb-ui .pk-approach');
    expect(box).toMatch(/\bwidth: /);
    expect(box).not.toMatch(/\bheight: |overflow/);
    expect(rule('.gb-ui .pk-approach-moves li')).toContain('min-width: 0');
  });

  test('a display, not a dialog: nothing in it can be focused or pressed, and the game keeps every key and tap', () => {
    const { p, ui, state, card, sent } = fieldInterface(),
      before = p.doc.activeElement;
    ui.prompt('Encounter');
    ui.approach(factsOf(state, 'Mankey', 9), { time: 0 });
    expect(card.querySelectorAll('button, a, input, select, textarea, dialog, [tabindex], [data-fu], [contenteditable], [role=button], [role=dialog]')).toEqual([]);
    for (const attr of ['tabindex', 'role', 'aria-modal', 'inert', 'data-fu']) expect(card.hasAttribute(attr), attr).toBe(false);
    expect(card.localName).toBe('aside');
    expect(card.tabIndex).toBe(-1);
    card.focus();
    expect(p.doc.activeElement).toBe(before); // it cannot take the focus, and showing it moved none
    expect(ui.isModal()).toBe(false);
    expect(p.game.querySelector('#world').hasAttribute('inert')).toBe(false);
    expect(p.root.querySelector('.pk-field').hasAttribute('inert')).toBe(false);
    // The A prompt and the touch buttons are still there to be pressed, and still send what they sent.
    expect(p.tap(p.root.querySelector('.fu-prompt'))).toBe(true);
    expect(p.tap(p.root.querySelector('.pk-thumb-buttons [data-fu=interact]'))).toBe(true);
    expect(sent.filter(([a]) => a === 'interact').length).toBe(2);
    // A tap on the card itself is a tap on nothing: it has no listener and sends nothing.
    const n = sent.length;
    card.click();
    card.querySelector('strong').click();
    expect(sent.length).toBe(n);
    // The MENU button still opens the Start menu, and the card is down behind it.
    expect(p.tap(p.root.querySelector('.pk-field-open button'))).toBe(true);
    expect(p.root.querySelector('.pk-start').hidden).toBe(false);
    expect(card.classList.contains('on')).toBe(false);
    // The style sheet lets every pointer through and has no control to take it away.
    const css = read('src/ui/approach-card.css');
    expect(css).toMatch(/\.gb-ui \.pk-approach \{[^}]*pointer-events: none/);
    expect(css).not.toMatch(/pointer-events: (auto|all)/);
    expect(read('src/ui/approach-card.js')).not.toMatch(/addEventListener|onclick|<button|tabindex|dismiss|close/i);
  });

  test('down with the field interface: the title screen, a menu, a text window, a fight, photo mode; up again after', () => {
    const { p, ui, state, card } = fieldInterface(),
      facts = factsOf(state, 'Mankey', 9),
      up = () => card.classList.contains('on'),
      show = () => ui.approach(facts, { time: 0 }); // as src/main.js would on the next frame
    show();
    expect(up()).toBe(true);
    const cases = {
      'the Start menu': [() => p.key('Enter'), () => p.key('Escape')],
      'a page of the menu': [() => ui.panel('party', state), () => ui.close()],
      'a text window': [() => ui.dialogue('Sign', 'North.'), () => ui.close()],
      'a counter prompt': [() => ui.service({ key: 'k', name: 'Clerk', text: 'Yes?', choices: [{ id: 'a', label: 'A' }] }), () => ui.service(null)],
      'photo mode': [() => ui.photo(true), () => ui.photo(false)],
      'a fight': [
        () => {
          encounter(state, 'route1', () => 0.5, 'Pidgey');
          ui.battle(state, 'A wild one appeared.');
        },
        () => {
          state.battle = null;
          ui.battle(null);
        },
      ],
      'the title screen': [() => ui.title(true), () => (ui.play(), ui.sync(state, {}))],
      // The two scenes that take the screen: neither shares it with the card.
      'an evolution scene': [() => ui.scene({ key: 'e', name: 'Caterpie', text: 'No. 010', ready: false }), () => ui.scene(null)],
      'the battle entrance slate': [() => ui.curtain(p.doc.createElement('div')), () => ui.curtain(null)],
    };
    for (const [name, [enter, leave]] of Object.entries(cases)) {
      enter();
      expect(up(), name).toBe(false); // taken down with the field, before any frame asked
      expect(card.getAttribute('aria-hidden'), name).toBe('true');
      expect(card.closest('[hidden]'), name).not.toBeNull();
      show();
      expect(up(), `${name}: asked for while it is open`).toBe(false);
      leave();
      expect(up(), `${name}: not until it is asked for again`).toBe(false);
      show();
      expect(up(), `${name}: back in the field`).toBe(true);
      expect(card.closest('[hidden]'), name).toBeNull();
    }
    ui.approach(null);
    expect(up()).toBe(false);
  });

  test('written once for an individual: a frame on which nothing changed writes nothing', () => {
    const { ui, state, card, writes } = fieldInterface(),
      watch = approachWatch(),
      e = comer('Bold', 0, -6.2),
      herd = [e],
      me = { x: 0, z: 0 },
      doings = [];
    let t = 0,
      sideAsked = 0,
      quiet = 0,
      frames = 0;
    const side = () => (sideAsked++, 'right');
    for (let i = 0; i < 372; i++) {
      t += FRAME;
      advanceWildlife(herd, me, FRAME, t, open);
      const before = writes.all,
        facts = watch.step({ state, herd, player: me, time: t });
      ui.approach(facts, { side, time: t });
      frames++;
      if (writes.all === before) quiet++;
      else doings.push([facts?.doing ?? null, writes.all - before]);
    }
    // 372 frames of one individual: written when it came up and when what it was doing changed.
    expect(doings.map(([doing]) => doing)).toEqual(['alert', 'chase', 'return']);
    expect(frames - quiet).toBe(3);
    expect(sideAsked).toBe(1); // the side is chosen once, when it takes the card
    expect(card.dataset.side).toBe('right');
    expect(writes.say).toBeGreaterThan(0);
    // A change of what it is doing rewrites that one line and nothing else.
    const stats = card.querySelector('.pk-approach-stats'),
      name = card.querySelector('.pk-approach-name strong'),
      at = writes.card,
      said = writes.say,
      facts = watch.step({ state, herd, player: me, time: t });
    e.behavior = 'watch';
    const next = watch.step({ state, herd, player: me, time: t, offered: e });
    expect(next).not.toBe(facts);
    expect(next.figures).toBe(facts.figures);
    ui.approach(next, { side, time: t });
    expect(card.querySelector('.pk-approach-stats')).toBe(stats);
    expect(card.querySelector('.pk-approach-name strong')).toBe(name);
    expect(textOf(card.querySelector('.pk-approach-mood'))).toBe(`${N.temperamentName('Bold')}. It is watching you.`);
    expect(writes.card - at).toBeLessThanOrEqual(3); // the old text out, the new text in
    expect(writes.say).toBe(said);
    // The same facts a thousand times more: nothing.
    const all = writes.all;
    for (let i = 0; i < 1000; i++) ui.approach(next, { side, time: t + i * FRAME });
    expect(writes.all).toBe(all);
    // Down, and asked to be down a thousand times: one write for the class, one for the label.
    ui.approach(null, { time: t + 20 });
    const down = writes.all;
    expect(down - all).toBe(2);
    for (let i = 0; i < 1000; i++) ui.approach(null, { time: t + 20 });
    expect(writes.all).toBe(down);
    expect(read('src/ui/approach-card.js')).not.toMatch(/getBoundingClientRect|offset(Width|Height)|clientHeight|getComputedStyle|requestAnimationFrame/);
  });

  test('announced politely, once for each individual', () => {
    const { ui, state, card, say, writes } = fieldInterface(),
      a = factsOf(state, 'Mankey', 9, { id: 'a' }),
      b = factsOf(state, 'Pidgey', 4, { id: 'b', temperament: 'Curious', doing: 'follow' });
    expect(say.getAttribute('aria-live')).toBe('polite');
    expect(say.getAttribute('aria-atomic')).toBe('true');
    expect(say.classList.contains('pk-sr')).toBe(true);
    expect(card.contains(say)).toBe(false); // the card itself is not a live region
    expect(card.hasAttribute('aria-live')).toBe(false);
    expect(card.getAttribute('aria-label')).toBe(`Wild ${N.term('sloppymon')} at hand`);
    expect(say.textContent).toBe('');
    ui.approach(a, { time: 10 });
    const first = say.textContent,
      mon = createMonster('Mankey', 9, false, { ivs: IVS });
    expect(first).toBe(
      `Wild ${N.speciesName('Mankey')}, level 9, ${N.typeName('fighting')}. HP ${mon.maxHp}, Attack ${mon.attack}, Defense ${mon.defense}, Special ${mon.special}, Speed ${mon.speed}. Moves: ${mon.moves.map((m) => N.moveName(m.name)).join(', ')}. ${N.temperamentName('Bold')}. It is charging you.`,
    );
    const once = writes.say;
    // What it is doing changes, the party changes, the frames go by: not said again.
    ui.approach({ ...a, doing: 'return' }, { time: 11 });
    ui.approach({ ...a, doing: 'return', figures: a.figures + ' ' }, { time: 12 });
    for (let i = 0; i < 100; i++) ui.approach(a, { time: 12 + i * FRAME });
    expect(writes.say).toBe(once);
    // Down for a moment and up again (a menu, a step out of reach and back): not said again.
    ui.approach(null, { time: 14 });
    ui.approach(a, { time: 14.5 });
    ui.panel('party', state);
    ui.close();
    ui.approach(a, { time: 14.5 }); // the field clock stood still while the menu was open
    expect(writes.say).toBe(once);
    // Another takes the card: that one is said, and the stamp plays again for it.
    const beat = card.dataset.beat;
    ui.approach(b, { time: 15 });
    expect(say.textContent).toContain(`Wild ${N.speciesName('Pidgey')}, level 4`);
    expect(say.textContent).toContain(`${N.temperamentName('Curious')}. It is coming over for a look.`);
    expect(card.dataset.beat).not.toBe(beat);
    // The first takes it back: the card is about that one again, and says so.
    ui.approach(a, { time: 15.5 });
    expect(card.dataset.beat).toBe(beat);
    expect(say.textContent).toBe(first);
    // Gone for a good while and back: said again.
    ui.approach(null, { time: 16 });
    const n = writes.say;
    ui.approach(a, { time: 16 + APPROACH_QUIET - 0.1 });
    expect(writes.say).toBe(n);
    ui.approach(null, { time: 30 });
    ui.approach(a, { time: 30 + APPROACH_QUIET });
    expect(writes.say).toBeGreaterThan(n);
    expect(say.textContent).toBe(first);
  });

  test('it comes and goes in full motion, in the four shades, with no setting, no skip and no layout of its own', () => {
    const css = read('src/ui/approach-card.css'),
      js = read('src/ui/approach-card.js') + read('src/approach.js');
    expect(css).toMatch(/@keyframes pk-approach-a/);
    expect(css).toMatch(/@keyframes pk-approach-b/);
    expect(css).toMatch(/\.gb-ui \.pk-approach\.on\[data-beat='0'\] \{\s*animation: pk-approach-a/);
    expect(css).toMatch(/transition:\s*transform 0\.2s steps/);
    expect(css).not.toMatch(/prefers-reduced-motion|animation: none|transition: none/);
    expect(js).not.toMatch(/reduce|matchMedia|localStorage|preference/i);
    // The pad's optional P button stands above B: a card on that side keeps to the left of it.
    expect(css).toMatch(/\.gb-ui:has\(\.fu-touch-stream\) \.pk-approach\[data-side='right'\] \{\s*right: calc\(var\(--side\) \+ 52px\)/);
    expect(css).toMatch(/filter: url\(#sloppy-lcd\)/); // the four shades of every other window
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i); // no colour of its own: only the shell's inks
    // It is part of the field interface, beside the prompt and the pad.
    const { p } = fieldInterface(),
      field = p.root.querySelector('.pk-field');
    expect(p.root.classList.contains('gb-ui')).toBe(true);
    expect(field.querySelector('.pk-approach')).not.toBeNull();
    expect(field.querySelector('.pk-approach-say')).not.toBeNull();
    expect(read('src/interface.js')).toContain("import './ui/approach-card.css';");
  });
});
