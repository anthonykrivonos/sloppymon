// All new quest milestones below are earned through the built game's controls. The helpers
// only press keys, navigate traversable floors, read UI/storage/mesh diagnostics, and Continue.
import { hideoutChecks } from './qa-celadon-checks.js';
import { spinnerRoutes } from './qa-spinners.js';
import legacy02 from './celadon-legacy-scope-example.json';
// Optional visual evidence stop. This pauses the test driver only, not game rules or persistence.
async function pictureStop(which) {
  if (!new URLSearchParams(location.search).has('pictures')) return;
  const b = document.createElement('button');
  b.textContent = 'Continue after ' + which;
  b.id = 'proof-continue';
  document.querySelector('header').append(b);
  await new Promise((resolve) => b.addEventListener('click', resolve, { once: true }));
  b.remove();
}
import { climbToTowerGhost } from './qa-tower-seven.js';
import { said, placeName, personName, itemName } from './qa-names.js';
export async function celadonCheck(a) {
  const {
    stage,
    fixture,
    packet,
    g,
    d,
    doc,
    talk,
    walk,
    inside,
    travel,
    bout,
    move,
    load,
    bag,
    hit,
    find,
    tap,
    words,
    dismiss,
    assert,
    pass,
  } = a;
  const checks = hideoutChecks(a), spins=spinnerRoutes(a);
  const scope = () => !!packet().field.silphScope,
    piece = (tag) => d().hideoutPieces?.[tag],
    use = async (x, z, label) => {
      await inside(x, z);
      await talk(label);
    },
    on = (n) => {
      assert(d().room === 'game-corner' && d().floor === n, 'Expected Game Corner internal floor ' + n);
      checks.floor(n);
    },
    saved = async () => {
      hit('start');
      hit('open', 'save');
      hit('save-now');
      assert(/saved/i.test(words()), 'Explicit checkpoint failed');
      await dismiss();
    };
  await stage(
    'Celadon → Lavender · new quest progression',
    fixture({ player: { x: 83, z: -4.7 } }),
  );
  await talk(said`${placeName('Game Corner')} notice`);
  assert(!scope() && !g().flags.hideoutOpen, 'Exterior notice granted a key or unlocked hideout');
  await dismiss();
  await travel('lavender');
  for (const p of [
    [216, -15.8],
    [220, -16.1],
    [225, -16.4],
  ])
    await walk(...p);
  await talk(said`Enter ${placeName('SloppyMon Tower')}`);
  await climbToTowerGhost(a);
  assert(
    d().floor === 6 &&
      !g().battle &&
      !scope() &&
      !g().dex.seen.includes('Marowak') &&
      words().includes(`Without a ${itemName('Silph Scope')}`),
    'Early last stair identified ghost',
  );
  pass('Tower before Celadon: no Scope, no identified Marowak and no passage');
  await dismiss();
  await travel('celadon');
  for (const p of [
    [66, -1],
    [66, 10.9],
    [73.6, 10.9],
    [73.6, 9.6],
  ])
    await walk(...p);
  await talk(said`Enter ${placeName('Rocket Game Corner')}`);
  on(1);
  assert(piece('stairs') === false, 'Hidden stair mesh visible before switch');
  await inside(6.22, -4.65);
  await walk(6.27, -4.65, 0.18);
  await talk(/Check the poster/);
  assert(!scope() && !g().flags.hideoutOpen && words().includes('guarding'), 'Guard bypass');
  await dismiss();
  await use(4.5, -3.65, said`Talk to ${personName('Team Rocket Grunt')}`);
  assert(g().battle?.opponentId === 'corner-poster-rocket', 'Wrong poster guard');
  checks.encounter('Poster guard','trainer','MUSIC_MEET_EVIL_TRAINER');
  await bout();
  await load();
  on(1);
  assert(
    g().flags.cornerGuard && !g().flags.hideoutOpen && !scope() && piece('stairs') === false,
    'Guard win opened or paid out',
  );
  await use(5.75, -4.6, /Check the poster/);
  assert(
    g().flags.hideoutOpen && piece('stairs') === true && !scope() && d().floor === 1,
    'Switch should reveal a staircase, not award or transport',
  );
  pass(
    'Guard win alone does nothing to the poster; pressing its indoor switch reveals the stairs, not a Scope',
  );
  await dismiss();
  await load();
  on(1);
  assert(piece('stairs') === true && !scope(), 'Switch lost on Continue');
  await use(6.15, -3.33, /Descend the hidden stairs/);
  on(2);
  await use(3.8,-3.55,/Down to B2F/);on(3);
  await spins.b2Bank();await talk(/Enter the lift/);
  on(7);
  await use(2, -1.68, /Select B4F/);
  assert(
    d().floor === 7 && !g().flags.liftKey && words().includes(itemName('Lift Key')),
    'Lift accepted missing key',
  );
  await dismiss();
  await load();
  on(7);
  await use(0, 1.85, /Leave the lift/);on(3);
  pass('The lift refuses B4F without its Key; Continue in the cab preserves the B2F return landing');
  await spins.b2Back();await talk(/Down to B3F/);on(4);
  await spins.b3Key();await talk(/Down to B4F/);
  on(5);
  assert(piece('key-drop') === false, 'Key spawned early');
  await use(2.1, -1.13, said`Talk to ${personName('Rocket')}`);
  assert(g().battle?.opponentId === 'hideout-key-rocket', 'Wrong key guard');
  checks.encounter('West key-keeper','trainer','MUSIC_MEET_EVIL_TRAINER');
  await bout();
  assert(
    g().flags.keyGuard && !g().flags.liftKey && piece('key-drop') === true,
    'Key not independently on floor',
  );
  await load();
  on(5);
  assert(
    piece('key-drop') === true && !g().flags.liftKey,
    'Reload lost or granted the dropped key',
  );
  checks.before('key-drop','Continue before Lift Key keeps the item on the floor, not in the Bag');
  await inside(0.62, -1.35);
  await checks.refused('key-drop', said`Pick up the ${itemName('Lift Key')}`);
  await talk(said`Pick up the ${itemName('Lift Key')}`);
  checks.pickup('key-drop');
  assert(g().flags.liftKey && piece('key-drop') === false && !scope(), 'Wrong Lift Key pickup');
  pass(
    'Stairs reach B4F west; defeating its Rocket reveals a floor item, and a separate pickup survives reload',
  );
  await dismiss();
  await load(); on(5); checks.reloaded('key-drop');
  await bag();
  const key = find('item','lift-key');
  checks.check('One Lift Key in the Bag after a real document reload',key?.textContent.includes('×1') && doc().querySelectorAll('[data-fu=item][data-val=lift-key]').length===1 && !find('item','scope'),{key:key?.textContent});
  tap('Escape');tap('Escape');
  await use(-5.8, -2.58, /Up to B3F/);
  on(4);
  await spins.b3Back();await talk(/Up to B2F/);on(3);
  await spins.b2Bank();await talk(/Enter the lift/);
  on(7);
  await use(2, -1.68, /Select B4F/);
  on(6);
  assert(
    g().battle?.opponentId === 'hideout-pair' &&
      g().battle.enemy.species === 'Ekans' &&
      !g().flags.towerRockets,
    'Wrong Rocket encounter',
  );
  checks.encounter('Hideout pair','rocket','MUSIC_MEET_JESSIE_JAMES');
  await bout();
  assert(
    g().flags.hideoutPair &&
      !g().flags.hideoutBoss &&
      !g().flags.jessie &&
      !g().flags.towerRockets &&
      !scope() &&
      piece('scope-drop') === false,
    'Rocket pair awarded item or another win',
  );
  pass(
    'Keyed lift reaches B4F east; one independent Rocket pair battle is required before Giovanni',
  );
  await inside(1.24, -1.9);
  await saved();
  await load();
  on(6);
  assert(
    !g().battle && !g().flags.hideoutBoss && !scope() && piece('scope-drop') === false,
    'Pre-Giovanni reload changed progress',
  );
  pass('Reload before starting Giovanni: he is still present and no Scope is on the floor');
  await talk(said`Talk to ${personName('Giovanni')}`);
  assert(
    g().battle?.opponentId === 'hideout-giovanni' && g().battle.enemy.species === 'Onix',
    'Wrong Giovanni',
  );
  checks.encounter('First Giovanni','trainer');
  await move();
  await load();
  a.merged?.resumed('First Giovanni','MUSIC_MEET_MALE_TRAINER','bgm');
  assert(
    g().battle?.enemy.species === 'Rhyhorn' && g().battle.remaining[0].species === 'Persian',
    'Did not resume Giovanni’s team',
  );
  await bout();
  assert(
    g().flags.hideoutBoss && !scope() && piece('scope-drop') === true && d().floor === 6,
    'Boss win put Scope in Bag or did not spawn it',
  );
  await bag();
  assert(
    !find('item', 'scope') && find('item', 'lift-key'),
    'Bag already contained Scope after win',
  );
  tap('Escape');
  tap('Escape');
  await inside(1.25, -2.65);
  await saved();
  await load();
  on(6);
  assert(
    !scope() && g().flags.hideoutBoss && piece('scope-drop') === true,
    'Reload between win and pickup lost drop or gave item',
  );
  pass(
    'Giovanni leaves without giving an item: after a pre-pickup save and Continue the office ball remains and the Bag lacks the Scope',
  );
  checks.before('scope-drop','Continue before the Scope keeps the office drop without a pickup cue');
  await pictureStop('office drop');
  await checks.refused('scope-drop', said`Pick up the ${itemName('Silph Scope')}`);
  await talk(said`Pick up the ${itemName('Silph Scope')}`);
  checks.pickup('scope-drop');
  assert(
    scope() && piece('scope-drop') === false && words().includes('picked up'),
    'Pickup failed',
  );
  await pictureStop('Scope receipt');
  await dismiss();
  await load();
  on(6);
  assert(scope() && piece('scope-drop') === false, 'Collected Scope respawned');
  checks.reloaded('scope-drop');
  tap('KeyE');
  await bag();
  const item = find('item', 'scope');
  assert(
    item?.textContent.includes('×1') &&
      doc().querySelectorAll('[data-fu="item"][data-val="scope"]').length === 1,
    'Duplicate or missing Scope in Bag',
  );
  tap('Escape');
  tap('Escape');
  pass(
    'Only a separate office pickup puts one Silph Scope in the Bag; repeat input and reload do not respawn it',
  );
  await use(-4.2, -4.23, /Enter the lift/);
  on(7);
  await use(2, -1.68, /Select B4F/);
  on(6);
  assert(
    !d().foe && !g().battle && piece('scope-drop') === false && scope(),
    'Re-entry replayed pair, boss or drop',
  );
  // Original Lavender regression next uses the collected item, not a replacement fixture.
}
export async function oldScopeCheck(a) {
  const { stage, d, g, packet, talk, assert, pass } = a;
  // Disposable example from the exact Lavender 02 source: its old poster really granted this
  // Scope. No new flags inserted, and no personally owned save was read or distributed.
  const legacy = structuredClone(legacy02);
  assert(legacy.field.silphScope && !('hideoutBoss' in JSON.parse(legacy.game).flags), 'Not a pre-Celadon Scope packet');
  await stage('02 already-owned Scope · Tower last stair', legacy);
  await talk(/upstairs/);
  assert(
    packet().field.silphScope &&
      d().foe === 'Marowak' &&
      g().battle.enemy.level === 30 &&
      !g().flags.hideoutBoss &&
      !g().flags.liftKey,
    'Legacy owner forced to replay Celadon or granted fictional wins',
  );
  await a.merged?.fresh('Old 02 Scope identifies the Tower spirit','event');
  pass(
    'Legacy Scope holder can identify Marowak immediately; no new boss win or Lift Key was silently credited',
  );
}
