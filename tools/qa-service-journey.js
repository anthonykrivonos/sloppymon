// Combined field / menu / save regression. The initial postgame fixture has already visited
// Cerulean. From the Route 1 encounter onward no party member, level, or wallet is staged.
import { speciesName, temperamentName, term } from './qa-names.js';
export async function careJourney({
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
}) {
  const previous = key + '.previous',
    read = (k) => localStorage.getItem(k),
    same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const induction = {
    seconds: 3922,
    team: [
      { species: 'Lapras', level: 35 },
      { species: 'Pikachu', level: 34 },
    ],
  };
  const seed = await fetch('/fixtures/at?x=0&z=84&champion=1&party=Pikachu&level=34').then((r) =>
    r.json(),
  );
  seed.field = { induction }; // historical team, deliberately different from today's traveling party
  await stage(seed);
  async function checkHall() {
    tap('KeyJ');
    click('open', 'hall');
    assert(
      same(packet().field.induction, induction) &&
        [...doc().querySelectorAll('.pk-hall-team li b')].map((el) => el.textContent).join(',') ===
          ['Lapras', 'Pikachu'].map(speciesName).join(','),
      'The historical team was replaced by today’s party',
    );
    close();
    close();
  }
  show('Following one visible Route 1 partner through capture, training and pickup…');
  await walk(2.6, 79.1);
  const resident = diag().wildlife.find((v) => v.key === 'wild0');
  assert(
    resident?.temperament === 'Curious' && diag().near === 'Pidgey',
    'Not at the visible Route 1 Pidgey',
  );
  await e();
  assert(
    diag().mode === 'battle' && diag().foeTemperament === resident.temperament,
    'Wrong field individual in battle',
  );
  await load();
  const random = w().Math.random;
  try {
    w().Math.random = () => 0.025;
    click('bbag');
    click('ball');
    await until(() => diag().mode === 'field', 'Field Pidgey capture');
  } finally {
    w().Math.random = random;
  }
  close();
  const caught = saved().party[1];
  assert(
    caught?.species === resident.species && caught.temperament === resident.temperament,
    'Lost captured temperament',
  );
  await checkHall();
  tap('KeyM');
  const dest = doc().querySelector('#fu-destinations');
  dest.value = 'cerulean';
  dest.dispatchEvent(new (w().Event)('change', { bubbles: true }));
  assert(
    dest === doc().querySelector('#fu-destinations') && doc().activeElement === dest,
    'Map replaced its native picker',
  );
  click('travel', 'cerulean');
  for (const p of [
    [133, -55],
    [136, -44],
    [128.1, -40.35],
    [123, -40.35],
    [123, -42.68],
  ])
    await walk(...p);
  await touch('day-care', 1);
  await walk(1.5, 0.35);
  await keeper();
  assert(
    find('care-pick', 1).textContent.includes(`Party slot 2 · Field temperament: ${temperamentName('Curious')}`),
    'Cannot identify the captured guest at check-in',
  );
  assert(
    [...doc().querySelectorAll('.pk-body button')].every(
      (b) => b.getBoundingClientRect().height >= 44,
    ),
    'Keeper choice below the touch target minimum',
  );
  click('care-pick', 1);
  assert(
    desk().includes(`Party slot 2 · Field temperament: ${temperamentName('Curious')}`) &&
      find('care-board', 1).getBoundingClientRect().height >= 44,
    'Keeper confirmation lost identity or touch target',
  );
  // Field shortcuts must not replace the keeper’s confirmation or charge on their own.
  tap('KeyE');
  tap('KeyM');
  assert(
    find('care-board', 1) === doc().activeElement && !saved().dayCare,
    'Field key intercepted Day Care confirmation',
  );
  tap('Enter');
  close();
  assert(
    same(saved().dayCare?.mon, caught) && saved().party.length === 1,
    'Boarded the wrong individual',
  );
  await load();
  await outside('day-care');
  // Use the public country lane. A round trip is short; repeat it until a real level accrues.
  for (let i = 0; i < 6 && saved().dayCare.mon.level === caught.level; i++) {
    for (const p of [
      [123, -40.35],
      [128.1, -40.35],
      [136, -43],
      [128.1, -40.35],
      [123, -40.35],
    ])
      await walk(...p);
    manual();
  }
  await walk(123, -42.68);
  await touch('day-care', 1);
  await walk(1.5, 0.35);
  manual();
  await nextFrame();
  manual();
  assert(
    saved().dayCare.mon.level > caught.level &&
      saved().dayCare.mon.temperament === resident.temperament,
    'Walking lost the caught individual’s temperament',
  );
  pass(
    `Caught visible ${resident.temperament} ${caught.species}, reloaded its battle, boarded it by keyboard and walked it from Lv. ${caught.level} to ${saved().dayCare.mon.level}`,
  );

  // Corrupt only the current receipt while both games are unloaded. Do not manufacture a
  // fallback: recover the previous checkpoint that the game's ordinary writes produced.
  frame.src = 'about:blank';
  await until(() => !diag(), 'Unload before damaging test receipt');
  const fallback = JSON.parse(read(previous)),
    prior = JSON.parse(fallback.game);
  assert(
    fallback.room === 'day-care' &&
      prior.dayCare?.mon.level > caught.level &&
      prior.dayCare?.mon.temperament === resident.temperament &&
      same(fallback.field.induction, induction),
    'Missing genuine guest backup',
  );
  const bad = packet(),
    damaged = JSON.parse(bad.game);
  damaged.dayCare.mon.species = 'damaged QA receipt';
  bad.game = JSON.stringify(damaged);
  localStorage.setItem(key, JSON.stringify(bad));
  await load();
  assert(
    same(saved().dayCare, prior.dayCare) &&
      same(saved().party, prior.party) &&
      saved().money === prior.money &&
      same(JSON.parse(JSON.parse(read(previous)).game).dayCare, prior.dayCare),
    'Guest recovery did not preserve both copies',
  );
  await checkHall();
  pass(
    'Recovered the actual earlier Day Care receipt, wallet and historical Hall team after damage to the primary guest',
  );

  // Start two live game documents at the keeper. The second pays. The first must decline,
  // leave both durable checkpoints untouched and roll back its own in-memory transfer.
  await keeper();
  assert(
    desk().includes(`Field temperament: ${temperamentName('Curious')}`) &&
      find('care-collect').getBoundingClientRect().height >= 44,
    'Receipt identity or touch target missing',
  );
  const amount = Number(find('care-collect').textContent.match(/₽(\d+)/)?.[1]),
    expected = saved().dayCare.mon,
    cash = saved().money,
    peer = document.createElement('iframe');
  assert(Number.isFinite(amount) && amount > 0, 'No collection quote');
  peer.title = 'Independent journey session';
  peer.style.cssText =
    'position:fixed;right:0;bottom:0;width:240px;height:245px;pointer-events:none';
  peer.src = frame.src;
  document.body.append(peer);
  const peerWin = () => peer.contentWindow,
    peerDoc = () => peer.contentDocument;
  try {
    await until(() => {
      peerWin().kantoQAFrame?.();
      return (
        peerWin().kantoDiagnostics?.().frames > 1 && !!peerDoc().querySelector('[data-fu=continue]')
      );
    }, 'Independent session title');
    peerDoc().querySelector('[data-fu=continue]').click();
    await until(() => {
      peerWin().kantoQAFrame?.();
      return peerWin().kantoDiagnostics?.().near === 'day-care';
    }, 'Independent session at the keeper');
    peerDoc().querySelector('.fu-prompt').click();
    const pay = peerDoc().querySelector('[data-fu=care-collect]');
    assert(pay && !pay.disabled && !pay.closest('[hidden]'), 'Independent session cannot collect');
    pay.click();
    const winner = read(key),
      backup = read(previous);
    assert(
      saved().money === cash - amount && !saved().dayCare && same(saved().party.at(-1), expected),
      'Independent pickup or charge missing',
    );
    click('care-collect');
    assert(
      /another tab/i.test(speech()) &&
        speech().includes(`No ${term('sloppymon')} or money changed hands`) &&
        diag().party.length === 1 &&
        read(key) === winner &&
        read(previous) === backup,
      'Stale receipt clobbered a save or did not roll back',
    );
    close();
    await keeper();
    assert(
      find('care-collect') && desk().includes(`₽${cash}`) && diag().party.length === 1,
      'Stale local wallet or guest was not restored',
    );
    close();
  } finally {
    peer.remove();
  }
  await load();
  const end = saved();
  assert(
    !end.dayCare &&
      end.money === cash - amount &&
      same(end.party[1], expected) &&
      end.party.length === 2 &&
      !end.box.length &&
      end.party.filter((m) => m.species === caught.species).length === 1,
    'More or fewer than one paid return',
  );
  tap('KeyT');
  click('member', 1);
  click('summary');
  assert(
    /Field temperamentCurious/.test(desk()),
    'Returned partner has no field temperament in the Party summary',
  );
  close();
  close();
  close();
  await checkHall();
  pass(
    `Two live sessions: one ₽${amount} pickup; stale session rolled back, neither save changed and Party still shows ${resident.temperament} after reload`,
  );
}

// This drives the actual field and measures game coordinates, not just dispatched UI actions.
export async function fieldThumbs({ frame, w, doc, diag, assert, nextFrame, pass }) {
  const old = frame.style.maxWidth;
  try {
    frame.style.maxWidth = '667px';
    await nextFrame();
    const stick = doc().querySelector('.fu-stick'),
      run = doc().querySelector('.fu-touch-run'),
      r = stick.getBoundingClientRect();
    assert(
      r.width >= 44 && run.getBoundingClientRect().height >= 44,
      'Missing phone thumb controls',
    );
    const point = (n, type, pointerId) =>
      n.dispatchEvent(
        new (w().PointerEvent)(type, {
          pointerId,
          pointerType: 'touch',
          clientX: r.x + r.width / 2,
          clientY: r.top + 1,
          button: 0,
          bubbles: true,
          cancelable: true,
        }),
      );
    const start = diag().z;
    point(stick, 'pointerdown', 11);
    point(run, 'pointerdown', 12);
    point(w(), 'pointerup', 99);
    for (let i = 0; i < 5; i++) await nextFrame();
    assert(
      diag().z < start - 0.12 && run.classList.contains('held'),
      'Thumb movement or independent sprint did not reach the game',
    );
    point(w(), 'pointerup', 11);
    point(w(), 'pointercancel', 12);
    const halt = diag().z;
    for (let i = 0; i < 5; i++) await nextFrame();
    assert(
      diag().z === halt &&
        !run.classList.contains('held') &&
        stick.style.getPropertyValue('--y') === '0px',
      'Lifted fingers left movement latched',
    );
    pass(
      'Phone thumbpad + sprint moved the actual player; unrelated lift was ignored and outside release stopped movement',
    );
  } finally {
    frame.style.maxWidth = old;
  }
}
