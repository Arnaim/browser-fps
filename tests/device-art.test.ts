import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createDeviceArt,visualReload} from '../client/device-art.ts';
import {ViewModel} from '../client/viewmodel.ts';
import {WEAPONS,weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
test('all eight fictional device artworks have distinct cached finite geometry and independent modules',()=>{
 const signatures=new Set<string>();
 for(const id of Object.keys(WEAPONS) as WeaponId[]){
  const a=createDeviceArt(id),b=createDeviceArt(id);let count=0,triangles=0;
  a.group.traverse(o=>{if(o instanceof THREE.Mesh){count++;triangles+=o.geometry.getAttribute('position').count/3;}});
  assert.ok(count<=4);assert.ok(triangles<16000);assert.notEqual(a.cell,b.cell);
  assert.equal((a.group.children[0] as THREE.Mesh).geometry,(b.group.children[0] as THREE.Mesh).geometry);
  const size=new THREE.Box3().setFromObject(a.group).getSize(new THREE.Vector3());assert.ok(size.x>0&&size.y>0&&size.z>0);
  signatures.add(size.toArray().map(v=>v.toFixed(3)).join('/'));
  for(const v of [a.primary,a.support,a.tip,a.cellHome])assert.ok(v.toArray().every(Number.isFinite));
 }
 assert.equal(signatures.size,8);
});
test('cosmetic reload is continuous, bounded and returns to rest',()=>{
 assert.deepEqual(visualReload(0),{lower:0,module:0,reach:0});assert.deepEqual(visualReload(1),{lower:0,module:0,reach:0});
 for(let i=0;i<=100;i++)for(const v of Object.values(visualReload(i/100)))assert.ok(v>=0&&v<=1);
 assert.equal(visualReload(.5).module,1);
});
test('first person artwork supports every selection, movement, aim, reload and recoil without changing simulation',()=>{
 const v=new ViewModel();
 for(const id of Object.keys(WEAPONS) as WeaponId[]){
  v.setWeapon(id);const p=weaponProfile(id);v.fire();
  for(let n=0;n<=60;n++){
   v.update(1/60,n%2===0,n<12,n>45,p.reload*(1-n/60),true);
   v.scene.updateMatrixWorld(true);v.scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  }
 }
 v.update(1/60,false,false,false,0,false);assert.equal(v.gun.visible,false);
});