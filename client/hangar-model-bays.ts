import * as THREE from 'three';
import type {Obstacle} from '../shared/arena.ts';
import {fittedEnvironmentModel} from './environment-library.ts';

// These are hand-selected catalog entries, not a bulk import of all 142 models.
// Recesses remain solid cover with a visible rear panel, base and side panels.
// Identical models/cover are used at every render scale and on both clients.
export const HANGAR_BAY_ASSETS={
 'SERVICE 07':'conveyor/conveyor.glb',
 'L-12':'space/space-truck.glb',
 'R-15':'warehouse/cable-reel.glb',
 'M-25':'space/drilling-rig.glb',
 'F-35':'space/roof-solar-module.glb',
 'LOUNGE 65':'household/2-seat-sofa-01.glb'
} as const;
export function mountHangarBay(root:THREE.Group,art:THREE.Group,vendor:THREE.Group,
 f:Obstacle&{label:string},isDisposed:()=>boolean,onLoad:()=>void):boolean{
 const id=HANGAR_BAY_ASSETS[f.label as keyof typeof HANGAR_BAY_ASSETS];
 if(!id)return false;
 const {x,z,width:w,depth:d,height:h}=f;
 const frame=new THREE.Group();frame.name='Fitted equipment bay '+f.label;art.add(frame);
 const cube=new THREE.BoxGeometry(1,1,1);
 const steel=new THREE.MeshStandardMaterial({color:0x69757c,roughness:.83,metalness:.22});
 const dark=new THREE.MeshStandardMaterial({color:0x37444a,roughness:.92});
 const trim=new THREE.MeshStandardMaterial({color:f.label==='LOUNGE 65'?0xc0a69c:0xba9d61,roughness:.82});
 const platform=h*.17,side=Math.min(.22,w*.08),back=Math.min(.25,d*.08);
 function box(group:THREE.Group,xx:number,yy:number,zz:number,ww:number,hh:number,dd:number,m:THREE.Material){
  const part=new THREE.Mesh(cube,m);part.position.set(xx,yy,zz);part.scale.set(ww,hh,dd);group.add(part);
 }
 box(frame,x,platform/2,z,w,platform,d,dark);
 box(frame,x,h/2,z-d/2+back/2,w,h,back,steel);
 for(const s of [-1,1]){
  box(frame,x+s*(w/2-side/2),h/2,z,side,h,d,steel);
  box(frame,x+s*(w/2-side/2),h-.07,z,side+.02,.14,d,trim);
 }
 box(frame,x,platform+.04,z+d/2-.04,w,.08,.08,trim);
 // A recognizable procedural equipment fallback stays visible until the
 // actual model has been decoded, normalized and attached to the scene.
 const fallback=new THREE.Group();frame.add(fallback);
 const innerW=w-2*side-.16,innerD=d-back-.22,innerH=h-platform-.10;
 const centerZ=z+back/2;
 box(fallback,x,platform+innerH*.29,centerZ,innerW*.84,innerH*.58,innerD*.82,steel);
 box(fallback,x,platform+innerH*.64,centerZ,innerW*.68,innerH*.13,innerD*.74,trim);
 root.userData.hangarBayCount=(root.userData.hangarBayCount??0)+1;
 void fittedEnvironmentModel(id,innerH,'y').then(model=>{
  if(isDisposed())return;
  const extent=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  if(![extent.x,extent.y,extent.z].every(v=>Number.isFinite(v)&&v>0))return;
  const fit=Math.min(1,innerW/extent.x,innerH/extent.y,innerD/extent.z);
  if(!Number.isFinite(fit)||fit<=0)return;
  model.scale.setScalar(fit);model.position.set(x,platform,centerZ);
  vendor.add(model);fallback.visible=false;
  root.userData.hangarBayLoaded=(root.userData.hangarBayLoaded??0)+1;onLoad();
 }).catch(()=>{/* Leave the visible equipment fallback; shared cover is unchanged. */});
 return true;
}
