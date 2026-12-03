// Visual tour. Stages a save at each stop with the game's own rules, lets the real game render it,
// and copies the game's canvas into contact sheets saved under .playtest/tour/ by the QA server.
// The HUD is DOM, so it is not in these pictures; they are for scenery, models, lighting and framing.
//   /tour                 every set          /tour?set=towns|routes|light|rooms|battles|opening
//   &only=<text>          stops whose label contains the text      &cols=1|2|3|4  tiles per row
//   &redo=1               photograph sheets again even when their file already exists
import { towns, buildings } from '../src/atlas.js';
import { GYMS } from '../src/core/content.js';

const KEY = 'kanto.field.journey.v1',
  PREFS = 'kanto.field.preferences.v1';
const params = new URLSearchParams(location.search),
  cols = Math.max(1, Math.min(4, Number(params.get('cols')) || 3)),
  tileW = Math.round(1920 / cols),
  tileH = Math.round((tileW * 9) / 16),
  rows = Math.max(1, Math.floor(1080 / tileH)),
  only = (params.get('only') || '').toLowerCase();
const frame = document.querySelector('#game'),
  status = document.querySelector('#status'),
  log = document.querySelector('#log'),
  sheets = document.querySelector('#sheets');
frame.style.width = Math.max(960, tileW) + 'px';
frame.style.height = Math.round((Math.max(960, tileW) * 9) / 16) + 'px';

const door = (id) => buildings.find((b) => b.id === id).door;
const at = (x, z, extra = '') => `x=${x}&z=${z}&badges=8&level=30${extra}`;
const stop = (label, q, cam = {}) => ({ label, q, ...cam });
const wide = { pitch: 0.46, distance: 12.6 };
const south = Math.PI,
  east = -Math.PI / 2,
  west = Math.PI / 2; // the direction the camera looks
const inside = (label, id) => {
  const d = door(id);
  return stop(label, at(d.x, d.z, `&room=${id}`));
};
const sets = {
  towns: towns.flatMap((t) => [
    stop(`${t.name} · looking north from the square`, at(t.x, t.z + 4), wide),
    stop(`${t.name} · looking north from the south gate`, at(t.x, t.z + 14), wide),
  ]),
  routes: [
    stop('Route 1 · tall grass', at(2, 70)),
    stop('Windmill west of Route 1', at(-17.5, 77.5), { yaw: west, ...wide }),
    stop('Pallet shore · lighthouse and dock', at(-6, 114), { yaw: 2.6, ...wide }),
    stop('Viridian Forest', at(-4, -25)),
    stop('Viridian Forest · north end', at(-6, -44), { yaw: south }),
    stop('Route 3 · Mt. Moon west arch', at(43, -72), { yaw: -0.45, distance: 9 }),
    stop('Mt. Moon · fossils and Team Rocket', at(61, -86.6), { pitch: 0.5, distance: 10 }),
    stop('Mt. Moon · east arch', at(69.6, -80.6), { yaw: -2, distance: 9 }),
    stop('Route 4 toward Cerulean', at(100, -80), { yaw: east }),
    stop('Nugget Bridge', at(132, -91), wide),
    stop('Cerulean Cave seal', at(129.6, -106.2), { yaw: 0.5 }),
    stop('Cerulean Cape · Bill', at(172.6, -109.6), { yaw: -0.5 }),
    stop('Rock Tunnel arch', at(199.4, -81.4), { yaw: -1.2, distance: 9 }),
    stop('Power Plant spur · lightning rod', at(198.6, -43.2), { yaw: south }),
    stop('Lavender · SloppyMon Tower and bell', at(223, -12), wide),
    stop('Route 12 · Silence Bridge', at(209.5, 21), wide),
    stop('Vermilion harbour · S.S. Anne', at(143, 73), { yaw: south, ...wide }),
    stop('Route 16 · sleeping Snorlax', at(40.2, 3.4), { yaw: -0.5 }),
    stop('Cycling Road', at(36, 56), wide),
    stop('Safari Zone pond', at(79, 98), { yaw: east, ...wide }),
    stop('Route 19 · surfing south of Fuchsia', at(70, 153)),
    stop('Seafoam Islands · ice cairn', at(38.6, 181)),
    stop('Route 21 · open sea', at(0, 150), wide),
    stop('Cinnabar · revival station', at(-6.6, 205.6), { yaw: 0.8 }),
    stop('Route 22 · rival', at(-39.4, 43.6), { yaw: -0.3 }),
    stop('Victory Road · rock arch', at(-87.6, -28.1), { yaw: 0.94, distance: 9 }),
    stop('Victory Road · ember brazier', at(-94.4, -40.2), { yaw: 2.9 }),
    stop('Indigo Plateau · League entrance', at(-91, -56), { distance: 10 }),
    stop('Celadon · Game Corner poster', at(81.4, -4.4), { yaw: -0.5 }),
    stop('Pewter · museum grove', at(-1.6, -86.4), { yaw: west }),
    // Buildings that used to hang over a slope or stand in the surf.
    stop('Viridian Gym from the east', at(23, 17), { yaw: west, distance: 10 }),
    stop('Pewter Gym from the east', at(-4.5, -76.5), { yaw: west, distance: 10 }),
    stop('Cinnabar Gym from the east', at(16.5, 197), { yaw: west, distance: 10 }),
    stop('SloppyMon Tower from the north', at(225, -38.5), { yaw: south, ...wide }),
    stop('Fuchsia · Sloppy Mart on the south-east lot', at(88.2, 132), { distance: 10 }),
    stop('Fuchsia · Safari lodge at the north gate', at(62, 102.4), { distance: 10 }),
    stop('Pallet · Blue’s front door', at(8.4, 95), { distance: 9 }),
    stop('Wall at the player’s back (Lavender)', at(226, -11.45)),
  ],
  light: [
    stop('Pallet Town · night', at(0, 99, '&day=1778'), wide),
    stop('Route 1 · dusk', at(2, 70, '&day=991')),
    stop('Vermilion harbour · dusk', at(143, 73, '&day=991'), { yaw: south, ...wide }),
    stop('Lavender Town · night', at(216, -11, '&day=1778'), wide),
  ],
  // One stop for every room design: the Centers share one and so do the Marts.
  rooms: [
    ['Oak’s Laboratory', 'oak-lab'],
    ['Red’s house', 'home'],
    ['Blue’s house', 'rival-home'],
    ['SloppyMon Center', 'center-viridian'],
    ['Sloppy Mart', 'mart-viridian'],
    ['Trainer School', 'viridian-school'],
    ['Pewter Museum', 'museum'],
    ['Pewter Gym', 'gym-pewter'],
    ['Cerulean Gym', 'gym-cerulean'],
    ['plant keeper’s house', 'cerulean-home'],
    ['Vermilion Gym', 'gym-vermilion'],
    ['SloppyMon Fan Club', 'fan-club'],
    ['Celadon Gym', 'gym-celadon'],
    ['Department Store', 'department'],
    ['Fuchsia Gym', 'gym-fuchsia'],
    ['Safari gate', 'safari'],
    ['Saffron Gym', 'gym-saffron'],
    ['Silph Co.', 'silph'],
    ['SloppyMon Tower', 'tower'],
    ['House of Memories', 'lavender-home'],
    ['Cinnabar Gym', 'gym-cinnabar'],
    ['SloppyMon Mansion', 'mansion'],
    ['Viridian Gym', 'gym-viridian'],
    ['Indigo League', 'league'],
    ['League SloppyMon Center', 'league-center'],
    // The houses and shops the town plans added.
    ['Bike Shop', 'bike-shop'],
    ['Game Corner', 'game-corner'],
    ['Prize Exchange', 'prize-corner'],
    ['Celadon Mansion', 'celadon-mansion'],
    ['diner', 'celadon-diner'],
    ['hotel', 'celadon-hotel'],
    ['Fighting Dojo', 'fighting-dojo'],
    ['Copycat’s house', 'copycat-house'],
    ['Mr. Psychic’s house', 'mr-psychic-house'],
    ['Name Rater', 'lavender-name-rater'],
    ['SloppyMon Lab', 'mon-lab'],
    ['a house in Viridian', 'viridian-house'],
    ['a house in Pewter', 'pewter-house-north'],
  ].map(([label, id]) => inside('Interior · ' + label, id)),
  battles: [
    stop('Wild battle · Route 1', at(2, 70, '&party=Pikachu&level=5&battle=wild:route1:Pidgey')),
    stop('Wild battle · forest', at(-4, -25, '&party=Pikachu&level=8&battle=wild:forest:Caterpie')),
    stop('Wild battle · cave', at(61, -86.6, '&party=Pikachu&battle=wild:cave:Geodude')),
    stop('Wild battle · coast', at(143, 73, '&party=Pikachu&battle=wild:coast:Tentacool')),
    ...GYMS.map((g, i) => {
      const d = door(g.id);
      return stop(
        `${g.name} · ${g.city} Gym`,
        `x=${d.x}&z=${d.z}&badges=${i}&level=${14 + i * 4}&party=Pikachu&battle=${g.id}&room=${g.id}`,
      );
    }),
    ...['Lorelei', 'Bruno', 'Agatha', 'Lance', 'Champion Blue'].map((name, i) => {
      const d = door('league');
      return stop(
        `${name} · Indigo League`,
        `x=${d.x}&z=${d.z}&league=${i}&level=50&party=Pikachu&battle=league&room=league`,
      );
    }),
    stop(
      'Zapdos · Power Plant',
      'x=199.5&z=-39.6&badges=5&level=40&party=Pikachu&battle=legendary-zapdos',
    ),
    stop(
      'Articuno · Seafoam',
      'x=38.6&z=181&badges=5&level=40&party=Pikachu&battle=legendary-articuno',
    ),
    stop(
      'Moltres · Victory Road',
      'x=-93&z=-41&badges=5&level=40&party=Pikachu&battle=legendary-moltres',
    ),
    stop(
      'Mewtwo · Cerulean Cave',
      'x=130.1&z=-107&champion=1&level=60&party=Pikachu&room=cerulean-cave&floor=2&rx=2&rz=-1.8&battle=legendary-mewtwo',
    ),
  ],
  opening: [0, 1].map((scene) => ({ label: `Northern grass preview · scene ${scene + 1}`, scene })),
};

const w = () => frame.contentWindow,
  doc = () => frame.contentDocument,
  diag = () => {
    try {
      return w().kantoDiagnostics?.();
    } catch {
      return undefined;
    }
  },
  pause = () => new Promise((r) => setTimeout(r, 30));
// A browser may draw only one frame a second while its window is covered or the screen is locked.
// So nothing here waits on animation frames to pass the time, and each stop needs only a few.
async function until(test, what, ms = 90000) {
  const start = performance.now();
  while (!test()) {
    if (performance.now() - start > ms) throw new Error('Timed out: ' + what);
    await pause();
  }
}
// Counts the game's own animation frames. (Its frame counter stands still during the opening.)
async function frames(n) {
  let seen = 0;
  const tick = () => {
    if (++seen < n) w().requestAnimationFrame(tick);
  };
  w().requestAnimationFrame(tick);
  await until(() => seen >= n, n + ' frames');
}
// The running game saves when its page goes away, which would overwrite the next staged save.
async function unload() {
  frame.src = 'about:blank';
  await until(() => {
    try {
      return w().location.href === 'about:blank';
    } catch {
      return false;
    }
  }, 'unloading the previous stop');
}
let serial = 0;
async function loadTitle() {
  const tag = 'tour=' + ++serial;
  frame.src = '/index.html?' + tag;
  await until(() => {
    try {
      return w().location.search.includes(tag) && diag()?.mode === 'title' && diag().ready;
    } catch {
      return false;
    }
  }, 'title screen');
}
function press(selector) {
  const el = doc().querySelector(selector);
  if (!el) throw new Error('Missing ' + selector);
  el.click();
}
function aim({ yaw = 0, pitch = 0.34, distance = 6.75 }) {
  const canvas = doc().querySelector('#world'),
    W = w();
  const pointer = (type, x, y) =>
    canvas.dispatchEvent(
      new W.PointerEvent(type, { pointerId: 7, button: 0, clientX: x, clientY: y, bubbles: true }),
    );
  // The game turns the camera by 0.0063 rad per pixel and tilts it by 0.0047 rad per pixel.
  pointer('pointerdown', 480, 270);
  pointer('pointermove', 480 - yaw / 0.0063, 270 + (pitch - 0.34) / 0.0047);
  pointer('pointerup', 480, 270);
  if (distance !== 6.75)
    canvas.dispatchEvent(
      new W.WheelEvent('wheel', { deltaY: (distance - 6.75) / 0.008, cancelable: true }),
    );
}
function copyCanvas(ctx, x, y) {
  // Registered after the game's own frame callback, so the buffer still holds the finished frame.
  return new Promise((resolve) =>
    w().requestAnimationFrame(() => {
      ctx.drawImage(doc().querySelector('#world'), x, y, tileW, tileH);
      resolve();
    }),
  );
}
async function shoot(s, ctx, x, y) {
  let note = '';
  await unload();
  if (s.scene === undefined) {
    const res = await fetch('/fixtures/at?' + s.q);
    if (!res.ok) throw new Error(await res.text());
    localStorage.setItem(KEY, JSON.stringify(await res.json()));
  } else localStorage.removeItem(KEY);
  await loadTitle();
  if (s.scene === undefined) {
    press('[data-fu="continue"]');
    await until(() => diag().playing, 'continue');
    const d = diag(),
      want = new URLSearchParams(s.q);
    if (d.mode === 'field') {
      if (Math.hypot(d.x - Number(want.get('x')), d.z - Number(want.get('z'))) > 0.5)
        note = ` · MOVED to ${d.x}, ${d.z}`;
      aim(s);
    } else if (want.get('battle') && d.mode !== 'battle') note = ' · NO BATTLE';
  } else {
    press('[data-fu="prologue"]');
    await until(() => doc().querySelector('.pk-talk.pk-scene:not([hidden])'), 'prologue');
    // A cut is left only when it has been played; then its one control answers.
    for (let i = 0; i < s.scene; i++) {
      await until(
        () => doc().querySelector('.pk-talk.pk-scene .pk-more')?.hidden === false,
        'prologue cut ' + (i + 1),
      );
      press('.pk-talk.pk-scene .pk-more');
    }
  }
  // A fight opens with the SloppyMon coming out of their light: let that pass before the picture.
  // (The game must have drawn the fight once before its picture can be moved on.)
  if (diag().mode === 'battle') {
    await frames(1);
    w().kantoStep?.(1.6);
  }
  // The first frame after a change already holds the whole scene; the second is a safety margin.
  await frames(s.frames || 2);
  await copyCanvas(ctx, x, y);
  const d = diag();
  return `${note} · ${Math.round(d.triangles / 1000)}k triangles · ${d.calls} draws`;
}
function caption(ctx, x, y, text, bad) {
  ctx.fillStyle = bad ? 'rgba(140,30,24,.86)' : 'rgba(14,26,23,.74)';
  ctx.fillRect(x, y + tileH - 21, tileW, 21);
  ctx.fillStyle = '#fff6dc';
  ctx.font = '600 12px system-ui';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 7, y + tileH - 10, tileW - 14);
}
async function save(canvas, name) {
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
  const res = await fetch(`/shots/${name}.jpg`, { method: 'PUT', body: blob });
  if (!res.ok) throw new Error('Could not save ' + name);
}
async function run() {
  localStorage.setItem(PREFS, JSON.stringify({ mute: true, reduced: false }));
  const chosen = params.get('set') || 'all',
    names = chosen === 'all' ? Object.keys(sets) : chosen.split(',');
  const problems = [],
    done = new Set(params.has('redo') || only ? [] : await fetch('/shots').then((r) => r.json()));
  for (const name of names) {
    if (!sets[name]) throw new Error('Unknown set ' + name);
    const list = sets[name].filter((s) => !only || s.label.toLowerCase().includes(only));
    for (let first = 0, page = 1; first < list.length; first += cols * rows, page++) {
      // A browser can reload a page it thinks is idle; finished sheets are then kept, not redone.
      if (done.has(`${name}-${page}.jpg`)) {
        log.textContent += `kept .playtest/tour/${name}-${page}.jpg\n`;
        continue;
      }
      const canvas = document.createElement('canvas'),
        group = list.slice(first, first + cols * rows);
      canvas.width = cols * tileW;
      canvas.height = Math.ceil(group.length / cols) * tileH;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#182a2d';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const [i, s] of group.entries()) {
        const x = (i % cols) * tileW,
          y = Math.floor(i / cols) * tileH;
        status.textContent = `${name} ${first + i + 1}/${list.length} · ${s.label}`;
        try {
          const info = await shoot(s, ctx, x, y);
          caption(ctx, x, y, s.label + info, /MOVED|NO BATTLE/.test(info));
          if (/MOVED|NO BATTLE/.test(info)) problems.push(s.label + info);
          log.textContent += `${s.label}${info}\n`;
        } catch (e) {
          caption(ctx, x, y, `${s.label} · FAILED: ${e.message}`, true);
          problems.push(`${s.label} · FAILED: ${e.message}`);
          log.textContent += `${s.label} · FAILED: ${e.message}\n`;
        }
      }
      const file = `${name}${only ? '-only' : ''}-${page}`;
      await save(canvas, file);
      sheets.append(canvas);
      log.textContent += `saved .playtest/tour/${file}.jpg\n`;
    }
  }
  frame.remove();
  await fetch('/shots/tour-log.txt', { method: 'PUT', body: log.textContent });
  status.textContent = problems.length
    ? `Done with ${problems.length} problem(s): ${problems.join(' | ')}`
    : 'Done. Sheets are in .playtest/tour/';
  document.body.dataset.result = problems.length ? 'problems' : 'done';
}
run().catch((e) => {
  console.error(e);
  status.textContent = 'FAILED · ' + e.message;
  document.body.dataset.result = 'fail';
});
