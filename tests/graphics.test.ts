import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {graphicsProfile,cosmeticCount} from '../client/graphics.ts';
import {applyEnvironmentFiltering} from '../client/graphics-textures.ts';
test('graphics tiers scale cosmetics independently and preserve existing saved values',()=>{
 assert.deepEqual(graphicsProfile('auto',.5),{scale:.5,anisotropy:1,particles:.5});
 assert.deepEqual(graphicsProfile('.75',1),{scale:.75,anisotropy:1,particles:.5});
 assert.deepEqual(graphicsProfile('1',.5),{scale:1,anisotropy:2,particles:1});
 assert.deepEqual(graphicsProfile('1.25',.5),{scale:1.25,anisotropy:8,particles:1.25});
 assert.deepEqual(graphicsProfile('1.5',.5),{scale:1.5,anisotropy:16,particles:1.5});
 assert.deepEqual(graphicsProfile('0.5',1,'ultra','high'),{scale:.5,anisotropy:16,particles:1.25});
 assert.equal(graphicsProfile('9',1).scale,1.5);
 assert.equal(graphicsProfile('invalid',1).scale,.75);
 assert.equal(cosmeticCount(8,.5),4);assert.equal(cosmeticCount(8,1.5),12);
 assert.equal(cosmeticCount(1,.5),1);assert.equal(cosmeticCount(0,1),0);
});
test('filtering respects device limit, updates shared textures once and retains mesh geometry',()=>{
 const root=new THREE.Group(),texture=new THREE.Texture(),geometry=new THREE.BoxGeometry(),material=new THREE.MeshStandardMaterial({map:texture});
 const a=new THREE.Mesh(geometry,material),b=new THREE.Mesh(geometry,material);root.add(a,b);
 assert.equal(applyEnvironmentFiltering(root,16,4),4);assert.equal(texture.anisotropy,4);
 const version=texture.version;applyEnvironmentFiltering(root,16,4);assert.equal(texture.version,version);
 assert.equal(applyEnvironmentFiltering(root,1,4),1);
 assert.equal(texture.anisotropy,1);assert.equal(a.geometry,geometry);assert.equal(b.visible,true);
 material.dispose();texture.dispose();geometry.dispose();
});
