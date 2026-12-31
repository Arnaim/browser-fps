import { Room } from '@colyseus/core';
import { arenaMap,MAPS } from '../shared/maps.ts';
import type { ArenaMap } from '../shared/maps.ts';
import type { Client } from '@colyseus/core';
import { arenaSpawn,guestName,idleInput,parseInput,targetHit,compactSnapshot,snapshotStride,NET_PROTOCOL,TICK_RATE,MAX_PLAYERS,MAX_ROOMS } from '../shared/net.ts';
import type { Input,Snapshot,PlayerSnapshot } from '../shared/net.ts';
import { stepController } from '../shared/controller.ts';
import type { Controller } from '../shared/controller.ts';
import {addPoint,advanceRound,chooseBotToRemove,chooseOpenSlot,desiredBots,freshRound,matchMode,opponents,playerTeam} from '../shared/matches.ts';
import type {RoundState,Team} from '../shared/matches.ts';
import {resolveLoadout} from '../shared/loadouts.ts';
import type {Loadout} from '../shared/loadouts.ts';
import {botInput,newBotBrain} from './bots.ts';
import type {BotBrain,VirtualParticipant} from './bots.ts';
import {advanceControlRound,baseRoundLoadout,controlSpawn,freshControl,purchaseEquipment,rewardCredits,START_CREDITS} from '../shared/control.ts';
import type {ControlState,Presence} from '../shared/control.ts';
import {weaponProfile} from '../shared/weapons.ts';
import { freshCombat,beginReload,tryFire,tickCombat,damage,switchEquipment } from '../shared/training.ts';
import type { CombatState } from '../shared/training.ts';
type Member={id:string;name:string;slot:number;loadout:Loadout;team:Team;bot:boolean;ready:boolean;position:Controller;input:Input;combat:CombatState;yaw:number;pitch:number;kills:number;deaths:number;hits:number;connected:boolean;lastInput:number;ack:number;lastPing:number;windowStart:number;messages:number;jumpQueued:boolean;credits:number;lastPurchase:number;participatingRound:number;client?:Client};
let liveRooms=0;
type PublicRoomSummary={id:string;map:string;mode:string;players:number;bots:number;maxPlayers:number;phase:string};
const publicRooms=new Map<string,()=>PublicRoomSummary>();
export function listPublicRooms(){return [...publicRooms.values()].map(read=>read()).filter(r=>r.players>0);}

export class ArenaRoom extends Room {
 maxClients=MAX_PLAYERS;
 private members=new Map<string,Member>();private brains=new Map<string,BotBrain>();
 private counted=false;private tick=0;private map:ArenaMap=MAPS.hangar;private round:RoundState=freshRound('ffa');private control:ControlState=freshControl('hangar');private botCount=0;private rotate=false;private publicRoom=false;
 async onCreate(options:{map?:unknown;mode?:unknown;bots?:unknown;rotate?:unknown}={}){
  this.map=arenaMap(this.roomName.endsWith('district')?'district':this.roomName.endsWith('relay')?'relay':this.roomName==='public_arena'||this.roomName.endsWith('hangar')?'hangar':options.map);
  this.publicRoom=this.roomName!=='invite';
  this.round=freshRound(this.roomName.startsWith('public_control')?'control':this.roomName.startsWith('public_team')?'team':this.roomName==='invite'?matchMode(options.mode):'ffa');
  this.control=freshControl(this.map.id);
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
  this.onMessage('purchase',(client,request:unknown)=>{
   const p=this.members.get(client.sessionId),now=Date.now();
   if(!p||p.bot||!p.connected||this.round.mode!=='control'||now-p.lastPurchase<150)return;
   p.lastPurchase=now;
   const result=purchaseEquipment(p.loadout,p.credits,request,this.round.phase==='lobby'||this.round.phase==='warmup');
   if(result){p.loadout=result.loadout;p.credits=result.credits;p.combat=freshCombat(p.loadout.primary,p.loadout.secondary,p.loadout.operator);client.send('purchase-result',{ok:true});}
   else client.send('purchase-result',{ok:false});
  });
  this.onMessage('ping',(client,data:unknown)=>{const p=this.members.get(client.sessionId),now=Date.now();if(p&&p.connected&&now-p.lastPing>=500&&typeof data==='number'&&Number.isFinite(data)){p.lastPing=now;client.send('pong',data);}});
  this.setSimulationInterval(()=>this.simulate(),1000/TICK_RATE);
 }
 onJoin(client:Client,options:{name?:unknown;protocol?:unknown;weapon?:unknown;loadout?:unknown}){
  if(options?.protocol!==NET_PROTOCOL)throw new Error('Incompatible game version. Refresh the game.');
  if(this.members.size>=MAX_PLAYERS){const remove=chooseBotToRemove(this.round.mode,[...this.members.values()]);const bot=[...this.members.values()].find(p=>p.bot&&p.slot===remove);if(bot){this.members.delete(bot.id);this.brains.delete(bot.id);}}
  const slot=chooseOpenSlot(this.round.mode,[...this.members.values()],MAX_PLAYERS);if(slot<0)throw new Error('Room full');
  const spawn=this.spawn(slot),chosen=resolveLoadout(options.loadout,options.weapon),loadout=this.round.mode==='control'?baseRoundLoadout(chosen):chosen;
  this.members.set(client.sessionId,{id:client.sessionId,name:guestName(options.name),slot,loadout,team:playerTeam(this.round.mode,slot),bot:false,ready:this.publicRoom||this.round.phase==='playing',position:spawn.position,yaw:spawn.yaw,pitch:0,input:{...idleInput(),yaw:spawn.yaw},combat:freshCombat(loadout.primary,loadout.secondary,loadout.operator),kills:0,deaths:0,hits:0,connected:true,lastInput:0,ack:0,lastPing:0,windowStart:0,messages:0,jumpQueued:false,credits:START_CREDITS,lastPurchase:0,participatingRound:0,client});if(this.round.mode==='control'&&this.round.phase==='playing'){const p=this.members.get(client.sessionId)!;p.combat={...p.combat,health:0,respawn:0};}this.syncBots();
 }
 async onLeave(client:Client,consented:boolean){
  const p=this.members.get(client.sessionId);if(!p)return;
  p.connected=false;p.ready=false;p.input={...idleInput(),yaw:p.yaw,pitch:p.pitch};p.jumpQueued=false;this.syncBots();
  if(!consented){
   try{const next=await this.allowReconnection(client,15);p.client=next;p.connected=true;p.ready=this.publicRoom||this.round.phase==='playing';p.lastInput=0;this.syncBots();return;}catch{/* reservation expired */}
  }
  this.members.delete(client.sessionId);this.syncBots();
 }
 onDispose(){publicRooms.delete(this.roomId);if(this.counted){liveRooms=Math.max(0,liveRooms-1);this.counted=false;}this.members.clear();this.brains.clear();}
 private spawn(slot:number){return this.round.mode==='control'?controlSpawn(slot,this.map,this.round.round):arenaSpawn(slot,this.map);}
 private syncBots(){
  const humans=[...this.members.values()].filter(p=>!p.bot);const connectedHumans=humans.filter(p=>p.connected).length;
  const desired=desiredBots(this.publicRoom,this.botCount,connectedHumans,humans.length,MAX_PLAYERS);
  let bots=[...this.members.values()].filter(p=>p.bot).sort((a,b)=>b.slot-a.slot);
  while(bots.length>desired){const remove=chooseBotToRemove(this.round.mode,[...this.members.values()]);const bot=bots.find(p=>p.slot===remove);if(!bot)break;this.members.delete(bot.id);this.brains.delete(bot.id);bots=bots.filter(p=>p!==bot);}
  while(bots.length<desired){const slot=chooseOpenSlot(this.round.mode,[...this.members.values()],MAX_PLAYERS,true);if(slot<0)break;
   const spawn=this.spawn(slot),id='bot-'+slot;
   const chosen=resolveLoadout({operator:['vanguard','scout','engineer','specter'][slot%4],primary:['pulse','spark','arc','prism'][slot%4]}),loadout=this.round.mode==='control'?baseRoundLoadout(chosen):chosen;
   const p:Member={id,name:'Sim Bot '+(slot+1),slot,loadout,team:playerTeam(this.round.mode,slot),bot:true,ready:true,position:spawn.position,input:{...idleInput(),yaw:spawn.yaw},combat:freshCombat(loadout.primary,loadout.secondary,loadout.operator),yaw:spawn.yaw,pitch:0,kills:0,deaths:0,hits:0,connected:true,lastInput:0,ack:0,lastPing:0,windowStart:0,messages:0,jumpQueued:false,credits:START_CREDITS,lastPurchase:0,participatingRound:0};if(this.round.mode==='control'&&this.round.phase==='playing')p.combat={...p.combat,health:0,respawn:0};this.members.set(id,p);this.brains.set(id,newBotBrain(slot));bots.push(p);
  }
 }
 private updateBot(p:Member,participants:readonly VirtualParticipant[],now:number){
  const brain=this.brains.get(p.id)??newBotBrain(p.slot);this.brains.set(p.id,brain);const self=participants.find(q=>q.id===p.id);if(!self)return;
  p.input=botInput(brain,self,participants,this.map,this.tick,this.round.mode==='control'?this.control.zone:undefined);p.lastInput=now;
 }
 private resetRound(rotate=false,newSeries=false){
  for(const bot of this.members.values())if(bot.bot)this.brains.set(bot.id,newBotBrain(bot.slot));
  if(rotate&&this.rotate&&(this.round.mode!=='control'||newSeries))this.map=this.map.id==='hangar'?MAPS.relay:this.map.id==='relay'?MAPS.district:MAPS.hangar;
  if(this.round.mode==='control'&&rotate){this.control=freshControl(this.map.id);}
  for(const p of this.members.values()){if(this.round.mode==='control'&&rotate){p.loadout=baseRoundLoadout(p.loadout);if(newSeries)p.credits=START_CREDITS;}const spawn=this.spawn(p.slot);p.position=spawn.position;p.yaw=spawn.yaw;p.pitch=0;p.combat=freshCombat(p.loadout.primary,p.loadout.secondary,p.loadout.operator);p.input={...idleInput(),yaw:p.yaw};p.lastInput=0;p.kills=0;p.deaths=0;p.hits=0;p.jumpQueued=false;if(rotate)p.ready=p.bot||this.publicRoom;}
 }
 private simulate(){
  this.tick++;const dt=1/TICK_RATE,now=Date.now();
  const members=[...this.members.values()].filter(p=>p.connected);
  const humans=members.filter(p=>!p.bot),roster={humans:humans.length,ready:humans.filter(p=>p.ready).length,participants:members.length};
  if(this.round.mode==='control'){
   const players:Presence[]=members.map(p=>({...p.position,team:p.team,health:p.combat.health,connected:p.connected}));
   const result=advanceControlRound(this.round,this.control,dt,roster,players);this.round=result.state;this.control=result.control;
   if(result.ended)for(const p of this.members.values())if(p.connected&&p.participatingRound===this.round.round)p.credits=rewardCredits(p.credits,this.round.winnerTeam==='none'?400:p.team===this.round.winnerTeam?600:450);
   if(result.reset)this.resetRound(true,result.newSeries);if(result.started){this.resetRound(false);for(const p of members)p.participatingRound=this.round.round;}
  }else{const result=advanceRound(this.round,dt,members.map(p=>({id:p.id,name:p.name,kills:p.kills})),roster);this.round=result.state;if(result.reset)this.resetRound(true);if(result.started)this.resetRound(false);}
  if(this.round.phase==='playing'&&humans.length>0){
  const participants:VirtualParticipant[]=members.map(p=>({id:p.id,slot:p.slot,team:p.team,position:p.position,health:p.combat.health,weapon:p.combat.weapon,ammo:p.combat.ammo,reserve:p.combat.reserve}));
  for(const p of members){if(p.bot)this.updateBot(p,participants,now);

   if(this.round.mode==='control'&&p.combat.health<=0)continue;
   const state=tickCombat(p.combat,dt);p.combat=state.state;
   if(state.respawned){const spawn=arenaSpawn(p.slot,this.map);p.position=spawn.position;p.yaw=spawn.yaw;p.pitch=0;p.jumpQueued=false;p.input={...idleInput(),yaw:p.yaw};p.lastInput=0;continue;}
   if(p.combat.health<=0)continue;
   const input=now-p.lastInput<400?p.input:{...idleInput(),yaw:p.yaw,pitch:p.pitch};if(input.sequence!==undefined)p.ack=Math.max(p.ack,input.sequence);
   p.yaw=input.yaw;p.pitch=input.pitch;
   p.position=stepController(p.position,{...input,jump:p.jumpQueued&&now-p.lastInput<400},dt,this.map,p.loadout.operator);p.jumpQueued=false;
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
     if(killed){p.kills++;victim.deaths++;if(this.round.mode==='control'){p.credits=rewardCredits(p.credits,100);victim.combat={...victim.combat,respawn:0};}else this.round=addPoint(this.round,p.team);victim.jumpQueued=false;}
     p.client?.send('hit',{killed,x:victim.position.x,y:victim.position.y+1,z:victim.position.z});
    }
   }
  }
  }
  if(this.tick%snapshotStride(this.round.phase)===0){
   const players:PlayerSnapshot[]=members.map(p=>({...p.position,id:p.id,name:p.name,operator:p.loadout.operator,weapon:p.combat.weapon,slot:p.combat.slot,stowedWeapon:p.combat.stowed.weapon,stowedAmmo:p.combat.stowed.ammo,team:p.team,bot:p.bot,ready:p.ready,ack:p.ack,yaw:p.yaw,pitch:p.pitch,health:p.combat.health,ammo:p.combat.ammo,reserve:p.combat.reserve,reload:p.combat.reload,respawn:p.combat.respawn,kills:p.kills,deaths:p.deaths,shots:p.combat.shots,hits:p.hits,connected:p.connected,...(this.round.mode==='control'?{credits:p.credits}:{})}));
   const snapshot:Snapshot={map:this.map.id,tick:this.tick,round:this.round,players,...(this.round.mode==='control'?{control:this.control}:{})};this.broadcast('snapshot',compactSnapshot(snapshot));
  }
 }
}
