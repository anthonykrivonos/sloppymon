/** Optional Kanto fieldwork. North is −Z. The hints below describe the actual approach on the atlas.
 * Pass the same mutable `field` object (initially {}) to both calls. Save it beside the core game;
 * the core save reader intentionally discards unknown keys. querySite is read-only: `visible` controls
 * BOTH the prop and its interaction. `rot` turns local +Z toward the approach. Nothing changes a gym gate.
 * A shrine returns an encounter request, not a battle or a payout. Dispatch its interactionId through
 * core interact so that fleeing, capture, victory, blackout and mid-battle saves have one owner.
 */
import { LEGENDARIES, legendaryUnlocked } from './core/content.js';
import { createMonster, joinParty } from './core/state.js';
import { itemName, speciesName } from './locales/names/index.js';
import { copy } from './locales/story/index.js';
export { makeRelic } from './art/relics.js';

const point = (id, name, kind, x, z, rot, area, hint, extra = {}) =>
  Object.freeze({ id, name, kind, x, z, rot, area, hint, ...LEGENDARIES[id], ...extra });
export const sites = Object.freeze([
  point(
    'fossil-helix',
    'Helix Fossil',
    'helix',
    63.5,
    -90.4,
    -0.15,
    'Mt. Moon',
    copy('expeditions.fossilHelixHint'),
  ),
  point(
    'fossil-dome',
    'Dome Fossil',
    'dome',
    68.9,
    -89,
    -0.94,
    'Mt. Moon',
    copy('expeditions.fossilDomeHint'),
  ),
  point(
    'museum-grove',
    copy('expeditions.museumGroveName'),
    'brush',
    -5.1,
    -85.6,
    -1.88,
    'Pewter City',
    copy('expeditions.museumGroveHint'),
  ),
  point(
    'old-amber',
    'Old Amber',
    'amber',
    -4.9,
    -88.2,
    -2.0,
    'Pewter City',
    copy('expeditions.oldAmberHint'),
  ),
  point(
    'cinnabar-lab',
    copy('expeditions.cinnabarLabName'),
    'revival',
    -8.2,
    203.9,
    0.85,
    'Cinnabar Island',
    copy('expeditions.cinnabarLabHint'),
  ),
  point(
    'ss-ticket',
    copy('expeditions.ssTicketName'),
    'ledger',
    172,
    -112.7,
    -0.8,
    'Cerulean Cape',
    copy('expeditions.ssTicketHint'),
  ),
  point(
    'ss-anne-berth',
    copy('expeditions.ssAnneBerthName'),
    'berth',
    143,
    71.5,
    Math.PI,
    'Vermilion City',
    copy('expeditions.ssAnneBerthHint'),
  ),
  point(
    'ss-anne-captain',
    'S.S. Anne captain',
    'helm',
    143,
    77.4,
    Math.PI - 0.1,
    'Vermilion City',
    copy('expeditions.ssAnneCaptainHint'),
  ),
  point(
    'silph-scope',
    copy('expeditions.gameCornerNoticeName'), // Keep the v1 outdoor discovery ID, not its obsolete item award.
    'poster',
    83,
    -3.55,
    -0.95,
    'Celadon City',
    copy('expeditions.gameCornerNoticeHint'),
  ),
  point(
    'tower-bell',
    copy('expeditions.towerBellName'),
    'bell',
    224,
    -13.8,
    -0.45,
    'Lavender Town',
    copy('expeditions.towerBellHint'),
  ),
  point(
    'mr-fuji', // Keep the old discovery ID, not the outdoor giver or its model.
    copy('expeditions.lavenderGardenName'),
    'fuji',
    219.3,
    -6.35,
    -1.0,
    'Lavender Town',
    copy('expeditions.lavenderGardenHint'),
  ),
  point(
    'legendary-zapdos',
    copy('expeditions.legendaryZapdosName'),
    'conductor',
    199.5,
    -40.8,
    -1.85,
    'Power Plant',
    copy('expeditions.legendaryZapdosHint'),
    {
      sign: copy('expeditions.legendaryZapdosSign'),
      call: copy('expeditions.legendaryZapdosCall'),
    },
  ),
  point(
    'legendary-articuno',
    copy('expeditions.legendaryArticunoName'),
    'icewing',
    38.5,
    178.5,
    0.45,
    'Seafoam Islands',
    copy('expeditions.legendaryArticunoHint'),
    {
      sign: copy('expeditions.legendaryArticunoSign'),
      call: copy('expeditions.legendaryArticunoCall'),
    },
  ),
  point(
    'legendary-moltres',
    copy('expeditions.legendaryMoltresName'),
    'brazier',
    -93.5,
    -42.7,
    0.65,
    'Victory Road',
    copy('expeditions.legendaryMoltresHint'),
    {
      sign: copy('expeditions.legendaryMoltresSign'),
      call: copy('expeditions.legendaryMoltresCall'),
    },
  ),
  point(
    'legendary-mewtwo',
    copy('expeditions.legendaryMewtwoName'),
    'cave-seal',
    129,
    -108.3,
    0.85,
    'Cerulean Cave',
    copy('expeditions.legendaryMewtwoHint'),
    {
      sign: copy('expeditions.legendaryMewtwoSign'),
      roomId: 'cerulean-cave',
    },
  ),
]);
const byId = new Map(sites.map((s) => [s.id, s]));
const resolve = (site) => byId.get(typeof site === 'string' ? site : site?.id);
const seal = byId.get('legendary-mewtwo');
// An expedition doorway is not a second building on the atlas: the original seal owns its
// location, discovery id and approach. Old saves with a battle and no room stay outdoors.
const cave = Object.freeze({
  id: seal.roomId,
  kind: 'cavern',
  town: 'cerulean',
  label: 'Cerulean Cave',
  door: { x: seal.x + 1.45 * Math.sin(seal.rot), z: seal.z + 1.45 * Math.cos(seal.rot) },
});
export function expeditionRoom(game, id) {
  if (id !== cave.id || !legendaryUnlocked(game, seal)) return null;
  return { ...cave, present: (c) => c.encounter !== seal.id || !shrineSettled(game, seal) };
}
const fossils = {
  helix: { item: 'Helix Fossil', species: 'Omanyte' },
  dome: { item: 'Dome Fossil', species: 'Kabuto' },
};
const amber = { item: 'Old Amber', species: 'Aerodactyl' };
const hasMoon = (f) => Object.hasOwn(fossils, f.moonFossil);
const nextSample = (f) =>
  hasMoon(f) && !f.moonRevived
    ? fossils[f.moonFossil]
    : f.oldAmber && !f.amberRevived
      ? amber
      : null;
const atCape =
  copy('expeditions.atCape');
const atDock = copy('expeditions.atDock');
const atGrove =
  copy('expeditions.atGrove');
const atLab = copy('expeditions.atLab');
const atShrines =
  copy('expeditions.atShrines');
const view = (prompt, visible = true) => ({ prompt: visible ? prompt : '', visible });
const say = (speaker, text, extra = {}) => ({ text, speaker, ...extra });

function shrineClosed(game, s) {
  return legendaryUnlocked(game, s) ? '' : s.sign;
}
function shrineSettled(game, s) {
  // Core owns static encounter outcomes; a caught species is also definitive in older saves.
  return !!game.flags[s.flag] || game.dex.caught.includes(s.species);
}

/**
 * The SloppyMon a shrine would call now, as { species, level }: the one `useSite` asks a fight
 * for. Null for any other site, for a shrine that is still closed and for one that is settled.
 */
export function siteEncounter(game, site) {
  const s = resolve(site);
  if (!s?.species || s === seal || shrineSettled(game, s) || shrineClosed(game, s)) return null;
  return { species: s.species, level: s.level };
}

/** Accepts either a record from sites or its id. Inspecting even a hidden site never advances it. */
export function querySite(game, field, site) {
  const s = resolve(site),
    f = field ?? {};
  if (!s) return view('', false);
  if (s === seal) return view(shrineClosed(game, s) ? copy('expeditions.promptReadSeal', { site: s.name }) : copy('expeditions.promptEnterCave'));
  if (s.species)
    return view(
      shrineSettled(game, s) || shrineClosed(game, s) ? copy('expeditions.promptReadShrine', { site: s.name }) : copy('expeditions.promptCall', { species: speciesName(s.species) }),
    );
  switch (s.id) {
    case 'fossil-helix':
    case 'fossil-dome':
      return view(copy('expeditions.promptChooseFossil', { fossil: itemName(s.name) }), !hasMoon(f));
    case 'museum-grove':
      return view(
        f.cut ? copy('expeditions.promptUseCut') : copy('expeditions.promptInspectSaplings'),
        !f.groveCleared,
      );
    case 'old-amber':
      return view(copy('expeditions.promptCollectAmber'), !!f.groveCleared && !f.oldAmber);
    case 'cinnabar-lab': {
      const sample = nextSample(f);
      return view(sample ? copy('expeditions.promptRevive', { fossil: itemName(sample.item) }) : copy('expeditions.promptLabRegister'));
    }
    case 'ss-ticket':
      return view(f.ssTicket ? copy('expeditions.promptSeaChart') : copy('expeditions.promptLedger'));
    case 'ss-anne-berth':
      return view(f.anneBoarded ? copy('expeditions.promptBoardingList') : copy('expeditions.promptBoard'));
    case 'ss-anne-captain':
      return view(f.cut ? copy('expeditions.promptCaptain') : copy('expeditions.promptHelpCaptain'), !!f.anneBoarded);
    case 'silph-scope':
      return view(copy('expeditions.promptGameCornerNotice'));
    case 'tower-bell':
      return view(copy('expeditions.promptTowerNotice'));
    case 'mr-fuji':
      return view('', false);
    default:
      return view('', false);
  }
}

function revive(game, f) {
  const speaker = 'Cinnabar Lab technician',
    sample = nextSample(f);
  if (!sample)
    return say(
      speaker,
      f.moonRevived || f.amberRevived
        ? copy('expeditions.labRegister', { next: !f.moonRevived ? copy('expeditions.labTwoFossilBeds') : !f.amberRevived ? atGrove : atShrines })
        : copy('expeditions.labEmptyCradle'),
    );
  if (!game.flags.dex)
    return say(
      speaker,
      copy('expeditions.labNeedsDex'),
    );
  const mon = createMonster(sample.species, 25);
  if (!mon)
    return say(
      speaker,
      copy('expeditions.labIncubatorOffline', { species: speciesName(sample.species), fossil: itemName(sample.item) }),
    );
  const destination = joinParty(game, mon);
  f[sample === amber ? 'amberRevived' : 'moonRevived'] = true;
  const next = nextSample(f);
  return say(
    speaker,
    (destination === 'party'
      ? copy('expeditions.labRevivedParty', { fossil: itemName(sample.item), species: speciesName(sample.species), level: mon.level })
      : copy('expeditions.labRevivedBox', { fossil: itemName(sample.item), species: speciesName(sample.species), level: mon.level })) +
      (next ? ' ' + copy('expeditions.labCradleReady', { fossil: itemName(next.item) }) : ''),
    { ok: true, gift: sample.species, destination },
  );
}

/** Rewards are fixed; a caller may pass its normal RNG without changing who receives a specimen. */
export function useSite(game, field, site, _rng = Math.random) {
  const s = resolve(site),
    f = field;
  if (!s || !f || typeof f !== 'object' || Array.isArray(f))
    return { text: copy('expeditions.noFieldRecord') };
  if (game.battle) return { text: copy('expeditions.finishBattleFirst') };
  if (s === seal) {
    const room = expeditionRoom(game, s.roomId);
    return room ? { room, text: copy('expeditions.surveyHatch') } : say(s.name, s.sign);
  }
  if (s.species) {
    if (shrineSettled(game, s))
      return say(
        s.name,
        copy('expeditions.shrineSettled', { species: speciesName(s.species) }),
      );
    const closed = shrineClosed(game, s);
    return closed
      ? say(s.name, closed)
      : say(s.name, s.call, {
          interactionId: s.id,
          encounter: { species: s.species, biome: s.biome, level: s.level },
        });
  }
  switch (s.id) {
    case 'fossil-helix':
    case 'fossil-dome': {
      if (hasMoon(f))
        return say(
          copy('expeditions.fossilSurveySpeaker'),
          copy('expeditions.fossilTagged', { fossil: itemName(fossils[f.moonFossil].item) }),
        );
      f.moonFossil = s.kind;
      return say(
        copy('expeditions.fossilSurveySpeaker'),
        copy('expeditions.fossilWrapped', { fossil: itemName(s.name), directions: atLab }),
        { ok: true, item: s.name },
      );
    }
    case 'museum-grove':
      if (f.groveCleared)
        return say(
          copy('expeditions.museumGardenSpeaker'),
          f.oldAmber
            ? copy('expeditions.groveCutStems')
            : copy('expeditions.grovePathClear'),
        );
      if (!f.cut)
        return say(
          copy('expeditions.museumGardenSpeaker'),
          copy('expeditions.groveNeedsCut', { directions: atDock }),
        );
      f.groveCleared = true;
      return say(
        copy('expeditions.museumGardenSpeaker'),
        copy('expeditions.groveCleared'),
        { ok: true },
      );
    case 'old-amber':
      if (!f.groveCleared)
        return say(
          copy('expeditions.museumGardenSpeaker'),
          copy('expeditions.amberTangled'),
        );
      if (f.oldAmber)
        return say(
          'Museum curator',
          f.amberRevived
            ? copy('expeditions.amberLivesOn')
            : copy('expeditions.amberSigned', { directions: atLab }),
        );
      f.oldAmber = true;
      return say(
        'Museum curator',
        copy('expeditions.amberGiven', { directions: atLab }),
        { ok: true, item: 'Old Amber' },
      );
    case 'cinnabar-lab':
      return revive(game, f);
    case 'ss-ticket':
      if (f.ssTicket)
        return say(
          copy('expeditions.seaChartSpeaker'),
          copy('expeditions.ticketSigned', { next: !f.anneBoarded ? atDock : copy('expeditions.caveReserved') }),
        );
      f.ssTicket = true;
      return say(
        'Bill',
        copy('expeditions.ticketGiven', { directions: atDock }),
        { ok: true, item: 'S.S. Ticket' },
      );
    case 'ss-anne-berth':
      if (!f.ssTicket)
        return say(
          'Purser',
          copy('expeditions.purserNeedsTicket', { directions: atCape }),
        );
      if (f.anneBoarded)
        return say(
          'Purser',
          f.cut
            ? copy('expeditions.purserStillListed')
            : copy('expeditions.purserPunched'),
        );
      f.anneBoarded = true;
      return say(
        'Purser',
        copy('expeditions.purserWelcome'),
        { ok: true },
      );
    case 'ss-anne-captain':
      if (!f.anneBoarded)
        return say(
          'Purser',
          copy('expeditions.purserCheckIn', { directions: f.ssTicket ? atDock : atCape }),
        );
      if (f.cut)
        return say(
          'S.S. Anne captain',
          copy('expeditions.captainCutYours', { directions: atGrove }),
        );
      f.cut = true;
      return say(
        'S.S. Anne captain',
        copy('expeditions.captainGivesCut', { directions: atGrove }),
        { ok: true, item: 'HM01 Cut' },
      );
    case 'silph-scope':
      return say(copy('expeditions.gameCornerNoticeSpeaker'), copy('expeditions.gameCornerNoticeText'));
    case 'tower-bell':
      return say(copy('expeditions.towerNoticeSpeaker'), game.flags.fujiHome ? copy('expeditions.towerNoticeUndisturbed')
        : f.silphScope ? copy('expeditions.towerNoticeFujiUpstairs')
        : copy('expeditions.towerNoticeGhost'));
    case 'mr-fuji':
      return say(copy('expeditions.lavenderGardenSpeaker'), copy('expeditions.lavenderGardenEmpty'));
    default:
      return { text: copy('expeditions.siteQuiet') };
  }
}
