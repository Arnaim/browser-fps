import { OBSTACLES,SPAWN,ARENA_HALF } from './arena.ts';
import type { Obstacle,Point } from './arena.ts';
export type MapId='hangar'|'relay';
export type ArenaMap={id:MapId;name:string;description:string;half:number;obstacles:readonly Obstacle[];spawns:readonly (readonly [number,number,number])[];trainingSpawn:Point;drones:readonly (readonly [number,number])[]};
const HANGAR_SPAWNS=[[0,12,0],[0,6,Math.PI],[-15,12,0],[15,-12,Math.PI],[-15,-12,Math.PI],[15,12,0],[-5,-16,Math.PI],[5,16,0]] as const;
export const MAPS:Readonly<Record<MapId,ArenaMap>>={
 hangar:{id:'hangar',name:'Orbital Hangar',description:'Blue-lit orbital freight dock, broad lanes and cargo cover.',half:ARENA_HALF,obstacles:OBSTACLES,spawns:HANGAR_SPAWNS,trainingSpawn:SPAWN,drones:[[0,6],[-4,3],[4,3],[-13,-2],[13,-2],[0,-8]]},
 relay:{id:'relay',name:'Crimson Relay',description:'Desert communications facility, split corridors and a central reactor.',half:20,obstacles:[
 {x:0,z:0,width:5,depth:5,height:4.2},{x:-8,z:-7,width:3,depth:8,height:3.2},{x:8,z:7,width:3,depth:8,height:3.2},
 {x:-10,z:6,width:5,depth:2,height:2.4},{x:10,z:-6,width:5,depth:2,height:2.4},
 {x:-2,z:-12,width:6,depth:2,height:1.1},{x:2,z:12,width:4,depth:2,height:1.1},
 {x:-15,z:-1,width:2,depth:4,height:2.4},{x:15,z:1,width:2,depth:4,height:2.4}
 ],spawns:[[0,16,0],[-4,9,Math.PI],[-16,15,0],[16,-15,Math.PI],[-15,-15,Math.PI],[15,15,0],[5,-16,Math.PI],[-5,16,0]],trainingSpawn:{x:0,z:16},drones:[[0,9],[-5,4],[5,1],[-15,9],[14,-10],[0,-7]]}
};
export function mapId(v:unknown):MapId{return v==='relay'?'relay':'hangar';}
export function arenaMap(v:unknown):ArenaMap{return MAPS[mapId(v)];}
