import {test} from 'node:test';
import assert from 'node:assert/strict';
import {AdaptiveResolution,FrameGate,inputInterval,remotePoseInterval} from '../client/performance.ts';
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
