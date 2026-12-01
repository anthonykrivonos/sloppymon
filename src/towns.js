// The plan of every settlement: its buildings, streets, street furniture and townspeople.
// Positions are metres from the town's centre: east is +dx, south is +dz. Every door faces
// south, as in the games. src/atlas.js reads these plans and adds the path to each door, the
// level ground under each building and the collision.
//
// A plan: { r, buildings, streets, props, people }. `r` is the radius of the town's level ground
// in metres (21 when left out; Pallet 19, Indigo 18).
// A building: { id, kind, dx, dz, label, service, role, w, d, text }
//   kind     which model and room it gets (home, rival, lab, center, mart, gym, museum, cottage,
//            department, gate, silph, tower, mansion, league)
//   service  what talking to the person inside does (a core interaction id), or null
//   role     who stands inside (a trainer role of the character art)
//   w, d     footprint in metres, door on the south side
//   text     what that person says when the building has no service
//   lane     where the paved lane from the door ends, as [dx, dz]; left out, it runs level to
//            the north-south main street; false for no lane
// A street: [ax, az, bx, bz, halfWidth].  A prop: { kind, dx, dz, scale, rot, label }.
// A person outdoors: { id, name, role, dx, dz, rot, text }. With `species: 'Chansey'` it is a
// Pokémon instead: it stands there at its canon size, and `text` is what looking at it says.

const centre = (town, dx = -10, dz = -8) => ({
  id: 'center-' + town,
  kind: 'center',
  dx,
  dz,
  label: 'Pokémon Center',
  service: 'center',
  role: 'nurse',
  w: 9.6,
  d: 7.2,
});
const mart = (town, dx = -10, dz = 7) => ({
  id: 'mart-' + town,
  kind: 'mart',
  dx,
  dz,
  label: 'Poké Mart',
  service: 'mart',
  role: 'clerk',
  w: 9.2,
  d: 7.1,
});
const gym = (town, label, role, dx = 10, dz = -9) => ({
  id: 'gym-' + town,
  kind: 'gym',
  dx,
  dz,
  label,
  service: 'gym-' + town,
  role,
  w: 12,
  d: 9,
});
const crossroads = [
  [0, -15, 0, 16, 2.4],
  [-18, 0.9, 18, 0.9, 1.7],
];
const furniture = (name) => [
  { kind: 'sign', dx: -2.9, dz: 12, rot: -0.15, label: name },
  { kind: 'bench', dx: 5, dz: 0.2, rot: -0.2 },
  { kind: 'lamp', dx: 3, dz: -6.4, scale: 0.95 },
  { kind: 'lamp', dx: -3, dz: 5.8, scale: 0.95 },
];

export const plans = {
  pallet: {
    buildings: [
      {
        id: 'home',
        kind: 'home',
        dx: -9,
        dz: -6,
        label: 'Red’s house',
        service: 'mom',
        role: 'mom',
        w: 7,
        d: 6,
      },
      { id: 'rival-home', kind: 'rival', dx: 8.8, dz: -9, label: 'Blue’s house', w: 7, d: 6 },
      {
        id: 'oak-lab',
        kind: 'lab',
        dx: 10,
        dz: 6,
        label: 'Oak’s Laboratory',
        service: 'oak',
        role: 'oak',
        w: 12,
        d: 8,
      },
    ],
    streets: [[0, -15, 0, 16, 1.8]],
    props: [
      ...furniture('Pallet Town'),
      { kind: 'well', dx: -16, dz: 4, scale: 1.1, rot: 0.2 },
      { kind: 'bench', dx: -5.8, dz: 9, rot: 1.42 },
    ],
    people: [
      { id: 'oak', name: 'Professor Oak', role: 'oak', dx: 2.25, dz: 2.7, rot: -0.98 },
      { id: 'blue', name: 'Blue', role: 'blue', dx: 6.6, dz: 14.5, rot: -1.3 },
      {
        id: 'pallet-guide',
        name: 'Town guide',
        role: 'lass',
        dx: -3.8,
        dz: -11.8,
        rot: 1.8,
        text: 'Route 1 starts just beyond these houses. The broad trail is quiet; Pokémon favour the taller grass along its edges.',
      },
    ],
  },
  viridian: {
    buildings: [
      gym('viridian', 'Viridian Gym', 'giovanni'),
      centre('viridian'),
      mart('viridian'),
      {
        id: 'viridian-school',
        kind: 'cottage',
        dx: 10,
        dz: 8,
        label: 'Trainer School',
        w: 7,
        d: 6,
      },
    ],
    streets: crossroads,
    props: furniture('Viridian City'),
  },
  pewter: {
    buildings: [
      gym('pewter', 'Pewter Gym', 'brock'),
      centre('pewter'),
      mart('pewter'),
      {
        id: 'museum',
        kind: 'museum',
        dx: 9,
        dz: 8,
        label: 'Pewter Museum of Science',
        service: 'museum',
        role: 'hiker',
        w: 11,
        d: 8,
      },
    ],
    streets: crossroads,
    props: furniture('Pewter City'),
  },
  cerulean: {
    buildings: [
      gym('cerulean', 'Cerulean Gym', 'misty'),
      centre('cerulean'),
      mart('cerulean'),
      {
        id: 'cerulean-home',
        kind: 'cottage',
        dx: 10,
        dz: 8,
        label: 'The plant keeper’s house',
        service: 'gift-bulbasaur',
        w: 7,
        d: 6,
      },
    ],
    streets: crossroads,
    props: furniture('Cerulean City'),
  },
  vermilion: {
    buildings: [
      gym('vermilion', 'Vermilion Gym', 'surge'),
      centre('vermilion'),
      mart('vermilion'),
      {
        id: 'fan-club',
        kind: 'cottage',
        dx: 11,
        dz: 7,
        label: 'Pokémon Fan Club',
        role: 'hiker',
        w: 8,
        d: 6,
      },
    ],
    streets: crossroads,
    props: furniture('Vermilion City'),
    people: [
      { id: 'gift-squirtle', name: 'Officer Jenny', role: 'lass', dx: -3.7, dz: 8, rot: 1.7 },
    ],
  },
  celadon: {
    buildings: [
      gym('celadon', 'Celadon Gym', 'erika'),
      centre('celadon'),
      mart('celadon'),
      {
        id: 'department',
        kind: 'department',
        dx: 9,
        dz: 8,
        label: 'Celadon Department Store',
        service: 'mart',
        role: 'clerk',
        w: 10,
        d: 8,
      },
    ],
    streets: crossroads,
    props: furniture('Celadon City'),
  },
  fuchsia: {
    buildings: [
      gym('fuchsia', 'Fuchsia Gym', 'koga'),
      centre('fuchsia'),
      // The south-west corner is beach, so the Mart takes the dry lot across the street.
      mart('fuchsia', 10, 7),
      // The warden's lodge stands at the north gate, where the Safari Zone trail leaves town.
      {
        id: 'safari',
        kind: 'gate',
        dx: -10,
        dz: -21.5,
        label: 'Safari Warden’s Lodge',
        role: 'hiker',
        w: 9,
        d: 7,
      },
    ],
    streets: crossroads,
    props: furniture('Fuchsia City'),
  },
  saffron: {
    buildings: [
      gym('saffron', 'Saffron Gym', 'sabrina'),
      centre('saffron'),
      mart('saffron'),
      {
        id: 'silph',
        kind: 'silph',
        dx: 11,
        dz: 8,
        label: 'Silph Company',
        service: 'jessie',
        role: 'rocket',
        w: 11,
        d: 8,
      },
    ],
    streets: crossroads,
    props: furniture('Saffron City'),
  },
  lavender: {
    buildings: [
      centre('lavender'),
      mart('lavender'),
      { id: 'tower', kind: 'tower', dx: 9, dz: -8, label: 'Pokémon Tower', w: 10, d: 8 },
      {
        id: 'lavender-home',
        kind: 'cottage',
        dx: 10,
        dz: 8,
        label: 'House of Memories',
        w: 7,
        d: 6,
      },
    ],
    streets: crossroads,
    props: furniture('Lavender Town'),
  },
  cinnabar: {
    buildings: [
      gym('cinnabar', 'Cinnabar Gym', 'blaine'),
      centre('cinnabar'),
      mart('cinnabar'),
      {
        id: 'mansion',
        kind: 'mansion',
        dx: 10,
        dz: 8,
        label: 'Pokémon Mansion',
        role: 'hiker',
        w: 10,
        d: 8,
      },
    ],
    streets: crossroads,
    props: furniture('Cinnabar Island'),
  },
  indigo: {
    buildings: [
      {
        id: 'league',
        kind: 'league',
        dx: 0,
        dz: -9,
        label: 'Indigo League',
        service: 'league',
        role: 'lance',
        w: 13,
        d: 9,
      },
      {
        id: 'league-center',
        kind: 'center',
        dx: -12,
        dz: 5,
        label: 'League Pokémon Center',
        service: 'center',
        role: 'nurse',
        w: 9,
        d: 7,
      },
    ],
    streets: crossroads,
  },
};
