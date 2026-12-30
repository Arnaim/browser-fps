import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { Client } from 'colyseus.js';
import type { Room } from 'colyseus.js';
import { NET_PROTOCOL,idleInput } from '../shared/net.ts';
import type { Snapshot } from '../shared/net.ts';
const sleep=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
async function until(fn:()=>boolean,timeout=7000){const deadline=Date.now()+timeout;while(!fn()){if(Date.now()>deadline)throw new Error('Timed out waiting for multiplayer state');await sleep(30);}}
test('two independent network clients share a private room, move and fight authoritatively',{timeout:30000},async()=>{
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const addr=probe.address();assert.ok(addr&&typeof addr==='object');const port=addr.port;await new Promise<void>(r=>probe.close(()=>r()));
 const child=spawn(process.execPath,['--experimental-strip-types','server/index.ts'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
 let logs='';child.stdout.on('data',d=>logs+=String(d));child.stderr.on('data',d=>logs+=String(d));
 const url='http://127.0.0.1:'+port;let a:Room|undefined,b:Room|undefined,publicRoom:Room|undefined;
 try{
  let ready=false;for(let n=0;n<80;n++){try{const res=await fetch(url+'/health');if(res.ok&&(await res.json()).multiplayer){ready=true;break;}}catch{}await sleep(100);}
  assert.ok(ready,logs);
  const ca=new Client(url),cb=new Client(url);a=await ca.create('invite',{name:'Alpha',protocol:NET_PROTOCOL});
  let sa:Snapshot|undefined,sb:Snapshot|undefined;a.onMessage('snapshot',(s:Snapshot)=>sa=s);
  b=await cb.joinById(a.roomId,{name:'Bravo',protocol:NET_PROTOCOL});b.onMessage('snapshot',(s:Snapshot)=>sb=s);b.onMessage('hit',()=>{});a.onMessage('hit',()=>{});
  await until(()=>sa?.players.length===2&&sb?.players.length===2);
  assert.equal(a.roomId,b.roomId);const bid=b.sessionId,aid=a.sessionId;assert.notEqual(aid,bid);
  const before=sa!.players.find(p=>p.id===bid)!;
  b.send('input',{...idleInput(),yaw:Math.PI,strafe:1,x:999,health:999});await until(()=>Math.abs((sa?.players.find(p=>p.id===bid)?.x??0)-before.x)>.2);
  b.send('input',{...idleInput(),yaw:Math.PI});assert.ok(Math.abs(sa!.players.find(p=>p.id===bid)!.x)<20);
  // Fresh room makes the two initial spawn positions deterministic for the combat check.
  await a.leave();await b.leave();a=await ca.create('invite',{name:'Alpha',protocol:NET_PROTOCOL});b=await cb.joinById(a.roomId,{name:'Bravo',protocol:NET_PROTOCOL});const target=b.sessionId;sa=undefined;
  a.onMessage('snapshot',(s:Snapshot)=>sa=s);b.onMessage('snapshot',()=>{});a.onMessage('hit',()=>{});
  await until(()=>sa?.players.length===2);
  for(let n=0;n<20;n++){a.send('input',{...idleInput(),fire:true,yaw:0,pitch:0});await sleep(55);}
  a.send('input',idleInput());await until(()=>sa?.players.find(p=>p.id===a!.sessionId)?.kills===1);
  assert.equal(sa!.players.find(p=>p.id===target)!.deaths,1);assert.ok(sa!.players.find(p=>p.id===a!.sessionId)!.ammo<24);
  publicRoom=await ca.joinOrCreate('public_arena',{name:'Public',protocol:NET_PROTOCOL});publicRoom.onMessage('snapshot',()=>{});assert.notEqual(publicRoom.roomId,a.roomId);
  await publicRoom.leave();publicRoom=await ca.joinOrCreate('public_relay',{name:'Relay',protocol:NET_PROTOCOL,map:'hangar'});let relay:Snapshot|undefined;publicRoom.onMessage('snapshot',(s:Snapshot)=>relay=s);
  await until(()=>relay?.map==='relay');assert.equal(relay!.players[0].z,16);
  await publicRoom.leave();publicRoom=await ca.create('invite',{name:'Host',protocol:NET_PROTOCOL,map:'relay'});relay=undefined;publicRoom.onMessage('snapshot',(s:Snapshot)=>relay=s);await until(()=>relay?.map==='relay');
 }catch(e){throw new Error(String(e)+'\nServer log: '+logs);}
 finally{for(const r of [a,b,publicRoom])if(r)try{await r.leave();}catch{}child.kill();}
});
