import { EYE_HEIGHT } from './arena.ts';
import { MAPS } from './maps.ts';
import type {ControlState} from './control.ts';
import type {RoundState,Team,MatchPhase} from './matches.ts';
import type {OperatorId} from './operators.ts';
import type {WeaponId,SlotId} from './weapons.ts';
import type { ArenaMap,MapId } from './maps.ts';
import { spawnController } from './controller.ts';
import type { Controller,MoveInput } from './controller.ts';
export const NET_PROTOCOL=12, TICK_RATE=30, MAX_PLAYERS=8, MAX_ROOMS=4;
export function snapshotStride(phase:MatchPhase){return phase==='playing'?2:phase==='warmup'?3:6;}
export type Input=MoveInput & {pitch:number;fire:boolean;reload:boolean;sequence?:number;slot?:SlotId};
export type PlayerSnapshot=Controller & {id:string;name:string;operator:OperatorId;weapon:WeaponId;slot:SlotId;stowedWeapon:WeaponId;stowedAmmo:number;team:Team;bot:boolean;ready:boolean;ack:number;yaw:number;pitch:number;health:number;ammo:number;reserve:number;reload:number;respawn:number;kills:number;deaths:number;shots:number;hits:number;connected:boolean;credits?:number};
export type Snapshot={map:MapId;tick:number;round:RoundState;players:PlayerSnapshot[];control?:ControlState};
export const idleInput=():Input=>({forward:0,strafe:0,yaw:0,pitch:0,sprint:false,jump:false,aim:false,fire:false,reload:false});
export function parseInput(value:unknown):Input|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const v=value as Record<string,unknown>;
 const number=(k:string)=>typeof v[k]==='number'&&Number.isFinite(v[k])?v[k] as number:null;
 const f=number('forward'),s=number('strafe'),yaw=number('yaw'),pitch=number('pitch');
 if(f===null||s===null||yaw===null||pitch===null)return null;
 return {forward:Math.max(-1,Math.min(1,f)),strafe:Math.max(-1,Math.min(1,s)),yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch:Math.max(-1.45,Math.min(1.45,pitch)),sprint:v.sprint===true,jump:v.jump===true,aim:v.aim===true,fire:v.fire===true,reload:v.reload===true,slot:v.slot==='primary'||v.slot==='secondary'?v.slot:undefined,sequence:typeof v.sequence==='number'&&Number.isSafeInteger(v.sequence)&&v.sequence>=0&&v.sequence<=1e9?v.sequence:undefined};
}
export function guestName(value:unknown):string{
 const s=typeof value==='string'?value.replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,18):'';
 return s||'Guest';
}
export function arenaSpawn(index:number,map:ArenaMap=MAPS.hangar){const [x,z,yaw]=map.spawns[index%map.spawns.length];return {position:{...spawnController(map),x,z},yaw};}
type Vec={x:number;y:number;z:number};
type Bounds={min:Vec;max:Vec};
// Game-space AABB intersection; the nearest solid cover or avatar wins.
export function rayBox(origin:Vec,dir:Vec,b:Bounds):number|null{
 let lo=0,hi=60;
 for(const k of ['x','y','z'] as const){
  if(Math.abs(dir[k])<1e-8){if(origin[k]<b.min[k]||origin[k]>b.max[k])return null;continue;}
  const a=(b.min[k]-origin[k])/dir[k],c=(b.max[k]-origin[k])/dir[k];
  lo=Math.max(lo,Math.min(a,c));hi=Math.min(hi,Math.max(a,c));if(lo>hi)return null;
 }
 return lo;
}
export function targetHit(shooter:Controller,yaw:number,pitch:number,targets:{id:string;position:Controller}[],map:ArenaMap=MAPS.hangar,reach=60):string|null{
 const origin={x:shooter.x,y:shooter.y+EYE_HEIGHT,z:shooter.z};
 const dir={x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)};
 let distance=Math.max(1,Math.min(60,reach)),result:string|null=null;
 for(const o of map.obstacles){
  const t=rayBox(origin,dir,{min:{x:o.x-o.width/2,y:0,z:o.z-o.depth/2},max:{x:o.x+o.width/2,y:o.height,z:o.z+o.depth/2}});
  if(t!==null)distance=Math.min(distance,t);
 }
 for(const p of targets){
  const {x,y,z}=p.position;
  const t=rayBox(origin,dir,{min:{x:x-.43,y,z:z-.43},max:{x:x+.43,y:y+1.8,z:z+.43}});
  if(t!==null&&t<distance){distance=t;result=p.id;}
 }
 return result;
}

// Compact the outbound display snapshot only; server simulation retains full precision.
export function compactSnapshot(s:Snapshot):Snapshot{
 const q=(n:number)=>Math.round(n*1000)/1000;
 return {...s,...(s.control?{control:{...s.control,cyan:q(s.control.cyan),amber:q(s.control.amber)}}:{}),round:{...s.round,seconds:Math.round(s.round.seconds*10)/10},players:s.players.map(p=>({...p,x:q(p.x),y:q(p.y),z:q(p.z),vy:q(p.vy),yaw:q(p.yaw),pitch:q(p.pitch),reload:q(p.reload),respawn:q(p.respawn)}))};
}

// Check the actual server before entering a room. Reject incompatible cached clients clearly.
export function serverCompatibility(value:unknown):'compatible'|'incompatible'|'unavailable'{
 if(!value||typeof value!=='object')return 'unavailable';const v=value as Record<string,unknown>;
 if(v.status!=='ok'||v.multiplayer!==true||typeof v.protocol!=='number')return 'unavailable';
 return v.protocol===NET_PROTOCOL?'compatible':'incompatible';
}
