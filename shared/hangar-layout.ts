// Offline blockout only. This does not change the authoritative online map.
import type { ArenaMap } from './maps.ts';
import type { Obstacle } from './arena.ts';
import { DOCK_FIXTURES } from './dock-art.ts';
import { WEST_FIXTURES } from './west-art.ts';
export const HANGAR_PREVIEW_KEY='hangar-layout';
export const HANGAR_SCALE=1.25;
export const HANGAR_HALF=24*HANGAR_SCALE;
export const HANGAR_WING_EDGE=8.5*HANGAR_SCALE;
export const HANGAR_CROSS_WALL=7*HANGAR_SCALE;
export type LayoutZone={name:string;short:string;x:number;z:number;w:number;d:number;color:string};
const BASE_ZONES:readonly LayoutZone[]=[
 {name:'Cargo receiving',short:'CARGO',x:-16.25,z:-15.5,w:15.5,d:17,color:'#67794b'},
 {name:'Maintenance workshop',short:'MAINT',x:-16.25,z:0,w:15.5,d:14,color:'#8c6c3b'},
 {name:'Storage bay',short:'STORE',x:-16.25,z:15.5,w:15.5,d:17,color:'#6c647d'},
 {name:'Flight control',short:'CONTROL',x:16.25,z:-15.5,w:15.5,d:17,color:'#426f91'},
 {name:'Power systems',short:'POWER',x:16.25,z:0,w:15.5,d:14,color:'#4a8581'},
 {name:'Crew quarters',short:'CREW',x:16.25,z:15.5,w:15.5,d:17,color:'#805b66'},
 {name:'Docking hall',short:'DOCK',x:0,z:-12,w:17,d:24,color:'#4f6479'},
 {name:'Arrival hall',short:'ARRIVAL',x:0,z:12,w:17,d:24,color:'#596e7d'}
];
export const HANGAR_ZONES:readonly LayoutZone[]=BASE_ZONES.map(a=>({...a,x:a.x*HANGAR_SCALE,z:a.z*HANGAR_SCALE,w:a.w*HANGAR_SCALE,d:a.d*HANGAR_SCALE}));
export type LayoutDoor={x:number;z:number;width:number;axis:'x'|'z';name:string};
export const HANGAR_DOORS:readonly LayoutDoor[]=[
 ...[-1,1].flatMap(s=>[-15,0,15].map((z,i)=>({x:s*HANGAR_WING_EDGE,z:z*HANGAR_SCALE,width:6,axis:'x' as const,name:HANGAR_ZONES[(s<0?0:3)+i].short}))),
 ...[-1,1].flatMap(s=>[-7,7].map(z=>({x:s*17.5*HANGAR_SCALE,z:z*HANGAR_SCALE,width:5,axis:'z' as const,name:'PASSAGE'})))
];
const wallHeight=4.6,thickness=.42;
const partitions:Obstacle[]=[];
// Generate solid wall segments from door positions. Door widths and wall thickness remain human-scale.
function segments(lo:number,hi:number,gaps:{center:number;width:number}[]):[number,number][]{
 const result:[number,number][]=[];let cursor=lo;
 for(const gap of gaps.slice().sort((a,b)=>a.center-b.center)){
  const a=gap.center-gap.width/2,b=gap.center+gap.width/2;
  if(a>cursor)result.push([cursor,a]);cursor=Math.max(cursor,b);
 }
 if(cursor<hi)result.push([cursor,hi]);return result;
}
for(const side of [-1,1]){
 const wingX=side*HANGAR_WING_EDGE;
 const doors=HANGAR_DOORS.filter(d=>d.axis==='x'&&d.x===wingX).map(d=>({center:d.z,width:d.width}));
 for(const [a,b] of segments(-HANGAR_HALF,HANGAR_HALF,doors))partitions.push({x:wingX,z:(a+b)/2,width:thickness,depth:b-a,height:wallHeight});
 for(const z of [-HANGAR_CROSS_WALL,HANGAR_CROSS_WALL]){
  const gap=HANGAR_DOORS.find(d=>d.axis==='z'&&d.z===z&&Math.sign(d.x)===side)!;
  for(const [a,b] of segments(HANGAR_WING_EDGE,HANGAR_HALF,[{center:Math.abs(gap.x),width:gap.width}]))partitions.push({x:side*(a+b)/2,z,width:b-a,depth:thickness,height:wallHeight});
 }
}
export const HANGAR_PARTITIONS=partitions as readonly Obstacle[];
const BASE_COVER:readonly Obstacle[]=[
 // Blocked-out ship footprint. The art pass will replace this volume with docking architecture.
 {x:0,z:-10,width:4.8,depth:7,height:2.8},
 {x:-4.7,z:5,width:2.6,depth:2,height:1.6},{x:4.8,z:-1,width:2.4,depth:2.8,height:1.8},
 {x:-21.5,z:-13,width:2.2,depth:5,height:1.1},{x:21.5,z:-13,width:2.2,depth:5,height:1.1},
 {x:-12,z:2,width:2,depth:3,height:1.3},{x:12,z:2,width:2,depth:3,height:1.3},
 {x:-21.5,z:13,width:2.2,depth:4,height:2.2},{x:21.5,z:13,width:2.2,depth:4,height:2.2}
];
export const HANGAR_SIDE_COVER:readonly Obstacle[]=BASE_COVER.slice(3).filter(o=>o.x>0).map(o=>({...o,x:o.x*HANGAR_SCALE,z:o.z*HANGAR_SCALE}));
export const HANGAR_COVER:readonly Obstacle[]=[...DOCK_FIXTURES,...WEST_FIXTURES,...HANGAR_SIDE_COVER];
export const HANGAR_LAYOUT:ArenaMap={
 id:'hangar',name:'Orbital Hangar — Layout Lab',description:'60 × 60 m offline art preview: industrial docking hall, freight receiving, maintenance workshop and storage bay. The east wing is still a blockout.',
 half:HANGAR_HALF,obstacles:[...HANGAR_PARTITIONS,...HANGAR_COVER],
 spawns:[[0,25,0],[0,-25,Math.PI],[-21.25,23.75,0],[21.25,23.75,0],[-21.25,-23.75,Math.PI],[21.25,-23.75,Math.PI],[-21.25,0,0],[21.25,0,0]],
 trainingSpawn:{x:0,z:25},drones:[[0,16.25],[-21.25,17.5],[21.25,17.5],[-21.25,0],[21.25,0],[0,-22.5]]
};
export function layoutZone(x:number,z:number):LayoutZone{
 if(Math.abs(x)<=HANGAR_WING_EDGE)return HANGAR_ZONES[z<0?6:7];
 return HANGAR_ZONES[(x<0?0:3)+(z< -HANGAR_CROSS_WALL?0:z>HANGAR_CROSS_WALL?2:1)];
}
