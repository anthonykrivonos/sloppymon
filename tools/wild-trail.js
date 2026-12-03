// Isolated field-only input replay. Stage the old, post-starter Pallet checkpoint on the QA origin.
// The new bedroom/lab sequence is exercised separately by /?stepped&pallet=win and =loss.
import { createGame, serialize } from '../src/core/game.js';
// Use /wild-trail?label=after for pictures; compare exactly the same movements before and after.
const f = document.querySelector('iframe'),
  status = document.querySelector('#status'),
  report = document.querySelector('#report'),
  run = document.querySelector('#run');
const qs = new URLSearchParams(location.search),
  label = (qs.get('label') || 'walk').replace(/[^a-z0-9-]/g, '').slice(0, 22) || 'walk';
// `?reduced` stages an old stored "Battle animations: Off". The game ignores it.
const reduced = qs.has('reduced'),
  w = () => f.contentWindow,
  diag = () => w().kantoDiagnostics?.(),
  nap = (ms) => new Promise((r) => setTimeout(r, ms)),
  keys = new Set();
const assert = (v, s) => {
  if (!v) throw Error(s);
};
const saved = 'kanto.field.journey.v1',
  preferences = 'kanto.field.preferences.v1';
const input = (code, type) =>
  w().dispatchEvent(
    new (w().KeyboardEvent)(type, {
      code,
      key: code === 'Escape' ? 'Escape' : code.replace('Key', ''),
      bubbles: true,
      cancelable: true,
    }),
  );
function hold(...list) {
  for (const k of keys)
    if (!list.includes(k)) {
      input(k, 'keyup');
      keys.delete(k);
    }
  for (const k of list) {
    keys.add(k);
    input(k, 'keydown');
  }
}
function tap(k) {
  input(k, 'keydown');
  input(k, 'keyup');
}
const el = (s) => f.contentDocument.querySelector(s);
let trace = [],
  clipStart=Infinity,
  frames = 0,
  evidence = {},
  proofs = [];
function row() {
  const d = diag(),
    r = d?.wildlife?.find((a) => a.key === 'wild1');
  return r
    ? {
        tick: frames,
        player: [d.x, d.z],
        state: r.behavior,
        at: [r.x, r.z],
        home: [r.homeX, r.homeZ],
        gap: +Math.hypot(r.x - d.x, r.z - d.z).toFixed(3),
        species: r.species,
        temperament: r.temperament,
      }
    : null;
}
async function step(n = 1) {
  for (let i = 0; i < n; i++) {
    const last = diag()?.frames;
    w().kantoQAFrame?.();
    if (last !== undefined && diag()?.frames === last)
      throw Error('Fixed field clock did not advance');
    frames++;
    if (qs.has('clip') && frames>=clipStart && frames<clipStart+220 && (frames-clipStart)%2===0) {
      const bytes=el('#world').toDataURL('image/jpeg',.91);
      await upload(`trail-${label}-clip-${String(frames-clipStart).padStart(3,'0')}.jpg`,await (await fetch(bytes)).blob());
    }
    if (frames % 10 === 0) await nap(0);
  }
}
async function until(test, s, limit = 1500) {
  for (let i = 0; i < limit; i++) {
    if (test()) return;
    w().kantoQAFrame?.();
    await nap(12);
  }
  throw Error(s);
}
async function upload(name, bytes) {
  const res = await fetch('/shots/' + name, { method: 'PUT', body: bytes });
  assert(res.ok, 'Could not retain ' + name);
}
async function picture(name) {
  const c = el('#world');
  const data = c.toDataURL('image/jpeg', 0.94);
  assert(data.length > 10000, 'Empty field canvas');
  await upload(`trail-${label}-${name}.jpg`, await (await fetch(data)).blob());
  proofs.push(name);
}
async function walk(x, z, onFrame, limit = 1100) {
  for (let i = 0; i < limit; i++) {
    const d = diag(),
      dx = x - d.x,
      dz = z - d.z;
    assert(d.mode === 'field', 'Unexpected ' + d.mode + ' before reaching trail waypoint');
    if (Math.hypot(dx, dz) < 0.3) {
      hold();
      return;
    }
    hold(
      'ShiftLeft',
      ...(Math.abs(dx) > 0.16 ? [dx < 0 ? 'KeyA' : 'KeyD'] : []),
      ...(Math.abs(dz) > 0.16 ? [dz < 0 ? 'KeyW' : 'KeyS'] : []),
    );
    await step();
    if (await onFrame?.()) {
      hold();
      return true;
    }
  }
  throw Error('Blocked walking to ' + [x, z] + ' from ' + [diag()?.x, diag()?.z]);
}
run.onclick = async () => {
  run.disabled = true;
  run.blur();
  trace = [];
  frames = 0;
  clipStart=Infinity;
  proofs = [];
  evidence = {};
  document.body.dataset.result = 'running';
  try {
    assert(
      location.hostname === '127.0.0.1' && location.port !== '4173',
      'Isolated QA origin required',
    );
    // Only disposable test origins created for this run. No player save or preferences used.
    localStorage.setItem(saved, JSON.stringify({game: serialize(createGame()), visited: ['pallet']}));
    localStorage.removeItem(saved + '.previous');
    localStorage.setItem(preferences, JSON.stringify({ mute: true, reduced }));
    status.textContent = 'Post-starter field fixture: leaving Pallet on foot…';
    f.src = '/replay.html?trail=' + encodeURIComponent(label);
    await until(() => diag()?.frames > 1 && diag()?.mode === 'title', 'No WebGL title');
    el('[data-fu="continue"]').click();
    await until(() => diag()?.playing, 'Field checkpoint did not open');
    assert(diag().mode === 'field' && diag().x === 0 && diag().z === 99 && !diag().dex, 'Wrong Pallet field checkpoint');
    // Use the route, not grass-encounter fixtures. Stop on the frame the individual notices Red.
    for (const p of [
      [0, 84],
      [-2, 76],
      [4, 67],
      [2, 65],
      [1, 64],
    ]) {
      if (await walk(...p, () => row()?.state === 'alert')) break;
    }
    let r = row();
    assert(
      r?.state === 'alert',
      'Did not get an alert from the Route 1 Rattata: ' + JSON.stringify(r),
    );
    trace.push(r);
    clipStart=frames+1;
    await picture('notice');
    for (let i = 0; i < 42 && row()?.state === 'alert'; i++) await step();
    r = row();
    assert(r.state === 'chase', 'Alert must precede a real chase');
    trace.push(r);
    const snapshotTick = qs.has('tick')
      ? Math.max(1, Math.min(22, Number(qs.get('tick')) || 8))
      : 10;
    // Head away along the grassy western shoulder for a moment; the animal changes heading.
    hold('KeyA');
    await step(snapshotTick);
    hold();
    r = row();
    trace.push(r);
    assert(r.state === 'chase', 'Lost chase too early');
    await picture('turn');
    const beforePause = row();
    tap('KeyT');
    await step(22);
    const duringPause = row();
    assert(
      !!el('#fu-sheet-name') &&
        beforePause.at.join() === duringPause.at.join() &&
        beforePause.state === duringPause.state,
      'Party menu advanced the pursuit',
    );
    tap('Escape');
    await step(11);
    trace.push(row());
    await picture('closing');
    const perf = [];
    for (let i = 0; i < 8; i++) perf.push(w().kantoBench(3));
    const measuredGeometry = { triangles:diag().triangles, calls:diag().calls };
    const reached = row();
    await step(36);
    const near = row();
    assert(
      near.gap < 2.3 && near.gap > 0.85 && diag().mode === 'field',
      'Contact must stop outside Red without forcing battle: ' + JSON.stringify(near),
    );
    trace.push(near);
    await picture('meet');
    hold('ShiftLeft', 'KeyS');
    await step(47);
    hold();
    const lost = row();
    assert(
      lost.state !== 'chase' && diag().mode === 'field',
      'A sprint should escape this pursuit: ' + JSON.stringify(lost),
    );
    trace.push(lost);
    await step(200);
    const home = row();
    assert(
      Math.hypot(home.at[0] - home.home[0], home.at[1] - home.home[1]) < 1.65,
      'The resident did not return home',
    );
    trace.push(home);
    const app = await (await fetch('/app.js', { cache: 'no-store' })).arrayBuffer(),
      sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', app)), (b) =>
        b.toString(16).padStart(2, '0'),
      ).join('');
    evidence = {
      app: sha,
      reduced,
      fresh: false,
      setup: 'isolated legacy post-starter checkpoint at the Pallet square',
      viewport: diag().renderSize,
      trace,
      proofs,
      bench3FrameMeans: perf,
      atBenchmark: reached,
      measuredGeometry,
      triangles: diag().triangles,
      calls: diag().calls,
      results: [
        'fresh Pallet journey',
        'walked marked trail',
        'alert then pursuit',
        'paused for party menu',
        'contact without forced battle',
        'sprint escape',
        'returned to habitat',
      ],
    };
    await upload(`trail-${label}-walk.txt`, JSON.stringify(evidence, null, 2));
    report.textContent = JSON.stringify(evidence, null, 2);
    document.body.dataset.result = 'pass';
    status.textContent = 'PASS • Route 1 pursuit, pause, contact and escape';
  } catch (e) {
    const details = { message: String(e.message || e), last: row(), diag: diag(), trace };
    report.textContent = JSON.stringify(details, null, 2);
    status.textContent = 'FAIL • ' + details.message;
    document.body.dataset.result = 'fail';
    console.error(e);
  } finally {
    hold();
    run.disabled = false;
  }
};
