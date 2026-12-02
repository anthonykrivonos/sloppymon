// Canon sizes. The models are drawn at a size that suits their sculpting; this fits each one to
// the height the Sloppydex gives the species, so that a Ickatchu stands 0.4 m beside a 1.6 m Red.
// What is fitted is the body: wings held high, flames and feelers rise above that height.
import { Box3, Vector3 } from 'three';

// Sloppydex heights in metres, in Sloppydex order.
const metres = Object.fromEntries(
  `Bulbasaur 0.7, Ivysaur 1, Venusaur 2, Charmander 0.6, Charmeleon 1.1, Charizard 1.7,
  Squirtle 0.5, Wartortle 1, Blastoise 1.6, Caterpie 0.3, Metapod 0.7, Butterfree 1.1,
  Weedle 0.3, Kakuna 0.6, Beedrill 1, Pidgey 0.3, Pidgeotto 1.1, Pidgeot 1.5, Rattata 0.3,
  Raticate 0.7, Spearow 0.3, Fearow 1.2, Ekans 2, Arbok 3.5, Ickatchu 0.4, Raichu 0.8,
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
// The Sloppydex measures these along the body or across the wings, so the model's longest side is
// fitted to the figure instead of its height.
const byLength = new Set(
  'Caterpie Weedle Zubat Golbat Venomoth Slowpoke Seel Dewgong Goldeen Seaking Magikarp Kabuto'.split(
    ' ',
  ),
);
// Serpents are measured from nose to tail. This is the share of that length they carry upright.
const reared = {
  Ekans: 0.35,
  Arbok: 0.5,
  Onix: 0.5,
  Gyarados: 0.55,
  Dratini: 0.45,
  Dragonair: 0.5,
};
const key = (name) => String(name).replace("'", '’');

/** The Sloppydex height of a species in metres, or undefined for a name that is not in it. */
export const pokedexHeight = (name) => metres[key(name)];
/** How large a species is shown, in metres. In the field that is its canon size. A battle keeps
 * the order of sizes but draws them closer together, so that a Diglett and an Onix both read
 * on one stage, as the battles of the original games do. */
export function shownSize(name, mode = 'field') {
  const canon = (pokedexHeight(name) || 1) * (reared[key(name)] || 1);
  return mode === 'battle' ? 1.6 * (canon / 1.6) ** 0.55 : canon;
}
const shapes = new Map(),
  box = new Box3(),
  dims = new Vector3();
/** Scales a creature model to its shown size. Call it on a new model, before it is posed.
 * Returns its height and the radius of its footprint, in metres. */
export function fitCreature(actor, name, mode = 'field') {
  const id = key(name);
  let shape = shapes.get(id);
  if (!shape) {
    actor.scale.setScalar(1);
    actor.updateMatrixWorld(true);
    box.setFromObject(actor).getSize(dims);
    // The Sloppydex measures a body without its raised wings, arms, tail, flames or feelers. The
    // models report that as their stature, in the units of their bounding height.
    const model = actor.userData || {},
      stature = model.stature && model.height ? dims.y * (model.stature / model.height) : dims.y;
    shape = {
      stature,
      height: dims.y,
      longest: Math.max(dims.x, dims.y, dims.z),
      wide: Math.max(dims.x, dims.z),
    };
    shapes.set(id, shape);
  }
  const k = shownSize(name, mode) / (byLength.has(id) ? shape.longest : shape.stature);
  actor.scale.setScalar(k);
  return { scale: k, height: shape.height * k, radius: (shape.wide * k) / 2 };
}
