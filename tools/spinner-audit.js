// CPU-only audit, NOT an input replay or screenshot. For each legal resting sample test
// eight walking directions with actual expanded collision and the same axis order as play.
// The graph counts a forced ride as an edge for reachability only; sample every real continuous
// animation separately below. Destination prompts are tested by actual interaction radius.
import { PerspectiveCamera, Vector3 } from 'three';
import { buildings } from '../src/atlas.js';
import { interiorFor } from '../src/interiors.js';
import { roomFree, roomSpeechClear } from '../src/roomwalk.js';
import {
  CELL,
  DIR,
  plans,
  center,
  cellAt,
  tile,
  isArrow,
  landing,
  traceRide,
} from '../src/spinners/board.js';
import { createSpinner, manualSpinnerStep } from '../src/spinners/motion.js';
import { spinnerView } from '../src/spinners/view.js';
export const corner = buildings.find((b) => b.id === 'game-corner');
const h = CELL / 7,
  key = (i, j) => i + ',' + j,
  index = (p) => key(Math.round(p.x / h), Math.round(p.z / h));
export function physicalGraph(n) {
  const b = plans[n],
    room = interiorFor(corner, n),
    nodes = new Map(),
    dirs = [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 0],
      [1, 1],
    ],
    free = (x, z) => roomFree(room, x, z);
  for (let j = -37; j <= 37; j++)
    for (let i = -44; i <= 44; i++) {
      const p = { x: i * h, z: j * h },
        c = cellAt(p),
        v = tile(b, ...c);
      if (free(p.x, p.z) && v !== '#' && !isArrow(v)) nodes.set(key(i, j), { p, c, edges: [] });
    }
  for (const s of nodes.values())
    for (const [di, dj] of dirs) {
      const p = { ...s.p },
        m = createSpinner();
      if (manualSpinnerStep(b, m, p, h * di, h * dj, free, 0)) {
        const [c, r] = m.inspect().launch,
          route = traceRide(b, c, r),
          dest = index(center(...route.at(-1)));
        if (!nodes.has(dest)) throw Error('Brake cannot be stood on: ' + dest);
        s.edges.push([dest, 1]);
      } else {
        const dest = index(p);
        if (nodes.has(dest) && dest !== index(s.p)) s.edges.push([dest, 0]);
      }
    }
  function reach(p) {
    const src = index(p);
    if (!nodes.has(src)) throw Error('Missing graph origin ' + src);
    const cost = new Map([[src, 0]]),
      q = [src];
    for (let at = 0; at < q.length; at++) {
      const id = q[at],
        base = cost.get(id);
      for (const [other, delta] of nodes.get(id).edges)
        if ((cost.get(other) ?? Infinity) > base + delta) {
          cost.set(other, base + delta);
          q.push(other);
        }
    }
    return cost;
  }
  const min = (cost, point, rad) => {
    let best = Infinity;
    for (const [id, v] of cost) {
      const p = nodes.get(id).p;
      if (Math.hypot(p.x - point.x, p.z - point.z) < rad && roomSpeechClear(room, p, point))
        best = Math.min(best, v);
    }
    return best;
  };
  return { b, room, nodes, reach, min, index };
}
export function sampleRides(n) {
  const b = plans[n],
    room = interiorFor(corner, n),
    free = (x, z) => roomFree(room, x, z),
    rows = [];
  for (let r = 0; r < b.rows.length; r++)
    for (let c = 0; c < 13; c++)
      if (isArrow(tile(b, c, r))) {
        const route = traceRide(b, c, r),
          launch = center(c, r),
          end = center(...route.at(-1));
        // Some bend arrows are normally reached only while in transit. Approach them from any
        // free side; independently check all center-to-center segments even if there is no manual side.
        for (let i = 1; i < route.length; i++) {
          const p = center(...route[i - 1]),
            q = center(...route[i]);
          for (let j = 0; j <= 24; j++)
            if (!free(p.x + ((q.x - p.x) * j) / 24, p.z + ((q.z - p.z) * j) / 24))
              throw Error('Track clips ' + [n, c, r, i, j]);
        }
        const ok = Object.values(DIR).find(([x, z]) => {
          const v = tile(b, c + x, r + z);
          return v !== '#' && !isArrow(v);
        });
        let frames = null,
          maxStep = 0;
        if (ok) {
          const [x, z] = ok,
            p = { x: launch.x + x * CELL * 0.46, z: launch.z + z * CELL * 0.46 },
            prev = { x: launch.x + x * CELL * 0.54, z: launch.z + z * CELL * 0.54 },
            ride = createSpinner();
          if (!free(p.x, p.z) || !ride.enter(b, prev, p, 0)) throw Error('Launch blocked');
          frames = 0;
          while (ride.active && frames++ < 1800) {
            const old = { ...p };
            ride.advance(p, 1 / 60, free, false, 0, 0);
            maxStep = Math.max(maxStep, Math.hypot(p.x - old.x, p.z - old.z));
          }
          if (
            frames >= 1800 ||
            ride.inspect().last.blocked ||
            Math.hypot(p.x - end.x, p.z - end.z) > 1e-6
          )
            throw Error('Unfinished ride at ' + [c, r]);
        }
        rows.push({
          launch: [c, r],
          arrow: tile(b, c, r),
          stop: route.at(-1),
          cells: route.length,
          real60HzFrames: frames,
          maxFrameTravelM: +maxStep.toFixed(4),
        });
      }
  return rows;
}
export function projection(n, width = 390, height = 608) {
  const b = plans[n],
    cam = new PerspectiveCamera(47, width / height, 0.1, 60),
    eye = new Vector3(),
    aim = new Vector3();
  let minW = Infinity,
    minH = Infinity,
    framed = true,
    samples = 0;
  for (let r = 0; r < b.rows.length; r++)
    for (let c = 0; c < 13; c++)
      if (isArrow(tile(b, c, r)) || tile(b, c, r) === 'o')
        for (const [dc, dr] of [[0, 0], ...Object.values(DIR)]) {
          if (tile(b, c + dc, r + dr) === '#') continue;
          const p = center(c + dc, r + dr),
            q = center(c, r);
          cam.fov = spinnerView(eye, aim, p.x, p.z);
          cam.position.copy(eye);
          cam.lookAt(aim);
          cam.updateMatrixWorld();
          cam.updateProjectionMatrix();
          const v = [
            [-0.37, -0.37],
            [-0.37, 0.37],
            [0.37, -0.37],
            [0.37, 0.37],
          ].map(([x, z]) => new Vector3(q.x + x, 0.055, q.z + z).project(cam));
          framed &&= v.every((k) => Math.abs(k.x) <= 1 && Math.abs(k.y) <= 1);
          const X = v.map((k) => ((k.x + 1) * width) / 2),
            Y = v.map((k) => ((1 - k.y) * height) / 2);
          minW = Math.min(minW, Math.max(...X) - Math.min(...X));
          minH = Math.min(minH, Math.max(...Y) - Math.min(...Y));
          samples++;
        }
  return {
    viewport: [width, height],
    samples,
    allFourGlyphEnvelopeCornersInFrame: framed,
    minEnvelopeWidthCSSpx: +minW.toFixed(1),
    minEnvelopeHeightCSSpx: +minH.toFixed(1),
  };
}
export function auditSpinners() {
  return [3, 4].map((n) => {
    const graph = physicalGraph(n),
      b = graph.b,
      start = landing(n, 'entry'),
      cost = graph.reach(start),
      back = new Set([graph.index(start)]),
      rev = new Map();
    for (const [from, s] of graph.nodes)
      for (const [to] of s.edges) {
        const v = rev.get(to) || [];
        v.push(from);
        rev.set(to, v);
      }
    const q = [...back];
    for (let i = 0; i < q.length; i++)
      for (const f of rev.get(q[i]) || [])
        if (!back.has(f)) {
          back.add(f);
          q.push(f);
        }
    const terminals = Object.fromEntries(
      graph.room.spots
        .filter((s) => s.action === 'floor')
        .map((s) => [s.prompt, graph.min(cost, s, s.reach)]),
    );
    return {
      floor: n === 3 ? 'B2F' : 'B3F',
      gridMetres: h,
      allRestPoints: graph.nodes.size,
      allRestPointsWithReturn: back.size,
      reachableRestPoints: cost.size,
      unsafeReachablePoints: [...cost.keys()].filter((k) => !back.has(k)).length,
      brakes: Object.keys(b.brakes).map((k) => ({
        cell: k,
        name: b.brakes[k],
        minRidesFromEntrance: graph.min(cost, center(...k.split(',').map(Number)), 0.1),
      })),
      minRidesToActivate: terminals,
      projection: projection(n),
      routes: sampleRides(n),
    };
  });
}
if (import.meta.main) {
  const rows = auditSpinners();
  console.log(JSON.stringify(rows, null, 2));
  if (
    rows.some(
      (r) =>
        r.unsafeReachablePoints || r.brakes.some((b) => !Number.isFinite(b.minRidesFromEntrance)),
    )
  )
    process.exitCode = 1;
}
