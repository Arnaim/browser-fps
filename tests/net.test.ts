import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseInput,idleInput,guestName,arenaSpawn,targetHit,MAX_PLAYERS } from '../shared/net.ts';
import { MAPS } from '../shared/maps.ts';
import { canStandAt } from '../shared/controller.ts';
test('input is finite, clamped, and cannot set positions or damage',()=>{
 assert.equal(parseInput(null),null);assert.equal(parseInput({...idleInput(),yaw:NaN}),null);
 const p=parseInput({...idleInput(),forward:99,strafe:-99,pitch:50,fire:'yes',x:999,damage:999});
 assert.ok(p);assert.equal(p.forward,1);assert.equal(p.strafe,-1);assert.equal(p.pitch,1.45);assert.equal(p.fire,false);assert.equal('x' in p,false);assert.equal('damage' in p,false);
 assert.equal(guestName('<b> Ada! </b>'),'b Ada b');
});
test('all eight spawn locations are clear',()=>{for(let n=0;n<MAX_PLAYERS;n++){const p=arenaSpawn(n).position;assert.ok(canStandAt(p.x,p.y,p.z,MAPS.hangar));}});
test('nearest avatar wins and cover blocks game-space hit',()=>{
 const a=arenaSpawn(0).position,b={...a,z:20};
 assert.equal(targetHit(a,0,0,[{id:'b',position:b}]),'b');
 assert.equal(targetHit(a,0,0,[{id:'hidden',position:{...b,z:-25}}]),null);
 assert.equal(targetHit(a,0,0,[{id:'far',position:{...b,z:18}},{id:'near',position:b}]),'near');
});
