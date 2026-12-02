// The outdoor world and the scripted scenes read their text from src/locales/world/copy.en.json
// and src/locales/story/copy.en.json (list B of docs/copy-split.md). These are the conversions
// most likely to go wrong: values put into a message, sentences that were glued from clauses,
// names nested inside a sentence, and labels that stay IDs beside labels that became copy.
import { shown } from './shown.js';
import { describe, expect, test } from 'bun:test';
import { people, props, towns, townLore, placeAt } from '../src/atlas.js';
import { createGame } from '../src/core/game.js';
import { querySite, sites, useSite } from '../src/expeditions.js';
import { hideoutWing } from '../src/interiors/hideout-wings.js';
import { spinnerFloor } from '../src/interiors/spinner-floor.js';
import { towerFloor } from '../src/interiors/tower-upper.js';
import { tower } from '../src/interiors/tower.js';
import { bindLavender, fieldFlute, homeGift, towerStair } from '../src/lavender.js';
import { overrideCopy } from '../src/locales/messages.js';
import { displayName, isName, personName, placeName } from '../src/locales/names/index.js';
import { copy as storyCopy } from '../src/locales/story/index.js';
import { copy as worldCopy } from '../src/locales/world/index.js';
import outdoors from '../src/locales/world/copy.en.json';
import scenes from '../src/locales/story/copy.en.json';
import { plans as boards } from '../src/spinners/board.js';
import { finishPalletDuel, palletGoal } from '../src/story/pallet.js';
import { towerNames, towerTrainers } from '../src/story/tower-plan.js';
import { plans, wayfarers } from '../src/towns.js';
import { trailQuestions } from '../src/trail-survey.js';

const stairs = (room) => room.obj.userData.spots.filter((s) => s.floor).map((s) => [s.prompt, s.floor]);
const site = (id) => sites.find((s) => s.id === id);
const registered = () => {
  const g = createGame();
  g.flags.dex = true;
  return g;
};

describe('the outdoor world reads from the catalog', () => {
  test('towns, signs and wayfarers say what they said before', () => {
    const says = (id) => people.find((p) => p.id === id);
    expect(says('viridian-oldman').text).toBe(
      'Ahh, I have had my coffee, so the road north is yours. Remember: wear a wild SloppyMon down first, and throw the ball when it can hardly stand.',
    );
    expect(says('cerulean-rocket').after).toBe(
      'Fine, I dug the way out. If I had used the front door, nobody would have looked twice at my boots.',
    );
    expect(says('trail-02-kit').text).toBe('Nidoran heard you long before I did. She has been waiting with both ears up.');
    expect(says('trail-07-orson').text).toBe('In town it costs a coin to play. Out here my Water types only want your best opening move.');
    expect(says('mount-tip').text).toBe('Brock studies Rock types. The Mankey west of Viridian make excellent sparring partners.');
    expect(plans.viridian.buildings.find((b) => b.id === 'viridian-school').text).toBe(
      'Today’s lesson is on the blackboard: sleep, poison, paralysis, burn and freeze. Five ways a battle can turn, and a remedy for each of them in the Mart.',
    );
    expect(plans.vermilion.buildings.find((b) => b.id === 'vermilion-trade-house').text).toContain('My Farfetch’d and I');
    expect(wayfarers).toHaveLength(74);
    expect(towns.find((t) => t.id === 'saffron').subtitle).toBe('The golden heart of Kanto');
    expect(townLore.vermilion).toBe('The harbour lights shine on the southern sea. Lt. Surge keeps his gym nearby.');
    expect(placeAt(0, 70).subtitle).toBe('Kanto trail network');
  });
  test('a sign label is a place ID, a species ID or lettering from the catalog; never a key', () => {
    const labels = props.filter((p) => p.kind === 'sign' && p.label).map((p) => p.label);
    expect(labels.length).toBeGreaterThan(60);
    const lettered = labels.filter((l) => !isName(l));
    // Only the Gym boards are lettering: every other sign carries the ID of what it names.
    expect([...new Set(lettered)].sort()).toEqual([
      'Leader: ?', 'Leader: Blaine', 'Leader: Brock', 'Leader: Erika', 'Leader: Koga', 'Leader: Lt. Surge', 'Leader: Misty', 'Leader: Sabrina',
    ]);
    for (const l of labels) expect(displayName(l)).toBe(shown(l));
    expect(placeName('Underground Path · Route 5')).toBe(plans.cerulean.buildings.find((b) => b.id === 'underground-5').label);
  });
  test('every message of the outdoor and scene catalogs names its names by reference', () => {
    // A name of the names catalog typed out in a sentence would not follow a rename. These few
    // words are the ordinary word, not the name: Earth (a title), marsh grass, to surf, to sleep.
    const allowed = { 'towns.viridianSignLeader': 'Earth', 'atlas.fuchsiaLore': 'Marsh', 'expeditions.legendaryArticunoHint': 'Surf' };
    const typed = /(?<![\p{L}\p{N}])(SloppyMon|Sloppy Ball|Pikachu|Eevee|Oak|Blue|Brock|Misty|Surge|Erika|Koga|Sabrina|Blaine|Giovanni|Fuji|Bill|Kanto|Pallet|Viridian|Pewter|Cerulean|Vermilion|Celadon|Fuchsia|Saffron|Lavender|Cinnabar|Indigo|Silph|Rocket|Gym|Leader|Route \d+|Mt\. Moon|S\.S\. Anne|Earth|Marsh|Surf)(?![\p{L}\p{N}])/u;
    for (const [file, groups] of [['world', outdoors], ['story', scenes]])
      for (const [group, entries] of Object.entries(groups))
        for (const [key, message] of Object.entries(entries)) {
          const hit = typed.exec(message.replace(/\$t\([^)]*\)/g, ''));
          if (hit) expect(`${file}:${group}.${key} types out ${hit[1]}`).toBe(`${file}:${group}.${key} types out ${allowed[`${group}.${key}`]}`);
        }
  });
  test('the Tower and the Hideout keep their prompts, floor labels and plates', () => {
    expect(stairs(tower())).toEqual([['Go upstairs to 2F · east', 2]]);
    expect([2, 3, 4, 5, 6, 7].map((n) => stairs(towerFloor(n)))).toEqual([
      [['Go downstairs to 1F · east', 1], ['Go upstairs to 3F · west', 3]],
      [['Go downstairs to 2F · west', 2], ['Go upstairs to 4F · east', 4]],
      [['Go downstairs to 3F · east', 3], ['Go upstairs to 5F · west', 5]],
      [['Go downstairs to 4F · west', 4], ['Go upstairs to 6F · east', 6]],
      [['Go downstairs to 5F · east', 5], ['Go upstairs to 7F · south', 7]],
      [['Go downstairs to 6F · south', 6]],
    ]);
    // Floor names stay parts of the registered room-label IDs.
    for (let n = 2; n <= 7; n++) expect(placeName(towerFloor(n).label)).toBe(`SloppyMon Tower · ${n}F · ${towerNames[n]}`);
    expect(towerTrainers.map((t) => t.name)).toEqual(Array(13).fill('Channeler'));
    expect(towerTrainers[0].text).toBe('Something brushed my sleeve.');
    expect(stairs(spinnerFloor(3))).toEqual([['Up to B1F main hall', 2], ['Down to B3F', 4], ['Enter the lift', 7], ['Up to B1F west landing', 2]]);
    expect(stairs(spinnerFloor(4))).toEqual([['Up to B2F', 3], ['Down to B4F storeroom', 5]]);
    // The plate over a landing takes its floor code from the destination; the prompt agrees with it.
    for (const n of [3, 4])
      for (const [prompt, to] of stairs(spinnerFloor(n))) if (to < 7) expect(prompt).toContain(`B${to - 1}F`);
    expect(stairs(hideoutWing(7))).toEqual([['Select B1F', 2], ['Select B2F', 3], ['Select B4F', 6]]);
    expect([5, 6, 7].map((n) => placeName(hideoutWing(n).label))).toEqual([
      'Rocket Hideout · B4F · West storeroom', 'Rocket Hideout · B4F · East office', 'Rocket Hideout · Lift',
    ]);
    expect(boards[3].brakes['4,3']).toBe('Inspection brake');
    expect(boards[4].brakes['2,2']).toBe('Stores alcove');
    expect(Object.values(trailQuestions).map((q) => q.verb)).toEqual(['gave chase', 'followed at a distance', 'backed away', 'stayed to watch']);
  });
});

describe('the scripted scenes read from the catalog', () => {
  test('a site name is an item or person ID, or text from the catalog; the speaker of a line likewise', () => {
    expect(sites.filter((s) => isName(s.name)).map((s) => s.name)).toEqual(['Helix Fossil', 'Dome Fossil', 'Old Amber', 'S.S. Anne captain']);
    expect(site('cinnabar-lab').name).toBe('Cinnabar Lab revival station');
    expect(site('legendary-zapdos').sign).toBe('The switchyard is grounded. The key bears Fuchsia’s Soul Badge.');
    const g = registered(), f = { ssTicket: true, anneBoarded: true };
    expect(useSite(g, f, 'ss-anne-captain')).toMatchObject({ speaker: 'S.S. Anne captain', item: 'HM01 Cut' });
    expect(personName(useSite(g, {}, 'ss-anne-berth').speaker)).toBe('Purser'); // an ID, shown by its lookup
    expect(useSite(g, {}, 'silph-scope').speaker).toBe('Game Corner notice'); // text
  });
  test('prompts and lines take their values', () => {
    const g = registered();
    expect(querySite(g, {}, 'fossil-helix').prompt).toBe('Choose Helix Fossil (one fossil only)');
    expect(querySite(g, { moonFossil: 'dome' }, 'cinnabar-lab').prompt).toBe('Revive Dome Fossil');
    expect(querySite(g, {}, 'legendary-mewtwo').prompt).toBe('Read the Cerulean Cave seal');
    g.badges.push('Soul Badge');
    expect(querySite(g, {}, 'legendary-zapdos').prompt).toBe('Call Zapdos');
    g.dex.caught.push('Zapdos');
    expect(useSite(g, {}, 'legendary-zapdos').text).toBe('The inscription now records your meeting with Zapdos. The perch is quiet.');
    expect(useSite(g, {}, 'fossil-dome').text).toBe(
      'You wrapped the Dome Fossil in field cloth. The museum team takes the other fossil. Take it to the turquoise revival machine on the west side of Cinnabar’s square.',
    );
    expect(useSite(g, { ssTicket: true, anneBoarded: true }, 'ss-ticket').text).toBe(
      'You’ve signed for the ticket. The cave on the west bank at the north end of Nugget Bridge is reserved for Hall of Fame teams.',
    );
  });
  test('a revived fossil joins the party or the box, and the cradle names the next sample', () => {
    const lone = registered();
    expect(useSite(lone, { moonFossil: 'helix', oldAmber: true }, 'cinnabar-lab').text).toBe(
      'The Helix Fossil splits along an ancient seam. Omanyte (Lv. 25) joined your party! The cradle is ready for your Old Amber, too.',
    );
    const full = registered();
    while (full.party.length < 6) full.party.push({ ...lone.party[0] });
    expect(useSite(full, { oldAmber: true }, 'cinnabar-lab').text).toBe(
      'The Old Amber splits along an ancient seam. Aerodactyl (Lv. 25) was sent to your storage box!',
    );
    expect(useSite(registered(), { moonFossil: 'dome', moonRevived: true }, 'cinnabar-lab').text).toBe(
      'Your restored partners are in the lab register. Look along the east wall of Pewter Museum, just off Route 3, for the ribboned saplings.',
    );
  });
  test('the Pallet duel ends in one whole sentence for each outcome', () => {
    const duel = (won) => finishPalletDuel({ flags: { pallet: 'duel' }, party: [], box: [] }, { opponentId: 'blue' }, won);
    expect(duel(true)).toBe(
      'Blue pockets Eevee’s ball and leaves the lab. Pikachu pushes out of its Sloppy Ball. Oak watches it settle at your heels. It will walk with you.',
    );
    expect(duel(false)).toBe(
      'Blue wins the match and leaves the lab. Pikachu pushes out of its Sloppy Ball. Oak watches it settle at your heels. It will walk with you.',
    );
    expect(palletGoal.table).toEqual(['pallet-table', 'In Oak’s laboratory, examine the Sloppy Ball on the table to his right.']);
  });
  test('a rename reaches the lines that are read while the game runs, and every catalog message', () => {
    const undo = overrideCopy({
      'names:species.snorlax': 'Dozer',
      'names:species.omanyte': 'Whorl',
      'names:items.pokeFlute': 'Reed Pipe',
      'names:items.helixFossil': 'Spiral Fossil',
      'names:items.silphScope': 'Ghost Lens',
      'names:people.brock': 'Flint',
      'names:people.fuji': 'Fugue',
      'names:people.bill': 'Will',
      'names:places.pokemonTower': 'Memorial Spire',
      'names:terms.leader': 'Captain',
      'names:terms.hallOfFame': 'Honour Roll',
      'names:moves.cut': 'Prune',
    });
    try {
      const g = registered();
      expect(towerStair(g, {}).text).toBe('A ghost bars the stairs. Without a Ghost Lens, you can’t identify it.');
      expect(homeGift(g).text).toBe('Mr. Fugue is still at Memorial Spire.');
      g.flags.fujiHome = true;
      expect(homeGift(g)).toMatchObject({ text: 'Take this Reed Pipe. Play it beside a sleeping SloppyMon to wake it.', item: 'Poké Flute' }); // the item ID stays
      Object.assign(g.player, { x: 42, z: 1 });
      expect(fieldFlute(g).text).toBe('The Reed Pipe sounds. Dozer opens its eyes and rises!');
      const lab = registered();
      expect(querySite(lab, { moonFossil: 'helix' }, 'cinnabar-lab').prompt).toBe('Revive Spiral Fossil');
      expect(useSite(lab, { moonFossil: 'helix' }, 'cinnabar-lab')).toMatchObject({
        text: 'The Spiral Fossil splits along an ancient seam. Whorl (Lv. 25) joined your party!',
        gift: 'Omanyte', // the species ID stays
      });
      expect(useSite(lab, { ssTicket: true, anneBoarded: true, cut: true }, 'ss-anne-captain').text).toStartWith('HM01 Prune is yours.');
      expect(querySite(lab, { ssTicket: true }, 'ss-ticket').prompt).toBe('Read Will’s sea chart');
      // Data written when the game starts reads the catalog once; its messages follow the rename.
      expect(worldCopy('towns.pewterSignLeaderLabel')).toBe('Captain: Flint');
      expect(worldCopy('towns.pewterSignLeader')).toBe('Pewter City SloppyMon Gym. Captain: Flint, the trainer as steady as bedrock.');
      expect(worldCopy('atlas.lavenderLore')).toBe('Visitors leave flowers at Memorial Spire, high above the quiet town.');
      expect(storyCopy('expeditions.caveReserved')).toBe('The cave on the west bank at the north end of Nugget Bridge is reserved for Honour Roll teams.');
    } finally {
      undo();
    }
    expect(worldCopy('towns.pewterSignLeaderLabel')).toBe('Leader: Brock');
  });
  test('Sloppy Ball, Sloppy Mart, Sloppy Flute, Sloppydex and Sloppy Dollars are never typed out', () => {
    // Only the word SloppyMon itself may stand in a message, and here it never does: it is nested too.
    for (const [file, groups] of [['world', outdoors], ['story', scenes]])
      for (const [group, entries] of Object.entries(groups))
        for (const [key, message] of Object.entries(entries))
          expect(message.replace(/\$t\([^)]*\)/g, ''), `${file}:${group}.${key}`).not.toMatch(/Pok[ée]|POK[ée]|POKE/);
    const undo = overrideCopy({
      'names:terms.pokeBall': 'Sloppy Ball',
      'names:terms.pokeMart': 'Sloppy Mart',
      'names:terms.pokedex': 'Sloppydex',
      'names:terms.pokeDollars': 'Sloppy Dollars',
      'names:items.pokeFlute': 'Sloppy Flute',
    });
    try {
      expect(worldCopy('towns.gameCornerKeeper')).toBe('Welcome to the Rocket Game Corner! A thousand Sloppy Dollars buys fifty coins. The machines are honest. Mostly.');
      expect(worldCopy('towns.celadonShopper')).toContain('I came in for one Sloppy Ball and');
      expect(worldCopy('towns.fuchsiaSignVoltorb')).toContain('mistaken for a lost Sloppy Ball.');
      expect(storyCopy('pallet.tableGoal')).toBe('In Oak’s laboratory, examine the Sloppy Ball on the table to his right.');
      expect(storyCopy('expeditions.labNeedsPokedex')).toStartWith('I need your Sloppydex to register a restored partner.');
      // The shop's label and the board lettered over its door are the place ID, shown by lookup.
      const mart = plans.viridian.buildings.find((b) => b.id === 'mart-viridian').label;
      expect([mart, placeName(mart), displayName(mart).toUpperCase()]).toEqual(['Poké Mart', 'Sloppy Mart', 'SLOPPY MART']);
      // Playing the flute from the bag: the box is headed by the item's name, not by its ID.
      const said = [];
      bindLavender({
        buildings: [{ id: 'lavender-home', door: { x: 0, z: 0 } }, { id: 'tower' }],
        game: () => registered(),
        field: () => ({}),
        where: () => [null],
        dialog: (speaker, text) => said.push(`${speaker}: ${text}`),
      }).play();
      expect(said).toEqual(['Sloppy Flute: There’s no Sloppy Flute in your Bag.']);
    } finally {
      undo();
    }
  });
});
