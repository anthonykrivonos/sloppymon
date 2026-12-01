import * as T from 'three';
import { group, box, cyl, beam, ball, emblem, icon, ring } from './art/scenery/kit.js';
import { makeProp } from './art/scenery.js';
const halls = {
  pewter: ['stone', '#637478', '#9fa298', '#e2ba73'],
  cerulean: ['drop', '#4d858f', '#a1c8c4', '#f2d18c'],
  vermilion: ['bolt', '#656b67', '#9b9c81', '#edb953'],
  celadon: ['leaf', '#5d826b', '#b6c3a5', '#d9bb7d'],
  fuchsia: ['heart', '#76617d', '#b7a5ac', '#d5a3a9'],
  saffron: ['eye', '#676682', '#aaa4b9', '#d7bb77'],
  cinnabar: ['flame', '#895d50', '#b8a48c', '#e5a665'],
  viridian: ['feather', '#68746a', '#adb6a0', '#d5bb79'],
  indigo: ['stone', '#645d7c', '#afa8ba', '#d7bd7c'],
};
/** Builds the hall a trainer battle is fought in into `g`. `bout` tells which room the fight
 * started in and who the opponent is: { room: building id, trainer: name in lower case }. */
export function gymSet(g, town = 'indigo', bout = null) {
  const [badge, dark, pale, gold] = halls[town] || halls.indigo,
    stone = town === 'pewter',
    plant = ['celadon', 'fuchsia', 'viridian'].includes(town),
    water = town === 'cerulean';
  box(g, '#777d78', 0, -0.28, 0, 32, 0.45, 29);
  // Flags, radial court inlay and staggered slabs frame the action without using a texture atlas.
  for (let iz = 0; iz < 12; iz++)
    for (let ix = 0; ix < 13; ix++) {
      const x = (ix - 6) * 1.53 + (iz % 2) * 0.57,
        z = (iz - 6) * 1.22;
      box(
        g,
        [pale, '#b4b39e', '#aaa998', '#bdbba5'][(ix * 7 + iz * 3) % 4],
        x,
        -0.045,
        z,
        1.518,
        0.07,
        1.209,
      );
    }
  cyl(g, dark, 0, 0.005, 0, 3.54, 0.045, 56);
  cyl(g, '#c6c3a8', 0, 0.034, 0, 3.46, 0.023, 56);
  cyl(g, pale, 0, 0.048, 0, 3.38, 0.016, 56);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2,
      dx = Math.sin(a),
      dz = Math.cos(a),
      m = box(
        g,
        i % 4 === 0 ? gold : '#d3cfad',
        dx * 3.22,
        0.064,
        dz * 3.22,
        i % 4 === 0 ? 0.075 : 0.037,
        0.012,
        i % 4 === 0 ? 0.21 : 0.11,
      );
    m.rotation.y = a;
  }
  box(g, dark, 0, 0.065, 0, 6.81, 0.018, 0.105);
  cyl(g, dark, 0, 0.083, 0, 0.51, 0.026, 40);
  cyl(g, '#ded7b8', 0, 0.101, 0, 0.38, 0.02, 32);
  cyl(g, gold, 0, 0.114, 0, 0.16, 0.016, 24);
  box(g, dark, 0, 3.02, -8.2, 32, 6.2, 0.55);
  box(g, '#9d9985', 0, 0.48, -7.8, 32, 0.94, 0.35);
  box(g, gold, 0, 0.97, -7.57, 32, 0.1, 0.24);
  box(g, '#d6cbb1', 0, 4.82, -7.75, 32, 0.18, 0.34);
  for (let i = -4; i <= 4; i++) {
    const x = i * 3.25;
    const bg = group(g, x, 0, -7.71);
    box(bg, pale, 0, 2.81, 0, 0.35, 5.33, 0.48);
    box(bg, gold, 0, 1.22, 0.21, 0.48, 0.12, 0.13);
    box(bg, '#556a68', 0, 1.48, 0.17, 0.45, 0.37, 0.23);
    box(bg, gold, 0, 4.53, 0.15, 0.5, 0.15, 0.26);
    const banner = group(g, x + 1.59, 0, -7.7);
    box(banner, '#544e43', 0, 3.83, 0.04, 1.44, 0.1, 0.2);
    box(banner, gold, 0, 2.91, 0.02, 1.23, 1.7, 0.105);
    box(banner, dark, 0, 2.94, 0.115, 1.08, 1.54, 0.06);
    box(banner, pale, 0, 2.34, 0.165, 0.82, 0.038, 0.03);
    emblem(group(banner, 0, 0, 0.2), badge, 0, 3.07, 0.4, '#53655e', gold);
    for (let j = 0; j < 3; j++) box(bg, '#b8c9bb', 0.67 + j * 0.29, 4.35, 0.04, 0.24, 0.72, 0.08);
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 4.2,
      z = -5.54;
    box(g, '#687471', x, 0.17, z, 3.82, 0.35, 1.27);
    box(g, pale, x, 0.38, z, 3.65, 0.1, 1.18);
    box(g, gold, x, 0.42, z + 0.37, 2.95, 0.09, 0.29);
    if (stone) {
      const rocks = makeProp('boulder', { variant: (i + 2) % 3 });
      rocks.position.set(x, 0.46, z);
      rocks.scale.set(1.03, 0.79, 0.92);
      g.add(rocks);
      const crystal = makeProp('crystal', { variant: 1 });
      crystal.position.set(x - 0.85, 0.46, z + 0.11);
      crystal.scale.setScalar(0.45);
      g.add(crystal);
    } else if (plant) {
      const foliage = makeProp(i % 2 ? 'flowerbed' : 'fern', { variant: i + 2 });
      foliage.position.set(x, 0.47, z);
      foliage.scale.setScalar(1.23);
      g.add(foliage);
    } else if (water) {
      box(g, '#74b3b4', x, 0.46, z, 3.25, 0.13, 0.78);
      for (let j = -1; j < 2; j++) ball(g, '#b9d9c3', x + j * 0.86, 0.54, z, 0.075, 0.28, 0.08);
    } else {
      cyl(g, dark, x, 0.72, z, 0.34, 0.51, 8);
      const crest = group(g, x, 0.5, z);
      emblem(crest, badge, 0, 0.65, 0.33, dark, gold);
    }
  }
  for (let x of [-5.85, 5.85]) {
    cyl(g, '#687675', x, 0.91, -4.8, 0.14, 1.82, 8);
    cyl(g, gold, x, 1.95, -4.8, 0.26, 0.23, 8);
    ball(g, '#f3dda8', x, 2.22, -4.8, 0.26, 0.33, 0.26);
  }
}
