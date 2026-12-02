// CPU-only route audit: sample the actual 3D room's collision definition. Never opens a
// page, creates a WebGL context, modifies a journey, or assumes a visual/phone FPS result.
import { createHash } from 'node:crypto';
import { buildings } from '../src/atlas.js';
import { floorsOf, interiorFor } from '../src/interiors.js';
import { roomFree, roomSpeechClear } from '../src/roomwalk.js';
export const tower = buildings.find((b) => b.id === 'tower');
export function flood(room, start) {
  const scale = 5,
    round = (p) => Math.round(p * scale),
    key = (i, j) => i + ',' + j,
    first = [round(start.x), round(start.z)];
  const visited = new Set(),
    q = [];
  if (roomFree(room, start.x, start.z) && roomFree(room, first[0] / scale, first[1] / scale)) {
    q.push(first);
    visited.add(key(...first));
  }
  for (let k = 0; k < q.length; k++) {
    const [i, j] = q[k];
    for (const [a, b] of [
      [i - 1, j],
      [i + 1, j],
      [i, j - 1],
      [i, j + 1],
    ]) {
      const k2 = key(a, b);
      if (visited.has(k2) || !roomFree(room, a / scale, b / scale)) continue;
      visited.add(k2);
      q.push([a, b]);
    }
  }
  return {
    points: q.length,
    near: (p, dist, speech = false) =>
      q.some(
        ([i, j]) =>
          Math.hypot(i / scale - p.x, j / scale - p.z) < dist &&
          (!speech || roomSpeechClear(room, { x: i / scale, z: j / scale }, p)),
      ),
  };
}
export function auditTower() {
  const floors = Array.from({ length: floorsOf(tower) }, (_, i) => interiorFor(tower, i + 1));
  const out = [];
  for (const [i, r] of floors.entries()) {
    const n = i + 1,
      stairs = r.spots.filter((s) => s.action === 'floor'),
      hash = createHash('sha256');
    let meshes = 0,
      tris = 0,
      sound = true;
    r.obj.traverse((m) => {
      const g = m.geometry;
      if (!g) return;
      meshes++;
      const a = g.attributes.position.array;
      hash.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength));
      tris += (g.index?.count ?? g.attributes.position.count) / 3;
      sound &&= a.every(Number.isFinite);
    });
    const starts = floors.flatMap((room, k) =>
      room.spots
        .filter((s) => s.action === 'floor' && s.floor === n)
        .map((s) => ({ from: k + 1, ...s.arrive })),
    );
    if (n === 1) starts.unshift({ from: 'front door', x: 0, z: 3 });
    const results = starts.map((st) => {
      const f = flood(r, st),
        missing = [];
      for (const s of r.spots) if (!f.near(s, (s.reach || 1.6) - 0.15)) missing.push(s.prompt);
      for (const c of r.cast)
        if (!f.near(c, 1.85, true)) missing.push(c.name + ' ' + (c.id || c.role));
      if (r.npc && !f.near(r.npc, 2.25, true)) missing.push('host');
      if (r.exit && !f.near(r.exit, 1.15)) missing.push('door');
      return {
        ...st,
        freeAtArrival: roomFree(r, st.x, st.z),
        walkableGridPoints: f.points,
        missing,
      };
    });
    out.push({
      floor: n,
      label: r.label,
      meshes,
      triangles: tris,
      finite: sound,
      geometrySHA256: hash.digest('hex'),
      solids: r.solids.length,
      occupants: r.cast.map((c) => c.id || c.castPerson || c.name),
      trainers: r.cast.filter((c) => c.team).length,
      links: stairs.map((s) => ({ floor: s.floor, x: s.x, z: s.z, arrive: s.arrive })),
      fromEachEntrance: results,
    });
  }
  return out;
}
if (import.meta.main) {
  const a = auditTower();
  console.log(JSON.stringify(a, null, 2));
  if (
    a.length !== 7 ||
    a.some((r) => !r.finite || r.fromEachEntrance.some((s) => !s.freeAtArrival || s.missing.length))
  )
    process.exitCode = 1;
}
