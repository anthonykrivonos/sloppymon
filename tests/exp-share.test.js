import {expect,test} from 'bun:test';
import {BADGES,createGame,createMonster,serialize,deserialize} from '../src/core/game.js';
import {startBattle,battleAction} from '../src/core/battle.js';
import {expSharePreference} from '../src/ui/exp-share.js';
const make = (n=1) => {
 const g=createGame(); g.badges=[BADGES[0]]; /* one badge vouches for level 12 */ g.party=['Pikachu','Pidgey','Caterpie','Rattata','Golem'].map((s,i)=>createMonster(s,i===4?100:12));
 g.party[3].hp=0;g.box=[createMonster('Gastly',12)];const enemies=Array.from({length:n},()=>createMonster('Pidgey',3));
 startBattle(g, null, enemies, 'route1');return g;
};
const xp=g=>g.party.map(m=>m.xp), kill=(g,settings)=>{g.battle.enemy.hp=1;return battleAction(g,{type:'move',index:g.party[g.battle.active].moves.findIndex(m=>m.power>0)},()=>.25,settings)};
test('missing preference and explicit On pay the one that fought in full and the bench half, never another award',()=>{
 const g=make(),on=structuredClone(g),a=kill(g),b=kill(on,{expShare:true});expect(a.outcome).toBe('won');expect(b).toEqual(a);expect(on).toEqual(g);
 // a wild level 3 to a level 12: (14 + 1.9 x 3) x (7/16)^2 = 3.77, so 4, and half of it, 2
 const base=(14+1.9*3)*((3+4)/(12+4))**2;expect(xp(g)).toEqual([4,2,2,0,0]);expect([Math.round(base),Math.round(base*.5)]).toEqual([4,2]);expect(g.box[0].xp).toBe(0);
 const held=xp(g);battleAction(g,{type:'move',index:0},()=>.25,{expShare:true});expect(xp(g)).toEqual(held);
});
test('Off still pays switched-in participants and not spectators; eligibility resets per opponent',()=>{
 const g=make(2); battleAction(g,{type:'switch',index:1},()=>.25,{expShare:false});expect(g.battle.participants).toEqual([0,1]);
 kill(g,{expShare:false});const first=xp(g);expect(first[0]).toBeGreaterThan(0);expect(first[1]).toBe(first[0]);expect(first.slice(2)).toEqual([0,0,0]);expect(g.battle.participants).toEqual([1]);
 kill(g,{expShare:false});expect(xp(g)).toEqual([first[0],2*first[1],0,0,0]);expect(g.box[0].xp).toBe(0);
});
test('Off then On changes only subsequent awards, not existing XP, HP or earlier levels',()=>{
 const g=make(2); kill(g,{expShare:false});const paid=xp(g);expect(paid.slice(1)).toEqual([0,0,0,0]);kill(g,{expShare:true});expect(g.party[0].xp).toBe(paid[0]*2);expect(g.party[1].xp).toBeGreaterThan(0);expect(g.party[3].xp).toBe(0);
});
test('Off suppresses a benched evolution; On still uses the ordinary level-and-evolution path',()=>{
 const g=make();g.party[2]=createMonster('Caterpie',6);g.party[2].xp=g.party[2].xpNext-1;const on=structuredClone(g);kill(g,{expShare:false});kill(on,{expShare:true});expect(g.party[2].species).toBe('Caterpie');expect(g.party[2].level).toBe(6);expect(on.party[2].species).toBe('Metapod');
});
test('XP sharing toggle defaults On, persists Off/On independently of the journey, survives storage refusal for this session',()=>{
 const g=make();const raw=serialize(g),store=new Map(),storage=()=>({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)});let pref=expSharePreference(storage);expect(pref.enabled).toBe(true);pref.set(false);pref=expSharePreference(storage);expect(pref.enabled).toBe(false);pref.set(false);expect(serialize(g)).toBe(raw);expect(expSharePreference(storage).enabled).toBe(false);pref.set(true);expect(expSharePreference(storage).enabled).toBe(true);
 const blocked=expSharePreference(()=>{throw Error('unavailable')});expect(blocked.enabled).toBe(true);blocked.set(false);expect(blocked.enabled).toBe(false);expect(typeof deserialize).toBe('function');
});
