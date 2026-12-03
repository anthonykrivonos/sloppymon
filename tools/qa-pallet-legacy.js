import example from './pallet-legacy-example.json';
// Synthetic (not a person's save) produced using the untouched integrated-06 state and Hall writers.
export async function checkLegacyPallet({
  key,
  openGame,
  click,
  diag,
  until,
  assert,
  pass,
  tap,
  doc,
}) {
  // As with every QA fixture, this is on an isolated, disposable loopback origin.
  const packet = JSON.stringify(example),
    old = JSON.parse(example.game);
  localStorage.removeItem(key + '.previous');
  localStorage.setItem(key, packet);
  await openGame();
  click('prologue');
  const scene = () => doc().querySelector('.pk-talk.pk-scene:not([hidden])');
  await until(() => !!scene(), 'Title preview');
  // The preview's two cuts play in full: its one control answers after each.
  for (const cut of ['warning', 'catch']) {
    await until(
      () => !!scene() && !scene().querySelector('.pk-more').hidden,
      'Preview ' + cut + ' plays in full',
    );
    scene().querySelector('.pk-more').click();
  }
  await until(() => !scene(), 'Preview returns to the title');
  assert(
    localStorage.getItem(key) === packet && !diag().playing,
    'Title preview changed the legacy save',
  );
  pass('Watching the preview cannot replace a completed save');
  click('continue');
  await until(() => diag()?.playing && diag().room === 'oak-lab', 'Legacy lab resume');
  const checked = JSON.parse(localStorage.getItem(key)), restored = JSON.parse(checked.game);
  // A legacy game without Lavender/Celadon progress gains only neutral booleans. Assert their
  // exact values before comparing every previously serialized user field, including Flute.
  for (const k of ['towerSpirit', 'towerRockets', 'fujiHome', 'snorlax12', 'hideoutOpen', 'cornerGuard', 'keyGuard', 'liftKey', 'hideoutPair', 'hideoutBoss']) {
    assert(!(k in old.flags) && restored.flags[k] === false, 'Unexpected legacy progress: ' + k);
    delete restored.flags[k]; // local comparison copy only; neither storage slot is edited
  }
  assert(JSON.stringify(restored) === JSON.stringify(old), 'Legacy game payload changed outside the new neutral flags');
  assert(
    JSON.stringify(checked.field.induction) === JSON.stringify(example.field.induction),
    'Legacy Hall induction changed',
  );
  assert(
    checked.room === example.room &&
      checked.floor === example.floor &&
      checked.roomPos.x === example.roomPos.x &&
      checked.roomPos.z === example.roomPos.z,
    'Wrong legacy room or coordinates',
  );
  pass(
    'Legacy eight badges, Champion, six partners, Mewtwo in storage, Hall roster and room retained',
  );
  tap('KeyJ');
  click('open', 'hall');
  assert(
    example.field.induction.team.every((mon) =>
      doc().querySelector('.pk-body').innerText.toLowerCase().includes(mon.species.toLowerCase()),
    ),
    'The saved team was not shown in the Hall',
  );
  pass('The Hall of Fame shows the previously registered six partners after Continue');
}
