import { Room } from '@colyseus/core';
import { arenaMap,MAPS } from '../shared/maps.ts';
import type { ArenaMap } from '../shared/maps.ts';
import type { Client } from '@colyseus/core';
import { arenaSpawn,guestName,idleInput,parseInput,targetHit,compactSnapshot,NET_PROTOCOL,TICK_RATE,MAX_PLAYERS,MAX_ROOMS } from '../shared/net.ts';
import type { Input,Snapshot,PlayerSnapshot } from '../shared/net.ts';
import { stepController } from '../shared/controller.ts';
import type { Controller } from '../shared/controller.ts';
import {addPoint,advanceRound,chooseBotToRemove,chooseOpenSlot,desiredBots,freshRound,matchMode,opponents,playerTeam} from '../shared/matches.ts';
import type {RoundState,Team} from '../shared/matches.ts';
import {resolveLoadout} from '../shared/loadouts.ts';
import type {Loadout} from '../shared/loadouts.ts';
import {weaponProfile} from '../shared/weapons.ts';
import { freshCombat,beginReload,tryFire,tickCombat,damage,switchEquipment } from '../shared/training.ts';
import type { CombatState } from '../shared/training.ts';
type Member={id:string;name:string;slot:number;loadout:Loadout;team:Team;bot:boolean;ready:boolean;position:Controller;input:Input;combat:CombatState;yaw:number;pitch:number;kills:number;deaths:number;hits:number;connected:boolean;lastInput:number;ack:number;lastPing:number;windowStart:number;messages:number;jumpQueued:boolean;client?:Client};
let liveRooms=0;
type PublicRoomSummary={id:string;map:string;mode:string;players:number;bots:number;maxPlayers:number;phase:string};
const publicRooms=new Map<string,()=>PublicRoomSummary>();
export function listPublicRooms(){return [...publicRooms.values()].map(read=>read()).filter(r=>r.players>0);}

export class ArenaRoom extends Room {
 maxClients=MAX_PLAYERS;
 private members=new Map<string,Member>();
 private counted=false;private tick=0;private map:ArenaMap=MAPS.hangar;private round:RoundState=freshRound('ffa');private botCount=0;private rotate=false;private publicRoom=false;
 async onCreate(options:{map?:unknown;mode?:unknown;bots?:unknown;rotate?:unknown}={}){
  this.map=arenaMap(this.roomName.endsWith('relay')?'relay':this.roomName==='public_arena'||this.roomName==='public_team_hangar'?'hangar':options.map);
  this.publicRoom=this.roomName!=='invite';
  this.round=freshRound(this.roomName.startsWith('public_team')?'team':this.roomName==='invite'?matchMode(options.mode):'ffa');
  this.botCount=this.roomName==='invite'&&typeof options.bots==='number'&&Number.isFinite(options.bots)?Math.max(0,Math.min(3,Math.floor(options.bots))):0;this.rotate=this.roomName==='invite'&&options.rotate===true;
  if(liveRooms>=MAX_ROOMS)throw new Error('Free server is at room capacity. Try again later.');
  liveRooms++;this.counted=true;
  if(this.roomName==='invite')await this.setPrivate(true);
  else publicRooms.set(this.roomId,()=>({id:this.roomId,map:this.map.id,mode:this.round.mode,players:[...this.members.values()].filter(p=>p.connected&&!p.bot).length,bots:[...this.members.values()].filter(p=>p.connected&&p.bot).length,maxPlayers:MAX_PLAYERS,phase:this.round.phase}));
  this.onMessage('input',(client,data:unknown)=>{
   const p=this.members.get(client.sessionId);if(!p||!p.connected)return;
   const now=Date.now();if(now-p.windowStart>=1000){p.windowStart=now;p.messages=0;}
   if(++p.messages>65)return;
   const input=parseInput(data);if(!input||(input.sequence!==undefined&&input.sequence<=p.ack))return;
   if(input.jump&&!p.input.jump)p.jumpQueued=true;
   p.input=input;p.lastInput=now;
  });
  this.onMessage('ready',(client,value:unknown)=>{const p=this.members.get(client.sessionId);if(p&&!p.bot&&p.connected&&(this.round.phase==='lobby'||this.round.phase==='warmup'))p.ready=this.publicRoom||value===true;});
  this.onMessage('ping',(client,data:unknown)=>{const p=this.members.get(client.sessionId),now=Date.now();if(p&&p.connected&&now-p.lastPing>=500&&typeof data==='number'&&Number.isFinite(data)){p.lastPing=now;client.send('pong',data);}});
  this.setSimulationInterval(()=>this.simulate(),1000/TICK_RATE);
 }
 onJoin(client:Client,options:{name?:unknown;protocol?:unknown;weapon?:unknown;loadout?:unknown}){
  if(options?.protocol!==NET_PROTOCOL)throw new Error('Incompatible game version. Refresh the game.');
  if(this.members.size>=MAX_PLAYERS){const remove=chooseBotToRemove(this.round.mode,[...this.members.values()]);const bot=[...this.members.values()].find(p=>p.bot&&p.slot===remove);if(bot)this.members.delete(bot.id);}
  const slot=chooseOpenSlot(this.round.mode,[...this.members.values()],MAX_PLAYERS);if(slot<0)throw new Error('Room full');
  const spawn=arenaSpawn(slot,this.map),loadout=resolveLoadout(options.loadout,options.weapon);
  this.members.set(client.sessionId,{id:client.sessionId,name:guestName(options.name),slot,loadout,team:playerTeam(this.round.mode,slot),bot:false,ready:this.publicRoom||this.round.phase==='playing',position:spawn.position,yaw:spawn.yaw,pitch:0,input:{...idleInput(),yaw:spawn.yaw},combat:freshCombat(loadout.primary,loadout.secondary),kills:0,deaths:0,hits:0,connected:true,lastInput:0,ack:0,lastPing:0,windowStart:0,messages:0,jumpQueued:false,client});this.syncBots();
 }
 async onLeave(client:Client,consented:boolean){
  const p=this.members.get(client.sessionId);if(!p)return;
  p.connected=false;p.ready=false;p.input={...idleInput(),yaw:p.yaw,pitch:p.pitch};p.jumpQueued=false;this.syncBots();
  if(!consented){
   try{const next=await this.allowReconnection(client,15);p.client=next;p.connected=true;p.ready=this.publicRoom||this.round.phase==='playing';p.lastInput=0;this.syncBots();return;}catch{/* reservation expired */}
  }
  this.members.delete(client.sessionId);this.syncBots();
 }
 onDispose(){publicRooms.delete(this.roomId);if(this.counted){liveRooms=Math.max(0,liveRooms-1);this.counted=false;}this.members.clear();}
 private syncBots(){
  const humans=[...this.members.values()].filter(p=>!p.bot);const connectedHumans=humans.filter(p=>p.connected).length;
  const desired=desiredBots(this.publicRoom,this.botCount,connectedHumans,humans.length,MAX_PLAYERS);
  let bots=[...this.members.values()].filter(p=>p.bot).sort((a,b)=>b.slot-a.slot);
  while(bots.length>desired){const remove=chooseBotToRemove(this.round.mode,[...this.members.values()]);const bot=bots.find(p=>p.slot===remove);if(!bot)break;this.members.delete(bot.id);bots=bots.filter(p=>p!==bot);}
  while(bots.length<desired){const slot=chooseOpenSlot(this.round.mode,[...this.members.values()],MAX_PLAYERS,true);if(slot<0)break;
   const spawn=arenaSpawn(slot,this.map),id='bot-'+slot;
   const loadout=resolveLoadout({operator:['vanguard','scout','engineer','specter'][slot%4],primary:'pulse'});
   const p:Member={id,name:'Sim Bot '+(slot+1),slot,loadout,team:playerTeam(this.round.mode,slot),bot:true,ready:true,position:spawn.position,input:{...idleInput(),yaw:spawn.yaw},combat:freshCombat(loadout.primary,loadout.secondary),yaw:spawn.yaw,pitch:0,kills:0,deaths:0,hits:0,connected:true,lastInput:0,ack:0,lastPing:0,windowStart:0,messages:0,jumpQueued:false};this.members.set(id,p);bots.push(p);
  }
 }
 private updateBot(p:Member,members:Member[],now:number){
  const enemies=members.filter(q=>q!==p&&q.combat.health>0&&opponents(p.team,q.team));
  const nearby=enemies.map(q=>({q,d:Math.hypot(q.position.x-p.position.x,q.position.z-p.position.z)})).filter(q=>q.d<16).sort((a,b)=>a.d-b.d);
  const target=nearby.find(({q})=>{const yaw=Math.atan2(p.position.x-q.position.x,p.position.z-q.position.z);return targetHit(p.position,yaw,0,[{id:q.id,position:q.position}],this.map)===q.id;});
  if(target){const q=target.q,angle=Math.atan2(p.position.x-q.position.x,p.position.z-q.position.z);p.input={...idleInput(),yaw:angle+Math.sin(this.tick*.05+p.slot)*.055,forward:target.d>7?.4:0,strafe:Math.sin(this.tick*.04+p.slot)*.4,fire:Math.floor(this.tick/10)%3===0,reload:p.combat.ammo===0};}
  else{const direction=Math.floor((this.tick+p.slot*37)/75)%4;p.input={...idleInput(),forward:.65,yaw:direction*Math.PI/2,reload:p.combat.ammo===0};}
  p.lastInput=now;
 }
 private resetRound(rotate=false){
  if(rotate&&this.rotate)this.map=this.map.id==='hangar'?MAPS.relay:MAPS.hangar;
  for(const p of this.members.values()){const spawn=arenaSpawn(p.slot,this.map);p.position=spawn.position;p.yaw=spawn.yaw;p.pitch=0;p.combat=freshCombat(p.loadout.primary,p.loadout.secondary);p.input={...idleInput(),yaw:p.yaw};p.lastInput=0;p.kills=0;p.deaths=0;p.hits=0;p.jumpQueued=false;if(rotate)p.ready=p.bot||this.publicRoom;}
 }
 private simulate(){
  this.tick++;const dt=1/TICK_RATE,now=Date.now();
  const members=[...this.members.values()].filter(p=>p.connected);
  const humans=members.filter(p=>!p.bot);const result=advanceRound(this.round,dt,members.map(p=>({name:p.name,kills:p.kills})),{humans:humans.length,ready:humans.filter(p=>p.ready).length,participants:members.length});this.round=result.state;if(result.reset)this.resetRound(true);if(result.started)this.resetRound(false);
  if(this.round.phase==='playing'&&humans.length>0){
  for(const p of members){if(p.bot)this.updateBot(p,members,now);

   const state=tickCombat(p.combat,dt);p.combat=state.state;
   if(state.respawned){const spawn=arenaSpawn(p.slot,this.map);p.position=spawn.position;p.yaw=spawn.yaw;p.pitch=0;p.jumpQueued=false;p.input={...idleInput(),yaw:p.yaw};p.lastInput=0;continue;}
   if(p.combat.health<=0)continue;
   const input=now-p.lastInput<400?p.input:{...idleInput(),yaw:p.yaw,pitch:p.pitch};if(input.sequence!==undefined)p.ack=Math.max(p.ack,input.sequence);
   p.yaw=input.yaw;p.pitch=input.pitch;
   p.position=stepController(p.position,{...input,jump:p.jumpQueued&&now-p.lastInput<400},dt,this.map);p.jumpQueued=false;
   if(input.slot)p.combat=switchEquipment(p.combat,input.slot);
   if(input.reload||(input.fire&&p.combat.ammo===0))p.combat=beginReload(p.combat);
  }
  for(const p of members){
   if(p.combat.health<=0)continue;
   const shot=tryFire(p.combat,now-p.lastInput<400&&p.input.fire);p.combat=shot.state;if(!shot.fired)continue;
   const target=targetHit(p.position,p.yaw,p.pitch,members.filter(q=>q!==p&&q.combat.health>0&&opponents(p.team,q.team)).map(q=>({id:q.id,position:q.position})),this.map,weaponProfile(p.combat.weapon).reach);
   if(target){
    const victim=this.members.get(target);if(victim&&victim.combat.health>0){
     p.hits++;victim.combat=damage(victim.combat,weaponProfile(p.combat.weapon).damage);
     const killed=victim.combat.health===0;
     if(killed){p.kills++;victim.deaths++;this.round=addPoint(this.round,p.team);victim.jumpQueued=false;}
     p.client?.send('hit',{killed,x:victim.position.x,y:victim.position.y+1,z:victim.position.z});
    }
   }
  }
  }
  if(this.tick%2===0){
   const players:PlayerSnapshot[]=members.map(p=>({...p.position,id:p.id,name:p.name,operator:p.loadout.operator,weapon:p.combat.weapon,slot:p.combat.slot,stowedWeapon:p.combat.stowed.weapon,stowedAmmo:p.combat.stowed.ammo,team:p.team,bot:p.bot,ready:p.ready,ack:p.ack,yaw:p.yaw,pitch:p.pitch,health:p.combat.health,ammo:p.combat.ammo,reserve:p.combat.reserve,reload:p.combat.reload,respawn:p.combat.respawn,kills:p.kills,deaths:p.deaths,shots:p.combat.shots,hits:p.hits,connected:p.connected}));
   const snapshot:Snapshot={map:this.map.id,tick:this.tick,round:this.round,players};this.broadcast('snapshot',compactSnapshot(snapshot));
  }
 }
}
