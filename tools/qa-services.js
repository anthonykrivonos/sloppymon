// Optional browser regression: /?services on the isolated QA server. Stage only the starting
// parties and a short-wallet copy. All transfers, walking, saves, reloads and fees use the UI.
import { buildings } from '../src/atlas.js';
import { createMonster } from '../src/core/game.js';
import { careJourney, fieldThumbs } from './qa-service-journey.js';

import { term, speciesName, placeName } from './qa-names.js';
export async function checkRouteServices({
  key,
  frame,
  w,
  doc,
  diag,
  assert,
  until,
  openGame,
  walk,
  e,
  tap,
  click,
  close,
  pass,
  show,
  find,
  nextFrame,
}) {
  const building = (id) => buildings.find((b) => b.id === id),
    packet = () => JSON.parse(localStorage.getItem(key)),
    saved = () => JSON.parse(packet().game),
    here = (id, f = 1) => diag().room === id && diag().floor === f,
    desk = () => doc().querySelector('.pk-body').textContent,
    speech = () => doc().querySelector('#pk-fullspeech').textContent,
    touch = async (id, floor) => {
      await e();
      assert(here(id, floor), `${id}:${floor}; got ${diag().room}:${diag().floor}`);
    },
    load = async () => {
      await openGame();
      click('continue');
      await until(() => diag()?.playing, 'Continue QA journey');
    };
  async function stage(data) {
    frame.src = 'about:blank';
    await until(() => !diag(), 'Unload previous QA journey');
    localStorage.setItem(key, JSON.stringify(data));
    localStorage.removeItem(key + '.previous'); // unrelated staged journeys do not share a backup
    await load();
  }
  async function atDoor(id, party) {
    const p = building(id).door,
      q = new URLSearchParams({ x: p.x, z: p.z + 0.45, party, level: 6 });
    const out = await fetch('/fixtures/at?' + q).then((r) => r.json());
    out.visited = ['pallet', 'cerulean'];
    return out;
  }
  async function outside(id) {
    const d = building(id).door;
    await walk(0, 4.74);
    await e();
    assert(
      diag().mode === 'field' && Math.hypot(diag().x - d.x, diag().z - d.z - 0.38) < 0.025,
      `Wrong outdoor door for ${id}`,
    );
  }
  function manual() {
    tap('Enter');
    click('open', 'save');
    click('save-now');
    assert(/game was saved/i.test(speech()), 'Explicit save');
    close();
  }
  function refuse(slot, action) {
    const storage = w().Storage.prototype,
      set = storage.setItem;
    let attempted = false;
    try {
      storage.setItem = function (k, v) {
        if (k === slot) {
          attempted = true;
          throw new DOMException('Test: full storage', 'QuotaExceededError');
        }
        return set.call(this, k, v);
      };
      action();
    } finally {
      storage.setItem = set;
    }
    assert(attempted, 'Expected a write to the refused slot');
  }
  function rejectWrite(op, val) {
    const primary = localStorage.getItem(key),
      previous = localStorage.getItem(key + '.previous');
    refuse(key, () => click(op, val));
    assert(
      primary === localStorage.getItem(key) && previous === localStorage.getItem(key + '.previous'),
      'A rejected handover changed a stored checkpoint',
    );
    assert(
      speech().includes(`No ${term('sloppymon')} or money changed hands`) && /free space/i.test(speech()),
      'Failed receipt was not rolled back',
    );
    close();
  }
  async function keeper() {
    await e();
    assert(
      doc().querySelector('.pk-sheet').dataset.page === 'daycare' &&
        !doc().querySelector('.pk-sheet').hidden,
      'Keeper did not open the Day Care',
    );
  }
  async function cross(a, b, options = {}) {
    const start = `underground-${a}`,
      end = `underground-${b}`;
    await touch(start, 1);
    if (options.clerk) {
      await walk(-2.3, 0.75);
      await e();
      assert(speech().includes(`Route ${b}`), 'Station directions');
      close();
    }
    await walk(3.85, 0.15);
    await touch(start, 2);
    if (options.back) {
      await touch(start, 1);
      await touch(start, 2);
    }
    if (options.save) {
      await walk(0, 0.15);
      manual();
      const p = packet();
      await load();
      assert(
        here(start, 2) &&
          packet().facing === p.facing &&
          Math.hypot(diag().localX - p.roomPos.x, diag().localZ - p.roomPos.z) < 0.03,
        'Resume in the tunnel, not the lobby',
      );
    }
    await walk(a < b ? 4.83 : -4.83, 0.15);
    manual();
    const stay = saved().dayCare;
    await touch(end, 1);
    const at = building(end).door,
      p = packet(),
      g = JSON.parse(p.game);
    assert(
      p.room === end &&
        p.floor === 1 &&
        Math.hypot(g.player.x - at.x, g.player.z - at.z - 0.38) < 0.001,
      'Remote lobby saved at the wrong station',
    );
    assert(JSON.stringify(g.dayCare) === JSON.stringify(stay), 'A stair warp counted as walking');
    if (options.resumeEnd) {
      await load();
      assert(here(end, 1), 'Resume at the far lobby');
    }
    await outside(end);
    pass(`Walked Route ${a} → ${b} via both stairs and the correct exterior door`);
  }
  localStorage.setItem('kanto.field.preferences.v1', JSON.stringify({ mute: true, reduced: true }));
  localStorage.setItem('kanto.yellow.text-speed', 'instant');
  const seed = await atDoor('day-care', 'Pikachu,Caterpie,Pidgey,Rattata,Poliwag,Spearow'),
    g = JSON.parse(seed.game);
  delete g.dayCare; // a pre-service v1 journey
  g.party.slice(1).forEach((m) => (m.hp = 0));
  g.party[1].moves[0].pp = 7;
  g.party[1].xp = g.party[1].xpNext - 1;
  g.box.push(createMonster('Mankey', 6));
  seed.game = JSON.stringify(g);
  show('Checking the Route 5 keeper, the receipt and the exercise yard…');
  // This old cottage save stands where the keeper's desk now is. Continue must use
  // the safe entry square, keep the party and wallet, and let the player use the real door.
  await stage({ ...seed, room: 'day-care', roomPos: { x: 1.5, z: -0.75 } });
  assert(
    here('day-care') &&
      diag().localX === 0 &&
      diag().localZ === 3 &&
      saved().money === 500 &&
      saved().party.length === 6,
    'Old indoor save was stranded in new furniture',
  );
  await outside('day-care');
  await touch('day-care', 1);
  await walk(1.5, 0.35);
  await keeper();
  assert(
    find('care-pick', 0).disabled && desk().includes('battle-ready'),
    'Last fit battler is not protected',
  );
  click('care-pick', 1);
  assert(/₽100/.test(desk()) && /₽500/.test(desk()), 'Fees not quoted before boarding');
  close();
  assert(find('care-pick', 1) && saved().dayCare === null, 'Cancel should not board anyone');
  click('care-pick', 1);
  rejectWrite('care-board', 1);
  assert(saved().dayCare === null && diag().party.length === 6, 'Failed check-in lost its guest');
  await keeper();
  click('care-pick', 1);
  assert(doc().activeElement === find('care-board', 1), 'Wrong keyboard confirmation target');
  tap('Enter');
  let s = saved();
  assert(
    s.party.length === 5 &&
      s.dayCare.mon.species === 'Caterpie' &&
      s.money === 500 &&
      s.box.length === 1,
    'Check-in receipt',
  );
  close();
  await load();
  await keeper();
  assert(
    desk().includes(speciesName('Caterpie')) && find('care-collect').textContent.includes(`${term('currency')}100`),
    'Receipt or starting fee lost on reload',
  );
  close();
  tap('KeyT');
  assert(desk().includes(`${speciesName('Caterpie')} is staying at the ${placeName('Route 5')} ${term('dayCare')}`), 'Party reminder');
  close();
  pass('Legacy save, last fit partner, cancel, disk-full check-in, successful boarding and reload');
  await outside('day-care');
  // Follow the actual lane to the north station; do not award EXP for fast travel.
  const lane = [
    [123, -40.35],
    [128.1, -40.35],
    [136, -43],
    [135.6, -45.35],
    [142.65, -45.15],
  ];
  for (const p of lane) await walk(...p);
  show('Walking beneath Saffron from Route 5…');
  await cross(5, 6, { clerk: true, back: true, save: true, resumeEnd: true });
  assert(diag().visited.includes('vermilion'), 'Arrival on foot did not discover Vermilion');
  await cross(6, 5, { clerk: true });
  for (const p of [...lane].reverse()) await walk(...p);
  await walk(123, -42.68);
  await touch('day-care', 1);
  await walk(1.5, 0.35);
  await keeper();
  let stay = saved().dayCare;
  const amount = Math.min(500, 100 + 100 * (stay.mon.level - stay.startLevel));
  assert(
    stay.mon.level > 6 &&
      stay.mon.species === 'Caterpie' &&
      stay.mon.hp === 0 &&
      stay.mon.moves[0].pp === 7,
    'Walking growth, no evolution and preserved condition',
  );
  assert(
    find('care-collect').textContent.includes(`₽${amount}`) && !find('care-collect').disabled,
    'Actual pickup quote',
  );
  close();
  // A real PC withdrawal fills the last slot. The keeper must not auto-swap the guest into it.
  tap('KeyT');
  click('sub', 'box');
  click('withdraw', 0);
  close();
  close();
  await keeper();
  assert(
    find('care-collect').disabled &&
      desk().includes('party is full') &&
      saved().money === 500 &&
      saved().dayCare.mon.species === 'Caterpie',
    'Full party lost/overwrote the guest',
  );
  close();
  tap('KeyT');
  click('sub', 'box');
  click('pc-party', 5);
  click('deposit', 5);
  close();
  close();
  await keeper();
  close();
  const enough = packet(),
    short = structuredClone(enough),
    poor = JSON.parse(short.game);
  poor.money = amount - 1;
  short.game = JSON.stringify(poor);
  await stage(short);
  await keeper();
  assert(
    find('care-collect').disabled && desk().includes('₽1 more') && saved().money === amount - 1,
    'Short wallet not explained',
  );
  close();
  assert(saved().dayCare.mon.species === 'Caterpie', 'Short wallet lost guest');
  const beforeTrip = JSON.stringify(saved().dayCare);
  tap('KeyM');
  const select = doc().querySelector('#fu-destinations');
  select.value = 'pallet';
  select.dispatchEvent(new (w().Event)('change', { bubbles: true }));
  click('travel', 'pallet');
  assert(
    diag().mode === 'field' &&
      diag().location === 'Pallet Town' &&
      JSON.stringify(saved().dayCare) === beforeTrip,
    'Fast travel counted as walking',
  );
  pass(
    `Walked for growth to Lv. ${stay.mon.level}; verified actual ₽${amount} quote, full party and short-wallet holds`,
  );
  await stage(enough);
  await keeper();
  rejectWrite('care-collect');
  assert(
    saved().money === 500 &&
      diag().party.length === 5 &&
      saved().dayCare.mon.species === 'Caterpie',
    'Failed pickup consumed the receipt',
  );
  await keeper();
  // A refused backup is not a refused primary. Do not tell a player to collect or pay twice.
  refuse(key + '.previous', () => click('care-collect'));
  assert(speech().includes(`Paid ₽${amount}`), 'Durable primary receipt not acknowledged');
  close();
  await load();
  s = saved();
  const returned = s.party.at(-1);
  assert(
    s.dayCare === null &&
      s.money === 500 - amount &&
      JSON.stringify(returned) === JSON.stringify(stay.mon),
    'Returned monster or charged amount changed on reload',
  );
  assert(
    s.party.length === 6 &&
      s.box.length === 1 &&
      [...s.party, ...s.box].filter((m) => m.species === 'Caterpie').length === 1,
    'Duplicate or missing party member',
  );
  await keeper();
  assert(
    !find('care-collect') && !!find('care-pick', 1) && saved().money === s.money,
    'Second charge or second return',
  );
  close();
  pass(
    'Refused primary rolled back; a refused backup still allowed one durable paid return, with original condition and party/box counts',
  );
  show('Walking the Route 7 and 8 passage in both directions…');
  await stage(await atDoor('underground-7', 'Pikachu'));
  await cross(7, 8, { clerk: true, save: true });
  await cross(8, 7, { clerk: true, back: true, resumeEnd: true });
  await careJourney({
    key,
    frame,
    w,
    doc,
    diag,
    assert,
    until,
    walk,
    e,
    tap,
    click,
    close,
    pass,
    show,
    find,
    nextFrame,
    packet,
    saved,
    stage,
    load,
    touch,
    outside,
    keeper,
    manual,
    desk,
    speech,
  });
  await stage(await fetch('/fixtures/at?x=0&z=99').then((r) => r.json()));
  await fieldThumbs({ frame, w, doc, diag, assert, nextFrame, pass });
}
