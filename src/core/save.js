import { hideoutBlock } from './hideout.js';
import { oldTowerSquads, oldChannelerAwards } from '../story/tower-plan.js';
import {
  BADGES,
  BIOMES,
  GYMS,
  LEAGUE,
  LEGENDARIES,
  LEGEND_BY_SPECIES,
  legendaryUnlocked,
  SPECIES,
  TRAINER_ID,
  trainerFor,
} from './content.js';
import {
  VERSION,
  SPAWN,
  PARTY_LIMIT,
  LEARNING_LIMIT,
  clamp,
  createGame,
  createMonster,
  moveSlot,
  record,
  rest,
} from './state.js';
import { copyForm, freshStages, freshVol, shedBorrowed } from './battle.js';
import { MOVES } from './moves.js';
import { ghostId, rocketId, sleeperAt } from './lavender-sites.js';
import { validPalletParty } from '../story/pallet.js';
import { CARE_METRES_PER_XP, careCeiling } from './daycare.js';
import { displayName, speciesName } from '../locales/names/index.js';
import { copy } from '../locales/battle/index.js';
import { upgradeGame } from './save-migration.js';

export const serialize = (state) => JSON.stringify(state);
const object = (obj) => obj !== null && typeof obj === 'object' && !Array.isArray(obj);
const integer = (v, fallback, lo, hi) => (Number.isSafeInteger(v) ? clamp(v, lo, hi) : fallback);
const position = (p) =>
  object(p) && [p.x, p.z].every((n) => Number.isFinite(n) && Math.abs(n) <= 10000)
    ? { x: p.x, z: p.z }
    : { ...SPAWN };
const known = (id) => typeof id === 'string' && Object.hasOwn(SPECIES, id);
// `values`: 'all' keeps a saved individual's IVs and EVs (the player's own), 'ivs' only its IVs
// (a wild opponent has earned nothing), 'none' neither (an authored opponent is neutral). The
// numbers are checked and the stats are made from them again; no stat is read from a save.
function restoreMonster(raw, values = 'all') {
  if (
    !object(raw) ||
    !known(raw.species) ||
    !Number.isInteger(raw.level) ||
    raw.level < 1 ||
    raw.level > 100
  )
    return null;
  const mon = createMonster(
    raw.species,
    raw.level,
    raw.palletPartner === true,
    values === 'all'
      ? raw
      : { temperament: raw.temperament, ...(values === 'ivs' && { ivs: raw.ivs }) },
  );
  mon.hp = integer(raw.hp, mon.maxHp, 0, mon.maxHp);
  mon.xp = integer(raw.xp, 0, 0, Math.max(0, mon.xpNext - 1));
  mon.status = STATUSES.includes(raw.status) ? raw.status : null;
  mon.sleepTurns = mon.status === 'sleep' ? integer(raw.sleepTurns, 2, 1, 7) : 0;
  // A creature keeps the moves it was saved with; it is never given its species' list again.
  // A list that cannot be read (or a borrowed one: a copied form is restored with its fight)
  // falls back to what the species knows at that level.
  const saved = !object(raw.form) && savedMoves(raw.moves);
  if (saved) mon.moves = saved;
  else if (Array.isArray(raw.moves)) {
    const own = object(raw.form) && savedMoves(raw.form.moves);
    if (own) mon.moves = own;
    else
      for (const move of mon.moves) {
        const slot = raw.moves.slice(0, 4).find((m) => object(m) && m.name === move.name);
        if (slot) move.pp = integer(slot.pp, move.maxPp, 0, move.maxPp);
      }
  }
  // The moves it is waiting to learn (its trainer has not answered yet), in order.
  if (values === 'all' && Array.isArray(raw.learning)) {
    const seen = new Set(),
      waiting = raw.learning
        .slice(0, 32)
        .filter((id) => knownMove(id) && !seen.has(id) && seen.add(id))
        .slice(0, LEARNING_LIMIT);
    if (waiting.length) mon.learning = waiting;
  }
  return mon;
}
const STATUSES = ['sleep', 'paralysis', 'poison', 'burn', 'freeze'];
const knownMove = (id) => typeof id === 'string' && Object.hasOwn(MOVES, id) && id !== 'Struggle';
/**
 * The moves of a saved list that the rules still know, in order, each once, at most four, with
 * their PP; null when none is left. `cap` is a borrowed move's PP limit.
 */
function savedMoves(list, cap = null) {
  if (!Array.isArray(list)) return null;
  const seen = new Set(),
    kept = list.slice(0, 8).filter((m) => object(m) && knownMove(m.name) && !seen.has(m.name) && seen.add(m.name));
  if (!kept.length) return null;
  return kept.slice(0, 4).map((m) => {
    const slot = moveSlot(m.name),
      top = cap ?? slot.maxPp;
    return { ...slot, pp: integer(m.pp, top, 0, top), maxPp: top };
  });
}
function restoreForm(mon, raw) {
  const form = raw?.form;
  if (
    !object(form) ||
    !known(form.species) ||
    form.species === 'Ditto' ||
    !Number.isInteger(form.level) ||
    form.level < 1 ||
    form.level > 100
  )
    return;
  const own = mon.moves.map((m) => ({ name: m.name, pp: m.pp })),
    target = createMonster(form.species, form.level, false, {
      ivs: form.ivs,
      evs: form.evs,
      evsApplied: form.evs,
    });
  // The borrowed moves are the ones it was saved with; an older save names none it can keep.
  const borrowed = savedMoves(raw.moves, 5);
  if (borrowed) target.moves = borrowed;
  copyForm(mon, target, integer(form.pp, 0, 0, MOVES.Transform.maxPp), own);
  if (Array.isArray(raw.moves))
    for (const move of mon.moves) {
      const slot = raw.moves.slice(0, 4).find((m) => object(m) && m.name === move.name);
      if (slot) move.pp = integer(slot.pp, 5, 0, 5);
    }
}
function stages(raw) {
  const result = freshStages();
  if (object(raw))
    for (const stat of Object.keys(result)) result[stat] = integer(raw[stat], 0, -6, 6);
  return result;
}
const flag = (v) => v === true;
const moveId = (v) => (typeof v === 'string' && Object.hasOwn(MOVES, v) ? v : null);
/** A side's fight states, key by key: anything unreadable is the neutral value. */
function vol(raw, mon) {
  const result = freshVol();
  if (!object(raw)) return result;
  result.confused = integer(raw.confused, 0, 0, 5);
  result.seeded = flag(raw.seeded);
  result.toxic = mon.status === 'poison' ? integer(raw.toxic, 0, 0, 255) : 0;
  result.flinch = flag(raw.flinch);
  result.recharge = flag(raw.recharge);
  result.charging = MOVES[moveId(raw.charging)]?.charge ? raw.charging : null;
  result.away = !!result.charging && flag(raw.away);
  const lockMove = moveId(raw.lockMove);
  if (['thrash', 'trap', 'bide', 'rage'].includes(raw.lock) && lockMove) {
    result.lock = raw.lock;
    result.lockMove = lockMove;
    result.lockTurns = integer(raw.lockTurns, 0, 0, 5);
    result.lockDamage = integer(raw.lockDamage, 0, 0, 100000);
  }
  result.substitute = integer(raw.substitute, 0, 0, Math.floor(mon.maxHp / 4) + 1);
  result.reflect = flag(raw.reflect);
  result.lightScreen = flag(raw.lightScreen);
  result.mist = flag(raw.mist);
  result.focus = flag(raw.focus);
  result.disabled = mon.moves.some((m) => m.name === raw.disabled) ? raw.disabled : null;
  result.disabledTurns = result.disabled ? integer(raw.disabledTurns, 1, 1, 8) : 0;
  result.mimic = !mon.form && Number.isInteger(raw.mimic) && mon.moves[raw.mimic] ? raw.mimic : -1;
  if (result.mimic >= 0) {
    // The borrowed move has Mimic's own PP, not its own.
    const slot = mon.moves[result.mimic];
    slot.maxPp = MOVES.Mimic.maxPp;
    slot.pp = Math.min(slot.pp, slot.maxPp);
  }
  if (Array.isArray(raw.converted) && raw.converted.length && raw.converted.length <= 2 && raw.converted.every((t) => TYPES.has(t))) {
    result.converted = [...raw.converted];
    if (!mon.form) mon.types = [...raw.converted];
  }
  result.lastMove = moveId(raw.lastMove);
  result.hurt = integer(raw.hurt, 0, 0, 100000);
  result.hurtBy = result.hurt && TYPES.has(raw.hurtBy) ? raw.hurtBy : null;
  return result;
}
const TYPES = new Set(Object.values(SPECIES).flatMap((s) => s.types));
function restoreBattle(raw, state, rawParty) {
  if (!object(raw) || typeof raw.opponentId !== 'string' || !['wild', 'trainer'].includes(raw.kind))
    return null;
  // Only an ordinary wild one has IVs of its own. Trainers' teams and set encounters are neutral.
  const enemy = restoreMonster(raw.enemy, raw.opponentId === 'wild' && raw.kind === 'wild' ? 'ivs' : 'none');
  if (!enemy?.hp || !Array.isArray(raw.remaining) || raw.remaining.length > 5) return null;
  const remaining = raw.remaining.map((mon) => restoreMonster(mon, 'none'));
  if (remaining.some((mon) => !mon?.hp)) return null;
  const active = raw.active;
  if (!Number.isInteger(active) || !state.party[active]?.hp) return null;
  const id = raw.opponentId,
    isWild = raw.kind === 'wild';
  let trainer = null,
    total = 1,
    defeated = 0,
    biome = null;
  if (isWild) {
    if (remaining.length) return null;
    const sleeper = sleeperAt(id);
    if (sleeper) {
      // A v1 save may be partway through the old Lv.22 Route 16 encounter.
      if (!state.flags.flute || state.flags[sleeper.flag] || enemy.species !== 'Snorlax' ||
          !(enemy.level === 30 || (id === 'snorlax' && enemy.level === 22))) return null;
    } else if (id === ghostId) {
      if (state.flags.towerSpirit || enemy.species !== 'Marowak' || enemy.level !== 30) return null;
    } else if (Object.hasOwn(LEGENDARIES, id)) {
      const site = LEGENDARIES[id];
      if (
        !legendaryUnlocked(state, site) ||
        state.flags[site.flag] ||
        state.dex.caught.includes(site.species) ||
        site.species !== enemy.species ||
        site.level !== enemy.level ||
        site.biome !== raw.biome
      )
        return null;
      biome = site.biome;
    } else if (id === 'wild' && typeof raw.biome === 'string' && Object.hasOwn(BIOMES, raw.biome)) {
      biome = raw.biome;
      const field = BIOMES[biome];
      // A visible map actor may be a visitor outside the weighted grass pool; its level still belongs to the habitat.
      // The levels a habitat had before they were fitted to the stages still read back.
      if (
        Object.hasOwn(LEGEND_BY_SPECIES, enemy.species) ||
        enemy.level < Math.min(field.min, field.was?.[0] ?? field.min) ||
        enemy.level > Math.max(field.max, field.was?.[1] ?? field.max)
      )
        return null;
    } else return null;
  } else {
    const t = trainerFor(id, state.flags);
    if (!t || (!state.flags.dex && id !== 'blue') || (t.flag && state.flags[t.flag])) return null;
    if (hideoutBlock(state, id)) return null;
    if (id === rocketId && !state.flags.towerSpirit) return null;
    if (t.challenger && state.beaten.includes(id)) return null;
    if (t.badge && GYMS.find((g) => !state.badges.includes(g.badge))?.id !== id) return null;
    const step = LEAGUE.findIndex((entry) => entry.id === id);
    if (step >= 0 && (state.badges.length !== BADGES.length || step !== state.flags.leagueStep))
      return null;
    trainer = t.name;
    defeated = raw.defeated;
    if (!Number.isInteger(defeated) || defeated < 0) return null;
    const squad = [enemy, ...remaining];
    const match = [t.team, Object.hasOwn(oldTowerSquads,id) && oldTowerSquads[id]].find(team =>
      team && team.length === defeated + squad.length && squad.every((m,i) =>
        m.species === team[defeated+i][0] && m.level === team[defeated+i][1]));
    if (!match) return null;
    total = match.length; // A valid older fight keeps its actual order, HP, PP and turn.
    if (match !== t.team && Object.hasOwn(oldChannelerAwards,id)) trainer=oldChannelerAwards[id][0];
  }
  const participants = Array.isArray(raw.participants)
    ? [
        ...new Set(
          raw.participants
            .slice(0, PARTY_LIMIT)
            .filter((i) => Number.isInteger(i) && i >= 0 && i < state.party.length),
        ),
      ]
    : [];
  if (!participants.includes(active)) participants.push(active);
  const log = Array.isArray(raw.log)
    ? raw.log
        .slice(-24)
        .filter((s) => typeof s === 'string')
        .map((s) => s.slice(0, 500))
    : [];
  if (!log.length)
    log.push(
      trainer
        ? copy('save.trainerSentOut', {
            trainer: displayName(trainer),
            species: speciesName(enemy.species),
          })
        : copy('save.wildAppeared', { species: speciesName(enemy.species) }),
    );
  // Only a verified, live battle may restore a borrowed form. Boxed or out-of-battle Ditto are always themselves.
  restoreForm(state.party[active], rawParty[active]);
  restoreForm(enemy, raw.enemy);
  record(state.dex, enemy.species);
  return {
    kind: raw.kind,
    opponentId: id,
    trainer,
    biome,
    active,
    enemy,
    remaining,
    total,
    defeated,
    turn: integer(raw.turn, 0, 0, Number.MAX_SAFE_INTEGER),
    participants,
    playerStages: stages(raw.playerStages),
    enemyStages: stages(raw.enemyStages),
    playerVol: vol(raw.playerVol, state.party[active]),
    enemyVol: vol(raw.enemyVol, enemy),
    coins: integer(raw.coins, 0, 0, 1_000_000),
    log,
  };
}
/** An empty party is valid only in a whitelisted pre-gift Pallet stage. Damaged optional fields are rebuilt;
 * an invalid battle is discarded without rewards. Derived stats, move power, payouts and teams never come from a save.
 */
export function deserialize(raw) {
  if (typeof raw !== 'string' || !raw.length || raw.length > 16_000_000) return null;
  let data;
  try {
    data = upgradeGame(JSON.parse(raw)); // a version 1 save is read as version 2
  } catch {
    return null;
  }
  if (
    !object(data) ||
    data.version !== VERSION ||
    !Array.isArray(data.party) ||
    !validPalletParty(data) ||
    data.party.length > PARTY_LIMIT
  )
    return null;
  const party = data.party.map((mon) => restoreMonster(mon));
  // Don't silently shift battle-active indices or erase a teammate from a damaged party.
  if (party.some((mon) => !mon)) return null;
  const state = createGame();
  state.party = party;
  // Missing in older v1 saves. A corrupt occupant must not evaporate on the next autosave.
  if (data.dayCare != null) {
    const { mon: rawMon, startLevel, metres } = data.dayCare;
    const mon = restoreMonster(rawMon);
    if (!mon) return null;
    state.dayCare = {
      mon,
      startLevel:
        Number.isInteger(startLevel) && startLevel >= 1 && startLevel <= mon.level
          ? startLevel
          : mon.level,
      metres:
        mon.level < careCeiling(mon) &&
        Number.isFinite(metres) &&
        metres >= 0 &&
        metres < CARE_METRES_PER_XP
          ? metres
          : 0,
    };
  }
  state.box = Array.isArray(data.box)
    ? data.box.slice(0, 10000).map((mon) => restoreMonster(mon)).filter(Boolean)
    : [];
  state.player = { ...position(data.player), facing: 0 };
  if (object(data.player)) {
    for (const key of ['facing', 'yaw', 'heading', 'direction']) {
      const v = data.player[key];
      if (
        (Number.isFinite(v) && Math.abs(v) <= 1e6) ||
        (typeof v === 'string' && /^[a-z]{1,16}$/i.test(v))
      )
        state.player[key] = v;
    }
  }
  state.lastCenter = position(data.lastCenter);
  if (object(data.bag))
    for (const key of Object.keys(state.bag))
      state.bag[key] = integer(data.bag[key], state.bag[key], 0, Number.MAX_SAFE_INTEGER);
  state.money = integer(data.money, state.money, 0, Number.MAX_SAFE_INTEGER);
  const rawBadges = Array.isArray(data.badges) ? data.badges.slice(0, 32) : [];
  for (const badge of BADGES) {
    if (!rawBadges.includes(badge)) break;
    state.badges.push(badge);
  }
  if (object(data.flags))
    for (const key of Object.keys(state.flags)) {
      if (key !== 'leagueStep' && typeof data.flags[key] === 'boolean')
        state.flags[key] = data.flags[key];
    }
  if (data.flags?.pallet !== undefined) {
    state.flags.pallet = data.flags.pallet;
    for (const k of ['palletPotion', 'route22Lost']) if (data.flags[k] === true) state.flags[k] = true;
  }
  state.flags.leagueStep =
    state.badges.length === BADGES.length
      ? integer(data.flags?.leagueStep, 0, 0, LEAGUE.length)
      : 0;
  state.flags.champion = state.flags.leagueStep === LEAGUE.length;
  if (state.badges.length) state.flags.dex = true;
  if (state.flags.dex) state.flags.parcel = false;
  // The field item is a saved possession, never inferred from any battle win.
  // Wins over ordinary trainers. Their ids are kept even when a place that named one is gone.
  state.beaten = Array.isArray(data.beaten)
    ? [...new Set(data.beaten.filter((id) => typeof id === 'string' && TRAINER_ID.test(id)))].slice(
        0,
        1000,
      )
    : [];
  const names = (list) =>
    Array.isArray(list) ? [...new Set(list.slice(0, 500).filter(known))] : [];
  state.dex = { seen: names(data.dex?.seen), caught: names(data.dex?.caught) };
  for (const species of [
    ...state.dex.caught,
    ...state.party.map((m) => m.species),
    ...state.box.map((m) => m.species),
  ])
    record(state.dex, species, true);
  if (state.dayCare) record(state.dex, state.dayCare.mon.species, true);
  state.battle = restoreBattle(data.battle, state, data.party);
  // A fight that could not be kept leaves nothing borrowed behind: a mimicked move goes back.
  if (!state.battle && object(data.battle) && object(data.battle.playerVol)) {
    const mon = state.party[data.battle.active],
      slot = data.battle.playerVol.mimic;
    if (mon && Number.isInteger(slot) && mon.moves[slot] && !mon.moves.some((m) => m.name === 'Mimic'))
      shedBorrowed(mon, { ...freshVol(), mimic: slot });
  }
  if (state.party.length && !state.party.some((mon) => mon.hp > 0)) {
    rest(state);
    Object.assign(state.player, state.lastCenter);
  }
  return state;
}
