// Observations for the complete combined build. No item, position, battle or win setters.
export function hideoutChecks(a) {
  const {w,d,doc,packet,g,stage,words,talk,dismiss,assert,merged,storyChecks} = a;
  const count = (id,lane='event') => d().music.recent.filter(c=>c.lane===lane && c.id===id).length;
  const check = (name, ok, details={}) => {assert(ok,name+': '+JSON.stringify(details));storyChecks.push({name,...details});};
  const own = part => part==='key-drop' ? !!g().flags.liftKey : !!packet().field.silphScope;
  const mesh = part => d().hideoutPieces?.[part];
  const state = part => ({piece:part,onFloor:mesh(part),owned:own(part),floor:d().floor,key:!!g().flags.liftKey,scope:!!packet().field.silphScope});
  const visitedMusic = new Set();
  function floor(n) {
    if (g().battle || visitedMusic.has(n)) return;
    const expected=n===1?'MUSIC_GAME_CORNER':'MUSIC_DUNGEON1'; a.step();
    check('Map cue at actual Game Corner internal floor '+n,d().music.base===expected,{floor:n,cue:d().music.base});visitedMusic.add(n);
  }
  function encounter(label,kind,cue) {
    const id=g().battle.opponentId;
    check(label+' uses its own trainer ID and ordinary fight bed',d().music.base==='MUSIC_TRAINER_BATTLE' && !g().badges.length,{id,first:g().battle.enemy.species,bed:d().music.base});
    if(merged){if(d().floor===6) check('East office in '+label+' entry',/B4F.*east office/i.test(doc().querySelector('#be-place')?.textContent),{label:doc().querySelector('#be-place')?.textContent});merged.fresh(label,kind,cue,'bgm');}
  }
  function before(part,label) {const st=state(part);check(label,st.onFloor===true && st.owned===false && !count('SFX_GET_ITEM_1') && !count('SFX_GET_KEY_ITEM'),st);}
  async function refused(part,re) {
    if(!merged) return;
    const K='kanto.field.journey.v1', stored=[localStorage.getItem(K),localStorage.getItem(K+'.previous')], proto=w().Storage.prototype, set=proto.setItem; let failed=0;
    try {proto.setItem=function(k,v){if(k===K){failed++;throw new (w().DOMException)('Disposable test quota','QuotaExceededError');}return set.call(this,k,v);}; await talk(re);
      const st=state(part),same=stored[0]===localStorage.getItem(K)&&stored[1]===localStorage.getItem(K+'.previous');
      check('Refused save preserves both slots and '+part,failed>0 && same && st.onFloor && !st.owned && !count('SFX_GET_ITEM_1') && /could not be saved/i.test(words()),{...st,failed,sameSlots:same,foundCues:count('SFX_GET_ITEM_1')});
    }finally{proto.setItem=set;} await dismiss();
  }
  function pickup(part){const st=state(part);check('Only accepted floor pickup queues one found-item cue: '+part,st.owned && !st.onFloor && count('SFX_GET_ITEM_1')===1&&!count('SFX_GET_KEY_ITEM'),{...st,foundCues:count('SFX_GET_ITEM_1'),giftCues:count('SFX_GET_KEY_ITEM')});}
  function reloaded(part){const st=state(part);check('Continue keeps ownership and removes the real mesh without a repeated cue: '+part,st.owned && st.onFloor===false&&!count('SFX_GET_ITEM_1')&&!count('SFX_GET_KEY_ITEM'),st);}
  return {floor,encounter,before,refused,pickup,reloaded,check};
}
