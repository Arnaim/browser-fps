// Small release smoke: two temporary private clients; optional one temporary public room.
import assert from 'node:assert/strict';
import {Client,type Room} from 'colyseus.js';
import {NET_PROTOCOL,idleInput} from '../shared/net.ts';
import {RELEASE_VERSION} from '../shared/release.ts';
import type {Snapshot} from '../shared/net.ts';
const base=process.argv[2];if(!base)throw Error('Pass the approved game-server URL.');const u=new URL(base);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.pathname!=='/')throw Error('Use a plain HTTPS origin.');
const health=await fetch(new URL('/health',u),{signal:AbortSignal.timeout(45000)});assert.ok(health.ok);const data=await health.json();assert.equal(data.multiplayer,true);assert.equal(data.protocol,NET_PROTOCOL);assert.equal(data.version,RELEASE_VERSION);
const rooms:Room[]=[];const states=new Map<string,Snapshot>();const watch=(r:Room)=>r.onMessage('snapshot',(s:Snapshot)=>states.set(r.sessionId,s));
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
async function until(f:()=>boolean|Promise<boolean>){const end=Date.now()+15000;while(!await f()){if(Date.now()>end)throw Error('Hosted room not synchronized');await sleep(100);}}
async function leave(r:Room){await Promise.race([r.leave(),sleep(3000)]);rooms.splice(rooms.indexOf(r),1);}
const maps=process.argv.includes('--all-maps')?(['hangar','relay','district'] as const):(['hangar'] as const);
try{
 for(const map of maps){
  states.clear();
  const a=await new Client(u.origin).create('invite',{name:'Release QA A',protocol:NET_PROTOCOL,map});rooms.push(a);watch(a);
  const b=await new Client(u.origin).joinById(a.roomId,{name:'Release QA B',protocol:NET_PROTOCOL,loadout:{operator:'specter',primary:'arc',secondary:'echo'}});rooms.push(b);watch(b);
  await until(()=>states.size===2&&[...states.values()].every(s=>s.players.length===2&&s.map===map));
  assert.equal(states.get(a.sessionId)?.players.find(p=>p.id===b.sessionId)?.operator,'specter');
  a.send('ready',true);b.send('ready',true);await until(()=>states.get(a.sessionId)?.round.phase==='playing');
  const before=states.get(b.sessionId)!.players.find(p=>p.id===b.sessionId)!.x;
  b.send('input',{...idleInput(),strafe:1,yaw:0,slot:'secondary'});
  await until(()=>Math.abs((states.get(a.sessionId)?.players.find(p=>p.id===b.sessionId)?.x??before)-before)>.2&&states.get(a.sessionId)?.players.find(p=>p.id===b.sessionId)?.weapon==='echo');
  b.send('input',idleInput());
  console.log(JSON.stringify({version:data.version,protocol:data.protocol,clients:2,map,synchronized:true,remoteMovement:true,remoteOperator:true,slotSwap:true}));
  await leave(b);await leave(a);
 }

 if(process.argv.includes('--public')){
  // Create an isolated new public room rather than entering an existing player's match.
  const p=await new Client(u.origin).create('public_team_relay',{name:'Release QA',protocol:NET_PROTOCOL});rooms.push(p);watch(p);
  await until(()=>states.get(p.sessionId)?.round.phase==='playing'&&states.get(p.sessionId)?.round.humanCount===1);
  const first=states.get(p.sessionId)!;assert.equal(first.players.filter(q=>q.bot).length,3);
  const position=new Map(first.players.filter(q=>q.bot).map(q=>[q.id,q]));
  await until(()=>{const s=states.get(p.sessionId);if(s&&s.round.humanCount!==1)throw Error('Another human joined QA room; leaving without interference');return !!s?.players.some(q=>q.bot&&position.has(q.id)&&Math.hypot(q.x-position.get(q.id)!.x,q.z-position.get(q.id)!.z)>.25);});
  const roomId=p.roomId;await leave(p);
  await until(async()=>{const response=await fetch(new URL('/rooms',u),{signal:AbortSignal.timeout(5000)});if(!response.ok)return false;const d=await response.json();return Array.isArray(d.rooms)&&!d.rooms.some((r:{id:string})=>r.id===roomId);});
  console.log(JSON.stringify({publicCpuFill:3,activeBotMovement:true,lastHumanLeft:true,directoryRemoved:true}));
 }
}finally{await Promise.allSettled(rooms.map(r=>Promise.race([r.leave(),sleep(3000)])));}
