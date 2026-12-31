import type {Obstacle} from './arena.ts';
export type WestFixture=Obstacle & {kind:'freight'|'rack'|'loader'|'workbench'|'machine'|'lockers';label:string;zone:'cargo'|'maint'|'store'};
export const WEST_FIXTURES:readonly WestFixture[]=[
 {kind:'freight',label:'F-11',zone:'cargo',x:-26.5,z:-24.5,width:4.6,depth:5.4,height:2.65},
 {kind:'loader',label:'L-12',zone:'cargo',x:-15.4,z:-25,width:4.4,depth:4.3,height:2.2},
 {kind:'freight',label:'F-13',zone:'cargo',x:-26.5,z:-12.5,width:4.6,depth:4.2,height:1.65},
 {kind:'rack',label:'R-14',zone:'cargo',x:-15.5,z:-12.8,width:4.0,depth:3.6,height:2.4},
 {kind:'machine',label:'M-21',zone:'maint',x:-26.5,z:-4.25,width:4.6,depth:4.2,height:2.35},
 {kind:'workbench',label:'W-22',zone:'maint',x:-15.5,z:-4.75,width:4.4,depth:3.5,height:1.4},
 {kind:'workbench',label:'W-23',zone:'maint',x:-26.5,z:4.5,width:4.5,depth:3.6,height:1.55},
 {kind:'machine',label:'M-24',zone:'maint',x:-15.5,z:4.75,width:4.4,depth:3.5,height:2.2},
 {kind:'rack',label:'R-31',zone:'store',x:-26.5,z:13.25,width:4.6,depth:4.6,height:2.8},
 {kind:'lockers',label:'S-32',zone:'store',x:-15.5,z:13.25,width:4.5,depth:4.5,height:2.55},
 {kind:'rack',label:'R-33',zone:'store',x:-26.5,z:25,width:4.6,depth:4.4,height:2.4},
 {kind:'freight',label:'F-34',zone:'store',x:-15.5,z:25,width:4.5,depth:4.4,height:1.65},
 {kind:'rack',label:'R-15',zone:'cargo',x:-32.5,z:-18.75,width:3.2,depth:4.2,height:2.4},
 {kind:'machine',label:'M-25',zone:'maint',x:-32.5,z:0,width:3.2,depth:4.0,height:2.3},
 {kind:'freight',label:'F-35',zone:'store',x:-32.5,z:18.75,width:3.2,depth:4.2,height:1.85}
];
