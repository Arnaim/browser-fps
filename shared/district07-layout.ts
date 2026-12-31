import type {ArenaMap} from './maps.ts';
import type {Obstacle} from './arena.ts';

export const DISTRICT07_HALF=32;
export type DistrictBuilding={
 id:'garage'|'cafe'|'warehouse'|'market';name:string;
 x:number;z:number;width:number;depth:number;height:number;
};
export type DistrictFixture=Obstacle&{
 kind:'wall'|'vehicle'|'furniture'|'equipment'|'market'|'barricade'|'planter';
 label:string;building?:DistrictBuilding['id'];asset?:string;
};
// Two independent street-level entrances per building. Do not use solid
// building boxes: clients, bots and the server all navigate these interiors.
export const DISTRICT07_BUILDINGS:readonly DistrictBuilding[]=[
 {id:'garage',name:'07 Auto Service',x:-18,z:-18,width:16,depth:15,height:4.65},
 {id:'cafe',name:'Copper Cafe',x:18,z:-18,width:16,depth:15,height:4.65},
 {id:'warehouse',name:'Freight Exchange',x:-18,z:18,width:16,depth:15,height:4.65},
 {id:'market',name:'Night Market',x:18,z:18,width:16,depth:15,height:4.65}
];
export const DISTRICT07_DOORS= DISTRICT07_BUILDINGS.flatMap(b=>[
 {x:b.x-Math.sign(b.x)*b.width/2,z:b.z,axis:'x' as const,width:5,building:b.id},
 {x:b.x,z:b.z-Math.sign(b.z)*b.depth/2,axis:'z' as const,width:5,building:b.id}
]);
const wall=(b:DistrictBuilding,x:number,z:number,w:number,d:number):DistrictFixture=>({
 kind:'wall',label:b.name,x,z,width:w,depth:d,height:b.height,building:b.id
});
const t=.42,door=5;
const buildingWalls:DistrictFixture[]=DISTRICT07_BUILDINGS.flatMap(b=>{
 const centralX=b.x-Math.sign(b.x)*b.width/2,outerX=b.x+Math.sign(b.x)*b.width/2;
 const centralZ=b.z-Math.sign(b.z)*b.depth/2,outerZ=b.z+Math.sign(b.z)*b.depth/2;
 const zLength=(b.depth-door)/2,xLength=(b.width-door)/2;
 return [
  wall(b,outerX,b.z,t,b.depth),
  wall(b,centralX,b.z-(door+zLength)/2,t,zLength),
  wall(b,centralX,b.z+(door+zLength)/2,t,zLength),
  wall(b,b.x,outerZ,b.width,t),
  wall(b,b.x-(door+xLength)/2,centralZ,xLength,t),
  wall(b,b.x+(door+xLength)/2,centralZ,xLength,t)
 ];
});
export const DISTRICT07_PROPS:readonly DistrictFixture[]=[
 {kind:'vehicle',label:'Service van',building:'garage',asset:'city/cargo-truck.glb',x:-20.4,z:-21,width:3.3,depth:4.4,height:2.25},
 {kind:'equipment',label:'Workshop tools',building:'garage',asset:'warehouse/cable-reel.glb',x:-13.8,z:-22,width:2.3,depth:2.4,height:1.8},
 {kind:'furniture',label:'Cafe lounge',building:'cafe',asset:'household/2-seat-sofa-01.glb',x:20,z:-20.7,width:3.6,depth:2.3,height:1.45},
 {kind:'furniture',label:'Cafe counter',building:'cafe',asset:'essentials/prop-chair.glb',x:22,z:-14,width:2.5,depth:2.2,height:1.4},
 {kind:'equipment',label:'Freight rack',building:'warehouse',asset:'warehouse/cable-reel.glb',x:-22,z:21,width:2.5,depth:3.6,height:2.3},
 {kind:'equipment',label:'Warehouse pallet',building:'warehouse',asset:'conveyor/conveyor.glb',x:-14,z:22,width:2.6,depth:2.8,height:1.7},
 {kind:'market',label:'Street market stall',building:'market',asset:'household/2-seat-sofa-01.glb',x:14.3,z:21.5,width:2.8,depth:2.3,height:1.45},
 {kind:'market',label:'Night market counter',building:'market',asset:'warehouse/cable-reel.glb',x:22,z:21.5,width:2.8,depth:2.3,height:1.45},
 {kind:'vehicle',label:'North delivery truck',asset:'city/cargo-truck.glb',x:0,z:-14,width:2.9,depth:4.5,height:2.3},
 {kind:'vehicle',label:'South delivery truck',asset:'city/cargo-truck.glb',x:0,z:14,width:2.9,depth:4.5,height:2.3},
 {kind:'barricade',label:'West road barrier',x:-16,z:0,width:4.6,depth:2.3,height:1.35},
 {kind:'barricade',label:'East road barrier',x:16,z:0,width:4.6,depth:2.3,height:1.35},
 ...[-1,1].flatMap(s=>[-1,1].map(q=>({
  kind:'planter' as const,label:'Corner planter',x:s*6.8,z:q*6.8,width:1.6,depth:1.6,height:1.25
 })))
];
export const DISTRICT07_FIXTURES:readonly DistrictFixture[]=[...buildingWalls,...DISTRICT07_PROPS];
export const DISTRICT07_LAYOUT:ArenaMap={
 id:'district',name:'District 07',
 description:'64 × 64 m city block: four enterable shops and workshops, intersecting streets, alleys, parked trucks and a central checkpoint.',
 half:DISTRICT07_HALF,obstacles:DISTRICT07_FIXTURES,
 spawns:[[0,27,0],[0,-27,Math.PI],[-27,0,Math.PI/2],[27,0,-Math.PI/2],[-28,28,0],[28,-28,Math.PI],[-28,-28,Math.PI],[28,28,0]],
 trainingSpawn:{x:0,z:27},
 drones:[[0,-27],[-27,0],[27,0],[0,0],[-8,0],[8,0]]
};
