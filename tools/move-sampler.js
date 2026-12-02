// A loopback-only review page. It calls the release battle view, never a duplicate VFX path.
import { WebGLRenderer } from 'three';
import { BattleView } from '../src/encounter-scene.js';
import { Finish } from '../src/finish.js';
import { setupPicture } from '../src/render/light.js';
import { setSurfaceQuality } from '../src/render/surfaces.js';
import { MOVE_SCORES, moveTiming } from '../src/moves/scores.js';
import { moveStarts, impact, lead, beatSeconds } from '../src/turn.js';
import { makeCase, availability } from './move-cases.js';
const el = (id) => document.getElementById(id),
  qs = new URLSearchParams(location.search),
  glyphs = Object.values(MOVE_SCORES),
  names = el('name'),
  step = el('beat'),
  opt = el('option'),
  side = el('side'),
  calm = el('calm'),
  canvas = document.querySelector('canvas'),
  low = qs.has('low') || matchMedia('(max-width:760px)').matches;
calm.checked = qs.has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const media = matchMedia('(prefers-reduced-motion: reduce)');
const labels = {
  learned: 'Learned in this build',
  'PP fallback': 'No-PP fallback',
  'defined only': 'Defined in rules · no natural slot',
  'art only': 'Visual study only · no game rule',
};
for (const [key, label] of Object.entries(labels)) {
  const g = document.createElement('optgroup');
  g.label = label;
  for (const s of glyphs.filter((s) => availability(s.name) === key))
    g.append(new Option(s.name, s.name));
  names.append(g);
}
names.value = qs.get('move') || 'Thunderbolt';
if (!names.value) names.value = 'Thunderbolt';
opt.value = qs.get('case') || 'normal';
side.value = qs.get('side') || 'own';
setSurfaceQuality({ low, reducedMotion: calm.checked });
const renderer = new WebGLRenderer({
  canvas,
  antialias: !low,
  alpha: false,
  preserveDrawingBuffer: true,
});
setupPicture(renderer);
const view = new BattleView(low),
  finish = new Finish(renderer, !low);
let test,
  beat,
  age,
  stamp,
  run = 0,
  selectedPhase = 'flight',
  w = 1,
  h = 1;
function dims() {
  const box = el('frame').getBoundingClientRect();
  w = Math.round(box.width);
  h = Math.round(box.height);
  renderer.setSize(w, h, false);
}
function choose(name = names.value, problem = opt.value, performer = side.value, kind = null) {
  run++;
  names.value = name;
  opt.value = problem;
  side.value = performer;
  test = makeCase(name, problem, performer);
  el('warn').textContent =
    labels[test.source] +
    ' · ' +
    test.initial.party[0].species +
    ' / ' +
    test.initial.battle.enemy.species;
  el('desc').textContent = MOVE_SCORES[name].description;
  step.replaceChildren(
    ...test.beats.map(
      (b, i) => new Option(`${i + 1}. ${b.kind} · ${b.move || b.cause || b.side || 'report'}`, i),
    ),
  );
  const idx = kind
    ? test.beats.findIndex((b, i) => i >= test.index && b.kind === kind)
    : test.index;
  step.value = String(Math.max(0, idx));
  beat = test.beats[Number(step.value)];
}
function rewind() {
  view.effects.clear();
  view.enter(test.initial, 'route1', { id: 'gym-pewter', town: 'pewter' });
  view.beat = null;
  view.encounterAge = 2;
  view.update(5, 0, w / h, calm.checked);
  // If the selected beat follows a copy/faint, bring the staging to that state in order.
  for (const b of test.beats.slice(0, Number(step.value))) {
    if (b.kind === 'text') continue;
    view.play(b);
    const end = beatSeconds(b, calm.checked);
    for (let t = 0; t < end; t += 0.08)
      view.update(5 + t, Math.min(0.08, end - t), w / h, calm.checked);
  }
  view.effects.clear();
  view.play(beat);
  age = 0;
  stamp = 7;
}
function tick(dt) {
  age += dt;
  stamp += dt;
  view.update(stamp, dt, w / h, calm.checked);
}
function paint(label) {
  finish.render(
    view.scene,
    view.cam,
    { at: view.a, through: view.b, mode: 'battle', still: calm.checked },
    240,
  );
  el('phase').textContent =
    `${names.value} · ${label} · ${age.toFixed(2)} s${calm.checked ? ' · stationary cue' : ''}`;
  el('line').textContent = age < impact(beat, calm.checked) ? lead(beat) || beat.text : beat.text;
  document.body.dataset.ready = '1';
}
function targetMoment(label) {
  const s = moveStarts(beat, calm.checked),
    t = moveTiming(beat, calm.checked);
  if (beat.kind !== 'move')
    return { wind: 0.04, flight: 0.18, contact: impact(beat, calm.checked) + 0.065, tail: 0.52 }[
      label
    ];
  return (
    s +
    {
      wind: t.wind * 0.65,
      flight: t.wind + t.flight * 0.64,
      contact: t.land + 0.055,
      tail: t.land + t.tail * 0.71,
    }[label]
  );
}
function still(label) {
  run++;
  selectedPhase = label;
  beat = test.beats[Number(step.value)];
  rewind();
  const t = targetMoment(label);
  while (age < t - 0.000001) tick(Math.min(1 / 30, t - age));
  paint(label);
  for (const button of document.querySelectorAll('[data-at]'))
    button.setAttribute('aria-pressed', String(button.dataset.at === label));
}
function play() {
  const ticket = ++run;
  rewind();
  let t = performance.now();
  const end = beatSeconds(beat, calm.checked);
  function frame(now) {
    if (ticket !== run) return;
    let dt = Math.min(end - age, Math.max(0, (now - t) / 1000));
    t = now;
    while (dt > 0.000001) {
      let d = Math.min(dt, 1 / 30);
      tick(d);
      dt -= d;
    }
    paint(age >= impact(beat, calm.checked) ? 'resolution' : 'action');
    if (age < end - 0.001) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
for (const node of [names, opt, side])
  node.onchange = () => {
    choose();
    still(selectedPhase);
  };
calm.onchange = () => {
  setSurfaceQuality({ reducedMotion: calm.checked });
  still('contact');
};
media.addEventListener('change', () => {
  calm.checked = media.matches;
  calm.onchange();
});
step.onchange = () => still(selectedPhase);
el('play').onclick = play;
for (const n of document.querySelectorAll('[data-at]')) n.onclick = () => still(n.dataset.at);
new ResizeObserver(() => {
  dims();
  if (test) still(selectedPhase);
}).observe(el('frame'));
dims();
choose();
still(qs.get('at') || 'flight');

// Optional reproducible evidence. Only /shots on the isolated QA server accepts these PUTs.
// Capture the game's actual canvas, not pictures reconstructed from move data.
async function evidence() {
  const cases = [
    ['Thunderbolt', 'normal', 'flight'],
    ['Water Gun', 'normal', 'flight'],
    ['Surf', 'normal', 'contact'],
    ['Vine Whip', 'normal', 'flight'],
    ['Double Kick', 'normal', 'contact'],
    ['Earthquake', 'normal', 'flight'],
    ['Sing', 'normal', 'flight'],
    ['Mega Drain', 'normal', 'flight', 'heal'],
    ['Transform', 'normal', 'contact'],
    ['Rock Slide', 'miss', 'flight'],
    ['Dig', 'immune', 'flight'],
    ['Struggle', 'normal', 'flight', 'hurt'],
  ];
  const sheet = document.createElement('canvas'),
    ww = 470,
    hh = 232,
    bar = 43;
  sheet.width = ww * 3;
  sheet.height = (hh + bar) * 4 + 62;
  const p = sheet.getContext('2d');
  p.fillStyle = '#17251e';
  p.fillRect(0, 0, sheet.width, sheet.height);
  p.fillStyle = '#e4eacb';
  p.font = 'bold 24px Georgia';
  p.fillText('SloppyMon  /  Battle move studies', 14, 29);
  p.font = '13px system-ui';
  p.fillText(
    'Original scores in the game’s battle renderer · staged combatants · actual resolver beats · not cartridge footage',
    14,
    50,
  );
  for (const [i, [n, c, phase, kind]] of cases.entries()) {
    choose(n, c, 'own', kind);
    still(phase);
    const x = (i % 3) * ww,
      y = 62 + Math.floor(i / 3) * (hh + bar),
      scale = Math.min(ww / canvas.width, hh / canvas.height);
    p.fillStyle = '#25382a';
    p.fillRect(x + 1, y + 1, ww - 2, hh - 2);
    p.drawImage(
      canvas,
      x + (ww - canvas.width * scale) / 2,
      y + (hh - canvas.height * scale) / 2,
      canvas.width * scale,
      canvas.height * scale,
    );
    p.fillStyle = '#e9efd7';
    p.font = 'bold 16px system-ui';
    p.fillText(n, x + 9, y + hh + 17);
    p.font = '12px system-ui';
    p.fillStyle = '#beccb4';
    p.fillText(
      `${test.initial.party[0].species} · ${kind || beat.result} / ${phase}`,
      x + 9,
      y + hh + 35,
    );
    await new Promise((r) => setTimeout(r, 0));
  }
  const jpg = await new Promise((r) => sheet.toBlob(r, 'image/jpeg', 0.91));
  const saved = await fetch('/shots/score-studies.jpg', { method: 'PUT', body: jpg });
  if (!saved.ok) throw Error('Could not save browser sheet');
  el('audit').textContent = 'Saved 12 actual action frames.';
}
// A frame-stepped motion study, not desktop video or a performance benchmark. Export only on
// the explicitly requested private review route; the normal game has neither these controls nor a writer.
async function film() {
  const rows = [
    ['Thunderbolt', 'normal'],
    ['Surf', 'normal'],
    ['Double Kick', 'normal'],
    ['Sing', 'normal'],
    ['Mega Drain', 'normal', 'heal'],
    ['Transform', 'normal'],
  ];
  const out = document.createElement('canvas');
  out.width = 720;
  out.height = 400;
  const pen = out.getContext('2d');
  let frame = 0;
  for (const [name, mode, kind] of rows) {
    choose(name, mode, 'own', kind);
    rewind();
    const end = beatSeconds(beat, false);
    for (let i = 0; i < Math.ceil((end + 0.18) * 20); i++) {
      if (i) tick(0.05);
      paint('sample');
      pen.fillStyle = '#18271f';
      pen.fillRect(0, 0, 720, 400);
      const sc = Math.min(720 / canvas.width, 331 / canvas.height);
      pen.drawImage(
        canvas,
        (720 - canvas.width * sc) / 2,
        0,
        canvas.width * sc,
        canvas.height * sc,
      );
      pen.fillStyle = '#edf0d8';
      pen.font = 'bold 21px Georgia';
      pen.fillText(name, 14, 354);
      pen.font = '13px system-ui';
      pen.fillText(el('line').textContent, 14, 381, 690);
      const jpg = await new Promise((r) => out.toBlob(r, 'image/jpeg', 0.91));
      const res = await fetch('/shots/score-film-' + String(frame++).padStart(3, '0') + '.jpg', {
        method: 'PUT',
        body: jpg,
      });
      if (!res.ok) throw Error('QA server did not accept frame');
    }
  }
  el('audit').textContent = 'Exported ' + frame + ' game-rendered frames at 20 fps.';
}
const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
if (local && (qs.has('sheet') || qs.has('film')))
  (qs.has('film') ? film() : evidence()).catch((e) => {
    el('audit').textContent = String(e);
  });
// Called only on the private workbench from the review controls/console.
window.moveStudy = {
  choose: (name, mode = 'normal', act = 'own', kind = null, phase = 'flight') => {
    choose(name, mode, act, kind);
    still(phase);
    return {
      source: test.source,
      result: beat.result,
      kind: beat.kind,
      text: beat.text,
      actor: view.a.userData.fieldName,
      foe: view.b.userData.fieldName,
      age,
      low,
      reduced: calm.checked,
    };
  },
};
