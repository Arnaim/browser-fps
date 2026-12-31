import type {Obstacle} from './arena.ts';
export type DockFixture=Obstacle & {kind:'berth'|'cargo'|'equipment'|'barrier';label:string;accent:'cyan'|'amber'};
export const DOCK_FIXTURES:readonly DockFixture[]=[
 {kind:'berth',label:'01',accent:'cyan',x:0,z:-12.5,width:6,depth:9,height:3.12},
 {kind:'equipment',label:'M-02',accent:'cyan',x:-5.875,z:6.25,width:2.6,depth:2,height:1.6},
 {kind:'equipment',label:'P-03',accent:'amber',x:6,z:-1.25,width:2.4,depth:2.8,height:1.8},
 {kind:'cargo',label:'C-01',accent:'amber',x:-6.25,z:-22.5,width:3.4,depth:4.4,height:2.35},
 {kind:'cargo',label:'C-02',accent:'cyan',x:6.25,z:-23.5,width:3.2,depth:4.2,height:2.2},
 {kind:'cargo',label:'C-03',accent:'cyan',x:-6.5,z:-8.5,width:2.5,depth:3.2,height:1.8},
 {kind:'equipment',label:'P-04',accent:'amber',x:6.6,z:-13.6,width:2.4,depth:3.2,height:1.7},
 {kind:'barrier',label:'CHECK',accent:'amber',x:0,z:3.4,width:4.1,depth:1.5,height:1.45},
 {kind:'cargo',label:'C-05',accent:'amber',x:-6.4,z:13,width:2.8,depth:3.4,height:1.9},
 {kind:'cargo',label:'C-06',accent:'cyan',x:6.4,z:12,width:2.8,depth:3.4,height:2.1},
 {kind:'equipment',label:'SERVICE 07',accent:'cyan',x:-5.5,z:32,width:3.2,depth:3.4,height:1.8},
 {kind:'cargo',label:'C-08',accent:'amber',x:5.5,z:-32,width:3.4,depth:3.4,height:2.1}
];
// Rendering uses these same solid bounds for cover and local ray tests. The
// imported ship has a conservative berth collider rather than triangle physics.
