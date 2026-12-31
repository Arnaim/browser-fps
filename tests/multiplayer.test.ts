import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { Client } from 'colyseus.js';
import type { Room } from 'colyseus.js';
import { NET_PROTOCOL,idleInput } from '../shared/net.ts';
import type { Snapshot } from '../shared/net.ts';
import {weaponProfile} from '../shared/weapons.ts';
import {classProfile} from '../shared/operators.ts';
const sleep=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
async function until(fn:()=>boolean,timeout=7000){const deadline=Date.now()+timeout;while(!fn()){if(Date.now()>deadline)throw new Error('Timed out waiting for multiplayer state');await sleep(30);}}
test('two independent network clients share a private room, move and fight authoritatively',{timeout:60000},async()=>{
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const addr=probe.address();assert.ok(addr&&typeof addr==='object');const port=addr.port;await new Promise<void>(r=>probe.close(()=>r()));
 const child=spawn(process.execPath,['--experimental-strip-types','server/index.ts'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
 let logs='';child.stdout.on('data',d=>logs+=String(d));child.stderr.on('data',d=>logs+=String(d));
 const url='http://127.0.0.1:'+port;let a:Room|undefined,b:Room|undefined,publicRoom:Room|undefined;const extra:Room[]=[];
 try{
  let ready=false;for(let n=0;n<80;n++){try{const res=await fetch(url+'/health');if(res.ok&&(await res.json()).multiplayer){ready=true;break;}}catch{}await sleep(100);}
  assert.ok(ready,logs);
  const ca=new Client(url),cb=new Client(url);a=await ca.create('invite',{name:'Alpha',protocol:NET_PROTOCOL});
  let sa:Snapshot|undefined,sb:Snapshot|undefined;a.onMessage('snapshot',(s:Snapshot)=>sa=s);
  b=await cb.joinById(a.roomId,{name:'Bravo',protocol:NET_PROTOCOL,loadout:{operator:'specter',primary:'ion',secondary:'echo',damage:999}});b.onMessage('snapshot',(s:Snapshot)=>sb=s);b.onMessage('hit',()=>{});a.onMessage('hit',()=>{});
  await until(()=>sa?.players.length===2&&sb?.players.length===2);a.send('ready',true);b.send('ready',true);await until(()=>sa?.round.phase==='playing');
  assert.equal(a.roomId,b.roomId);const bid=b.sessionId,aid=a.sessionId;assert.notEqual(aid,bid);
  const before=sa!.players.find(p=>p.id===bid)!;assert.equal(before.operator,'specter');assert.equal(before.health,95);assert.equal(sa!.players.find(p=>p.id===a!.sessionId)!.health,110);assert.equal(before.weapon,'ion');assert.equal(before.ammo,8);assert.equal(before.stowedWeapon,'echo');b.send('input',{...idleInput(),slot:'secondary'});await until(()=>sa?.players.find(p=>p.id===bid)?.weapon==='echo');assert.equal(sa!.players.find(p=>p.id===bid)!.ammo,18);b.send('input',{...idleInput(),slot:'primary'});await until(()=>sa?.players.find(p=>p.id===bid)?.weapon==='ion');
  b.send('input',{...idleInput(),yaw:Math.PI,strafe:1,sequence:1,x:999,health:999});await until(()=>Math.abs((sa?.players.find(p=>p.id===bid)?.x??0)-before.x)>.2);
  assert.equal(sa!.players.find(p=>p.id===bid)!.ack,1);b.send('input',{...idleInput(),yaw:Math.PI,sequence:2});assert.ok(Math.abs(sa!.players.find(p=>p.id===bid)!.x)<30);
  // The expanded hangar deliberately separates the first two spawn points.
  // Three additional independent clients populate the side aisle; two have
  // a known unobstructed in-game sightline through the connecting doorways.
  await a.leave();await b.leave();a=await ca.create('invite',{name:'Alpha',protocol:NET_PROTOCOL});b=await cb.joinById(a.roomId,{name:'Bravo',protocol:NET_PROTOCOL});sa=undefined;
  a.onMessage('snapshot',(s:Snapshot)=>sa=s);b.onMessage('snapshot',()=>{});
  for(const name of ['Charlie','Delta','Echo']){const r=await new Client(url).joinById(a.roomId,{name,protocol:NET_PROTOCOL});r.onMessage('snapshot',()=>{});r.onMessage('hit',()=>{});extra.push(r);}
  await until(()=>sa?.players.length===5);for(const r of [a,b,...extra])r.send('ready',true);await until(()=>sa?.round.phase==='playing');assert.equal(sa!.map,'hangar');
  const shooter=extra[0],target=extra[2].sessionId;
  const fullHealth=classProfile(sa!.players.find(p=>p.id===target)!.operator).health,perHit=weaponProfile('pulse').damage;
  const required=Math.ceil(fullHealth/perHit);
  // Trigger individual virtual shots to verify actual server-owned health rather than only catalog values.
  for(let n=1;n<=required;n++){
   const beforeShots=sa!.players.find(p=>p.id===shooter.sessionId)!.shots;
   shooter.send('input',{...idleInput(),fire:true,yaw:0,pitch:0});
   await until(()=>sa!.players.find(p=>p.id===shooter.sessionId)!.shots>beforeShots);
   shooter.send('input',idleInput());
   await until(()=>sa!.players.find(p=>p.id===target)!.health<=Math.max(0,fullHealth-n*perHit));
   assert.equal(sa!.players.find(p=>p.id===target)!.health,Math.max(0,fullHealth-n*perHit));
   if(n<required)assert.equal(sa!.players.find(p=>p.id===target)!.deaths,0);
   await sleep(180);
  }
  await until(()=>sa?.players.find(p=>p.id===shooter.sessionId)?.kills===1);
  assert.equal(sa!.players.find(p=>p.id===target)!.deaths,1);assert.ok(sa!.players.find(p=>p.id===shooter.sessionId)!.ammo<24);
  publicRoom=await ca.joinOrCreate('public_arena',{name:'Public',protocol:NET_PROTOCOL});publicRoom.onMessage('snapshot',()=>{});assert.notEqual(publicRoom.roomId,a.roomId);const directory=await (await fetch(url+'/rooms')).json();assert.ok(directory.rooms.some((r:{id:string})=>r.id===publicRoom!.roomId));assert.ok(!directory.rooms.some((r:{id:string})=>r.id===a!.roomId));
  await publicRoom.leave();publicRoom=await ca.joinOrCreate('public_relay',{name:'Relay',protocol:NET_PROTOCOL,map:'hangar'});let relay:Snapshot|undefined;publicRoom.onMessage('snapshot',(s:Snapshot)=>relay=s);
  await until(()=>relay?.map==='relay');assert.equal(relay!.players[0].z,16);
  await publicRoom.leave();publicRoom=await ca.create('invite',{name:'Host',protocol:NET_PROTOCOL,map:'relay'});relay=undefined;publicRoom.onMessage('snapshot',(s:Snapshot)=>relay=s);await until(()=>relay?.map==='relay');
  await publicRoom.leave();publicRoom=await ca.create('invite',{name:'TeamHost',protocol:NET_PROTOCOL,map:'relay',mode:'team',bots:2,rotate:true});relay=undefined;publicRoom.onMessage('snapshot',(s:Snapshot)=>relay=s);await until(()=>relay?.players.length===3&&relay.round.mode==='team');const teamState=relay as Snapshot|undefined;assert.equal(teamState?.players.filter(p=>p.bot).length,2);for(const bot of teamState!.players.filter(p=>p.bot))assert.equal(bot.health,bot.operator==='engineer'?120:bot.operator==='scout'?85:bot.operator==='specter'?95:110);assert.equal(teamState?.players.find(p=>!p.bot)?.team,'cyan');
  await publicRoom.leave();publicRoom=await ca.joinOrCreate('public_team_hangar',{name:'PublicHuman',protocol:NET_PROTOCOL});let fill:Snapshot|undefined;publicRoom.onMessage('snapshot',(s:Snapshot)=>fill=s);await until(()=>fill?.players.length===4&&fill.round.humanCount===1);assert.equal(fill!.players.filter(p=>p.bot).length,3);await until(()=>fill?.round.phase==='playing');const botPositions=new Map(fill!.players.filter(p=>p.bot).map(p=>[p.id,p]));await until(()=>!!fill?.players.some(p=>p.bot&&Math.hypot(p.x-(botPositions.get(p.id)?.x??p.x),p.z-(botPositions.get(p.id)?.z??p.z))>.25));const second=await cb.joinById(publicRoom.roomId,{name:'SecondHuman',protocol:NET_PROTOCOL});extra.push(second);second.onMessage('snapshot',()=>{});await until(()=>fill?.round.humanCount===2&&fill.players.filter(p=>p.bot).length===2);await second.leave();extra.splice(extra.indexOf(second),1);await until(()=>fill?.round.humanCount===1&&fill.players.filter(p=>p.bot).length===3);const roomId=publicRoom.roomId;await publicRoom.leave();publicRoom=undefined;let empty=false;for(let i=0;i<20&&!empty;i++){const d=await (await fetch(url+'/rooms')).json();empty=!d.rooms.some((r:{id:string})=>r.id===roomId);if(!empty)await sleep(100);}assert.ok(empty);
 }catch(e){throw new Error(String(e)+'\nServer log: '+logs);}
 finally{await Promise.allSettled([a,b,publicRoom,...extra].filter((r):r is Room=>!!r).map(r=>Promise.race([r.leave(),sleep(1500)])));child.kill();}
});


test('Control room sends authoritative wallet balances and rejects invalid purchases',{timeout:35000},async()=>{
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const addr=probe.address();assert.ok(addr&&typeof addr==='object');const port=addr.port;await new Promise<void>(r=>probe.close(()=>r()));
 const child=spawn(process.execPath,['--experimental-strip-types','server/index.ts'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','pipe']});
 let logs='';child.stdout.on('data',d=>logs+=String(d));child.stderr.on('data',d=>logs+=String(d));
 const url='http://127.0.0.1:'+port;let room:Room|undefined;
 try{
  let ready=false;for(let n=0;n<80;n++){try{const res=await fetch(url+'/health');if(res.ok&&(await res.json()).multiplayer){ready=true;break;}}catch{}await sleep(100);}
  assert.ok(ready,logs);
  room=await new Client(url).create('invite',{name:'WalletTest',protocol:NET_PROTOCOL,map:'relay',mode:'control',bots:1});
  let state:Snapshot|undefined,receipt:boolean|undefined;
  room.onMessage('snapshot',(s:Snapshot)=>state=s);room.onMessage('purchase-result',(r:{ok:boolean})=>receipt=r.ok);
  const self=()=>state?.players.find(p=>p.id===room!.sessionId);
  await until(()=>self()!==undefined);
  assert.equal(self()!.credits,900);assert.equal(self()!.weapon,'pulse');
  room.send('purchase','ion');await until(()=>receipt===true&&self()?.weapon==='ion');
  assert.equal(self()!.credits,200);
  await sleep(175);receipt=undefined;room.send('purchase','arc');await until(()=>receipt===false);
  assert.equal(self()!.credits,200);assert.equal(self()!.weapon,'ion');
  await sleep(175);receipt=undefined;room.send('purchase',{id:'arc',price:0});await until(()=>receipt===false);
  assert.equal(self()!.credits,200);
  room.send('ready',true);await until(()=>state?.round.phase==='warmup');
  await until(()=>state?.round.phase==='playing',18000);
  receipt=undefined;room.send('purchase','pulse');await until(()=>receipt===false);
  assert.equal(self()!.credits,200);assert.equal(self()!.weapon,'ion');
 }catch(e){throw new Error(String(e)+'\nServer log: '+logs);}
 finally{if(room)await Promise.race([room.leave(),sleep(1500)]);child.kill();}
});
