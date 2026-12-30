import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARENA_HALF,PLAYER_RADIUS,SPAWN,canOccupy,stepPlayer,WALK_SPEED } from '../shared/arena.ts';
test('spawn is inside the arena and clear',()=>assert.ok(canOccupy(SPAWN.x,SPAWN.z)));
test('forward follows camera direction',()=>{
 const p=stepPlayer(SPAWN,1,0,0,.05);assert.ok(p.z<SPAWN.z);assert.equal(p.x,SPAWN.x);
 const q=stepPlayer(SPAWN,1,0,Math.PI/2,.05);assert.ok(q.x<SPAWN.x);
});
test('diagonal movement is normalized',()=>{
 const p=stepPlayer(SPAWN,1,1,0,.05);
 assert.ok(Math.abs(Math.hypot(p.x-SPAWN.x,p.z-SPAWN.z)-WALK_SPEED*.05)<1e-8);
});
test('boundary and obstacle reject overlap',()=>{
 assert.equal(canOccupy(ARENA_HALF,0),false);
 assert.equal(canOccupy(0,-1),false);
 assert.equal(canOccupy(Infinity,0),false);
 let p={x:ARENA_HALF-PLAYER_RADIUS-.01,z:0};
 assert.equal(stepPlayer(p,0,1,0,.05).x,p.x);
 p={x:0,z:0.8};
 assert.equal(stepPlayer(p,1,0,0,.05).z,p.z);
});
test('invalid time and inputs do not advance',()=>{
 assert.deepEqual(stepPlayer(SPAWN,1,0,0,-1),SPAWN);
 assert.deepEqual(stepPlayer(SPAWN,1,0,0,NaN),SPAWN);
 assert.deepEqual(stepPlayer(SPAWN,Infinity,0,0,.05),SPAWN);
});
test('large frames are clamped',()=>assert.deepEqual(stepPlayer(SPAWN,1,0,0,5),stepPlayer(SPAWN,1,0,0,.05)));
