import {mountHangarBay} from './hangar-model-bays.ts';
import { fittedEnvironmentModel } from './environment-library.ts';
import * as THREE from 'three';
import { DOCK_FIXTURES } from '../shared/dock-art.ts';
import type { DockFixture } from '../shared/dock-art.ts';
import { HANGAR_PARTITIONS,HANGAR_WING_EDGE,HANGAR_HALF } from '../shared/hangar-layout.ts';
import { fittedModel } from './vendor.ts';
type Model=Parameters<typeof fittedModel>[0];
export function paintDockFloor(c:CanvasRenderingContext2D,extent:number){
 const scale=1024/extent,px=(x:number)=>(x+extent/2)*scale;
 const rect=(x:number,z:number,w:number,d:number,color:string)=>{c.fillStyle=color;c.fillRect(px(x-w/2),px(z-d/2),w*scale,d*scale);};
 const stroke=(x:number,z:number,w:number,d:number,color:string,width:number)=>{c.strokeStyle=color;c.lineWidth=width*scale;c.strokeRect(px(x-w/2),px(z-d/2),w*scale,d*scale);};
 const label=(text:string,x:number,z:number,size:number,color:string)=>{c.font='bold '+Math.round(size*scale)+'px sans-serif';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(text,px(x),px(z));};
 // A dark, plated central hall, with distinct dock/arrival surfaces.
 rect(0,0,HANGAR_WING_EDGE*2,extent,'#777a74');
 rect(0,-HANGAR_HALF/2,HANGAR_WING_EDGE*2,HANGAR_HALF,'#6c706a');
 rect(0,0,12.8,extent,'#636964');
 for(let z=-28;z<=28;z+=2){for(let x=-10;x<10;x+=2){stroke(x+1,z+1,1.98,1.98,'#50544f',.045);rect(x+.18,z+.18,.12,.12,'#79858a');}}
 // Mark transport lanes, docking footprint and cargo load zones.
 for(const side of [-1,1]){
  rect(side*4.6,0,.09,58,'#d0d0ba');rect(side*9.55,0,.11,58,'#bf9756');
  for(let z=-27;z<=27;z+=3)rect(side*5.25,z,.10,1.65,'#aab9bf');
  for(const z of [-18.75,0,18.75]){rect(side*8.8,z,3.5,5.3,'#787b73');for(let n=-2;n<=2;n++)rect(side*9.7,z+n*.9,1.35,.34,'#cca34e');}
 }
 rect(0,-12.5,7,10,'#525954');stroke(0,-12.5,7.2,10.2,'#ddb465',.16);
 for(const s of [-1,1])for(let n=0;n<12;n++){c.save();c.translate(px(s*3.35),px(-17+n*.82));c.rotate(-Math.PI/4);c.fillStyle=n%2?'#cfa557':'#52564e';c.fillRect(-.24*scale,-.34*scale,.48*scale,.68*scale);c.restore();}
 for(const f of DOCK_FIXTURES.filter(f=>f.kind==='cargo'||f.kind==='equipment'))stroke(f.x,f.z,f.width+.75,f.depth+.75,f.accent==='amber'?'#b29051':'#9ca59a',.075);
 label('01  /  DOCKING',0,-25.8,.88,'#b6c9cc');label('KEEP CLEAR',0,-6.7,.68,'#d2b875');
 label('ARRIVALS',0,23.0,1.02,'#c2d5dd');label('TRANSFER',0,10.2,.65,'#a6c2c7');
}
export function buildDockArt(root:THREE.Group,blockers:THREE.Mesh[]){
 const art=new THREE.Group(),vendor=new THREE.Group();art.name='Docking hall architecture';vendor.name='Licensed dock props';root.add(art,vendor);
 const cube=new THREE.BoxGeometry(1,1,1),mat={
  steel:new THREE.MeshStandardMaterial({color:0x8a908b,roughness:.72,metalness:.25}),
  dark:new THREE.MeshStandardMaterial({color:0x3e4543,roughness:.85}),
  body:new THREE.MeshStandardMaterial({color:0x686e65,roughness:.8}),
  pale:new THREE.MeshStandardMaterial({color:0xc4c5b8,roughness:.66,metalness:.15}),
  amber:new THREE.MeshStandardMaterial({color:0xa9884d,roughness:.79}),
  teal:new THREE.MeshStandardMaterial({color:0x778776,roughness:.75}),
  cyan:new THREE.MeshBasicMaterial({color:0xbfc9c3}),
  light:new THREE.MeshBasicMaterial({color:0xe7d5af}),
  glass:new THREE.MeshStandardMaterial({color:0x43565c,roughness:.23,metalness:.35,emissive:0x27373a,emissiveIntensity:.09})
 };
 type Key=keyof typeof mat;type Part={x:number;y:number;z:number;w:number;h:number;d:number;rot:number};
 const batches=new Map<Key,Part[]>();const signTextures:THREE.Texture[]=[];
 function box(x:number,y:number,z:number,w:number,h:number,d:number,k:Key,rot=0){if(w<=0||h<=0||d<=0)return;let b=batches.get(k);if(!b){b=[];batches.set(k,b);}b.push({x,y,z,w,h,d,rot});}
 const proxyMat=new THREE.MeshBasicMaterial({visible:false});
 function collider(f:DockFixture){const m=new THREE.Mesh(cube,proxyMat);m.position.set(f.x,f.height/2,f.z);m.scale.set(f.width,f.height,f.depth);m.visible=false;art.add(m);blockers.push(m);}
 function sign(text:string,x:number,y:number,z:number,w:number,h:number,angle:number,color='#d5e8e9'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d')!;
  c.fillStyle='#23323b';c.fillRect(0,0,512,128);c.fillStyle='#435965';c.fillRect(8,8,496,112);c.fillStyle='#25353e';c.fillRect(13,13,486,102);
  c.font='bold 65px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(text,256,66);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;signTextures.push(t);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));mesh.position.set(x,y,z);mesh.rotation.y=angle;art.add(mesh);
 }
 let disposed=false,loaded=0;root.userData.dockShip='loading';root.userData.dockFixtures=DOCK_FIXTURES.length;root.userData.vendorProps=0;
 async function prop(path:Model,size:number,x:number,y:number,z:number,axis:'x'|'y'|'z'='y',yaw=0,fit?:{w:number;h:number;d:number},environmentId?:string){
  try{const model=await (environmentId?fittedEnvironmentModel(environmentId,size,axis,yaw).catch(()=>fittedModel(path,size,axis,yaw)):fittedModel(path,size,axis,yaw));if(disposed)return false;
   if(fit){const ext=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());model.scale.setScalar(Math.min(1,fit.w/ext.x,fit.h/ext.y,fit.d/ext.z));}
   model.position.set(x,y,z);vendor.add(model);root.userData.vendorProps=++loaded;return true;
  }catch{return false;}
 }
 for(const f of DOCK_FIXTURES){
  const {x,z,width:w,depth:d,height:h}=f;const color:Key=f.accent==='amber'?'amber':'teal';const led:Key=f.accent==='amber'?'light':'cyan';
  collider(f);
  if(mountHangarBay(root,art,vendor,f,()=>disposed,()=>{root.userData.vendorProps=++loaded;})){
   sign(f.label,x,h*.09,z+d/2+.015,w*.65,.24,0);continue;
  }
  if(f.kind==='berth'){
   // Thin service cradle, visible clamps and actual imported craft. No tall
   // placeholder cube remains; the fallback is a shaped original shuttle.
   box(x,.12,z,w,.24,d,'dark');box(x,.22,z,w*.92,.16,d*.94,'steel');
   for(const s of [-1,1]){
    box(x+s*(w/2-.16),.42,z,.32,.38,d*.93,'amber');
    for(const t of [-1,1]){box(x+s*(w/2-.28),.68,z+t*(d/2-.4),.56,1.16,.8,'dark');box(x+s*(w/2-.28),1.24,z+t*(d/2-.4),.52,.09,.64,'cyan');}
   }
   // This conservative berth collider encloses the craft & service rails.
   const fallback=new THREE.Group();art.add(fallback);
   function fb(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,rx=0,rz=0){const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.set(rx,0,rz);fallback.add(mesh);}
   fb(new THREE.BoxGeometry(2.8,1.35,6.4),mat.pale,x,1.25,z);
   fb(new THREE.CylinderGeometry(.65,1.4,2.1,6),mat.steel,x,1.25,z-3.3,Math.PI/2);
   fb(new THREE.BoxGeometry(2.35,.75,1.8),mat.glass,x,2.13,z-1.75);
   for(const s of [-1,1]){
    fb(new THREE.BoxGeometry(1.05,1.1,3.7),mat.body,x+s*2.15,1.05,z+1.1,0,s*.13);
    fb(new THREE.BoxGeometry(1.5,.18,3.2),mat.steel,x+s*2,1.47,z+.8);
   }
   void prop('kenney/cargo-craft.glb',8.75,x,.24,z,'z',0,{w:w-.24,h:h-.24,d:d-.2}).then(ok=>{if(disposed)return;fallback.visible=!ok;root.userData.dockShip=ok?'ready':'fallback';});
   sign('BERTH 01',x,.55,z+d/2+.01,2.5,.43,0);
   continue;
  }
  if(f.kind==='equipment'){
   // A machinery cabinet with fitted generator unit in its upper recess.
   const lower=h*.50;box(x,lower/2,z,w,lower,d,'body');box(x,h-.10,z,w,.2,d,'steel');
   for(const s of [-1,1]){box(x+s*(w/2-.12),h/2,z,.24,h,d,'dark');box(x,h/2,z+s*(d/2-.10),w,.15,.20,color);}
   box(x,h*.55,z,w*.88,.12,d*.87,'dark');
   // The solid enclosure outlines the collision volume, with a visible machine.
   void prop('kenney/generator.glb',h*.42,x,lower,z,'y',Math.PI/2,{w:w*.69,h:h*.37,d:d*.7},f.label==='M-02'?'conveyor/conveyor.glb':undefined);
   for(const s of [-1,1]){box(x+s*w*.36,h*.77,z+d/2+.004,.13,.26,.018,led);box(x+s*w*.31,h*.23,z-d/2-.006,.18,.28,.018,'pale');}
   sign(f.label,x,h*.28,z+d/2+.015,w*.55,.33,0);
  }else{
   // Readable cargo crates and a security barrier, built from plated panels,
   // recessed ribs, corner protectors, and a painted utility stripe.
   box(x,h/2,z,w,h,d,f.kind==='barrier'?'dark':'body');
   box(x,h-.055,z,w,.11,d,'steel');box(x,.10,z,w,.20,d,'dark');
   for(const s of [-1,1]){
    box(x+s*(w/2+.004),h*.59,z,.016,h*.54,d*.84,color);
    box(x,h*.59,z+s*(d/2+.004),w*.84,h*.54,.016,color);
    for(const t of [-1,0,1]){box(x+s*(w/2+.012),h*.58,z+t*d*.29,.036,h*.53,.08,'dark');box(x+t*w*.29,h*.58,z+s*(d/2+.012),.08,h*.53,.036,'dark');}
    for(const t of [-1,1]){box(x+t*(w/2-.10),h/2,z+s*(d/2+.018),.20,h,.034,'steel');box(x+s*(w/2+.018),h/2,z+t*(d/2-.1),.034,h,.20,'steel');}
    box(x,h*.83,z+s*(d/2+.016),w*.65,.045,.025,led);
   }
   sign(f.label,x,h*.38,z+d/2+.024,w*.56,.34,0);
   if(f.kind==='cargo'&&h>=2.1){box(x,h*.5,z+d/2+.026,w*.94,.045,.025,'dark');}
  }
 }
 // Model-led details are placed above existing solid cover, not in walk lanes.
 for(const f of DOCK_FIXTURES.filter(f=>f.kind==='cargo'&&f.z< -18)){
  // Barrels are recessed into visible cargo storage areas near the dock.
  void prop('kenney/barrel.glb',.60,f.x-f.width*.22,f.height,f.z,'y',0,{w:.7,h:.6,d:.7});
  void prop('kenney/barrel.glb',.60,f.x+f.width*.22,f.height,f.z,'y',0,{w:.7,h:.6,d:.7});
 }
 // Architectural wall cladding exactly follows partition segments. Openings
 // stay open. Details are very thin so their silhouettes do not mislead.
 for(const o of HANGAR_PARTITIONS.filter(o=>Math.abs(Math.abs(o.x)-HANGAR_WING_EDGE)<.01&&o.width<.5)){
  const s=Math.sign(o.x),face=o.x-s*(o.width/2+.016),d=o.depth;
  box(face,.28,o.z,.035,.54,d,'dark');box(face,3.7,o.z,.035,.50,d,'body');
  box(face-s*.008,3.46,o.z,.042,.065,d*.93,'cyan');
  const panels=Math.max(1,Math.ceil(d/3));
  for(let i=0;i<panels;i++){
   const z=o.z-d/2+(i+.5)*d/panels;
   box(face,1.88,z,.035,2.55,d/panels*.94,'steel');box(face-s*.012,1.88,z,.045,2.35,d/panels*.86,'body');
   box(face-s*.019,2.75,z,.055,.09,d/panels*.69,'pale');
  }
 }
 // Raised-looking overhead service walkways and gantries are above the
 // existing movement/jump envelope; these are visual, not accessible levels.
 for(const z of [-25,-12.5,0,12.5,25]){
  for(const s of [-1,1]){
   box(s*8.1,5.48,z,4.6,.34,.78,'dark');
   box(s*8.1,5.26,z,4.4,.09,.47,'light');
   box(s*9.8,5.78,z,.62,.95,.65,'steel');
  }
  box(0,6.06,z,20.7,.25,.68,'steel');box(0,5.91,z,15.2,.06,.10,'cyan');
 }
 for(const s of [-1,1]){
  box(s*8.7,6.11,0,.65,.43,HANGAR_HALF*2-.8,'dark');box(s*8.7,5.86,0,.12,.07,HANGAR_HALF*2-1.2,'cyan');
  // Back bulkhead frames and distinct arrival/dock portals.
  for(const t of [-1,1]){box(s*8.9,2.5,t*(HANGAR_HALF-.03),1.6,4.8,.035,'body');box(s*8.9,2.5,t*(HANGAR_HALF-.05),.11,3.9,.035,'cyan');}
 }
 // V2 closed freight shutters are built by the architectural module.
 // Merge repeated box details into one instanced draw per material.
 const matrix=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),scale=new THREE.Vector3(),axis=new THREE.Vector3(0,1,0);
 for(const [k,list] of batches){const instance=new THREE.InstancedMesh(cube,mat[k],list.length);for(const [i,b] of list.entries()){matrix.compose(p.set(b.x,b.y,b.z),q.setFromAxisAngle(axis,b.rot),scale.set(b.w,b.h,b.d));instance.setMatrixAt(i,matrix);}instance.instanceMatrix.needsUpdate=true;instance.computeBoundingSphere();art.add(instance);}
 root.userData.dockArt='ready';
 return ()=>{disposed=true;root.remove(vendor);for(const t of signTextures)t.dispose();};
}
