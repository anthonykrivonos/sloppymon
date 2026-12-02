// One scene unit = one metre. The listed size is a species reference, not a promise that
// the vertical silhouette in every pose has that height. See docs/YELLOW-SIZES.md.
import { Vector3 } from 'three';
import { fieldActorTemplate } from './art/actors.js';

// Sloppydex heights in metres, in Sloppydex order.
const metres = Object.fromEntries(
  `Bulbasaur 0.7, Ivysaur 1, Venusaur 2, Charmander 0.6, Charmeleon 1.1, Charizard 1.7,
  Squirtle 0.5, Wartortle 1, Blastoise 1.6, Caterpie 0.3, Metapod 0.7, Butterfree 1.1,
  Weedle 0.3, Kakuna 0.6, Beedrill 1, Pidgey 0.3, Pidgeotto 1.1, Pidgeot 1.5, Rattata 0.3,
  Raticate 0.7, Spearow 0.3, Fearow 1.2, Ekans 2, Arbok 3.5, Pikachu 0.4, Raichu 0.8,
  Sandshrew 0.6, Sandslash 1, Nidoran♀ 0.4, Nidorina 0.8, Nidoqueen 1.3, Nidoran♂ 0.5,
  Nidorino 0.9, Nidoking 1.4, Clefairy 0.6, Clefable 1.3, Vulpix 0.6, Ninetales 1.1,
  Jigglypuff 0.5, Wigglytuff 1, Zubat 0.8, Golbat 1.6, Oddish 0.5, Gloom 0.8, Vileplume 1.2,
  Paras 0.3, Parasect 1, Venonat 1, Venomoth 1.5, Diglett 0.2, Dugtrio 0.7, Meowth 0.4,
  Persian 1, Psyduck 0.8, Golduck 1.7, Mankey 0.5, Primeape 1, Growlithe 0.7, Arcanine 1.9,
  Poliwag 0.6, Poliwhirl 1, Poliwrath 1.3, Abra 0.9, Kadabra 1.3, Alakazam 1.5, Machop 0.8,
  Machoke 1.5, Machamp 1.6, Bellsprout 0.7, Weepinbell 1, Victreebel 1.7, Tentacool 0.9,
  Tentacruel 1.6, Geodude 0.4, Graveler 1, Golem 1.4, Ponyta 1, Rapidash 1.7, Slowpoke 1.2,
  Slowbro 1.6, Magnemite 0.3, Magneton 1, Farfetch’d 0.8, Doduo 1.4, Dodrio 1.8, Seel 1.1,
  Dewgong 1.7, Grimer 0.9, Muk 1.2, Shellder 0.3, Cloyster 1.5, Gastly 1.3, Haunter 1.6,
  Gengar 1.5, Onix 8.8, Drowzee 1, Hypno 1.6, Krabby 0.4, Kingler 1.3, Voltorb 0.5,
  Electrode 1.2, Exeggcute 0.4, Exeggutor 2, Cubone 0.4, Marowak 1, Hitmonlee 1.5,
  Hitmonchan 1.4, Lickitung 1.2, Koffing 0.6, Weezing 1.2, Rhyhorn 1, Rhydon 1.9, Chansey 1.1,
  Tangela 1, Kangaskhan 2.2, Horsea 0.4, Seadra 1.2, Goldeen 0.6, Seaking 1.3, Staryu 0.8,
  Starmie 1.1, Mr. Mime 1.3, Scyther 1.5, Jynx 1.4, Electabuzz 1.1, Magmar 1.3, Pinsir 1.5,
  Tauros 1.4, Magikarp 0.9, Gyarados 6.5, Lapras 2.5, Ditto 0.3, Eevee 0.3, Vaporeon 1,
  Jolteon 0.8, Flareon 0.9, Porygon 0.8, Omanyte 0.4, Omastar 1, Kabuto 0.5, Kabutops 1.3,
  Aerodactyl 1.8, Snorlax 2.1, Articuno 1.7, Zapdos 1.6, Moltres 2, Dratini 1.8,
  Dragonair 4, Dragonite 2.2, Mewtwo 2, Mew 0.4`
    .split(',')
    .map((entry) => {
      const text = entry.trim(),
        cut = text.lastIndexOf(' ');
      return [text.slice(0, cut), Number(text.slice(cut + 1))];
    }),
);
// Explicit local longitudinal axis, never whichever bounding-box side happens to be longest.
const long = new Set('Slowpoke Seel Dewgong Goldeen Seaking Magikarp Kabuto'.split(' '));
const key = (name) => String(name).replace("'", '’');
const shapes = new Map();
// Outward-rounded centimetres of stance-centred radius : full rest height, in dex order.
// For collision before a model is ever built (do not build the whole route roster on load).
// The roster test regenerates/checks every value from vertices.
const pads =
  `43:70 65:100 149:200 41:60 68:110 143:188 28:50 55:100 85:160 15:21 19:70 108:175 17:20 15:60 69:113 16:30 66:110 103:150 28:30 74:70 16:30 62:120 32:65 51:139 27:40 65:80 34:60 51:100 29:40 55:80 81:130 33:50 57:90 78:140 39:60 81:130 44:64 85:112 31:50 35:100 59:80 164:166 15:50 42:80 90:120 31:30 67:100 60:122 115:169 13:20 53:70 18:40 69:107 40:94 92:170 36:50 80:100 44:71 110:190 75:60 68:100 88:130 37:90 49:130 42:150 28:80 52:150 69:160 21:70 72:100 102:229 41:90 69:160 51:45 72:105 98:140 74:108 112:179 66:55 111:160 24:30 70:100 42:80 59:140 63:180 68:80 105:121 79:90 95:120 30:30 84:150 75:130 154:160 82:150 205:494 41:100 59:160 41:46 164:179 27:50 62:120 26:40 67:200 16:40 39:100 72:150 45:140 94:120 34:60 81:120 96:100 111:190 59:110 52:100 148:220 18:40 51:120 41:35 88:76 43:80 54:110 54:130 92:150 60:140 50:128 58:147 46:150 80:140 52:74 178:435 120:250 24:30 16:30 106:100 40:80 49:90 62:80 28:40 84:100 27:41 76:130 154:196 105:210 191:172 137:192 147:230 34:68 77:173 161:231 150:200 23:43`.split(
    ' ',
  );
const fieldPads = new Map(
  Object.keys(metres).map((n, i) => [n, pads[i].split(':').map((cm) => Number(cm) / 100)]),
);
export const fieldRadius = (name) => fieldPads.get(key(name))?.[0] ?? 0.4;
export const fieldCeiling = (name) => fieldPads.get(key(name))?.[1] ?? 1;

/** The Sloppydex height of a species in metres, or undefined for a name that is not in it. */
export const pokedexHeight = (name) =>
  Object.hasOwn(metres, key(name)) ? metres[key(name)] : undefined;
export function yellowHeight(name) {
  const h = pokedexHeight(name);
  if (h === undefined) return '—';
  const inches = Math.round(h / 0.0254);
  return `${Math.floor(inches / 12)}′${inches % 12}″`;
}
/** Use the neutral, vertex-measured master, never a transformed instance, a shader shell,
 * a morph envelope, the first LOD that happens to spawn, or the pose when a menu opens. */
export function creatureSize(name) {
  const id = key(name);
  if (shapes.has(id)) return shapes.get(id);
  const master = fieldActorTemplate(id, false, 1),
    model = master.children[0],
    { stature, height, baseRadius, tape } = master.userData,
    rest = model.children[0].userData.rest,
    s = model.scale.x,
    mode = tape ? 'centreline' : long.has(id) ? 'length-z' : 'stature',
    measure = tape
      ? s *
        tape.reduce(
          (sum, p, i) => (i ? sum + Math.hypot(...p.map((x, j) => x - tape[i - 1][j])) : 0),
          0,
        )
      : mode === 'length-z'
        ? (rest[5] - rest[2]) * s
        : stature,
    nominal = pokedexHeight(id) ?? 1,
    scale = nominal / measure,
    front = rest[5] * s * scale,
    back = -rest[2] * s * scale,
    side = Math.max(-rest[0], rest[3]) * s * scale,
    // Launch/impact at the head joint when it is genuinely inside the body. Other rigs
    // (e.g. a star built at the origin) use the middle of the measured body instead.
    head = master.getObjectByName('head')?.getWorldPosition(new Vector3()).multiplyScalar(scale),
    focus =
      head && head.y > 0.14 * height * scale && head.y < height * scale
        ? head.toArray()
        : [0, 0.5 * stature * scale, (front - back) * 0.5],
    fit = Object.freeze({
      scale,
      nominal,
      mode,
      height: height * scale,
      stature: stature * scale,
      radius: baseRadius * scale,
      front,
      back,
      side,
      focus: Object.freeze(focus),
    });
  shapes.set(id, fit);
  return fit;
}
// Neutral lower skin, sampled once, for settling a broad wild creature on a slope. Choose
// actual vertices, not the corners of a rectangular box that might be outside its body.
const soleCache = new Map();
export function soleSamples(name) {
  if (soleCache.has(name)) return soleCache.get(name);
  const shape = creatureSize(name),
    base = fieldActorTemplate(name, false, 1),
    cells = new Map(),
    p = new Vector3();
  base.updateWorldMatrix(true, true);
  base.traverse((m) => {
    if (!m.isMesh || m.userData.actorCoat) return;
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      m.getVertexPosition(i, p).applyMatrix4(m.matrixWorld).multiplyScalar(shape.scale);
      if (p.y > shape.height * 0.22) continue;
      const cell = Math.floor(p.x / 0.23) + ':' + Math.floor(p.z / 0.23),
        old = cells.get(cell);
      if (!old || p.y < old.y) cells.set(cell, p.clone());
    }
  });
  const points = [...cells.values()];
  soleCache.set(name, points);
  return points;
}
// Used by field markers and grass, not the nominal length of a coiled animal.
export const shownSize = (name) => creatureSize(name).height;
export function fitCreature(actor, name) {
  const fit = creatureSize(name);
  actor.scale.setScalar(fit.scale);
  return fit;
}
