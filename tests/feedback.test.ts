import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Footsteps,surfaceAt,spatialMix} from '../client/feedback.ts';
import {renderCue,ambientSamples} from '../client/audio.ts';
import type {Cue} from '../client/audio.ts';
import {HitSparks,WeaponTrail,flashGeometry} from '../client/effects.ts';
import {WEAPONS} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
import {weaponFeedback} from '../client/weapon-feedback.ts';
import {weaponReloadCue,weaponImpactCue} from '../client/audio.ts';
import {ViewModel} from '../client/viewmodel.ts';

test('step cadence uses actual grounded movement, not held inputs or teleports',()=>{
 const f=new Footsteps();f.sample({x:0,z:0,grounded:true});
 for(let i=1;i<=20;i++)f.sample({x:i*.2,z:0,grounded:true});
 assert.equal(f.count,2);
 for(let i=0;i<20;i++)assert.equal(f.sample({x:4,z:0,grounded:true}).step,false);
 assert.equal(f.sample({x:4,z:0,grounded:false}).jump,true);
 assert.equal(f.sample({x:4.8,z:0,grounded:true}).land,true);
 assert.equal(f.sample({x:25,z:0,grounded:true}).step,false);
 assert.equal(surfaceAt('hangar',0,0),'metal');assert.equal(surfaceAt('relay',0,0),'concrete');
});
test('spatial cue attenuation and stereo direction are bounded',()=>{
 const a={x:0,z:0,yaw:0};assert.deepEqual(spatialMix(a,{x:0,z:0}),{gain:1,pan:0});
 assert.equal(spatialMix(a,{x:3,z:0}).pan,1);assert.equal(spatialMix(a,{x:-3,z:0}).pan,-1);
 assert.ok(spatialMix(a,{x:20,z:0}).gain<spatialMix(a,{x:2,z:0}).gain);
 assert.equal(spatialMix(a,{x:31,z:0}).gain,0);assert.equal(spatialMix(a,{x:NaN,z:0}).gain,0);
});
test('original audio buffers are finite, bounded, tapered and distinct',()=>{
 const ids:Cue[]=['shot','spark','ion','arc','flare','prism','glint','echo','step-metal','step-concrete','impact-metal','impact-concrete','reload','kill'];
 const fingerprints=new Set<string>();
 for(const id of ids){const a=renderCue(id);assert.ok(a.length>1000);assert.equal(Math.abs(a[0]),0);assert.ok(Math.abs(a[a.length-1])<.005);assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));fingerprints.add(Array.from(a.slice(200,208)).join(','));}
 assert.equal(fingerprints.size,ids.length);
 for(const map of ['hangar','relay'] as const){const a=ambientSamples(map);assert.equal(a.length,44100);assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<.25));}
});
test('impact and confirmed-hit effects have a hard particle and mark budget',()=>{
 const scene=new THREE.Scene(),fx=new HitSparks(scene);
 for(let i=0;i<180;i++){fx.burst(0,1,0,0xe3bb83);fx.impact(0,1,0,new THREE.Vector3(0,1,0),i%2?'metal':'concrete');}
 fx.update(.016);assert.equal(fx.hits,180);assert.equal(fx.impacts,180);assert.ok(fx.particles>0&&fx.particles<=160);assert.ok(fx.markCount<=24);
 fx.impact(0,0,0,new THREE.Vector3(0,0,0),'metal');assert.equal(fx.impacts,180);
 for(let i=0;i<100;i++)fx.update(.1);assert.equal(fx.particles,0);assert.equal(fx.markCount,0);
 fx.clear();assert.equal(fx.markCount,0);
});

test('eight distinct cosmetic identities use bounded shapes, motion, audio and reusable traces',()=>{
 const ids=Object.keys(WEAPONS) as WeaponId[],scene=new THREE.Scene(),trail=new WeaponTrail(scene),fx=new HitSparks(scene),view=new ViewModel(),fingerprints=new Set<string>();
 for(const id of ids){
  const f=weaponFeedback(id);assert.ok(f.duration>.04&&f.duration<=.15);assert.ok(f.particles<=24&&f.traceWidth<=.07);assert.ok(f.recovery>=8&&f.recovery<=24);
  const g=flashGeometry(id);assert.ok(g.getAttribute('position').count<=60);g.dispose();
  view.setWeapon(id);view.fire();view.update(.016,false,false,false,0,true);assert.equal(view.flash.visible,true);assert.equal((view.flash.material as THREE.MeshBasicMaterial).color.getHex(),WEAPONS[id].color);
  view.update(.016,false,false,false,0,true,true);assert.equal(view.flash.visible,false);
  for(const cue of [weaponReloadCue(id),weaponImpactCue(id)]){const a=renderCue(cue);assert.ok(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=1));fingerprints.add(Array.from(a.slice(200,216)).join(','));}
  trail.show(new THREE.Vector3(),new THREE.Vector3(0,0,-5),id);assert.equal(trail.group.visible,true);assert.equal(trail.group.children.length,3);
  trail.group.traverse(o=>{o.updateMatrix();assert.ok(o.matrix.elements.every(Number.isFinite));});
  trail.update(.25);assert.equal(trail.group.visible,false);
  trail.show(new THREE.Vector3(),new THREE.Vector3(0,0,-5),id,true);assert.equal(trail.group.children.filter(o=>o.visible).length,1);trail.clear();
  for(let i=0;i<30;i++){fx.burst(0,1,0,WEAPONS[id].color,id);fx.impact(0,1,0,new THREE.Vector3(0,1,0),'metal',id);}
  fx.update(.01);assert.ok(fx.particles<=160);assert.ok(fx.markCount<=24);
 }
 assert.equal(fingerprints.size,16);assert.equal(new Set(ids.map(id=>weaponFeedback(id).label)).size,8);
});
