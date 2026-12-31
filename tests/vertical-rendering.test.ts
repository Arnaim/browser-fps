import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {addRelayTraversal} from '../client/relay-traversal.ts';
import {RELAY_DECKS,RELAY_TRAVERSAL} from '../shared/relay-vertical.ts';
import {rayObstacle} from '../shared/geometry.ts';

test('rendered Relay decks, ramps, stairs and cover agree with authoritative ray geometry',()=>{
 const root=new THREE.Group(),blockers:THREE.Mesh[]=[];
 addRelayTraversal(root,blockers);root.updateMatrixWorld(true);
 assert.equal(root.userData.relayDecks,2);assert.equal(root.userData.relayRamps,2);
 assert.equal(root.userData.relayStairs,2);assert.equal(root.userData.relaySteps,16);
 assert.equal(root.userData.relayTraversalSolids,RELAY_TRAVERSAL.length);
 assert.ok(root.userData.relayTraversalBatches<=8);
 assert.equal(blockers.reduce((sum,b)=>sum+(b instanceof THREE.InstancedMesh?b.count:1),0),RELAY_TRAVERSAL.length);
 let checks=0;
 for(const deck of RELAY_DECKS){
  const origins=[
   new THREE.Vector3(15,1.65,deck.z),new THREE.Vector3(-15,1.65,deck.z),
   new THREE.Vector3(0,1.65,deck.z-deck.end*5),new THREE.Vector3(0,1.65,deck.z),
   new THREE.Vector3(0,4.05,deck.z-deck.end*5),new THREE.Vector3(0,6,deck.z)
  ];
  const targets=RELAY_TRAVERSAL.filter(o=>o.id.startsWith(deck.id)).map(o=>new THREE.Vector3(o.x,(o.baseY??0)+o.height*.53,o.z));
  targets.push(new THREE.Vector3(0,1.65,deck.z+deck.end*6),new THREE.Vector3(deck.end*11,1.65,deck.z));
  for(const origin of origins)for(const target of targets){
   const direction=target.clone().sub(origin).normalize();
   const expected=Math.min(...RELAY_TRAVERSAL.map(o=>rayObstacle(origin,direction,o)??Infinity));
   const hit=new THREE.Raycaster(origin,direction,0,60).intersectObjects(blockers,false)[0];
   const actual=hit?.distance??Infinity;
   assert.ok(actual===expected||Math.abs(actual-expected)<.0001,
    `${deck.id}: ${origin.toArray()} -> ${target.toArray()}: visible=${actual}, shared=${expected}`);
   checks++;
  }
 }
 assert.ok(checks>=200);
});
