import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnController,stepController,canStandAt } from '../shared/controller.ts';
import { WALK_SPEED,PLAYER_RADIUS } from '../shared/arena.ts';
import { MAPS } from '../shared/maps.ts';
const input={forward:0,strafe:0,yaw:0,sprint:false,jump:false,aim:false};
test('sprint is faster than walking; aiming is slower',()=>{
 const p=spawnController(),walk=stepController(p,{...input,forward:1},.05),sprint=stepController(p,{...input,forward:1,sprint:true},.05),aim=stepController(p,{...input,forward:1,aim:true,sprint:true},.05);
 assert.ok(sprint.z<walk.z&&aim.z>walk.z);
 assert.ok(Math.abs(p.z-walk.z-WALK_SPEED*.05)<1e-8);
});
test('jump only starts on ground and returns safely to floor',()=>{
 let p=stepController(spawnController(),{...input,jump:true},.05);assert.ok(p.y>0&&!p.grounded);
 const q=stepController(p,{...input,jump:true},.05);assert.ok(q.vy<p.vy);
 p=q;for(let n=0;n<60;n++)p=stepController(p,input,.05);
 assert.equal(p.y,0);assert.equal(p.vy,0);assert.equal(p.grounded,true);
});
test('controller respects boundaries and cover',()=>{
 const map=MAPS.hangar;
 assert.equal(map.half,36);
 // Check both sides of the actual map boundary, including the new extension.
 assert.equal(canStandAt(30,0,0,map),true);
 assert.equal(canStandAt(map.half-PLAYER_RADIUS-.01,0,0,map),true);
 assert.equal(canStandAt(map.half-PLAYER_RADIUS+.01,0,0,map),false);
 assert.equal(canStandAt(-map.half+PLAYER_RADIUS-.01,0,0,map),false);
 assert.equal(canStandAt(0,0,map.half-PLAYER_RADIUS+.01,map),false);
 assert.equal(canStandAt(0,0,-map.half+PLAYER_RADIUS-.01,map),false);assert.equal(canStandAt(0,0,3.4),false);assert.equal(canStandAt(0,1.7,3.4),true);
 const p={x:0,y:0,z:4.65,vy:0,grounded:true};
 let blocked=stepController(p,{...input,forward:1,sprint:true},.05);
 assert.ok(blocked.z<=p.z);assert.ok(canStandAt(blocked.x,blocked.y,blocked.z,map));
 const stopped={...blocked};
 for(let tick=0;tick<30;tick++)blocked=stepController(blocked,{...input,forward:1,sprint:true},.05);
 assert.deepEqual(blocked,stopped);assert.equal(blocked.y,0);
});
test('diagonal movement normalized and invalid inputs ignored',()=>{
 const p=spawnController(),q=stepController(p,{...input,forward:1,strafe:1},.05);
 assert.ok(Math.abs(Math.hypot(p.x-q.x,p.z-q.z)-WALK_SPEED*.05)<1e-8);
 assert.deepEqual(stepController(p,{...input,forward:NaN},.05),p);
});
