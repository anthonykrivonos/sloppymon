// An orthographic plate of the original neutral field actor. Store its framing in unscaled
// MODEL units. Each candidate build will supply the current field fitter's metres per unit.
import { Scene, WebGLRenderer, Box3, Vector3, OrthographicCamera } from 'three';
import { fieldActorTemplate } from '../src/art/actors.js';
import { fitCreature } from '../src/scale.js';
import { lightSpecimen } from '../src/studio-light.js';
import { setupPicture } from '../src/render/light.js';
import { warmSurfaces } from '../src/render/surfaces.js';
const size = 352,
  scene = new Scene(),
  renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }),
  camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 200),
  point = new Vector3();
renderer.setSize(size, size, false);
renderer.setClearColor(0, 0);
setupPicture(renderer);
warmSurfaces(renderer);
renderer.shadowMap.enabled = false;
lightSpecimen(scene);
camera.position.set(36, 12, 47);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();
async function shoot(name) {
  const model = fieldActorTemplate(name, false, 1).clone(true),
    fit = fitCreature(model, name, 'field'),
    { min, max } = new Box3().setFromObject(model),
    frame = new Box3();
  for (const x of [min.x, max.x])
    for (const y of [min.y, max.y])
      for (const z of [min.z, max.z])
        frame.expandByPoint(point.set(x, y, z).applyMatrix4(camera.matrixWorldInverse));
  const center = frame.getCenter(new Vector3()),
    span = frame.getSize(new Vector3()),
    half = 0.56 * Math.max(span.x, span.y),
    per = (2 * half) / size;
  camera.left = center.x - half;
  camera.right = center.x + half;
  camera.top = center.y + half;
  camera.bottom = center.y - half;
  camera.updateProjectionMatrix();
  scene.add(model);
  renderer.render(scene, camera);
  scene.remove(model);
  const s = document.createElement('canvas');
  s.width = s.height = size;
  const ctx = s.getContext('2d', { willReadFrequently: true });
  const floor = new Vector3().project(camera),
    rad = Math.max(2, fit.radius / per);
  ctx.save();
  ctx.translate(((floor.x + 1) * size) / 2, ((1 - floor.y) * size) / 2);
  ctx.scale(rad * 1.23, rad * 0.23);
  const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  wash.addColorStop(0, 'rgba(13,30,25,.45)');
  wash.addColorStop(1, 'rgba(13,30,25,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
  ctx.drawImage(renderer.domElement, 0, 0);
  const bits = ctx.getImageData(0, 0, size, size).data;
  let l = size,
    r = 0,
    t = size,
    b = 0;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (bits[(y * size + x) * 4 + 3] > 2) {
        l = Math.min(l, x);
        r = Math.max(r, x + 1);
        t = Math.min(t, y);
        b = Math.max(b, y + 1);
      }
  if (r <= l || b <= t) throw Error('Empty exposure for ' + name);
  l = Math.max(0, l - 2);
  t = Math.max(0, t - 2);
  r = Math.min(size, r + 2);
  b = Math.min(size, b + 2);
  const crop = document.createElement('canvas');
  crop.width = r - l;
  crop.height = b - t;
  crop.getContext('2d').drawImage(s, -l, -t);
  const m = fit.scale,
    pos = new Vector3(0, fit.height * 0.52, 0).applyMatrix4(camera.matrixWorldInverse),
    round = (x) => +x.toFixed(7),
    box = [
      (camera.left + l * per) / m,
      (camera.top - t * per) / m,
      ((r - l) * per) / m,
      ((b - t) * per) / m,
    ].map(round),
    at = [pos.x / m, pos.y / m].map(round);
  const res = await fetch('/plate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, box, at, webp: crop.toDataURL('image/webp', 0.78).split(',')[1] }),
  });
  if (!res.ok) throw Error(await res.text());
}
try {
  const names = await (await fetch('/names')).json();
  for (const [i, n] of names.entries()) {
    document.querySelector('p').textContent = `${i + 1}/${names.length} · ${n}`;
    await shoot(n);
  }
  const done = await fetch('/done', { method: 'POST' });
  if (!done.ok) throw Error(await done.text());
  document.title = 'Done · original Kanto exposures';
  document.querySelector('p').textContent = `Done: ${names.length} original Kanto exposures.`;
} catch (e) {
  document.querySelector('p').textContent = 'Failed: ' + e.message;
  throw e;
} finally {
  renderer.dispose();
}
