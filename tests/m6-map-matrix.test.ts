import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MAPS} from '../shared/maps.ts';
import {canStandAt,stepController} from '../shared/controller.ts';
import {controlSpawn,CONTROL_ZONES} from '../shared/control.ts';
import {navigationFor,segmentWalkable} from '../shared/navigation.ts';
import {arenaSpawn} from '../shared/net.ts';
import {newBotBrain,botInput} from '../server/bots.ts';
import type {VirtualParticipant} from '../server/bots.ts';

// Verification only. This tests all maps at ground level plus the real Relay
// upper-floor checks maintained in vertical-navigation.test.ts.
test('M6 map matrix: every normal and Control staging spawn reaches its objective',()=>{
 for(const map of Object.values(MAPS)){
  const nav=navigationFor(map),goal={...CONTROL_ZONES[map.id],y:0};
  assert.ok(canStandAt(goal.x,0,goal.z,map),map.id+' objective');
  let worstDistance=0,totalWaypoints=0;
  for(let slot=0;slot<8;slot++)for(const origin of [
   arenaSpawn(slot,map).position,
   controlSpawn(slot,map,1).position,
   controlSpawn(slot,map,2).position
  ]){
   assert.ok(canStandAt(origin.x,origin.y,origin.z,map),map.id+' spawn '+slot);
   const route=nav.route(origin,goal);assert.ok(route.length,map.id+' unreachable spawn '+slot);
   let before=origin,distance=0;
   for(const point of route){
    assert.ok(segmentWalkable(map,before,point),map.id+' blocked waypoint from '+slot);
    distance+=Math.hypot(point.x-before.x,point.y-before.y,point.z-before.z);
    before={...point,vy:0,grounded:true};
   }
   assert.ok(Math.hypot(before.x-goal.x,before.z-goal.z)<1.5,map.id+' did not reach objective');
   worstDistance=Math.max(worstDistance,distance);totalWaypoints+=route.length;
  }
  assert.ok(worstDistance<map.half*5,map.id+' unusually long objective detour');
  console.log('M6 map navigation',JSON.stringify({
   map:map.id,fixtures:map.obstacles.length,nodes:nav.nodes.length,
   checkedRoutes:24,worstRouteMeters:Number(worstDistance.toFixed(1)),
   averageWaypoints:Number((totalWaypoints/24).toFixed(1))
  }));
 }
});
test('M6 bot movement stays inside authoritative geometry on all three maps',()=>{
 for(const map of Object.values(MAPS)){
  const brain=newBotBrain(1),spawn=arenaSpawn(1,map);
  let p=spawn.position,travel=0;
  for(let tick=0;tick<150;tick++){
   const bot:VirtualParticipant={id:'m6-cpu',slot:1,team:'none',position:p,health:100,weapon:'pulse',ammo:24,reserve:96};
   const input=botInput(brain,bot,[],map,tick);
   assert.ok([input.forward,input.strafe,input.yaw,input.pitch].every(Number.isFinite),map.id+' nonfinite input');
   const next=stepController(p,input,1/30,map);
   assert.ok(canStandAt(next.x,next.y,next.z,map),map.id+' CPU entered a shared obstacle at tick '+tick);
   travel+=Math.hypot(next.x-p.x,next.y-p.y,next.z-p.z);
   p=next;
  }
  assert.ok(travel>1,map.id+' CPU did not patrol at all');
 }
});
