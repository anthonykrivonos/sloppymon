// Targeted midgame fixtures, NEVER a new campaign. The starting party, prior visits and position
// are fixtures. After Continue use DOM buttons, movement keys, the public map, and normal reloads.
// No mutation of the running game, forced battle outcomes, timer overrides for fights, or RNG edits.
import { createGame, createMonster, interact, serialize, typeEffectiveness } from '../src/core/game.js';
import { towerWalkingControl, climbToTowerGhost, approachSummit, focusedTower } from './qa-tower-seven.js';
import { buildings } from '../src/atlas.js';
import { roomFree } from '../src/roomwalk.js';
import { combinedChecks } from './qa-lavender-seams.js';
import { touchInput } from './qa-celadon-touch.mjs';
import { celadonCheck, oldScopeCheck } from './qa-hideout.js';
import { focusedSpinners } from './qa-spinners.js';
import { said, saidAnyCase, placeName, personName, speciesName } from './qa-names.js';
const frame = document.querySelector('iframe'),
  status = document.querySelector('#status'),
  log = document.querySelector('#log'),
  run = document.querySelector('#run');
const K = 'kanto.field.journey.v1',
  hold = new Set(),
  passes = [],
  trace = [],
  inputs = { keys: 0, clicks: 0, loads: 0 },
  w = () => frame.contentWindow,
  doc = () => frame.contentDocument,
  d = () => w().kantoDiagnostics?.(),
  packet = () => JSON.parse(localStorage.getItem(K)),
  g = () => JSON.parse(packet().game),
  pause = (ms) => new Promise((r) => setTimeout(r, ms)),
  vis = (n) => n && !n.closest('[hidden],[inert]') && n.getClientRects().length,
  find = (op, val) =>
    [...doc().querySelectorAll(`[data-fu="${op}"]`)].find(
      (n) => vis(n) && (val == null || n.dataset.val === String(val)),
    ),
  words = () => doc().querySelector('#pk-fullspeech')?.textContent || '',
  who = () => doc().querySelector('#pk-speaker')?.textContent || '',
  house = buildings.find((b) => b.id === 'lavender-home'),
  tower = buildings.find((b) => b.id === 'tower');
const options = new URLSearchParams(location.search), phoneSamples = [], storyChecks = [];
const touch = options.has('touch') ? touchInput({win:w,doc,diag:d,assert,emit(k,r){if (k==='click' && phoneSamples.length<10) phoneSamples.push(r);}}) : null;
const merged = options.has('merged') ? combinedChecks({ w, doc, d, g, packet, assert, hit, activate, until, talk, dismiss, walk, bout, stage, fixture, house }) : null;
let stageName = '',
  frames = 0;
function assert(ok, msg) {
  if (!ok) throw Error(msg);
}
function step() {
  w().kantoQAFrame?.();
  frames++;
}
function key(code, up = false) {
  assert(!touch, 'No keyboard fallback on the phone route');
  w().dispatchEvent(
    new (w().KeyboardEvent)(up ? 'keyup' : 'keydown', {
      code,
      key: code,
      bubbles: true,
      cancelable: true,
    }),
  );
  inputs.keys++;
}
function tap(code) {
  if (!touch) { key(code); key(code, true); }
  else if (code === 'KeyE') hit('interact');
  else if (code === 'KeyM') { hit('start'); hit('open','bag'); hit('pocket','key'); hit('item','map'); hit('open','map'); }
  else if (code === 'Escape') {
    if (vis(doc().querySelector('.pk-talk'))) hit('advance');
    else if (vis(doc().querySelector('.pk-start'))) hit('open','exit');
    else hit('back');
  } else throw Error('Unmapped touch intent ' + code);
  step();
}
function activate(el, op, val) {
  assert(el && !el.disabled, 'Unavailable control ' + op + ':' + (val ?? ''));
  if (touch) touch.tap(el,op,val); else el.click();
  inputs.clicks++;
}
function hit(op, val) {
  const el = touch && op === 'interact' ? doc().querySelector('.pk-thumb-buttons [data-fu=interact]') : find(op,val);
  activate(el,op,val);
}
function snap() {
  const s = d(),
    r = g();
  return {
    stage: stageName,
    room: s?.room,
    floor: s?.floor,
    x: s?.localX,
    z: s?.localZ,
    near: s?.near,
    mode: s?.mode,
    speaker: vis(doc().querySelector('.pk-talk')) ? who() : null,
    speech: vis(doc().querySelector('.pk-talk')) ? words() : null,
    hideout: { pieces: s?.hideoutPieces, scope: !!packet().field.silphScope, ...Object.fromEntries(
      ['cornerGuard','hideoutOpen','keyGuard','liftKey','hideoutPair','hideoutBoss'].map(k=>[k,r.flags[k]])) },
    party: r.party.map((m) => [m.species, m.level]),
    potions: r.bag.potions,
    flags: Object.fromEntries(
      ['jessie', 'flute', 'towerSpirit', 'towerRockets', 'fujiHome', 'snorlax', 'snorlax12'].map(
        (k) => [k, r.flags[k]],
      ),
    ),
    opponent: r.battle?.opponentId || null,
    foe: r.battle?.enemy.species || null,
    level: r.battle?.enemy.level || null,
  };
}
function show(s) {
  status.textContent = s;
}
function pass(s) {
  passes.push(s);
  trace.push({ check: s, ...snap() });
  show(s);
  log.textContent = passes.join('\n');
}
async function until(fn, label, ms = 45000) {
  const t = performance.now();
  while (!fn()) {
    if (performance.now() - t > ms) throw Error('Timed out: ' + label);
    step();
    await pause(14);
  }
}
async function unload() {
  if (d()) {
    frame.src = 'about:blank';
    await until(() => !d(), 'unload');
  }
}
async function load() {
  await unload();
  inputs.loads++;
  frame.src = '/test.html?run=' + inputs.loads;
  await until(() => d()?.mode === 'title' && d().frames > 1, 'title', 120000);
  touch?.observe();
  hit('continue');
  await until(() => d()?.playing, 'continue');
  for (let i = 0; i < 5; i++) step();
}
function fixture({ room = null, floor = 1, pos, player, flags = {}, field = {} } = {}) {
  const h = createGame();
  interact(h, 'mart');
  interact(h, 'oak');
  h.party = [createMonster('Blastoise', 65)];
  h.dex.seen.push('Blastoise');
  h.dex.caught.push('Blastoise');
  Object.assign(h.flags, flags);
  Object.assign(h.player, player || { x: house.door.x, z: house.door.z + 0.38 });
  return {
    game: serialize(h),
    field,
    visited: ['pallet', 'lavender', 'celadon'],
    room,
    floor,
    roomPos: pos || { x: 0, z: 3 },
    facing: Math.PI,
    day: 412,
    playTime: 2400,
  };
}
async function stage(name, p, asLegacy = false) {
  stageName = name;
  await unload();
  if (asLegacy) {
    const h = JSON.parse(p.game);
    for (const k of ['towerSpirit', 'towerRockets', 'fujiHome', 'snorlax12','hideoutOpen','cornerGuard','keyGuard','liftKey','hideoutPair','hideoutBoss']) delete h.flags[k];
    p.game = JSON.stringify(h);
  }
  localStorage.removeItem(K + '.previous');
  localStorage.setItem(K, JSON.stringify(p));
  localStorage.setItem('kanto.field.preferences.v1', JSON.stringify({ mute: true, reduced: !(options.has('spinners') && options.get('motion')==='normal') }));
  localStorage.setItem('kanto.yellow.text-speed', 'instant');
  localStorage.setItem('kanto.yellow.enhanced-events', merged ? 'on' : 'off');
  await load();
}
async function talk(label) {
  await until(
    () => {
      const n = doc().querySelector('.fu-prompt');
      return vis(n) && label.test(n.textContent);
    },
    'field prompt ' + label,
    9000,
  );
  tap('KeyE');
}
async function dismiss() {
  for (let i = 0; i < 10 && vis(doc().querySelector('.pk-talk')); i++) {
    hit('advance');
    step();
  }
  assert(!vis(doc().querySelector('.pk-talk')), 'Could not dismiss speech');
}
async function walk(x, z, tol = 0.26) {
  const before = [d().localX, d().localZ];
  let still = 0, previousPaint = -1,
    prev = ''; 
  const set = (k, v) => {
    if (v) {
      hold.add(k);
      key(k);
    } else if (hold.delete(k)) key(k, true);
  };
  try {
    for (let i = 0; i < 800; i++) {
      let s = d();
      // The embedded browser can suspend a hidden child after Continue. An undrawn tick is
      // not a blocked step. Release both thumbs while waiting, then make a new contact.
      if (doc().hidden || s.frames === previousPaint) {
        touch?.move(0,0,false);
        await until(() => !doc().hidden && d().frames !== previousPaint, 'visible walking frame', 90000);
        s=d();
      }
      previousPaint = s.frames;
      if(s.spinner?.active)return 'spinner-start'; // release all held inputs; ride helper observes the transit
      if(s.room==='tower' && (s.foe||vis(doc().querySelector('.pk-talk')))){
        touch?.move(0,0,true);for(const k of hold)key(k,true);hold.clear();
        if(await towerWalkingControl(playerActions))return 'tower-stop';
        s=d(); still=0;
      }
      const dx = x - s.localX,
        dz = z - s.localZ;
      assert(s.mode !== 'battle', 'Unexpected wild encounter during measured walk');
      if (Math.hypot(dx, dz) < tol) return;
      const now = s.localX + ',' + s.localZ;
      still = now === prev ? still + 1 : 0;
      prev = now;
      if (still > 18) throw Error(`Blocked walking (${before}) → (${x},${z}); at ${now}`);
      if (touch) {
        let sx=Math.abs(dx)>.14?Math.sign(dx):0, sz=Math.abs(dz)>.14?Math.sign(dz):0;
        if (!sx&&!sz) {if(Math.abs(dx)>Math.abs(dz))sx=Math.sign(dx);else sz=Math.sign(dz);}
        touch.move(sx,sz,!!s.room);
      } else {
        set('ShiftLeft', true); set('KeyW', dz < -0.14); set('KeyS', dz > 0.14);
        set('KeyA', dx < -0.14); set('KeyD', dx > 0.14);
      }
      step();
      if (i % 8 === 0) await pause(0);
    }
    throw Error('Walk too long');
  } finally {
    touch?.move(0,0,false);
    for (const k of hold) key(k, true);
    hold.clear();
  }
}
// Search the published read-only room plan, then walk to its corners; never assign a coordinate.
async function inside(x, z) {
  const s = d(),
    plan = s.roomPlan,
    cell = 0.25,
    st = [Math.round(s.localX / cell), Math.round(s.localZ / cell)];
  let route = null;
  for (const margin of [0.31, 0.19, 0.06, 0]) {
    const prev = new Map([[st.join(), null]]),
      q = [st];
    let best = null,
      m = 1e6;
    for (let i = 0; i < q.length; i++) {
      const [a, b] = q[i],
        d0 = Math.hypot(a * cell - x, b * cell - z);
      if (d0 < m) {
        best = [a, b];
        m = d0;
      }
      for (const [da, db] of [
        [0, -1],
        [1, 0],
        [-1, 0],
        [0, 1],
      ]) {
        const n = [a + da, b + db],
          xx = n[0] * cell,
          zz = n[1] * cell;
        if (prev.has(n.join())) continue;
        let clear = roomFree(plan, xx, zz);
        for (let j = 0; clear && margin && j < 8; j++)
          clear = roomFree(
            plan,
            xx + margin * Math.cos((j * Math.PI) / 4),
            zz + margin * Math.sin((j * Math.PI) / 4),
          );
        if (clear) {
          prev.set(n.join(), [a, b]);
          q.push(n);
        }
      }
    }
    if (m > 0.52) continue;
    const path = [];
    for (let n = best; n; n = prev.get(n.join())) path.unshift(n);
    route = path.filter(
      (n, i) =>
        i > 0 &&
        (i === path.length - 1 ||
          (path[i - 1][0] !== path[i + 1][0] && path[i - 1][1] !== path[i + 1][1])),
    );
    break;
  }
  assert(route, 'No path inside to ' + x + ':' + z);
  for (const [a, b] of route) if(await walk(a * cell, b * cell)==='tower-stop')return;
}
async function travel(town) {
  tap('KeyM');
  const sel = doc().querySelector('#fu-destinations');
  assert(vis(sel), 'Map picker missing');
  if (touch) {hit('town',town);assert(doc().querySelector('#fu-destinations').value===town,'Town Map did not select the tapped destination');}
  else {sel.value = town; sel.dispatchEvent(new (w().Event)('change', { bubbles: true }));}
  hit('travel', town);
  step();
}
async function bag() {
  hit('start');
  hit('open', 'bag');
  hit('pocket', 'key');
}
async function play() {
  await bag();
  hit('item', 'flute');
  hit('play-flute');
  step();
}
async function move() {
  await until(() => find('fight') && !find('fight').disabled, 'move choices');
  hit('fight');
  const state=g(), hero=state.party[state.battle.active], foe=state.battle.enemy;
  const use=hero.moves.findIndex(m=>m.pp && m.power && typeEffectiveness(m.type,foe)>0);
  hit('move', use>=0 ? use : Math.max(0,hero.moves.findIndex(m=>m.pp)) );
  step();
  await until(() => !d()?.foe || (find('fight') && !find('fight').disabled), 'turn result');
}
async function bout() {
  for (let i = 0; i < 12 && g().battle; i++) await move();
  await until(() => d().mode !== 'battle' && vis(doc().querySelector('.pk-talk')), 'battle report');
  await dismiss();
}
const playerActions = {stage,fixture,packet,g,d,doc,w,talk,walk,inside,travel,bout,move,load,bag,hit,find,tap,words,who,activate,dismiss,assert,pass,merged,storyChecks,step,until};
async function fieldStory() {
  await celadonCheck(playerActions);
  await travel('lavender');
  show('Visit the home before the rescue');
  for (const p of [
    [216, -1.55],
    [225.5, -1.55],
    [225.5, -2.35],
  ])
    await walk(...p);
  await talk(said`Enter ${placeName('Volunteer SloppyMon House')}`);
  assert(d().room === 'lavender-home', 'Did not enter house');
  await inside(0, -0.8);
  await talk(said`${personName('Volunteer')}`);
  assert(
    who() === personName('Volunteer') && words().includes(placeName('SloppyMon Tower')) && !g().flags.flute,
    'Early home awarded item or wrong speaker',
  );
  pass('Early home: volunteer directs the player to the Tower; no Fuji or Flute');
  await dismiss();
  await inside(0, 4.65);
  await talk(/Step outside/);
  for (const p of [
    [225.5, -1.48],
    [220.0, -1.48],
    [220.0, -16.4],
    [225, -16.4],
  ])
    await walk(...p);
  await talk(said`Enter ${placeName('SloppyMon Tower')}`);
  await climbToTowerGhost(playerActions);
  assert(
    g().battle?.opponentId === 'tower-spirit' && g().battle.enemy.level === 30,
    'Missing Lv30 spirit',
  );
  pass('Scope at the last stair reveals a level 30 Marowak');
  await merged?.fresh('Tower spirit','event');
  await load();
  merged?.resumed('Tower spirit');
  assert(d().foe === 'Marowak', 'Spirit lost on Continue');
  hit('bbag');
  hit('ball');
  await until(() => find('fight') && !find('fight').disabled, 'failed ghost capture');
  assert(
    g().battle?.enemy.species === 'Marowak' && !g().dex.caught.includes('Marowak'),
    'Caught the ghost',
  );
  await bout();
  assert(g().flags.towerSpirit && !g().flags.flute, 'Spirit win alone awarded Flute');
  await approachSummit(playerActions);
  assert(g().battle?.opponentId === 'tower-rockets', 'No Rocket challenge');
  await merged?.fresh('Summit Rocket pair','rocket','MUSIC_MEET_JESSIE_JAMES','bgm');
  await move();
  await load();
  merged?.resumed('Summit Rocket pair','MUSIC_MEET_JESSIE_JAMES','bgm');
  assert(g().battle?.enemy.species === 'Arbok', 'Resume inside Rocket battle');
  await bout();
  assert(
    g().flags.towerRockets && !g().flags.flute && !g().flags.fujiHome,
    'Rocket victory handed over item or moved Fuji',
  );
  merged?.noReceipt('Tower Rocket victory has neither key nor key-item cue');
  pass('Won the separate three-member Rocket battle; still no rescue or item');
  await inside(0, -1.65);
  await talk(said`${personName('Mr. Fuji')}`);
  assert(who() === personName('Mr. Fuji') && d().room === 'tower', 'Wrong summit speaker');
  pass('Mr. Fuji asks to go home; no gift in the Tower');
  await load();
  assert(
    d().room === 'tower' && !g().flags.fujiHome,
    'Interrupted conversation should be repeatable',
  );
  await inside(0,-1.65);
  await talk(said`${personName('Mr. Fuji')}`);
  await dismiss();
  assert(
    d().room === 'lavender-home' && g().flags.fujiHome && !g().flags.flute,
    'No atomic rescue and home transfer',
  );
  await load();
  assert(d().room === 'lavender-home' && !g().flags.flute, 'Continue lost pending gift');
  pass('Escort saved at the house before any gift; Continue returns there');
  merged?.homeAnchor();
  await inside(1.65, -1.5);
  if (merged) await merged.refuseGift();
  await talk(said`${personName('Mr. Fuji')}`);
  merged?.handed();
  assert(
    who() === personName('Mr. Fuji') && g().flags.flute && g().bag.potions === 3,
    'Wrong donor, item or Potion reward',
  );
  pass('Separate home conversation with Mr. Fuji awards the Sloppy Flute, not Potions');
  await load();
  await talk(said`${personName('Mr. Fuji')}`);
  assert(!words().includes('Take this') && g().bag.potions === 3, 'Second gift');
  merged?.repeat();
  await dismiss();
  await bag();
  assert(find('item', 'flute')?.textContent.includes('×1'), 'Key item count');
  hit('item', 'flute');
  hit('play-flute');
  step();
  assert(!g().battle && words().includes('Nothing stirs'), 'Remote indoor use woke Snorlax');
  merged?.silentUse();
  await dismiss();
  pass(
    'Reload and repeat give nothing; Bag shows exactly one Flute and indoor Use has no encounter',
  );
  await inside(0, 4.65);
  await talk(/Step outside/);
  show('Walk south to the Route 12 sleeper');
  for (const p of [
    [225.5, -1.48],
    [216, -1.48],
    [215, 7],
    [213.6, 10.6],
    [212.2, 14.2],
    [210.8, 17.8],
    [209.4, 21.4],
    [208, 25],
    [208.75, 28.5],
    [209.5, 32],
    [210.25, 35.5],
    [211, 39],
    [205.5, 44.1],
    [201.5, 47.85],
  ])
    await walk(...p);
  await talk(saidAnyCase`sleeping ${speciesName('Snorlax')}`);
  assert(!g().battle && words().includes('Bag'), 'Inspection should not start a battle');
  await dismiss();
  await play();
  assert(
    g().battle?.opponentId === 'snorlax-route12' && g().battle?.enemy.level === 30,
    'No Route 12 static encounter',
  );
  await merged?.fresh('Route 12 wake','event','SFX_FLUTE');
  await load();
  merged?.resumed('Route 12 wake','SFX_FLUTE');
  pass(
    'Route 12: inspect leaves it sleeping; Bag → Sloppy Flute → Use starts a Lv.30 encounter; reload resumes it',
  );
  await bout();
  assert(g().flags.snorlax12 && !g().flags.snorlax && g().flags.flute, 'Cleared the wrong road');
  await play();
  assert(!g().battle && words().includes('Nothing stirs'), 'Retired sleeper repeated');
  await dismiss();
  pass('Route 12 stays cleared and the Flute is kept; the separate Route 16 flag is untouched');
  if (merged) await merged.cross('snorlax-route12');
}
async function legacy() {
  await stage(
    'legacy Rocket flag only',
    fixture({
      room: 'lavender-home',
      pos: { x: 0, z: -0.8 },
      flags: { jessie: true },
      field: { thankedFuji: true, towerQuiet: true },
    }),
    true,
  );
  await talk(said`${personName('Volunteer')}`);
  assert(
    !g().flags.flute && !g().flags.fujiHome && g().flags.towerSpirit,
    'Legacy status invented a gift or erased settled spirit',
  );
  await dismiss();
  await load();
  assert(!g().flags.flute && !g().flags.towerRockets, 'Loading old Rocket win awarded the key');
  pass('Legacy Rocket win and old garden thank-you do not award the Flute on two loads');
  await stage(
    'legacy owner and cleared Route 16',
    fixture({ player: { x: 40.1, z: 1.6 }, flags: { flute: true, snorlax: true, jessie: true } }),
    true,
  );
  await play();
  assert(
    !g().battle && g().flags.snorlax && g().flags.flute,
    'Recreated the cleared Route 16 sleeper',
  );
  await dismiss();
  await load();
  assert(
    g().flags.snorlax && !g().flags.snorlax12 && g().flags.flute,
    'Lost legacy clearance or item',
  );
  pass('Legacy owner keeps the Flute; old Route 16 clearance never resurrects that Snorlax');
  await stage(
    'legacy owner, uncleared Route 16',
    fixture({ player: { x: 40.1, z: 1.6 }, flags: { flute: true, jessie: true } }),
    true,
  );
  await talk(saidAnyCase`sleeping ${speciesName('Snorlax')}`);
  assert(!g().battle, 'Interaction woke a legacy sleeper');
  await dismiss();
  await play();
  assert(
    g().battle?.opponentId === 'snorlax' && g().battle.enemy.level === 30,
    'Old owner could not use the Flute without replaying rescue',
  );
  await merged?.fresh('Route 16 wake','event','SFX_FLUTE');
  hit('run');
  await until(() => d().mode !== 'battle' && vis(doc().querySelector('.pk-talk')), 'retreat');
  await dismiss();
  await load();
  assert(g().flags.snorlax && !g().flags.snorlax12 && g().flags.flute, 'Wrong flee flag');
  if (merged) await merged.cross('snorlax');
  pass(
    'Legacy owner with Route 16 still asleep can use the key immediately; fleeing clears only that site',
  );
}
run.onclick = async () => {
  run.disabled = true;
  passes.length = 0;
  trace.length = 0;
  storyChecks.length=0; phoneSamples.length=0;
  if (merged) merged.checks.length = 0;
  let result = 'pass',
    error = '';
  try {
    assert(
      location.hostname === '127.0.0.1' && Number(location.port) >= 48000,
      'Private origin required',
    );
    if(options.has('spinners')) await focusedSpinners(playerActions);
    else if(options.has('tower7')) await focusedTower(playerActions);
    else {await fieldStory();await legacy();await oldScopeCheck(playerActions);if(merged)await merged.extra();}
    if (touch) assert(!inputs.keys && !touch.counts.observedKeydowns && touch.counts.tap>0 && touch.counts.stickEngagements>0, 'Not a touch-only route');
  } catch (e) {
    result = 'fail';
    error = String(e.stack || e);
    try {
      trace.push({ failure: true, ...snap() });
    } catch {}
  } finally {
    const report = {
      result,
      error,
      origin: location.origin,
      userAgent: navigator.userAgent,
      viewport: [frame.clientWidth, frame.clientHeight],
      inputs,
      checks: passes.length,
      mergedChecks: merged?.checks || [],
      celadonChecks: storyChecks,
      ...(touch && {touch:{...touch.counts,firstHitTests:phoneSamples}}),
      appSha256: [...new Uint8Array(await crypto.subtle.digest('SHA-256', await (await fetch('/app.js')).arrayBuffer()))].map(b=>b.toString(16).padStart(2,'0')).join(''),
      passes,
      trace,
      fixtureNote: options.has('spinners') ? 'Focused spinner route: prior guard and poster only; no Lift Key, Scope or boss progress at start. Not a campaign.' : options.has('tower7') ? 'Focused Tower: supplied Scope and injured party; no starting Tower milestones. Separate staged 03 save checks, not a campaign.' :
        'Registered level-65 Blastoise, known Celadon and Lavender. One continuous route from an unearned Scope through the hideout, manual office pickup, Tower rescue and the cleared Route 12 sleeper, plus independent legacy fixtures. Not an eight-badge or fresh-save campaign.',
    };
    window.lavenderQA = report;
    await fetch('/evidence', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
    });
    show(result === 'pass' ? `PASS · ${passes.length} groups + ${merged?.checks.length || 0} integration checks` : 'FAIL · ' + error.split('\n')[0]);
    if (error) log.textContent += '\n' + error;
    run.disabled = false;
  }
};
