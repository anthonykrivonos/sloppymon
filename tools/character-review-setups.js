// The saved review setup of each character in the art pass: who, the pose and the moment of the
// animation, the lens, where the camera stands and what it looks at, the hour and where the sun
// stands relative to the face. tools/character-review.js draws the baseline and the revision
// from the very same entry, so a portrait pair differs only by the model.
//
// A view: { yaw, pitch, fov, at, span }
//   yaw    radians round the subject from straight ahead (positive: towards its left hand)
//   pitch  radians above level
//   at     the point looked at: [x, y, z] in the subject's own frame, as fractions of its height
//   span   the height of the picture at that point, as a fraction of the subject's height
// sun      radians from straight ahead at which the sun stands (negative: over its right hand)
// day      seconds on the game's day clock (0 is late morning, the title screen's light)
// place    where in Kanto the bare ground lies: a spot the still clouds leave in the open sun

const three = { yaw: 0.52, pitch: 0.1, fov: 26 };
const creature = (name, close, full = {}, back = {}, more = {}) => ({
  kind: 'creature',
  name,
  pose: { phase: 0.5, time: 0.6, motion: 0, mood: 'idle' },
  day: 0,
  sun: -0.62,
  place: [40, 40],
  views: {
    close: { ...three, ...close },
    full: { ...three, fov: 30, pitch: 0.16, at: [0, 0.5, 0], span: 1.5, ...full },
    // from behind and above, as the camera that follows the player and the player's side of a fight see it
    back: { yaw: 2.62, pitch: 0.34, fov: 30, at: [0, 0.5, 0], span: 1.5, ...full, ...back },
  },
  ...more,
});
const person = (name, shown, close = {}, full = {}, more = {}) => ({
  kind: 'person',
  name,
  shown, // its ID in src/locales/names: the sheet is labelled with the name a player reads
  pose: { phase: 0.27, time: 2.26, motion: 0, mood: 'idle' },
  day: 0,
  sun: -0.62,
  place: [40, 40],
  views: {
    close: { ...three, fov: 24, pitch: 0.02, at: [0, 0.9, 0.02], span: 0.27, ...close },
    full: { ...three, fov: 30, pitch: 0.07, at: [0, 0.5, 0], span: 1.2, ...full },
  },
  ...more,
});

export const setups = {
  pikachu: creature('Pikachu', { at: [0, 0.6, 0.05], span: 0.95 }),
  raichu: creature('Raichu', { at: [0, 0.62, 0.05], span: 0.9 }),
  red: person('red', 'Red'),
  oak: person('oak', 'Professor Oak', { at: [0, 0.915, 0.02], span: 0.21 }),
  blue: person('blue', 'Blue'),
  bulbasaur: creature('Bulbasaur', { at: [0, 0.5, 0.35], span: 1.05 }),
  charmander: creature('Charmander', { at: [0, 0.72, 0.1], span: 0.75 }),
  squirtle: creature('Squirtle', { at: [0, 0.68, 0.1], span: 0.8 }),
  pidgey: creature('Pidgey', { at: [0, 0.62, 0.1], span: 0.95 }),
  rattata: creature('Rattata', { at: [0, 0.55, 0.35], span: 1.1 }),
  caterpie: creature('Caterpie', { at: [0, 0.6, 0.2], span: 1.2 }),
  weedle: creature('Weedle', { at: [0, 0.6, 0.2], span: 1.2 }),
  mankey: creature('Mankey', { at: [0, 0.55, 0.05], span: 1.0 }),
  geodude: creature('Geodude', { at: [0, 0.5, 0.05], span: 1.2 }),
  'nidoran-f': creature('Nidoran♀', { at: [0, 0.55, 0.3], span: 1.1 }),
  'nidoran-m': creature('Nidoran♂', { at: [0, 0.55, 0.3], span: 1.1 }),
  brock: person('brock', 'Brock', { at: [0, 0.92, 0.02], span: 0.22 }),
  misty: person('misty', 'Misty', { at: [0, 0.915, 0.02], span: 0.23 }),
  bugcatcher: person('bugcatcher', 'Bug Catcher'),
  youngster: person('youngster', 'Youngster'),
  lass: person('lass', 'Lass'),
  hiker: person('hiker', 'Hiker', { at: [0, 0.915, 0.02], span: 0.22 }),
};
