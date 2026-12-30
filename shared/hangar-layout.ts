// Offline blockout only. This does not change the authoritative online map.
import type { ArenaMap } from './maps.ts';
import type { Obstacle } from './arena.ts';
export const HANGAR_PREVIEW_KEY='hangar-layout';
export const HANGAR_HALF=24;
export type LayoutZone={name:string;short:string;x:number;z:number;w:number;d:number;color:string};
export const HANGAR_ZONES:readonly LayoutZone[]=[
 {name:'Cargo receiving',short:'CARGO',x:-16.25,z:-15.5,w:15.5,d:17,color:'#67794b'},
 {name:'Maintenance workshop',short:'MAINT',x:-16.25,z:0,w:15.5,d:14,color:'#8c6c3b'},
 {name:'Storage bay',short:'STORE',x:-16.25,z:15.5,w:15.5,d:17,color:'#6c647d'},
 {name:'Flight control',short:'CONTROL',x:16.25,z:-15.5,w:15.5,d:17,color:'#426f91'},
 {name:'Power systems',short:'POWER',x:16.25,z:0,w:15.5,d:14,color:'#4a8581'},
 {name:'Crew quarters',short:'CREW',x:16.25,z:15.5,w:15.5,d:17,color:'#805b66'},
 {name:'Docking hall',short:'DOCK',x:0,z:-12,w:17,d:24,color:'#4f6479'},
 {name:'Arrival hall',short:'ARRIVAL',x:0,z:12,w:17,d:24,color:'#596e7d'}
];
export type LayoutDoor={x:number;z:number;width:number;axis:'x'|'z';name:string};
export const HANGAR_DOORS:readonly LayoutDoor[]=[
 ...[-1,1].flatMap(s=>[-15,0,15].map((z,i)=>({x:s*8.5,z,width:6,axis:'x' as const,name:HANGAR_ZONES[(s<0?0:3)+i].short}))),
 ...[-1,1].flatMap(s=>[-7,7].map(z=>({x:s*17.5,z,width:5,axis:'z' as const,name:'PASSAGE'})))
];
const wallHeight=4.6,thickness=.42;
const partitions:Obstacle[]=[];
for(const side of [-1,1]){
 // Three 6m doorways join each wing to the main hall.
 for(const [a,b] of [[-24,-18],[-12,-3],[3,12],[18,24]])partitions.push({x:side*8.5,z:(a+b)/2,width:thickness,depth:b-a,height:wallHeight});
 // Two cross-walls subdivide each wing. A second doorway connects neighboring rooms.
 for(const z of [-7,7])for(const [a,b] of [[8.5,15],[20,24]])partitions.push({x:side*(a+b)/2,z,width:b-a,depth:thickness,height:wallHeight});
}
export const HANGAR_PARTITIONS=partitions as readonly Obstacle[];
export const HANGAR_COVER:readonly Obstacle[]=[
 // Blocked-out ship footprint. The art pass will replace this volume with docking architecture.
 {x:0,z:-10,width:4.8,depth:7,height:2.8},
 {x:-4.7,z:5,width:2.6,depth:2,height:1.6},{x:4.8,z:-1,width:2.4,depth:2.8,height:1.8},
 {x:-21.5,z:-13,width:2.2,depth:5,height:1.1},{x:21.5,z:-13,width:2.2,depth:5,height:1.1},
 {x:-12,z:2,width:2,depth:3,height:1.3},{x:12,z:2,width:2,depth:3,height:1.3},
 {x:-21.5,z:13,width:2.2,depth:4,height:2.2},{x:21.5,z:13,width:2.2,depth:4,height:2.2}
];
export const HANGAR_LAYOUT:ArenaMap={
 id:'hangar',name:'Orbital Hangar — Layout Lab',description:'Experimental 48 × 48 m blockout: a central docking hall, six side rooms, ten open doorways and connected loops. Offline only; artwork comes after playtesting.',
 half:HANGAR_HALF,obstacles:[...HANGAR_PARTITIONS,...HANGAR_COVER],
 spawns:[[0,20,0],[0,-20,Math.PI],[-17,19,0],[17,19,0],[-17,-19,Math.PI],[17,-19,Math.PI],[-17,0,0],[17,0,0]],
 trainingSpawn:{x:0,z:20},drones:[[0,13],[-17,14],[17,14],[-17,0],[17,0],[0,-18]]
};
export function layoutZone(x:number,z:number):LayoutZone{
 if(Math.abs(x)<=8.5)return HANGAR_ZONES[z<0?6:7];
 return HANGAR_ZONES[(x<0?0:3)+(z< -7?0:z>7?2:1)];
}
