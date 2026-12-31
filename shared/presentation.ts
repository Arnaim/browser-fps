import {classProfile} from './operators.ts';
// Presentation-only helpers. No changes to authoritative match rules.
export function frameSteps(rawSeconds:number):number[]{
 if(!Number.isFinite(rawSeconds)||rawSeconds<=0)return [];
 const bounded=Math.min(.2,rawSeconds),count=Math.ceil(bounded/.05);
 return Array.from({length:count},()=>bounded/count);
}
type Marker={id:string;x:number;z:number;team:string;health:number;bot?:boolean;operator?:unknown};
export function friendlyMarkers<T extends Marker>(self:Marker,players:readonly T[]){
 const range=classProfile(self.operator).radarRange;
 return self.team==='none'?[]:players.filter(p=>p.id!==self.id&&p.team===self.team&&p.health>0&&Math.hypot(p.x-self.x,p.z-self.z)<=range);
}
