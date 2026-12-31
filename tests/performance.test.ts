import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AdaptiveResolution,FrameGate,inputInterval,remotePoseInterval,InputCadence,FrameTiming} from '../client/performance.ts';
import {snapshotStride,TICK_RATE} from '../shared/net.ts';
test('idle frame budget caps menu rendering and resumes immediately on activity',()=>{
 const gate=new FrameGate();let menu=0,active=0;
 for(let i=0;i<120;i++)if(gate.accept(i*1000/60,false,false))menu++;
 assert.ok(menu>=20&&menu<=25,menu.toString());
 for(let i=120;i<180;i++)if(gate.accept(i*1000/60,true,false))active++;
 assert.equal(active,60);assert.equal(gate.accept(3001,true,true),false);assert.equal(gate.accept(3010,true,false),true);
});
test('adaptive scale drops promptly, requires sustained high FPS before raising',()=>{
 const a=new AdaptiveResolution();assert.equal(a.sample(20),.625);assert.equal(a.sample(15),.5);assert.equal(a.sample(10),.5);
 assert.equal(a.sample(61),.5);assert.equal(a.sample(62),.5);assert.equal(a.sample(63),.625);
 a.sample(61);a.resetTrend();assert.equal(a.sample(61),.625);assert.equal(a.sample(NaN),.625);
});
test('active network cadence stays intact, idle and far pose work is bounded',()=>{
 assert.equal(TICK_RATE/snapshotStride('playing'),15);assert.equal(TICK_RATE/snapshotStride('lobby'),5);
 assert.equal(TICK_RATE/snapshotStride('warmup'),10);assert.equal(inputInterval(false),200);
 assert.equal(inputInterval(true),1000/30);assert.equal(remotePoseInterval(8,true),0);
 assert.equal(remotePoseInterval(18,true),1/20);assert.equal(remotePoseInterval(18,false),0);assert.equal(remotePoseInterval(30,false),1/12);
});

import {LocalMotion,PREDICTION_STALE_MS} from '../client/local-motion.ts';
import {MAPS} from '../shared/maps.ts';
import {idleInput} from '../shared/net.ts';
import {canStandAt} from '../shared/controller.ts';
const openMap={...MAPS.hangar,obstacles:[],half:100};
const start={x:0,y:0,z:0,vy:0,grounded:true};
test('input cadence sustains 30 Hz on 60/144 Hz displays and does not burst after stalls',()=>{
 for(const hz of [60,144]){const cadence=new InputCadence();let count=0;for(let i=0;i<hz*5;i++)if(cadence.ready(i*1000/hz+(i%3)*.015,true))count++;assert.ok(Math.abs(count-150)<=1,String(count));}
 const c=new InputCadence();assert.equal(c.ready(0,true),true);assert.equal(c.ready(16,true),false);assert.equal(c.ready(800,true),true);assert.equal(c.ready(801,true),false);assert.equal(c.ready(802,false),true);assert.equal(c.ready(900,false),false);assert.equal(c.ready(1002,false),true);
});
test('continuous local prediction advances every frame and smooths uneven snapshots without reversing movement',()=>{
 const motion=new LocalMotion();motion.reset(start);const input={...idleInput(),forward:1,sprint:true};let previous=0;
 for(let i=1;i<=120;i++){
  const t=i/60;motion.advance(input,1/60,openMap);
  if(i%4===0||i%13===0){const before=motion.position!.z;motion.correct({...start,z:-9*t+(i%8===0?.12:-.12)},openMap);assert.equal(motion.position!.z,before);}
  const z=motion.position!.z,delta=previous-z;assert.ok(delta>.09&&delta<.21,JSON.stringify({i,delta,z}));previous=z;
 }
 assert.ok(Math.abs(motion.position!.z+18)<.35);
 motion.correct({...start,x:20,z:10},openMap,true);assert.equal(motion.position!.x,20);assert.equal(motion.correction,0);
 motion.reset();assert.equal(motion.position,undefined);assert.ok(PREDICTION_STALE_MS<500);
});
test('visual correction respects collision and held jump does not repeatedly launch',()=>{
 const map={...openMap,obstacles:[{x:0,z:-2,width:4,depth:1,height:3}]};
 const motion=new LocalMotion();motion.reset(start);for(let i=0;i<60;i++)motion.advance({...idleInput(),forward:1},1/60,map);
 assert.ok(canStandAt(motion.position!.x,motion.position!.y,motion.position!.z,map));assert.ok(motion.position!.z>=-1.12);
 motion.reset(start);let max=0;for(let i=0;i<120;i++){motion.advance({...idleInput(),jump:true},1/60,openMap);max=Math.max(max,motion.position!.y);}
 assert.ok(max>.5);assert.equal(motion.position!.y,0);assert.equal(motion.position!.grounded,true);
});
test('frame timing distinguishes occasional long frames from healthy average FPS',()=>{
 const timing=new FrameTiming();for(let i=0;i<59;i++)timing.add(16.6);timing.add(58);const s=timing.summary();assert.equal(s.p95,16.6);assert.equal(s.max,58);assert.equal(s.slow,1);timing.reset();assert.deepEqual(timing.summary(),{p95:0,max:0,slow:0});
});

test('render prediction uses the same movement modifier as authoritative controller and replay',()=>{
 const map={...openMap},input={...idleInput(),forward:1,sprint:true};
 for(const [id,speed] of [['scout',1.15],['engineer',.9],['specter',1.05],['vanguard',1]] as const){
  const motion=new LocalMotion();motion.reset(start);for(let i=0;i<60;i++)motion.advance(input,1/60,map,id);assert.ok(Math.abs(motion.position!.z+9*speed)<1e-8);
 }
});
