import type {MapId,ArenaMap} from './maps.ts';
import type {Point} from './arena.ts';
import type {RoundState,Team,Readiness} from './matches.ts';
import type {Loadout} from './loadouts.ts';
import type {WeaponId} from './weapons.ts';
import {WEAPONS} from './weapons.ts';
import {spawnController} from './controller.ts';

export const CONTROL_SECONDS=90,BUY_SECONDS=12,CAPTURE_SECONDS=12,SERIES_TARGET=5,START_CREDITS=900,MAX_CREDITS=3000;
export type ControlTeam='cyan'|'amber';
export type ControlZone=Point & {radius:number;label:string};
export type ControlState={zone:ControlZone;cyan:number;amber:number;occupant:Team;contested:boolean;reason:string;seriesWinner:Team};
export const CONTROL_ZONES:Readonly<Record<MapId,ControlZone>>={
 hangar:{x:0,z:-3.6,radius:2.15,label:'Dock checkpoint'},
 relay:{x:0,z:-6.8,radius:1.8,label:'Relay checkpoint'},
 district:{x:0,z:0,radius:2.35,label:'City crossroads'}
};
export function freshControl(map:MapId):ControlState{return {zone:{...CONTROL_ZONES[map]},cyan:0,amber:0,occupant:'none',contested:false,reason:'',seriesWinner:'none'};}
export type Presence={team:Team;health:number;x:number;y:number;z:number;grounded:boolean;connected:boolean};
const live=(p:Presence)=>p.connected&&p.health>0;
export function captureTick(s:ControlState,dt:number,players:readonly Presence[]):ControlState{
 const inZone=players.filter(p=>live(p)&&p.grounded&&Math.abs(p.y)<.5&&Math.hypot(p.x-s.zone.x,p.z-s.zone.z)<=s.zone.radius);
 const cyan=inZone.some(p=>p.team==='cyan'),amber=inZone.some(p=>p.team==='amber'),occupant:Team=cyan===amber?'none':cyan?'cyan':'amber';
 const next={...s,occupant,contested:cyan&&amber};
 if(occupant==='none')return next;
 return {...next,[occupant]:Math.min(CAPTURE_SECONDS,s[occupant]+(Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0))};
}
export function controlResult(s:ControlState,players:readonly Presence[],seconds:number):{team:Team;reason:string}|null{
 if(s.cyan>=CAPTURE_SECONDS||s.amber>=CAPTURE_SECONDS)return {team:s.cyan>=CAPTURE_SECONDS?'cyan':'amber',reason:'Checkpoint secured'};
 const cyan=players.some(p=>p.team==='cyan'&&live(p)),amber=players.some(p=>p.team==='amber'&&live(p));
 if(!cyan||!amber)return {team:cyan===amber?'none':cyan?'cyan':'amber',reason:'Round survival'};
 if(seconds>0)return null;
 return {team:s.cyan===s.amber?'none':s.cyan>s.amber?'cyan':'amber',reason:'Time expired'};
}
export function advanceControlRound(s:RoundState,control:ControlState,dt:number,roster:Readiness,players:readonly Presence[]){
 const updated={...s,humanCount:roster.humans,readyCount:roster.ready,participantCount:roster.participants};
 let state=updated,next=control,reset=false,started=false,ended=false,newSeries=false;
 const eligible=roster.humans>0&&roster.ready===roster.humans&&players.some(p=>p.connected&&p.team==='cyan')&&players.some(p=>p.connected&&p.team==='amber');
 const step=Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0;
 if(s.phase==='lobby'){if(eligible)state={...updated,phase:'warmup',seconds:BUY_SECONDS};}
 else if(s.phase==='warmup'&&!eligible)state={...updated,phase:'lobby',seconds:0};
 else if(roster.humans>0){
  const seconds=Math.max(0,s.seconds-step);
  if(s.phase==='warmup'){state={...updated,seconds};if(seconds===0){state={...updated,phase:'playing',seconds:CONTROL_SECONDS};started=true;}}
  else if(s.phase==='intermission'){state={...updated,seconds};if(seconds===0){newSeries=control.seriesWinner!=='none';state={...updated,phase:'lobby',seconds:0,round:s.round+1,cyan:newSeries?0:s.cyan,amber:newSeries?0:s.amber,winner:'',winnerId:'',winnerTeam:'none'};reset=true;}}
  else{
   next=captureTick(control,step,players);
   const result=controlResult(next,players,seconds);state={...updated,seconds};
   if(result){const cyan=s.cyan+Number(result.team==='cyan'),amber=s.amber+Number(result.team==='amber');
    state={...updated,phase:'intermission',seconds:6,cyan,amber,winner:result.team==='none'?'Draw':result.team==='cyan'?'Cyan team':'Amber team',winnerTeam:result.team,winnerId:''};
    next={...next,reason:result.reason,seriesWinner:cyan>=SERIES_TARGET?'cyan':amber>=SERIES_TARGET?'amber':'none'};ended=true;}
  }
 }
 return {state,control:next,reset,started,ended,newSeries};
}
export const SHOP_PRICES:Readonly<Record<WeaponId,number>>={pulse:0,spark:350,ion:700,arc:650,flare:450,prism:500,glint:0,echo:250};
export function baseRoundLoadout(loadout:Loadout):Loadout{return {...loadout,primary:'pulse',secondary:'glint'};}
export function purchaseEquipment(loadout:Loadout,credits:number,request:unknown,allowed:boolean){
 if(!allowed||!Number.isInteger(credits)||credits<0||typeof request!=='string'||!Object.hasOwn(SHOP_PRICES,request))return null;
 const id=request as WeaponId,slot=WEAPONS[id].slot;if(loadout[slot]===id)return null;
 const price=SHOP_PRICES[id];if(credits<price)return null;
 return {loadout:{...loadout,[slot]:id} as Loadout,credits:credits-price};
}
export function rewardCredits(credits:number,amount:number){return Math.max(0,Math.min(MAX_CREDITS,Math.floor(credits+amount)));}
export function controlSpawn(slot:number,map:ArenaMap,round=1){
 // Objective-specific team staging positions on open floor. No shared
 // movement, damage or ordinary deathmatch spawn change.
 const south=(slot%2===0)===(round%2===1),index=Math.floor(slot/2)%4;
 const coords=map.id==='hangar'?(south?[[0,25],[-21.25,23.75],[21.25,23.75],[0,21]]:[[0,-25],[-21.25,-23.75],[21.25,-23.75],[0,-20]])
 :map.id==='district'?(south?[[0,27],[-27,0],[27,0],[0,22]]:[[0,-27],[-28,-28],[28,-28],[0,-22]])
 :(south?[[0,16],[-18,20],[17,20],[0,20]]:[[0,-20],[18,-20],[-17,-20],[0,-16]]);
 const [x,z]=coords[index];return {position:{...spawnController(map),x,z},yaw:south?0:Math.PI};
}
