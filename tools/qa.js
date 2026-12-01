// A real DOM/WebGL playthrough. Run on the isolated QA origin only; never touches the main game's save.
import { roomFree } from '../src/roomwalk.js';
const key = 'kanto.field.journey.v1',
  frame = document.querySelector('iframe'),
  status = document.querySelector('#status'),
  log = document.querySelector('#log'),
  run = document.querySelector('#run');
let steps = [];
const w = () => frame.contentWindow,
  doc = () => frame.contentDocument,
  diag = () => w().kantoDiagnostics?.(),
  now = () => performance.now(),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (ok, what) => {
  if (!ok) throw Error(what);
};
const show = (s) => {
  status.textContent = s;
};
function pass(s) {
  steps.push(s);
  log.textContent = steps.join('  •  ');
  show(s);
}
// A browser may draw one frame a second while its window is covered or the screen is locked.
// So waits poll on a timer, and progress is measured in the game's own frames, not in seconds.
async function until(test, msg, ms = 90000) {
  const start = now();
  while (!test()) {
    if (now() - start > ms) throw Error(msg + '; ' + JSON.stringify(diag()));
    await sleep(20);
  }
}
async function nextFrame() {
  const drawn = diag().frames;
  await until(() => diag().frames !== drawn, 'The game stopped drawing frames');
}
const down = (code, type = 'keydown') =>
  w().dispatchEvent(
    new (w().KeyboardEvent)(type, {
      code,
      key: code === 'Escape' ? 'Escape' : code.replace('Key', ''),
      bubbles: true,
      cancelable: true,
    }),
  );
const tap = (code) => {
  down(code);
  down(code, 'keyup');
};
const visible = (el) => el && !el.closest('[hidden],[inert]') && el.getClientRects().length > 0;
function find(op, val) {
  return [...doc().querySelectorAll(`[data-fu="${op}"]`)].find(
    (el) => visible(el) && (val === undefined || el.dataset.val === String(val)),
  );
}
function click(op, val) {
  const el = find(op, val);
  assert(el && !el.disabled, 'Missing or disabled ' + op + ' ' + (val ?? ''));
  el.dispatchEvent(new (w().MouseEvent)('click', { bubbles: true, cancelable: true, view: w() }));
}
async function openGame() {
  frame.src = '/index.html?test=' + Date.now();
  await until(
    () => diag()?.mode === 'title' && diag().frames > 1,
    'WebGL title did not render',
    120000,
  );
}
async function walk(x, z) {
  const held = new Set(),
    start = now(),
    firstFrame = diag().frames;
  // The game lets go of every key when its window loses focus, as it should. So a held key is
  // pressed again on every frame, the way a real key repeats, instead of only once.
  const set = (key, on) => {
    if (on) {
      held.add(key);
      down(key);
    } else if (held.has(key)) {
      held.delete(key);
      down(key, 'keyup');
    }
  };
  try {
    while (true) {
      let d = diag();
      if (d.mode === 'battle') throw Error('Unexpected encounter on a marked trail');
      const dx = x - d.localX,
        dz = z - d.localZ;
      if (Math.hypot(dx, dz) < 0.43) return;
      // 1,500 frames is twenty seconds of sprinting at full speed: far longer than any leg here.
      if (d.frames - firstFrame > 1500 || now() - start > 900000)
        throw Error(`Could not walk to (${x}, ${z}); at (${d.localX}, ${d.localZ})`);
      set('ShiftLeft', true);
      set('KeyW', dz < -0.22);
      set('KeyS', dz > 0.22);
      set('KeyA', dx < -0.22);
      set('KeyD', dx > 0.22);
      await nextFrame();
    }
  } finally {
    held.forEach((k) => down(k, 'keyup'));
  }
}
async function e() {
  tap('KeyE');
  await nextFrame();
}
// Walks over a room's floor to the free spot nearest a point, whatever furniture the room has:
// it reads the room's plan from the game and finds a way by the game's own walking rule. The
// spot must be within `within` metres of the point.
async function walkInRoom(to, within) {
  const d = diag(),
    plan = d.roomPlan,
    step = 0.25,
    at = (i, j) => [i * step, j * step],
    start = [Math.round(d.localX / step), Math.round(d.localZ / step)];
  // A held key walks straight at each corner and stops up to 0.43 m short of it, so the way
  // keeps that far from the furniture where the room allows; it squeezes only where it must.
  const clear = (x, z, margin) => {
    if (!roomFree(plan, x, z)) return false;
    for (let k = 0; margin && k < 8; k++)
      if (!roomFree(plan, x + margin * Math.cos(k * 0.785), z + margin * Math.sin(k * 0.785)))
        return false;
    return true;
  };
  let way = null,
    best = Infinity;
  for (const margin of [0.45, 0.25, 0]) {
    const came = new Map([[start.join(','), null]]),
      queue = [start];
    let end = start;
    best = Infinity;
    while (queue.length) {
      const [i, j] = queue.shift(),
        [x, z] = at(i, j),
        off = Math.hypot(x - to.x, z - to.z);
      if (off < best) {
        best = off;
        end = [i, j];
      }
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const next = [i + di, j + dj];
        if (!came.has(next.join(',')) && clear(...at(...next), margin)) {
          came.set(next.join(','), [i, j]);
          queue.push(next);
        }
      }
    }
    if (best >= within - 0.45) continue;
    way = [];
    for (let node = end; node; node = came.get(node.join(','))) way.unshift(node);
    break;
  }
  assert(way, `No way across ${d.room} to (${to.x}, ${to.z}): ${best.toFixed(2)} m`);
  for (let k = 2; k < way.length - 1; k += 2) await walk(...at(...way[k]));
  await walk(...at(...way[way.length - 1]));
}
const speech = () => doc().querySelector('#fu-speech')?.textContent || '';
const close = () => tap('Escape');
async function test() {
  assert(
    location.hostname === '127.0.0.1' && location.port !== '4173',
    'Run with bun run qa:browser on its isolated origin.',
  );
  localStorage.removeItem(key);
  localStorage.setItem('kanto.field.preferences.v1', JSON.stringify({ mute: true, reduced: true }));
  await openGame();
  assert(diag().webgl2, 'WebGL2 context');
  pass('3D title rendered');
  click('new');
  await until(() => diag()?.playing, 'Start button');
  assert(diag().party[0] === 'Pikachu', 'Pikachu lead');
  await e();
  assert(/Viridian/i.test(speech()), 'Oak opening objective: ' + speech());
  close();
  pass('Pikachu, Oak and Pallet dialogue');
  show('Walking Route 1 to the Viridian Poké Mart…');
  for (const [x, z] of [
    [0, 84],
    [-2, 76],
    [4, 67],
    [5, 60],
    [-5, 52],
    [-4.35, 39.2],
    [12.3, 39.2],
    [12.3, 37.2],
  ])
    await walk(x, z);
  await e();
  assert(diag().room === 'mart-viridian', 'Viridian Mart door');
  await walkInRoom(diag().roomPlan.npc, 2.45);
  await e();
  assert(diag().parcel && /parcel/i.test(speech()), 'Oak parcel');
  close();
  await walkInRoom({ x: 0, z: 4.74 }, 1);
  await e();
  assert(diag().mode === 'field', 'Return outdoors');
  pass('Walked Route 1, entered the Mart, collected parcel, exited');
  tap('KeyM');
  const input = doc().querySelector('#fu-destinations');
  assert(visible(input), 'Map opened');
  input.value = 'pewter';
  input.dispatchEvent(new (w().Event)('change', { bubbles: true }));
  assert(find('travel', 'pewter').disabled, 'Undiscovered destinations must stay locked');
  const dest = doc().querySelector('#fu-destinations');
  dest.value = 'pallet';
  dest.dispatchEvent(new (w().Event)('change', { bubbles: true }));
  click('travel', 'pallet');
  await e();
  assert(diag().dex && !diag().parcel, 'Parcel delivery unlocks Dex');
  close();
  pass('Map, travel locks, return trip and Pokédex reward');
  tap('KeyP');
  assert(doc().querySelector('#fu-sheet-name').textContent === 'Traveling party', 'Party view');
  click('inspect', 'Pikachu');
  await until(() => visible(doc().querySelector('.sp-frame canvas')), '3D specimen model');
  assert(doc().querySelector('.sp-number').textContent.includes('025'), 'Pikachu registration');
  doc().querySelector('.sp-card button').click();
  close();
  tap('KeyV');
  assert(diag().photo, 'Photo mode');
  tap('Escape');
  assert(!diag().photo, 'Exit photo mode');
  await openGame();
  click('continue');
  await until(() => diag()?.playing && diag().dex, 'Continue existing save');
  pass('Party, photo controls and save reload');
  show('Approaching the first visible wild Pokémon…');
  for (const p of [
    [0, 84],
    [2.6, 79.1],
  ])
    await walk(...p);
  await e();
  await until(() => diag().mode === 'battle', 'Visible wild encounter');
  const foe = diag().foe;
  assert(foe, 'Active opponent');
  const html = doc().querySelector('.fu-command-box');
  assert(visible(html), 'Battle HUD');
  await openGame();
  click('continue');
  await until(() => diag()?.mode === 'battle', 'Resume wild battle');
  assert(diag().foe === foe, 'Retained wild opponent');
  click('run');
  await until(() => diag().mode === 'field', 'Escape battle');
  close();
  pass('Wild encounter, animated battle view, mid-battle save, escape');
  await until(
    () =>
      visible(doc().querySelector('.fu-prompt')) &&
      doc().querySelector('.fu-prompt').textContent.includes('Encounter'),
    'Visible encounter prompt after return',
  );
  click('interact');
  await until(() => diag().mode === 'battle', 'Re-encounter visible Pokémon');
  const savedRandom = w().Math.random;
  try {
    w().Math.random = () => 0.025;
    click('ball');
    await until(() => diag().mode === 'field', 'Capture animation');
  } finally {
    w().Math.random = savedRandom;
  }
  assert(diag().party.length === 2, 'Caught partner actually joined the team');
  close();
  tap('KeyP');
  click('sub', 'box');
  const dep = doc().querySelector('#fu-deposit');
  dep.value = '1';
  dep.dispatchEvent(new (w().Event)('change', { bubbles: true }));
  click('deposit', 1);
  assert(diag().party.length === 1, 'Deposit into storage');
  click('withdraw', 0);
  assert(diag().party.length === 2, 'Withdraw into empty party slot');
  close();
  pass('Caught a wild Pokémon with a fixed roll, deposited and withdrew it');
  frame.src = 'about:blank';
  await until(() => !diag(), 'Unloading field');
  const fixture = await fetch('/fixtures/brock').then((r) => r.json());
  localStorage.setItem(key, JSON.stringify(fixture));
  await openGame();
  click('continue');
  await until(() => diag()?.playing, 'Load staged gym fixture');
  await e();
  assert(diag().room === 'gym-pewter', 'Gym entrance');
  await walkInRoom(diag().roomPlan.npc, 2.45);
  await e();
  await until(() => diag().mode === 'battle', 'Brock challenge');
  assert(find('ball').disabled && find('run').disabled, 'No catching trainers or running');
  let turns = 0;
  while (diag().mode === 'battle') {
    const el =
      [...doc().querySelectorAll('button[data-fu="move"]')].find(
        (b) => visible(b) && /low kick/i.test(b.textContent),
      ) || find('move', 0);
    assert(el, 'Move button');
    el.click();
    // The game takes input again a moment after each turn (180 ms with reduced motion).
    await sleep(260);
    await nextFrame();
    if (++turns > 40) throw Error('Brock fight did not end in 40 turns');
  }
  assert(diag().badges.includes('Boulder Badge'), 'Brock awards Boulder Badge');
  pass('Staged gym entrance, multi-Pokémon trainer battle and badge');
  frame.src = 'about:blank';
  await until(() => !diag(), 'Unloading gym');
  localStorage.setItem(key, JSON.stringify(await fetch('/fixtures/fossil').then((r) => r.json())));
  await openGame();
  click('continue');
  await until(() => diag()?.playing, 'Load fossil fixture');
  await e();
  assert(/Helix Fossil/.test(speech()), 'Discovered physical fossil: ' + speech());
  close();
  await openGame();
  click('continue');
  await until(() => diag()?.playing, 'Resume field expedition');
  tap('KeyM');
  const select = doc().querySelector('#fu-destinations');
  select.value = 'cinnabar';
  select.dispatchEvent(new (w().Event)('change', { bubbles: true }));
  click('travel', 'cinnabar');
  await walk(-8.15, 204.9);
  await e();
  assert(diag().party.includes('Omanyte'), 'Restored fossil at laboratory: ' + speech());
  pass('Staged Mt. Moon discovery, saved fossil choice and Cinnabar revival');
  return steps;
}
run.onclick = async () => {
  if (run.disabled) return;
  steps = [];
  run.disabled = true;
  document.body.dataset.result = 'running';
  try {
    await test();
    show(`PASS • ${steps.length} browser checks`);
    document.body.dataset.result = 'pass';
  } catch (e) {
    console.error(e);
    show('FAIL • ' + e.message);
    document.body.dataset.result = 'fail';
  } finally {
    run.disabled = false;
  }
};
