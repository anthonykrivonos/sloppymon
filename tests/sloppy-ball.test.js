// The look of the Sloppy Ball, wherever one is made: one off-white shell with no belt, no ring
// and no second half; a soft disc that swells a little out of the middle of its front; and a
// small darker nub standing proud of the disc. A tint colours the disc and the nub, never the
// shell.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Room, tone } from '../src/interiors/kit.js';
import { ballMark, floorBall, wallBall, shelfBall, captureBall } from '../src/interiors/props.js';
import { fieldBall } from '../src/art/scenery/kit.js';
import { finishScenery } from '../src/art/scenery/stock.js';
import {
  SKIN,
  DISC,
  NUB,
  DISC_R,
  NUB_R,
  STUD,
  BAR,
  BEAD,
  TONES,
  ballTint,
} from '../src/art/ball-look.js';
import { ballParts, looseBall } from '../src/art/loose-ball.js';
import { starterBall } from '../src/story/pallet-lab.js';
import { makeStage } from '../src/center/stage.js';
import { createEffects } from '../src/render/effects.js';
import { ball as ballIcon } from '../src/ui/handheld.js';
import { icon } from '../src/ui/marks.js';

// Colours are linear [r, g, b]. Ink is dark; nothing on a ball in the round is.
const dark = (c) => Math.max(...c) < 0.12;
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
const far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const strength = (c) => (Math.max(...c) - Math.min(...c)) / Math.max(...c);
// Scenery weathers a pigment from vertex to vertex: the same paint, a little lighter or darker.
const samePaint = (a, b) =>
  a.every((v, i) => Math.abs(v / Math.max(...a) - b[i] / Math.max(...b)) < 0.06);

/** Every vertex a room drew, as { p: [x, y, z], c: [r, g, b] }, and the triangles it costs. */
function drawn(fn) {
  const r = new Room(),
    out = [];
  fn(r);
  let triangles = 0;
  for (const l of r.layers.values()) {
    const step = l.alpha ? 4 : 3;
    triangles += (l.i.length + (l.receivers?.length || 0)) / 3;
    for (let i = 0; i < l.p.length / 3; i++)
      out.push({
        p: l.p.slice(i * 3, i * 3 + 3),
        c: l.c.slice(i * step, i * step + 3),
      });
  }
  out.triangles = triangles;
  return out;
}
/** Every vertex of an object's meshes in its own space, coloured by `colourOf(mesh, i)`. */
function meshVertices(root, colourOf) {
  const out = [],
    v = new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((m) => {
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      out.push({ p: v.toArray(), c: colourOf(m, i), part: m.name });
    }
  });
  return out;
}
const vertexColour = (m, i) => {
  const c = m.geometry.attributes.color;
  return [c.getX(i), c.getY(i), c.getZ(i)];
};
const materialColour = (m) => m.material.color.toArray();
const triangles = (root) => {
  let n = 0;
  root.traverse((m) => m.isMesh && (n += m.geometry.index.count / 3));
  return n;
};

/**
 * A round ball of radius R about `centre` that looks along +z. Every vertex is the shell, the
 * disc or the nub (or is passed by `fitting`), and:
 *   the shell is one colour from pole to pole, with nothing dark on it and no band;
 *   the disc is within 0.5 R of the middle of the front, meets the shell with no step and swells
 *   only a little;
 *   the nub is within 0.2 R of the middle and stands proud of the disc.
 * `top` is the tint. Returns the three lists of vertices.
 */
function expectSkinBall(vertices, centre, R, label, top, fitting = () => false) {
  const look = ballTint(top),
    paint = {
      shell: tone(look.skin),
      disc: tone(look.disc),
      nub: tone(look.nub),
      stud: tone(STUD),
    },
    part = { shell: [], disc: [], nub: [], stud: [] };
  for (const { p, c } of vertices) {
    const v = {
      x: (p[0] - centre[0]) / R,
      y: (p[1] - centre[1]) / R,
      z: (p[2] - centre[2]) / R,
      c,
    };
    v.rho = Math.hypot(v.x, v.y);
    v.r = Math.hypot(v.x, v.y, v.z);
    if (fitting(v)) continue;
    expect(dark(c), label + ': nothing dark, so no ring and no bezel').toBe(false);
    const name = Object.keys(paint).find((k) => same(c, paint[k]));
    expect(name, label + ': only the shell, the disc and the nub').toBeDefined();
    part[name].push(v);
  }
  const { shell, disc, nub, stud } = part;
  // A bar through the nub shows as a small bead on each side of it, on the pierced kind only.
  if (!look.pierced) expect(stud.length, label + ': no piercing').toBe(0);
  for (const v of stud) {
    expect(Math.abs(Math.abs(v.x) - BAR), label + ': a bead beside the nub').toBeLessThan(
      BEAD + 1e-6,
    );
    expect(Math.abs(v.y), label).toBeLessThan(BEAD + 1e-6);
    expect(v.z, label + ': the bead is on the front').toBeGreaterThan(0.95);
  }
  // The shell: a whole sphere in one colour, above, below and at the middle.
  for (const v of shell) {
    expect(v.r, label + ': the shell is round').toBeGreaterThan(0.97);
    expect(v.r, label + ': the shell is round').toBeLessThan(1 + 1e-6);
  }
  for (const [where, list] of [
    ['top', shell.filter((v) => v.y > 0.3)],
    ['bottom', shell.filter((v) => v.y < -0.3)],
    ['middle', shell.filter((v) => Math.abs(v.y) < 0.12)],
    ['front', shell.filter((v) => v.z > 0.3)],
    ['back', shell.filter((v) => v.z < -0.3)],
  ])
    expect(list.length, label + ': shell at the ' + where).toBeGreaterThan(5);
  // The disc: on the front, no wider than half the ball, flush at its edge, a low swell.
  expect(disc.length, label + ': a disc').toBeGreaterThan(5);
  for (const v of disc) {
    expect(v.rho, label + ': the disc is within 0.5 R').toBeLessThan(0.5);
    expect(v.z, label + ': the disc is on the front').toBeGreaterThan(0.85);
    expect(v.r, label + ': the disc is only a little raised').toBeLessThan(1.05);
  }
  const edge = Math.max(...disc.map((v) => v.rho));
  expect(Math.abs(edge - DISC_R), label + ': the width of the disc').toBeLessThan(0.02);
  for (const v of disc.filter((q) => q.rho > edge - 0.01))
    expect(Math.abs(v.r - 1), label + ': the disc meets the shell with no step').toBeLessThan(0.02);
  const crown = Math.max(...disc.map((v) => v.z));
  expect(crown, label + ': the disc swells').toBeGreaterThan(1.01);
  // The nub: small, in the middle, and proud of the disc so the outline of the ball shows it.
  expect(nub.length, label + ': a nub').toBeGreaterThan(3);
  for (const v of nub) expect(v.rho, label + ': the nub is within 0.2 R').toBeLessThan(0.2);
  const tip = Math.max(...nub.map((v) => v.z));
  expect(Math.abs(Math.max(...nub.map((v) => v.rho)) - NUB_R), label).toBeLessThan(0.02);
  expect(tip - crown, label + ': the nub is proud of the disc').toBeGreaterThan(0.1);
  expect(tip, label + ': the nub is small').toBeLessThan(1.25);
  return part;
}

test('the look: a white ball whose disc and nub are a skin tone of its kind; one is pierced and the best is gold', () => {
  expect([SKIN, DISC, NUB]).toEqual(['#f3efe4', '#f2a6a0', '#cf5f66']);
  expect(DISC_R).toBeLessThan(0.5);
  expect(NUB_R).toBeLessThan(0.2);
  expect(ballTint()).toEqual({
    tone: 'peach',
    skin: SKIN,
    disc: DISC,
    nub: NUB,
    pierced: false,
    metal: false,
  });
  // a red mark is the ordinary ball
  for (const red of ['#e8483f', '#b22b2e', '#bb473d']) expect(ballTint(red).tone).toBe('peach');
  // the colours that marked the kinds of ball now pick a tone each, and are never painted
  const kinds = {
    '#3f8fd6': 'tan',
    '#3f76a1': 'tan',
    '#5fa85a': 'brown',
    '#f2c230': 'golden',
    '#7b4fc9': 'gold',
  };
  for (const [top, name] of Object.entries(kinds)) {
    const look = ballTint(top);
    expect(look.tone, top).toBe(name);
    expect([look.skin, look.disc, look.nub], top).toEqual(TONES[name]);
    for (const hex of TONES[name]) expect(far(tone(hex), tone(top)), top).toBeGreaterThan(0.1);
  }
  expect(ballTint('#888888').tone).toBe('porcelain');
  expect(ballTint('#d94fa0').tone).toBe('deep');
  // one kind is pierced, one is metal, and they are not the same one
  const marks = { ...kinds, '#888888': 'porcelain', '#d94fa0': 'deep', '#e8483f': 'peach' };
  expect(new Set(Object.values(marks))).toEqual(new Set(Object.keys(TONES)));
  const having = (what) => [
    ...new Set(
      Object.keys(marks)
        .filter((k) => ballTint(k)[what])
        .map((k) => marks[k]),
    ),
  ];
  expect(having('pierced')).toEqual(['tan']);
  expect(having('metal')).toEqual(['gold']);
  // in every tone the shell is the lightest, the disc shows on it, the nub is darker than the
  // disc, and nothing is as dark as ink
  const light = (hex) => tone(hex).reduce((a, b) => a + b, 0);
  for (const [name, [skin, disc, nub]] of Object.entries(TONES)) {
    expect(light(skin), name).toBeGreaterThan(light(disc) * 1.15);
    expect(light(disc), name).toBeGreaterThan(light(nub) * 1.1);
    for (const hex of [skin, disc, nub]) expect(dark(tone(hex)), name).toBe(false);
  }
  // every ball has the same off-white shell, but for the gold one; the kinds differ in the
  // tone of the disc and the nub
  for (const [name, [skin]] of Object.entries(TONES))
    expect(skin === SKIN, name).toBe(name !== 'gold');
  const discs = Object.values(TONES).map(([, disc]) => disc);
  expect(new Set(discs).size).toBe(discs.length);
  const [r, g, b] = tone(SKIN);
  expect(
    (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b),
    'the shell is not a skin',
  ).toBeLessThan(0.2);
});

test('the furniture ball: one skin shell, no belt and no ring, a low disc and a proud nub', () => {
  for (const [R, o, label] of [
    [0.09, {}, 'small'],
    [0.15, {}, 'close'],
    [0.4, { turn: 0 }, 'great'],
    [0.09, { top: '#e8483f' }, 'red'],
    [0.09, { top: '#3f8fd6' }, 'blue'],
    [0.16, { top: '#7b4fc9' }, 'purple'],
    [0.12, { top: '#f2c230' }, 'yellow'],
  ]) {
    // Seen close, a ball has a small steel hinge at the back of its seam.
    const hinge = (q) => q.z < -0.9 && Math.abs(q.y) < 0.25 && Math.abs(q.x) < 0.35;
    const v = drawn((r) => captureBall(r, 1, 2, 3, R, o));
    const { stud } = expectSkinBall(v, [1, 2, 3], R, label, o.top, hinge);
    expect(stud.length > 0, label + ': the pierced kind has its beads').toBe(
      ballTint(o.top).pierced,
    );
  }
  // No dearer than the ball with a bezel and a dome, which drew 350, 1196 and 1292 triangles.
  expect(drawn((r) => captureBall(r, 0, 0, 0, 0.09)).triangles).toBeLessThanOrEqual(350);
  expect(drawn((r) => captureBall(r, 0, 0, 0, 0.15)).triangles).toBeLessThanOrEqual(1196);
  expect(drawn((r) => captureBall(r, 0, 0, 0, 0.4)).triangles).toBeLessThanOrEqual(1292);
});

test('the shelf ball: the same ball in few triangles, its disc and nub to the front', () => {
  for (const top of [undefined, '#e8483f', '#3f8fd6', '#5fa85a', '#b22b2e']) {
    const R = 0.075,
      v = drawn((r) => shelfBall(r, 0.5, 1, -2, R, top)),
      { shell, stud } = expectSkinBall(v, [0.5, 1 + R, -2], R, 'shelf ' + top, top);
    expect(stud.length > 0, 'shelf ' + top).toBe(ballTint(top).pierced);
    // the shell reaches both poles and the middle in one colour
    expect(Math.max(...shell.map((q) => q.y))).toBeCloseTo(1, 5);
    expect(Math.min(...shell.map((q) => q.y))).toBeCloseTo(-1, 5);
    expect(shell.some((q) => Math.abs(q.y) < 1e-6)).toBe(true);
    // what the ball with a ringed dot drew, and two small beads on the pierced kind
    expect(v.triangles).toBeLessThanOrEqual(ballTint(top).pierced ? 58 + 40 : 58);
  }
});

/** A flat mark is four whole circles about one centre: outline, shell, disc, nub. */
function expectSkinMark(shapes, cx, cy, R, o = {}) {
  const pierced = ballTint(o.top).pierced && !o.nub;
  expect(shapes.length).toBe(pierced ? 6 : 4);
  // the pierced kind has a bead on each side of the nub, level with it
  for (const bead of shapes.splice(4)) {
    expect(bead.colour).toBe(STUD);
    expect(bead.level).toBe(4);
    for (const [x, y] of bead.points) {
      expect(Math.abs(Math.abs(x - cx) - R * BAR)).toBeLessThan(R * BEAD + 1e-9);
      expect(Math.abs(y - cy)).toBeLessThan(R * BEAD + 1e-9);
    }
  }
  const radii = shapes.map(({ points }) => {
    const d = points.map(([x, y]) => Math.hypot(x - cx, y - cy));
    // a whole circle about the centre: no half, no band, no line across
    expect(Math.max(...d) - Math.min(...d)).toBeLessThan(R * 1e-6);
    const turn = points.map(([x, y]) => Math.atan2(y - cy, x - cx)).sort((a, b) => a - b);
    for (let i = 1; i < turn.length; i++) expect(turn[i] - turn[i - 1]).toBeLessThan(0.7);
    expect(turn[0] + 2 * Math.PI - turn.at(-1)).toBeLessThan(0.7);
    return d[0] / R;
  });
  const [outline, shell, disc, nub] = shapes,
    look = ballTint(o.top);
  expect(radii[0]).toBeCloseTo(1, 6);
  expect(radii[1]).toBeGreaterThan(0.9);
  expect(radii[2]).toBeCloseTo(DISC_R, 6);
  expect(radii[3]).toBeCloseTo(NUB_R, 6);
  expect(shapes.map((s) => s.level)).toEqual([0, 1, 2, 3]);
  expect(outline.colour).toBe(o.line || '#3a3f4c');
  expect(shell.colour).toBe(o.bottom || look.skin);
  expect(disc.colour).toBe(o.disc || look.disc);
  expect(nub.colour).toBe(o.nub || look.nub);
  // the outline is the only line: nothing is drawn about the disc
  expect(shapes.filter((s) => s.colour === outline.colour).length).toBe(1);
  for (const s of [shell, disc, nub]) expect(dark(tone(s.colour))).toBe(false);
}
test('the flat mark: an outline, a skin disc, a soft disc and a nub; the kind picks the tone', () => {
  for (const o of [
    {},
    { top: '#3b8de0' },
    { top: '#45ad7c', line: '#54412e' },
    // the muted inlay of a Center floor names its colours outright
    { nub: '#bd8178', disc: '#dbbbb0', bottom: '#e6d6c7', line: '#b7afa0' },
    // options of older marks mean nothing: no half is flipped and no band is drawn
    { flip: true, band: 0.2, button: '#ff0000' },
  ]) {
    const shapes = [];
    ballMark((colour, points, level) => shapes.push({ colour, points, level }), 2, -1, 0.5, o);
    expectSkinMark(shapes, 2, -1, 0.5, o);
  }
});
test('the wall and floor marks are that mark, flat on their surface', () => {
  const wall = drawn((r) => wallBall(r, 0, 2, -3, 0.5)),
    floor = drawn((r) => floorBall(r, 1, 2, 0.8)),
    blue = drawn((r) => wallBall(r, 0, 2, -3, 0.5, { top: '#3f8fd6' }));
  for (const [v, flat, centre, R, top] of [
    [wall, (p) => [p[0], p[1]], [0, 2], 0.5],
    [floor, (p) => [p[0], p[2]], [1, 2], 0.8],
    [blue, (p) => [p[0], p[1]], [0, 2], 0.5, '#3f8fd6'],
  ]) {
    const look = ballTint(top),
      at = v.map(({ p, c }) => {
        const [a, b] = flat(p);
        return { r: Math.hypot(a - centre[0], b - centre[1]) / R, c };
      });
    for (const q of at) {
      // ink is the outline, never a ring about the disc
      if (dark(q.c)) expect(q.r).toBeGreaterThan(0.99);
      else if (look.pierced && same(q.c, tone(STUD)))
        expect(Math.abs(q.r - BAR)).toBeLessThan(BEAD + 1e-6);
      else if (q.r > 0.9) expect(same(q.c, tone(look.skin))).toBe(true);
      else if (q.r > 0.2) expect(same(q.c, tone(look.disc))).toBe(true);
      else expect(same(q.c, tone(look.nub))).toBe(true);
    }
    for (const [lo, hi] of [
      [0.99, 1.01],
      [0.9, 0.95],
      [DISC_R - 0.01, DISC_R + 0.01],
      [NUB_R - 0.01, NUB_R + 0.01],
    ])
      expect(at.filter((q) => q.r > lo && q.r < hi).length).toBeGreaterThan(15);
    expect(v.triangles).toBeLessThanOrEqual(look.pierced ? 112 + 12 : 112);
  }
});

test('the sign on a Center, a Mart and the League: a skin disc in a dark rim, a soft disc, a nub', () => {
  for (const [top, label] of [
    [undefined, 'center'],
    ['#3f76a1', 'mart'],
  ]) {
    const g = new T.Group(),
      r = 0.5,
      look = ballTint(top),
      paint = (hex) => new T.Color(hex).toArray();
    fieldBall(g, 0, 0, 0, r, undefined, top);
    expect(g.children.length, 'four discs, and two beads on the pierced kind').toBe(
      look.pierced ? 6 : 4,
    );
    // every part is a disc about the middle: nothing spans half the sign or crosses it
    for (const m of g.children.slice(0, 4)) {
      expect(m.geometry.type, label).toBe('CylinderGeometry');
      expect([m.position.x, m.position.y], label).toEqual([0, 0]);
      expect(m.scale.x, label).toBe(m.scale.z);
    }
    for (const m of g.children.slice(4)) {
      expect(Math.abs(m.position.x), label).toBeCloseTo(r * BAR, 6);
      expect(m.position.y, label).toBe(0);
    }
    expect(triangles(g), label).toBeLessThanOrEqual(look.pierced ? 320 + 64 : 320);
    finishScenery(g);
    const v = meshVertices(g, vertexColour).map(({ p, c }) => ({
      r: Math.hypot(p[0], p[1]) / r,
      z: p[2],
      c,
    }));
    const front = (list) => Math.max(...list.map((q) => q.z)),
      rim = v.filter((q) => dark(q.c)),
      beads = v.filter((q) => !dark(q.c) && samePaint(q.c, paint(STUD))),
      face = v.filter((q) => !dark(q.c) && !beads.includes(q)),
      skin = face.filter((q) => samePaint(q.c, paint(look.skin))),
      disc = face.filter((q) => samePaint(q.c, paint(look.disc))),
      nub = face.filter((q) => samePaint(q.c, paint(look.nub)));
    expect(rim.length + skin.length + disc.length + nub.length + beads.length, label).toBe(
      v.length,
    );
    expect(beads.length > 0, label).toBe(look.pierced);
    // the rim is the only dark part, and it lies behind the face: no ring about the disc
    for (const q of rim) {
      expect(q.r > 0.99 || q.r < 1e-6, label).toBe(true);
      expect(q.z, label).toBeLessThan(front(skin));
    }
    expect(Math.max(...skin.map((q) => q.r)), label).toBeGreaterThan(0.85);
    expect(Math.max(...disc.map((q) => q.r)), label).toBeCloseTo(DISC_R, 6);
    expect(Math.max(...nub.map((q) => q.r)), label).toBeCloseTo(NUB_R, 6);
    for (const list of [skin, disc, nub]) expect(list.length, label).toBeGreaterThan(8);
    // the disc lies almost flat on the face; the nub stands out of it
    expect(front(disc), label).toBeGreaterThan(front(skin));
    expect(front(disc) - front(skin), label).toBeLessThan(0.02);
    expect(front(nub) - front(disc), label).toBeGreaterThan(0.1 * r);
    expect(front(skin), label).toBeGreaterThan(front(rim));
  }
});

test('the loose ball (Oak’s table, his throw, the Center counter): three soft parts', () => {
  for (const [ball, R, label, top] of [
    [starterBall(), 0.14, 'starter'],
    [looseBall(ballParts(0.084)), 0.084, 'counter'],
    [looseBall(ballParts(0.1, { top: '#3f8fd6' })), 0.1, 'blue', '#3f8fd6'],
  ]) {
    expect(
      ball.children.map((m) => m.name),
      label,
    ).toEqual(['shell', 'disc', 'nub']);
    expectSkinBall(
      meshVertices(ball, (m) => materialColour(m)),
      [0, 0, 0],
      R,
      label,
      top,
    );
    // soft and dry, not lacquer
    for (const m of ball.children) {
      expect(m.material.roughness, label).toBeGreaterThanOrEqual(0.5);
      expect(m.material.metalness, label).toBe(0);
    }
    // the shell is one whole sphere, not two halves
    const box = new T.Box3().setFromObject(ball.children[0]);
    expect(box.min.y, label).toBeCloseTo(-R, 6);
    expect(box.max.y, label).toBeCloseTo(R, 6);
  }
  // No dearer than the balls with a bezel and a dome: 432 and 620 triangles.
  expect(triangles(starterBall())).toBeLessThanOrEqual(432);
  expect(triangles(looseBall(ballParts(0.084)))).toBeLessThanOrEqual(620);
});

test('the six balls of a treatment are loose balls that share their parts', () => {
  const V = () => new T.Vector3(),
    indoor = new T.Group(),
    w = {
      room: { patron: { position: V() } },
      red: { position: V(), rotation: { y: 0 } },
      buddy: { position: V() },
      marker: {},
      sh: { position: V() },
      indoor,
    };
  makeStage().start(w, { x: 0, z: 0 });
  const balls = indoor.children.filter((c) => c.isGroup);
  expect(balls.length).toBe(6);
  let meshes = 0;
  for (const g of balls) {
    expect(g.children.map((m) => m.name)).toEqual(['shell', 'disc', 'nub']);
    g.children.forEach((m, i) => {
      meshes++;
      expect(m.geometry).toBe(balls[0].children[i].geometry);
      expect(m.material).toBe(balls[0].children[i].material);
    });
    expect(g.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]); // the nub faces the room
  }
  expect(meshes).toBe(18);
  expectSkinBall(
    meshVertices(balls[0], (m) => materialColour(m)),
    [0, 0, 0],
    0.084,
    'treatment',
  );
});

test('the thrown ball: a skin lid and base that meet in a hairline of their own colour', () => {
  const cast = new T.Group(),
    fx = createEffects(cast),
    mesh = cast.children.find((c) => c.isMesh && c.geometry.attributes.lid),
    a = mesh.geometry.attributes,
    v = [];
  for (let i = 0; i < a.position.count; i++)
    v.push({
      p: [a.position.getX(i), a.position.getY(i), a.position.getZ(i)],
      c: [a.color.getX(i), a.color.getY(i), a.color.getZ(i)],
      lid: a.lid.getX(i) > 0.5,
    });
  // The inside of the two halves is dark, and is seen only when the ball is open: both discs
  // lie inside the shell, flat, at the top of the groove. Nothing else on the ball is dark.
  const rim = Math.max(...v.filter((q) => dark(q.c)).map((q) => q.p[1]));
  expect(rim).toBeGreaterThan(0);
  expect(rim).toBeLessThan(0.03);
  for (const q of v.filter((q) => dark(q.c))) {
    expect(q.p[1]).toBeCloseTo(rim, 6);
    expect(Math.hypot(q.p[0], q.p[2])).toBeLessThan(0.99);
  }
  const got = expectSkinBall(
    v.filter((q) => !dark(q.c)),
    [0, 0, 0],
    1,
    'thrown',
  );
  // The groove: a band of the shell's own colour, set in by a hair, between lid and base.
  const skin = tone(SKIN),
    groove = v.filter(
      (q) =>
        Math.abs(Math.hypot(q.p[0], q.p[2]) - 0.985) < 1e-6 &&
        Math.abs(q.p[1]) <= rim + 1e-6 &&
        !dark(q.c),
    );
  expect(groove.length).toBeGreaterThan(20);
  for (const q of groove) expect(same(q.c, skin)).toBe(true);
  // The lid is the part above the middle only: skin, and the part of the disc that lies on it,
  // so the disc opens with the ball. The nub stays on the base.
  const lid = v.filter((q) => q.lid),
    disc = tone(DISC),
    nub = tone(NUB);
  expect(Math.min(...lid.map((q) => q.p[1]))).toBeGreaterThan(-1e-9);
  expect(lid.some((q) => same(q.c, skin))).toBe(true);
  expect(lid.some((q) => same(q.c, disc))).toBe(true);
  expect(lid.some((q) => same(q.c, nub))).toBe(false);
  for (const q of v.filter((q) => same(q.c, disc)))
    expect(q.lid ? q.p[1] : -q.p[1]).toBeGreaterThan(-1e-9);
  expect(v.some((q) => !q.lid && same(q.c, disc))).toBe(true);
  expect(got.nub.length).toBeGreaterThan(10);
  // Soft and dry, not lacquer.
  expect(mesh.material.roughness).toBeGreaterThanOrEqual(0.5);
  expect(mesh.material.metalness).toBe(0);
  // No dearer than the ball it replaces, which drew 1184 triangles.
  expect(mesh.geometry.index.count / 3).toBeLessThanOrEqual(1184);
  fx.dispose();
});

test('the ball in the interface: an outline, a disc and a nub, with no ring and no line across', () => {
  for (const style of ['', 'empty', 'spent']) {
    const svg = ballIcon(style),
      circles = [...svg.matchAll(/<circle ([^>]*)\/>/g)].map((m) => m[1]);
    expect(svg).not.toContain('<path');
    expect(svg).not.toContain('<line');
    expect(circles.length).toBe(3);
    for (const c of circles) expect(c).toContain('cx="14" cy="14"');
    const r = circles.map((c) => Number(c.match(/ r="([\d.]+)"/)[1])),
      R = r[0] + Number(circles[0].match(/stroke-width="([\d.]+)"/)[1]) / 2;
    expect(r[1] / R).toBeLessThan(0.5);
    expect(r[1] / R).toBeGreaterThan(0.4);
    expect(r[2] / R).toBeLessThan(0.2);
    expect(r[2] / R).toBeGreaterThan(0.12);
    // the shell in its outline, the disc and the nub; the outline is the only line
    expect(circles[0]).toContain('fill="var(--ball-base,#f6c9a8)"');
    expect(circles[0]).toContain('stroke="var(--ball-ink,#30393e)"');
    expect(circles[1]).toContain('fill="var(--ball-disc,#ee9a92)"');
    expect(circles[2]).toContain('fill="var(--ball-top,#cf5f66)"');
    expect(svg.match(/stroke=/g).length).toBe(1);
  }
  for (const key of ['ball', 'party']) {
    const mark = icon(key),
      inner = mark.slice(mark.indexOf('>') + 1);
    expect(mark, key).not.toMatch(/h\d|H\d/); // no horizontal stroke
    expect(mark.match(/<circle/g).length, key).toBe(3);
    // the disc is filled with the second-lightest shade and the nub with the ink, without lines
    expect(inner.match(/fill="var\(--mist\)" stroke="none"/g).length, key).toBe(1);
    expect(inner.match(/fill="currentColor" stroke="none"/g).length, key).toBe(1);
  }
  expect(icon('ball')).not.toContain('<path');
  // In the four shades: paper in an ink outline, the disc one shade down, the nub in the ink.
  const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8'),
    rule = read('ui/classic.css').match(/\.gb-ui \.pk-ball:not\(\.empty, \.spent\) \{([^}]*)\}/)[1];
  expect(rule).toContain('--ball-base: var(--paper);');
  expect(rule).toContain('--ball-ink: var(--ink);');
  expect(rule).toContain('--ball-disc: var(--mist);');
  expect(rule).toContain('--ball-top: var(--ink);');
  // An empty and a spent ball keep all three parts in their greys.
  for (const state of ['empty', 'spent']) {
    const grey = read('interface.css').match(new RegExp(`\\.pk-ball\\.${state} \\{([^}]*)\\}`))[1];
    for (const part of ['--ball-base', '--ball-disc', '--ball-top', '--ball-ink'])
      expect(grey, state).toContain(part + ': #');
  }
});

test('the marks drawn by hand follow the same arrangement in their own medium', () => {
  const read = (p) => readFileSync(new URL('../src/interiors/' + p, import.meta.url), 'utf8');
  // chalk on the School board and the picture at the Fan Club; the monitor; the carved stone
  expect(read('cottages.js')).toContain(
    "chalk('#f3b8a9', arc(1.5, 2.2, 0.3 * DISC_R, 0, TAU, 12));",
  );
  expect(read('cottages.js')).toContain('put(DISC, arc(0, 0, 0.28 * DISC_R, 0, TAU, 8));');
  expect(read('cottages.js')).toContain('put(NUB, arc(0, 0, 0.28 * NUB_R, 0, TAU, 8));');
  expect(read('lab.js')).toContain("r.wall(ink(DISC, 'raw', 1.3), arc(-0.03, 1.27, 0.15 * DISC_R");
  expect(read('lab.js')).toContain("r.wall(ink(NUB, 'raw', 1.2), arc(-0.03, 1.27, 0.15 * NUB_R");
  expect(read('tower.js')).toContain('0.14 * DISC_R, 0, TAU, 8), z + 0.106);');
  expect(read('tower.js')).toContain('0.14 * NUB_R, 0, TAU, 6), z + 0.108);');
});

test('no maker of a ball keeps a red half, a belt or a bezel in its source', () => {
  const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
  for (const p of [
    'art/ball-look.js',
    'art/scenery/kit.js',
    'art/loose-ball.js',
    'interiors/instruments.js',
    'center/stage.js',
    'story/pallet-lab.js',
    'ui/handheld.js',
  ])
    expect([
      p,
      /hemisphere|upper half|red half|dark belt|equatorial|halves\[|bezel/i.test(read(p)),
    ]).toEqual([p, false]);
  expect(
    /hemisphere|upper half|red half|dark belt|equatorial|halves\[/i.test(
      read('interiors/props.js'),
    ),
  ).toBe(false);
});
