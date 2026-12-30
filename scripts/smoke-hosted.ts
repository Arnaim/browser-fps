// Deliberately small hosted smoke: exactly two clients, one private room, no stress loop.
import assert from 'node:assert/strict';
import {Client,type Room} from 'colyseus.js';
import {NET_PROTOCOL,idleInput} from '../shared/net.ts';
import {RELEASE_VERSION} from '../shared/release.ts';
import type {Snapshot} from '../shared/net.ts';
const base=process.argv[2];if(!base)throw Error('Pass the approved game-server URL.');const u=new URL(base);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('Use a plain HTTPS origin.');
const health=await fetch(new URL('/health',u),{signal:AbortSignal.timeout(45000)});assert.ok(health.ok);const data=await health.json();assert.equal(data.multiplayer,true);assert.equal(data.protocol,NET_PROTOCOL);assert.equal(data.version,RELEASE_VERSION);
const rooms:Room[]=[];const states=new Map<string,Snapshot>();const watch=(r:Room)=>r.onMessage('snapshot',(s:Snapshot)=>states.set(r.sessionId,s));
async function until(f:()=>boolean){const end=Date.now()+15000;while(!f()){if(Date.now()>end)throw Error('Hosted room not synchronized');await new Promise(r=>setTimeout(r,100));}}
try{const a=await new Client(u.origin).create('invite',{name:'Release QA A',protocol:NET_PROTOCOL,map:'hangar'});rooms.push(a);watch(a);const b=await new Client(u.origin).joinById(a.roomId,{name:'Release QA B',protocol:NET_PROTOCOL});rooms.push(b);watch(b);
 await until(()=>states.size===2&&[...states.values()].every(s=>s.players.length===2&&s.map==='hangar'));a.send('ready',true);b.send('ready',true);await until(()=>states.get(a.sessionId)?.round.phase==='playing');const before=states.get(b.sessionId)!.players.find(p=>p.id===b.sessionId)!.x;b.send('input',{...idleInput(),strafe:1,yaw:0});await until(()=>Math.abs((states.get(a.sessionId)?.players.find(p=>p.id===b.sessionId)?.x??before)-before)>.2);b.send('input',idleInput());
 console.log(JSON.stringify({version:data.version,protocol:data.protocol,clients:2,map:'hangar',synchronized:true,remoteMovement:true}));
}finally{await Promise.allSettled(rooms.map(r=>r.leave()));}
