import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {ArenaMap} from '../shared/maps.ts';
import {MAPS} from '../shared/maps.ts';
import type {Obstacle} from '../shared/arena.ts';
import {canStandAt,stepController} from '../shared/controller.ts';
import type {Controller} from '../shared/controller.ts';
import {ArenaNavigation,navigationFor,segmentWalkable} from '../shared/navigation.ts';
import type {NavigationPoint} from '../shared/navigation.ts';
import {idleInput} from '../shared/net.ts';
import {botInput,newBotBrain} from '../server/bots.ts';
import type {VirtualParticipant} from '../server/bots.ts';

// A raised deck with a true underpass, west ramp and east staircase. Routes
// must use the real walking surfaces rather than jumping or teleporting.
const stairs:Obstacle[]=Array.from({length:8},(_,i)=>({x:7.4-(i+.5)*.55,z:0,width:.55,depth:3.2,height:(i+1)*.3}));
const map:ArenaMap={
 id:'relay',name:'Traversal fixture',description:'',half:16,
 obstacles:[{x:0,z:0,width:6,depth:4,baseY:2.15,height:.25},{x:-6.6,z:0,width:7.2,depth:3.2,height:2.4,ramp:{axis:'x',direction:1}},...stairs],
 trainingSpawn:{x:-12,z:0},spawns:[[-12,0,0]],drones:[[-12,0]],
 patrolPoints:[{x:0,y:2.4,z:0},{x:-12,y:0,z:0}]
};
const at=(x:number,y:number,z:number):Controller=>({x,y,z,vy:0,grounded:true});
const separation=(a:NavigationPoint,b:NavigationPoint)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
function follow(map:ArenaMap,from:Controller,route:NavigationPoint[]):Controller{
 assert.ok(route.length,'expected a reachable walking route');let p={...from};
 for(const point of route){
  let tick=0;
  while(separation(p,point)>.17&&tick++<900){
   const yaw=Math.atan2(p.x-point.x,p.z-point.z);
   const horizontal=Math.hypot(p.x-point.x,p.z-point.z);
   p=stepController(p,{...idleInput(),yaw,forward:Math.min(1,horizontal/(6/30))},1/30,map);
   assert.ok(canStandAt(p.x,p.y,p.z,map),'route intersects shared solid geometry');
  }
  assert.ok(separation(p,point)<.2,'route cannot be followed at '+JSON.stringify({p,point}));
 }
 return p;
}
const participant=(id:string,position:Controller):VirtualParticipant=>({id,position,slot:0,team:'none',health:100,weapon:'pulse',ammo:24,reserve:96});

test('navigation preserves distinct ground and raised graph layers in an underpass',()=>{
 const nav=navigationFor(map);
 assert.ok(nav.nodes.some(p=>Math.abs(p.x)<2&&Math.abs(p.z)<1&&p.y===0));
 assert.ok(nav.nodes.some(p=>Math.abs(p.x)<2&&Math.abs(p.z)<1&&Math.abs(p.y-2.4)<1e-6));
 assert.equal(segmentWalkable(map,at(0,0,0),at(0,2.4,0)),false);
 assert.equal(segmentWalkable(map,at(0,0,5),at(0,2.4,0)),false,'cannot climb the deck side');
 for(const sign of [-1,1]){
  const from=at(0,0,sign*6),to=at(0,0,-sign*6),route=nav.route(from,to);
  assert.ok(route.every(p=>p.y===0),'underpass route must remain on its original floor');
  assert.ok(separation(follow(map,from,route),to)<.2);
 }
});

test('controller follows planned ramp and stair ascents and descents without jumping',()=>{
 const nav=navigationFor(map),top=at(0,2.4,0);
 for(const ground of [at(-12,0,0),at(10,0,0)]){
  const up=nav.route(ground,top);assert.ok(segmentWalkable(map,ground,top));
  assert.ok(separation(follow(map,ground,up),top)<.2);
  assert.ok(separation(follow(map,top,nav.route(top,ground)),ground)<.2);
 }
});

test('routing between stacked locations takes an accessible approach around the deck',()=>{
 const nav=navigationFor(map),below=at(0,0,0),above=at(0,2.4,0);
 for(const [from,to] of [[below,above],[above,below]]){
  const route=nav.route(from,to);assert.ok(route.some(p=>Math.abs(p.x)>3));
  let cursor:NavigationPoint=from;for(const point of route){assert.ok(segmentWalkable(map,cursor,point));cursor=point;}
  assert.ok(separation(follow(map,from,route),to)<.2);
 }
});

test('graph rejects isolated elevated roofs and low ceiling passages',()=>{
 const blocked:ArenaMap={...map,obstacles:[{x:0,z:0,width:6,depth:4,baseY:1.6,height:.8}]};
 const nav=new ArenaNavigation(blocked);
 assert.equal(segmentWalkable(blocked,at(0,0,-6),at(0,0,6)),false);
 assert.deepEqual(nav.route(at(-12,0,0),at(0,2.4,0)),[],'an isolated roof is not a walking destination');
});

test('bots aim above and below themselves while retaining the observed target height',()=>{
 for(const [from,to,sign] of [[at(-12,0,0),at(0,2.4,0),1],[at(0,2.4,0),at(-12,0,0),-1]] as const){
  const brain=newBotBrain(0),bot=participant('bot',from),target=participant('target',to);
  const initial=botInput(brain,bot,[target],map,0);
  assert.equal(brain.visibleId,target.id);assert.equal(brain.lastSeen?.y,to.y);
  assert.ok(initial.pitch*sign>0);assert.equal(initial.fire,false,'reaction delay must remain');
  const later=botInput(brain,bot,[target],map,24);assert.equal(later.fire,true);assert.ok(later.pitch*sign>0);
 }
});

test('bots cannot see or fire through the deck overhead',()=>{
 const brain=newBotBrain(0),bot=participant('bot',at(0,0,0)),target=participant('target',at(0,2.4,0));
 for(let tick=0;tick<48;tick++){
  const input=botInput(brain,bot,[target],map,tick);assert.equal(input.fire,false);assert.equal(brain.visibleId,undefined);
 }
});

test('a bot patrol ascends the deck using normal server movement inputs',()=>{
 const brain=newBotBrain(0);brain.patrol=-1;let p=at(-12,0,0),maxY=0;
 for(let tick=0;tick<300;tick++){
  const input=botInput(brain,participant('bot',p),[],map,tick);
  assert.equal(input.jump,false);assert.equal(input.fire,false);
  p=stepController(p,input,1/30,map);maxY=Math.max(maxY,p.y);assert.ok(canStandAt(p.x,p.y,p.z,map));
 }
 assert.ok(maxY>2.35,'patrol must reach the upper floor');
});

test('both real Relay decks have controller-followable routes from their underpasses and training spawn',()=>{
 const relay=MAPS.relay,nav=navigationFor(relay);
 for(const z of [-26.5,26.5]){
  const top=at(0,2.4,z),under=at(0,0,z);
  for(const from of [at(relay.trainingSpawn.x,0,relay.trainingSpawn.z),under]){
   assert.ok(separation(follow(relay,from,nav.route(from,top)),top)<.2);
  }
  assert.ok(separation(follow(relay,top,nav.route(top,under)),under)<.2);
 }
});

test('Relay bots complete both upper-level patrol destinations with their normal waypoint tolerance',()=>{
 const relay=MAPS.relay;
 for(const [index,z] of [-26.5,26.5].entries()){
  const brain=newBotBrain(0);brain.patrol=index-1;
  let p=at(relay.trainingSpawn.x,0,relay.trainingSpawn.z),reached=false;
  for(let tick=0;tick<1200&&!reached;tick++){
   const input=botInput(brain,participant('bot',p),[],relay,tick);
   p=stepController(p,input,1/30,relay);
   assert.ok(canStandAt(p.x,p.y,p.z,relay));
   reached=Math.abs(p.y-2.4)<.05&&Math.hypot(p.x,p.z-z)<.6;
  }
  assert.ok(reached,'bot must reach '+z+'m deck using normal patrol controls');
 }
});
