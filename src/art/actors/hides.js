// Material sheets for the original sculpts. Pigments are the author's named colour boundaries,
// not a colour-space classifier: white belly fur, an incisor and sclera are different tissues.
// A drawing can override any entry with paint()/withSurface(). Physical sizes are in metres.
import { paint, ivory } from './kit.js';
const brush = (kind, size, finish, thin = 0, flow) =>
  paint(null, kind, { size, finish, thin, flow });
const tissue = {
  guard: brush('fur', 0.014, 0.42),
  velvet: brush('fur', 0.003, 0.35),
  plush: brush('fur', 0.026, 0.39),
  pelt: brush('fur', 0.009, 0.46),
  fluff: brush('fur', 0.043, 0.45),
  down: brush('feathers', 0.006, 0.35),
  contour: brush('feathers', 0.023, 0.46),
  quill: brush('feathers', 0.074, 0.53, 0.24, [0, -0.18, -1]),
  mane: brush('hair', 0.038, 0.49),
  vibrissa: brush('hair', 0.00035, 0.61, 0, [1, 0.12, 0]),
  hide: brush('skin', 0.0015, 0.37),
  soft: brush('skin', 0.0006, 0.49),
  amphibian: brush('skin', 0.002, 0.69),
  // A caterpillar's cuticle: soft, finely wrinkled between the segments, and thin enough
  // that the light goes a little way into it.
  larva: brush('skin', 0.0024, 0.6, 0.3),
  snout: brush('skin', 0.00045, 0.9),
  lip: brush('skin', 0.0004, 0.71),
  membrane: brush('skin', 0.0007, 0.47, 0.86),
  reptile: brush('scales', 0.004, 0.43),
  plate: brush('scales', 0.016, 0.39),
  fish: brush('scales', 0.007, 0.78),
  wingDust: brush('scales', 0.00022, 0.53, 0.83, [0.6, -0.2, -1]),
  fin: brush('skin', 0.0007, 0.7, 0.83),
  keratin: brush('horn', 0.0025, 0.62),
  scute: brush('horn', 0.007, 0.53),
  chitin: brush('horn', 0.0011, 0.54),
  enamel: brush('horn', 0.00045, 0.83),
  optic: brush('eye', 0.001, 0.97),
  compound: brush('eye', 0.00038, 0.83),
  leaf: brush('leaf', 0.013, 0.48, 0.64),
  petal: brush('leaf', 0.004, 0.42, 0.86),
  bulb: brush('leaf', 0.023, 0.33, 0.2),
  bark: brush('bark', 0.012, 0.23),
  fungus: brush('skin', 0.0012, 0.34),
  granite: brush('rock', 0.037, 0.19),
  basalt: brush('rock', 0.071, 0.26),
  rubble: brush('soil', 0.012, 0.15),
  steel: brush('metal', 0.0018, 0.66),
  brass: brush('metal', 0.001, 0.81),
  cloth: brush('cloth', 0.0008, 0.37),
  leather: brush('leather', 0.001, 0.38),
  gel: brush('slime', 0.001, 0.9, 0.37),
  tongue: brush('slime', 0.0007, 0.85, 0.1),
  fog: brush('mist', 0.018, 0.45, 0.83),
  fire: brush('ember', 0.013, 0.5, 0.9),
  gem: brush('glass', 0.004, 0.94, 0.25),
  polymer: brush('plastic', 0.0011, 0.55),
};
export const hides = Object.create(null);
function family(names, base, regions = {}, swatches = {}) {
  const inks = new Map();
  for (const [material, colors] of Object.entries(swatches)) {
    if (!tissue[material]) throw new Error(`Unknown tissue: ${material}`);
    for (const c of colors.split(' ')) inks.set('#' + c, tissue[material]);
  }
  for (const code of [base, ...Object.values(regions)])
    if (!tissue[code]) throw new Error(`Unknown tissue: ${code}`);
  const resolve = (joint, pigment, part) => {
    const group = joint.replace(/[LRFB\d]+$/, '');
    return (
      tissue[regions[`${group}/${pigment}`] || regions[part]] ||
      (part === 'point' && pigment === ivory ? tissue.keratin : null) ||
      { nose: tissue.snout, lip: tissue.lip, whisker: tissue.vibrissa, beak: tissue.keratin }[
        part
      ] ||
      inks.get(pigment) ||
      tissue[regions[joint] || regions[group] || base]
    );
  };
  for (const name of names.split(' ')) hides[name] = resolve;
}
// Pikachu/Raichu author each part directly, including the almost bare cheek pouches.
// Starter lines: moist amphibian skin below a plant, fine lizard scales below a flame, and
// keratin plates on a turtle. The plastron and Blastoise's jaw share a pigment, not a material.
family(
  'bulbasaur ivysaur venusaur',
  'amphibian',
  { crest: 'leaf', ear: 'membrane' },
  {
    bark: '93705a',
    petal: 'ea6f8c fde6d6 ea7b9d cf5c85 f195b0 ddad67 edc87c',
    bulb: '5fb35c 47964e',
    lip: '2c6456',
  },
);
family(
  'charmander charmeleon charizard',
  'reptile',
  { wing: 'membrane' },
  {
    soft: 'f3dd94 f8e294 f8e39a',
    lip: '7a3630 a2572c 8f4a25',
    snout: '8a342c b0622f 9a4f25',
    fire: 'df7950 e7844f f9bf5b fbd77a',
  },
);
family(
  'squirtle wartortle blastoise',
  'reptile',
  { 'head/#f1dfa6': 'soft' },
  {
    scute: 'b77a40 f4eed8 f6da80 cfa650 96602f 9c6c42 7f5536 f1dfa6 c3aa72',
    steel: 'b8bec6 39424c',
    mane: 'cfdcf6 e9f0fc d3dff7',
    lip: '3f86a8 3b5f8f',
  },
);
// The roadside birds: contour and flight feathers end at scaled tarsi, talons and bill.
family(
  'pidgey pidgeotto pidgeot spearow fearow',
  'contour',
  {
    head: 'down',
    wing: 'quill',
    tail: 'quill',
    crest: 'quill',
    leg: 'reptile',
    point: 'keratin',
    'leg/#b78345': 'contour',
    'leg/#a56a3e': 'contour',
    'leg/#b58248': 'contour',
  },
  { keratin: 'cc938b' },
);
family(
  'rattata raticate',
  'pelt',
  { head: 'velvet', leg: 'velvet', ear: 'membrane', tail: 'hide' },
  { snout: '7a5a44 7a4a6a', enamel: 'f6dc8a fff9e7' },
);
family(
  'mankey primeape',
  'plush',
  { arm: 'guard', leg: 'guard', ear: 'membrane', tail: 'pelt' },
  { hide: 'a8754f', snout: 'eaa69f a5636a', steel: '6f6d76' },
);
// Forest: caterpillar cuticle bends between segments; adult wing colour is microscopic scales,
// not feathers. The horn and the thin flight membranes of the wasp are separate from its fuzz.
family('caterpie', 'larva', { crest: 'membrane' }, { hide: 'f3e6ad', lip: '3f7f2f' });
family('weedle', 'larva', { point: 'chitin' }, { snout: 'ee5f74', chitin: 'f6f1e0' });
family('metapod kakuna', 'chitin', {}, { optic: '31272f f6f3e0' });
family(
  'butterfree',
  'velvet',
  { wing: 'wingDust' },
  { compound: 'a8343c e0494c f39a98', chitin: '37323f', soft: 'a9d8f0' },
);
family(
  'beedrill',
  'chitin',
  { body: 'velvet', wing: 'membrane' },
  { compound: 'b02f38 f28c8c', keratin: 'f1eee2' },
);
// Mt. Moon and the approach: the stones remain stone right through their limbs. The bat's
// naked wing and mouth are not blue fur. Paras carries a living fungal cap on chitin.
family('geodude graveler onix', 'granite');
family('golem', 'granite', { head: 'reptile', leg: 'reptile', arm: 'reptile' });
family(
  'zubat golbat',
  'velvet',
  { ear: 'membrane', wing: 'membrane', leg: 'hide' },
  { lip: '3a2430 8c3a55', tongue: 'd98297' },
);
family(
  'paras parasect',
  'chitin',
  {},
  { fungus: 'e0533f e8ce9c edcba1 f6d76a d9503f', optic: '31272f f4eedf fff9e7' },
);
family(
  'clefairy clefable jigglypuff wigglytuff',
  'pelt',
  { wing: 'membrane', crest: 'plush', point: 'keratin' },
  { membrane: '3c3038', lip: 'b4566f' },
);
// Early poison, sand and field families. The cobra's hood pattern stays scales, not a second
// pair of wet eyes. Nidoran's quills are hardened shafts, separate from identical-coloured spots.
family('ekans arbok', 'reptile', {}, { tongue: 'd8566a' });
family(
  'sandshrew sandslash',
  'plate',
  { point: 'keratin', ear: 'hide' },
  { keratin: '8f5d3e 7a4d34', soft: 'f9f2de', snout: '4a3f3a' },
);
family(
  'nidoranf nidorina nidoranm nidorino nidoran nidoranmale nidoranfemale',
  'velvet',
  { ear: 'membrane', point: 'keratin' },
  { vibrissa: '5a4a5e' },
);
family(
  'nidoqueen nidoking',
  'plate',
  { ear: 'membrane', point: 'keratin' },
  { soft: 'f5f0e4 f3e4bc', keratin: 'd8d2c2 f1e8d2' },
);
family(
  'vulpix ninetales',
  'guard',
  { head: 'pelt', leg: 'velvet', ear: 'velvet', tail: 'fluff', crest: 'plush' },
  { snout: '3a2c2c 5a3328', membrane: '6b3a2a' },
);
family(
  'oddish gloom vileplume',
  'bulb',
  { crest: 'petal' },
  { leaf: '6fba5c 59a64e 3f8a44', optic: 'c9363c fff9e7', tongue: '8f4a52 e8f2ee', lip: '3a5594' },
);
family(
  'venonat',
  'plush',
  { arm: 'velvet', leg: 'hide' },
  { compound: 'b5303a e45a5c', chitin: 'ddd4cc' },
);
family(
  'venomoth',
  'velvet',
  { wing: 'wingDust' },
  { compound: '7f8fb8 a9bfe0 dfe8f6', chitin: 'c9b3dc' },
);
family('diglett dugtrio', 'velvet', { body: 'rubble' }, { snout: 'ee8f9c' });
family(
  'meowth persian',
  'pelt',
  { head: 'velvet', leg: 'velvet', ear: 'membrane' },
  { snout: '3a3033', brass: 'b98a2f f6cf55 d9a83a', gem: '8f2f36 e0494c', lip: 'c98a84 e9a0a0' },
);
family(
  'psyduck',
  'down',
  { 'leg/#f8ecc4': 'membrane' },
  { keratin: 'f8ecc4 e6d19a b9a676', optic: '31272f fff9e7', mane: '2e2a2a' },
);
family(
  'golduck',
  'velvet',
  { leg: 'amphibian', arm: 'amphibian', crest: 'hide' },
  { keratin: 'f6e9c0 e2cf9c b3a074', gem: '8f2f36 e0494c f6b7ad' },
);
family(
  'growlithe arcanine',
  'guard',
  { head: 'pelt', leg: 'pelt', crest: 'plush', tail: 'fluff' },
  { plush: 'f8e6b4', snout: '5a3a2e', membrane: '6a4a3a' },
);
family(
  'poliwag poliwhirl poliwrath',
  'amphibian',
  { tail: 'fin' },
  { lip: 'ee9a9a c9707a', soft: 'f8f6ee' },
);
family(
  'abra kadabra alakazam',
  'velvet',
  { ear: 'membrane', point: 'keratin' },
  { steel: 'adb6b3 bac3bf 92a3a6 eceadc', scute: '9a6c40 b98a52', mane: 'f3dc84 a8843a' },
);
// Mid-dex. A held object uses its own substance, as does an animal riding another animal.
family(
  'machop machoke machamp',
  'hide',
  {},
  { scute: 'dfcba4', cloth: '3a3740', brass: 'e2b94f f3d572 c9982f' },
);
family(
  'bellsprout weepinbell victreebel',
  'bulb',
  { arm: 'leaf' },
  {
    leaf: '6db45a 5f9a52',
    bark: 'a28b69 9c876b 9b8a67',
    petal: 'ee8f9a e3c94f',
    gel: '7c3048 55202f 705057',
  },
);
family(
  'tentacool tentacruel',
  'gel',
  { point: 'keratin' },
  { gem: 'a82c38 e2484a f8b4ac', soft: 'a3a09b acaaa1' },
);
family(
  'ponyta rapidash',
  'pelt',
  { head: 'velvet', leg: 'velvet' },
  {
    fire: 'e2603c ee8a45 fbc95c',
    keratin: '6f6b6e f4ecd2',
    membrane: 'e9c9a8',
    lip: 'a8977f',
    snout: '8a7a6a',
  },
);
family(
  'slowpoke slowbro',
  'soft',
  { ear: 'membrane' },
  { scute: 'a9a6b0', lip: 'c9768a', snout: 'd9b98a' },
);
family(
  'magnemite magneton',
  'steel',
  {},
  { optic: 'ecebdc 31272f fff9e7', polymer: 'c47973 7d9ec0' },
);
family(
  'farfetchd doduo dodrio',
  'contour',
  {
    wing: 'quill',
    tail: 'quill',
    crest: 'down',
    leg: 'reptile',
    'head/#f2c649': 'keratin',
    point: 'keratin',
  },
  { leaf: '5f9b54 74b062 f5f1dc', keratin: 'b99b7b b8902f', velvet: '3b3437' },
);
family(
  'seel dewgong',
  'velvet',
  { arm: 'hide', tail: 'fin' },
  { keratin: 'efe6c8 fbf8ea', snout: '2a2c33 3a3d44', tongue: 'ee8a94' },
);
family('grimer muk', 'gel', {}, { tongue: '4f3a55 9d8aa3' });
family('shellder cloyster', 'scute', {}, { gel: '3f3a4c 3a3038', tongue: 'ee6f7c', lip: 'd8d0e6' });
family(
  'gastly haunter gengar',
  'fog',
  {},
  { optic: '504659 f6f3e8 e3443f 544653', tongue: '8a3556', enamel: 'fff9e7 8f7d8d' },
);
family(
  'drowzee hypno',
  'pelt',
  { head: 'velvet', ear: 'membrane', arm: 'velvet' },
  { plush: 'fbf8ee', brass: 'd8cfae', cloth: '8f806d' },
);
family('krabby kingler', 'chitin', {}, { optic: '31272f f8f5e8', soft: 'c9b88a' });
family('voltorb electrode', 'polymer', {}, { enamel: 'fff9e7', lip: '31272f' });
family('exeggcute', 'scute', {}, { bulb: 'f3cf5a', lip: 'b98a88' });
family(
  'exeggutor',
  'bark',
  { head: 'bulb', crest: 'bulb', crestTop: 'leaf' },
  { leaf: '5aa64e 6fba5c 3f8a44', lip: '9a7f42' },
);
// Skull mask and club are weathered bone; the SloppyMon behind them is not. The soft tongue,
// newborn in a pouch, calcified egg and living sea-star core likewise keep separate surfaces.
family(
  'cubone marowak',
  'hide',
  {},
  { scute: 'f3efe3 cfc8b4 f0ead8', soft: 'f5e6bc', snout: '4f4238' },
);
family('hitmonlee', 'hide', { point: 'keratin' }, { soft: 'f2e2b8' });
family(
  'hitmonchan',
  'hide',
  {},
  { cloth: 'b9a5de 9a86c8 8d78bc', leather: 'e0473e c23a33', lip: '8a6a52' },
);
family(
  'lickitung',
  'soft',
  { crest: 'tongue', point: 'keratin' },
  { tongue: 'a8505f e88098 c9647e' },
);
family('koffing weezing', 'hide', {}, { fog: '5d4d72', tongue: '6d4560 c8748c' });
family(
  'rhyhorn rhydon',
  'plate',
  { point: 'keratin' },
  { soft: 'ede7d2', scute: '8b939d 8a929c', keratin: 'e6e2d2 ebe6d6 cfc8ae b9b3a0' },
);
family('chansey', 'velvet', { ear: 'plush' }, { scute: 'fbf7ea', soft: 'ee8fab', lip: 'b4566f' });
family('tangela', 'leaf', { leg: 'hide' }, { soft: '2f3340' });
family(
  'kangaskhan',
  'hide',
  { crest: 'velvet', ear: 'membrane' },
  { scute: '5d4534', soft: 'f3dfb2 e6cf9c d5c6cf', lip: '7a5638' },
);
family('horsea seadra', 'plate', { wing: 'fin' }, { soft: 'f9efc4', keratin: 'dccf9c' });
family(
  'goldeen seaking',
  'fish',
  { wing: 'fin', tail: 'fin', point: 'keratin' },
  { lip: 'f0949c 8f4a58', keratin: 'f4ecd6' },
);
family(
  'staryu starmie',
  'amphibian',
  {},
  { brass: 'e9bd50 b98a3c eac88a', gem: 'e0484a ed9ea4 f8d0bb f6b7ab' },
);
family('mrmime', 'soft', { ear: 'mane' }, { leather: '3f5fa8', lip: 'ac7785' });
family('scyther', 'chitin', { wing: 'membrane' }, { keratin: 'e9ecd9 f3eed2' });
family(
  'jynx',
  'soft',
  { crest: 'mane' },
  { mane: 'f6dc78', cloth: 'e0443f', lip: 'ee7fa8 e8689a' },
);
family('electabuzz', 'guard', { ear: 'hide', head: 'velvet', leg: 'pelt', tail: 'pelt' });
family(
  'magmar',
  'reptile',
  { 'head/#f8cc4a': 'keratin', point: 'keratin' },
  { fire: 'df7950 e7844f f9bf5b fbd77a' },
);
family('pinsir', 'chitin', { point: 'keratin', ear: 'keratin' }, { tongue: '2e2628' });
family(
  'tauros',
  'pelt',
  { crest: 'mane', tail: 'plush', ear: 'membrane' },
  { plush: '7a5438', keratin: 'd9d6cc 6f6a66 b8b6ae', snout: '7a5a44' },
);
family(
  'magikarp',
  'fish',
  { wing: 'fin', tail: 'fin' },
  { fin: 'f3cf4e f6ecc6', lip: 'cc9b83 dcaa97 78595a dfb397 e4b9a6', soft: 'dac9a9 bea688' },
);
family(
  'gyarados',
  'plate',
  { crest: 'keratin' },
  { fin: 'f3f5ec ece4c8', keratin: 'dcc88c', tongue: '8c3a4e 55202f d9778a' },
);
family(
  'lapras',
  'amphibian',
  { leg: 'fin', arm: 'fin', ear: 'soft' },
  { scute: '9aa3ad b4bcc4', keratin: 'e9e3d0 f4e6c0' },
);
// The last twenty. Mew's almost invisible fine coat is not Mewtwo's bare hide. Vaporeon has
// fins and wet skin, not the fur of the other three. Even when a crest is blue or red it need
// not be a feather: Articuno's crown is crystalline and Moltres's tail is fire.
family('ditto', 'gel', {}, { optic: '31272f' });
family(
  'eevee jolteon flareon',
  'guard',
  { head: 'pelt', leg: 'velvet', ear: 'velvet', crest: 'plush', tail: 'fluff', tuft: 'plush' },
  { plush: 'f7e8bc fbfaf2 f8dd84', membrane: '5c3a2c 3a3336', lip: '5a3a2a', snout: '2e2626' },
);
family(
  'vaporeon',
  'amphibian',
  { ear: 'fin', crest: 'fin', blade: 'fin' },
  { fin: 'fbfaf2 f3e39a', lip: '5a3a2a', snout: '2e2626' },
);
family('porygon', 'polymer', {}, { optic: 'fff9e7 31272f' });
family(
  'omanyte omastar',
  'amphibian',
  { body: 'scute' },
  {
    scute: 'dccb9b e7d8a9 b9a57c c9b78b efe6c6',
    keratin: 'e9dcb8 f6f0da',
    lip: '4f3a48',
    optic: 'f6f1df 31272f fff9e7',
  },
);
family(
  'kabuto kabutops',
  'chitin',
  { point: 'keratin' },
  { optic: 'c9483f f39274 31272f fff9e7', keratin: 'e2c476 d2d3c9', soft: '2f292d dcc79c' },
);
family('aerodactyl', 'reptile', { wing: 'membrane' }, { tongue: '7a3f55', enamel: 'fff9e7' });
family('snorlax', 'plush', { head: 'pelt', arm: 'guard', leg: 'guard' }, { soft: 'ae926e' });
family(
  'articuno',
  'contour',
  { head: 'down', leg: 'reptile', wing: 'quill', tail: 'quill', crest: 'gem', point: 'keratin' },
  { keratin: '8b96a0 737e88 5d6871' },
);
family(
  'zapdos',
  'contour',
  { head: 'down', leg: 'reptile', wing: 'quill', tail: 'quill', crest: 'quill' },
  { keratin: 'e9ad6c 4b4244' },
);
family(
  'moltres',
  'contour',
  { head: 'down', leg: 'reptile', wing: 'quill', tail: 'fire', crest: 'fire' },
  { fire: 'e56f3b f39a43 f9cf63', keratin: 'b58a5e 5b4a44' },
);
family('dratini dragonair', 'reptile', { ear: 'fin', point: 'keratin' }, { gem: '3f62d8' });
family(
  'dragonite',
  'reptile',
  { wing: 'membrane', ear: 'hide' },
  { soft: 'f9e9b6', keratin: 'dcc68e', optic: '2f3a36' },
);
family('mewtwo', 'soft', {}, { hide: '9b78b6 bfb7cd', lip: '958ca6' });
family('mew', 'velvet', {}, { membrane: 'e59bb2', snout: 'b58394' });
