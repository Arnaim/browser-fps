import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HANGAR_LAYOUT,HANGAR_ZONES,HANGAR_DOORS,HANGAR_PARTITIONS,HANGAR_HALF,HANGAR_WING_EDGE,layoutZone} from '../shared/hangar-layout.ts';
import {canStandAt,spawnController,stepController} from '../shared/controller.ts';
import {targetHit} from '../shared/net.ts';
test('all candidate spawns, door centers and training targets have clear floor',()=>{
 for(const [x,z] of [...HANGAR_LAYOUT.spawns,...HANGAR_LAYOUT.drones,...HANGAR_DOORS.map(d=>[d.x,d.z])])assert.ok(canStandAt(x,0,z,HANGAR_LAYOUT),'blocked '+x+','+z);
 assert.equal(HANGAR_DOORS.length,10);
 assert.equal(HANGAR_HALF*2,72);assert.equal(HANGAR_DOORS.filter(d=>d.width===6).length,6);
});
test('flood-fill verifies every floor region is connected without jumping',()=>{
 // 0.5m sampling is finer than every designed passage. Player radius is accounted for.
 const lim=HANGAR_HALF*2-1,seen=new Set<string>(),q:Array<[number,number]>=[];
 const add=(x:number,z:number)=>{const k=x+','+z;if(Math.abs(x)>lim||Math.abs(z)>lim||seen.has(k)||!canStandAt(x/2,0,z/2,HANGAR_LAYOUT))return;seen.add(k);q.push([x,z]);};
 add(0,HANGAR_LAYOUT.trainingSpawn.z*2);for(let i=0;i<q.length;i++){const [x,z]=q[i];add(x+1,z);add(x-1,z);add(x,z+1);add(x,z-1);}
 const zones=new Set(q.map(([x,z])=>layoutZone(x/2,z/2).name));assert.equal(zones.size,HANGAR_ZONES.length);
 let total=0;for(let x=-lim;x<=lim;x++)for(let z=-lim;z<=lim;z++)if(canStandAt(x/2,0,z/2,HANGAR_LAYOUT))total++;
 assert.equal(seen.size,total);
});
test('walls block movement and rays while open doorways allow traversal',()=>{
 const map=HANGAR_LAYOUT,p={...spawnController(map),x:HANGAR_WING_EDGE-.75,z:10};
 const i={forward:0,strafe:1,yaw:0,sprint:false,jump:false,aim:false};
 const blocked=stepController(p,i,.05,map);
 assert.ok(blocked.x>=p.x);assert.ok(canStandAt(blocked.x,blocked.y,blocked.z,map));
 let held=blocked;for(let n=0;n<30;n++)held=stepController(held,i,.05,map);
 assert.equal(held.x,blocked.x);
 assert.ok(stepController({...p,z:18.75},i,.05,map).x>p.x);
 assert.ok(HANGAR_PARTITIONS.length>=12);
 assert.equal(targetHit({...p,x:HANGAR_WING_EDGE-1.5},-Math.PI/2,0,[{id:'far',position:{...p,x:HANGAR_WING_EDGE+2.5}}],map),null);
 assert.equal(targetHit({...p,x:HANGAR_WING_EDGE-1.5,z:18.75},-Math.PI/2,0,[{id:'near',position:{...p,x:HANGAR_WING_EDGE+2.5,z:18.75}}],map),'near');
});

import {DOCK_FIXTURES} from '../shared/dock-art.ts';
test('dock artwork has solid matching cover, preserves clear routes and interrupts long sightlines',()=>{
 assert.equal(DOCK_FIXTURES.length,12);
 for(const f of DOCK_FIXTURES){
  assert.ok(HANGAR_LAYOUT.obstacles.includes(f));assert.equal(canStandAt(f.x,0,f.z,HANGAR_LAYOUT),false);
 }
 const a={...spawnController(HANGAR_LAYOUT),x:0,z:10},b={...a,z:-22.5};
 assert.equal(targetHit(a,0,0,[{id:'far',position:b}],HANGAR_LAYOUT),null);
 // Both side lanes around the berth remain wide enough to navigate.
 for(const x of [-4.2,4.2])for(let z=-16;z<=-9;z+=.5)assert.ok(canStandAt(x,0,z,HANGAR_LAYOUT),'lane '+x+','+z);
});

test('continuous player input reaches crew doorway and traverses its complete path',()=>{
 const map=HANGAR_LAYOUT;let p=spawnController(map);
 const idle={forward:0,strafe:0,yaw:0,sprint:false,jump:false,aim:false};
 for(let n=0;n<21;n++)p=stepController(p,{...idle,forward:1},.05,map);
 assert.ok(Math.abs(p.z-18.75)<.1,JSON.stringify(p));
 for(let n=0;n<40;n++)p=stepController(p,{...idle,strafe:1},.05,map);
 assert.ok(p.x>11.5,JSON.stringify(p));assert.equal(layoutZone(p.x,p.z).name,'Crew quarters');
});

import {WEST_FIXTURES} from '../shared/west-art.ts';
test('west-wing fixtures preserve doors, main aisle and complete east-west crossings',()=>{
 assert.equal(WEST_FIXTURES.length,15);assert.equal(new Set(WEST_FIXTURES.map(f=>f.zone)).size,3);
 const map=HANGAR_LAYOUT;
 for(const f of WEST_FIXTURES){assert.ok(map.obstacles.includes(f));assert.equal(canStandAt(f.x,0,f.z,map),false);}
 for(let z=-29;z<=29;z+=.5)assert.ok(canStandAt(-21.875,0,z,map),'west aisle '+z);
 for(const z of [-18.75,0,18.75])for(let x=-21.875;x<=-10.625;x+=.25)assert.ok(canStandAt(x,0,z,map),'west entry '+x+','+z);
 let p={...spawnController(map),x:-21.875,z:27};
 const i={forward:1,strafe:0,yaw:0,sprint:false,jump:false,aim:false};for(let n=0;n<170;n++)p=stepController(p,i,.05,map);
 assert.ok(p.z< -23,JSON.stringify(p));assert.equal(layoutZone(p.x,p.z).name,'Cargo receiving');
});

import {EAST_FIXTURES} from '../shared/east-art.ts';
test('all east rooms have solid fixtures, with doors and full connecting aisle clear',()=>{
 assert.equal(EAST_FIXTURES.length,15);assert.equal(new Set(EAST_FIXTURES.map(f=>f.zone)).size,3);
 const map=HANGAR_LAYOUT;for(const f of EAST_FIXTURES){assert.ok(map.obstacles.includes(f));assert.equal(canStandAt(f.x,0,f.z,map),false);}
 for(let z=-29;z<=29;z+=.5)assert.ok(canStandAt(21.875,0,z,map),'east aisle '+z);
 for(const z of [-18.75,0,18.75])for(let x=10.625;x<=21.875;x+=.25)assert.ok(canStandAt(x,0,z,map),'east entry '+x+','+z);
 let p={...spawnController(map),x:21.875,z:27};const i={forward:1,strafe:0,yaw:0,sprint:false,jump:false,aim:false};
 for(let n=0;n<170;n++)p=stepController(p,i,.05,map);
 assert.ok(p.z< -23,JSON.stringify(p));assert.equal(layoutZone(p.x,p.z).name,'Flight control');
});
test('completed artwork contains 42 intentional fixtures and no legacy placeholder cover',()=>{
 assert.equal(HANGAR_LAYOUT.obstacles.length,HANGAR_PARTITIONS.length+42);
});

test('expanded perimeter is accessible, bounded and furnished in all six side rooms',()=>{
 const map=HANGAR_LAYOUT;
 for(const side of [-1,1]){
  assert.ok(canStandAt(side*34.8,0,0,map));
  assert.ok(canStandAt(0,0,side*34.8,map));
  assert.equal(canStandAt(side*36,0,0,map),false);
  assert.equal(canStandAt(0,0,side*36,map),false);
  for(const z of [-18.75,0,18.75])assert.equal(canStandAt(side*32.5,0,z,map),false);
 }
});
