// Original roster identity. All operators share identical gameplay dimensions/rules.
export type OperatorId='vanguard'|'scout'|'engineer'|'specter';
export type OperatorProfile={id:OperatorId;name:string;role:string;description:string;armor:number;suit:number;plates:number;visor:number;silhouette:'astronaut'|'scout'|'utility'|'angular'};
export const OPERATORS:Readonly<Record<OperatorId,Readonly<OperatorProfile>>>=Object.freeze({
 vanguard:Object.freeze({id:'vanguard',name:'Vanguard',role:'Expedition security',description:'Field security operator with olive uniform, protective helmet and sand-colored carrier.',armor:0x77765b,suit:0x505b4b,plates:0xa39a78,visor:0x59686b,silhouette:'astronaut'}),
 scout:Object.freeze({id:'scout',name:'Scout',role:'Recon courier',description:'Light reconnaissance uniform with a patrol cap, fabric face covering and compact radio.',armor:0x6b7770,suit:0x424e46,plates:0x8b9585,visor:0x59686b,silhouette:'scout'}),
 engineer:Object.freeze({id:'engineer',name:'Engineer',role:'Relay systems crew',description:'Tan service uniform, reinforced equipment vest and protective utility helmet.',armor:0x9c8b65,suit:0x777060,plates:0xb2a589,visor:0x69777a,silhouette:'utility'}),
 specter:Object.freeze({id:'specter',name:'Specter',role:'Night operations',description:'Charcoal field uniform, dark helmet, fabric mask and protective goggles.',armor:0x555b57,suit:0x3d4340,plates:0x737a72,visor:0x465354,silhouette:'angular'})
});
export function operatorId(value:unknown):OperatorId{return value==='scout'||value==='engineer'||value==='specter'?value:'vanguard';}
export function operatorProfile(value:unknown):Readonly<OperatorProfile>{return OPERATORS[operatorId(value)];}
