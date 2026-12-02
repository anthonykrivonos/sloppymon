/** Optional Kanto fieldwork. North is −Z. The hints below describe the actual approach on the atlas.
 * Pass the same mutable `field` object (initially {}) to both calls. Save it beside the core game;
 * the core save reader intentionally discards unknown keys. querySite is read-only: `visible` controls
 * BOTH the prop and its interaction. `rot` turns local +Z toward the approach. Nothing changes a gym gate.
 * A shrine returns an encounter request, not a battle or a payout. Dispatch its interactionId through
 * core interact so that fleeing, capture, victory, blackout and mid-battle saves have one owner.
 */
import { LEGENDARIES, legendaryUnlocked } from './core/content.js';
import { createMonster, joinParty, record } from './core/state.js';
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
    'Between the two stone arches, look on the north lip of the path, east of Jessie and James.',
  ),
  point(
    'fossil-dome',
    'Dome Fossil',
    'dome',
    68.9,
    -89,
    -0.94,
    'Mt. Moon',
    'Follow the fossil ledge east from the spiral bed. The round shell sits beside the bend before the second arch.',
  ),
  point(
    'museum-grove',
    'Museum side grove',
    'brush',
    -5.1,
    -85.6,
    -1.88,
    'Pewter City',
    'Walk north to the Museum at the top of the city. The ribboned saplings are against its east wall.',
  ),
  point(
    'old-amber',
    'Old Amber',
    'amber',
    -4.9,
    -88.2,
    -2.0,
    'Pewter City',
    'A specimen tray lies just behind the ribboned saplings on the east side of Pewter Museum.',
  ),
  point(
    'cinnabar-lab',
    'Cinnabar Lab revival station',
    'revival',
    -8.2,
    203.9,
    0.85,
    'Cinnabar Island',
    'Look for the turquoise laboratory machine on the island square, in front of the Sloppymon Center.',
  ),
  point(
    'ss-ticket',
    'Bill’s passenger ledger',
    'ledger',
    172,
    -112.7,
    -0.8,
    'Cerulean Cape',
    'Go north across Nugget Bridge, then east on Route 25. Look for the pennant just before Bill.',
  ),
  point(
    'ss-anne-berth',
    'S.S. Anne berth',
    'berth',
    143,
    71.5,
    Math.PI,
    'Vermilion City',
    'Follow the main street south, past the square to the rope gate overlooking the liner.',
  ),
  point(
    'ss-anne-captain',
    'S.S. Anne captain',
    'helm',
    143,
    77.4,
    Math.PI - 0.1,
    'Vermilion City',
    'Beyond the rope gate, follow the dry gangway south to the captain’s brass wheel.',
  ),
  point(
    'silph-scope',
    'Game Corner poster',
    'poster',
    83,
    -3.55,
    -0.95,
    'Celadon City',
    'At the east end of Celadon’s shopping street, inspect the peeling Game Corner poster beside Route 7.',
  ),
  point(
    'tower-bell',
    'Sloppymon Tower memorial bell',
    'bell',
    224,
    -13.8,
    -0.45,
    'Lavender Town',
    'Take Route 8 east to Lavender. The brass bell stands just south of the tower entrance.',
  ),
  point(
    'mr-fuji',
    'Mr. Fuji',
    'fuji',
    219.3,
    -6.35,
    -1.0,
    'Lavender Town',
    'From the tower bell walk southwest, to the garden beside the House of Memories.',
  ),
  point(
    'legendary-zapdos',
    'Power Plant lightning rod',
    'conductor',
    199.5,
    -40.8,
    -1.85,
    'Power Plant',
    'From Route 9, take the south fork before Rock Tunnel. Follow the dead-end spur to the copper coils.',
    {
      sign: 'The switchyard is grounded. The key bears Fuchsia’s Soul Badge.',
      call: 'You turn the brass key. The rods crackle overhead; Zapdos spreads its wings!',
    },
  ),
  point(
    'legendary-articuno',
    'Seafoam Islands ice cairn',
    'icewing',
    38.5,
    178.5,
    0.45,
    'Seafoam Islands',
    'Surf west from Fuchsia on Route 20. Land on the dry middle island and look just north of the sea lane.',
    {
      sign: 'The tide inscription bears Fuchsia’s Soul Badge. Earn it before you approach the ice.',
      call: 'You brush the frost from a blue feather. The whole island falls silent as Articuno lands.',
    },
  ),
  point(
    'legendary-moltres',
    'Victory Road ember brazier',
    'brazier',
    -93.5,
    -42.7,
    0.65,
    'Victory Road',
    'Climb Route 23. On Victory Road pass the rock arch; the brazier is on the right before Indigo Plateau.',
    {
      sign: 'Beneath the ashes a wing surrounds the mark of Fuchsia’s Soul Badge.',
      call: 'Your badge case catches a single ember. The brazier flares, and Moltres beats its burning wings!',
    },
  ),
  point(
    'legendary-mewtwo',
    'Cerulean Cave seal',
    'cave-seal',
    129,
    -108.3,
    0.85,
    'Cerulean Cave',
    'From Cerulean, cross Nugget Bridge. Turn left at its north bank, before the path bends east.',
    {
      sign: 'The cave warden’s seal admits only a trainer recorded in the Hall of Fame.',
      call: 'You lift the warden’s seal. In the dark beyond the cave mouth, Mewtwo opens its eyes.',
    },
  ),
]);
const byId = new Map(sites.map((s) => [s.id, s]));
const resolve = (site) => byId.get(typeof site === 'string' ? site : site?.id);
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
  'Go north from Cerulean across Nugget Bridge, then east to Bill’s passenger ledger on the cape.';
const atDock = 'The S.S. Anne’s rope gate is at the south end of Vermilion’s main street.';
const atGrove =
  'Look along the east wall of Pewter Museum, just off Route 3, for the ribboned saplings.';
const atLab = 'Take it to the turquoise revival machine on the west side of Cinnabar’s square.';
const atBell =
  'Follow Route 8 east from Saffron to Lavender. Try the brass bell just outside Sloppymon Tower.';
const atPoster =
  'A shipping label says GAME CORNER, CELADON. Check the poster at the east end of Celadon’s shopping street.';
const atFuji =
  'Mr. Fuji has gone home. From the bell head southwest to the garden at the House of Memories.';
const atShrines =
  'Three old perches mark my chart: copper at the end of the Power Plant spur, ice on Route 20’s middle island, and embers above the Victory Road arch.';
const view = (prompt, visible = true) => ({ prompt: visible ? prompt : '', visible });
const say = (speaker, text, extra = {}) => ({ text, speaker, ...extra });

function shrineClosed(game, s) {
  return legendaryUnlocked(game, s) ? '' : s.sign;
}
function shrineSettled(game, s) {
  // Core owns static encounter outcomes; a caught species is also definitive in older saves.
  return !!game.flags[s.flag] || game.dex.caught.includes(s.species);
}

/** Accepts either a record from sites or its id. Inspecting even a hidden site never advances it. */
export function querySite(game, field, site) {
  const s = resolve(site),
    f = field ?? {};
  if (!s) return view('', false);
  if (s.species)
    return view(
      shrineSettled(game, s) || shrineClosed(game, s) ? `Read the ${s.name}` : `Call ${s.species}`,
    );
  switch (s.id) {
    case 'fossil-helix':
    case 'fossil-dome':
      return view(`Choose ${s.name} (one fossil only)`, !hasMoon(f));
    case 'museum-grove':
      return view(
        f.cut ? 'Use Cut on the museum grove' : 'Inspect the ribboned saplings',
        !f.groveCleared,
      );
    case 'old-amber':
      return view('Collect Old Amber', !!f.groveCleared && !f.oldAmber);
    case 'cinnabar-lab': {
      const sample = nextSample(f);
      return view(sample ? `Revive ${sample.item}` : 'Read the fossil lab register');
    }
    case 'ss-ticket':
      return view(f.ssTicket ? 'Read Bill’s sea chart' : 'Open Bill’s passenger ledger');
    case 'ss-anne-berth':
      return view(f.anneBoarded ? 'Check the S.S. Anne boarding list' : 'Board the S.S. Anne');
    case 'ss-anne-captain':
      return view(f.cut ? 'Talk to the captain' : 'Help the S.S. Anne captain', !!f.anneBoarded);
    case 'silph-scope':
      return view(
        f.silphScope ? 'Read the Game Corner manifest' : 'Check behind the Game Corner poster',
      );
    case 'tower-bell':
      return view(
        f.towerQuiet
          ? 'Ring the memorial bell'
          : f.silphScope
            ? 'Look through the Silph Scope'
            : 'Listen to the tower bell',
      );
    case 'mr-fuji':
      return view('Talk to Mr. Fuji', !!f.towerQuiet);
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
        ? `Your restored partners are in the lab register. ${!f.moonRevived ? 'There are two fossil beds between the arches in Mt. Moon.' : !f.amberRevived ? atGrove : atShrines}`
        : 'An empty cradle, shaped like a shell. Bring one of the fossils from between the arches in Mt. Moon, or Old Amber from the grove beside Pewter Museum.',
    );
  if (!game.flags.dex)
    return say(
      speaker,
      'I need your Sloppydex to register a restored partner. Professor Oak can issue one in Pallet Town; I will not take your specimen yet.',
    );
  const mon = createMonster(sample.species, 25);
  if (!mon)
    return say(
      speaker,
      `The ${sample.species} incubator is offline. You still have your ${sample.item}.`,
    );
  const destination = joinParty(game, mon);
  f[sample === amber ? 'amberRevived' : 'moonRevived'] = true;
  const next = nextSample(f);
  return say(
    speaker,
    `The ${sample.item} splits along an ancient seam. ${sample.species} (Lv. ${mon.level}) ${destination === 'party' ? 'joined your party' : 'was sent to your storage box'}!${next ? ` The cradle is ready for your ${next.item}, too.` : ''}`,
    { ok: true, gift: sample.species, destination },
  );
}

/** Rewards are fixed; a caller may pass its normal RNG without changing who receives a specimen. */
export function useSite(game, field, site, _rng = Math.random) {
  const s = resolve(site),
    f = field;
  if (!s || !f || typeof f !== 'object' || Array.isArray(f))
    return { text: 'There is no field record to open here.' };
  if (game.battle) return { text: 'Finish the current battle before investigating the site.' };
  if (s.species) {
    if (shrineSettled(game, s))
      return say(
        s.name,
        `The inscription now records your meeting with ${s.species}. ${s.id === 'legendary-mewtwo' ? 'The cave is still.' : 'The perch is quiet.'}`,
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
          'Fossil survey',
          `Your field tag is already on the ${fossils[f.moonFossil].item}. The museum team reserved the other specimen.`,
        );
      f.moonFossil = s.kind;
      return say(
        'Fossil survey',
        `You wrapped the ${s.name} in field cloth. The museum team takes the other fossil. ${atLab}`,
        { ok: true, item: s.name },
      );
    }
    case 'museum-grove':
      if (f.groveCleared)
        return say(
          'Museum garden',
          f.oldAmber
            ? 'Two cut stems mark the way to the empty specimen tray.'
            : 'The path is clear. Look for the amber sample just behind the stumps.',
        );
      if (!f.cut)
        return say(
          'Museum garden',
          `A specimen tray glints behind the stems. The tag reads “Prune with CUT.” The captain in Vermilion teaches it. ${atDock}`,
        );
      f.groveCleared = true;
      return say(
        'Museum garden',
        'You used Cut. The stems part without disturbing the flower bed. Just behind them sits the museum’s Old Amber tray.',
        { ok: true },
      );
    case 'old-amber':
      if (!f.groveCleared)
        return say(
          'Museum garden',
          'The tray is tangled in saplings. Clear the ribboned grove with Cut first.',
        );
      if (f.oldAmber)
        return say(
          'Museum curator',
          f.amberRevived
            ? 'Our Old Amber lives on in your Aerodactyl.'
            : `You already signed for the Old Amber. ${atLab}`,
        );
      f.oldAmber = true;
      return say(
        'Museum curator',
        `See the tiny wing caught in the resin? I’ve signed this Old Amber over to you. ${atLab}`,
        { ok: true, item: 'Old Amber' },
      );
    case 'cinnabar-lab':
      return revive(game, f);
    case 'ss-ticket':
      if (f.ssTicket)
        return say(
          'Bill’s sea chart',
          `You’ve signed for the ticket. ${!f.anneBoarded ? atDock : 'The cave on the west bank at the north end of Nugget Bridge is reserved for Hall of Fame teams.'}`,
        );
      f.ssTicket = true;
      return say(
        'Bill',
        `I get seasick just looking at that chart. Take my spare S.S. Ticket! ${atDock}`,
        { ok: true, item: 'S.S. Ticket' },
      );
    case 'ss-anne-berth':
      if (!f.ssTicket)
        return say(
          'Purser',
          `Passage is by S.S. Ticket. Bill left a spare in his chart case. ${atCape}`,
        );
      if (f.anneBoarded)
        return say(
          'Purser',
          f.cut
            ? 'Your name is still on the passenger list. The captain says a clean cut makes for a healthy tree.'
            : 'Your ticket is punched. The captain needs a hand at the brass wheel, just south on this pier.',
        );
      f.anneBoarded = true;
      return say(
        'Purser',
        'One neat punch through your S.S. Ticket. Welcome aboard the S.S. Anne! The captain has come down to the gangway; find the brass wheel a few steps south.',
        { ok: true },
      );
    case 'ss-anne-captain':
      if (!f.anneBoarded)
        return say(
          'Purser',
          `Please check in at the rope gate first. ${f.ssTicket ? atDock : atCape}`,
        );
      if (f.cut)
        return say(
          'S.S. Anne captain',
          `HM01 Cut is yours. It clears marked saplings without replacing a battle move. ${atGrove}`,
        );
      f.cut = true;
      return say(
        'S.S. Anne captain',
        `Thanks for steadying the wheel while I caught my breath. Here’s HM01, Cut! Use it at ribboned saplings. ${atGrove}`,
        { ok: true, item: 'HM01 Cut' },
      );
    case 'silph-scope':
      if (f.silphScope)
        return say(
          'Freight manifest',
          f.towerQuiet
            ? 'The last entry has been crossed out: “One lens, returned to use.”'
            : atBell,
        );
      f.silphScope = true;
      return say(
        'Game Corner cache',
        `The Game Corner poster peels back from a false panel. Behind it: a Silph Scope and a freight note, “Apparition, Lavender.” ${atBell}`,
        { ok: true, item: 'Silph Scope' },
      );
    case 'tower-bell':
      if (f.towerQuiet)
        return say(
          'Memorial bell',
          f.thankedFuji
            ? 'One clear note rings out. Cubone rests beneath the flowers; its mother is at peace.'
            : atFuji,
        );
      if (!f.silphScope)
        return say(
          'Memorial bell',
          `The bell stirs without a breeze. A small Cubone gazes at a shape you can’t make out. ${atPoster}`,
        );
      f.towerQuiet = true;
      record(game.dex, 'Marowak');
      return say(
        'Silph Scope',
        `Through the lens you see Marowak, Cubone’s mother. You ring the bell once. She touches noses with her child and the mist lifts. Marowak is recorded as seen. ${atFuji}`,
        { ok: true, seen: 'Marowak' },
      );
    case 'mr-fuji':
      if (!f.towerQuiet)
        return say('Garden note', `“Keeping watch at Sloppymon Tower. — Mr. Fuji” ${atBell}`);
      if (f.thankedFuji) return say('Mr. Fuji', `Cubone is sleeping again. ${atShrines}`);
      f.thankedFuji = true;
      game.bag.potions += 2;
      return say(
        'Mr. Fuji',
        `For helping Cubone, take two Potions from my rescue kit. ${game.flags.flute ? 'I see you recovered the Sloppy Flute. Keep it; its tune belongs on the road.' : 'The Sloppy Flute is still missing. Two people in white and a talkative Meowth were last seen between the arches at Mt. Moon.'}`,
        { ok: true, item: 'Potion', quantity: 2 },
      );
    default:
      return { text: 'The site is quiet.' };
  }
}
