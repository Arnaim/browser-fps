import {test} from 'node:test';
import assert from 'node:assert/strict';
import { MAPS,arenaMap } from '../shared/maps.ts';
import { arenaSpawn,targetHit } from '../shared/net.ts';
import { canStandAt,stepController,spawnController } from '../shared/controller.ts';
test('both arenas have eight clear spawns and unobstructed training drone positions',()=>{
 for(const map of Object.values(MAPS)){
  assert.equal(map.spawns.length,8);
  assert.ok(canStandAt(map.trainingSpawn.x,0,map.trainingSpawn.z,map));
  for(let i=0;i<map.spawns.length;i++){const p=arenaSpawn(i,map).position;assert.ok(canStandAt(p.x,p.y,p.z,map),map.id+' spawn '+i);}
  for(const [x,z] of map.drones)assert.ok(canStandAt(x,0,z,map),map.id+' drone '+x+','+z);
 }
 assert.equal(arenaMap('unexpected').id,'hangar');
});
test('relay cover changes server movement and hit testing',()=>{
 const map=MAPS.relay;assert.equal(canStandAt(0,0,0,map),false);
 const p={...spawnController(map),x:0,z:2.90};
 const q=stepController(p,{forward:1,strafe:0,yaw:0,sprint:false,jump:false,aim:false},.05,map);
 assert.equal(q.z,p.z);
 const shooter={...p,z:5},victim={...p,z:-5};
 assert.equal(targetHit(shooter,0,0,[{id:'victim',position:victim}],map),null);
 assert.equal(targetHit(shooter,0,0,[{id:'victim',position:{...p,z:4}}],map),'victim');
});
