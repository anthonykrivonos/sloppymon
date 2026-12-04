// Runs in the browser view that tools/character-review.js opens. It draws one character with
// the game's own picture: the game's renderer settings, materials, coat shells, daylight, soft
// shadows and finishing pass, at one saved moment of its animation. Only the camera, the bare
// ground it stands on and the fixed clock belong to the review.
import * as T from 'three';
import { makeCreature, makePerson, animateActor } from '../src/art/actors.js';
import { fitCreature } from '../src/scale.js';
import { setupPicture, createDaylight, daylightOf } from '../src/render/light.js';
import { warmSurfaces, setSurfaceQuality } from '../src/render/surfaces.js';
import { Finish } from '../src/finish.js';
import { performer } from '../src/cast/performer.js';
import { storyCard } from '../src/cast/identity.js';

// A shader that does not compile says so on the console: the review reports it.
const say = console.error.bind(console);
console.error = (...a) => {
  say(...a);
  fetch('/log', { method: 'POST', body: a.map(String).join(' ').slice(0, 2400) });
};
let stage = null;
function open(low) {
  if (stage?.low === low) return stage;
  stage?.renderer.dispose();
  const canvas = document.createElement('canvas');
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: !low,
    alpha: false,
    stencil: false,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  setSurfaceQuality({ low }); // before any actor is made
  setupPicture(renderer);
  warmSurfaces(renderer);
  const finish = new Finish(renderer, !low),
    scene = new T.Scene(),
    daylight = createDaylight(scene, low);
  // Bare, dry ground: it takes the shadows and the occlusion where feet meet it.
  const ground = new T.Mesh(
    new T.CircleGeometry(60, 48).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#a69f8b', roughness: 1, metalness: 0 }),
  );
  ground.receiveShadow = true;
  scene.add(ground);
  const holder = new T.Group();
  scene.add(holder);
  return (stage = { low, canvas, renderer, finish, scene, daylight, holder, ground });
}
function build(job) {
  const options = job.detail ? { detail: job.detail } : undefined;
  if (job.kind === 'creature') {
    const actor = makeCreature(job.name, options),
      fit = fitCreature(actor, job.name);
    return { actor, height: fit.height };
  }
  let actor;
  try {
    actor = performer(storyCard(job.name), options);
  } catch {
    actor = makePerson(job.name, options);
  }
  return { actor, height: actor.userData.height || 1.65 };
}
const settled = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
async function ready(actor) {
  const waits = [];
  actor.traverse((part) => {
    for (const m of [part.material].flat().filter(Boolean))
      if (m.userData?.portraitReady) waits.push(m.userData.portraitReady);
  });
  await Promise.all(waits);
}
/** Draws one job and returns { blob, calls, triangles, ms }. */
async function draw(job) {
  const s = open(!!job.low),
    { renderer, finish, scene, daylight, holder, ground } = s,
    { w, h } = job;
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = !job.noShadow;
  holder.clear();
  const { actor, height } = build(job);
  await ready(actor);
  const pose = job.pose;
  actor.userData.phase = pose.phase;
  if (pose.mood !== 'idle' && pose.moodAt !== undefined) {
    // A mood runs from the moment it is first given.
    animateActor(actor, pose.time, pose.motion, 'idle');
    animateActor(actor, pose.time + 0.02, pose.motion, pose.mood);
    animateActor(actor, pose.time + 0.02 + pose.moodAt, pose.motion, pose.mood);
  } else if (pose.motion > 0) {
    // A pace is carried on from call to call: walk into the moment a sixtieth at a time.
    for (let t = pose.time - 0.5; t <= pose.time + 1e-6; t += 1 / 60)
      animateActor(actor, t, pose.motion, pose.mood);
  } else animateActor(actor, pose.time, pose.motion, pose.mood);
  // --uncast hair,head: joints whose meshes cast no shadow in this picture (to find a caster)
  if (job.uncast)
    actor.traverse((part) => {
      if (part.isMesh && job.uncast.some((name) => part.parent?.name === name || part.name.startsWith(name))) part.castShadow = false;
    });
  holder.add(actor);
  // The clouds stand still on the review's clock: `place` is a spot in the open sun.
  const [px, pz] = job.place;
  holder.position.set(px, 0, pz);
  ground.position.set(px, 0, pz);
  daylight.update(job.day, px, 0, pz);
  const sun = daylight.sun,
    facing = Math.atan2(sun.x, sun.z) - job.sun;
  holder.rotation.y = facing;
  holder.updateMatrixWorld(true);
  const v = job.view,
    at = new T.Vector3(v.at[0], v.at[1], v.at[2]).multiplyScalar(height).applyMatrix4(holder.matrixWorld),
    camera = new T.PerspectiveCamera(v.fov, w / h, 0.02, 400),
    distance = (v.span * height * 0.5) / Math.tan(T.MathUtils.degToRad(v.fov * 0.5)),
    yaw = facing + v.yaw;
  camera.position
    .set(Math.sin(yaw) * Math.cos(v.pitch), Math.sin(v.pitch), Math.cos(yaw) * Math.cos(v.pitch))
    .multiplyScalar(distance)
    .add(at);
  camera.lookAt(at);
  camera.updateMatrixWorld(true);
  scene.userData.coatBudget = { triangles: 1180000, calls: 188 }; // a fight's
  const focus = job.low ? null : { at: at.clone(), mode: 'photo', pad: 0.16 };
  let ms = 0;
  for (let i = 0; i < 4; i++) {
    daylightOf(scene).cover(camera, at.x, at.y - 1.2, at.z);
    const t0 = performance.now();
    finish.render(scene, camera, focus, job.day);
    ms = performance.now() - t0;
    await settled();
  }
  finish.render(scene, camera, focus, job.day);
  const copy = document.createElement('canvas');
  copy.width = w;
  copy.height = h;
  copy.getContext('2d').drawImage(s.canvas, 0, 0);
  const blob = await new Promise((resolve) => copy.toBlob(resolve, 'image/png'));
  const { calls, triangles } = finish.stats;
  return { blob, calls, triangles, ms, sun: scene.userData.look.directTransmission, height: Math.asin(sun.y / Math.hypot(sun.x, sun.y, sun.z)) };
}
const load = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No picture at ' + url));
    img.src = url;
  });
/** One labelled sheet: each row is a view, the baseline on the left and the revision on the right. */
async function compose(sheet) {
  const pad = 14,
    head = 40,
    rows = await Promise.all(sheet.rows.map((row) => Promise.all(row.map(load)))),
    cw = rows[0][0].width,
    canvas = document.createElement('canvas'),
    cols = rows[0].length;
  canvas.width = cols * cw + (cols + 1) * pad;
  canvas.height = head + rows.reduce((sum, row) => sum + row[0].height + pad, 0);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#16181a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#f1efe6';
  ctx.font = '600 20px ui-monospace, Menlo, monospace';
  ctx.textBaseline = 'middle';
  sheet.labels.forEach((label, i) => ctx.fillText(label, pad + i * (cw + pad), head / 2 + 1));
  let y = head;
  for (const row of rows) {
    row.forEach((img, i) => ctx.drawImage(img, pad + i * (cw + pad), y));
    y += row[0].height + pad;
  }
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
}
window.reviewRun = async () => {
  const { jobs, sheets } = await (await fetch('/jobs')).json(),
    report = [];
  for (const job of jobs) {
    try {
      const { blob, ...cost } = await draw(job);
      await fetch('/out/' + job.file, { method: 'PUT', body: blob });
      report.push({ file: job.file, ...cost });
    } catch (e) {
      await fetch('/log', { method: 'POST', body: `${job.file}: ${e?.stack || e}` });
    }
  }
  for (const sheet of sheets) {
    try {
      await fetch('/sheet/' + sheet.file, { method: 'PUT', body: await compose(sheet) });
    } catch (e) {
      await fetch('/log', { method: 'POST', body: `${sheet.file}: ${e?.stack || e}` });
    }
  }
  await fetch('/done', { method: 'POST', body: JSON.stringify(report) });
};
