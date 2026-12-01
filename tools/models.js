// Contact sheet of the game's own 3D models, lit like the in-game specimen viewer.
// /models?page=0|1|2  the 151 species in Pokédex order      /models?page=people  the trainer cast
// &size=160 tile width   &view=front|side|back|top   &only=Zapdos,Mewtwo  a few models, large
import * as T from 'three';
import { makeCreature, makePerson, animateActor } from '../src/art/actors.js';
import { speciesNames } from '../src/core/content.js';
import { registerNumber } from '../src/specimen.js';
import { setupPicture } from '../src/render/light.js';

const cast =
  'red blue oak mom brock misty surge erika koga sabrina blaine giovanni lorelei bruno agatha lance jessie james nurse clerk hiker lass bugcatcher rocket youngster fisher sailor swimmer beauty gentleman scientist blackbelt psychic channeler ace guard fuji'.split(
    ' ',
  );
const q = new URLSearchParams(location.search),
  page = q.get('page') || '0',
  only = (q.get('only') || '').split(',').filter(Boolean),
  view = q.get('view') || 'front',
  size = Number(q.get('size')) || (only.length ? 440 : 160),
  label = 17,
  width = Math.max(size, window.innerWidth || 1920),
  cols = Math.max(1, Math.floor(width / size)),
  rows = Math.max(1, Math.floor((window.innerHeight || 1080) / (size + label))),
  perPage = cols * rows;
const dex = [...speciesNames].sort((a, b) => registerNumber(a) - registerNumber(b));
const people = page === 'people';
const first = (Number(page) || 0) * perPage;
const names = only.length ? only : people ? cast : dex.slice(first, first + perPage);

const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(size * 2, size * 2, false);
setupPicture(renderer); // the game's own colours
renderer.shadowMap.enabled = false;
renderer.setClearColor('#e9e6d2');
const scene = new T.Scene();
scene.add(new T.HemisphereLight('#fff3d6', '#c7d7c6', 1.9));
for (const [colour, strength, x, y, z] of [
  ['#fff2d5', 2.3, -4, 7, 5],
  ['#b8dcde', 1.05, 3, 3, -3],
]) {
  const light = new T.DirectionalLight(colour, strength);
  light.position.set(x, y, z);
  scene.add(light);
}
const camera = new T.PerspectiveCamera(33, 1, 0.01, 60);
const angles = { front: [0.43, 0.14], side: [1.45, 0.1], back: [2.75, 0.2], top: [0.43, 0.95] };
const [yaw, pitch] = angles[view] || angles.front;

const sheet = document.querySelector('#sheet'),
  ctx = sheet.getContext('2d');
sheet.width = cols * size;
sheet.height = Math.ceil(names.length / cols) * (size + label);
ctx.fillStyle = '#e9e6d2';
ctx.fillRect(0, 0, sheet.width, sheet.height);
ctx.font = `600 ${only.length ? 15 : 11}px system-ui`;
ctx.textAlign = 'center';
const report = [];
names.forEach((name, i) => {
  const actor = people ? makePerson(name) : makeCreature(name);
  animateActor(actor, 0.6, 0, 'idle');
  scene.add(actor);
  const box = new T.Box3().setFromObject(actor),
    centre = box.getCenter(new T.Vector3()),
    dims = box.getSize(new T.Vector3()),
    radius = Math.max(0.19, dims.y * 0.5, dims.x * 0.52, dims.z * 0.44),
    distance = (radius / Math.tan((camera.fov * Math.PI) / 360)) * 1.19;
  camera.position.set(
    centre.x + distance * Math.sin(yaw) * Math.cos(pitch),
    centre.y + distance * Math.sin(pitch),
    centre.z + distance * Math.cos(yaw) * Math.cos(pitch),
  );
  camera.lookAt(centre);
  renderer.render(scene, camera);
  const x = (i % cols) * size,
    y = Math.floor(i / cols) * (size + label);
  ctx.drawImage(renderer.domElement, x, y, size, size);
  ctx.fillStyle = actor.userData.fallback ? '#b3261e' : '#2c4338';
  const number = people ? '' : String(registerNumber(name)).padStart(3, '0') + ' ';
  ctx.fillText(
    number + name + (actor.userData.fallback ? ' (FALLBACK)' : ''),
    x + size / 2,
    y + size + 12,
  );
  report.push({
    name,
    fallback: !!actor.userData.fallback,
    height: +dims.y.toFixed(2),
    triangles: renderer.info.render.triangles,
  });
  scene.remove(actor);
});
if (!only.length && !people) {
  const nav = document.querySelector('#pages'),
    total = Math.ceil(dex.length / perPage);
  for (let p = 0; p < total; p++)
    nav.insertAdjacentHTML('beforeend', `<a href="?page=${p}">Species ${p + 1}/${total}</a>`);
  nav.insertAdjacentHTML('beforeend', '<a href="?page=people">Trainers</a>');
}
window.modelSheet = { count: names.length, perPage, cols, rows, report };
// Also hand the sheet to the QA server, which keeps it in .playtest/tour/ for review as a file.
const file = `models-${only.length ? 'only' : page}-${view}`;
sheet.toBlob(
  async (blob) => {
    try {
      await fetch(`/shots/${file}.jpg`, { method: 'PUT', body: blob });
      window.modelSheet.saved = file + '.jpg';
    } finally {
      document.body.dataset.result = 'done';
    }
  },
  'image/jpeg',
  0.92,
);
