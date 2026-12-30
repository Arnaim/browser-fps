import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {HumanRig} from '../client/human-rig.ts';
import {Avatar} from '../client/avatar.ts';
import {OPERATORS} from '../shared/operators.ts';
import type {OperatorId} from '../shared/operators.ts';
test('four human operators use bounded, cached articulated geometry',()=>{
 for(const id of Object.keys(OPERATORS) as OperatorId[]){
  const rig=new HumanRig(id),second=new HumanRig(id);rig.body.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(rig.body),size=bounds.getSize(new THREE.Vector3());
  assert.ok(bounds.min.y>-.08&&bounds.min.y<.12,JSON.stringify(bounds));
  assert.ok(size.y>1.64&&size.y<1.86,JSON.stringify(size));
  let meshes=0,triangles=0;
  rig.body.traverse(o=>{if(o instanceof THREE.Mesh){meshes++;triangles+=o.geometry.getAttribute('position').count/3;}});
  assert.ok(meshes<=16);assert.ok(triangles<45000,triangles.toString());
  assert.notEqual(rig.torso,second.torso);
  assert.equal((rig.torso.children[0] as THREE.Mesh).geometry,(second.torso.children[0] as THREE.Mesh).geometry);
 }
});
test('human rig follows running, strafing, jumping, landing and reload without nonfinite transforms',()=>{
 const a=new Avatar('scout');
 for(const [speed,grounded,pitch,reload,x,z] of [[0,true,0,false,0,-1],[6,true,.5,false,0,-1],[6,true,-.4,false,1,0],[9,false,.2,false,0,-1],[0,true,0,true,0,0]] as const){
  for(let i=0;i<30;i++)a.animate(1/60,speed,grounded,pitch,reload,x,z);
  a.group.updateMatrixWorld(true);a.group.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  assert.equal(a.group.userData.pose,!grounded?'airborne':reload?'reload':speed>.35?'moving':'idle');
  for(const l of [...a.rig.arms,...a.rig.legs]){
   assert.ok(Math.abs(l.upper.position.distanceTo(l.lower.position)-l.length1)<1e-5);
   assert.ok(Math.abs(l.lower.position.distanceTo(l.end.position)-l.length2)<1e-5);
  }
 }
 a.setAlive(false);assert.equal(a.group.visible,false);a.setAlive(true);assert.equal(a.group.visible,true);a.dispose();assert.equal(a.group.children.length,0);
});
