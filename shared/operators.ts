// Original roster identity. All operators share identical gameplay dimensions/rules.
export type OperatorId='vanguard'|'scout'|'engineer'|'specter';
export type OperatorProfile={id:OperatorId;name:string;role:string;description:string;armor:number;suit:number;plates:number;visor:number;silhouette:'astronaut'|'scout'|'utility'|'angular'};
export const OPERATORS:Readonly<Record<OperatorId,Readonly<OperatorProfile>>>=Object.freeze({
 vanguard:Object.freeze({id:'vanguard',name:'Vanguard',role:'Expedition security',description:'Classic orbital pressure suit, white shell and amber markings.',armor:0xd98a51,suit:0x263747,plates:0xbac9d2,visor:0x75efe8,silhouette:'astronaut'}),
 scout:Object.freeze({id:'scout',name:'Scout',role:'Recon courier',description:'Compact teal field suit with a hooded sensor helmet.',armor:0x319e9d,suit:0x213b49,plates:0x6ad4cd,visor:0xb8fff3,silhouette:'scout'}),
 engineer:Object.freeze({id:'engineer',name:'Engineer',role:'Relay systems crew',description:'Industrial ochre armor, reinforced shoulders and utility pack.',armor:0xd2a04a,suit:0x473d31,plates:0xd4c1a1,visor:0xc0e4ff,silhouette:'utility'}),
 specter:Object.freeze({id:'specter',name:'Specter',role:'Night operations',description:'Angular violet exosuit with a split luminous faceplate.',armor:0x9676c4,suit:0x282438,plates:0xb6a8d5,visor:0xf4c7ff,silhouette:'angular'})
});
export function operatorId(value:unknown):OperatorId{return value==='scout'||value==='engineer'||value==='specter'?value:'vanguard';}
export function operatorProfile(value:unknown):Readonly<OperatorProfile>{return OPERATORS[operatorId(value)];}
