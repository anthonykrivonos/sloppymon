// The touch pad with and without the P button (src/ui/stream-button.js), measured in a real
// layout at the three phone shapes the game is fitted to. For each shape and each setting it
// stages a save on a beach (beside the partner, so the prompt bubble is up), walks into deep
// water (so a line of commentary is up as well), holds P where there is a P, and reads the
// rectangles of everything over the picture. Nothing may overlap anything else or leave the
// screen; P must be directly above B; and with the setting off every rectangle must be what
// it is without the feature (no P, no class that any of its rules need).
//
// Served by tools/qa-server.js at /stream-layout, on the QA origin (its own save). The game
// runs on the stepped clock of /replay.html, so the page works in a covered window too.
const KEY = 'kanto.field.journey.v1',
  SETTING = 'kanto.yellow.stream-button',
  SHAPES = [
    [390, 844],
    [844, 390],
    [568, 320],
  ],
  frame = document.querySelector('iframe'),
  status = document.getElementById('status'),
  report = document.getElementById('report'),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  w = () => frame.contentWindow,
  doc = () => frame.contentDocument,
  diag = () => w().kantoDiagnostics?.();
const key = (code, type = 'keydown') =>
  w().dispatchEvent(new (w().KeyboardEvent)(type, { code, key: code.replace('Key', ''), bubbles: true, cancelable: true }));
async function until(test, what, ms = 60000) {
  const from = performance.now();
  while (!test()) {
    if (performance.now() - from > ms) throw new Error('Timed out: ' + what);
    w().kantoQAFrame?.();
    await sleep(20);
  }
}
const overlap = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.5 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.5;
async function measure(width, height, on) {
  localStorage.setItem(SETTING, on ? 'on' : 'off');
  const save = await fetch('/fixtures/at?x=-8&z=114.6&facing=0&day=120').then((r) => r.json());
  localStorage.setItem(KEY, JSON.stringify(save));
  frame.style.width = width + 'px';
  frame.style.height = height + 'px';
  frame.src = '/replay.html?layout=' + Date.now();
  await sleep(300);
  await until(() => diag()?.mode === 'title' && diag().frames > 2, 'the title');
  await sleep(700);
  doc().querySelector('[data-fu="continue"]').click();
  await until(() => diag().playing, 'the field');
  for (let i = 0; i < 50; i++) {
    w().kantoQAFrame();
    await sleep(15);
  }
  const q = (s) => doc().querySelector(s),
    shown = (el) => el && !el.closest('[hidden]') && el.getClientRects().length > 0,
    box = (el) => {
      const r = el.getBoundingClientRect();
      return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * 10) / 10);
    };
  // Into the water until the game says it is too deep: a line of commentary.
  // (south, whichever way the camera has come to look: the key that goes that way now)
  let going = null;
  for (let i = 0; i < 400 && !shown(q('.pk-toast')); i++) {
    const yaw = diag().camera.yaw,
      c = Math.cos(yaw),
      s = Math.sin(yaw),
      want = Math.abs(c) >= Math.abs(s) ? (c > 0 ? 'KeyS' : 'KeyW') : s > 0 ? 'KeyA' : 'KeyD';
    if (going && going !== want) key(going, 'keyup');
    key((going = want));
    w().kantoQAFrame();
    if (i % 8 === 0) await sleep(0);
  }
  if (going) key(going, 'keyup');
  const p = q('.fu-touch-stream');
  if (p) {
    const r = p.getBoundingClientRect();
    p.dispatchEvent(
      new (w().PointerEvent)('pointerdown', { pointerId: 5, pointerType: 'touch', button: 0, bubbles: true, cancelable: true, clientX: r.left + 5, clientY: r.top + 5 }),
    );
  }
  for (let i = 0; i < 20; i++) w().kantoQAFrame();
  const parts = {
    commentary: q('.pk-toast'),
    prompt: q('.fu-prompt'),
    A: q('.pk-thumb-buttons [data-fu=interact]'),
    B: q('.fu-touch-run'),
    P: p,
    stick: q('.fu-stick'),
    menu: q('.pk-field-open button'),
  };
  const rects = {},
    faults = [];
  for (const [name, el] of Object.entries(parts)) if (shown(el)) rects[name] = box(el);
  for (const need of ['commentary', 'prompt', 'A', 'B', 'stick', 'menu']) if (!rects[need]) faults.push(need + ' is not shown');
  if (on && !rects.P) faults.push('P is not shown');
  if (!on && (p || doc().querySelector('.has-stream-button'))) faults.push('P is there with the setting off');
  const names = Object.keys(rects);
  for (let i = 0; i < names.length; i++) {
    const r = rects[names[i]];
    if (r[0] < 0 || r[1] < 0 || r[2] > width || r[3] > height) faults.push(names[i] + ' leaves the screen');
    for (let j = i + 1; j < names.length; j++) if (overlap(r, rects[names[j]])) faults.push(names[i] + ' overlaps ' + names[j]);
  }
  if (rects.P) {
    const [pl, pt, pr, pb] = rects.P,
      [bl, bt, br] = rects.B;
    if (Math.abs((pl + pr) / 2 - (bl + br) / 2) > 1) faults.push('P is not over the middle of B');
    if (pb > bt) faults.push('P is not above B');
    if (bt - pb > 40) faults.push('P is far from B');
    if (pr - pl < 44 || pb - pt < 44) faults.push('P is smaller than a thumb');
    if (!p.classList.contains('held')) faults.push('P is not held');
    if (!w().kantoDiagnostics().fieldParticles) faults.push('no field');
    // its caption, drawn above it, must clear the prompt and the commentary too
    const cap = [pl - 6, pt - 20, pr + 6, pt];
    for (const other of ['prompt', 'commentary']) if (rects[other] && overlap(cap, rects[other])) faults.push("P's caption overlaps " + other);
    p.dispatchEvent(new (w().PointerEvent)('pointerup', { pointerId: 5, pointerType: 'touch', bubbles: true }));
  }
  const style = w().getComputedStyle(parts.B);
  if (style.touchAction !== 'none') faults.push('B takes gestures');
  if (p && (w().getComputedStyle(p).touchAction !== 'none' || w().getComputedStyle(p).userSelect !== 'none')) faults.push('P takes gestures or selection');
  return { shape: `${width}x${height}`, setting: on ? 'on' : 'off', rects, faults, at: [diag().x, diag().z] };
}
document.getElementById('run').onclick = async () => {
  const rows = [];
  try {
    for (const [width, height] of SHAPES)
      for (const on of [false, true]) {
        status.textContent = `${width}x${height}, P ${on ? 'on' : 'off'}…`;
        let row = await measure(width, height, on);
        // (a browser that was busy may not have brought the commentary up in time: once more)
        if (!row.rects.commentary || !row.rects.prompt) row = await measure(width, height, on);
        rows.push(row);
      }
    // Off must be the pad as it is without the feature: the same rectangles in every shape
    // whether or not the button's rules are loaded is shown by there being no P and no class;
    // on must leave A, B and the stick where off has them.
    for (let i = 0; i < rows.length; i += 2)
      for (const part of ['A', 'B', 'stick', 'menu'])
        if (JSON.stringify(rows[i].rects[part]) !== JSON.stringify(rows[i + 1].rects[part]))
          rows[i + 1].faults.push(part + ' moved when P was turned on');
    const bad = rows.reduce((n, r) => n + r.faults.length, 0),
      text =
        (bad ? `FAIL: ${bad} fault(s)\n` : 'PASS: no overlap in any shape, with the P button off and on\n') +
        rows.map((r) => `${r.shape} P ${r.setting}: ${r.faults.join('; ') || 'ok'} (at ${r.at})\n  ${JSON.stringify(r.rects)}`).join('\n');
    report.textContent = text;
    status.textContent = bad ? 'Faults found.' : 'Done.';
    window.streamLayout = { ok: !bad, rows };
    await fetch('/shots/stream-layout.txt', { method: 'PUT', body: text });
  } catch (e) {
    status.textContent = 'Stopped: ' + (e.message || e);
    window.streamLayout = { ok: false, error: String(e.message || e), rows };
  } finally {
    localStorage.setItem(SETTING, 'off');
  }
};
