// Review of the auras (src/render/aura.js) in the game's own World: its scene, lights, finishing
// pass and wild-creature code, with a chosen herd set down round the player. Nothing here is in
// the game; the QA server bundles it for /aura.
//   /aura?x=2&z=70&top=3&day=300&herd=ring|tiers|sizes|none&n=8&yaw=0&pitch=.34&dist=7
// window.review: { world, state, view, put(species, biome, level, dx, dz), clear(), step(seconds),
//   bench(frames), set({top, day, yaw, pitch, dist}), info() }
import { World } from '../src/world.js';
import { BIOMES, createGame, createMonster, interact } from '../src/core/game.js';
import { wildIndividual } from '../src/wild-behavior.js';
import { fieldRadius, fieldCeiling } from '../src/scale.js';
import { prepareDeparture } from '../src/render/departure.js';

const q = new URLSearchParams(location.search),
  num = (key, fallback) => (q.has(key) && Number.isFinite(Number(q.get(key))) ? Number(q.get(key)) : fallback);
const canvas = document.querySelector('#world'),
  log = document.querySelector('#log');
const state = createGame();
interact(state, 'mart');
interact(state, 'oak');
state.flags.route2Scouted = true;
state.player.x = num('x', 2);
state.player.z = num('z', 70);
const setTop = (level) => {
  state.party = [createMonster('Pikachu', Math.max(1, level))];
};
setTop(num('top', 3));
const world = new World(canvas);
// Only the chosen herd: the residents of the trail would add auras of their own to the count.
const residents = world.wild;
world.wild = [];
let serial = 0;
/** A wild individual `dx`, `dz` metres from the player, of a level its habitat can give. */
function put(species, biome, level, dx, dz, heading = 0) {
  const field = BIOMES[biome];
  if (level < field.min || level > field.max) throw new Error(`${biome} gives ${field.min} to ${field.max}`);
  const x = state.player.x + dx,
    z = state.player.z + dz,
    e = {
      key: 'review' + serial++,
      ...wildIndividual(species, biome, x, z, heading, 'Calm'),
      aquatic: false,
      pad: fieldRadius(species),
      cap: fieldCeiling(species),
    };
  // the number its level comes from, as wildRoll would have drawn it
  e.rolledAt = e.hidden;
  e.roll = (level - field.min + 0.5) / (field.max - field.min + 1);
  world.wild.push(e);
  return e;
}
function clear() {
  for (const e of world.wild) if (e.obj) e.obj.visible = e.shadow.visible = false;
  world.wild = [];
}
const herds = {
  none() {},
  // one of each tier against a party whose highest is 3
  tiers() {
    put('Arcanine', 'meadow', 18, -3.2, -5);
    put('Dragonair', 'island', 28, 0, -6);
    put('Rhydon', 'plateau', 34, 3.4, -5);
  },
  // the smallest and the largest
  sizes() {
    put('Caterpie', 'plateau', 34, -2, -3);
    put('Onix', 'plateau', 34, 2.5, -9);
    put('Pidgey', 'island', 28, -3.5, -5);
    put('Gastly', 'meadow', 18, 1.2, -3.5);
  },
  ring() {
    const n = num('n', 8),
      kinds = ['Pidgey', 'Arcanine', 'Machop', 'Geodude', 'Rhydon', 'Gastly', 'Dragonair', 'Mankey', 'Snorlax', 'Zubat'];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 1.9,
        r = 5.5 + (i % 3) * 2.2,
        tier = i % 3;
      put(kinds[i % kinds.length], ['meadow', 'island', 'plateau'][tier], [18, 28, 34][tier], Math.cos(a) * r, Math.sin(a) * r - 1, a);
    }
  },
};
(herds[q.get('herd') || 'tiers'] || herds.tiers)();
const view = {
  state,
  field: {},
  wildActive: true,
  title: false,
  local: state.player,
  move: 0,
  speed: 0,
  face: Math.PI,
  photo: false,
  speaker: null,
  marker: null,
  daySeconds: num('day', 300),
};
function set({ top, day, yaw, pitch, dist } = {}) {
  if (Number.isFinite(top)) setTop(top);
  if (Number.isFinite(day)) view.daySeconds = day;
  if (Number.isFinite(yaw)) world.yaw = yaw;
  if (Number.isFinite(pitch)) world.pitch = pitch;
  if (Number.isFinite(dist)) world.distance = dist;
}
set({ yaw: num('yaw', 0), pitch: num('pitch', 0.34), dist: num('dist', 7) });
prepareDeparture(world, state.player);
/** Moves the picture on, a sixtieth at a time; the herd forages as it does in the game. */
function step(seconds = 1 / 60, roam = false) {
  const frames = Math.max(1, Math.min(1200, Math.round(seconds * 60)));
  for (let i = 0; i < frames; i++) {
    if (roam) world.stepWildlife(state.player, 1 / 60);
    world.render(view, 1 / 60, 1 / 60);
  }
  return frames;
}
/** Milliseconds a frame, as kantoBench measures them: a pixel read back waits for the card. */
function bench(frames = 30) {
  const gl = world.renderer.getContext(),
    pixel = new Uint8Array(4);
  world.render(view, 1 / 60, 1 / 60);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  const from = performance.now();
  for (let i = 0; i < frames; i++) {
    world.render(view, 1 / 60, 1 / 60);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  }
  return +((performance.now() - from) / frames).toFixed(3);
}
const info = () => ({
  low: world.low,
  gpu: world.gpu,
  size: [canvas.width, canvas.height],
  calls: (world.finish.stats || world.renderer.info.render).calls,
  triangles: (world.finish.stats || world.renderer.info.render).triangles,
  auras: { ...world.auras.stats },
  shown: world.auras.shown().map(([e, tier, strength]) => [e.species || 'foe', tier, +strength.toFixed(2)]),
});
/** Saves the picture as .playtest/tour/<name>.jpg, `width` pixels wide; `crop` is [x, y, w, h] as shares of the view. */
async function shot(name, width = 1280, crop = [0, 0, 1, 1]) {
  world.render(view, 0, 1 / 60);
  const [cx, cy, cw, ch] = crop,
    sw = canvas.width * cw,
    sh = canvas.height * ch,
    out = document.createElement('canvas');
  out.width = width;
  out.height = Math.round((width * sh) / sw);
  out.getContext('2d').drawImage(canvas, canvas.width * cx, canvas.height * cy, sw, sh, 0, 0, out.width, out.height);
  const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.9));
  const res = await fetch(`/shots/${name}.jpg`, { method: 'PUT', body: blob });
  return res.ok ? `${name}.jpg ${out.width}x${out.height}` : 'failed';
}
/** Several pictures side by side in one file: tiles are { crop, advance (seconds first), set }. */
async function strip(name, tiles, height = 640) {
  const parts = [];
  for (const tile of tiles) {
    if (tile.set) set(tile.set);
    step(tile.advance ?? 1 / 60, !!tile.roam);
    world.render(view, 0, 1 / 60);
    const [cx, cy, cw, ch] = tile.crop || [0, 0, 1, 1],
      sw = canvas.width * cw,
      sh = canvas.height * ch,
      part = document.createElement('canvas');
    part.height = height;
    part.width = Math.round((height * sw) / sh);
    part.getContext('2d').drawImage(canvas, canvas.width * cx, canvas.height * cy, sw, sh, 0, 0, part.width, part.height);
    parts.push(part);
  }
  const out = document.createElement('canvas');
  out.height = height;
  out.width = parts.reduce((sum, part) => sum + part.width + 4, -4);
  const ctx = out.getContext('2d');
  let x = 0;
  for (const part of parts) {
    ctx.drawImage(part, x, 0);
    x += part.width + 4;
  }
  const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.9));
  const res = await fetch(`/shots/${name}.jpg`, { method: 'PUT', body: blob });
  return res.ok ? `${name}.jpg ${out.width}x${out.height}` : 'failed';
}
window.review = { world, state, view, residents, put, clear, step, bench, set, info, herds, shot, strip };
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!q.has('still')) {
    world.stepWildlife(state.player, dt);
    world.render(view, dt, dt);
    const i = info();
    log.textContent = `${i.calls} draws · ${Math.round(i.triangles / 1000)}k triangles · auras ${i.auras.auras} (${i.auras.shells} shells, ${i.auras.sprites} sprites) · ${Math.round(world.fps)} fps${i.low ? ' · low path' : ''}`;
  }
  requestAnimationFrame(loop);
}
step(0.5);
requestAnimationFrame(loop);
