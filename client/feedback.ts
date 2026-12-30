import type {MapId} from '../shared/maps.ts';
export type Surface='metal'|'concrete';
export type Sample={x:number;z:number;grounded:boolean};
export function surfaceAt(map:MapId,x:number,z:number):Surface{
 // The map art determines a broad acoustic zone, not individual materials.
 return map==='hangar'&&(Math.abs(x)<10.625||Math.abs(z)<8.75)?'metal':'concrete';
}
export function spatialMix(listener:{x:number;z:number;yaw:number},source:{x:number;z:number}){
 const dx=source.x-listener.x,dz=source.z-listener.z,d=Math.hypot(dx,dz);
 if(!Number.isFinite(d)||!Number.isFinite(listener.yaw))return {gain:0,pan:0};
 const gain=Math.max(0,1-d/30)**2;
 return {gain,pan:d<.001?0:Math.max(-1,Math.min(1,(dx*Math.cos(listener.yaw)-dz*Math.sin(listener.yaw))/d))};
}
export class Footsteps{
 private last:Sample|undefined;private traveled=0;
 count=0;
 reset(){this.last=undefined;this.traveled=0;}
 sample(p:Sample){
  const result={step:false,land:false,jump:false};
  if(!Number.isFinite(p.x)||!Number.isFinite(p.z)){this.reset();return result;}
  const before=this.last;this.last={...p};if(!before)return result;
  const d=Math.hypot(p.x-before.x,p.z-before.z);
  if(d>3.5){this.traveled=0;return result;}
  result.jump=before.grounded&&!p.grounded;result.land=!before.grounded&&p.grounded;
  if(!p.grounded||result.land){this.traveled=0;return result;}
  if(d>.0001)this.traveled+=d;
  if(this.traveled>=1.95){this.traveled%=1.95;result.step=true;this.count++;}
  return result;
 }
}
