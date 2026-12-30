import * as THREE from 'three';
import type { Environment } from './environment.ts';
import { HANGAR_LAYOUT,HANGAR_ZONES,HANGAR_PARTITIONS,HANGAR_DOORS,HANGAR_HALF,HANGAR_SCALE,HANGAR_WING_EDGE,layoutZone } from '../shared/hangar-layout.ts';
import { buildDockArt,paintDockFloor } from './dock-art.ts';
import { buildWestArt,paintWestFloor } from './west-art.ts';
import { buildEastArt,paintEastFloor } from './east-art.ts';
import { addHangarPolish } from './hangar-polish.ts';
import { addHangarArchitecture } from './tactical-architecture.ts';
import { addTacticalHangarSurfaces,finishHangarFloor,hangarStructuralGeometry } from './hangar-surfaces.ts';
const half=HANGAR_HALF,size=half*2;
const uv=(v:number)=>(v+half)/size;
function floorTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1536;const ctx=canvas.getContext('2d')!;ctx.scale(1.5,1.5);
 ctx.fillStyle='#303d4c';ctx.fillRect(0,0,1024,1024);
 for(const zone of HANGAR_ZONES){
  const x=uv(zone.x-zone.w/2)*1024,y=uv(zone.z-zone.d/2)*1024,w=zone.w/size*1024,h=zone.d/size*1024;
  ctx.fillStyle=zone.color;ctx.fillRect(x,y,w,h);ctx.strokeStyle='#bac6d0';ctx.globalAlpha=.6;ctx.lineWidth=4;ctx.strokeRect(x+5,y+5,w-10,h-10);ctx.globalAlpha=1;
  ctx.font='bold 23px sans-serif';ctx.fillStyle='#e7edf4';ctx.textAlign='center';ctx.fillText(zone.short,x+w/2,y+h*.75);
 }
 ctx.strokeStyle='rgba(20,28,38,.35)';ctx.lineWidth=1;
 for(let i=0;i<=1024;i+=1024/30){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,1024);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(1024,i);ctx.stroke();}
 paintDockFloor(ctx,size);
 paintWestFloor(ctx,size);
 paintEastFloor(ctx,size);
 for(const door of HANGAR_DOORS){
  ctx.save();ctx.translate(uv(door.x)*1024,uv(door.z)*1024);if(door.axis==='x')ctx.rotate(Math.PI/2);
  ctx.fillStyle='#edc965';ctx.fillRect(-door.width/size*512,-5,door.width/size*1024,10);ctx.restore();
 }
 finishHangarFloor(ctx,size);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=2;return tex;
}
export function buildHangarLayout(scene:THREE.Scene):Environment{
 const root=new THREE.Group();root.name='Hangar layout lab';scene.add(root);scene.background=new THREE.Color(0x69736f);scene.fog=new THREE.Fog(0x69736f,62,105);
 const blockers:THREE.Mesh[]=[];const cube=new THREE.BoxGeometry(1,1,1);const tex=floorTexture();
 const materials={
  wall:new THREE.MeshStandardMaterial({color:0xb4b1a3,roughness:.96}),
  edge:new THREE.MeshStandardMaterial({color:0x505650,roughness:.88}),
  cover:new THREE.MeshStandardMaterial({color:0x9a8761,roughness:.85}),
  roof:new THREE.MeshStandardMaterial({color:0x848982,roughness:.94}),
  guide:new THREE.MeshBasicMaterial({color:0xc4aa61}),
  glow:new THREE.MeshBasicMaterial({color:0xe7e8dc}),
  floor:new THREE.MeshStandardMaterial({color:0x777974,roughness:1}),
  zone:new THREE.MeshStandardMaterial({map:tex,roughness:1})
 };
 function box(x:number,y:number,z:number,w:number,h:number,d:number,key:keyof typeof materials,solid=false){
  const structural=key==='wall'||key==='roof';const mesh=new THREE.Mesh(structural?hangarStructuralGeometry(w,h,d):cube,materials[key]);mesh.position.set(x,y,z);if(!structural)mesh.scale.set(w,h,d);root.add(mesh);if(solid)blockers.push(mesh);return mesh;
 }
 box(0,-.21,0,size,.42,size,'floor',true);
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(size,size),materials.zone);floor.rotation.x=-Math.PI/2;floor.position.y=.004;root.add(floor);
 for(const s of [-1,1]){
  box(s*(half+.25),2.7,0,.5,5.4,size+1,'wall',true);
  box(0,2.7,s*(half+.25),size+1,5.4,.5,'wall',true);
  box(s*(half-.02),.12,0,.03,.24,size,'edge');
  box(0,.12,s*(half-.02),size,.24,.03,'edge');
  // Lower ceilings over side rooms give a distinct interior silhouette.
  box(s*(HANGAR_HALF+HANGAR_WING_EDGE)/2,4.86,0,HANGAR_HALF-HANGAR_WING_EDGE,.26,size,'roof',true);
 }
 for(const o of HANGAR_PARTITIONS)box(o.x,o.height/2,o.z,o.width,o.height,o.depth,'wall',true);

 // All doorway heads sit above the maximum jump height plus player height.
 const signTextures:THREE.Texture[]=[];
 for(const door of HANGAR_DOORS){
  const wide=door.axis==='z',w=wide?door.width:.42,d=wide?.42:door.width;
  box(door.x,4,door.z,w,1.2,d,'edge',true);
  // Thin visual strips on the wall faces mark the actual open threshold.
  for(const s of [-1,1]){
   if(wide)box(door.x,3.39,door.z+s*.23,door.width,.075,.035,'guide');
   else box(door.x+s*.23,3.39,door.z,.035,.075,door.width,'guide');
  }
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=96;const c=canvas.getContext('2d')!;
  c.fillStyle='#3d4642';c.fillRect(0,0,384,96);c.strokeStyle='#bca266';c.lineWidth=5;c.strokeRect(4,4,376,88);
  c.font='bold 43px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#eee5d2';c.fillText(door.name,192,48);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;signTextures.push(t);
  const material=new THREE.MeshBasicMaterial({map:t});
  for(const s of [-1,1]){
   const sign=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.7),material);
   sign.position.set(door.x+(wide?0:s*.24),3.98,door.z+(wide?s*.24:0));sign.rotation.y=wide?(s===1?0:Math.PI):s*Math.PI/2;root.add(sign);
  }
 }
 // Taller central hall: exposed trusses, not an uninterrupted flat roof.
 box(0,7.12,0,HANGAR_WING_EDGE*2+.4,.25,size,'roof',true);
 for(const z of [-20,-10,0,10,20].map(z=>z*HANGAR_SCALE)){
  box(0,6.63,z,HANGAR_WING_EDGE*2+.4,.45,.44,'edge',true);
  box(0,6.36,z,10*HANGAR_SCALE,.08,.16,'glow');
 }
 const disposeDock=buildDockArt(root,blockers),disposeWest=buildWestArt(root,blockers),disposeEast=buildEastArt(root,blockers);
 addHangarPolish(root);
 const disposeArchitecture=addHangarArchitecture(root);
 const disposeSurfaces=addTacticalHangarSurfaces(root,materials.wall,materials.roof);
 // Broad ambient lighting, no shadow maps or post-processing.
 root.add(new THREE.HemisphereLight(0xf0eee5,0x777a72,1.9));
 const light=new THREE.DirectionalLight(0xffefd7,1.55);light.position.set(-12,25,10);root.add(light);
 root.updateMatrixWorld(true);
 return {root,blockers,dispose(){disposeArchitecture();disposeSurfaces();disposeEast();disposeWest();disposeDock();scene.remove(root);const geometries=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});for(const g of geometries)g.dispose();for(const m of mats)m.dispose();tex.dispose();for(const t of signTextures)t.dispose();}};
}
export function drawLayoutMap(canvas:HTMLCanvasElement,x:number,z:number,yaw:number){
 const c=canvas.getContext('2d');if(!c)return;const n=canvas.width;c.clearRect(0,0,n,n);const px=(v:number)=>uv(v)*n;
 for(const a of HANGAR_ZONES){c.fillStyle=a.color;c.fillRect(px(a.x-a.w/2),px(a.z-a.d/2),a.w/size*n,a.d/size*n);}
 c.fillStyle='#17232e';for(const a of HANGAR_LAYOUT.obstacles)c.fillRect(px(a.x-a.width/2),px(a.z-a.depth/2),a.width/size*n,a.depth/size*n);
 c.fillStyle='#edf1f6';c.font='bold 10px system-ui';c.textAlign='center';c.textBaseline='middle';
 for(const a of HANGAR_ZONES)c.fillText(a.short,px(a.x),px(a.z));
 c.save();c.translate(px(x),px(z));c.rotate(-yaw);c.fillStyle='#fff';c.strokeStyle='#14202c';c.lineWidth=1.5;c.beginPath();c.moveTo(0,-6);c.lineTo(4.5,5);c.lineTo(0,2.5);c.lineTo(-4.5,5);c.closePath();c.fill();c.stroke();c.restore();
}
export const currentLayoutZone=layoutZone;
