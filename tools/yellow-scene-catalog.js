// Read-only coverage aid; factual event comparisons are in docs/YELLOW-SCENE-COVERAGE.md.
// This deliberately emits no dialogue, guide text, model buffers or music.
import { buildings, people, routes, towns } from '../src/atlas.js';
import { sites, expeditionRoom } from '../src/expeditions.js';
import { floorsOf, interiorFor, trainersIn } from '../src/interiors.js';
import { createGame, GYMS, LEAGUE, TRAINERS, registerTrainer } from '../src/core/game.js';
const rooms = [];
// Mirror the CURRENT startup registration, including its floor-1 limitation. A script
// that pre-registers every floor here would falsely report upstairs challengers as playable.
for (const p of people) if (p.team) registerTrainer(p);
for (const b of buildings) for (const t of trainersIn(b)) registerTrainer(t);
const g = createGame();
g.flags.champion = true;
const cave = expeditionRoom(g, 'cerulean-cave');
const packActor = (a) => ({
  name: a.name,
  ...(a.id && { id: a.id }),
  ...(a.role && { role: a.role }),
  ...(a.species && { species: a.species }),
  ...(a.encounter && { encounter: a.encounter }),
  at: [a.x, a.z],
  ...(a.team && { team: a.team }),
});
for (const b of [...buildings, cave])
  for (let floor = 1; floor <= floorsOf(b); floor++) {
    const r = interiorFor(b, floor),
      roster = trainersIn(b, floor);
    rooms.push({
      building: b.id,
      town: b.town,
      floor,
      service: r.npc ? (b.service ?? 'conversation') : null,
      cast: r.cast.map(packActor),
      triggers: r.spots.map((s) => ({
        name: s.name,
        action: s.action ?? 'read-only',
        at: [s.x, s.z],
        ...(s.destination && { destination: s.destination }),
        ...(s.floor && { floor: s.floor }),
      })),
      warpPads: r.warps?.length ?? 0,
      authoredTrainerIds: roster.map((t) => t.id),
      ...(roster.length && { liveTrainerIds: r.cast.filter((c) => c.team).map((c) => c.id) }),
    });
  }
const out = {
  scope:
    'SloppyMon Celadon candidate; static labels and targets, not a playthrough. Pallet, Lavender and hideout cast, stairways and floor items are stage-filtered at runtime.',
  counts: {
    atlasDestinations: towns.length,
    sections: routes.length,
    buildings: buildings.length,
    buildingFloors: rooms.filter((r) => r.building !== cave.id).length,
    caveFloors: rooms.filter((r) => r.building === cave.id).length,
    outdoorResidents: people.length,
    outdoorOrdinaryTrainers: people.filter((a) => a.team).length,
    listedIndoorTrainerIds: rooms.flatMap((r) => r.authoredTrainerIds).length,
    registeredIndoorTrainerIds: rooms.flatMap((r) => r.liveTrainerIds || []).length,
    expeditionSites: sites.length,
  },
  core: {
    leaders: GYMS.map((t) => [t.id, t.name, t.badge, t.team]),
    league: LEAGUE.map((t) => [t.id, t.name, t.team]),
    namedEncounters: Object.values(TRAINERS)
      .filter((t) => t.flag)
      .map((t) => [t.id, t.name, t.flag]),
  },
  towns: towns.map((t) => [t.id, t.name]),
  sections: routes.map((r) => r.name),
  sites: sites.map((s) => [s.id, s.area, s.x, s.z]),
  residents: people.map(packActor),
  rooms,
};
console.log(JSON.stringify(out, null, 2));
