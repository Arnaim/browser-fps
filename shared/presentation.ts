// Presentation-only helpers. No changes to authoritative match rules.
export function frameSteps(rawSeconds:number):number[]{
 if(!Number.isFinite(rawSeconds)||rawSeconds<=0)return [];
 const bounded=Math.min(.2,rawSeconds),count=Math.ceil(bounded/.05);
 return Array.from({length:count},()=>bounded/count);
}
type Marker={id:string;x:number;z:number;team:string;health:number;bot?:boolean};
export function friendlyMarkers(self:Marker,players:readonly Marker[]){
 return self.team==='none'?[]:players.filter(p=>p.id!==self.id&&p.team===self.team&&p.health>0);
}
