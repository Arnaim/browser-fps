// Original operator identities and server-owned class attributes. Hitboxes and weapon damage are unchanged.
export type OperatorId='vanguard'|'scout'|'engineer'|'specter';
export type OperatorProfile={id:OperatorId;name:string;role:string;description:string;armor:number;suit:number;plates:number;visor:number;silhouette:'astronaut'|'scout'|'utility'|'angular'};
export const OPERATORS:Readonly<Record<OperatorId,Readonly<OperatorProfile>>>=Object.freeze({
 vanguard:Object.freeze({id:'vanguard',name:'Vanguard',role:'Assault',description:'Field security operator with olive uniform, protective helmet and sand-colored carrier.',armor:0x77765b,suit:0x505b4b,plates:0xa39a78,visor:0x59686b,silhouette:'astronaut'}),
 scout:Object.freeze({id:'scout',name:'Scout',role:'Recon',description:'Light reconnaissance uniform with a patrol cap, fabric face covering and compact radio.',armor:0x6b7770,suit:0x424e46,plates:0x8b9585,visor:0x59686b,silhouette:'scout'}),
 engineer:Object.freeze({id:'engineer',name:'Engineer',role:'Support',description:'Tan service uniform, reinforced equipment vest and protective utility helmet.',armor:0x9c8b65,suit:0x777060,plates:0xb2a589,visor:0x69777a,silhouette:'utility'}),
 specter:Object.freeze({id:'specter',name:'Specter',role:'Stealth',description:'Charcoal field uniform, dark helmet, fabric mask and protective goggles.',armor:0x555b57,suit:0x3d4340,plates:0x737a72,visor:0x465354,silhouette:'angular'})
});
export function operatorId(value:unknown):OperatorId{return value==='scout'||value==='engineer'||value==='specter'?value:'vanguard';}
export function operatorProfile(value:unknown):Readonly<OperatorProfile>{return OPERATORS[operatorId(value)];}

// A fixed catalog keyed only by a validated operator ID. Client-supplied
// health, mobility, timing and reserve values are never accepted.
export type ClassProfile=Readonly<{health:number;speed:number;reserveMultiplier:number;reloadMultiplier:number;swapSeconds:number;recoilRecovery:number;footstepGain:number;radarRange:number;passive:string;tradeoff:string}>;
export const CLASSES:Readonly<Record<OperatorId,ClassProfile>> = Object.freeze({
 vanguard:Object.freeze({health:110,speed:1,reserveMultiplier:1,reloadMultiplier:1,swapSeconds:.18,recoilRecovery:1.25,footstepGain:1,radarRange:18,passive:'25% faster visual recoil recovery',tradeoff:'No mobility or logistics bonus'}),
 scout:Object.freeze({health:85,speed:1.15,reserveMultiplier:1,reloadMultiplier:1,swapSeconds:.18,recoilRecovery:1,footstepGain:1,radarRange:32,passive:'32 m ally radar instead of 18 m',tradeoff:'Lower maximum health'}),
 engineer:Object.freeze({health:120,speed:.9,reserveMultiplier:1.25,reloadMultiplier:.8,swapSeconds:.18,recoilRecovery:1,footstepGain:1,radarRange:18,passive:'25% extra reserve cells; 20% shorter recharge',tradeoff:'10% slower movement'}),
 specter:Object.freeze({health:95,speed:1.05,reserveMultiplier:1,reloadMultiplier:1,swapSeconds:.12,recoilRecovery:1,footstepGain:.45,radarRange:18,passive:'55% quieter footsteps; faster equipment switching',tradeoff:'Lower maximum health than Vanguard'})
});
export function classProfile(value:unknown):ClassProfile{return CLASSES[operatorId(value)];}
