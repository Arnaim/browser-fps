import { Room } from '@colyseus/core';
import { arenaMap,MAPS } from '../shared/maps.ts';
import type { ArenaMap } from '../shared/maps.ts';
import type { Client } from '@colyseus/core';
import { arenaSpawn,guestName,idleInput,parseInput,targetHit,NET_PROTOCOL,TICK_RATE,MAX_PLAYERS,MAX_ROOMS } from '../shared/net.ts';
import type { Input,Snapshot,PlayerSnapshot } from '../shared/net.ts';
import { stepController } from '../shared/controller.ts';
import type { Controller } from '../shared/controller.ts';
import {weaponProfile} from '../shared/weapons.ts';
import { freshCombat,beginReload,tryFire,tickCombat,damage } from '../shared/training.ts';
import type { CombatState } from '../shared/training.ts';
type Member={id:string;name:string;slot:number;position:Controller;input:Input;combat:CombatState;yaw:number;pitch:number;kills:number;deaths:number;hits:number;connected:boolean;lastInput:number;lastPing:number;windowStart:number;messages:number;jumpQueued:boolean;client:Client};
let liveRooms=0;
export class ArenaRoom extends Room {
 maxClients=MAX_PLAYERS;
 private members=new Map<string,Member>();
 private counted=false;private tick=0;private map:ArenaMap=MAPS.hangar;
 async onCreate(options:{map?:unknown}={}){
  this.map=arenaMap(this.roomName==='public_relay'?'relay':this.roomName==='public_arena'?'hangar':options.map);
  if(liveRooms>=MAX_ROOMS)throw new Error('Free server is at room capacity. Try again later.');
  liveRooms++;this.counted=true;
  if(this.roomName==='invite')await this.setPrivate(true);
  this.onMessage('input',(client,data:unknown)=>{
   const p=this.members.get(client.sessionId);if(!p||!p.connected)return;
   const now=Date.now();if(now-p.windowStart>=1000){p.windowStart=now;p.messages=0;}
   if(++p.messages>65)return;
   const input=parseInput(data);if(!input)return;
   if(input.jump&&!p.input.jump)p.jumpQueued=true;
   p.input=input;p.lastInput=now;
  });
  this.onMessage('ping',(client,data:unknown)=>{const p=this.members.get(client.sessionId),now=Date.now();if(p&&p.connected&&now-p.lastPing>=500&&typeof data==='number'&&Number.isFinite(data)){p.lastPing=now;client.send('pong',data);}});
  this.setSimulationInterval(()=>this.simulate(),1000/TICK_RATE);
 }
 onJoin(client:Client,options:{name?:unknown;protocol?:unknown;weapon?:unknown}){
  if(options?.protocol!==NET_PROTOCOL)throw new Error('Incompatible game version. Refresh the game.');
  const used=new Set([...this.members.values()].map(p=>p.slot));let slot=0;while(used.has(slot))slot++;
  const spawn=arenaSpawn(slot,this.map);
  this.members.set(client.sessionId,{id:client.sessionId,name:guestName(options.name),slot,position:spawn.position,yaw:spawn.yaw,pitch:0,input:{...idleInput(),yaw:spawn.yaw},combat:freshCombat(options.weapon),kills:0,deaths:0,hits:0,connected:true,lastInput:0,lastPing:0,windowStart:0,messages:0,jumpQueued:false,client});
 }
 async onLeave(client:Client,consented:boolean){
  const p=this.members.get(client.sessionId);if(!p)return;
  p.connected=false;p.input={...idleInput(),yaw:p.yaw,pitch:p.pitch};p.jumpQueued=false;
  if(!consented){
   try{const next=await this.allowReconnection(client,15);p.client=next;p.connected=true;p.lastInput=0;return;}catch{/* reservation expired */}
  }
  this.members.delete(client.sessionId);
 }
 onDispose(){if(this.counted){liveRooms=Math.max(0,liveRooms-1);this.counted=false;}this.members.clear();}
 private simulate(){
  this.tick++;const dt=1/TICK_RATE,now=Date.now();
  const members=[...this.members.values()].filter(p=>p.connected);
  for(const p of members){
   const state=tickCombat(p.combat,dt);p.combat=state.state;
   if(state.respawned){const spawn=arenaSpawn(p.slot,this.map);p.position=spawn.position;p.yaw=spawn.yaw;p.pitch=0;p.jumpQueued=false;p.input={...idleInput(),yaw:p.yaw};p.lastInput=0;continue;}
   if(p.combat.health<=0)continue;
   const input=now-p.lastInput<400?p.input:{...idleInput(),yaw:p.yaw,pitch:p.pitch};
   p.yaw=input.yaw;p.pitch=input.pitch;
   p.position=stepController(p.position,{...input,jump:p.jumpQueued&&now-p.lastInput<400},dt,this.map);p.jumpQueued=false;
   if(input.reload||(input.fire&&p.combat.ammo===0))p.combat=beginReload(p.combat);
  }
  for(const p of members){
   if(p.combat.health<=0||now-p.lastInput>=400||!p.input.fire)continue;
   const shot=tryFire(p.combat);p.combat=shot.state;if(!shot.fired)continue;
   const target=targetHit(p.position,p.yaw,p.pitch,members.filter(q=>q!==p&&q.combat.health>0).map(q=>({id:q.id,position:q.position})),this.map);
   if(target){
    const victim=this.members.get(target);if(victim&&victim.combat.health>0){
     p.hits++;victim.combat=damage(victim.combat,weaponProfile(p.combat.weapon).damage);
     const killed=victim.combat.health===0;
     if(killed){p.kills++;victim.deaths++;victim.jumpQueued=false;}
     p.client.send('hit',{killed,x:victim.position.x,y:victim.position.y+1,z:victim.position.z});
    }
   }
  }
  if(this.tick%2===0){
   const players:PlayerSnapshot[]=members.map(p=>({...p.position,id:p.id,name:p.name,weapon:p.combat.weapon,yaw:p.yaw,pitch:p.pitch,health:p.combat.health,ammo:p.combat.ammo,reserve:p.combat.reserve,reload:p.combat.reload,respawn:p.combat.respawn,kills:p.kills,deaths:p.deaths,shots:p.combat.shots,hits:p.hits,connected:p.connected}));
   const snapshot:Snapshot={map:this.map.id,tick:this.tick,players};this.broadcast('snapshot',snapshot);
  }
 }
}
