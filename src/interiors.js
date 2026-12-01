import * as T from 'three';
import { made, cube, piece } from './setpieces.js';
import { townById } from './atlas.js';
const sphere = new T.SphereGeometry(1, 12, 8),
  cyl = new T.CylinderGeometry(1, 1, 1, 16),
  cone = new T.ConeGeometry(1, 1, 12);
const pal = {
  lab: ['#ac7661', '#aacbc2'],
  center: ['#cf625a', '#a9d4ca'],
  mart: ['#538dad', '#d0c48c'],
  gym: ['#a48658', '#a2b0a0'],
  tower: ['#82759b', '#bbb4b9'],
  league: ['#77698d', '#a0acbc'],
};
const gymTones = {
  pewter: '#928a70',
  cerulean: '#63aaaf',
  vermilion: '#c0a04f',
  celadon: '#78a06e',
  fuchsia: '#a37d9c',
  saffron: '#a285a7',
  cinnabar: '#b66d51',
  viridian: '#998565',
};
function potion(g, x, y, z, i) {
  const cols = ['#72afb1', '#b7787d', '#d2a957', '#9a91ba'];
  piece(g, cyl, cols[i % 4], x, y + 0.14, z, 0.13, 0.26, 0.13);
  cube(g, '#eee6d5', x, y + 0.16, z + 0.115, 0.16, 0.1, 0.026);
  piece(g, cyl, '#5d7370', x, y + 0.31, z, 0.085, 0.085, 0.085);
}
function shelves(g, x, z, books = false) {
  cube(g, '#816a52', x, 1.35, z, 2.45, 2.7, 0.65);
  for (let j = 0; j < 3; j++) {
    cube(g, '#ccb690', x, 0.42 + j * 0.76, z + 0.13, 2.38, 0.1, 0.67);
    for (let i = 0; i < 6; i++) {
      if (books) {
        const m = cube(
          g,
          ['#8aaca1', '#c68369', '#baab79', '#888ea4'][(i + j) % 4],
          x - 0.88 + i * 0.34,
          0.7 + j * 0.76,
          z + 0.21,
          0.24,
          0.38 + ((i + j) % 3) * 0.048,
          0.34,
        );
        m.rotation.z = ((i % 3) - 1) * 0.025;
      } else potion(g, x - 0.9 + i * 0.36, 0.47 + j * 0.76, z + 0.28, i + j);
    }
  }
}
function mural(g, accent) {
  cube(g, '#806d55', 0, 3.18, -4.89, 4.0, 1.9, 0.19);
  cube(g, '#d2c594', 0, 3.18, -4.77, 3.84, 1.75, 0.11);
  for (let j = 0; j < 8; j++) {
    const a = j * 0.9,
      px = Math.sin(a) * 1.35,
      py = 0.55 * Math.cos(a * 1.62);
    piece(
      g,
      sphere,
      ['#7f986e', '#96af82', '#b1ad7b'][j % 3],
      px,
      3.18 + py,
      -4.687,
      0.36 + 0.14 * (j % 3),
      0.27,
      0.035,
    );
  }
  cube(g, accent, 0.7, 3.15, -4.6, 0.11, 0.11, 0.06);
}
function plant(g, x, z) {
  piece(g, cyl, '#b77d61', x, 0.35, z, 0.43, 0.65, 0.43);
  for (let i = 0; i < 5; i++) {
    let m = piece(
      g,
      sphere,
      ['#5d8868', '#81a879', '#92ae80'][i % 3],
      x + 0.2 * Math.sin(i * 2.4),
      0.86 + 0.08 * (i % 2),
      z + 0.2 * Math.cos(i * 2.4),
      0.24,
      0.57,
      0.21,
    );
    m.rotation.z = 0.44 * Math.sin(i * 2.4);
    m.rotation.x = 0.44 * Math.cos(i * 2.4);
  }
}
export function interiorFor(b) {
  const g = new T.Group(),
    gym = b.kind === 'gym' || b.kind === 'league',
    kind = b.kind,
    accent = kind === 'gym' ? gymTones[b.town] : (pal[kind] || ['#a4866c'])[0],
    plank = kind === 'home' || kind === 'cottage' || kind === 'rival',
    bg = gym ? '#6f7972' : '#d8cfb3';
  cube(g, '#786c58', 0, -0.3, 0.1, 14.8, 0.56, 11.7);
  for (let j = 0; j < 12; j++)
    for (let i = 0; i < 14; i++) {
      const tone = plank
        ? ['#bc9d76', '#c0a480', '#c7aa81'][(j * 7 + i) % 3]
        : gym
          ? ['#b3ad96', '#b9b29b'][(i + j) % 2]
          : ['#d8d4b8', '#d1ccb2'][(i + j) % 2];
      cube(g, tone, -6.5 + i, 0.012, -5 + j, 0.99, 0.065, 0.99);
    }
  cube(g, bg, 0, 2.18, -5.28, 14.7, 4.5, 0.34);
  cube(g, accent, 0, 1.05, -5.05, 14.5, 1.87, 0.12);
  cube(g, '#e5d7ae', 0, 2.02, -4.96, 14.5, 0.11, 0.17);
  cube(g, '#796f5c', 0, 4.31, -5.04, 14.8, 0.22, 0.42);
  for (let side of [-1, 1]) {
    cube(g, bg, side * 7.1, 1.35, -0.1, 0.28, 2.7, 10.4);
    cube(g, '#8d8773', side * 6.98, 1.38, -0.1, 0.12, 0.12, 10.4);
    cube(g, accent, side * 6.98, 0.54, -0.1, 0.14, 1.05, 10.4);
    for (let i = 0; i < 2; i++) {
      const x = side * (4.65 + i * 0.84);
      cube(g, '#f6e5b6', x, 3.2, -5.02, 0.8, 1.42, 0.16);
      cube(g, '#94b9b1', x, 3.18, -4.89, 0.63, 1.22, 0.06);
      cube(g, '#e0d4ab', x, 3.16, -4.83, 0.067, 1.24, 0.05);
    }
  }
  mural(g, accent);
  const serviceY = 0.78;
  if (gym) {
    const ring = new T.TorusGeometry(2.12, 0.08, 7, 56);
    ring.rotateX(-Math.PI / 2);
    piece(g, ring, '#e6dcb9', 0, 0.077, -0.15);
    cube(g, accent, 0, 0.06, -0.15, 4.22, 0.04, 0.18);
    piece(g, cyl, accent, 0, 0.105, -0.15, 0.54, 0.07, 0.54);
    piece(g, cyl, '#ddd4b3', 0, 0.149, -0.15, 0.35, 0.035, 0.35);
    for (let s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        cube(g, '#958875', s * 5.4, 0.3 + j * 0.25, -1.7 + j * 1.05, 1.5, 0.56 + j * 0.16, 0.95);
      }
      piece(g, cyl, accent, s * 3.8, 1.43, -4, 0.42, 2.8, 0.42);
      piece(g, cone, '#d9c58c', s * 3.8, 3.08, -4, 0.6, 0.57, 0.6);
    }
  } else if (['lab', 'center', 'mart', 'museum', 'silph', 'department', 'mansion'].includes(kind)) {
    cube(g, accent, 0, 0.55, -2.9, 4.26, 1.1, 0.98);
    cube(g, '#f0dfb6', 0, 1.13, -2.9, 4.49, 0.14, 1.19);
    for (let s of [-1, 1]) {
      shelves(g, s * 5.55, -4.33, kind === 'lab' || s > 0);
      cube(g, '#ad9774', s * 5.05, 0.46, 0.25, 2.22, 0.17, 0.81);
      for (let v of [-1, 1]) cube(g, '#82745f', s * 5.05 + v * 0.81, 0.23, 0.25, 0.15, 0.47, 0.65);
    }
    if (kind === 'center') {
      cube(g, '#7d9c99', -1.3, 1.4, -2.9, 0.72, 0.49, 0.57);
      piece(g, sphere, '#eaa887', -1.3, 1.68, -2.9, 0.29, 0.15, 0.23);
      for (let i = 0; i < 3; i++)
        piece(g, sphere, '#c86056', 0.68 + i * 0.25, 1.25, -2.86, 0.105, 0.105, 0.105);
    }
    if (kind === 'lab') {
      piece(g, cyl, '#617f87', -1.26, 1.26, -2.95, 0.39, 0.18, 0.39);
      piece(g, sphere, '#8db7ac', -1.26, 1.57, -2.95, 0.31, 0.35, 0.31);
      for (let i = 0; i < 3; i++) potion(g, 0.51 + i * 0.45, 1.2, -2.87, i);
    }
  } else {
    shelves(g, -5.2, -4.2, true);
    shelves(g, 5.2, -4.2, true);
    cube(g, '#9e805f', -3.7, 0.71, 0.45, 2.1, 0.2, 1.32);
    for (let dx of [-0.77, 0.77])
      for (let dz of [-0.47, 0.47])
        cube(g, '#8b7358', -3.7 + dx, 0.36, 0.45 + dz, 0.12, 0.71, 0.12);
    cube(g, accent, 3.85, 0.49, -0.5, 2.0, 0.45, 0.95);
    cube(g, accent, 3.85, 0.88, -0.92, 2, 0.6, 0.23);
  }
  plant(g, -5.8, 3.45);
  plant(g, 5.8, 3.45);
  cube(g, accent, 0, 0.07, 4.48, 2.12, 0.05, 1.15);
  for (let i = -1; i <= 1; i++) cube(g, '#eadbad', i * 0.32, 0.101, 4.82, 0.16, 0.025, 0.1);
  const obj = made(g);
  return {
    obj,
    npc: {
      x: 0,
      z: gym ? -2.45 : kind === 'center' || kind === 'lab' || kind === 'mart' ? -1.65 : -2.15,
    },
    exit: { x: 0, z: 4.74 },
    label: b.label,
    accent,
  };
}
