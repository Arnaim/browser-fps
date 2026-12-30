import { HANGAR_DOORS } from './hangar-layout.ts';
import { RELAY_FIXTURES } from './relay-layout.ts';

export type ArchitecturePortal={x:number;z:number;axis:'x'|'z';width:number;clearHeight:number;label:string};
// Portal decoration derives from authoritative gaps, never from invented
// door positions. These spans are NOT new collision volumes.
export const HANGAR_PORTALS:readonly ArchitecturePortal[]=HANGAR_DOORS.map(d=>({...d,label:d.name,clearHeight:3.40}));
export const RELAY_PORTALS:readonly ArchitecturePortal[]=[-9,9].flatMap(z=>{
 const walls=RELAY_FIXTURES.filter(o=>o.kind==='bulkhead'&&o.z===z).slice().sort((a,b)=>a.x-b.x);
 return walls.slice(0,-1).map((o,i)=>{
  const left=o.x+o.width/2,next=walls[i+1],right=next.x-next.width/2;
  return {x:(left+right)/2,z,axis:'z' as const,width:right-left,clearHeight:3.83,label:(z<0?'N':'S')+'-'+['WEST','CENTRAL','EAST'][i]};
 });
});
