// The look of the Sloppy Ball, wherever one is made: a plain off-white shell with no belt and no
// coloured half, and one ringed disc of colour in the middle of its front.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { Room, tone } from '../src/interiors/kit.js';
import { ballMark, floorBall, wallBall, shelfBall, captureBall } from '../src/interiors/props.js';
import { fieldBall } from '../src/art/scenery/kit.js';
import { finishScenery } from '../src/art/scenery/stock.js';
import { ballParts, looseBall } from '../src/art/loose-ball.js';
import { starterBall } from '../src/story/pallet-lab.js';
import { makeStage } from '../src/center/stage.js';
import { createEffects } from '../src/render/effects.js';
import { ball as ballIcon } from '../src/ui/handheld.js';
import { icon } from '../src/ui/marks.js';

// A colour (linear r, g, b) is dark, coloured or pale. Pale is the shell; dark is ink.
const kind = ([r, g, b]) => {
  const hi = Math.max(r, g, b),
    lo = Math.min(r, g, b);
  return hi < 0.12 ? 'dark' : (hi - lo) / hi > 0.35 ? 'coloured' : 'pale';
};
const same = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
// Scenery weathers a pigment from vertex to vertex: the same paint, a little lighter or darker.
const samePaint = (a, b) =>
  a.every((v, i) => Math.abs(v / Math.max(...a) - b[i] / Math.max(...b)) < 0.03);

/** Every vertex a room drew, as { p: [x, y, z], c: [r, g, b] }. */
function drawn(fn) {
  const r = new Room(),
    out = [];
  fn(r);
  let triangles = 0;
  for (const l of r.layers.values()) {
    const step = l.alpha ? 4 : 3;
    triangles += l.i.length / 3;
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

/**
 * A round ball of radius R about `centre` whose button looks along +z: every coloured vertex is
 * on the button disc, every dark one is on its bezel (or is passed by `allowDark`), and the shell
 * is one pale colour above and below the middle.
 */
function expectPlainBall(
  vertices,
  centre,
  R,
  label,
  allowDark = () => false,
  fitting = () => false,
) {
  const rel = vertices.map(({ p, c }) => ({
    x: (p[0] - centre[0]) / R,
    y: (p[1] - centre[1]) / R,
    z: (p[2] - centre[2]) / R,
    c,
    kind: kind(c),
  }));
  const coloured = rel.filter((v) => v.kind === 'coloured'),
    dark = rel.filter((v) => v.kind === 'dark');
  expect(coloured.length, label + ': a disc of colour').toBeGreaterThan(3);
  for (const v of coloured) {
    expect(Math.hypot(v.x, v.y), label + ': colour stays on the disc').toBeLessThan(0.3);
    expect(v.z, label + ': the disc is on the front').toBeGreaterThan(0.95);
  }
  expect(same(coloured[0].c, coloured.at(-1).c), label + ': one colour').toBe(true);
  expect(dark.length, label + ': a dark ring').toBeGreaterThan(3);
  for (const v of dark) {
    if (allowDark(v)) continue;
    expect(Math.hypot(v.x, v.y), label + ': dark stays on the bezel').toBeLessThan(0.41);
    expect(v.z, label + ': the bezel is on the front').toBeGreaterThan(0.85);
  }
  // The ring is wider than the disc, so the disc is ringed, and about 1.25 times the old button.
  const ringR = Math.max(...dark.filter((v) => !allowDark(v)).map((v) => Math.hypot(v.x, v.y))),
    discR = Math.max(...coloured.map((v) => Math.hypot(v.x, v.y)));
  expect(ringR, label).toBeGreaterThan(discR + 0.08);
  expect(ringR, label).toBeGreaterThan(0.36);
  // The dome stands proud of its base.
  const zs = coloured.map((v) => v.z);
  expect(Math.max(...zs) - Math.min(...zs), label + ': domed').toBeGreaterThan(0.04);
  // The shell, away from the button: pale, the same above and below, and whole at the middle.
  const shell = rel.filter(
    (v) =>
      !fitting(v) &&
      Math.abs(Math.hypot(v.x, v.y, v.z) - 1) < 0.03 &&
      (v.z < 0.8 || Math.hypot(v.x, v.y) > 0.5),
  );
  const top = shell.filter((v) => v.y > 0.3),
    bottom = shell.filter((v) => v.y < -0.3),
    middle = shell.filter((v) => Math.abs(v.y) < 0.12);
  for (const part of [top, bottom, middle]) expect(part.length, label).toBeGreaterThan(7);
  for (const v of shell) {
    if (allowDark(v)) continue;
    expect(v.kind, label + ': the shell is pale').toBe('pale');
    expect(same(v.c, top[0].c), label + ': both halves are the same off-white').toBe(true);
  }
  return { colour: coloured[0].c, shell: top[0].c };
}

test('the furniture ball: one off-white shell, no belt, and a ringed dome that takes the tint', () => {
  for (const [R, o, label] of [
    [0.09, {}, 'small'],
    [0.15, {}, 'close'],
    [0.4, { turn: 0 }, 'great'],
    [0.09, { top: '#3f8fd6' }, 'blue'],
    [0.16, { top: '#7b4fc9' }, 'purple'],
    [0.12, { top: '#f2c230' }, 'yellow'],
  ]) {
    // Seen close, a ball has a small steel hinge at the back of its seam: pale, like the shell.
    const hinge = (q) => q.z < -0.9 && Math.abs(q.y) < 0.25 && Math.abs(q.x) < 0.35;
    const v = drawn((r) => captureBall(r, 1, 2, 3, R, o)),
      got = expectPlainBall(v, [1, 2, 3], R, label, undefined, hinge);
    expect(same(got.colour, tone(o.top || '#b22b2e')), label + ': the tint is the disc').toBe(true);
    expect(same(got.shell, tone('#d7d6cb')), label + ': the shell is not tinted').toBe(true);
  }
  // Fewer parts than the ball of two cups, a belt and a four-part button.
  expect(drawn((r) => captureBall(r, 0, 0, 0, 0.09)).triangles).toBeLessThanOrEqual(624);
  expect(drawn((r) => captureBall(r, 0, 0, 0, 0.15)).triangles).toBeLessThanOrEqual(1528);
});

test('the shelf ball: a plain shell with its ringed dot to the front', () => {
  for (const top of ['#e8483f', '#3f8fd6', '#5fa85a', '#b22b2e']) {
    const R = 0.075,
      v = drawn((r) => shelfBall(r, 0.5, 1, -2, R, top)),
      c = [0.5, 1 + R, -2];
    const rel = v.map(({ p, c: col }) => ({
      r: Math.hypot(p[0] - c[0], p[1] - c[1]) / R,
      y: (p[1] - c[1]) / R,
      z: (p[2] - c[2]) / R,
      c: col,
      kind: kind(col),
    }));
    const coloured = rel.filter((q) => q.kind === 'coloured'),
      dark = rel.filter((q) => q.kind === 'dark'),
      pale = rel.filter((q) => q.kind === 'pale');
    expect(coloured.length).toBeGreaterThan(3);
    expect(dark.length).toBeGreaterThan(3);
    for (const q of coloured) {
      expect(q.r).toBeLessThan(0.3);
      expect(q.z).toBeGreaterThan(1);
      expect(same(q.c, tone(top))).toBe(true);
    }
    for (const q of dark) {
      expect(q.r).toBeLessThan(0.41);
      expect(q.z).toBeGreaterThan(1);
    }
    // the shell reaches both poles and the middle in one colour
    expect(Math.max(...pale.map((q) => q.y))).toBeCloseTo(1, 5);
    expect(Math.min(...pale.map((q) => q.y))).toBeCloseTo(-1, 5);
    expect(pale.some((q) => Math.abs(q.y) < 1e-6)).toBe(true);
    for (const q of pale) expect(same(q.c, pale[0].c)).toBe(true);
    expect(v.triangles).toBeLessThanOrEqual(64);
  }
});

/** A flat mark is four whole circles about one centre: outline, shell, ring, dot. */
function expectPlainMark(shapes, cx, cy, R, o = {}) {
  expect(shapes.length).toBe(4);
  const radii = shapes.map(({ points }) => {
    const d = points.map(([x, y]) => Math.hypot(x - cx, y - cy));
    // a whole circle about the centre: no half, no band, no line across
    expect(Math.max(...d) - Math.min(...d)).toBeLessThan(R * 1e-6);
    const turn = points.map(([x, y]) => Math.atan2(y - cy, x - cx)).sort((a, b) => a - b);
    for (let i = 1; i < turn.length; i++) expect(turn[i] - turn[i - 1]).toBeLessThan(0.7);
    expect(turn[0] + 2 * Math.PI - turn.at(-1)).toBeLessThan(0.7);
    return d[0] / R;
  });
  const [outline, shell, ring, dot] = shapes;
  expect(radii[0]).toBeCloseTo(1, 6);
  expect(radii[1]).toBeGreaterThan(0.9);
  expect(radii[2]).toBeCloseTo(0.375, 6); // 1.25 times the old button of 0.3
  expect(radii[3]).toBeLessThan(radii[2] - 0.1);
  expect(shapes.map((s) => s.level)).toEqual([0, 1, 2, 3]);
  expect(outline.colour).toBe(ring.colour);
  expect(shell.colour).toBe(o.bottom || '#fffaf0');
  expect(dot.colour).toBe(o.top || '#e8483f');
  expect(kind(tone(shell.colour))).toBe('pale');
  return { outline, shell, ring, dot };
}
test('the flat mark: an outline, a plain disc and a ringed dot; a tint colours only the dot', () => {
  for (const o of [
    {},
    { top: '#3b8de0' },
    { top: '#45ad7c', line: '#54412e' },
    { top: '#bd8178', bottom: '#e4dfcf', line: '#b7afa0' },
    // options of the old mark mean nothing now: no half is flipped and no band is drawn
    { flip: true, band: 0.2, button: '#ff0000' },
  ]) {
    const shapes = [];
    ballMark((colour, points, level) => shapes.push({ colour, points, level }), 2, -1, 0.5, o);
    const { outline } = expectPlainMark(shapes, 2, -1, 0.5, o);
    expect(outline.colour).toBe(o.line || '#3a3f4c');
    expect(shapes.map((s) => kind(tone(s.colour)) === 'coloured')).toEqual([
      false,
      false,
      false,
      true,
    ]);
  }
});
test('the wall and floor marks are that mark, flat on their surface', () => {
  const wall = drawn((r) => wallBall(r, 0, 2, -3, 0.5)),
    floor = drawn((r) => floorBall(r, 1, 2, 0.8));
  for (const [v, flat, centre, R] of [
    [wall, (p) => [p[0], p[1]], [0, 2], 0.5],
    [floor, (p) => [p[0], p[2]], [1, 2], 0.8],
  ]) {
    const at = v.map(({ p, c }) => {
      const [a, b] = flat(p);
      return { r: Math.hypot(a - centre[0], b - centre[1]) / R, kind: kind(c) };
    });
    expect(at.filter((q) => q.kind === 'coloured').length).toBeGreaterThan(3);
    for (const q of at) {
      if (q.kind === 'coloured') expect(q.r).toBeLessThan(0.26);
      // ink is the outline or the ring about the dot, never anything between them
      if (q.kind === 'dark') expect(q.r > 0.99 || q.r < 0.38).toBe(true);
    }
    expect(at.filter((q) => q.kind === 'pale' && q.r > 0.9).length).toBeGreaterThan(20);
  }
  expect(wall.triangles).toBeLessThanOrEqual(112);
});

test('the sign on a Center, a Mart and the League: a plain disc in a dark rim with a ringed dot', () => {
  for (const [top, label] of [
    [undefined, 'center'],
    ['#3f6f9c', 'mart'],
  ]) {
    const g = new T.Group(),
      r = 0.5;
    fieldBall(g, 0, 0, 0, r, undefined, top);
    expect(g.children.length, 'four discs, not six parts').toBe(4);
    // every part is a disc about the middle: nothing spans half the sign or crosses it
    for (const m of g.children) {
      expect(m.geometry.type, label).toBe('CylinderGeometry');
      expect([m.position.x, m.position.y], label).toEqual([0, 0]);
      expect(m.scale.x, label).toBe(m.scale.z);
    }
    finishScenery(g);
    const v = meshVertices(g, vertexColour).map(({ p, c }) => ({
      r: Math.hypot(p[0], p[1]) / r,
      z: p[2],
      c,
      kind: kind(c),
    }));
    const coloured = v.filter((q) => q.kind === 'coloured'),
      dark = v.filter((q) => q.kind === 'dark'),
      pale = v.filter((q) => q.kind === 'pale');
    expect(coloured.length, label).toBeGreaterThan(8);
    for (const q of coloured) expect(q.r, label).toBeLessThan(0.25);
    for (const q of coloured) expect(samePaint(q.c, coloured[0].c), label).toBe(true);
    for (const q of dark) expect(q.r > 0.99 || q.r < 0.38, label).toBe(true);
    expect(Math.max(...dark.filter((q) => q.r < 0.5).map((q) => q.r)), label).toBeCloseTo(0.37, 6);
    expect(
      pale.some((q) => q.r > 0.85),
      label,
    ).toBe(true);
    for (const q of pale) expect(samePaint(q.c, pale[0].c), label).toBe(true);
    // the dot stands in front of its ring, the ring in front of the disc
    const front = (list) => Math.max(...list.map((q) => q.z));
    expect(front(coloured), label).toBeGreaterThan(front(dark));
    expect(front(dark), label).toBeGreaterThan(front(pale));
  }
});

test('the loose ball (Oak’s table, his throw, the Center counter): three parts, one of them coloured', () => {
  for (const [ball, R, label] of [
    [starterBall(), 0.14, 'starter'],
    [looseBall(ballParts(0.084, { rough: [0.4, 0.45, 0.28] })), 0.084, 'counter'],
  ]) {
    expect(
      ball.children.map((m) => m.name),
      label,
    ).toEqual(['shell', 'bezel', 'dot']);
    expect(
      ball.children.map((m) => kind(materialColour(m))),
      label,
    ).toEqual(['pale', 'dark', 'coloured']);
    expectPlainBall(
      meshVertices(ball, (m) => materialColour(m)),
      [0, 0, 0],
      R,
      label,
    );
    // the shell is one whole sphere, not two halves
    const box = new T.Box3().setFromObject(ball.children[0]);
    expect(box.min.y, label).toBeCloseTo(-R, 6);
    expect(box.max.y, label).toBeCloseTo(R, 6);
  }
  let triangles = 0;
  for (const m of starterBall().children) triangles += m.geometry.index.count / 3;
  expect(triangles).toBeLessThanOrEqual(672);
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
    expect(g.children.map((m) => m.name)).toEqual(['shell', 'bezel', 'dot']);
    g.children.forEach((m, i) => {
      meshes++;
      expect(m.geometry).toBe(balls[0].children[i].geometry);
      expect(m.material).toBe(balls[0].children[i].material);
    });
    expect(g.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]); // the dot faces the room
  }
  expect(meshes).toBe(18); // four parts each before: 24
  expectPlainBall(
    meshVertices(balls[0], (m) => materialColour(m)),
    [0, 0, 0],
    0.084,
    'treatment',
  );
});

test('the thrown ball: an off-white lid and base that meet in a hairline of their own colour', () => {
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
  // lie inside the shell, flat, at the top of the groove.
  const rim = Math.max(...v.filter((q) => kind(q.c) === 'dark' && q.p[2] < 0).map((q) => q.p[1]));
  expect(rim).toBeGreaterThan(0);
  expect(rim).toBeLessThan(0.03);
  const inside = (q) => Math.abs(q.y - rim) < 1e-6 && Math.hypot(q.x, q.z) < 0.99;
  const got = expectPlainBall(v, [0, 0, 0], 1, 'thrown', inside);
  expect(same(got.colour, new T.Color('#e2332f').toArray())).toBe(true);
  // The groove: a band of the shell's own colour, set in by a hair, between lid and base.
  const groove = v.filter(
    (q) =>
      Math.abs(Math.hypot(q.p[0], q.p[2]) - 0.985) < 1e-6 &&
      Math.abs(q.p[1]) <= rim + 1e-6 &&
      kind(q.c) !== 'dark',
  );
  expect(groove.length).toBeGreaterThan(20);
  for (const q of groove) expect(same(q.c, got.shell)).toBe(true);
  // The lid is the upper half only, and it is the colour of the base.
  const lid = v.filter((q) => q.lid),
    base = v.filter((q) => !q.lid && kind(q.c) === 'pale' && q.p[1] < -0.1);
  expect(Math.min(...lid.map((q) => q.p[1]))).toBeGreaterThan(0);
  expect(lid.filter((q) => kind(q.c) === 'pale').every((q) => same(q.c, base[0].c))).toBe(true);
  expect(lid.some((q) => kind(q.c) === 'coloured')).toBe(false);
  // No dearer than the ball it replaces, which drew 1224 triangles.
  expect(mesh.geometry.index.count / 3).toBeLessThan(1224);
  fx.dispose();
});

test('the ball in the interface: an outline, a ring and a dot, with no line across', () => {
  for (const style of ['', 'empty', 'spent']) {
    const svg = ballIcon(style),
      circles = [...svg.matchAll(/<circle ([^>]*)\/>/g)].map((m) => m[1]);
    expect(svg).not.toContain('<path');
    expect(svg).not.toContain('<line');
    expect(circles.length).toBe(3);
    for (const c of circles) expect(c).toContain('cx="14" cy="14"');
    const r = circles.map((c) => Number(c.match(/ r="([\d.]+)"/)[1]));
    expect(r[0]).toBeGreaterThan(r[1]);
    expect(r[1]).toBeGreaterThan(r[2] + 1.5); // the dot sits clear inside its ring
    // the shell and the ring are filled with the base; only the dot takes the colour
    expect(circles[0]).toContain('fill="var(--ball-base,#fffdf5)"');
    expect(circles[1]).toContain('fill="var(--ball-base,#fffdf5)"');
    expect(circles[2]).toContain('fill="var(--ball-top,#ec4850)"');
    expect(svg.match(/--ball-top/g).length).toBe(1);
  }
  for (const key of ['ball', 'party']) {
    const mark = icon(key);
    expect(mark, key).not.toMatch(/h\d|H\d/); // no horizontal stroke
    expect(mark.match(/<circle/g).length, key).toBe(3);
    expect(mark.match(/fill="currentColor"/g).length, key).toBe(1);
  }
  expect(icon('ball')).not.toContain('<path');
  // In the four shades the dot is the darkest one, on paper, in an ink outline and ring.
  const css = readFileSync(new URL('../src/ui/classic.css', import.meta.url), 'utf8'),
    rule = css.match(/\.gb-ui \.pk-ball:not\(\.empty, \.spent\) \{([^}]*)\}/)[1];
  expect(rule).toContain('--ball-base: var(--paper);');
  expect(rule).toContain('--ball-ink: var(--ink);');
  expect(rule).toContain('--ball-top: var(--ink);');
});

test('no maker of a ball keeps a red half or a belt in its source', () => {
  const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
  for (const p of [
    'art/scenery/kit.js',
    'art/loose-ball.js',
    'interiors/instruments.js',
    'interiors/props.js',
    'center/stage.js',
    'story/pallet-lab.js',
    'ui/handheld.js',
  ])
    expect([
      p,
      /hemisphere|upper half|red half|dark belt|equatorial|halves\[/i.test(read(p)),
    ]).toEqual([p, false]);
});
