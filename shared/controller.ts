import { PLAYER_RADIUS, WALK_SPEED } from './arena.ts';
import { MAPS } from './maps.ts';
import type { ArenaMap } from './maps.ts';
import type { Obstacle } from './arena.ts';
import {classProfile} from './operators.ts';
export const SPRINT_SPEED = 9;
export const JUMP_SPEED = 6.8;
export const GRAVITY = 20;
export const PLAYER_HEIGHT = 1.8;
export type Controller = { x:number; y:number; z:number; vy:number; grounded:boolean };
export type MoveInput = { forward:number; strafe:number; yaw:number; sprint:boolean; jump:boolean; aim:boolean };
export const spawnController = (map:ArenaMap=MAPS.hangar):Controller => ({...map.trainingSpawn,y:0,vy:0,grounded:true});
const overlaps = (x:number,z:number,o:Obstacle) =>
 Math.abs(x-o.x)<o.width/2+PLAYER_RADIUS && Math.abs(z-o.z)<o.depth/2+PLAYER_RADIUS;
export function canStandAt(x:number,y:number,z:number,map:ArenaMap=MAPS.hangar):boolean {
 if(![x,y,z].every(Number.isFinite)||y<0) return false;
 if(Math.abs(x)>map.half-PLAYER_RADIUS||Math.abs(z)>map.half-PLAYER_RADIUS) return false;
 return !map.obstacles.some(o=>y<o.height-0.0001&&overlaps(x,z,o));
}
function support(x:number,z:number,feet:number,map:ArenaMap):number {
 return map.obstacles.reduce((h,o)=>overlaps(x,z,o)&&o.height<=feet+0.0001?Math.max(h,o.height):h,0);
}
export function stepController(p:Controller,i:MoveInput,dt:number,map:ArenaMap=MAPS.hangar,operator:unknown='vanguard'):Controller {
 if(![p.x,p.y,p.z,p.vy,i.forward,i.strafe,i.yaw,dt].every(Number.isFinite)||dt<=0) return {...p};
 dt=Math.min(dt,.05);
 let {x,y,z,vy,grounded}=p;
 if(i.jump&&grounded){vy=JUMP_SPEED;grounded=false;}
 if(!grounded){vy-=GRAVITY*dt; const floor=support(x,z,y,map); y+=vy*dt;if(vy<=0&&y<=floor){y=floor;vy=0;grounded=true;}}
 const f=Math.max(-1,Math.min(1,i.forward)),s=Math.max(-1,Math.min(1,i.strafe));
 const speed=i.aim?WALK_SPEED*.55:i.sprint&&f>0?SPRINT_SPEED:WALK_SPEED;
 const d=dt*speed*classProfile(operator).speed/Math.max(1,Math.hypot(f,s));
 const dx=(s*Math.cos(i.yaw)-f*Math.sin(i.yaw))*d,dz=(-s*Math.sin(i.yaw)-f*Math.cos(i.yaw))*d;
 if(canStandAt(x+dx,y,z,map))x+=dx;
 if(canStandAt(x,y,z+dz,map))z+=dz;
 if(grounded&&y>support(x,z,y,map)+.0001)grounded=false;
 return {x,y,z,vy,grounded};
}
