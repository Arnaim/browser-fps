import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Obstacle } from '../shared/arena.ts';
import { PLAYER_RADIUS } from '../shared/arena.ts';
import { MAPS } from '../shared/maps.ts';
import type { ArenaMap } from '../shared/maps.ts';
import { canStandAt,CONTACT_TOLERANCE,PLAYER_HEIGHT,STEP_HEIGHT,stepController,supportHeights } from '../shared/controller.ts';
import type { Controller,MoveInput } from '../shared/controller.ts';
import { rayObstacle } from '../shared/geometry.ts';
import { compactSnapshot,targetHit } from '../shared/net.ts';
import type { PlayerSnapshot } from '../shared/net.ts';
import { reconcile } from '../shared/prediction.ts';
import { RELAY_DECKS,RELAY_TRAVERSAL } from '../shared/relay-vertical.ts';
import { freshRound } from '../shared/matches.ts';
import { LocalMotion } from '../client/local-motion.ts';

const idle:MoveInput={forward:0,strafe:0,yaw:0,sprint:false,jump:false,aim:false};
const standing=(x=0,y=0,z=0):Controller=>({x,y,z,vy:0,grounded:true});
const arena=(obstacles:Obstacle[]):ArenaMap=>({...MAPS.hangar,half:20,obstacles,trainingSpawn:{x:-5,z:0}});
const deck:Obstacle={x:0,z:0,width:4,depth:4,baseY:2.15,height:.25};

test('elevated decks expose both levels and enforce the real underside clearance',()=>{
 const map=arena([deck]);
 assert.deepEqual(supportHeights(0,0,map),[0,2.4]);
 assert.ok(canStandAt(0,0,0,map));
 assert.ok(canStandAt(0,2.4,0,map));
 assert.equal(canStandAt(0,.5,0,map),false);
 assert.equal(canStandAt(0,2.2,0,map),false);
 const low=arena([{...deck,baseY:1.7}]);
 assert.equal(canStandAt(0,0,0,low),false);
 assert.deepEqual(supportHeights(0,0,low),[1.95]);
});

for(const axis of ['x','z'] as const)for(const direction of [-1,1] as const){
 test(`walk up and down a ${axis}/${direction} ramp without jumping or losing support`,()=>{
  const ramp:Obstacle={x:0,z:0,width:axis==='x'?7.2:3.2,depth:axis==='z'?7.2:3.2,height:2.4,ramp:{axis,direction}};
  const platform:Obstacle={x:axis==='x'?direction*5.6:0,z:axis==='z'?direction*5.6:0,width:axis==='x'?4:3.2,depth:axis==='z'?4:3.2,baseY:2.15,height:.25};
  const map=arena([ramp,platform]),move={...idle,strafe:axis==='x'?direction:0,forward:axis==='z'?-direction:0};
  let p=standing(axis==='x'?-direction*4.5:0,0,axis==='z'?-direction*4.5:0);
  for(let tick=0;tick<50;tick++){
   const q=stepController(p,move,1/30,map);
   assert.ok(q.grounded);assert.ok(canStandAt(q.x,q.y,q.z,map));assert.ok(q.y>=p.y-1e-8);p=q;
  }
  assert.ok(Math.abs(p.y-2.4)<1e-8);
  for(let tick=0;tick<50;tick++){
   const q=stepController(p,{...move,strafe:-move.strafe,forward:-move.forward},1/30,map);
   assert.ok(q.grounded);assert.ok(q.y<=p.y+1e-8);p=q;
  }
  assert.equal(p.y,0);
 });
}

test('eight 30 cm stair risers are traversable in both directions with a normal walk',()=>{
 const steps:Obstacle[]=Array.from({length:8},(_,i)=>({x:(i+.5)*.55,z:0,width:.55,depth:3.2,height:(i+1)*.3}));
 const map=arena([...steps,{x:5.9,z:0,width:3,depth:3.2,baseY:2.15,height:.25}]);
 let p=standing(-1);
 for(let tick=0;tick<35;tick++){
  const q=stepController(p,{...idle,strafe:1},1/30,map);assert.ok(q.grounded);assert.ok(q.y-p.y<=STEP_HEIGHT+1e-8);p=q;
 }
 assert.ok(p.x>5.8);assert.ok(Math.abs(p.y-2.4)<1e-8);
 for(let tick=0;tick<35;tick++){p=stepController(p,{...idle,strafe:-1},1/30,map);assert.ok(p.grounded);}
 assert.equal(p.y,0);assert.ok(p.x<-.9);
});

test('a tall step, a ramp high face and a low ceiling cannot be walked through',()=>{
 for(const obstacle of [
  {x:0,z:0,width:2,depth:3,height:STEP_HEIGHT+.02},
  {x:0,z:0,width:2,depth:3,height:2.4,ramp:{axis:'x',direction:-1}},
 ] as Obstacle[]){
  const map=arena([obstacle]);let p=standing(-2);
  for(let tick=0;tick<30;tick++)p=stepController(p,{...idle,strafe:1},.05,map);
  assert.ok(p.x<=-1-PLAYER_RADIUS+1e-8);assert.equal(p.y,0);
 }
 const map=arena([{x:0,z:0,width:2,depth:3,height:.3},{x:0,z:0,width:2,depth:3,baseY:2,height:.2}]);
 let p=standing(-2);for(let tick=0;tick<30;tick++)p=stepController(p,{...idle,strafe:1},.05,map);
 assert.ok(p.x<=-1-PLAYER_RADIUS+1e-8);assert.equal(p.y,0);
});

test('jumping beneath a deck stops at its underside and returns to the lower level',()=>{
 const map=arena([deck]);let p=standing(),peak=0;
 p=stepController(p,{...idle,jump:true},1/30,map);
 for(let tick=0;tick<90;tick++){
  peak=Math.max(peak,p.y);assert.ok(p.y+PLAYER_HEIGHT<=2.15+1e-8);assert.ok(canStandAt(p.x,p.y,p.z,map));
  p=stepController(p,idle,1/30,map);
 }
 assert.ok(peak>.25);assert.equal(p.y,0);assert.ok(p.grounded);
});

test('falling lands on a raised slab, and leaving it falls to the lower floor',()=>{
 const map=arena([deck]);let p={...standing(0,5),grounded:false,vy:-30};
 for(let tick=0;tick<10;tick++)p=stepController(p,idle,.05,map);
 assert.equal(p.y,2.4);assert.ok(p.grounded);
 let wasAirborne=false;
 for(let tick=0;tick<50;tick++){
  p=stepController(p,{...idle,strafe:1},1/30,map);wasAirborne||=!p.grounded;
 }
 assert.ok(wasAirborne);assert.equal(p.y,0);assert.ok(p.grounded);
});

test('a sprint cannot tunnel through a thin raised railing on a large input frame',()=>{
 const map=arena([{...deck,width:10},{x:2,z:0,width:.08,depth:4,baseY:2.4,height:.9}]);
 let p=standing(1.3,2.4);
 for(let tick=0;tick<10;tick++)p=stepController(p,{...idle,forward:1,yaw:-Math.PI/2,sprint:true},5,map);
 assert.ok(p.x<=2-.04-PLAYER_RADIUS+1e-8);assert.equal(p.y,2.4);assert.ok(p.grounded);
});

test('ramp ray intersection follows the sloped face instead of its enclosing box',()=>{
 for(const axis of ['x','z'] as const)for(const direction of [-1,1] as const){
  const ramp:Obstacle={x:0,z:0,width:axis==='x'?7.2:3.2,depth:axis==='z'?7.2:3.2,height:2.4,ramp:{axis,direction}};
  const origin={x:axis==='x'?-direction*5:0,y:1.8,z:axis==='z'?-direction*5:0};
  const ray={x:axis==='x'?direction:0,y:0,z:axis==='z'?direction:0};
  assert.ok(Math.abs(rayObstacle(origin,ray,ramp)!-6.8)<1e-8);
  const sideOrigin={x:axis==='x'?-direction*2.5:-5,y:1.6,z:axis==='z'?-direction*2.5:-5};
  const sideRay={x:axis==='z'?1:0,y:0,z:axis==='x'?1:0};
  assert.equal(rayObstacle(sideOrigin,sideRay,ramp),null);
 }
});

test('shared hits pass under elevated decks but stop at raised solid cover',()=>{
 const map=arena([deck]),shooter=standing(0,0,6),target=standing(0,0,-6);
 assert.equal(targetHit(shooter,0,0,[{id:'underpass',position:target}],map),'underpass');
 assert.equal(rayObstacle({x:0,y:2.3,z:6},{x:0,y:0,z:-1},deck),4);
 const raised=arena([{x:0,z:0,width:4,depth:.2,baseY:2.4,height:1.8}]);
 assert.equal(targetHit(standing(0,2.4,6),0,0,[{id:'covered',position:standing(0,2.4,-6)}],raised),null);
 assert.equal(targetHit(shooter,0,0,[{id:'below',position:target}],raised),'below');
});

test('authoritative movement and bounded client replay agree through a ramp transition',()=>{
 const map=arena([{x:0,z:0,width:7.2,depth:3.2,height:2.4,ramp:{axis:'x',direction:1}},{x:5.6,z:0,width:4,depth:3.2,baseY:2.15,height:.25}]);
 const input={...idle,strafe:1};let authoritative=standing(-4.5);
 for(let n=0;n<38;n++)authoritative=stepController(authoritative,input,1/30,map);
 let expected=authoritative;const pending=[];
 for(let n=39;n<=50;n++){expected=stepController(expected,input,1/30,map);pending.push({sequence:n,input});}
 assert.deepEqual(reconcile(authoritative,pending,38,map).position,expected);
 assert.equal(expected.y,2.4);
});

test('both Crimson Relay decks have working ramp and stair approaches plus open ground underpasses',()=>{
 for(const deck of RELAY_DECKS){
  const map=MAPS.relay;
  let p=standing(deck.end*14.2,0,deck.z);
  for(let tick=0;tick<45;tick++){p=stepController(p,{...idle,strafe:-deck.end},1/30,map);assert.ok(p.grounded);}
  assert.ok(Math.abs(p.x-deck.end*5.2)<1e-7);assert.equal(p.y,2.4);
  for(let tick=0;tick<45;tick++){p=stepController(p,{...idle,strafe:deck.end},1/30,map);assert.ok(p.grounded);}
  assert.equal(p.y,0);
  p=standing(-deck.end*11.2,0,deck.z);
  for(let tick=0;tick<30;tick++){p=stepController(p,{...idle,strafe:deck.end},1/30,map);assert.ok(p.grounded);}
  assert.ok(Math.abs(p.x+deck.end*5.2)<1e-7);assert.equal(p.y,2.4);
  for(let tick=0;tick<30;tick++){p=stepController(p,{...idle,strafe:-deck.end},1/30,map);assert.ok(p.grounded);}
  assert.equal(p.y,0);
  p=standing(0,0,deck.z-3);
  for(let tick=0;tick<30;tick++){p=stepController(p,{...idle,forward:-1},1/30,map);assert.equal(p.y,0);assert.ok(p.grounded);}
  assert.ok(Math.abs(p.z-(deck.z+3))<1e-7);
 }
});

test('millimetre snapshots preserve ramp supports and touching stair edges through replay and LocalMotion',()=>{
 const compact=(position:Controller)=>{
  const player:PlayerSnapshot={...position,id:'local',name:'Local',operator:'vanguard',weapon:'pulse',slot:'primary',stowedWeapon:'glint',stowedAmmo:12,team:'none',bot:false,ready:true,ack:40,yaw:0,pitch:0,health:100,ammo:24,reserve:96,reload:0,respawn:0,kills:0,deaths:0,shots:0,hits:0,connected:true};
  return compactSnapshot({map:'relay',tick:50,round:freshRound('ffa'),players:[player]}).players[0];
 };
 const map=MAPS.relay;
 for(const deck of RELAY_DECKS)for(const offset of [8.1234,9.9996,10,11.2347]){
  const x=deck.end*offset,z=deck.z+.0004,y=supportHeights(x,z,map).find(h=>h>0&&h<2.4)!;
  const precise=standing(x,y,z),wire=compact(precise);
  assert.ok(canStandAt(wire.x,wire.y,wire.z,map));
  const support=supportHeights(wire.x,wire.z,map).find(h=>Math.abs(h-wire.y)<=CONTACT_TOLERANCE)!;
  const empty=reconcile(wire,[],wire.ack,map);
  assert.ok(empty.position.grounded);assert.ok(canStandAt(empty.position.x,empty.position.y,empty.position.z,map));
  const replay=reconcile(wire,Array.from({length:6},(_,i)=>({sequence:wire.ack+i+1,input:idle})),wire.ack,map);
  assert.equal(replay.position.y,support);assert.equal(replay.position.vy,0);assert.ok(replay.position.grounded);
  const motion=new LocalMotion();motion.reset(empty.position);
  for(let frame=0;frame<60;frame++){
   if(frame%4===0)motion.correct(reconcile(compact(precise),[],wire.ack,map).position,map);
   const shown=motion.advance(idle,1/60,map)!;
   assert.ok(shown.grounded);assert.equal(shown.vy,0);
   assert.ok(Math.abs(shown.y-support)<=CONTACT_TOLERANCE);
   assert.ok(canStandAt(shown.x,shown.y,shown.z,map));
  }
  // A bad state centimetres inside the ramp is not promoted onto its surface.
  const embedded={...precise,y:precise.y-.02};
  assert.equal(canStandAt(embedded.x,embedded.y,embedded.z,map),false);
  const rejected=stepController(embedded,idle,1/30,map);
  assert.ok(rejected.y<precise.y-.01);assert.equal(rejected.grounded,false);
 }
 for(const deck of RELAY_DECKS)for(const step of RELAY_TRAVERSAL.filter(o=>o.kind==='step'&&o.z===deck.z)){
  const x=step.x-deck.end*(step.width/2+PLAYER_RADIUS+.0004),z=deck.z;
  const y=supportHeights(x,z,map).at(-1)!;
  const wire=compact(standing(x,y,z));
  assert.ok(canStandAt(wire.x,wire.y,wire.z,map));
  const replay=reconcile(wire,[{sequence:wire.ack+1,input:idle}],wire.ack,map);
  assert.ok(Math.abs(replay.position.y-y)<1e-8);assert.ok(replay.position.grounded);
  const motion=new LocalMotion();motion.reset(replay.position);
  for(let frame=0;frame<6;frame++){
   const shown=motion.advance(idle,1/60,map)!;
   assert.ok(shown.grounded);assert.ok(Math.abs(shown.y-y)<1e-8);assert.equal(shown.vy,0);
  }
 }
});
