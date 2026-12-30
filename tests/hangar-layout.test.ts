import {test} from 'node:test';
import assert from 'node:assert/strict';
import {HANGAR_LAYOUT,HANGAR_ZONES,HANGAR_DOORS,HANGAR_PARTITIONS,layoutZone} from '../shared/hangar-layout.ts';
import {canStandAt,spawnController,stepController} from '../shared/controller.ts';
import {targetHit} from '../shared/net.ts';
test('all candidate spawns, door centers and training targets have clear floor',()=>{
 for(const [x,z] of [...HANGAR_LAYOUT.spawns,...HANGAR_LAYOUT.drones,...HANGAR_DOORS.map(d=>[d.x,d.z])])assert.ok(canStandAt(x,0,z,HANGAR_LAYOUT),'blocked '+x+','+z);
 assert.equal(HANGAR_DOORS.length,10);
});
test('flood-fill verifies every floor region is connected without jumping',()=>{
 // 0.5m sampling is finer than every designed passage. Player radius is accounted for.
 const lim=47,seen=new Set<string>(),q:Array<[number,number]>=[];
 const add=(x:number,z:number)=>{const k=x+','+z;if(Math.abs(x)>lim||Math.abs(z)>lim||seen.has(k)||!canStandAt(x/2,0,z/2,HANGAR_LAYOUT))return;seen.add(k);q.push([x,z]);};
 add(0,40);for(let i=0;i<q.length;i++){const [x,z]=q[i];add(x+1,z);add(x-1,z);add(x,z+1);add(x,z-1);}
 const zones=new Set(q.map(([x,z])=>layoutZone(x/2,z/2).name));assert.equal(zones.size,HANGAR_ZONES.length);
 let total=0;for(let x=-lim;x<=lim;x++)for(let z=-lim;z<=lim;z++)if(canStandAt(x/2,0,z/2,HANGAR_LAYOUT))total++;
 assert.equal(seen.size,total);
});
test('walls block movement and rays while open doorways allow traversal',()=>{
 const map=HANGAR_LAYOUT,p={...spawnController(map),x:7.75,z:8};
 const i={forward:0,strafe:1,yaw:0,sprint:false,jump:false,aim:false};
 assert.equal(stepController(p,i,.05,map).x,p.x);
 assert.ok(stepController({...p,z:15},i,.05,map).x>p.x);
 assert.ok(HANGAR_PARTITIONS.length>=12);
 assert.equal(targetHit({...p,x:7},-Math.PI/2,0,[{id:'far',position:{...p,x:11}}],map),null);
 assert.equal(targetHit({...p,x:7,z:15},-Math.PI/2,0,[{id:'near',position:{...p,x:11,z:15}}],map),'near');
});
