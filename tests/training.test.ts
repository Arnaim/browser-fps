import { test } from 'node:test';
import assert from 'node:assert/strict';
import { freshCombat,tryFire,beginReload,tickCombat,damage,MAGAZINE,START_RESERVE } from '../shared/training.ts';
import type { CombatState } from '../shared/training.ts';
const advance=(s:CombatState,t:number)=>{for(let n=0;n<Math.ceil(t/.05);n++)s=tickCombat(s,.05).state;return s;};
test('shots consume ammunition and enforce cooldown',()=>{
 const first=tryFire(freshCombat());assert.equal(first.fired,true);assert.equal(first.state.ammo,MAGAZINE-1);
 assert.equal(tryFire(first.state).fired,false);
 assert.equal(tryFire(advance(first.state,.2)).fired,true);
});
test('reload transfers only missing ammo after duration',()=>{
 let s=tryFire(freshCombat()).state;s=beginReload(s);assert.ok(s.reload>0);assert.equal(tryFire(s).fired,false);
 s=advance(s,1.5);assert.equal(s.ammo,MAGAZINE);assert.equal(s.reserve,START_RESERVE-1);assert.equal(s.reload,0);
 const partial=advance(beginReload({...s,ammo:0,reserve:3}),1.5);assert.equal(partial.ammo,3);assert.equal(partial.reserve,0);
});
test('empty and eliminated players cannot fire; automatic respawn restores loadout',()=>{
 assert.equal(tryFire({...freshCombat(),ammo:0}).fired,false);
 const dead=damage(tryFire(freshCombat()).state,120);assert.equal(dead.health,0);assert.equal(tryFire(dead).fired,false);
 assert.equal(beginReload(dead),dead);const revived=advance(dead,2.4);assert.equal(revived.health,110);assert.equal(revived.ammo,MAGAZINE);assert.equal(revived.shots,1);
});
test('invalid damage and timer inputs leave state unchanged',()=>{
 const s=freshCombat();assert.equal(damage(s,-20),s);assert.equal(tickCombat(s,NaN).state,s);
});

test('fictional energy devices have independent ammunition, cooldown and respawn',()=>{
 const a=freshCombat('spark'),b=freshCombat('ion');assert.equal(a.ammo,32);assert.equal(b.ammo,8);assert.equal(freshCombat('invalid').weapon,'pulse');
 assert.ok(tryFire(a).state.cooldown<tryFire(b).state.cooldown);const revived=advance(damage(tryFire(b).state,120),2.4);assert.equal(revived.weapon,'ion');assert.equal(revived.ammo,8);
});

import {addPoint,advanceRound,chooseOpenSlot,chooseBotToRemove,desiredBots,freshRound,opponents,playerTeam,matchOutcome} from '../shared/matches.ts';
test('team score, friendly separation and round intermission are deterministic',()=>{
 assert.equal(opponents(playerTeam('team',0),playerTeam('team',2)),false);assert.equal(opponents('cyan','amber'),true);
 const ready={humans:2,ready:2,participants:2};let round={...freshRound('team'),phase:'playing' as const,seconds:240} as ReturnType<typeof freshRound>;for(let i=0;i<20;i++)round=addPoint(round,'cyan');const ended=advanceRound(round,.03,[],ready).state;assert.equal(ended.phase,'intermission');assert.equal(ended.winner,'Cyan team');assert.equal(advanceRound({...ended,seconds:.02},.03,[],ready).reset,true);
 const ffa=advanceRound({...freshRound('ffa'),phase:'playing',seconds:240},.03,[{id:'a',name:'A',kills:15}],ready);assert.equal(ffa.state.winner,'A');
});

import {awardXP,decodeCareer,equip,newCareer,recordMatch,recordTrainingTarget} from '../shared/progression.ts';
test('local cosmetics require XP and round awards are idempotent',()=>{
 assert.equal(equip(newCareer(),'amber').cosmetic,'aurora');const c=awardXP(newCareer(),120,'room:1');assert.equal(equip(c,'amber').cosmetic,'amber');assert.equal(awardXP(c,120,'room:1').xp,120);assert.equal(decodeCareer({xp:-1,cosmetic:'frost'}).cosmetic,'aurora');
});

import {adaptiveScale} from '../client/performance.ts';
test('adaptive quality is bounded and reacts only to slow or fast sample',()=>{assert.equal(adaptiveScale(.5,12),.5);assert.equal(adaptiveScale(.75,20),.625);assert.equal(adaptiveScale(.75,40),.75);assert.equal(adaptiveScale(1,60),1);});

import {resolveLoadout} from '../shared/loadouts.ts';
import {OPERATORS} from '../shared/operators.ts';
test('operator catalog has four stable identities and ignores injected stats',()=>{assert.equal(Object.keys(OPERATORS).length,4);const l=resolveLoadout({operator:'specter',primary:'ion',speed:999,damage:999});assert.deepEqual(l,{operator:'specter',primary:'ion',secondary:'glint'});assert.deepEqual(resolveLoadout({operator:'unknown',primary:'invalid'}),{operator:'vanguard',primary:'pulse',secondary:'glint'});assert.equal(Object.isFrozen(l),true);});

import {switchEquipment} from '../shared/training.ts';
test('armory switching preserves two magazines, cancels recharge and restores loadout on respawn',()=>{
 let s=freshCombat('arc','echo');s=tryFire(s,true).state;assert.equal(s.ammo,9);s=beginReload(s);s=switchEquipment(s,'secondary');assert.equal(s.weapon,'echo');assert.equal(s.ammo,18);assert.equal(s.reload,0);assert.equal(s.stowed.ammo,9);s=advance(s,.5);s=tryFire(s,true).state;assert.equal(s.ammo,17);s=switchEquipment(s,'primary');assert.equal(s.ammo,9);assert.equal(s.stowed.ammo,17);const respawned=advance(damage(s,120),2.4);assert.equal(respawned.slot,'primary');assert.equal(respawned.weapon,'arc');assert.equal(respawned.ammo,10);assert.equal(respawned.stowed.weapon,'echo');assert.equal(respawned.stowed.ammo,18);
});
test('semi requires a trigger edge, burst consumes exactly three cells per activation',()=>{
 let s=freshCombat('arc');s=tryFire(s,true).state;s=advance(s,.4);const hold=tryFire(s,true);assert.equal(hold.fired,false);s=tryFire(hold.state,false).state;assert.equal(tryFire(s,true).fired,true);
 s=freshCombat('prism');s=tryFire(s,true).state;for(let n=0;n<2;n++){s=advance(s,.15);const shot=tryFire(s,false);assert.equal(shot.fired,true);s=shot.state;}assert.equal(s.ammo,18);s=advance(s,.2);assert.equal(tryFire(s,false).fired,false);
});

test('public CPU fill yields to humans and lobby-warmup pauses without humans',()=>{
 assert.equal(desiredBots(true,0,0,1,8),0);assert.equal(desiredBots(true,0,1,1,8),3);assert.equal(desiredBots(true,0,3,3,8),1);assert.equal(desiredBots(true,0,4,4,8),0);assert.equal(desiredBots(false,3,1,7,8),1);
 const lobby=freshRound('team');const wait=advanceRound(lobby,.03,[],{humans:2,ready:1,participants:4});assert.equal(wait.state.phase,'lobby');const warm=advanceRound(lobby,.03,[],{humans:2,ready:2,participants:4});assert.equal(warm.state.phase,'warmup');const playing=advanceRound({...warm.state,seconds:.02},.03,[],{humans:2,ready:2,participants:4});assert.equal(playing.started,true);assert.equal(playing.state.phase,'playing');assert.equal(advanceRound(playing.state,.05,[],{humans:0,ready:0,participants:0}).state.seconds,playing.state.seconds);
});

test('team slot assignment prefers the underrepresented side and balances CPU removal',()=>{const members=[{slot:0,bot:false,team:'cyan' as const},{slot:2,bot:true,team:'cyan' as const},{slot:7,bot:true,team:'amber' as const}];assert.equal(chooseOpenSlot('team',members,8),1);assert.equal(chooseBotToRemove('team',members),2);assert.equal(chooseOpenSlot('team',members,8,true)%2,1);});

import {botInput,newBotBrain} from '../server/bots.ts';
import {MAPS} from '../shared/maps.ts';
import {spawnController,stepController,canStandAt} from '../shared/controller.ts';
test('CPU patrol stays in the shared virtual arena and makes meaningful progress',()=>{const map=MAPS.hangar;const origin=spawnController(map),brain=newBotBrain(0);let p=origin;for(let tick=0;tick<240;tick++){const input=botInput(brain,{id:'bot',slot:0,team:'none',position:p,health:100,weapon:'pulse',ammo:24,reserve:96},[],map,tick);p=stepController(p,input,1/30,map);assert.ok(canStandAt(p.x,p.y,p.z,map));assert.equal(input.fire,false);}assert.ok(Math.hypot(p.x-origin.x,p.z-origin.z)>2);});

import {frameSteps,friendlyMarkers} from '../shared/presentation.ts';
test('slow render frames use bounded substeps without discarding normal elapsed time',()=>{
 for(const seconds of [.016,.05,.08,.125,.2,2]){
  const steps=frameSteps(seconds);assert.ok(steps.every(dt=>dt>0&&dt<=.05));assert.ok(Math.abs(steps.reduce((a,b)=>a+b,0)-Math.min(.2,seconds))<1e-8);assert.ok(steps.length<=4);
 }
 assert.deepEqual(frameSteps(NaN),[]);assert.deepEqual(frameSteps(-1),[]);
});
test('minimap markers exclude enemy and inactive players and all FFA opponents',()=>{
 const self={id:'self',x:0,z:0,team:'cyan',health:100};
 const others=[self,{...self,id:'ally'},{...self,id:'dead',health:0},{...self,id:'enemy',team:'amber'}];
 assert.deepEqual(friendlyMarkers(self,others).map(p=>p.id),['ally']);
 assert.deepEqual(friendlyMarkers({...self,team:'none'},others),[]);
});

test('round results use the winner identity rather than a duplicate guest nickname',()=>{
 const round=advanceRound({...freshRound('ffa'),phase:'playing',seconds:1},.03,[{id:'winner',name:'Guest',kills:15},{id:'other',name:'Guest',kills:2}],{humans:2,ready:2,participants:2}).state;
 assert.equal(matchOutcome(round,{id:'winner',team:'none'}),'win');
 assert.equal(matchOutcome(round,{id:'other',team:'none'}),'loss');
 const draw=advanceRound({...freshRound('team'),phase:'playing',seconds:0},.03,[],{humans:2,ready:2,participants:2}).state;
 assert.equal(matchOutcome(draw,{id:'any',team:'cyan'}),'draw');
});
test('local career migrates old saves and counts played results exactly once',()=>{
 const old=decodeCareer({xp:120,cosmetic:'amber',awards:[]});assert.equal(old.xp,120);assert.equal(old.completedMatches,0);
 const training=recordTrainingTarget(old);assert.equal(training.trainingTargets,1);assert.equal(training.xp,128);
 const played=recordMatch(training,'room:1','win',4);assert.equal(played.completedMatches,1);assert.equal(played.wins,1);assert.equal(played.eliminations,4);
 assert.equal(recordMatch(played,'room:1','win',4),played);assert.equal(decodeCareer(played).xp,played.xp);
});

import {CLASSES,classProfile} from '../shared/operators.ts';
test('playable classes derive health, mobility, reserve, reload and swap from validated operator IDs',()=>{
 const map={...MAPS.hangar,half:100,obstacles:[]},start={x:0,y:0,z:0,vy:0,grounded:true};
 for(const id of ['vanguard','scout','engineer','specter'] as const){
  const profile=CLASSES[id],s=freshCombat('pulse','echo',id);assert.equal(s.operator,id);assert.equal(s.health,profile.health);
  assert.equal(s.reserve,Math.floor(96*profile.reserveMultiplier));assert.equal(s.stowed.reserve,Math.floor(54*profile.reserveMultiplier));
  const reload=beginReload({...s,ammo:20});assert.equal(reload.reload,1.3*profile.reloadMultiplier);assert.equal(switchEquipment(s,'secondary').cooldown,profile.swapSeconds);
  const input={forward:1,strafe:0,yaw:0,sprint:true,jump:false,aim:false};let position=start;
  for(let i=0;i<30;i++)position=stepController(position,input,1/30,map,id);
  assert.ok(Math.abs(position.z+9*profile.speed)<1e-8);
  const revived=advance(damage(s,999),2.4);assert.equal(revived.health,profile.health);assert.equal(revived.operator,id);assert.equal(revived.reserve,s.reserve);assert.equal(revived.stowed.reserve,s.stowed.reserve);
  assert.ok(Object.isFrozen(profile));
 }
 assert.equal(classProfile({speed:999}),CLASSES.vanguard);assert.equal(freshCombat('pulse','echo',{health:999}).health,110);
 assert.equal(tryFire(freshCombat('pulse','echo','engineer')).state.cooldown,tryFire(freshCombat('pulse','echo','scout')).state.cooldown);
});
test('Scout extends ally-only radar range; FFA and enemy markers remain excluded',()=>{
 const self={id:'self',operator:'vanguard',x:0,z:0,health:110,team:'cyan'};
 const others=[{...self,id:'near',x:10},{...self,id:'far',x:25},{...self,id:'outside',x:33},{...self,id:'enemy',x:5,team:'amber'},{...self,id:'dead',x:1,health:0}];
 assert.deepEqual(friendlyMarkers(self,others).map(p=>p.id),['near']);
 assert.deepEqual(friendlyMarkers({...self,operator:'scout'},others).map(p=>p.id),['near','far']);
 assert.deepEqual(friendlyMarkers({...self,operator:'scout',team:'none'},others),[]);
});

import {WEAPONS} from '../shared/weapons.ts';
test('full-health virtual operators survive at least three standard hits from every fictional device',()=>{
 for(const [id,profile] of Object.entries(CLASSES)){
  for(const weapon of Object.values(WEAPONS)){
   let s=freshCombat('pulse','glint',id);
   const required=Math.ceil(profile.health/weapon.damage);
   assert.ok(required>=4,JSON.stringify({id,weapon:weapon.id,required}));
   for(let i=1;i<=required;i++){
    s=damage(s,weapon.damage);
    if(i<required)assert.ok(s.health>0,JSON.stringify({id,weapon:weapon.id,i}));
   }
   assert.equal(s.health,0);
  }
 }
 assert.equal(WEAPONS.pulse.damage,17);
 assert.ok(WEAPONS.ion.damage>WEAPONS.pulse.damage&&WEAPONS.pulse.damage>WEAPONS.spark.damage);
});
