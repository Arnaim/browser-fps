import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,arenaMap} from '../shared/maps.ts';
import {DISTRICT07_BUILDINGS,DISTRICT07_DOORS,DISTRICT07_FIXTURES,DISTRICT07_PROPS} from '../shared/district07-layout.ts';
import {canStandAt} from '../shared/controller.ts';
import {navigationFor,segmentWalkable} from '../shared/navigation.ts';
import {controlSpawn,CONTROL_ZONES} from '../shared/control.ts';
import {NET_PROTOCOL} from '../shared/net.ts';

const map=MAPS.district;
test('District 07 is a real registered 64m arena with four two-door interiors',()=>{
 assert.equal(arenaMap('district'),map);assert.equal(map.half,32);
 assert.equal(DISTRICT07_BUILDINGS.length,4);assert.equal(DISTRICT07_DOORS.length,8);
 assert.equal(DISTRICT07_FIXTURES.length,40);assert.equal(DISTRICT07_PROPS.length,16);
 assert.equal(DISTRICT07_PROPS.filter(f=>!!f.asset).length,10);
 assert.equal(NET_PROTOCOL,17);
 assert.deepEqual(CONTROL_ZONES.district,{x:0,z:0,radius:2.35,label:'City crossroads'});
 assert.ok(canStandAt(0,0,0,map),'central intersection should be open');
 for(const [x,z] of map.spawns)assert.ok(canStandAt(x,0,z,map),'spawn '+x+','+z);
 for(const [x,z] of map.drones)assert.ok(canStandAt(x,0,z,map),'training drone '+x+','+z);
 for(let i=0;i<8;i++){
  const spawn=controlSpawn(i,map).position;
  assert.ok(canStandAt(spawn.x,spawn.y,spawn.z,map),'control spawn '+i);
 }
});
test('every shop has two physically clear entrances reachable by bots',()=>{
 const nav=navigationFor(map);
 for(const building of DISTRICT07_BUILDINGS){
  assert.ok(canStandAt(building.x,0,building.z,map),'interior '+building.id);
  const doors=DISTRICT07_DOORS.filter(d=>d.building===building.id);
  assert.equal(doors.length,2);
  for(const door of doors){
   for(let delta=-1.6;delta<=1.6;delta+=.4){
    const p={x:door.x+(door.axis==='x'?delta:0),z:door.z+(door.axis==='z'?delta:0)};
    assert.ok(canStandAt(p.x,0,p.z,map),'blocked entrance '+building.id+JSON.stringify(p));
   }
  }
  const route=nav.route(map.trainingSpawn,{x:building.x,z:building.z});
  assert.ok(route.length>0,'bot cannot reach '+building.id);
  let cursor={...map.trainingSpawn,y:0};
  for(const stop of route){assert.ok(segmentWalkable(map,cursor,stop),'bad route to '+building.id);cursor=stop;}
  assert.ok(Math.hypot(cursor.x-building.x,cursor.z-building.z)<1.5);
 }
});
test('all legally standable ground cells are connected through roads and entrances',()=>{
 const lim=map.half*2-1,seen=new Set<string>(),q:Array<[number,number]>=[];
 function add(x:number,z:number){
  if(Math.abs(x)>lim||Math.abs(z)>lim)return;
  const k=x+','+z;if(seen.has(k)||!canStandAt(x/2,0,z/2,map))return;
  seen.add(k);q.push([x,z]);
 }
 add(0,0);
 for(let at=0;at<q.length;at++){
  const [x,z]=q[at];add(x+1,z);add(x-1,z);add(x,z+1);add(x,z-1);
 }
 let total=0;for(let x=-lim;x<=lim;x++)for(let z=-lim;z<=lim;z++)if(canStandAt(x/2,0,z/2,map))total++;
 assert.equal(seen.size,total,'separated corner or inaccessible interior');
});
test('vehicles and shop walls block floor movement without removing side lanes',()=>{
 const truck=DISTRICT07_PROPS.find(f=>f.label==='North delivery truck')!;
 assert.ok(!canStandAt(truck.x,0,truck.z,map));
 for(const x of [-3.5,3.5])for(let z=-17;z<=-11;z+=.5)
  assert.ok(canStandAt(x,0,z,map),'blocked delivery lane '+x+','+z);
 for(const b of DISTRICT07_BUILDINGS){
  // A facade is solid except for the two intended doorways.
  const x=b.x-Math.sign(b.x)*b.width/2;
  assert.ok(!canStandAt(x,0,b.z-5,map));
 }
});
