import * as THREE from 'three';
import { context } from './scenery/kit.js';
import { finishScenery } from './scenery/stock.js';
import { cottage, lab, service } from './scenery/houses.js';
import { gym } from './scenery/gyms.js';
import { landmark } from './scenery/landmarks.js';
import { prop } from './scenery/props.js';
import { quarter, quarterKinds, FOOTPRINT } from './scenery/quarters.js';

// The supplied root can be placed directly at a terrain sample. Front is local
// +Z and up is +Y. Children are ordinary static meshes with shared geometry and
// material; direct rendering, cloning, and vertex-colour baking are all supported.
const normalize = (s) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
const landmarks = new Set([
  'tower',
  'silph',
  'department',
  'museum',
  'mansion',
  'gate',
  'dojo',
  'station',
  'league',
]);
const buildingAliases = {
  house: 'cottage',
  pokecenter: 'center',
  pokemart: 'mart',
  departmentstore: 'department',
  memorialtower: 'tower',
  laboratory: 'lab',
  bike: 'bikeshop',
  prize: 'prizecorner',
  prizehouse: 'prizecorner',
  apartment: 'celadonmansion',
  apartments: 'celadonmansion',
  diner: 'restaurant',
  cinnabarlab: 'pokemonlab',
  pokelab: 'pokemonlab',
  psychic: 'mrpsychic',
  safariwarden: 'warden',
  fishingguru: 'fishinghut',
  routegate: 'gatehouse',
  undergroundpath: 'underground',
  fightingdojo: 'dojo',
};
/** Footprint [w, d] in metres of the building kinds made for the town plans; the door is in the
 * middle of the south side. The older kinds keep the sizes the plans already use. */
export const footprints = { ...FOOTPRINT, dojo: [10, 8] };
export { pondFootprint } from './scenery/pond.js';
const propAliases = {
  tree: 'oak',
  cavearch: 'arch',
  windmillsails: 'sails',
  ssanne: 'liner',
  ship: 'liner',
  jetty: 'pier',
  signposts: 'signframe',
  rockarch: 'arch',
  broadleaf: 'oak',
  foresttree: 'forest',
  darkoak: 'forest',
  blossom: 'sakura',
  conifer: 'pine',
  cherry: 'sakura',
  cherrytree: 'sakura',
  stone: 'rock',
  grave: 'tomb',
  lampost: 'lamp',
  lamppost: 'lamp',
  flowers: 'flowerbed',
  bush: 'shrub',
};

/** Construct an original Kanto exterior. options: town (id/name), roof (CSS colour), label, variant (integer). */
export function makeBuilding(kind, options = {}) {
  const key = normalize(kind),
    k = buildingAliases[key] ?? key,
    o = context(options ?? {}),
    g = new THREE.Group();
  g.name = o.label || `Kanto ${k || 'cottage'}`;
  g.userData = { kind: k, town: o.town, variant: o.v, label: o.label, front: '+Z' };
  if (k === 'lab') lab(g, o);
  else if (k === 'center' || k === 'mart') service(g, k, o);
  else if (k === 'gym') gym(g, o);
  else if (landmarks.has(k)) landmark(g, k, o);
  else if (quarterKinds.has(k)) quarter(g, k, o);
  else cottage(g, k || 'cottage', o);
  return finishScenery(g);
}

const propStock = {
  oak: 'bark',
  birch: 'bark',
  pine: 'bark',
  forest: 'bark',
  sakura: 'bark',
  palm: 'bark',
  deadtree: 'bark',
  hedge: 'leaf',
  shrub: 'leaf',
  fern: 'leaf',
  grass: 'leaf',
  flowerbed: 'leaf',
  stump: 'bark',
  rock: 'rock',
  boulder: 'rock',
  arch: 'rock',
  crystal: 'glass',
  fountain: 'stone',
  bench: 'wood',
  crate: 'wood',
  barrel: 'wood',
  boat: 'wood',
  dock: 'wood',
  log: 'bark',
  well: 'wood',
  tomb: 'stone',
  statue: 'stone',
  flag: 'cloth',
  lamp: 'metal',
  mailbox: 'metal',
  sign: 'wood',
  fence: 'wood',
  windmill: 'wood',
  sails: 'wood',
  lighthouse: 'metal',
  liner: 'metal',
  pier: 'wood',
  plank: 'wood',
  bridgepost: 'wood',
  signframe: 'wood',
};
/** A fresh prop; repeated prototypes share immutable geometry and the one scenery material.
 * Plants: variant 0..3; far:true for distant cells. Pond: 7 x 4 m including its bank; scale
 * (number or [x,z]) or width/depth stretch the footprint, not the water height. */
export function makeProp(kind, options = {}) {
  const key = normalize(kind),
    k = propAliases[key] ?? key,
    opts = options ?? {},
    v = (Number(opts.variant) || 0) | 0,
    g = new THREE.Group();
  g.name = String(opts.label || `Kanto ${k || 'rock'}`);
  g.userData = { kind: k, variant: v, label: String(opts.label ?? ''), far: opts.far === true };
  prop(g, k, v, opts);
  return finishScenery(g, propStock[k] ?? 'rock');
}
