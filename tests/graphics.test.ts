import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {graphicsProfile,cosmeticCount} from '../client/graphics.ts';
import {applyEnvironmentFiltering,EnvironmentFilterGate,environmentAssetRevision} from '../client/graphics-textures.ts';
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

test('map texture filter gate avoids repeated scene scans yet catches all asynchronous model loads',()=>{
 const root=new THREE.Group(),texture=new THREE.Texture(),geometry=new THREE.BoxGeometry(),material=new THREE.MeshStandardMaterial({map:texture});
 root.add(new THREE.Mesh(geometry,material));
 const gate=new EnvironmentFilterGate();
 assert.equal(gate.sync(root,16,4),4);assert.equal(gate.scans,1);assert.equal(texture.anisotropy,4);
 for(let i=0;i<300;i++)assert.equal(gate.sync(root,16,4),4);
 assert.equal(gate.scans,1,'stable map must not be re-traversed on every FPS sample');
 assert.equal(environmentAssetRevision(root),0);
 // Models are attached asynchronously; all three arenas report loads using
 // their existing userData counters, avoiding any map-specific rendering path.
 const loaded=new THREE.Texture(),loadedMaterial=new THREE.MeshStandardMaterial({map:loaded});
 const newModel=new THREE.Mesh(geometry,loadedMaterial);root.add(newModel);
 root.userData.districtModels=1;
 assert.equal(environmentAssetRevision(root),1);
 assert.equal(gate.sync(root,16,4),4);assert.equal(loaded.anisotropy,4);assert.equal(gate.scans,2);
 root.userData.vendorProps=1;assert.equal(gate.sync(root,16,4),4);assert.equal(gate.scans,3);
 root.userData.relayDetailProps=1;assert.equal(gate.sync(root,16,4),4);assert.equal(gate.scans,4);
 assert.equal(gate.sync(root,1,4),1);assert.equal(gate.scans,5);assert.equal(texture.anisotropy,1);
 const other=new THREE.Group();assert.equal(gate.sync(other,1,4),1);assert.equal(gate.scans,6);
 assert.equal(gate.sync(other,1,4),1);assert.equal(gate.scans,6);
 texture.dispose();loaded.dispose();geometry.dispose();material.dispose();loadedMaterial.dispose();
});
