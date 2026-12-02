// bun tools/audit-sizes.js > coverage.csv  (offline; no ROM, requests, WebGL or save)
import { readFileSync } from 'node:fs';
import { Box3, Scene } from 'three';
import { buildings, people } from '../src/atlas.js';
import { World, trailResidents } from '../src/world.js';
import { BattleView } from '../src/encounter-scene.js';
import { Specimens, registerNumber } from '../src/specimen.js';
import { Opening } from '../src/opening.js';
import { floorsOf } from '../src/interiors.js';
import { speciesNames } from '../src/core/content.js';
import { creatureSize, fitCreature } from '../src/scale.js';
import { makeCreature, makePerson } from '../src/art/actors.js';
import { measureSize, measureMode } from '../tests/fixtures/measure-size.js';
const fmt = (n) => (Number.isFinite(n) ? n.toFixed(5) : ''),
  csv = (r) => console.log(r.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','));
const refs = readFileSync(new URL('../tests/fixtures/yellow-sizes.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split(','));
const masses = readFileSync(new URL('../tests/fixtures/yellow-masses.csv', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((l) => l.split(','));
const ctx = {
  createRadialGradient: () => ({ addColorStop() {} }),
  fillRect() {},
  fillText() {},
  strokeRect() {},
};
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
const field = Object.assign(Object.create(World.prototype), {
  scene: new Scene(),
  indoor: new Scene(),
  fieldAir: { clear() {} },
  brush: { clear() {} },
  roomCache: new Map(),
  red: makePerson(),
  buddy: makeCreature('Pikachu'),
  sh: new Scene(),
  psh: new Scene(),
  marker: new Scene(),
});
fitCreature(field.buddy, 'Pikachu');
const v = new BattleView(false),
  sp = Object.assign(Object.create(Specimens.prototype), { scene: new Scene() }),
  opening = new Opening({ low: false }, null, { fx() {} }, () => {});
opening.init();
const rooms = new Map();
for (const b of [...buildings, { id: 'cerulean-cave', kind: 'cavern' }])
  for (let f = 1; f <= floorsOf(b); f++) {
    const r = field.roomSet(b, f);
    for (const c of r.cast || [])
      if (c.species) {
        const m = measureSize(c.obj),
          s = creatureSize(c.species),
          arr = rooms.get(c.species) || [];
        arr.push(`${b.id}/${f}${c.encounter ? ' (event)' : ''}: ${fmt(measureMode(m, s.mode))}`);
        rooms.set(c.species, arr);
      }
  }
field.roomSet(null);
const notes = (n, mode) => {
  if (mode === 'centreline')
    return 'Length along neutral body; landmarks are reconstruction, not Yellow anatomy. Not standing height.';
  if (mode === 'length-z')
    return 'Front-to-back extent in this pose; fin, tail or shell inclusion is an interpretation.';
  if (['Diglett', 'Dugtrio'].includes(n)) return 'Exposed body/mound; underground extent unknown.';
  if (['Exeggcute', 'Weezing', 'Magneton', 'Slowbro', 'Kangaskhan', 'Doduo', 'Dodrio'].includes(n))
    return 'Whole visible individual/group; no separate component dimensions published.';
  if (
    [
      'Charizard',
      'Golbat',
      'Zubat',
      'Venomoth',
      'Butterfree',
      'Beedrill',
      'Aerodactyl',
      'Pidgey',
      'Pidgeotto',
      'Pidgeot',
      'Spearow',
      'Fearow',
      'Articuno',
      'Zapdos',
      'Moltres',
      'Dragonite',
      'Scyther',
    ].includes(n)
  )
    return 'Rest body not tip-to-tip wings; no second wingspan in this Yellow field.';
  if (
    [
      'Gastly',
      'Haunter',
      'Grimer',
      'Muk',
      'Ditto',
      'Koffing',
      'Tentacool',
      'Tentacruel',
      'Tangela',
      'Voltorb',
      'Electrode',
      'Geodude',
      'Magnemite',
      'Porygon',
      'Mew',
      'Mewtwo',
      'Alakazam',
      'Abra',
      'Jynx',
      'Starmie',
      'Staryu',
    ].includes(n)
  )
    return 'Neutral solid body; pose, hover gap, gas or limb spread is not a new size.';
  if (
    ['Ponyta', 'Rapidash', 'Magmar', 'Charmander', 'Charmeleon', 'Vulpix', 'Ninetales'].includes(n)
  )
    return 'Rest body excludes raised tail/flame plume; extremities can vary.';
  if (
    [
      'Oddish',
      'Gloom',
      'Vileplume',
      'Bulbasaur',
      'Ivysaur',
      'Venusaur',
      'Paras',
      'Parasect',
      'Bellsprout',
      'Weepinbell',
      'Victreebel',
      'Exeggutor',
    ].includes(n)
  )
    return 'Neutral whole growth/body; Yellow does not identify a crown or bud landmark.';
  return 'Neutral body to authored crown/ears/crest, excluding raised appendages. Exact landmark not specified.';
};
const hdr = [
  'dex',
  'species',
  'yellow_ft',
  'yellow_in',
  'nominal_m',
  'yellow_lb',
  'register_kg',
  'measurement_convention',
  'interpretation_limit',
  'field_near_055_tape_m',
  'field_far_high_035_tape_m',
  'field_far_low_030_tape_m',
  'room_lod_060_tape_m',
  'battle_ready_full_tape_m',
  'specimen_full_tape_m',
  'rest_body_stature_m',
  'rest_width_m',
  'rest_complete_y_m',
  'rest_depth_m',
  'footprint_radius_m',
  'centreline_m',
  'tip_to_nearest_skin_m',
  'max_abs_metric_error_pct',
  'battle_idle_y_m',
  'battle_root_scale',
  'specimen_root_scale',
  'follower_tape_m',
  'opening_tape_m',
  'shipped_field_appearances',
  'shipped_room_event_actual_m',
];
csv(hdr);
for (const n of [...speciesNames].sort((a, b) => registerNumber(a) - registerNumber(b))) {
  const s = creatureSize(n),
    lvl = {};
  const g = {};
  field.low = false;
  field.fieldActor(g, n, false, 2);
  lvl['.55'] = measureSize(g.obj);
  field.fieldActor(g, n, false, 19);
  lvl['.35'] = measureSize(g.obj);
  field.low = true;
  field.fieldActor(g, n, false, 19);
  lvl['.3'] = measureSize(g.obj);
  field.scene.remove(g.obj, g.shadow);
  const rr = makeCreature(n, { detail: 0.6 });
  fitCreature(rr, n);
  lvl['.6'] = measureSize(rr);
  v.leave();
  v.enter(
    {
      party: [{ species: n, hp: 10 }],
      battle: { active: 0, enemy: { species: 'Diglett', hp: 10 } },
    },
    'cave',
    { id: 'gym-pewter', town: 'pewter' },
  );
  // Each fresh-left instance has its undisturbed sculpt pose before its first animation.
  const m = measureSize(v.a);
  v.beat = null;
  v.update(1.05, 0.016, 16 / 9, false);
  const posed = new Box3().setFromObject(v.a, true);
  sp.model(n);
  const sm = measureSize(sp.actor),
    measure = (z) => measureMode(z, s.mode),
    num = (z) => fmt(measure(z)),
    src = refs[registerNumber(n) - 1],
    places = [];
  if (trailResidents().some((e) => e.species === n)) places.push('placed wild');
  if (people.some((p) => p.species === n)) places.push('town/static event');
  const maxErr = Math.max(
    ...Object.values(lvl)
      .concat([m, sm])
      .map((z) => 100 * Math.abs(measure(z) / s.nominal - 1)),
  );
  csv([
    src[0],
    n,
    src[2],
    src[3],
    s.nominal,
    ...masses[src[0] - 1].slice(1),
    s.mode,
    notes(n, s.mode),
    num(lvl['.55']),
    num(lvl['.35']),
    num(lvl['.3']),
    num(lvl['.6']),
    num(m),
    num(sm),
    fmt(m.stature),
    fmt(m.span),
    fmt(m.height),
    fmt(m.depth),
    fmt(m.radial),
    fmt(m.tape),
    fmt(m.endSkin),
    fmt(maxErr),
    fmt(posed.max.y - posed.min.y),
    fmt(v.a.scale.x),
    fmt(sp.actor.scale.x),
    n === 'Pikachu' ? num(measureSize(field.buddy)) : '',
    opening.actors[n] ? num(measureSize(opening.actors[n].g)) : '',
    places.join('; ') || 'not placed; generated field actor tested',
    (rooms.get(n) || []).join('; '),
  ]);
}
