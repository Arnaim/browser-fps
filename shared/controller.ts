import { PLAYER_RADIUS, WALK_SPEED } from './arena.ts';
import { MAPS } from './maps.ts';
import type { ArenaMap } from './maps.ts';
import { classProfile } from './operators.ts';
import { GEOMETRY_EPSILON as EPS,obstacleBase,obstacleTop,overlapsFootprint } from './geometry.ts';
export const SPRINT_SPEED = 9;
export const JUMP_SPEED = 6.8;
export const GRAVITY = 20;
export const PLAYER_HEIGHT = 1.8;
export const STEP_HEIGHT = .32;
// Display snapshots round coordinates to millimetres. On a 1:3 ramp, rounded
// X/Z and Y together can move the reported feet about 0.67 mm below contact.
// Keep this separate from geometric/ray precision and the allowed step height.
export const CONTACT_TOLERANCE = .001;
export type Controller = { x:number; y:number; z:number; vy:number; grounded:boolean };
export type MoveInput = { forward:number; strafe:number; yaw:number; sprint:boolean; jump:boolean; aim:boolean };
export const spawnController = (map:ArenaMap=MAPS.hangar):Controller => ({...map.trainingSpawn,y:0,vy:0,grounded:true});

export function canStandAt(x:number,y:number,z:number,map:ArenaMap=MAPS.hangar):boolean {
 if(![x,y,z].every(Number.isFinite)||y<0) return false;
 if(Math.abs(x)>map.half-PLAYER_RADIUS||Math.abs(z)>map.half-PLAYER_RADIUS) return false;
 return !map.obstacles.some(o=>{
  if(!overlapsFootprint(x,z,o,PLAYER_RADIUS))return false;
  const base=obstacleBase(o),top=obstacleTop(x,z,o,PLAYER_RADIUS);
  return top>base+EPS&&y<top-CONTACT_TOLERANCE&&y+PLAYER_HEIGHT>base+CONTACT_TOLERANCE;
 });
}

// Several standing levels may share an X/Z coordinate (for example an open
// passage below a deck). Navigation uses the same support and clearance rules.
export function supportHeights(x:number,z:number,map:ArenaMap=MAPS.hangar):number[] {
 const candidates=[0];
 for(const o of map.obstacles)if(overlapsFootprint(x,z,o,PLAYER_RADIUS))candidates.push(obstacleTop(x,z,o,PLAYER_RADIUS));
 return candidates.sort((a,b)=>a-b).filter((y,i,all)=>(i===0||Math.abs(y-all[i-1])>EPS)&&canStandAt(x,y,z,map));
}

function floorBelow(x:number,z:number,feet:number,map:ArenaMap,tolerance=CONTACT_TOLERANCE):number|undefined {
 return supportHeights(x,z,map).filter(h=>h<=feet+tolerance).at(-1);
}

export function stepController(p:Controller,i:MoveInput,dt:number,map:ArenaMap=MAPS.hangar,operator:unknown='vanguard'):Controller {
 if(![p.x,p.y,p.z,p.vy,i.forward,i.strafe,i.yaw,dt].every(Number.isFinite)||dt<=0) return {...p};
 dt=Math.min(dt,.05);
 let {x,y,z,vy,grounded}=p;
 const initialFloor=floorBelow(x,z,y,map);
 if(grounded){
  if(initialFloor===undefined||Math.abs(y-initialFloor)>CONTACT_TOLERANCE)grounded=false;
  else{y=initialFloor;vy=0;}
 }
 if(i.jump&&grounded){vy=JUMP_SPEED;grounded=false;}
 const f=Math.max(-1,Math.min(1,i.forward)),s=Math.max(-1,Math.min(1,i.strafe));
 const speed=(i.aim?WALK_SPEED*.55:i.sprint&&f>0?SPRINT_SPEED:WALK_SPEED)*classProfile(operator).speed;
 const distance=dt*speed/Math.max(1,Math.hypot(f,s));
 const dx=(s*Math.cos(i.yaw)-f*Math.sin(i.yaw))*distance,dz=(-s*Math.sin(i.yaw)-f*Math.cos(i.yaw))*distance;
 // Short, deterministic substeps prevent crossing thin railings or skipping
 // stair treads. Both the authoritative server and prediction call this code.
 const count=Math.max(1,Math.ceil(dt/.01),Math.ceil(Math.hypot(dx,dz)/.1)),slice=dt/count;
 const move=(nx:number,nz:number)=>{
  if(grounded){
   const floor=floorBelow(nx,nz,y+STEP_HEIGHT,map,EPS);
   if(floor!==undefined&&floor>=y-STEP_HEIGHT-EPS){x=nx;z=nz;y=floor;vy=0;return;}
  }
  if(canStandAt(nx,y,nz,map)){x=nx;z=nz;const floor=floorBelow(x,z,y,map);if(grounded&&(floor===undefined||Math.abs(y-floor)>CONTACT_TOLERANCE))grounded=false;}
 };
 for(let step=0;step<count;step++){
  if(!grounded){
   vy-=GRAVITY*slice;let nextY=y+vy*slice;
   if(vy>0){
    let ceiling=Infinity;
    for(const o of map.obstacles){
     if(!overlapsFootprint(x,z,o,PLAYER_RADIUS))continue;
     const base=obstacleBase(o);
     if(obstacleTop(x,z,o,PLAYER_RADIUS)>base+EPS&&base>=y+PLAYER_HEIGHT-CONTACT_TOLERANCE)ceiling=Math.min(ceiling,base);
    }
    if(nextY+PLAYER_HEIGHT>=ceiling){nextY=ceiling-PLAYER_HEIGHT;vy=0;}
   }else{
    const floor=floorBelow(x,z,y,map);
    if(floor!==undefined&&nextY<=floor){nextY=floor;vy=0;grounded=true;}
   }
   y=Math.max(0,nextY);
  }
  if(dx!==0)move(x+dx/count,z);
  if(dz!==0)move(x,z+dz/count);
 }
 return {x,y,z,vy,grounded};
}
