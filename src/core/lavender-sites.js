// The old `snorlax` ID and flag belong ONLY to Route 16. Owning the species says nothing
// about either site. These coordinates name the adaptation's paths, not cartridge tiles.
export const sleepers = Object.freeze(
  [
    { id: 'snorlax', flag: 'snorlax', x: 42, z: 1 },
    { id: 'snorlax-route12', flag: 'snorlax12', x: 199.8, z: 49.4 },
  ].map(Object.freeze),
);
export const sleeperAt = (id) => sleepers.find((s) => s.id === id);
// What wakes at either site, and the level it wakes at: the field shows it as it will fight.
export const sleeperSpecies = 'Snorlax';
export const sleeperLevel = 30;
export const sleeperReach = 2.8;
export const ghostId = 'tower-spirit';
export const rocketId = 'tower-rockets';
