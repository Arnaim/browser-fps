import {test} from 'node:test';
import assert from 'node:assert/strict';
import { MAPS,arenaMap } from '../shared/maps.ts';
import { arenaSpawn,targetHit } from '../shared/net.ts';
import { canStandAt,stepController,spawnController } from '../shared/controller.ts';
import {RELAY_FIXTURES} from '../shared/relay-layout.ts';
import {RELAY_TRAVERSAL} from '../shared/relay-vertical.ts';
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

test('expanded Relay sectors are connected and all shared obstacles are traversable around',()=>{
 const map=MAPS.relay;assert.equal(map.half,32);assert.equal(map.obstacles.length,RELAY_FIXTURES.length+RELAY_TRAVERSAL.length);
 const lim=map.half*2-1,seen=new Set<string>(),q:Array<[number,number]>=[];
 const add=(x:number,z:number)=>{const k=x+','+z;if(Math.abs(x)>lim||Math.abs(z)>lim||seen.has(k)||!canStandAt(x/2,0,z/2,map))return;seen.add(k);q.push([x,z]);};
 add(0,map.trainingSpawn.z*2);for(let i=0;i<q.length;i++){const [x,z]=q[i];add(x+1,z);add(x-1,z);add(x,z+1);add(x,z-1);}
 let total=0;for(let x=-lim;x<=lim;x++)for(let z=-lim;z<=lim;z++)if(canStandAt(x/2,0,z/2,map))total++;assert.equal(seen.size,total);
});

import {navigationFor,segmentWalkable} from '../shared/navigation.ts';
test('CPU navigation follows walkable routes around both arena partitions',()=>{for(const map of Object.values(MAPS)){const nav=navigationFor(map);assert.ok(nav.nodes.length>200);const from=map.trainingSpawn,to={x:map.spawns[4][0],z:map.spawns[4][1]},route=nav.route(from,to);assert.ok(route.length>0);let p=from;for(const q of route){assert.ok(segmentWalkable(map,p,q));p=q;}assert.ok(Math.hypot(p.x-to.x,p.z-to.z)<1.5);}});

import {HANGAR_PORTALS,RELAY_PORTALS} from '../shared/architecture.ts';
import {HANGAR_DOORS} from '../shared/hangar-layout.ts';
test('architectural portals align with every actual collision opening and retain player clearance',()=>{
 assert.equal(RELAY_PORTALS.length,6);assert.equal(HANGAR_PORTALS.length,10);
 for(const [map,portals] of [[MAPS.hangar,HANGAR_PORTALS],[MAPS.relay,RELAY_PORTALS]] as const){
  for(const p of portals){
   assert.ok(p.clearHeight>=3.4);assert.ok(p.width>=5);
   // Test the center and a complete approach through the original route.
   for(let delta=-1;delta<=1;delta+=.25)assert.ok(canStandAt(p.x+(p.axis==='x'?delta:0),0,p.z+(p.axis==='z'?delta:0),map),JSON.stringify(p));
  }
 }
 for(const p of HANGAR_PORTALS)assert.ok(HANGAR_DOORS.some(d=>d.x===p.x&&d.z===p.z&&d.axis===p.axis&&d.width===p.width));
 for(const p of RELAY_PORTALS){
  const walls=MAPS.relay.obstacles.filter(o=>o.z===p.z&&o.depth===.6);
  assert.ok(walls.some(w=>w.x+w.width/2===p.x-p.width/2));
  assert.ok(walls.some(w=>w.x-w.width/2===p.x+p.width/2));
 }
});

import {RELAY_BUILDINGS} from '../shared/relay-layout.ts';
test('both new Relay buildings have two independently traversable entrances and reachable interiors',()=>{
 const map=MAPS.relay,nav=navigationFor(map);
 for(const b of RELAY_BUILDINGS){
  const interior={x:b.x,z:b.z};
  assert.ok(canStandAt(interior.x,0,interior.z,map));
  for(const [door,axis] of [[b.sideDoor,'x'],[b.endDoor,'z']] as const){
   for(let d=-1.5;d<=1.5;d+=.25)assert.ok(canStandAt(door.x+(axis==='x'?d:0),0,door.z+(axis==='z'?d:0),map),b.name);
  }
  const route=nav.route(map.trainingSpawn,interior);assert.ok(route.length>0,b.name);
  let p=map.trainingSpawn;for(const next of route){assert.ok(segmentWalkable(map,p,next));p=next;}
  assert.ok(Math.hypot(p.x-interior.x,p.z-interior.z)<1.5);
  assert.equal(canStandAt(b.sideDoor.x,0,b.z+5.25,map),false);
 }
});
