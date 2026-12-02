// Disposable browser origin ONLY. The setup supplies injured parties and a real gym battle;
// after Continue this driver reads diagnostics/storage and uses normal buttons and keys.
import { buildings } from '../src/atlas.js';
import { createGame, createMonster, interact, serialize } from '../src/core/game.js';
const f = document.querySelector('iframe'),
  status = document.querySelector('#status'),
  log = document.querySelector('#log'),
  run = document.querySelector('#run');
const K = 'kanto.field.journey.v1',
  w = () => f.contentWindow,
  doc = () => f.contentDocument,
  d = () => w().kantoDiagnostics?.(),
  care = () => d()?.centerCare,
  packet = () => JSON.parse(localStorage.getItem(K)),
  g = () => JSON.parse(packet().game);
const names = ['Pikachu', 'Eevee', 'Pidgey', 'Mankey', 'Butterfree', 'Spearow'],
  center = buildings.find((b) => b.id === 'center-viridian');
const pause = () => new Promise((r) => setTimeout(r, 10));
let seq = 0,
  passes = [],
  photos = [],
  cases = [];
const vis = (n) => n && !n.closest('[hidden],[inert]') && n.getClientRects().length;
function assert(v, s) {
  if (!v) throw Error(s);
}
function pass(s) {
  passes.push(s);
  status.textContent = s;
  log.textContent = passes.join('\n');
}
async function until(fn, msg, ms = 90000) {
  const s = performance.now();
  while (!fn()) {
    if (performance.now() - s > ms) throw Error(msg);
    w().kantoQAFrame?.();
    await pause();
  }
}
async function steps(n) {
  for (let i = 0; i < n; i++) {
    w().kantoQAFrame?.();
    if (i % 12 === 0) await pause();
  }
}
function key(code, repeat = false, type = 'keydown') {
  w().dispatchEvent(
    new (w().KeyboardEvent)(type, { code, key: code, repeat, bubbles: true, cancelable: true }),
  );
}
const tap = (code) => {
  key(code);
  key(code, false, 'keyup');
};
function btn(selector) {
  return [...doc().querySelectorAll(selector)].find(vis);
}
function hit(selector) {
  const b = btn(selector);
  assert(b && !b.disabled, 'Missing input ' + selector);
  b.click();
}
const phase = () => care()?.phase;
// The counter is the shared text window and choice window (src/interface.js `service`).
const row = (id) => `.pk-service [data-fu=service][data-val=${id}]`,
  doneButton = '.pk-service [data-fu=advance]',
  offered = () => [...doc().querySelectorAll('.pk-talk button')].filter(vis);
// Rows appear when the question has been printed.
async function choose(id) {
  await until(() => btn(row(id)), 'Offer row ' + id, 8000);
  hit(row(id));
}
const allKeys = ['Enter', 'Space', 'KeyZ', 'KeyE', 'Escape', 'KeyX', 'Backspace', 'Tab', 'ArrowDown'];
const cueChecks = [];
async function verifyCue(n, kind) {
  const foreground = () => d().music.recent.filter(v => v.lane === 'event' && v.id).map(v => v.id);
  await until(() => foreground().includes('MUSIC_PKMN_HEALED'), 'One completion cue after occupied sockets', 20000);
  const queue = foreground().filter(id => ['SFX_HEALING_MACHINE', 'MUSIC_PKMN_HEALED'].includes(id));
  assert(JSON.stringify(queue) === JSON.stringify([...Array(n).fill('SFX_HEALING_MACHINE'), 'MUSIC_PKMN_HEALED']), 'Missing or duplicated healing sequence: ' + queue.join(','));
  cueChecks.push({kind, n, queue});
}
async function unload() {
  f.src = 'about:blank';
  await until(() => !d(), 'Unload prior staged game');
}
async function load() {
  if (d()) await unload();
  f.src = '/replay.html?center=' + ++seq;
  await until(() => d()?.mode === 'title' && d().frames > 1, 'Load title');
  hit('[data-fu=continue]');
  await until(() => d()?.playing, 'Continue');
}
function fixture(party, fullHP = false) {
  const h = createGame();
  interact(h, 'mart');
  interact(h, 'oak');
  h.party = party.map((s, i) => {
    const m = createMonster(s, 12 + i);
    if (!fullHP) {
      m.hp = i % 3 === 1 ? 0 : Math.max(1, m.maxHp - 12);
      m.status = i % 2 ? 'poison' : 'sleep';
      m.sleepTurns = m.status === 'sleep' ? 2 : 0;
      m.moves[0].pp = 0;
    }
    return m;
  });
  const box = createMonster('Mewtwo', 45);
  box.hp = 2;
  box.status = 'poison';
  box.moves[0].pp = 0;
  h.box = [box];
  h.dex.caught = [...new Set([...party, box.species])];
  h.dex.seen = [...h.dex.caught];
  h.money = 3300;
  Object.assign(h.player, { x: center.door.x, z: center.door.z + 0.1 });
  return {
    game: serialize(h),
    room: center.id,
    roomPos: { x: 0, z: -1.4 },
    floor: 1,
    facing: Math.PI,
    field: { bond: 142 },
    day: 540,
    visited: ['pallet', 'viridian'],
  };
}
// `still` stages a device that an older build left with "Battle animations: Off" stored.
// The game no longer reads it: such a run must look and time exactly like any other.
async function stage(pkt, still = false) {
  if (d()) await unload();
  localStorage.removeItem(K + '.previous');
  localStorage.setItem(K, JSON.stringify(pkt));
  localStorage.setItem(
    'kanto.field.preferences.v1',
    JSON.stringify({ mute: true, reduced: still }),
  );
  await load();
}
async function nurse() {
  await until(
    () => btn('.fu-prompt')?.textContent.includes('Center nurse'),
    'Reach advertised counter action',
  );
  tap('KeyE');
  await until(() => phase() === 'offer', 'Nurse offers service');
}
const well = (h) =>
  h.party.every(
    (m) => m.hp === m.maxHp && !m.status && !m.sleepTurns && m.moves.every((v) => v.pp === v.maxPp),
  );
const snapshot = () => ({
  phase: phase(),
  occupied: care().station.filter((s) => s.seated).length,
  visible: care()
    .station.filter((s) => s.visible)
    .map((s) => s.species),
  lights: care().station.filter((s) => s.light).length,
});
async function saveShot(name) {
  w().kantoQAFrame();
  const c = doc().querySelector('#world');
  const url = c.toDataURL('image/jpeg', 0.91);
  assert(url.length > 12000, 'Empty machine image');
  const res = await fetch('/shots/' + name + '.jpg', {
    method: 'PUT',
    body: await (await fetch(url)).blob(),
  });
  assert(res.ok, 'Retain image');
  photos.push(name + '.jpg');
}
async function travelFrame(target, msg) {
  await until(() => phase() === target, msg || target);
}
async function visit(count, { still = false, healthy = false } = {}) {
  const party = count === 1 ? ['Eevee'] : names.slice(0, count),
    pkt = fixture(party, healthy);
  await stage(pkt, still);
  const before = g();
  await nurse();
  const atOffer = JSON.stringify(g().party);
  if (count === 3) {
    await until(() => btn(row('heal')), 'Offer rows after the printed question', 8000);
    await saveShot('center-offer');
    assert(
      doc().querySelector('#interface.gb-ui .pk-talk.pk-service .pk-speechbox') &&
        !doc().querySelector('.center-care') &&
        btn(row('heal'))?.getBoundingClientRect().height >= 44 &&
        btn(row('cancel'))?.getBoundingClientRect().height >= 44,
      'The offer is not the shared text and choice windows with thumb-sized rows',
    );
    await choose('cancel');
    assert(!phase() && JSON.stringify(g().party) === atOffer, 'Cancel spent treatment');
    await nurse();
    pass('Cancel leaves injured HP, PP and status untouched');
  }
  await choose('heal');
  for (let i = 0; i < 12; i++) {
    key('KeyE', true);
    key('Space', true);
  }
  assert(phase() === 'handoff', 'Held inputs bypassed the handoff');
  const rows = [];
  let last = '',
    shot = false,
    backShot = false,
    pikaStart = false,
    pressed = false;
  for (let i = 0; i < 760; i++) {
    w().kantoQAFrame();
    const row = snapshot(),
      changed = JSON.stringify(row);
    if (changed !== last) {
      rows.push(row);
      last = changed;
    }
    if (i % 10 === 0) await pause();
    if (!healthy && ['loading', 'handoff'].includes(row.phase))
      assert(!well(g()), 'Player healed before treatment');
    if (row.visible.length)
      assert(
        row.visible.every((s) => party.includes(s)) && !row.visible.includes('Mewtwo'),
        'Borrowed a non-party ball',
      );
    if (count === 3 && row.phase === 'handoff' && i === 17) {
      await saveShot('center-pikachu-handoff');
      pikaStart = true;
    }
    if ((count === 3 || count === 6) && row.phase === 'treating' && row.lights === count && !shot) {
      assert(JSON.stringify(row.visible) === JSON.stringify(party), 'Wrong on-machine party order');
      await steps(6); // The last lamp has reached steady brightness.
      await saveShot(`center-${count}-treatment`);
      shot = true;
    }
    if (count === 6 && row.phase === 'returning' && row.occupied === 2 && !backShot) {
      await saveShot('center-handback');
      backShot = true;
    }
    // Part-way through: nothing in the window can be pressed, and no key moves it on.
    if (row.phase === 'loading' && !pressed) {
      pressed = true;
      assert(!offered().length, 'A control was offered while the treatment was running');
      for (const k of allKeys) {
        tap(k);
        key(k, true);
      }
      assert(phase() === 'loading', 'A key moved the treatment on');
    }
    if (row.phase === 'done') break;
  }
  assert(
    phase() === 'done' && well(g()) && care().normalRestores === 1,
    'Expected exactly one normal restore',
  );
  assert(
    JSON.stringify(g().box) === JSON.stringify(before.box) &&
      g().money === before.money &&
      g().bag.potions === before.bag.potions,
    'Storage, money or items mutated',
  );
  assert(!care().station.some((s) => s.visible || s.light), 'Machine was not cleared');
  assert(pressed, 'The treatment was not tried part-way');
  {
    const seats = rows
      .filter((r) => ['handoff', 'loading', 'treating'].includes(r.phase))
      .map((r) => r.occupied);
    const lights = rows
      .filter((r) => ['loading', 'treating'].includes(r.phase))
      .map((r) => r.lights);
    for (let i = 0; i <= count; i++) {
      assert(seats.includes(i), 'Skipped occupied count ' + i);
      assert(lights.includes(i), 'Skipped live lamp count ' + i);
    }
    assert(
      rows.some((r) => ['returning', 'handover'].includes(r.phase) && r.occupied < count),
      'No return of Sloppy Balls',
    );
  }
  if (count === 3) {
    assert(pikaStart, 'No partner handoff frame');
    await saveShot('center-party-return');
  }
  await verifyCue(count, 'counter');
  cases.push({ count, still, healthy, rows });
  assert(
    offered().length === 1 && btn(doneButton)?.getBoundingClientRect().height >= 44,
    'Done is not the one thumb-sized control of a finished treatment',
  );
  hit(doneButton);
  for (let i = 0; i < 16; i++) tap('KeyE');
  await steps(2);
  assert(!phase() && g().money === before.money, 'Fast new presses charged/reopened treatment');
  if (count > 1) {
    assert(care().perched, 'Restored Pikachu was not left on counter');
    key('KeyS');
    await steps(13);
    key('KeyS', false, 'keyup');
    assert(!care().perched, 'Pikachu stayed on counter after walking');
  }
  pass(
    `${count} in party · ${still ? 'old stored Off (ignored)' : 'new device'} · ${healthy ? 'already healthy' : 'injured'} · sequential physical balls and lamps, no early end · one restore with clear return`,
  );
  await load();
  assert(
    well(g()) &&
      g().money === before.money &&
      JSON.stringify(g().box) === JSON.stringify(before.box),
    'Restored party not durable',
  );
}
async function interrupts() {
  await stage(fixture(['Pikachu', 'Eevee']));
  await nurse();
  await choose('heal');
  await steps(5);
  await load();
  assert(!phase() && !well(g()), 'Reload before treatment silently healed');
  await nurse();
  await choose('heal');
  await travelFrame('treating');
  assert(well(g()), 'Checkpoint before completed treatment');
  await load();
  assert(!phase() && well(g()), 'Reload after treatment reopened or lost the heal');
  pass('Reload before/after restore respects the commit boundary');
}
async function knock(resume, home = false) {
  const list = ['Pikachu'];
  const pkt = fixture(list);
  const h = JSON.parse(pkt.game);
  if (!home) {
    interact(h, 'center');
  }
  const gym = buildings.find((b) => b.id === 'gym-pewter');
  Object.assign(h.player, { x: gym.door.x, z: gym.door.z + 0.08 });
  h.party[0] = createMonster('Pikachu', 5);
  h.party[0].hp = 1;
  interact(h, 'gym-pewter');
  pkt.game = serialize(h);
  pkt.room = gym.id;
  pkt.roomPos = { x: 0, z: 2 };
  await stage(pkt, true);
  const initialMoney = g().money;
  for (let t = 0; g().battle && t < 10; t++) {
    await until(() => btn('[data-fu=fight]'), 'Gym command');
    hit('[data-fu=fight]');
    hit('[data-fu=move]');
    if (g().battle) await until(() => btn('[data-fu=fight]'), 'Next gym command');
  }
  const paid = packet(),
    rest = JSON.parse(paid.game);
  assert(!rest.battle && well(rest) && rest.money < initialMoney, 'No true gym blackout');
  if (home) {
    assert(paid.room === null && !paid.centerReturn, 'Home blackout incorrectly saved at Center');
    await load();
    assert(d().room === null && !care().phase, 'Home blackout invented a nurse visit');
    pass('Without a registered Center the original home/outdoor blackout remains intact');
    return;
  }
  assert(
    paid.room === center.id && paid.centerReturn === center.id,
    'Blackout did not checkpoint at registered Center',
  );
  if (resume) await load();
  await until(() => care().blackout && d().room === center.id, 'Blackout admission');
  await travelFrame('treating');
  assert(
    care().normalRestores === 0 && g().money === rest.money,
    'Recovery performed a second heal/fee',
  );
  if (!resume) await saveShot('center-blackout');
  await verifyCue(1, resume ? 'reloaded-blackout' : 'blackout');
  assert(!packet().centerReturn, 'The played recovery cue must not replay after a reload before Done');
  if (!resume) {
    await travelFrame('done', 'The recovery plays to its end');
    hit(doneButton);
  }
  await load(); // For the resumed variant, reload without dismissing the completed treatment.
  assert(
    !phase() && !packet().centerReturn && well(g()) && g().money === rest.money,
    'Blackout receipt replayed or changed money',
  );
  pass(
    `${resume ? 'Reload during gym faint' : 'Uninterrupted gym blackout'} → registered Center; core heals once, presentation adds no fee/restore`,
  );
}
run.onclick = async () => {
  if (run.disabled) return;
  run.disabled = true;
  passes = [];
  photos = [];
  cases = [];
  document.body.dataset.result = 'running';
  try {
    assert(
      location.hostname === '127.0.0.1' && location.port !== '4173',
      'Disposable loopback origin only',
    );
    await visit(3);
    await visit(6, { healthy: true });
    await visit(1, { still: true });
    await visit(6, { still: true });
    await interrupts();
    await knock(false);
    await knock(true);
    await knock(true, true);
    const js = await (await fetch('/app.js')).arrayBuffer();
    const appSha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', js))]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('');
    const evidence = {
      appSha256,
      webgl2: d().webgl2,
      protocol:
        'Isolated staged parties; actual DOM/keyboard, renderer, save and battle. Fixed 30 Hz frames; ordinary battle RNG.',
      viewport: [innerWidth, innerHeight],
      passes,
      cueChecks,
      gameViewport: [w().innerWidth, w().innerHeight],
      cases,
      photos,
    };
    assert(
      (
        await fetch('/shots/center-evidence.txt', {
          method: 'PUT',
          body: JSON.stringify(evidence, null, 2),
        })
      ).ok,
      'Retain evidence',
    );
    status.textContent = `PASS · ${passes.length} checks`;
    document.body.dataset.result = 'pass';
  } catch (e) {
    console.error(e);
    status.textContent = 'FAIL · ' + e.message;
    log.textContent =
      passes.join('\n') + '\n' + JSON.stringify({ care: care(), diagnostics: d()?.room });
    document.body.dataset.result = 'fail';
  } finally {
    run.disabled = false;
  }
};
