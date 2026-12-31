import type {ArenaMap} from './maps.ts';
import type {Obstacle} from './arena.ts';
import {RELAY_DECKS,RELAY_DECK_HEIGHT,RELAY_TRAVERSAL} from './relay-vertical.ts';
export type RelayFixture=Obstacle & {kind:'reactor'|'solar'|'terminal'|'cargo'|'generator'|'bulkhead'|'building-wall'|'vehicle'|'rock'};
export const RELAY_HALF=32;
const barrier=(z:number,segments:readonly (readonly [number,number])[]):RelayFixture[]=>segments.map(([a,b])=>({x:(a+b)/2,z,width:b-a,depth:.6,height:3.8,kind:'bulkhead'}));
// Two diagonal, enterable service buildings use the existing perimeter as
// their outer wall. Both have two floor-level doors and no sealed interiors.
export const RELAY_BUILDINGS=[
 {name:'North freight garage',side:-1,end:-1,x:-27.5,z:-20.5,width:9,depth:15,height:4.6,sideDoor:{x:-23,z:-20.5},endDoor:{x:-27.5,z:-13}},
 {name:'South maintenance warehouse',side:1,end:1,x:27.5,z:20.5,width:9,depth:15,height:4.6,sideDoor:{x:23,z:20.5},endDoor:{x:27.5,z:13}}
] as const;
const buildingWalls:RelayFixture[]=RELAY_BUILDINGS.flatMap(b=>[
 ...[-1,1].map(s=>({x:b.side*23,z:b.z+s*5.25,width:.5,depth:4.5,height:b.height,kind:'building-wall' as const})),
 ...[-1,1].map(s=>({x:b.x+s*3.375,z:b.end*13,width:2.25,depth:.5,height:b.height,kind:'building-wall' as const})),
 {x:b.x,z:b.end*28,width:9,depth:.5,height:b.height,kind:'building-wall' as const}
]);
export const RELAY_FIXTURES:readonly RelayFixture[]=[
 ...barrier(-9,[[-32,-17],[-12,-5],[5,12],[17,32]]),
 ...barrier(9,[[-32,-18],[-13,-6],[6,13],[18,32]]),
 {x:0,z:0,width:5,depth:5,height:4.2,kind:'reactor'},
 {x:-8,z:-3,width:3.2,depth:5.4,height:2.1,kind:'terminal'},
 {x:8,z:3,width:3.2,depth:5.4,height:2.1,kind:'generator'},
 {x:-18,z:0,width:4,depth:5.5,height:2.4,kind:'solar'},
 {x:18,z:0,width:4,depth:5.5,height:2.4,kind:'solar'},
 {x:-9,z:-16,width:5.6,depth:4.8,height:2.5,kind:'terminal'},
 {x:9,z:-16,width:5.6,depth:4.8,height:2.3,kind:'generator'},
 {x:-11,z:16,width:5.2,depth:4.8,height:2.2,kind:'cargo'},
 {x:11,z:16,width:5.2,depth:4.8,height:2.2,kind:'cargo'},
 {x:-3,z:5.4,width:3.4,depth:1.6,height:1.05,kind:'cargo'},
 {x:3,z:-5.4,width:3.4,depth:1.6,height:1.05,kind:'cargo'},
 {x:-20,z:-18,width:2.2,depth:4,height:1.8,kind:'generator'},
 {x:20,z:18,width:2.2,depth:4,height:1.8,kind:'generator'},
 ...buildingWalls,
 {x:-27.5,z:-24.5,width:3.3,depth:4.4,height:2.1,kind:'vehicle'},
 {x:27.5,z:24.5,width:3.3,depth:4.4,height:2.1,kind:'cargo'},
 {x:27.5,z:-24.5,width:4.4,depth:3.8,height:2.0,kind:'rock'},
 {x:-27.5,z:24.5,width:4.4,depth:3.8,height:2.0,kind:'rock'}
];
export const RELAY_LAYOUT:ArenaMap={id:'relay',name:'Crimson Relay',description:'64 × 64 m industrial outpost with enterable buildings, two service decks, ramps, stairs and open ground-level passages.',half:RELAY_HALF,obstacles:[...RELAY_FIXTURES,...RELAY_TRAVERSAL],
 spawns:[[0,16,0],[0,-20,Math.PI],[-18,20,0],[18,-20,Math.PI],[-17,-20,Math.PI],[17,20,0],[-15,0,Math.PI/2],[15,0,-Math.PI/2]],
 trainingSpawn:{x:0,z:16},drones:[[0,10],[-18,15],[18,-12],[-15,0],[15,0],[0,-15]],
 patrolPoints:[...RELAY_DECKS.map(d=>({x:0,y:RELAY_DECK_HEIGHT,z:d.z})),{x:0,y:0,z:10},{x:-18,y:0,z:15},{x:18,y:0,z:-12},{x:-15,y:0,z:0},{x:15,y:0,z:0},{x:0,y:0,z:-15}]};
