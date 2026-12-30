import { HANGAR_LAYOUT } from './hangar-layout.ts';
import type { Obstacle,Point } from './arena.ts';
export type MapId='hangar'|'relay';
export type ArenaMap={id:MapId;name:string;description:string;half:number;obstacles:readonly Obstacle[];spawns:readonly (readonly [number,number,number])[];trainingSpawn:Point;drones:readonly (readonly [number,number])[]};
export const MAPS:Readonly<Record<MapId,ArenaMap>>={
 hangar:{...HANGAR_LAYOUT,name:'Orbital Hangar',description:'60 × 60 m orbital freight dock, connected wings, spacecraft and shared cover.'},
 relay:{id:'relay',name:'Crimson Relay',description:'Desert communications facility, split corridors and a central reactor.',half:20,obstacles:[
 {x:0,z:0,width:5,depth:5,height:4.2},{x:-8,z:-7,width:3,depth:8,height:3.2},{x:8,z:7,width:3,depth:8,height:3.2},
 {x:-10,z:6,width:5,depth:2,height:2.4},{x:10,z:-6,width:5,depth:2,height:2.4},
 {x:-2,z:-12,width:6,depth:2,height:1.1},{x:2,z:12,width:4,depth:2,height:1.1},
 {x:-15,z:-1,width:2,depth:4,height:2.4},{x:15,z:1,width:2,depth:4,height:2.4}
 ],spawns:[[0,16,0],[-4,9,Math.PI],[-16,15,0],[16,-15,Math.PI],[-15,-15,Math.PI],[15,15,0],[5,-16,Math.PI],[-5,16,0]],trainingSpawn:{x:0,z:16},drones:[[0,9],[-5,4],[5,1],[-15,9],[14,-10],[0,-7]]}
};
export function mapId(v:unknown):MapId{return v==='relay'?'relay':'hangar';}
export function arenaMap(v:unknown):ArenaMap{return MAPS[mapId(v)];}
