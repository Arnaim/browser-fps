import type {Obstacle} from './arena.ts';
export type EastFixture=Obstacle & {kind:'console'|'comms'|'server'|'reactor'|'battery'|'bunks'|'mess'|'lockers';label:string;zone:'control'|'power'|'crew'};
export const EAST_FIXTURES:readonly EastFixture[]=[
 {kind:'console',label:'FLIGHT 41',zone:'control',x:26.5,z:-24.5,width:4.6,depth:5.4,height:1.65},
 {kind:'comms',label:'COMMS 42',zone:'control',x:15.5,z:-25,width:4.4,depth:4.3,height:2.65},
 {kind:'server',label:'NAV 43',zone:'control',x:26.5,z:-12.5,width:4.6,depth:4.2,height:2.65},
 {kind:'console',label:'OPS 44',zone:'control',x:15.5,z:-12.8,width:4.0,depth:3.6,height:1.55},
 {kind:'reactor',label:'CORE 51',zone:'power',x:26.5,z:-4.25,width:4.6,depth:4.2,height:3.25},
 {kind:'battery',label:'CELL 52',zone:'power',x:15.5,z:-4.75,width:4.4,depth:3.5,height:1.8},
 {kind:'battery',label:'CELL 53',zone:'power',x:26.5,z:4.5,width:4.5,depth:3.6,height:2.25},
 {kind:'reactor',label:'PUMP 54',zone:'power',x:15.5,z:4.75,width:4.4,depth:3.5,height:2.8},
 {kind:'bunks',label:'BERTH 61',zone:'crew',x:26.5,z:13.25,width:4.6,depth:4.6,height:2.55},
 {kind:'lockers',label:'GEAR 62',zone:'crew',x:15.5,z:13.25,width:4.5,depth:4.5,height:2.4},
 {kind:'bunks',label:'BERTH 63',zone:'crew',x:26.5,z:25,width:4.6,depth:4.4,height:2.55},
 {kind:'mess',label:'MESS 64',zone:'crew',x:15.5,z:25,width:4.5,depth:4.4,height:1.55},
 {kind:'server',label:'NAV 45',zone:'control',x:32.5,z:-18.75,width:3.2,depth:4.2,height:2.5},
 {kind:'reactor',label:'AUX 55',zone:'power',x:32.5,z:0,width:3.2,depth:4.0,height:2.5},
 {kind:'mess',label:'LOUNGE 65',zone:'crew',x:32.5,z:18.75,width:3.2,depth:4.2,height:1.55}
];
