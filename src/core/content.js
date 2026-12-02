// Compact, original campaign data. Types are lowercase; species and moves use display names.
import { HIDEOUT_TRAINERS } from './hideout.js';
import { towerRival, towerRivalTeam, towerTrainers } from '../story/tower-plan.js';
const moves = Object.create(null);
function hit(name, type, power, pp = 20, extra = {}) {
  const special = ['fire', 'water', 'grass', 'electric', 'ice', 'psychic', 'dragon'].includes(type);
  moves[name] = {
    name,
    type,
    power,
    maxPp: pp,
    accuracy: 100,
    category: special ? 'special' : 'physical',
    ...extra,
  };
}
function technique(name, type, pp, effect, accuracy = 100) {
  hit(name, type, 0, pp, { category: 'status', accuracy, effect });
}
hit('Tackle', 'normal', 35, 35, { accuracy: 95 });
hit('Scratch', 'normal', 40, 35);
hit('Quick Attack', 'normal', 40, 30, { priority: 1 });
hit('Bite', 'normal', 60, 25);
hit('Headbutt', 'normal', 70);
hit('Swift', 'normal', 60);
hit('Body Slam', 'normal', 85, 15);
hit('Slash', 'normal', 75);
hit('Hyper Beam', 'normal', 105, 5, { accuracy: 90 });
hit('Thunder Shock', 'electric', 45, 30);
hit('Thunderbolt', 'electric', 90, 15);
hit('Thunder', 'electric', 110, 10, { accuracy: 75 });
hit('Water Gun', 'water', 40, 25);
hit('Bubble Beam', 'water', 65);
hit('Surf', 'water', 90, 15);
hit('Hydro Pump', 'water', 110, 5, { accuracy: 85 });
hit('Crabhammer', 'water', 90, 10, { accuracy: 90 });
hit('Vine Whip', 'grass', 45, 25);
hit('Razor Leaf', 'grass', 65, 20);
hit('Petal Dance', 'grass', 85, 10);
hit('Absorb', 'grass', 35, 25, { drain: true });
hit('Mega Drain', 'grass', 65, 15, { drain: true });
hit('Ember', 'fire', 40, 25);
hit('Flamethrower', 'fire', 90, 15);
hit('Fire Blast', 'fire', 110, 5, { accuracy: 85 });
hit('Low Kick', 'fighting', 55, 20);
// These two would not change type until the second generation.
hit('Karate Chop', 'normal', 50, 25);
hit('Double Kick', 'fighting', 60, 25);
hit('Submission', 'fighting', 80, 20, { recoil: true });
hit('Rolling Kick', 'fighting', 70, 15, { accuracy: 95 });
hit('Rock Throw', 'rock', 50, 20, { accuracy: 95 });
hit('Rock Slide', 'rock', 75, 15, { accuracy: 90 });
hit('Dig', 'ground', 65, 15);
hit('Earthquake', 'ground', 95, 10);
hit('Bone Club', 'ground', 65, 20, { accuracy: 90 });
hit('Gust', 'normal', 40, 35);
hit('Peck', 'flying', 40, 35);
hit('Wing Attack', 'flying', 60, 25);
hit('Drill Peck', 'flying', 80, 20);
hit('Poison Sting', 'poison', 30, 30);
hit('Acid', 'poison', 50, 25);
hit('Sludge', 'poison', 70, 20);
hit('Leech Life', 'bug', 50, 20, { drain: true });
hit('Twineedle', 'bug', 60, 20);
hit('Pin Missile', 'bug', 65, 15);
hit('Confusion', 'psychic', 50, 25);
hit('Psybeam', 'psychic', 65, 20);
hit('Psychic', 'psychic', 90, 10);
hit('Lick', 'ghost', 40, 30);
hit('Night Shade', 'ghost', 1, 15, { fixed: true });
hit('Aurora Beam', 'ice', 65, 20);
hit('Ice Beam', 'ice', 90, 10);
hit('Blizzard', 'ice', 105, 5, { accuracy: 80 });
hit('Dragon Rage', 'dragon', 60, 15);
hit('Struggle', 'typeless', 45, 1, { recoil: true });
technique('Growl', 'normal', 30, 'foe:attack:-1');
technique('Tail Whip', 'normal', 30, 'foe:defense:-1');
technique('Leer', 'normal', 30, 'foe:defense:-1');
technique('Harden', 'normal', 30, 'self:defense:1');
technique('Barrier', 'psychic', 20, 'self:special:1');
technique('Agility', 'psychic', 20, 'self:speed:2');
technique('Meditate', 'psychic', 20, 'self:attack:1');
technique('Growth', 'normal', 20, 'self:special:1');
technique('String Shot', 'bug', 25, 'foe:speed:-1');
technique('Thunder Wave', 'electric', 15, 'paralysis');
technique('Sleep Powder', 'grass', 10, 'sleep', 75);
technique('Hypnosis', 'psychic', 10, 'sleep', 70);
technique('Poison Powder', 'poison', 15, 'poison', 85);
technique('Recover', 'normal', 5, 'heal');
hit('Pound', 'normal', 40, 35);
hit('Stomp', 'normal', 65);
hit('Tri Attack', 'normal', 80, 10);
hit('Horn Attack', 'normal', 65, 25);
hit('Fire Punch', 'fire', 75, 15);
hit('Rage', 'normal', 35, 20);
hit('Mega Punch', 'normal', 80, 20, { accuracy: 85 });
hit('Fly', 'flying', 75, 15, { accuracy: 95 });
technique('Sing', 'normal', 15, 'sleep', 70);
technique('Spore', 'grass', 10, 'sleep');
technique('Soft-Boiled', 'normal', 5, 'heal');
technique('Amnesia', 'psychic', 10, 'self:special:2');
technique('Withdraw', 'water', 20, 'self:defense:1');
technique('Transform', 'normal', 10, 'transform');
export const MOVES = Object.freeze(moves);

// Each column is a move slot; upgrades replace that slot, never the only coverage move.
const kits = {
  pika: [
    'Thunder Shock>Thunderbolt@14',
    'Quick Attack',
    'Growl>Thunder Wave@7',
    'Swift@11>Thunder@33',
  ],
  bird: ['Gust>Wing Attack@11>Drill Peck@25', 'Quick Attack', 'Growl>Agility@15', 'Swift@14'],
  rat: ['Tackle>Headbutt@9>Body Slam@21', 'Quick Attack', 'Tail Whip', 'Bite@7'],
  ape: ['Low Kick>Submission@26', 'Scratch>Karate Chop@11>Slash@17', 'Leer', 'Rock Slide@19'],
  catbug: ['Tackle', 'String Shot'],
  cocoon: ['Tackle', 'Harden'],
  butterfly: [
    'Confusion>Psybeam@15>Psychic@28',
    'Gust>Wing Attack@16',
    'Sleep Powder',
    'Mega Drain@17',
  ],
  weedle: ['Poison Sting', 'String Shot'],
  bee: ['Twineedle>Pin Missile@19', 'Poison Sting>Sludge@20', 'Agility@14'],
  scythe: ['Quick Attack>Slash@19', 'Wing Attack', 'Agility@17', 'Leer'],
  stag: ['Low Kick>Submission@23', 'Scratch>Slash@17', 'Harden', 'Body Slam@21'],
  nido: ['Double Kick', 'Poison Sting>Sludge@18', 'Leer', 'Dig@16>Earthquake@28'],
  ground: ['Scratch>Slash@18', 'Dig>Earthquake@24', 'Growl>Harden@10', 'Rock Slide@21'],
  rock: ['Rock Throw>Rock Slide@20', 'Tackle>Dig@11>Earthquake@26', 'Harden', 'Headbutt@12'],
  bat: ['Leech Life', 'Gust>Wing Attack@14', 'Bite@10', 'Harden@13'],
  fairy: ['Tackle>Body Slam@17', 'Growl', 'Confusion@10>Psybeam@20', 'Ice Beam@25'],
  bulb: [
    'Vine Whip>Razor Leaf@15>Petal Dance@29',
    'Tackle>Body Slam@20',
    'Growl>Sleep Powder@14',
    'Poison Powder@10',
  ],
  leaf: [
    'Absorb>Mega Drain@15>Petal Dance@27',
    'Acid>Sludge@23',
    'Poison Powder>Sleep Powder@18',
    'Growth@13',
  ],
  vine: ['Vine Whip>Razor Leaf@14', 'Tackle>Body Slam@20', 'Growth', 'Sleep Powder@17'],
  lizard: ['Ember>Flamethrower@20', 'Scratch>Slash@15', 'Growl>Leer@13', 'Wing Attack@32'],
  fire: ['Ember>Flamethrower@18>Fire Blast@32', 'Quick Attack>Body Slam@22', 'Leer', 'Bite@13'],
  turtle: [
    'Water Gun>Bubble Beam@14>Surf@25',
    'Tackle>Bite@13',
    'Tail Whip>Harden@14',
    'Ice Beam@27',
  ],
  star: ['Water Gun>Bubble Beam@11>Surf@25', 'Tackle>Swift@15', 'Harden>Recover@19', 'Psybeam@17'],
  jelly: [
    'Water Gun>Bubble Beam@13>Surf@24',
    'Acid>Sludge@18',
    'Poison Sting>Barrier@14',
    'Ice Beam@26',
  ],
  crab: ['Water Gun>Bubble Beam@13>Crabhammer@22', 'Scratch>Body Slam@19', 'Harden', 'Leer@12'],
  duck: [
    'Water Gun>Bubble Beam@13>Surf@25',
    'Confusion>Psybeam@21',
    'Scratch>Headbutt@16',
    'Tail Whip',
  ],
  polly: ['Water Gun>Bubble Beam@13>Surf@25', 'Tackle>Body Slam@16', 'Hypnosis', 'Double Kick@21'],
  spark: ['Thunder Shock>Thunderbolt@19', 'Tackle>Swift@14', 'Thunder Wave', 'Agility@21'],
  snake: ['Poison Sting>Acid@12>Sludge@21', 'Bite', 'Leer', 'Dig@19'],
  smog: ['Sludge', 'Tackle>Body Slam@19', 'Poison Powder', 'Harden@13'],
  cat: ['Scratch>Slash@17', 'Bite', 'Growl>Agility@16', 'Swift@15'],
  eevee: ['Tackle>Body Slam@23', 'Quick Attack@8', 'Tail Whip', 'Bite@10'],
  foxwater: ['Surf', 'Aurora Beam', 'Quick Attack', 'Tail Whip'],
  foxfire: ['Flamethrower', 'Quick Attack', 'Bite', 'Leer'],
  foxspark: ['Thunderbolt', 'Double Kick', 'Quick Attack', 'Thunder Wave'],
  mind: ['Confusion>Psybeam@15>Psychic@25', 'Barrier', 'Recover@22', 'Swift@16'],
  champ: ['Low Kick>Submission@25', 'Tackle>Karate Chop@13>Body Slam@21', 'Leer', 'Rock Slide@23'],
  kick: ['Double Kick>Rolling Kick@22', 'Headbutt', 'Meditate', 'Submission@25'],
  punch: ['Karate Chop', 'Headbutt', 'Agility', 'Submission@25'],
  ghost: ['Lick>Night Shade@17', 'Confusion>Psybeam@18>Psychic@29', 'Hypnosis', 'Sludge@21'],
  ice: ['Aurora Beam>Ice Beam@24', 'Water Gun>Surf@25', 'Growl', 'Body Slam@19'],
  jynx: ['Aurora Beam>Ice Beam@24', 'Confusion>Psychic@25', 'Body Slam@20', 'Hypnosis@18'],
  ox: ['Tackle>Headbutt@15>Body Slam@23', 'Leer', 'Dig@18>Earthquake@29', 'Rock Slide@25'],
  bug: [
    'Leech Life',
    'Confusion>Psybeam@15>Psychic@26',
    'Poison Powder>Sleep Powder@17',
    'Gust@12',
  ],
  fish: ['Tackle'],
  sea: ['Water Gun>Surf@23', 'Bite>Body Slam@24', 'Dragon Rage@19', 'Ice Beam@27'],
  dragon: ['Dragon Rage', 'Thunder Wave>Thunderbolt@32', 'Agility', 'Wing Attack@32'],
  fossil: ['Wing Attack>Drill Peck@30', 'Rock Slide', 'Bite', 'Agility'],
  sleep: ['Body Slam', 'Headbutt', 'Harden', 'Earthquake@26'],
  bone: ['Bone Club>Earthquake@25', 'Headbutt', 'Growl>Leer@13', 'Rock Slide@23'],
  palm: ['Confusion>Psychic@26', 'Absorb>Mega Drain@18', 'Hypnosis', 'Growth@16'],
  balloon: ['Pound>Body Slam@19', 'Sing', 'Harden@10', 'Ice Beam@24'],
  mushroom: ['Scratch>Slash@20', 'Leech Life', 'Mega Drain@13', 'Spore@16'],
  leek: ['Peck>Wing Attack@15', 'Leer', 'Slash@18', 'Agility@22'],
  dodo: ['Peck>Drill Peck@21', 'Growl>Agility@20', 'Tri Attack@15'],
  sludge: ['Pound>Body Slam@20', 'Sludge', 'Harden', 'Thunderbolt@26'],
  shell: ['Tackle>Body Slam@20', 'Withdraw', 'Water Gun>Surf@24', 'Aurora Beam@15>Ice Beam@26'],
  dream: ['Pound>Headbutt@14', 'Confusion>Psychic@24', 'Hypnosis', 'Meditate@14'],
  tongue: ['Stomp>Body Slam@22', 'Growl', 'Surf@18', 'Earthquake@28'],
  egg: ['Pound>Body Slam@23', 'Sing', 'Soft-Boiled@14', 'Ice Beam@24'],
  kangaroo: ['Rage>Body Slam@21', 'Bite', 'Tail Whip', 'Earthquake@25'],
  seahorse: ['Water Gun>Bubble Beam@15>Hydro Pump@27', 'Leer', 'Swift@16', 'Ice Beam@25'],
  goldfish: ['Peck', 'Water Gun>Surf@22', 'Tail Whip', 'Horn Attack@13'],
  mime: ['Confusion>Psychic@23', 'Barrier', 'Meditate@11', 'Thunderbolt@25'],
  ember: ['Ember>Flamethrower@24', 'Fire Punch@14', 'Leer', 'Psychic@27'],
  shapeshift: ['Transform'],
  polygon: ['Tackle>Tri Attack@20', 'Psybeam@12', 'Recover@16', 'Agility@24'],
  helix: ['Water Gun>Surf@24', 'Withdraw', 'Horn Attack@15', 'Ice Beam@27'],
  dome: ['Scratch>Slash@22', 'Harden', 'Absorb>Mega Drain@18', 'Surf@24'],
  icebird: ['Ice Beam', 'Peck>Fly@24', 'Agility@20', 'Blizzard@28'],
  stormbird: ['Thunder Shock>Thunderbolt@23', 'Drill Peck', 'Thunder Wave@18', 'Thunder@29'],
  flamebird: ['Ember>Flamethrower@23', 'Peck>Fly@24', 'Agility@20', 'Fire Blast@29'],
  genetic: ['Confusion>Psychic@25', 'Barrier', 'Recover@25', 'Swift@18>Amnesia@34'],
  mythical: ['Pound>Body Slam@23', 'Confusion@10>Psychic@25', 'Mega Punch@18', 'Thunderbolt@30'],
};
// name, types, base HP/attack/defense/special/speed, kit, optional field-guide evolution.
const roster = [
  ['Pikachu', 'electric', [35, 55, 30, 50, 90], 'pika'],
  ['Raichu', 'electric', [60, 90, 55, 90, 100], 'pika'],
  ['Pidgey', 'normal/flying', [40, 45, 40, 35, 56], 'bird', 16, 'Pidgeotto'],
  ['Pidgeotto', 'normal/flying', [63, 60, 55, 50, 71], 'bird', 30, 'Pidgeot'],
  ['Pidgeot', 'normal/flying', [83, 80, 75, 70, 91], 'bird'],
  ['Spearow', 'normal/flying', [40, 60, 30, 31, 70], 'bird', 20, 'Fearow'],
  ['Fearow', 'normal/flying', [65, 90, 65, 61, 100], 'bird'],
  ['Rattata', 'normal', [30, 56, 35, 25, 72], 'rat', 18, 'Raticate'],
  ['Raticate', 'normal', [55, 81, 60, 50, 97], 'rat'],
  ['Mankey', 'fighting', [40, 80, 35, 35, 70], 'ape', 26, 'Primeape'],
  ['Primeape', 'fighting', [65, 105, 60, 60, 95], 'ape'],
  ['Caterpie', 'bug', [45, 30, 35, 20, 45], 'catbug', 7, 'Metapod'],
  ['Metapod', 'bug', [50, 20, 55, 25, 30], 'cocoon', 10, 'Butterfree'],
  ['Butterfree', 'bug/flying', [60, 45, 50, 80, 70], 'butterfly'],
  ['Weedle', 'bug/poison', [40, 35, 30, 20, 50], 'weedle', 7, 'Kakuna'],
  ['Kakuna', 'bug/poison', [45, 25, 50, 25, 35], 'cocoon', 10, 'Beedrill'],
  ['Beedrill', 'bug/poison', [65, 80, 40, 45, 75], 'bee'],
  ['Nidoran♂', 'poison', [46, 57, 40, 40, 50], 'nido', 16, 'Nidorino'],
  ['Nidorino', 'poison', [61, 72, 57, 55, 65], 'nido', 26, 'Nidoking'],
  ['Nidoking', 'poison/ground', [81, 92, 77, 75, 85], 'nido'],
  ['Nidoran♀', 'poison', [55, 47, 52, 40, 41], 'nido', 16, 'Nidorina'],
  ['Nidorina', 'poison', [70, 62, 67, 55, 56], 'nido', 26, 'Nidoqueen'],
  ['Nidoqueen', 'poison/ground', [90, 82, 87, 75, 76], 'nido'],
  ['Sandshrew', 'ground', [50, 75, 85, 30, 40], 'ground', 20, 'Sandslash'],
  ['Sandslash', 'ground', [75, 100, 110, 55, 65], 'ground'],
  ['Diglett', 'ground', [10, 55, 25, 45, 95], 'ground', 24, 'Dugtrio'],
  ['Dugtrio', 'ground', [35, 80, 50, 70, 120], 'ground'],
  ['Geodude', 'rock/ground', [40, 80, 100, 30, 20], 'rock', 23, 'Graveler'],
  ['Graveler', 'rock/ground', [55, 95, 115, 45, 35], 'rock', 33, 'Golem'],
  ['Golem', 'rock/ground', [80, 110, 130, 55, 45], 'rock'],
  ['Onix', 'rock/ground', [35, 45, 160, 30, 70], 'rock'],
  ['Zubat', 'poison/flying', [40, 45, 35, 40, 55], 'bat', 21, 'Golbat'],
  ['Golbat', 'poison/flying', [75, 80, 70, 75, 90], 'bat'],
  ['Clefairy', 'normal', [70, 45, 48, 60, 35], 'fairy', 25, 'Clefable'],
  ['Clefable', 'normal', [95, 70, 73, 85, 60], 'fairy'],
  ['Bulbasaur', 'grass/poison', [45, 49, 49, 65, 45], 'bulb', 16, 'Ivysaur'],
  ['Ivysaur', 'grass/poison', [60, 62, 63, 80, 60], 'bulb', 32, 'Venusaur'],
  ['Venusaur', 'grass/poison', [80, 82, 83, 100, 80], 'bulb'],
  ['Charmander', 'fire', [39, 52, 43, 50, 65], 'lizard', 16, 'Charmeleon'],
  ['Charmeleon', 'fire', [58, 64, 58, 65, 80], 'lizard', 32, 'Charizard'],
  ['Charizard', 'fire/flying', [78, 84, 78, 85, 100], 'lizard'],
  ['Squirtle', 'water', [44, 48, 65, 50, 43], 'turtle', 16, 'Wartortle'],
  ['Wartortle', 'water', [59, 63, 80, 65, 58], 'turtle', 32, 'Blastoise'],
  ['Blastoise', 'water', [79, 83, 100, 85, 78], 'turtle'],
  ['Oddish', 'grass/poison', [45, 50, 55, 75, 30], 'leaf', 19, 'Gloom'],
  ['Gloom', 'grass/poison', [60, 65, 70, 85, 40], 'leaf', 29, 'Vileplume'],
  ['Vileplume', 'grass/poison', [75, 80, 85, 100, 50], 'leaf'],
  ['Bellsprout', 'grass/poison', [50, 75, 35, 70, 40], 'leaf', 19, 'Weepinbell'],
  ['Weepinbell', 'grass/poison', [65, 90, 50, 85, 55], 'leaf', 29, 'Victreebel'],
  ['Victreebel', 'grass/poison', [80, 105, 65, 100, 70], 'leaf'],
  ['Tangela', 'grass', [65, 55, 115, 100, 60], 'vine'],
  ['Vulpix', 'fire', [38, 41, 40, 65, 65], 'fire', 24, 'Ninetales'],
  ['Ninetales', 'fire', [73, 76, 75, 100, 100], 'fire'],
  ['Growlithe', 'fire', [55, 70, 45, 50, 60], 'fire', 26, 'Arcanine'],
  ['Arcanine', 'fire', [90, 110, 80, 80, 95], 'fire'],
  ['Ponyta', 'fire', [50, 85, 55, 65, 90], 'fire', 28, 'Rapidash'],
  ['Rapidash', 'fire', [65, 100, 70, 80, 105], 'fire'],
  ['Staryu', 'water', [30, 45, 55, 70, 85], 'star', 22, 'Starmie'],
  ['Starmie', 'water/psychic', [60, 75, 85, 100, 115], 'star'],
  ['Tentacool', 'water/poison', [40, 40, 35, 100, 70], 'jelly', 26, 'Tentacruel'],
  ['Tentacruel', 'water/poison', [80, 70, 65, 120, 100], 'jelly'],
  ['Krabby', 'water', [30, 105, 90, 25, 50], 'crab', 24, 'Kingler'],
  ['Kingler', 'water', [55, 130, 115, 50, 75], 'crab'],
  ['Psyduck', 'water', [50, 52, 48, 50, 55], 'duck', 26, 'Golduck'],
  ['Golduck', 'water', [80, 82, 78, 80, 85], 'duck'],
  ['Poliwag', 'water', [40, 50, 40, 40, 90], 'polly', 20, 'Poliwhirl'],
  ['Poliwhirl', 'water', [65, 65, 65, 50, 90], 'polly', 30, 'Poliwrath'],
  ['Poliwrath', 'water/fighting', [90, 85, 95, 70, 70], 'polly'],
  ['Magnemite', 'electric', [25, 35, 70, 95, 45], 'spark', 27, 'Magneton'],
  ['Magneton', 'electric', [50, 60, 95, 120, 70], 'spark'],
  ['Voltorb', 'electric', [40, 30, 50, 55, 100], 'spark', 27, 'Electrode'],
  ['Electrode', 'electric', [60, 50, 70, 80, 140], 'spark'],
  ['Electabuzz', 'electric', [65, 83, 57, 85, 105], 'spark'],
  ['Ekans', 'poison', [35, 60, 44, 40, 55], 'snake', 20, 'Arbok'],
  ['Arbok', 'poison', [60, 85, 69, 65, 80], 'snake'],
  ['Koffing', 'poison', [40, 65, 95, 60, 35], 'smog', 28, 'Weezing'],
  ['Weezing', 'poison', [65, 90, 120, 85, 60], 'smog'],
  ['Meowth', 'normal', [40, 45, 35, 40, 90], 'cat', 23, 'Persian'],
  ['Persian', 'normal', [65, 70, 60, 65, 115], 'cat'],
  ['Eevee', 'normal', [55, 55, 50, 65, 55], 'eevee'],
  ['Jolteon', 'electric', [65, 65, 60, 110, 130], 'foxspark'],
  ['Flareon', 'fire', [65, 130, 60, 110, 65], 'foxfire'],
  ['Vaporeon', 'water', [130, 65, 60, 110, 65], 'foxwater'],
  ['Abra', 'psychic', [25, 20, 15, 105, 90], 'mind', 16, 'Kadabra'],
  ['Kadabra', 'psychic', [40, 35, 30, 120, 105], 'mind', 29, 'Alakazam'],
  ['Alakazam', 'psychic', [55, 50, 45, 135, 120], 'mind'],
  ['Machop', 'fighting', [70, 80, 50, 35, 35], 'champ', 24, 'Machoke'],
  ['Machoke', 'fighting', [80, 100, 70, 50, 45], 'champ', 33, 'Machamp'],
  ['Machamp', 'fighting', [90, 130, 80, 65, 55], 'champ'],
  ['Hitmonlee', 'fighting', [50, 120, 53, 35, 87], 'kick'],
  ['Hitmonchan', 'fighting', [50, 105, 79, 35, 76], 'punch'],
  ['Gastly', 'ghost/poison', [30, 35, 30, 100, 80], 'ghost', 23, 'Haunter'],
  ['Haunter', 'ghost/poison', [45, 50, 45, 115, 95], 'ghost', 32, 'Gengar'],
  ['Gengar', 'ghost/poison', [60, 65, 60, 130, 110], 'ghost'],
  ['Seel', 'water', [65, 45, 55, 70, 45], 'ice', 27, 'Dewgong'],
  ['Dewgong', 'water/ice', [90, 70, 80, 95, 70], 'ice'],
  ['Cloyster', 'water/ice', [50, 95, 180, 85, 70], 'ice'],
  ['Lapras', 'water/ice', [130, 85, 80, 95, 60], 'ice'],
  ['Jynx', 'ice/psychic', [65, 50, 35, 95, 95], 'jynx'],
  ['Slowbro', 'water/psychic', [95, 75, 110, 80, 30], 'duck'],
  ['Rhyhorn', 'ground/rock', [80, 85, 95, 30, 25], 'ox', 30, 'Rhydon'],
  ['Rhydon', 'ground/rock', [105, 130, 120, 45, 40], 'ox'],
  ['Tauros', 'normal', [75, 100, 95, 70, 110], 'ox'],
  ['Venonat', 'bug/poison', [60, 55, 50, 40, 45], 'bug', 22, 'Venomoth'],
  ['Venomoth', 'bug/poison', [70, 65, 60, 90, 90], 'bug'],
  ['Scyther', 'bug/flying', [70, 110, 80, 55, 105], 'scythe'],
  ['Pinsir', 'bug', [65, 125, 100, 55, 85], 'stag'],
  ['Magikarp', 'water', [20, 10, 55, 20, 80], 'fish', 20, 'Gyarados'],
  ['Gyarados', 'water/flying', [95, 125, 79, 100, 81], 'sea'],
  ['Dratini', 'dragon', [41, 64, 45, 50, 50], 'dragon', 26, 'Dragonair'],
  ['Dragonair', 'dragon', [61, 84, 65, 70, 70], 'dragon', 35, 'Dragonite'],
  ['Dragonite', 'dragon/flying', [91, 134, 95, 100, 80], 'dragon'],
  ['Aerodactyl', 'rock/flying', [80, 105, 65, 60, 130], 'fossil'],
  ['Snorlax', 'normal', [160, 110, 65, 65, 30], 'sleep'],
  ['Cubone', 'ground', [50, 50, 95, 40, 35], 'bone', 24, 'Marowak'],
  ['Marowak', 'ground', [60, 80, 110, 50, 45], 'bone'],
  ['Exeggcute', 'grass/psychic', [60, 40, 80, 60, 40], 'palm', 25, 'Exeggutor'],
  ['Exeggutor', 'grass/psychic', [95, 95, 85, 125, 55], 'palm'],
];
// The remaining Kanto register; five-stat tuples are Gen I HP / Attack / Defense / Special / Speed.
roster.push(
  ['Jigglypuff', 'normal', [115, 45, 20, 25, 20], 'balloon', 24, 'Wigglytuff'],
  ['Wigglytuff', 'normal', [140, 70, 45, 50, 45], 'balloon'],
  ['Paras', 'bug/grass', [35, 70, 55, 55, 25], 'mushroom', 24, 'Parasect'],
  ['Parasect', 'bug/grass', [60, 95, 80, 80, 30], 'mushroom'],
  ['Slowpoke', 'water/psychic', [90, 65, 65, 40, 15], 'duck', 30, 'Slowbro'],
  ["Farfetch'd", 'normal/flying', [52, 65, 55, 58, 60], 'leek'],
  ['Doduo', 'normal/flying', [35, 85, 45, 35, 75], 'dodo', 29, 'Dodrio'],
  ['Dodrio', 'normal/flying', [60, 110, 70, 60, 100], 'dodo'],
  ['Grimer', 'poison', [80, 80, 50, 40, 25], 'sludge', 31, 'Muk'],
  ['Muk', 'poison', [105, 105, 75, 65, 50], 'sludge'],
  ['Shellder', 'water', [30, 65, 100, 45, 40], 'shell', 25, 'Cloyster'],
  ['Drowzee', 'psychic', [60, 48, 45, 90, 42], 'dream', 26, 'Hypno'],
  ['Hypno', 'psychic', [85, 73, 70, 115, 67], 'dream'],
  ['Lickitung', 'normal', [90, 55, 75, 60, 30], 'tongue'],
  ['Chansey', 'normal', [250, 5, 5, 105, 50], 'egg'],
  ['Kangaskhan', 'normal', [105, 95, 80, 40, 90], 'kangaroo'],
  ['Horsea', 'water', [30, 40, 70, 70, 60], 'seahorse', 29, 'Seadra'],
  ['Seadra', 'water', [55, 65, 95, 95, 85], 'seahorse'],
  ['Goldeen', 'water', [45, 67, 60, 50, 63], 'goldfish', 28, 'Seaking'],
  ['Seaking', 'water', [80, 92, 65, 80, 68], 'goldfish'],
  ['Mr. Mime', 'psychic', [40, 45, 65, 100, 90], 'mime'],
  ['Magmar', 'fire', [65, 95, 57, 85, 93], 'ember'],
  ['Ditto', 'normal', [48, 48, 48, 48, 48], 'shapeshift'],
  ['Porygon', 'normal', [65, 60, 70, 75, 40], 'polygon'],
  ['Omanyte', 'rock/water', [35, 40, 100, 90, 35], 'helix', 40, 'Omastar'],
  ['Omastar', 'rock/water', [70, 60, 125, 115, 55], 'helix'],
  ['Kabuto', 'rock/water', [30, 80, 90, 45, 55], 'dome', 40, 'Kabutops'],
  ['Kabutops', 'rock/water', [60, 115, 105, 70, 80], 'dome'],
  ['Articuno', 'ice/flying', [90, 85, 100, 125, 85], 'icebird'],
  ['Zapdos', 'electric/flying', [90, 90, 85, 125, 100], 'stormbird'],
  ['Moltres', 'fire/flying', [90, 100, 90, 125, 90], 'flamebird'],
  ['Mewtwo', 'psychic', [106, 110, 90, 154, 130], 'genetic'],
  ['Mew', 'psychic', [100, 100, 100, 100, 100], 'mythical'],
);
const parsedKits = Object.fromEntries(
  Object.entries(kits).map(([id, slots]) => [
    id,
    slots.map((slot) =>
      slot.split('>').map((token) => {
        const [name, level = '1'] = token.split('@');
        return { name, level: Number(level) };
      }),
    ),
  ]),
);
export const SPECIES = Object.freeze(
  Object.fromEntries(
    roster.map(([name, types, base, kit, at, into]) => [
      name,
      {
        name,
        types: types.split('/'),
        base,
        learnset: parsedKits[kit],
        evolution: into ? { level: at, species: into } : null,
      },
    ]),
  ),
);

export const speciesNames = Object.freeze(Object.keys(SPECIES));

// Compact route levels and merged Red/Blue/Yellow habitats: no link trade is needed for a version-exclusive species.
// Families unavailable in Yellow, such as Weedle, Ekans and Meowth, join the field pools; trade evolutions use levels.
// Shell fossils are expedition gifts; legends are stationary encounters. Oak hosts Yellow’s event-only Mew after the League.
function biome(name, min, max, pool) {
  return { name, min, max, pool };
}
export const BIOMES = {
  route1: biome('Route 1', 2, 5, [
    ['Pidgey', 52],
    ['Rattata', 39],
    ['Spearow', 9],
  ]),
  route2: biome('Route 2', 5, 8, [
    ['Mankey', 42],
    ['Nidoran♂', 16],
    ['Nidoran♀', 16],
    ['Pidgey', 16],
    ['Rattata', 10],
  ]),
  forest: biome('Viridian Forest', 5, 9, [
    ['Caterpie', 32],
    ['Pidgey', 16],
    ['Metapod', 16],
    ['Weedle', 15],
    ['Oddish', 12],
    ['Butterfree', 9],
    ['Paras', 8],
  ]),
  mountain: biome('Mt. Moon', 8, 13, [
    ['Geodude', 32],
    ['Zubat', 26],
    ['Sandshrew', 18],
    ['Machop', 12],
    ['Clefairy', 12],
    ['Jigglypuff', 9],
    ['Paras', 7],
  ]),
  cave: biome('Rock Tunnel', 12, 18, [
    ['Diglett', 28],
    ['Geodude', 22],
    ['Zubat', 18],
    ['Machop', 14],
    ['Cubone', 11],
    ['Onix', 7],
  ]),
  coast: biome('Coastal routes', 12, 19, [
    ['Poliwag', 22],
    ['Tentacool', 21],
    ['Krabby', 17],
    ['Staryu', 16],
    ['Psyduck', 13],
    ['Magikarp', 8],
    ['Slowbro', 3],
    ['Slowpoke', 10],
    ['Shellder', 8],
    ['Horsea', 10],
    ['Goldeen', 10],
  ]),
  meadow: biome('Central meadows', 15, 21, [
    ['Oddish', 16],
    ['Growlithe', 15],
    ['Bellsprout', 14],
    ['Abra', 13],
    ['Meowth', 11],
    ['Vulpix', 10],
    ['Pidgeotto', 8],
    ['Ekans', 6],
    ['Tangela', 4],
    ['Eevee', 3],
    ["Farfetch'd", 6],
    ['Doduo', 8],
    ['Drowzee', 9],
    ['Mr. Mime', 3],
    ['Ditto', 4],
  ]),
  marsh: biome('Safari marsh', 18, 25, [
    ['Venonat', 18],
    ['Rhyhorn', 17],
    ['Exeggcute', 16],
    ['Gastly', 14],
    ['Tauros', 11],
    ['Scyther', 9],
    ['Pinsir', 8],
    ['Dratini', 7],
    ['Lickitung', 5],
    ['Chansey', 3],
    ['Kangaskhan', 4],
  ]),
  power: biome('Power Plant', 19, 26, [
    ['Magnemite', 26],
    ['Voltorb', 22],
    ['Pikachu', 17],
    ['Electabuzz', 13],
    ['Koffing', 13],
    ['Raichu', 6],
    ['Jolteon', 3],
    ['Grimer', 8],
    ['Porygon', 3],
  ]),
  island: biome('Cinnabar shores', 23, 30, [
    ['Seel', 15],
    ['Ponyta', 14],
    ['Growlithe', 14],
    ['Tentacruel', 13],
    ['Golduck', 11],
    ['Dewgong', 7],
    ['Lapras', 6],
    ['Cloyster', 6],
    ['Jynx', 5],
    ['Vaporeon', 5],
    ['Flareon', 4],
    ['Magmar', 7],
  ]),
  plateau: biome('Victory Road', 27, 34, [
    ['Graveler', 18],
    ['Machoke', 16],
    ['Marowak', 15],
    ['Golbat', 15],
    ['Primeape', 12],
    ['Rhydon', 8],
    ['Dragonair', 5],
    ['Hitmonlee', 4],
    ['Hitmonchan', 4],
    ['Aerodactyl', 3],
  ]),
};
export const biomePools = Object.freeze(
  Object.fromEntries(
    Object.entries(BIOMES).map(([id, field]) => [
      id,
      Object.freeze(field.pool.map(([name]) => name)),
    ]),
  ),
);
function trainer(id, name, payout, team, fields = {}) {
  return { id, name, payout, team, ...fields };
}
export const GYMS = [
  trainer(
    'gym-pewter',
    'Brock',
    480,
    [
      ['Geodude', 6],
      ['Onix', 8],
    ],
    {
      city: 'Pewter',
      type: 'rock',
      badge: 'Boulder Badge',
      hint: 'Route 2 Mankey knows Low Kick. Electric attacks cannot reach Ground types.',
    },
  ),
  trainer(
    'gym-cerulean',
    'Misty',
    620,
    [
      ['Staryu', 10],
      ['Starmie', 12],
    ],
    {
      city: 'Cerulean',
      type: 'water',
      badge: 'Cascade Badge',
      hint: 'Take the trail past Mt. Moon. Pikachu has the spark for this one.',
    },
  ),
  trainer('gym-vermilion', 'Lt. Surge', 750, [['Raichu', 15]], {
    city: 'Vermilion',
    type: 'electric',
    badge: 'Thunder Badge',
    hint: 'Follow the road south. A Ground partner can shrug off Raichu’s electricity.',
  }),
  trainer(
    'gym-celadon',
    'Erika',
    900,
    [
      ['Tangela', 16],
      ['Weepinbell', 17],
      ['Gloom', 18],
    ],
    {
      city: 'Celadon',
      type: 'grass',
      badge: 'Rainbow Badge',
      hint: 'Try a Fire or Flying partner against the greenhouse team.',
    },
  ),
  trainer(
    'gym-fuchsia',
    'Koga',
    1050,
    [
      ['Venonat', 19],
      ['Venonat', 20],
      ['Venomoth', 21],
    ],
    {
      city: 'Fuchsia',
      type: 'poison',
      badge: 'Soul Badge',
      hint: 'Head south to the marsh. Flying and Psychic attacks cut through Koga’s bugs.',
    },
  ),
  trainer(
    'gym-saffron',
    'Sabrina',
    1200,
    [
      ['Abra', 21],
      ['Kadabra', 22],
      ['Alakazam', 23],
    ],
    {
      city: 'Saffron',
      type: 'psychic',
      badge: 'Marsh Badge',
      hint: 'Turn inland. Bug moves and a strong physical attacker can break her concentration.',
    },
  ),
  trainer(
    'gym-cinnabar',
    'Blaine',
    1350,
    [
      ['Ninetales', 23],
      ['Rapidash', 24],
      ['Arcanine', 25],
    ],
    {
      city: 'Cinnabar',
      type: 'fire',
      badge: 'Volcano Badge',
      hint: 'Travel to the island. Bring Water or Ground moves.',
    },
  ),
  trainer(
    'gym-viridian',
    'Giovanni',
    1600,
    [
      ['Dugtrio', 25],
      ['Persian', 26],
      ['Nidoqueen', 26],
      ['Nidoking', 27],
      ['Rhydon', 28],
    ],
    {
      city: 'Viridian',
      type: 'ground',
      badge: 'Earth Badge',
      hint: 'Return to the first city. Water and Grass are excellent against Rhydon.',
    },
  ),
];
export const LEAGUE = [
  trainer('league-lorelei', 'Lorelei', 1200, [
    ['Dewgong', 28],
    ['Cloyster', 28],
    ['Slowbro', 29],
    ['Jynx', 29],
    ['Lapras', 30],
  ]),
  trainer('league-bruno', 'Bruno', 1250, [
    ['Onix', 29],
    ['Hitmonchan', 29],
    ['Hitmonlee', 30],
    ['Onix', 30],
    ['Machamp', 31],
  ]),
  trainer('league-agatha', 'Agatha', 1300, [
    ['Gengar', 30],
    ['Golbat', 30],
    ['Haunter', 31],
    ['Arbok', 31],
    ['Gengar', 32],
  ]),
  trainer('league-lance', 'Lance', 1400, [
    ['Gyarados', 31],
    ['Dragonair', 32],
    ['Dragonair', 32],
    ['Aerodactyl', 33],
    ['Dragonite', 34],
  ]),
  trainer('league-champion', 'Champion Blue', 2400, [
    ['Sandslash', 32],
    ['Alakazam', 33],
    ['Exeggutor', 33],
    ['Cloyster', 34],
    ['Ninetales', 34],
    ['Jolteon', 35],
  ]),
];
export const TRAINERS = Object.fromEntries(
  [
    ...GYMS,
    ...LEAGUE,
    ...HIDEOUT_TRAINERS,
    trainer('blue', 'Blue', 200, [['Eevee', 5]], { flag: 'blue' }),
    trainer(
      'blue-route22',
      'Blue',
      320,
      [
        ['Spearow', 7],
        ['Eevee', 8],
      ],
      { flag: 'blueRoute22' },
    ),
    trainer(
      'jessie',
      'Jessie & James',
      700,
      [
        ['Ekans', 14],
        ['Koffing', 14],
        ['Meowth', 15],
      ],
      { flag: 'jessie' },
    ),
    trainer(towerRival, 'Blue', 1625, towerRivalTeam(), {flag:'towerRival',role:'blue'}),
    trainer('tower-rockets', 'Rocket', 810, [['Meowth', 27], ['Arbok', 27], ['Weezing', 27]], {
      flag: 'towerRockets', role: 'jessie',
    }),
    trainer(
      'trainer-bugcatcher',
      'Bug Catcher Fern',
      200,
      [
        ['Caterpie', 5],
        ['Metapod', 6],
      ],
      { flag: 'bugcatcher' },
    ),
    trainer(
      'trainer-hiker',
      'Hiker Flint',
      380,
      [
        ['Geodude', 10],
        ['Machop', 11],
      ],
      { flag: 'hiker' },
    ),
    trainer(
      'trainer-swimmer',
      'Swimmer Bay',
      420,
      [
        ['Poliwag', 13],
        ['Staryu', 14],
      ],
      { flag: 'swimmer' },
    ),
  ].map((t) => [t.id, t]),
);
export const BADGES = GYMS.map((gym) => gym.badge);
/** The place ID of a gym's building, as the atlas labels it and src/locales/names lists it. */
export const gymPlace = (gym) => `${gym.city} Gym`;
// Interaction IDs name the shrine; the lowercase species flag records its outcome for the expedition map.
const sites = [
  ['Articuno', 30, 'island', 'Soul Badge', 'The ice shelf rings like glass.'],
  ['Zapdos', 30, 'power', 'Soul Badge', 'Every lamp in the old turbine hall flashes at once.'],
  ['Moltres', 30, 'plateau', 'Soul Badge', 'Ash lifts from the ridge in the shape of a wing.'],
  ['Mewtwo', 45, 'cave', 'champion', 'The cave falls silent before a footstep you cannot hear.'],
  [
    'Mew',
    35,
    'meadow',
    'champion',
    'Oak’s field notebook flips open by itself. A small pink visitor is hovering beside it.',
  ],
];
export const LEGENDARIES = Object.freeze(
  Object.fromEntries(
    sites.map(([species, level, biome, requires, intro]) => {
      const id = `legendary-${species.toLowerCase()}`;
      return [
        id,
        Object.freeze({ id, flag: species.toLowerCase(), species, level, biome, requires, intro }),
      ];
    }),
  ),
);
export const LEGEND_BY_SPECIES = Object.freeze(
  Object.fromEntries(Object.values(LEGENDARIES).map((site) => [site.species, site])),
);
export const legendaryUnlocked = (state, site) =>
  site.requires === 'champion' ? state.flags.champion : state.badges.includes(site.requires);
export const SHOP = {
  balls: { name: 'Poké Ball', price: 100 },
  potions: { name: 'Potion', price: 80 },
};
// How Blue raised Eevee depends on the optional rivalry. His roster keeps three elements.
// Trainers who are not part of the story: a gym's own trainers, the people of the trails. The
// places that have them name them when the game starts; beating one is kept in `state.beaten`.
const CHALLENGERS = {};
export const TRAINER_ID = /^[a-z0-9][a-z0-9:_-]{1,63}$/;
/** Adds an ordinary trainer: { id, name, team: [[species, level], …], payout, role, gift }.
 * `role` is the model that stands opposite in the fight. `gift` is { species, level }: a Pokémon
 * handed over once, when that trainer is first beaten. Naming the same id again replaces the
 * entry. */
export function registerTrainer({ id, name, team, payout, role, gift } = {}) {
  if (typeof id !== 'string' || !TRAINER_ID.test(id)) throw new Error(`Bad trainer id "${id}"`);
  if (Object.hasOwn(TRAINERS, id)) throw new Error(`"${id}" is a trainer of the story`);
  if (!Array.isArray(team) || !team.length || team.length > 6)
    throw new Error(`${id} needs a team of one to six`);
  for (const [species, level] of team) {
    if (!Object.hasOwn(SPECIES, species)) throw new Error(`${id} has an unknown ${species}`);
    if (!Number.isInteger(level) || level < 2 || level > 70)
      throw new Error(`${id}: ${species} at level ${level}`);
  }
  if (gift != null) {
    if (!Object.hasOwn(SPECIES, gift.species)) throw new Error(`${id} gives an unknown Pokémon`);
    if (!Number.isInteger(gift.level) || gift.level < 2 || gift.level > 70)
      throw new Error(`${id} gives ${gift.species} at level ${gift.level}`);
  }
  const top = Math.max(...team.map(([, level]) => level));
  CHALLENGERS[id] = {
    id,
    name: String(name || 'Trainer'),
    payout: Number.isInteger(payout) && payout >= 0 ? payout : top * 24,
    team: team.map(([species, level]) => [species, level]),
    role: role || null,
    gift: gift ? { species: gift.species, level: gift.level } : null,
    challenger: true,
  };
  return CHALLENGERS[id];
}
// Available even to an offline save reader before any floor is instantiated.
for (const t of towerTrainers) registerTrainer(t);
export const isChallenger = (id) => Object.hasOwn(CHALLENGERS, id);
export function trainerFor(id, flags = {}) {
  if (Object.hasOwn(CHALLENGERS, id)) return CHALLENGERS[id];
  if (!Object.hasOwn(TRAINERS, id)) return null;
  const t = TRAINERS[id];
  if (id === towerRival) return { ...t, team:towerRivalTeam(flags) };
  if (flags.pallet && id === 'blue') return { ...t, payout: 175 };
  if (flags.pallet && id === 'blue-route22') return { ...t, team: [['Spearow', 9], ['Eevee', 8]] };
  if (id !== 'league-champion') return t;
  // On a Yellow start the lab loss alone decides Vaporeon. Preserve old Champion battles.
  const wins = flags.pallet && !flags.blue ? 0 : Number(!!flags.blue) + Number(!!flags.blueRoute22);
  const lastThree =
    wins === 2
      ? [
          ['Cloyster', 34],
          ['Ninetales', 34],
          ['Jolteon', 35],
        ]
      : wins === 1
        ? [
            ['Cloyster', 34],
            ['Magneton', 34],
            ['Flareon', 35],
          ]
        : [
            ['Magneton', 34],
            ['Ninetales', 34],
            ['Vaporeon', 35],
          ];
  return { ...t, team: [...t.team.slice(0, 3), ...lastThree] };
}
