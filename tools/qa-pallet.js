// Browser player inputs, no state assignments or warps. A dedicated outcome replay can
// fix the battle rolls during the synchronous move command; the general smoke test does not.
import { said, saidAnyCase, term, speciesName, personName, moveName } from './qa-names.js';
export async function playPalletOpening(api, requested = null) {
  const lose = requested === 'loss', integrated = new URLSearchParams(location.search).has('entry-check');
  const {
    doc,
    diag,
    w,
    walk,
    walkInRoom,
    e,
    openGame,
    click,
    tap,
    until,
    find,
    assert,
    pass,
    close,
    key,
    down,
  } = api;
  const save = () => JSON.parse(JSON.parse(localStorage.getItem(key)).game);
  // Oak's scene is the game's own text window (src/interface.js, scene): its line, and its ▼
  // once the cut on screen has been played.
  const scene = () => doc().querySelector('.pk-talk.pk-scene:not([hidden])');
  const sceneNext = () => scene().querySelector('.pk-more');
  const hold = async (key, test, message) => {
    down(key);
    try {
      await until(test, message, 25000);
    } finally {
      down(key, 'keyup');
    }
  };
  const reload = async () => {
    await openGame();
    click('continue');
    await until(() => diag()?.playing, 'Continue a Pallet checkpoint');
  };
  const say = () => doc().querySelector('#pk-fullspeech').textContent;
  const verify = (ok, msg) => {
    assert(ok, msg);
    pass(msg);
  };
  await until(() => diag().room === 'home' && !diag().following, 'Render the empty bedroom party');
  verify(
    diag().room === 'home' && diag().floor === 2 && !diag().party.length && !diag().following,
    'Bedroom 2F: no partner and no follower',
  );
  await reload();
  verify(
    diag().floor === 2 && save().flags.pallet === 'grass',
    'Continue before receiving any SloppyMon',
  );
  tap('KeyT');
  verify(
    doc().body.innerText.includes(`No ${term('sloppymon')} are traveling with you yet`),
    'Empty party is safe to open',
  );
  close();
  await walkInRoom({ x: -2.3, z: -2.2 }, 1.1);
  await e(/Use the PC/);
  verify(save().bag.potions === 1, 'Optional PC Potion collected once');
  close();
  await walkInRoom({ x: 4.15, z: -0.5 }, 1);
  await e(/downstairs/);
  verify(diag().floor === 1, 'Walked downstairs');
  await walkInRoom({ x: 0, z: 4.74 }, 1);
  await e(/outside/);
  await walk(0, 95);
  await walk(0, 80);
  await hold('KeyW', () => !!scene(), 'Cross the northern grass');
  verify(
    save().flags.pallet === 'catch' &&
      !diag().party.length &&
      scene().querySelector('h2').textContent.includes('Oak'),
    'Oak intervenes at the north grass; the player owns no Pikachu',
  );
  await reload();
  await until(() => !!scene(), 'Capture checkpoint after reload');
  // Each cut answers only when it has been played. A press before that does nothing.
  const cutPlayed = () => !!scene() && !sceneNext().hidden;
  sceneNext().click();
  verify(
    [...scene().querySelectorAll('button')].every((b) => b.closest('[hidden]')) &&
      !scene().querySelector('#pk-fullspeech').textContent.includes('catches it'),
    'Oak’s warning has no control while it plays and cannot be left early',
  );
  await until(cutPlayed, 'Oak’s warning plays in full');
  sceneNext().click();
  verify(
    scene().querySelector('#pk-fullspeech').textContent.includes('catches it'),
    'Oak catches Pikachu, not the player',
  );
  sceneNext().click();
  verify(!!scene() && save().flags.pallet === 'catch', 'The catch cannot be left early');
  await until(cutPlayed, 'Oak’s catch plays in full');
  sceneNext().click();
  verify(
    diag().room === 'oak-lab' && save().flags.pallet === 'table' && !diag().party.length,
    'Escort to the laboratory with the starter still unclaimed',
  );
  close();
  await reload();
  assert(diag().room === 'oak-lab', 'Lab checkpoint');
  await walkInRoom({ x: 2.9, z: -1.48 }, 0.92);
  await e(said`Take the ${term('ball')}`);
  verify(
    save().flags.pallet === 'gift' && !diag().party.length && say().includes(speciesName('Eevee')),
    'Blue takes the table ball containing Eevee; no premature starter',
  );
  close();
  await reload();
  await walkInRoom({ x: 0.3, z: -1.6 }, 1);
  await e(said`Talk to ${personName('Professor Oak')}`);
  let g = save();
  verify(
    g.party.length === 1 &&
      g.party[0].species === 'Pikachu' &&
      g.party[0].level === 5 &&
      !diag().following,
    'Oak gives Pikachu Lv. 5; it is not following before the duel',
  );
  close();
  await walk(0, 0.1);
  await hold('KeyS', () => diag().mode === 'battle', 'Step towards the lab exit');
  verify(
    diag().room === 'oak-lab' && diag().foe === 'Eevee' && save().battle.enemy.level === 5,
    'Leaving starts Blue’s mandatory Lv. 5 Eevee battle inside the lab',
  );
  if (integrated) {
    const slate = doc().querySelector('.be-plane');
    // The entrance always moves and leaves by itself. It has no control.
    verify(
      saidAnyCase`${personName('Blue')}`.test(slate?.querySelector('#be-name')?.textContent) &&
        slate.dataset.phase === 'enter' &&
        slate.querySelectorAll('button').length === 0,
      'Fresh lab battle: one labeled, moving entrance with no control',
    );
    verify(diag().music.recent.some(c => c.id === 'MUSIC_MEET_RIVAL'), 'Live rival meeting cue is attached to the new duel');
    tap('Escape');
    verify(!!doc().querySelector('.be-plane'), 'The entrance cannot be left early');
    await until(() => !doc().querySelector('.be-plane'), 'The entrance leaves by itself', 8000);
    verify(save().battle.turn === 0, 'The battle begins after the entrance, without advancing turn zero');
  }
  await reload();
  if (integrated) verify(!doc().querySelector('.be-plane') && save().battle.turn === 0, 'Continue does not replay the saved turn-zero entrance');
  verify(
    diag().mode === 'battle' && diag().room === 'oak-lab' && diag().foe === 'Eevee',
    'Continue a live lab battle',
  );
  let turns = 0, landed = false;
  const samples = [], sample = () => {
    const line = doc().querySelector('.pk-bannounce')?.textContent;
    const hp = +doc().querySelector('.pk-plate.foe [role=meter]')?.getAttribute('aria-valuenow');
    if (line && (line !== samples.at(-1)?.line || hp !== samples.at(-1)?.hp)) samples.push({line,hp});
  };
  const observer = integrated && new (w().MutationObserver)(sample);
  if (observer) observer.observe(doc().querySelector('#interface'), {subtree:true,childList:true,attributes:true,attributeFilter:['aria-valuenow']});
  while (diag().mode === 'battle') {
    await until(
      () => diag().mode !== 'battle' || find('fight'),
      'Wait for the battle command menu',
    );
    if (diag().mode !== 'battle') break;
    click('fight');
    const move = [...doc().querySelectorAll('button[data-fu=move]')].find((b) =>
      new RegExp(lose ? 'Growl' : 'Thunder Shock', 'i').test(b.textContent),
    );
    assert(move && !move.disabled, 'A legal opening move is available');
    const rng = w().Math.random;
    try {
      if (requested === 'win' || requested === 'loss') w().Math.random = () => 0.35;
      move.click();
    } finally {
      w().Math.random = rng;
    }
    await until(() => diag().mode !== 'battle' || find('fight'), 'The turn resolves');
    if (integrated) {
      verify(!doc().querySelector('.be-plane'), 'No entrance on turn ' + (turns + 1));
      for (let i = 1; i < samples.length; i++) if (saidAnyCase`^${speciesName('Pikachu')} used ${moveName('Thunder Shock')}\.$`.test(samples[i-1].line) && samples[i].hp < samples[i-1].hp) landed = true;
    }
    if (++turns > 33) throw Error('No decision in 33 player turns');
  }
  if (observer) {
    observer.disconnect();
    verify(diag().music.recent.some(c => c.id === 'YELLOW_RIVAL_ALTERNATE_START'), 'Blue’s departure uses its own cue when the actual lab cast changes');
    verify(landed, 'Named Thunder Shock was declared before the opposing HP plate fell at its actual hit');
    await fetch('/shots/lab-impact.txt', {method:'PUT',body:JSON.stringify(samples)});
  }
  g = save();
  verify(
    g.flags.pallet === 'walking' &&
      (!requested || g.flags.blue === !lose) &&
      g.party.length === 1 &&
      g.party[0].hp > 0 &&
      diag().room === 'oak-lab',
    `Lab ${g.flags.blue ? 'win' : 'loss'} progresses without blackout or duplicate partner (${turns} turns)`,
  );
  await reload();
  await until(() => diag().following, 'Pikachu visible in the lab');
  verify(
    diag().following && save().flags.pallet === 'walking',
    'Pikachu follows after the duel; reload does not replay it',
  );
  await walkInRoom({ x: 0, z: 4.74 }, 1);
  await e(/outside/);
  verify(
    diag().mode === 'field' && diag().location === 'Pallet Town',
    'The lab exit opens on Pallet Town',
  );
  await walk(0, 108);
  await walk(0, 99);
}
export async function deliverPalletParcel({ walk, walkInRoom, e, diag, close, tap, click }) {
  await walk(0, 107.8);
  await walk(10, 107.8);
  await e(/Enter .*Laboratory/);
  await walkInRoom({ x: 0.3, z: -1.6 }, 1);
  await e(said`Talk to ${personName('Professor Oak')}`);
  if (!diag().dex || diag().parcel) throw Error('Parcel not delivered inside the lab');
  close();
  await walkInRoom({ x: 0, z: 4.74 }, 1);
  await e(/outside/);
  tap('KeyM');
  click('travel', 'pallet');
}
