// Field disposition, not a battle-stat nature. An individual keeps it when caught.
export const temperaments = Object.freeze(['Bold', 'Curious', 'Timid', 'Calm']);
export const knownTemperament = (name) => temperaments.includes(name);

// Small, independent personality stream. Never perturb route placement, combat rolls or rewards.
export function trailHash(text) {
  let hash = 2166136261;
  for (const c of text) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  return (hash ^ (hash >>> 13)) >>> 0;
}
const lean = new Map();
for (const [kind, species] of [
  ['Bold', 'Mankey Primeape Spearow Fearow Beedrill Rhyhorn Tauros Ekans Arbok'],
  ['Curious', 'Pidgey Pikachu Eevee Meowth Growlithe Psyduck Horsea Poliwag'],
  ['Timid', 'Caterpie Abra Rattata Nidoran♀ Nidoran♂ Zubat Sandshrew Oddish'],
  ['Calm', 'Metapod Kakuna Slowpoke Geodude Magikarp Gloom Bellsprout'],
])
  for (const name of species.split(' ')) lean.set(name, kind);
export function temperamentFor(species, identity) {
  const roll = trailHash(`${species}:${identity}:disposition`) % 100;
  // Species colour the odds, not the verdict: two Mankey can react quite differently.
  return roll < 40 && lean.has(species) ? lean.get(species) : temperaments[roll % 4];
}
