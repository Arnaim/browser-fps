import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {Client,type Room} from 'colyseus.js';
import {NET_PROTOCOL,MAX_PLAYERS,MAX_ROOMS} from '../shared/net.ts';
import type {Snapshot} from '../shared/net.ts';
const delay=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
async function until(f:()=>boolean,ms=12000){const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw Error('Capacity smoke timed out');await delay(50);}}
test('local bounded capacity: four independent rooms, eight clients each, clean rejection at cap',{timeout:60000},async()=>{
 const socket=createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const address=socket.address();assert.ok(address&&typeof address==='object');const port=address.port;await new Promise<void>(r=>socket.close(()=>r()));
 const server=spawn(process.execPath,['--experimental-strip-types','server/index.ts'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});let log='';server.stdout.on('data',d=>log+=String(d));server.stderr.on('data',d=>log+=String(d));
 const url='http://127.0.0.1:'+port,rooms:Room[]=[],states=new Map<string,Snapshot>();let bytes=0,samples=0;
 try{let ready=false;for(let i=0;i<100&&!ready;i++){try{ready=(await fetch(url+'/health')).ok;}catch{}if(!ready)await delay(80);}assert.ok(ready,log);
  for(let r=0;r<MAX_ROOMS;r++){
   const host=await new Client(url).create('invite',{name:'TestHost '+r,protocol:NET_PROTOCOL,map:r%2?'relay':'hangar'});rooms.push(host);
   const watch=(room:Room)=>room.onMessage('snapshot',(s:Snapshot)=>{states.set(room.sessionId,s);bytes+=Buffer.byteLength(JSON.stringify(s));samples++;});watch(host);
   for(let i=1;i<MAX_PLAYERS;i++){const next=await new Client(url).joinById(host.roomId,{name:'Test '+r+'-'+i,protocol:NET_PROTOCOL});rooms.push(next);watch(next);}
  }
  await until(()=>states.size===MAX_ROOMS*MAX_PLAYERS&&[...states.values()].every(s=>s.players.length===MAX_PLAYERS));
  const firstTicks=new Map([...states].map(([id,s])=>[id,s.tick]));await until(()=>[...states].every(([id,s])=>s.tick>(firstTicks.get(id)??0)+12));
  for(const r of rooms)r.send('ready',true);
  await until(()=>[...states.values()].every(s=>s.round.phase==='playing'),18000);
  const playingTicks=new Map([...states].map(([id,s])=>[id,s.tick]));await until(()=>[...states].every(([id,s])=>s.tick>(playingTicks.get(id)??0)+30));
  assert.ok([...states.values()].every(s=>s.players.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.health))));
  await assert.rejects(new Client(url).create('invite',{protocol:NET_PROTOCOL,name:'Over cap'}));
  console.log(`LOCAL CAPACITY: ${rooms.length} clients in ${MAX_ROOMS} rooms, ${samples} snapshots, ${Math.round(bytes/Math.max(1,samples))} mean JSON bytes per snapshot (decoded payload, not wire bitrate).`);
 }catch(e){throw new Error(String(e)+'\n'+log);}finally{await Promise.allSettled(rooms.map(r=>r.leave()));server.kill();}
});
