// Additional combined-build checks only, never imported into the game. The two extra legacy/
// outside-Rocket starting packets below are fixtures. After Continue the real UI/rules run.
import { createMonster, serialize } from '../src/core/game.js';
import { fieldFlute } from '../src/lavender.js';
import { sleepers } from '../src/core/lavender-sites.js';
export function combinedChecks({ w, doc, d, g, packet, assert, hit, activate, until, talk, dismiss, walk, bout, stage, fixture, house }) {
  const checks = [];
  const num = (id, lane = 'event') => d().music.recent.filter(e => e.lane === lane && e.id === id).length;
  const read = (name, ok, details = {}) => { assert(ok, name + ': ' + JSON.stringify(details)); checks.push({name,...details}); };
  async function fresh(label, kind, cue, lane = 'event') {
    const dlg = doc().querySelector('dialog.be-plane[open]'), hold = dlg?.querySelector('.be-hold');
    const details = {kind:dlg?.dataset.kind, actor:dlg?.querySelector('#be-name')?.textContent, place:dlg?.querySelector('#be-place')?.textContent,
      hp:g().battle.enemy.hp,turn:g().battle.turn, panel:hold?.getBoundingClientRect().height, buttons:dlg?.querySelectorAll('button').length, cue:cue || null, count:cue ? num(cue,lane) : null};
    // The entrance always moves and leaves by itself. Its one control holds the text.
    read(label + ': actual fresh entrance', dlg?.dataset.kind===kind && dlg?.dataset.phase==='enter' && details.buttons===1 && details.panel>=44 && (!cue || details.count===1), details);
    await until(() => !doc().querySelector('.be-plane'), label + ': entrance leaves by itself');
    assert(g().battle.turn===details.turn, 'The entrance advanced the turn');
  }
  function resumed(label, cue, lane='event') {
    read(label + ': Continue does not replay entrance or cue', !!g().battle && !doc().querySelector('dialog.be-plane') && (!cue || !num(cue,lane)), {opponent:g().battle?.opponentId, turn:g().battle?.turn, cue:cue||null, count:cue?num(cue,lane):null});
  }
  function noReceipt(label) {read(label, !num('SFX_GET_KEY_ITEM') && !g().flags.flute,{keyCues:num('SFX_GET_KEY_ITEM'),flute:g().flags.flute});}
  async function refuseGift() {
    const store = w().Storage.prototype, original = store.setItem, K='kanto.field.journey.v1';
    const before=[localStorage.getItem(K),localStorage.getItem(K+'.previous')];let attempted=0;
    try { store.setItem=function(k,v){if(k===K){attempted++;throw new w().DOMException('Private quota fixture','QuotaExceededError');}return original.call(this,k,v);};
      await talk(/Mr. Fuji/);const say=doc().querySelector('#pk-fullspeech').textContent;
      const equal=before[0]===localStorage.getItem(K) && before[1]===localStorage.getItem(K+'.previous');
      read('Refused home save rolls back the item and plays no receipt',attempted>0&&equal&&!g().flags.flute&&!num('SFX_GET_KEY_ITEM')&&/could not be saved/.test(say),{attempted,unchangedSlots:equal,home:g().flags.fujiHome,keyCues:num('SFX_GET_KEY_ITEM')});
    } finally {store.setItem=original;} await dismiss();
  }
  function handed() {read('Successful home retry commits first, then queues exactly one receipt',g().flags.fujiHome&&g().flags.flute&&num('SFX_GET_KEY_ITEM')===1,{keyCues:num('SFX_GET_KEY_ITEM'),location:d().room});}
  function repeat() {read('Repeat after reload has the key but no second receipt',g().flags.flute && !num('SFX_GET_KEY_ITEM'),{keyCues:num('SFX_GET_KEY_ITEM')});}
  function homeAnchor() {const p=packet(),s=g();read('Escort saved both home doorway and indoor position before handing over the key',p.room===house.id && p.floor===1 && s.player.x===house.door.x && Math.abs(s.player.z-house.door.z-.38)<1e-8 && !!p.roomPos && !s.flags.flute,{room:p.room,floor:p.floor,roomPos:p.roomPos,world:{x:s.player.x,z:s.player.z},key:s.flags.flute});}
  function silentUse() {read('Indoor out-of-reach Bag use does not play a wake cue',!num('SFX_POKEFLUTE')&&!g().battle,{wakeCues:num('SFX_POKEFLUTE')});}
  async function cross(id) {const s=sleepers.find(s=>s.id===id),start=[d().x,d().z];await walk(s.x,s.z,.35); const end=[d().x,d().z],delta=Math.hypot(end[0]-start[0],end[1]-start[1]);
    read('Actual walk into the cleared '+id+' footprint',!!g().flags[s.flag] && d().mode==='field' && delta>1 && Math.hypot(end[0]-s.x,end[1]-s.z)<.36,{start,end,metres:delta,site:s.flag});}
  async function extra() {
    await stage('outside Tower: actual shared Rocket battle',fixture({player:{x:56,z:-83.4}}));
    await until(()=>d().near==='jessie','approach overworld Rocket'); await talk(/Jessie|Rocket/i); await fresh('Original Rocket pair','rocket','MUSIC_MEET_JESSIE_JAMES','bgm');await bout();
    noReceipt('Non-Tower Rocket victory does not give the Flute or a key-item cue');read('Shared Rocket flag stays separate from the rescue',g().flags.jessie&&!g().flags.towerRockets&&!g().flags.fujiHome,{jessie:g().flags.jessie,towerRockets:g().flags.towerRockets,fujiHome:g().flags.fujiHome});
    const p=fixture({player:{x:40.1,z:1.6},flags:{flute:true,jessie:true}}), h=JSON.parse(p.game); fieldFlute(h); const foe=createMonster('Snorlax',22);foe.hp-=4;foe.moves[0].pp--;h.battle.enemy=foe;h.battle.turn=2;p.game=serialize(h);
    await stage('legacy in-progress level-22 Route 16 (staged)',p,true);resumed('Legacy level 22', 'SFX_POKEFLUTE');const after=g().battle;
    read('Ongoing legacy encounter retains exact level, HP, PP and turn',after.opponentId==='snorlax' && after.enemy.level===22&&after.turn===2&&after.enemy.hp===foe.hp&&after.enemy.moves[0].pp===foe.moves[0].pp,{level:after.enemy.level,hp:after.enemy.hp,pp:after.enemy.moves[0].pp,turn:after.turn});
    hit('run');await until(()=>!g().battle && d().mode==='field','legacy retreat');read('Settling that legacy battle retires only its existing road',g().flags.flute && g().flags.snorlax && !g().flags.snorlax12,{flute:g().flags.flute,snorlax:g().flags.snorlax,snorlax12:g().flags.snorlax12});
  }
  return {checks,fresh,resumed,noReceipt,refuseGift,handed,repeat,homeAnchor,silentUse,cross,extra};
}
