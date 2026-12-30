import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {Footsteps,surfaceAt,spatialMix} from '../client/feedback.ts';
import {renderCue,ambientSamples} from '../client/audio.ts';
import type {Cue} from '../client/audio.ts';
import {HitSparks} from '../client/effects.ts';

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
