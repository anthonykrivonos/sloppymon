// Release-only browser cases. All artificial starting conditions belong to disposable fixtures;
// all subsequent moves/turns pass through the production menus and save handler.
import {
  boardPartner,
  createMonster,
  deserialize,
  estimateDamage,
  interact,
  joinParty,
  serialize,
} from '../src/core/game.js';
import { term, speciesName } from './qa-names.js';
export async function releaseChecks({
  frame,
  w,
  doc,
  diag,
  until,
  openGame,
  pass,
  assert,
  click,
  tap,
  find,
  close,
  speech,
  visible,
  key,
}) {
  const previous = key + '.previous',
    read = () => JSON.parse(localStorage.getItem(key)),
    game = () => JSON.parse(read().game);
  const fixture = async (query) => {
    const r = await fetch('/fixtures/at?' + query);
    if (!r.ok) throw Error(await r.text());
    return r.json();
  };
  async function stage(raw, backup = null) {
    frame.src = 'about:blank';
    await until(() => !diag(), 'Unload previous test session');
    localStorage.setItem(key, typeof raw === 'string' ? raw : JSON.stringify(raw));
    if (backup === null) localStorage.removeItem(previous);
    else localStorage.setItem(previous, backup);
    await openGame();
  }
  async function resume(mode) {
    click('continue');
    await until(() => diag()?.playing && (!mode || diag().mode === mode), 'Continue into ' + mode);
  }
  async function win(label) {
    for (let turn = 0; turn < 35; turn++) {
      await until(
        () => diag().mode !== 'battle' || find('fight'),
        'Wait for a legal turn in ' + label,
      );
      if (diag().mode !== 'battle') return;
      const s = game(),
        b = s.battle,
        a = s.party[b.active],
        scores = a.moves.map((m) =>
          m.pp ? estimateDamage(a, b.enemy, m, b.playerStages, b.enemyStages) * m.accuracy : -1,
        );
      click('fight');
      click('move', scores.indexOf(Math.max(...scores)));
    }
    throw Error('Battle did not finish: ' + label);
  }
  // The last battle is staged, not a claim to have walked the entire campaign in a browser.
  const final = await fixture('room=league&league=4&party=Dragonite,Lapras,Pikachu&level=72'),
    challenger = deserialize(final.game);
  joinParty(challenger, createMonster('Eevee', 12));
  assert(boardPartner(challenger, 3).ok, 'Could not stage the absent Day Care guest');
  const guest = JSON.stringify(challenger.dayCare);
  interact(challenger, 'league');
  assert(challenger.battle?.opponentId === 'league-champion', 'Final opponent was not staged');
  final.game = serialize(challenger);
  await stage(final);
  await resume('battle');
  await win('Champion Blue');
  assert(
    doc().querySelector('#pk-speaker')?.textContent === term('hallOfFame') &&
      game().flags.champion &&
      game().flags.leagueStep === 5,
    'Hall of Fame or saved Champion missing',
  );
  await openGame();
  await resume('interior');
  assert(diag().badges.length === 8 && game().flags.champion, 'Champion disappeared on reload');
  pass('Staged final League battle: all six opponents, Hall of Fame and Champion reload');
  tap('KeyJ');
  click('open', 'hall');
  const inductees = [...doc().querySelectorAll('.pk-hall-team li')].map(
    (n) => n.querySelector('b').textContent,
  );
  assert(
    visible(doc().querySelector('.pk-hall-team')) &&
      inductees.join(',') === ['Dragonite', 'Lapras', 'Pikachu'].map(speciesName).join(',') &&
      read().field.induction.team.length === 3,
    'Trainer Card lost the first winning party after reload',
  );
  assert(JSON.stringify(game().dayCare) === guest, 'League induction changed the absent guest');
  pass(
    'Trainer Card lists only the three inducted partners after reload; the boarded Eevee is unchanged',
  );
  await stage(await fixture('champion=1&battle=wild:route1:Rattata&party=Pikachu&level=72'));
  await resume('battle');
  await win('postgame wild');
  assert(
    doc().querySelector('#pk-speaker')?.textContent === 'Battle report',
    'Ordinary postgame win repeated the Hall of Fame',
  );
  pass('Postgame wild win stays a normal battle report');
  const gym = await fixture('room=gym-pewter&battle=gym-pewter&party=Pikachu&level=5&x=-9&z=-60');
  const tired = JSON.parse(gym.game);
  tired.party[0].hp = 1;
  gym.game = JSON.stringify(tired);
  await stage(gym);
  await resume('battle');
  for (let t = 0; t < 10 && game().battle; t++) {
    await until(() => find('fight'), 'Gym commands before blackout');
    click('fight');
    click('move', 0);
  }
  const knocked = read(),
    core = JSON.parse(knocked.game);
  assert(
    !core.battle &&
      knocked.room === null &&
      core.party[0].hp === core.party[0].maxHp &&
      core.player.x === core.lastCenter.x &&
      core.player.z === core.lastCenter.z,
    'Incomplete blackout checkpoint',
  );
  // Reload immediately, before the remaining faint/return presentation completes.
  await openGame();
  await resume('field');
  assert(
    diag().room === null &&
      Math.hypot(diag().x - core.lastCenter.x, diag().z - core.lastCenter.z) < 0.1,
    'Woke at the wrong spot',
  );
  pass('Reload during indoor blackout returns the healed team to its outdoor rest point');
  const healthy = await fixture('room=mart-viridian'),
    clean = JSON.stringify(healthy);
  await stage('{truncated', clean);
  await resume('interior');
  assert(
    game().flags.dex &&
      read().room === 'mart-viridian' &&
      JSON.parse(localStorage.getItem(previous)).game === healthy.game,
    'Repair destroyed the recoverable checkpoint',
  );
  pass('Corrupt primary recovers the prior journey and leaves a valid backup');
  const menuSave = () => {
    tap('Enter');
    click('open', 'save');
    click('save-now');
  };
  const proto = w().Storage.prototype,
    original = proto.setItem,
    pinned = localStorage.getItem(key);
  try {
    proto.setItem = function (k, v) {
      if (k === key) throw new DOMException('Simulated full storage', 'QuotaExceededError');
      return original.call(this, k, v);
    };
    menuSave();
    assert(
      /could not be saved/i.test(speech()) && localStorage.getItem(key) === pinned,
      'A failed manual save reported success or lost the old save',
    );
  } finally {
    proto.setItem = original;
  }
  close();
  const newer = await fixture('room=home&day=131'),
    other = JSON.stringify(newer);
  localStorage.setItem(key, other);
  menuSave();
  assert(
    /another tab/i.test(speech()) && localStorage.getItem(key) === other,
    'Stale tab clobbered the newer save',
  );
  pass('Full storage and a changed save in another tab preserve the stored journey');
  await stage('{bad', 'also bad');
  assert(
    !find('continue') && find('fresh'),
    'Damaged saves must not be mistaken for an empty slot',
  );
  click('fresh');
  click('back');
  assert(
    localStorage.getItem(key) === '{bad' && localStorage.getItem(previous) === 'also bad',
    'Cancel new game destroyed the damaged copies',
  );
  pass('Both copies damaged: NEW GAME requires confirmation and Back preserves both');
  await stage(healthy);
  await resume('interior');
  const gl = doc().querySelector('#world').getContext('webgl2'),
    loss = gl?.getExtension('WEBGL_lose_context');
  assert(loss, 'Driver does not expose WebGL context loss; this check is unverified');
  loss.loseContext();
  await until(
    () => visible(doc().querySelector('#boot button')),
    'Graphics recovery screen not displayed',
  );
  assert(
    /journey was saved/i.test(doc().querySelector('#boot').textContent) &&
      doc().activeElement === doc().querySelector('#boot button'),
    'Interrupted display did not save and focus recovery',
  );
  doc().querySelector('#boot button').click();
  await until(() => diag()?.mode === 'title' && diag().frames > 1, 'Reload after losing WebGL');
  await resume('interior');
  assert(
    diag().room === 'mart-viridian' && game().flags.dex,
    'Graphics restart failed to restore journey',
  );
  pass('Real WebGL context loss, focused reload control and playable continuation');
}
