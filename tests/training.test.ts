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
 assert.equal(beginReload(dead),dead);const revived=advance(dead,2.4);assert.equal(revived.health,100);assert.equal(revived.ammo,MAGAZINE);assert.equal(revived.shots,1);
});
test('invalid damage and timer inputs leave state unchanged',()=>{
 const s=freshCombat();assert.equal(damage(s,-20),s);assert.equal(tickCombat(s,NaN).state,s);
});

test('fictional energy devices have independent ammunition, cooldown and respawn',()=>{
 const a=freshCombat('spark'),b=freshCombat('ion');assert.equal(a.ammo,32);assert.equal(b.ammo,8);assert.equal(freshCombat('invalid').weapon,'pulse');
 assert.ok(tryFire(a).state.cooldown<tryFire(b).state.cooldown);const revived=advance(damage(tryFire(b).state,120),2.4);assert.equal(revived.weapon,'ion');assert.equal(revived.ammo,8);
});

import {addPoint,advanceRound,freshRound,opponents,playerTeam} from '../shared/matches.ts';
test('team score, friendly separation and round intermission are deterministic',()=>{
 assert.equal(opponents(playerTeam('team',0),playerTeam('team',2)),false);assert.equal(opponents('cyan','amber'),true);
 let round=freshRound('team');for(let i=0;i<20;i++)round=addPoint(round,'cyan');const ended=advanceRound(round,.03,[]).state;assert.equal(ended.phase,'intermission');assert.equal(ended.winner,'Cyan team');assert.equal(advanceRound({...ended,seconds:.02},.03,[]).reset,true);
 const ffa=advanceRound(freshRound('ffa'),.03,[{name:'A',kills:15}]);assert.equal(ffa.state.winner,'A');
});

import {awardXP,decodeCareer,equip,newCareer} from '../shared/progression.ts';
test('local cosmetics require XP and round awards are idempotent',()=>{
 assert.equal(equip(newCareer(),'amber').cosmetic,'aurora');const c=awardXP(newCareer(),120,'room:1');assert.equal(equip(c,'amber').cosmetic,'amber');assert.equal(awardXP(c,120,'room:1').xp,120);assert.equal(decodeCareer({xp:-1,cosmetic:'frost'}).cosmetic,'aurora');
});

import {adaptiveScale} from '../client/performance.ts';
test('adaptive quality is bounded and reacts only to slow or fast sample',()=>{assert.equal(adaptiveScale(.5,12),.5);assert.equal(adaptiveScale(.75,20),.625);assert.equal(adaptiveScale(.75,40),.75);assert.equal(adaptiveScale(1,60),1);});

import {resolveLoadout} from '../shared/loadouts.ts';
import {OPERATORS} from '../shared/operators.ts';
test('operator catalog has four stable identities and ignores injected stats',()=>{assert.equal(Object.keys(OPERATORS).length,4);const l=resolveLoadout({operator:'specter',primary:'ion',speed:999,damage:999});assert.deepEqual(l,{operator:'specter',primary:'ion'});assert.deepEqual(resolveLoadout({operator:'unknown',primary:'invalid'}),{operator:'vanguard',primary:'pulse'});assert.equal(Object.isFrozen(l),true);});
