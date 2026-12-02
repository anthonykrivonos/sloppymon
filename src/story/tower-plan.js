// Addresses and positions in THIS 3D edition, not cartridge map tiles. IDs stay stable
// across re-entry, victory, cast lookup and schema migration. North is negative Z.
import { copy } from '../locales/story/index.js';

export const TOWER_LAYOUT = 7;
export const towerRival = 'blue-tower';
export const towerNames = [
  '',
  'Memorial hall',
  'Rival’s gallery',
  'Rows of stone',
  'Offering gallery',
  'Purified zone',
  'The last stair',
  'Summit memorial',
];
const EAST = { x: 6.1, z: -2.7, landing: { x: 6.05, z: -1.85 } },
  WEST = { x: -6.1, z: -2.7, landing: { x: -6.05, z: -1.85 } },
  SOUTH = { x: 0, z: 4.42, landing: { x: 0, z: 3.55 } };
export const towerStairs = [null, EAST, WEST, EAST, WEST, EAST, SOUTH]; // link N joins N to N+1 on the same side
export const purified = (p) => Math.abs(p.x) < 1.12 && Math.abs(p.z - 0.35) < 1.12;
export const southThreshold = (p) => Math.abs(p.x) < 0.95 && p.z >= 3.28 && p.z <= 4.86;
export const blueNear = (p) => Math.hypot(p.x - 3.4, p.z + 2.65) < 1.62;
export const summitLane = (p) => Math.abs(p.x) < 2.2 && p.z <= 1.65;
const gh = (l, n = 1) => Array.from({ length: n }, () => ['Gastly', l]);
const ha = (l) => [['Haunter', l]];
const def = (key, floor, x, z, rot, team, text, after) => ({
  id: 'tower:' + key,
  floor,
  x,
  z,
  rot,
  team,
  name: 'Channeler',
  role: 'channeler',
  payout: 30 * team.at(-1)[1],
  text,
  after,
});
// Existing Hope/Carly/Laurel/Ruth IDs denote the same four cast members. In Gen I
// these trainers are identified by class, not the individual names of later remakes.
export const towerTrainers = [
  def(
    'hope',
    3,
    0.9,
    -3.15,
    -Math.PI / 2,
    gh(23),
    copy('towerPlan.hope'),
    copy('towerPlan.hopeAfter'),
  ),
  def(
    'lower-center',
    3,
    -0.45,
    -0.15,
    0,
    gh(24),
    copy('towerPlan.lowerCenter'),
    copy('towerPlan.lowerCenterAfter'),
  ),
  def(
    'lower-south',
    3,
    0.65,
    2.95,
    0,
    gh(22),
    copy('towerPlan.lowerSouth'),
    copy('towerPlan.lowerSouthAfter'),
  ),
  def(
    'laurel',
    4,
    -3.85,
    0.65,
    Math.PI / 2,
    gh(24),
    copy('towerPlan.laurel'),
    copy('towerPlan.laurelAfter'),
  ),
  def(
    'carly',
    4,
    2.9,
    -2.45,
    0,
    gh(23, 2),
    copy('towerPlan.carly'),
    copy('towerPlan.carlyAfter'),
  ),
  def(
    'offering-east',
    4,
    3.35,
    2.05,
    -Math.PI / 2,
    gh(22),
    copy('towerPlan.offeringEast'),
    copy('towerPlan.offeringEastAfter'),
  ),
  def(
    'ruth',
    5,
    4.15,
    -1.7,
    -Math.PI / 2,
    ha(23),
    copy('towerPlan.ruth'),
    copy('towerPlan.ruthAfter'),
  ),
  def(
    'ward-north',
    5,
    1.25,
    -3.65,
    -Math.PI / 2,
    gh(22),
    copy('towerPlan.wardNorth'),
    copy('towerPlan.wardNorthAfter'),
  ),
  def(
    'ward-west',
    5,
    -3.95,
    0.85,
    Math.PI / 2,
    gh(24),
    copy('towerPlan.wardWest'),
    copy('towerPlan.wardWestAfter'),
  ),
  def(
    'ward-south',
    5,
    -1.3,
    3.2,
    Math.PI / 2,
    ha(22),
    copy('towerPlan.wardSouth'),
    copy('towerPlan.wardSouthAfter'),
  ),
  def(
    'last-center',
    6,
    0.85,
    1.45,
    Math.PI / 2,
    gh(22, 3),
    copy('towerPlan.lastCenter'),
    copy('towerPlan.lastCenterAfter'),
  ),
  def('last-north', 6, -1.7, -3.15, 0, gh(24), copy('towerPlan.lastNorth'), copy('towerPlan.lastNorthAfter')),
  def(
    'last-east',
    6,
    3.25,
    -2.85,
    -Math.PI / 2,
    gh(24),
    copy('towerPlan.lastEast'),
    copy('towerPlan.lastEastAfter'),
  ),
];
export const towerTrainer = (id) => towerTrainers.find((c) => c.id === id);
// Strictly recognized old pending squads; never used for starting a new fight or awarding an item.
export const oldTowerSquads = {
  'tower-rockets': [
    ['Arbok', 27],
    ['Meowth', 27],
    ['Weezing', 27],
  ],
  'tower:hope': gh(14),
  'tower:carly': [
    ['Gastly', 14],
    ['Gastly', 15],
  ],
  'tower:laurel': [
    ['Gastly', 15],
    ['Haunter', 16],
  ],
  'tower:ruth': ha(17),
};
export const oldChannelerAwards = {
  'tower:hope': ['Channeler Hope', 336],
  'tower:carly': ['Channeler Carly', 360],
  'tower:laurel': ['Channeler Laurel', 384],
  'tower:ruth': ['Channeler Ruth', 408],
};
export function towerRivalTeam(flags = {}) {
  // Celadon 03’s pre-Pallet saves had only two win flags; keep its existing branch meaning.
  const wins = flags.pallet && !flags.blue ? 0 : Number(!!flags.blue) + Number(!!flags.blueRoute22);
  const [a, b] = [
    ['Vulpix', 'Magnemite'],
    ['Magnemite', 'Shellder'],
    ['Shellder', 'Vulpix'],
  ][wins];
  return [
    ['Fearow', 25],
    [a, 23],
    [b, 22],
    ['Sandshrew', 20],
    ['Eevee', 25],
  ];
}
