import { HANGAR_LAYOUT } from './hangar-layout.ts';
import { RELAY_LAYOUT } from './relay-layout.ts';
import { DISTRICT07_LAYOUT } from './district07-layout.ts';
import type { Obstacle,Point } from './arena.ts';
export type MapId='hangar'|'relay'|'district';
export type ArenaMap={id:MapId;name:string;description:string;half:number;obstacles:readonly Obstacle[];spawns:readonly (readonly [number,number,number])[];trainingSpawn:Point;drones:readonly (readonly [number,number])[];patrolPoints?:readonly {x:number;y:number;z:number}[]};
export const MAPS:Readonly<Record<MapId,ArenaMap>>={
 hangar:{...HANGAR_LAYOUT,name:'Orbital Hangar',description:'72 × 72 m orbital freight dock, connected wings, spacecraft and shared cover.'},
 relay:RELAY_LAYOUT,
 district:DISTRICT07_LAYOUT
};
export function mapId(v:unknown):MapId{return v==='relay'?'relay':v==='district'?'district':'hangar';}
export function arenaMap(v:unknown):ArenaMap{return MAPS[mapId(v)];}
