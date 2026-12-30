import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAPS} from '../shared/maps.ts';
import {canStandAt} from '../shared/controller.ts';
import {freshRound,playerTeam,matchMode} from '../shared/matches.ts';
import {baseRoundLoadout,purchaseEquipment,SHOP_PRICES,advanceControlRound,freshControl,captureTick,controlResult,controlSpawn,START_CREDITS,rewardCredits} from '../shared/control.ts';
import type {Presence} from '../shared/control.ts';
import {resolveLoadout} from '../shared/loadouts.ts';
import {navigationFor} from '../shared/navigation.ts';
const player=(team:'cyan'|'amber',x:number,z:number,health=100):Presence=>({team,x,z,y:0,grounded:true,health,connected:true});
test('control objectives and all dedicated team spawns are reachable on both existing maps',()=>{
 assert.equal(matchMode('control'),'control');assert.equal(playerTeam('control',0),'cyan');assert.equal(playerTeam('control',1),'amber');
 for(const map of Object.values(MAPS)){
  const z=freshControl(map.id).zone;assert.ok(canStandAt(z.x,0,z.z,map));
  for(let i=0;i<8;i++){const p=controlSpawn(i,map).position;assert.ok(canStandAt(p.x,0,p.z,map),JSON.stringify(p));assert.ok(navigationFor(map).route(p,z).length>0);}
 }
});
test('capture pauses when contested, excludes airborne or inactive participants, and ends a round',()=>{
 let c=freshControl('hangar');const {x,z}=c.zone,a=player('cyan',x,z),b=player('amber',x,z);
 c=captureTick(c,.1,[a,b]);assert.equal(c.contested,true);assert.equal(c.cyan,0);
 c=captureTick(c,.1,[{...a,grounded:false}]);assert.equal(c.cyan,0);
 c=captureTick(c,.1,[{...a,connected:false}]);assert.equal(c.cyan,0);
 for(let n=0;n<122;n++)c=captureTick(c,.1,[a,player('amber',20,20)]);
 assert.equal(c.cyan,12);assert.equal(controlResult(c,[a,b],50)?.team,'cyan');
 assert.equal(controlResult(freshControl('hangar'),[a,{...b,health:0}],50)?.reason,'Round survival');
});
test('first to five series preserves wins across rounds and resets only at series end',()=>{
 let r={...freshRound('control'),phase:'playing' as const,seconds:60,cyan:4},c=freshControl('relay');const {x,z}=c.zone,players=[player('cyan',x,z),player('amber',x,z,0)],roster={humans:2,ready:2,participants:2};
 const result=advanceControlRound(r,c,.05,roster,players);assert.equal(result.state.phase,'intermission');assert.equal(result.state.cyan,5);assert.equal(result.control.seriesWinner,'cyan');
 const next=advanceControlRound({...result.state,seconds:.01},result.control,.05,roster,players);assert.equal(next.reset,true);assert.equal(next.newSeries,true);assert.equal(next.state.cyan,0);
 const first=advanceControlRound(freshRound('control'),c,.05,roster,players);assert.equal(first.state.seconds,12);
});
test('game-only purchases are server-priced, phase-gated, no negative balances or repeat charges',()=>{
 const base=baseRoundLoadout(resolveLoadout({operator:'scout',primary:'ion',secondary:'echo'}));assert.equal(base.primary,'pulse');assert.equal(base.secondary,'glint');
 const result=purchaseEquipment(base,START_CREDITS,'ion',true)!;assert.equal(result.credits,START_CREDITS-SHOP_PRICES.ion);assert.equal(result.loadout.primary,'ion');assert.equal(result.loadout.operator,'scout');
 assert.equal(purchaseEquipment(result.loadout,result.credits,'ion',true),null);assert.equal(purchaseEquipment(result.loadout,result.credits,'arc',true),null);
 assert.equal(purchaseEquipment(base,900,'ion',false),null);assert.equal(purchaseEquipment(base,900,{id:'ion',price:0},true),null);assert.equal(purchaseEquipment(base,900,'constructor',true),null);
 assert.equal(rewardCredits(2900,600),3000);
});


test('Control alternates the two verified staging sets on successive rounds',()=>{
 for(const map of Object.values(MAPS))for(let slot=0;slot<8;slot++){
  const first=controlSpawn(slot,map,1),second=controlSpawn(slot,map,2),opposite=controlSpawn(slot^1,map,1);
  assert.deepEqual(second,opposite);assert.deepEqual(controlSpawn(slot,map,3),first);
  assert.ok(canStandAt(second.position.x,0,second.position.z,map));
 }
});
