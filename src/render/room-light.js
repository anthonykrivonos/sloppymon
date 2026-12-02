// Find the emissive panes the room builder actually drew. An interior is one fused set, not
// one object per fitting. Inspect just its light layers once, on entry; a cached room costs
// nothing to revisit. Explicit outlook attributes take priority over legacy painted sky panes.
import * as T from 'three';
import { bindWindows, paneDepth } from './window-sun.js';
const cache = new WeakMap(),
  up = new T.Vector3(0, 1, 0);
function sources(root) {
  if (cache.has(root)) return cache.get(root);
  const panes = new Map(),
    practicals = new Map(),
    v = [new T.Vector3(), new T.Vector3(), new T.Vector3()],
    e = new T.Vector3(),
    f = new T.Vector3(),
    n = new T.Vector3();
  root.updateWorldMatrix(true, true);
  root.traverse((m) => {
    if (!m.isMesh || !/^room:glow(?:$|:)/.test(m.name)) return;
    const g = m.geometry,
      p = g.attributes.position,
      col = g.attributes.color,
      view = g.attributes.outlook || g.attributes.prospect,
      ix = g.index;
    if (!p || !col || !ix) return;
    for (let k = 0; k < ix.count; k += 3) {
      const ids = [ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)];
      let r = 0,
        b = 0,
        green = 0;
      for (let j = 0; j < 3; j++) {
        const i = ids[j];
        v[j].fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        r += col.getX(i) / 3;
        green += col.getY(i) / 3;
        b += col.getZ(i) / 3;
      }
      if (v[0].y < 0.85 || v[1].y < 0.85 || v[2].y < 0.85 || v[0].y > 7 || v[1].y > 7 || v[2].y > 7)
        continue;
      e.subVectors(v[1], v[0]);
      f.subVectors(v[2], v[0]);
      n.crossVectors(e, f);
      const area = n.length() * 0.5;
      if (area < 0.00015) continue;
      n.normalize();
      const loY = Math.min(...v.map((a) => a.y)),
        hiY = Math.max(...v.map((a) => a.y)),
        h = hiY - loY;
      const loX = Math.min(...v.map((a) => a.x)),
        hiX = Math.max(...v.map((a) => a.x)),
        loZ = Math.min(...v.map((a) => a.z)),
        hiZ = Math.max(...v.map((a) => a.z));
      const x = (loX + hiX) * 0.5,
        y = (loY + hiY) * 0.5,
        z = (loZ + hiZ) * 0.5,
        w = Math.hypot(hiX - loX, hiZ - loZ);
      const explicit = view?.getX(ids[0]) > 0,
        skyColour = b > r * 1.14 && b > 0.65 && green > 0.5;
      if (
        (explicit || skyColour) &&
        Math.abs(n.y) < 0.04 &&
        w > 0.48 &&
        h > 0.4 &&
        w < 5.5 &&
        h < 3.8 &&
        loY > 1.05 &&
        n.x * x + n.z * z < -1.65
      ) {
        const id = [x, y, z, w, h].map((a) => Math.round(a * 20)).join('/');
        if (!panes.has(id))
          panes.set(id, {
            p: new T.Vector3(x, y, z),
            n: n.clone(),
            w,
            h,
            area: w * h,
            score: w * h * (explicit ? 4 : 1),
          });
        continue;
      }
      // Group pieces of the same warm ceiling/wall fitting. Exclude the void, cool screens,
      // highly saturated signs and huge bright backdrops; those are not local practicals.
      if (
        y < 1.14 ||
        Math.abs(x) > 9 ||
        Math.abs(z) > 10 ||
        area > 1.1 ||
        r < 0.62 ||
        green < r * 0.44 ||
        b < r * 0.045 ||
        b > r * 0.92
      )
        continue;
      const id = [x, y, z].map((a) => Math.round(a / 0.58)).join('/');
      let a = practicals.get(id);
      if (!a) {
        a = { p: new T.Vector3(), k: 0 };
        practicals.set(id, a);
      }
      const k1 = area * Math.min(2.8, green);
      a.p
        .addScaledVector(v[0], k1 / 3)
        .addScaledVector(v[1], k1 / 3)
        .addScaledVector(v[2], k1 / 3);
      a.k += k1;
    }
  });
  const windows = [...panes.values()].sort((a, b) => b.score - a.score).slice(0, 2),
    lamp = [...practicals.values()].sort((a, b) => b.k - a.k)[0];
  const result = {
    windows,
    fixture: lamp && lamp.k > 0.01 ? lamp.p.multiplyScalar(1 / lamp.k) : null,
  };
  cache.set(root, result);
  return result;
}
export const roomPortalsGLSL = `uniform vec4 windowA,planeA,windowB,planeB;uniform vec3 fixtureAt;uniform float hasFixture;
 float windowAt(vec3 d,vec4 box,vec4 face){if(box.w<=0.)return 0.;vec3 n=vec3(face.x,0.,face.y);float dn=dot(d,n);if(dn>=-.001)return 0.;float t=dot(box.xyz,n)/dn;vec3 q=t*d-box.xyz;
 vec2 p=vec2(dot(q,vec3(n.z,0.,-n.x)),q.y)/vec2(box.w,face.z);vec2 edge=1.-smoothstep(vec2(.94),vec2(1.04),abs(p));return edge.x*edge.y;}`;
export const portalUniforms = () => ({
  windowA: { value: new T.Vector4() },
  planeA: { value: new T.Vector4() },
  windowB: { value: new T.Vector4() },
  planeB: { value: new T.Vector4() },
  fixtureAt: { value: new T.Vector3() },
  hasFixture: { value: 0 },
});
export function setPortals(u, plan) {
  const origin = roomOrigin;
  for (let i = 0; i < 2; i++) {
    const p = plan?.windows[i],
      b = (i ? u.windowB : u.windowA).value,
      n = (i ? u.planeB : u.planeA).value;
    if (!p) {
      b.set(0, 0, 0, 0);
      continue;
    }
    b.set(p.p.x - origin.x, p.p.y - origin.y, p.p.z - origin.z, p.w * 0.5);
    n.set(p.n.x, p.n.z, p.h * 0.5, 0);
  }
  u.hasFixture.value = plan?.fixture ? 1 : 0;
  if (plan?.fixture) u.fixtureAt.value.copy(plan.fixture).sub(origin).normalize();
}
const roomOrigin = new T.Vector3(0, 1.35, 0.3);
/** One shadow map. Window and practical stay at their own locations while their light weights
 * change with the hour. A blind room has no fake blue opening in its reflection probe. */
export function roomLight(scene, low) {
  const look = scene.userData.look,
    sky = new T.HemisphereLight('#efefea', '#c3b8a2', 0.88),
    key = new T.SpotLight(0xffffff, 1, 25, 1.32, 0.61, 2),
    second = new T.SpotLight(0xffffff, 0, 19, 1.32, 0.61, 2),
    lamp = new T.PointLight('#ffdeae', 1, 6.5, 2);
  const sun = new T.DirectionalLight(0xffffff, 0);
  sun.shadow.mapSize.setScalar(low ? 256 : 512);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.2, far: 32 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00016;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 5;
  key.castShadow = true;
  key.shadow.mapSize.setScalar(low ? 256 : 512);
  key.shadow.camera.near = 0.14;
  key.shadow.camera.far = 25;
  key.shadow.bias = -0.00018;
  key.shadow.normalBias = 0.012;
  scene.add(sky, key, key.target, second, second.target, lamp, sun, sun.target);
  scene.environmentIntensity = 0.69;
  const warm = new T.Color('#ffebd3'),
    cool = new T.Color('#d5e6fe'),
    white = new T.Color('#fff6e6'),
    windowTint = new T.Color();
  const fallback = new T.Vector3(-1.15, 3.7, 0.55),
    depth = paneDepth();
  let plan = { windows: [], fixture: null };
  function place(next) {
    plan = next;
    look.roomPlan = next;
    const [a, b] = next.windows;
    const practical = next.fixture || fallback;
    sun.castShadow = !!a;
    key.castShadow = !a;
    sun.visible = !!a;
    // Keep the optional fill slots in the program. A second pane or a small fixture
    // changes flux, not the shader compiled the first time a player opens that door.
    if (a) {
      sky.position.set(a.n.x * 1.7 - 0.32 * a.p.x, 1.12, a.n.z * 1.7);
      sky.color.set('#fff3df');
      sky.groundColor.set('#8e908b');
    } else {
      sky.position.copy(up);
      sky.color.set('#efefea');
      sky.groundColor.set('#c3b8a2');
    }
    if (a) key.position.copy(a.p).addScaledVector(a.n, 0.2);
    else key.position.copy(practical).addScaledVector(up, 0.04);
    if (a) key.target.position.copy(key.position).addScaledVector(a.n, 4).addScaledVector(up, -1.3);
    else key.target.position.set(0, 0.4, 1.35);
    if (b) {
      second.position.copy(b.p).addScaledVector(b.n, 0.16);
      second.target.position
        .copy(second.position)
        .addScaledVector(b.n, 4)
        .addScaledVector(up, -1.3);
    }
    // If no small fitting is modelled, use broad ceiling bounce, not a sharp extra point.
    lamp.position.copy(practical);
    look.aperture = key.position;
    look.lightDir ??= new T.Vector3();
    look.lightDir.subVectors(key.position, roomOrigin).normalize();
  }
  function added(e) {
    if (!/^room:/.test(e.child.name)) return;
    place(sources(e.child));
    if (plan.windows.length)
      e.child.traverse((m) => {
        if (m.castShadow && m.isMesh && !m.customDepthMaterial) m.customDepthMaterial = depth;
      });
  }
  function removed(e) {
    if (/^room:/.test(e.child.name))
      e.child.traverse((m) => {
        if (m.customDepthMaterial === depth) m.customDepthMaterial = undefined;
      });
  }
  scene.addEventListener('childadded', added);
  scene.addEventListener('childremoved', removed);
  place(plan);
  for (const child of scene.children) added({ child });
  look.roomExposure = (outside) => {
    const [a, b] = plan.windows,
      dark = outside.dark || 0,
      day = Math.max(0.045, 1 - dark * 0.955),
      dusk = outside.dusk || 0,
      level = look.lampLevel ?? 1;
    windowTint
      .copy(cool)
      .lerp(white, 0.43)
      .lerp(warm, 0.42 * dusk);
    key.color.copy(a ? windowTint : warm);
    second.color.copy(windowTint);
    if (a) {
      const d = outside.sunAt || up;
      look.solarRay = d;
      sun.position.copy(roomOrigin).addScaledVector(d, 15);
      sun.target.position.copy(roomOrigin);
      sun.color.copy(outside.clearKey || white);
      sun.intensity = d.y > 0.02 ? 2.75 * (outside.directTransmission ?? 1) : 0;
    } else look.solarRay = null;
    key.intensity = a ? (17 + 8 * Math.sqrt(a.area)) * day : 19 * level;
    second.intensity = b ? (9 + 4.5 * Math.sqrt(b.area)) * day : 0;
    lamp.intensity = a && plan.fixture ? (0.82 + 1.4 * dark) * level : 0;
    // Broad room-side return: the sunlit floor and opposite plaster return light even when
    // the window is behind the person being photographed. No rim following the camera.
    sky.intensity = (a ? 1.45 : 0.86) + 0.22 * dark * level;
    look.key.copy(key.color).multiplyScalar(a ? 0.53 * day : 0.5 * level);
    look.level.setRGB(
      sky.color.r * 0.36 + look.key.r * 0.65,
      sky.color.g * 0.36 + look.key.g * 0.65,
      sky.color.b * 0.36 + look.key.b * 0.65,
    );
  };
  look.key ??= new T.Color();
  look.level ??= new T.Color();
  look.roomExposure({ dark: 0, dusk: 0 });
  bindWindows(scene);
  scene.addEventListener('dispose', () => {
    for (const child of scene.children) removed({ child });
    scene.removeEventListener('childadded', added);
    scene.removeEventListener('childremoved', removed);
    depth.dispose();
  });
}
