import * as THREE from 'three';
import type { Environment } from './environment.ts';
import type { ArenaMap } from '../shared/maps.ts';
import { RELAY_FIXTURES, RELAY_BUILDINGS } from '../shared/relay-layout.ts';
import { fittedModel } from './vendor.ts';
import { fittedEnvironmentModel } from './environment-library.ts';
import { addRelayArchitecture } from './tactical-architecture.ts';
import { addRelayTraversal } from './relay-traversal.ts';
import { RELAY_DECKS } from '../shared/relay-vertical.ts';

// Original, reproducible surface artwork. No third-party texture download.
function random(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function tile(kind:'concrete'|'metal'|'wood'|'asphalt'){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d')!,r=random(718+kind.length);
 const data=c.createImageData(256,256);
 const grain=kind==='asphalt'?28:kind==='wood'?17:kind==='metal'?7:13;
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const wave=kind==='metal'?Math.sin(x*Math.PI/16)*9:kind==='wood'?Math.sin(y*Math.PI/5+Math.sin(x*.13)*1.8)*11:Math.sin(x*.042)*Math.cos(y*.057)*5;
  const v=Math.max(95,Math.min(255,220+(r()-.5)*grain*2+wave));const i=(y*256+x)*4;
  data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=255;
 }
 c.putImageData(data,0,0);
 if(kind==='concrete'){
  for(let i=0;i<85;i++){const x=r()*256,y=r()*256,s=3+r()*12;const g=c.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,'rgba(35,35,35,.055)');g.addColorStop(1,'rgba(35,35,35,0)');c.fillStyle=g;c.fillRect(x-s,y-s,s*2,s*2);}
  c.strokeStyle='rgba(40,40,40,.1)';c.lineWidth=.7;for(let i=0;i<9;i++){let x=r()*256,y=r()*256;c.beginPath();c.moveTo(x,y);for(let n=0;n<4;n++){x+=r()*7-3.5;y+=r()*8;c.lineTo(x,y);}c.stroke();}
 }else if(kind==='metal'){
  for(let x=0;x<256;x+=32){c.fillStyle='rgba(25,25,25,.20)';c.fillRect(x,0,1,256);c.fillStyle='rgba(255,255,255,.3)';c.fillRect(x+2,0,1,256);}
 }else if(kind==='wood'){
  for(let y=0;y<256;y+=32){c.fillStyle='rgba(30,30,30,.3)';c.fillRect(0,y,256,2);c.fillStyle='rgba(255,255,255,.16)';c.fillRect(0,y+2,256,1);}
 }
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=2;return t;
}

// Bake per-fixture contact darkening and sun-shaped shadows into the ground.
// This is a visual-only lightmap, not a second collision/navigation system.
function yardTexture(map:ArenaMap){
 const n=1536,cvs=document.createElement('canvas');cvs.width=cvs.height=n;const c=cvs.getContext('2d')!,r=random(93541),s=n/(2*map.half),p=(v:number)=>(v+map.half)*s;
 const img=c.createImageData(n,n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,d=(r()-.5)*24+Math.sin(x*.011)*Math.cos(y*.009)*8;img.data[i]=158+d;img.data[i+1]=151+d;img.data[i+2]=135+d;img.data[i+3]=255;}
 c.putImageData(img,0,0);
 const fill=(x:number,z:number,w:number,d:number,color:string)=>{c.fillStyle=color;c.fillRect(p(x-w/2),p(z-d/2),w*s,d*s);};
 fill(0,0,12,map.half*2,'rgba(78,79,74,.32)');
 for(const side of [-1,1]){
  fill(side*20,0,7.6,map.half*2,'rgba(204,194,166,.19)');
  fill(side*28,0,7.4,map.half*2,'rgba(206,168,113,.27)');
  for(let z=-map.half+3;z<=map.half-3;z+=4)fill(side*5.3,z,.12,2,'rgba(237,224,180,.75)');
  for(let z=-map.half+4;z<map.half-3;z+=5)fill(side*24,z,.10,1.8,'rgba(230,207,153,.56)');
 }
 // Concrete expansion joints and patched pavement.
 c.strokeStyle='rgba(54,51,43,.23)';c.lineWidth=1.5;
 for(let v=-map.half+2;v<=map.half-2;v+=4){c.beginPath();c.moveTo(p(v),0);c.lineTo(p(v),n);c.stroke();c.beginPath();c.moveTo(0,p(v));c.lineTo(n,p(v));c.stroke();}
 for(let i=0;i<1100;i++){const x=r()*n,y=r()*n,w=1+r()*4;c.fillStyle=i%3?'rgba(78,72,59,.11)':'rgba(230,219,197,.23)';c.fillRect(x,y,w,1+r()*2);}
 for(let i=0;i<24;i++){const x=r()*n,y=r()*n,w=15+r()*50;c.fillStyle='rgba(83,78,66,.11)';c.fillRect(x,y,w,8+r()*16);}
 for(const b of RELAY_BUILDINGS){
  fill(b.x,b.z,b.width,b.depth,b.side<0?'rgba(80,92,94,.77)':'rgba(112,102,86,.72)');
  c.strokeStyle='rgba(227,200,133,.65)';c.lineWidth=2.5;
  c.strokeRect(p(b.x-b.width/2+.4),p(b.z-b.depth/2+.4),(b.width-.8)*s,(b.depth-.8)*s);
  for(let z=b.z-b.depth/2+1;z<b.z+b.depth/2-1;z+=2.4){
   fill(b.x,z,3.8,.045,'rgba(36,44,48,.42)');
  }
  fill(b.x-2.2,b.z,.10,b.depth-1.4,'rgba(237,224,180,.75)');
  fill(b.x+2.2,b.z,.10,b.depth-1.4,'rgba(237,224,180,.75)');
  for(let q=-2;q<=2;q+=.5){
   fill(b.sideDoor.x,b.sideDoor.z+q,.80,.18,'rgba(230,184,72,.81)');
   fill(b.endDoor.x+q,b.endDoor.z,.18,.80,'rgba(230,184,72,.81)');
  }
 }
 // Yard paint is interrupted by fixtures, not a glowing outline.
 for(const o of RELAY_FIXTURES.filter(f=>f.kind==='cargo'||f.kind==='generator'||f.kind==='solar')){
  c.strokeStyle='rgba(236,208,121,.68)';c.lineWidth=2.8;c.strokeRect(p(o.x-o.width/2-.32),p(o.z-o.depth/2-.32),(o.width+.64)*s,(o.depth+.64)*s);
 }
 c.font='bold 24px sans-serif';c.textAlign='center';c.fillStyle='rgba(244,236,210,.74)';
 for(const [x,z,t] of [[0,21,'SOUTH / LOADING'],[0,-21,'NORTH / OPERATIONS'],[-18,7,'WEST'],[18,-7,'EAST']] as const)c.fillText(t,p(x),p(z));
 for(const o of [...map.obstacles,{x:-map.half,z:0,width:.4,depth:2*map.half,height:5.6},{x:0,z:-map.half,width:2*map.half,depth:.4,height:5.6}]){
  const top=(('baseY' in o?o.baseY:0)??0)+o.height;
  const left=o.x-o.width/2,right=o.x+o.width/2,front=o.z-o.depth/2,back=o.z+o.depth/2,dx=top*.52,dz=top*.30;
  c.fillStyle='rgba(40,49,53,.19)';c.beginPath();c.moveTo(p(left),p(front));c.lineTo(p(right),p(front));c.lineTo(p(right+dx),p(front+dz));c.lineTo(p(right+dx),p(back+dz));c.lineTo(p(left+dx),p(back+dz));c.lineTo(p(left),p(back));c.closePath();c.fill();
  for(let i=6;i>=1;i--){c.strokeStyle='rgba(36,40,40,.045)';c.lineWidth=i*3;c.strokeRect(p(left),p(front),o.width*s,o.depth*s);}
 }
 const tex=new THREE.CanvasTexture(cvs);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}

export function buildTacticalRelay(scene:THREE.Scene,map:ArenaMap):Environment{
 const root=new THREE.Group();root.name='Crimson Relay / industrial compound';scene.add(root);
 scene.background=new THREE.Color(0xc6d9e5);scene.fog=new THREE.Fog(0xc9d5d8,48,115);
 const blockers:THREE.Mesh[]=[],textures:THREE.Texture[]=[];
 const concrete=tile('concrete'),metal=tile('metal'),wood=tile('wood'),asphalt=tile('asphalt'),ground=yardTexture(map);textures.push(concrete,metal,wood,asphalt,ground);
 const standard=(color:number,roughness=.88,map?:THREE.Texture)=>new THREE.MeshStandardMaterial({color,roughness,map:map??null});
 const mat={
  cement:standard(0xb7b1a1,.98,concrete), plaster:standard(0xd1c8b5,.93,concrete),
  concreteDark:standard(0x85867f,.96,concrete), cladding:standard(0x9caaa9,.85,metal),
  crate:standard(0x8c7050,.95,wood), rust:standard(0x875b4a,.87,metal),
  olive:standard(0x7b8370,.83,metal), dark:standard(0x454b4c,.89),
  steel:standard(0x8d9693,.81), edge:standard(0xb4b6ad,.8),
  yellow:standard(0xc1a14e,.83), red:standard(0x9b5046,.84),
  glass:standard(0x556c75,.48), solar:standard(0x475b73,.66),
  gravel:standard(0xb7ac94,.99,asphalt),
  ground:standard(0xffffff,1,ground)
 };
 type K=keyof typeof mat;type B={x:number;y:number;z:number;w:number;h:number;d:number};
 const cube=new THREE.BoxGeometry(1,1,1),batches=new Map<K,B[]>(),size=map.half*2;
 // For textured solids, keep texel scale close to world scale on each face.
 function solid(x:number,y:number,z:number,w:number,h:number,d:number,k:K,collision=true){
  const geo=new THREE.BoxGeometry(w,h,d);const uv=geo.getAttribute('uv');
  if(mat[k].map&&k!=='ground'){for(let i=0;i<uv.count;i++){const face=Math.floor(i/4),uScale=face<2?d:face<4?w:w,vScale=face<2?h:face<4?d:h;uv.setXY(i,uv.getX(i)*uScale/2,uv.getY(i)*vScale/2);}uv.needsUpdate=true;}
  const mesh=new THREE.Mesh(geo,mat[k]);mesh.position.set(x,y,z);root.add(mesh);if(collision)blockers.push(mesh);return mesh;
 }
 function detail(x:number,y:number,z:number,w:number,h:number,d:number,k:K){
  if(w<=0||h<=0||d<=0)return;
  let a=batches.get(k);if(!a){a=[];batches.set(k,a);}a.push({x,y,z,w,h,d});
 }
 function placard(label:string,x:number,y:number,z:number,w:number,h:number,yaw=0,ink='#ded9c8',background='#344046'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d')!;
  c.fillStyle=background;c.fillRect(0,0,512,128);c.strokeStyle='rgba(230,220,200,.5)';c.lineWidth=3;c.strokeRect(7,7,498,114);
  c.font='bold 52px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;c.fillText(label,256,65,470);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=yaw;root.add(m);
 }
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(size,size),mat.ground);floor.rotation.x=-Math.PI/2;floor.position.y=.004;root.add(floor);
 solid(0,-.20,0,size,.40,size,'concreteDark');
 // Exterior scenery is beyond the unchanged physical perimeter.
 const apron=new THREE.Mesh(new THREE.PlaneGeometry(180,180),mat.gravel);apron.rotation.x=-Math.PI/2;apron.position.y=-.035;root.add(apron);
 // Sky hemisphere and neutral directional sun. No shadow-map or post FX cost.
 const sky=new THREE.Mesh(new THREE.SphereGeometry(125,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{horizon:{value:new THREE.Color(0xdde3df)},zenith:{value:new THREE.Color(0x8db5d6)}},vertexShader:'varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w*.99999;}',fragmentShader:'uniform vec3 horizon; uniform vec3 zenith; varying vec3 vDir; void main(){float t=smoothstep(0.0,0.75,normalize(vDir).y);gl_FragColor=vec4(mix(horizon,zenith,t),1.0);\n#include <colorspace_fragment>\n}'}));sky.frustumCulled=false;sky.renderOrder=-10;root.add(sky);
 root.add(new THREE.HemisphereLight(0xe3ecf3,0x777061,1.65));
 const sun=new THREE.DirectionalLight(0xffe9cb,2.0);sun.position.set(-23,38,-14);root.add(sun);
 // Perimeter: plain masonry below, a dark skirting and concrete coping.
 for(const side of [-1,1]){
  solid(side*(map.half+.28),2.8,0,.56,5.6,size+1,'cement');
  solid(0,2.8,side*(map.half+.28),size+1,5.6,.56,'cement');
  detail(side*(map.half-.008),.33,0,.018,.66,size,'concreteDark');detail(0,.33,side*(map.half-.008),size,.66,.018,'concreteDark');
  detail(side*(map.half+.28),5.57,0,.76,.16,size+1,'edge');detail(0,5.57,side*(map.half+.28),size+1,.16,.76,'edge');
  for(let n=-map.half+4;n<=map.half-4;n+=5){
   detail(side*(map.half-.01),2.85,n,.022,4.55,.08,'concreteDark');
   detail(n,2.85,side*(map.half-.01),.08,4.55,.022,'concreteDark');
  }
 }
 // Shared walls and props define the physical map. Roofs sit above the
 // player jump envelope; the building interiors remain fully traversable.
 const vendor=new THREE.Group();root.add(vendor);let disposed=false,loaded=0;root.userData.vendorProps=0;
 root.userData.relayModelProps=0;root.userData.relayEquipmentBays=0;root.userData.relayDetailProps=0;root.userData.relayBackdropProps=0;
 for(const b of RELAY_BUILDINGS){
  solid(b.x,b.height+.14,b.z,b.width,.28,b.depth,'cladding',false);
  for(let z=b.z-b.depth/2+1;z<b.z+b.depth/2;z+=3){
   detail(b.x,b.height-.13,z,b.width-.45,.24,.18,'dark');
   detail(b.x,b.height-.30,z,4.2,.08,.32,'edge');
   // Fixtures stay overhead, above player eye/jump envelope.
   detail(b.x,b.height-.40,z,3.7,.07,.22,'yellow');
  }
  // Door heads, both signs and clear approaches match the shared openings.
  solid(b.sideDoor.x,4.23,b.sideDoor.z,.5,.74,6,'cladding',false);
  solid(b.endDoor.x,4.23,b.endDoor.z,4.5,.74,.5,'cladding',false);
  placard(b.name.toUpperCase(),b.sideDoor.x-b.side*.27,4.25,b.sideDoor.z,4.8,.42,-b.side*Math.PI/2);
  placard(b.name.toUpperCase(),b.endDoor.x,4.25,b.endDoor.z-b.end*.27,4.1,.38,b.end<0?0:Math.PI);
  placard(b.side<0?'FREIGHT / VEHICLE SERVICE':'MAINTENANCE / MATERIAL HANDLING',b.x,3.4,b.end*27.72,6.5,.48,b.end<0?0:Math.PI,'#f0dfb9',b.side<0?'#354c52':'#79523c');
  // Interior-facing corrugated back wall, skirting and service conduits.
  detail(b.x,.48,b.end*27.72,b.width-.25,.20,.035,'yellow');
  detail(b.x,3.1,b.end*27.72,b.width-.35,.11,.035,'steel');
  for(let x=b.x-b.width/2+.40;x<b.x+b.width/2-.25;x+=.85)detail(x,1.90,b.end*27.72,.085,2.48,.025,'dark');
  for(const s of [-1,1]){
   const z=b.sideDoor.z+s*3.16;
   detail(b.sideDoor.x,1.86,z,.54,3.70,.20,'yellow');
   detail(b.endDoor.x+s*2.39,1.86,b.endDoor.z,.20,3.70,.54,'yellow');
  }
 }
 const addFittedProp=(o:typeof RELAY_FIXTURES[number],id:string)=>{
  const {x,z,width:w,depth:d,height:h}=o;
  // A visible plinth and conservative shared AABB remain at every preset.
  const hit=solid(x,h/2,z,w,h,d,'concreteDark');hit.visible=false;
  solid(x,.10,z,w,.20,d,'cement',false);
  const fallback=solid(x,(h+.20)/2,z,w*.98,h-.20,d*.98,o.kind==='vehicle'?'olive':'crate',false);
  void fittedEnvironmentModel(id,h-.20,'y').then(model=>{
   if(disposed)return;
   const ext=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
   if(![ext.x,ext.y,ext.z].every(v=>Number.isFinite(v)&&v>0))return;
   const fit=Math.min(w*.98/ext.x,(h-.20)/ext.y,d*.98/ext.z,1);
   model.scale.setScalar(fit);model.position.set(x,.20,z);vendor.add(model);fallback.visible=false;root.userData.relayModelProps++;
  }).catch(()=>{/* The original solid fallback stays visible. */});
 };
 // Selected industrial equipment is placed in existing enclosed cover.
 // The full shared AABB is retained; the visible shell and fascia delineate it.
 const equipment:Readonly<Record<string,string>>={
  '8,3':'space/drilling-rig.glb',
  '-20,-18':'warehouse/cable-reel.glb',
  '20,18':'space/solar-array.glb',
  '27.5,24.5':'conveyor/conveyor.glb'
 };
 const equipmentBay=(o:typeof RELAY_FIXTURES[number],id:string)=>{
  const {x,z,width:w,depth:d,height:h}=o;
  const hit=solid(x,h/2,z,w,h,d,'concreteDark');hit.visible=false;
  const base=h*.32,side=.16,back=.20;
  detail(x,base/2,z,w,base,d,'dark');
  detail(x,h/2,z-d/2+back/2,w,h,back,'cladding');
  for(const s of [-1,1]){
   detail(x+s*(w/2-side/2),h/2,z,side,h,d,'steel');
   detail(x+s*(w/2-side/2),h-.07,z,side,.14,d,'yellow');
  }
  detail(x,h-.07,z+d/2-.07,w,.14,.14,'yellow');
  detail(x,base+.04,z+d/2-.04,w,.08,.08,'steel');
  const iw=w-2*side-.12,ih=h-base-.18,idepth=d-back-.16,center=z+back/2;
  const fallback=solid(x,base+ih*.39,center,iw*.85,ih*.78,idepth*.82,'olive',false);
  root.userData.relayEquipmentBays++;
  void fittedEnvironmentModel(id,ih,'y').then(model=>{
   if(disposed)return;
   const extent=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
   if(![extent.x,extent.y,extent.z].every(v=>Number.isFinite(v)&&v>0))return;
   model.scale.setScalar(Math.min(1,iw/extent.x,ih/extent.y,idepth/extent.z));
   model.position.set(x,base,center);vendor.add(model);fallback.visible=false;root.userData.relayDetailProps++;
  }).catch(()=>{/* Visible procedural fallback retains the enclosure. */});
  placard(o.kind==='cargo'?'MATERIAL HANDLING':o.x===8?'SERVICE RIG':o.x<0?'CABLE / POWER':'SOLAR / AUX',x,base*.5,z+d/2+.03,w*.76,Math.min(.28,base*.7));
 };
 // Exterior set dressing is outside all possible player routes.
 const backdrop=[
  {id:'nature/sandstone-formation.glb',x:-50,z:-45,h:15,w:17,d:15},
  {id:'nature/sandstone-formation.glb',x:50,z:45,h:17,w:19,d:17},
  {id:'nature/water-tank-tower.glb',x:44,z:25,h:14,w:8,d:8},
  {id:'city/utility-pole.glb',x:-44,z:33,h:10,w:5,d:5}
 ] as const;
 for(const b of backdrop){
  void fittedEnvironmentModel(b.id,b.h,'y').then(model=>{
   if(disposed)return;
   const ext=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
   if(![ext.x,ext.y,ext.z].every(v=>Number.isFinite(v)&&v>0))return;
   model.scale.setScalar(Math.min(1,b.w/ext.x,b.h/ext.y,b.d/ext.z));
   model.position.set(b.x,-.025,b.z);vendor.add(model);root.userData.relayBackdropProps++;root.userData.relayDetailProps++;
  }).catch(()=>{/* The existing skyline remains visible. */});
 }
 // Detailed architecture is retained in the original central sectors.
 for(const o of RELAY_FIXTURES){
  const {x,z,width:w,depth:d,height:h,kind}=o;
  const equipmentId=equipment[x+','+z];
  if(equipmentId){equipmentBay(o,equipmentId);continue;}
  if(kind==='vehicle'||kind==='rock'){
   addFittedProp(o,kind==='vehicle'?'city/cargo-truck.glb':'nature/rock-large.glb');continue;
  }
  if(kind==='building-wall'){
   solid(x,h/2,z,w,h,d,'cladding');detail(x,.22,z,w+.018,.44,d+.018,'concreteDark');detail(x,h-.075,z,w+.035,.15,d+.035,'edge');continue;
  }
  if(kind==='bulkhead'){
   solid(x,h/2,z,w,h,d,'plaster');
   detail(x,.31,z,w,.62,d+.018,'concreteDark');detail(x,h-.06,z,w,.12,d+.04,'edge');
   for(const side of [-1,1])for(let q=-w/2+.7;q<w/2-.3;q+=1.75){detail(x+q,h*.54,z+side*(d/2+.012),.075,h*.83,.024,'concreteDark');}
   continue;
  }
  const k:K=kind==='cargo'?(h>1.5?'rust':'crate'):kind==='solar'?'olive':kind==='reactor'?'cement':kind==='terminal'?'cladding':'olive';
  solid(x,h/2,z,w,h,d,k);
  if(kind==='cargo'){
   for(const side of [-1,1]){
    detail(x,.12,z+side*(d/2+.006),w,.23,.014,'dark');
    detail(x,h-.08,z+side*(d/2+.006),w,.16,.014,'steel');
    for(const s of [-1,1]){
     detail(x+s*(w/2-.11),h/2,z+side*(d/2+.018),.21,h,.036,'edge');
     detail(x+side*(w/2+.01),h/2,z+s*(d/2-.11),.022,h,.21,'edge');
    }
    for(let n=-3;n<=3;n++){detail(x+n*w*.12,h*.51,z+side*(d/2+.018),.085,h*.73,.035,'steel');}
   }
   placard(h>1.5?'FREIGHT / 24':'SUPPLIES',x,h*.57,z+d/2+.029,w*.56,.28,0,'#e5dfcf','#545953');
  }else if(kind==='terminal'||kind==='generator'){
   for(const side of [-1,1]){
    detail(x,h*.49,z+side*(d/2+.009),w*.89,h*.78,.022,'dark');
    detail(x,h*.49,z+side*(d/2+.025),w*.84,h*.72,.026,'steel');
    for(let i=0;i<7;i++)detail(x,h*.25+i*h*.074,z+side*(d/2+.041),w*.78,.043,.022,'dark');
   }
   detail(x,h-.065,z,w,.13,d+.02,'edge');detail(x,.11,z,w,.22,d+.015,'dark');
   placard(kind==='terminal'?'CONTROL / 08':'POWER / 12',x,h*.85,z+d/2+.032,w*.63,.29);
  }else if(kind==='solar'){
   detail(x,h+.012,z,w*.95,.025,d*.95,'solar');
   for(let i=-2;i<=2;i++){detail(x+i*w*.18,h+.036,z,.035,.025,d*.94,'steel');detail(x,h+.037,z+i*d*.18,w*.94,.025,.035,'steel');}
   for(const side of [-1,1]){detail(x+side*(w/2+.01),.13,z,.025,.26,d,'dark');detail(x,h*.55,z+side*(d/2+.01),w*.89,.12,.024,'yellow');}
  }else{
   for(const side of [-1,1]){
    detail(x,h*.53,z+side*(d/2+.008),w*.82,h*.72,.024,'cladding');
    detail(x,h*.25,z+side*(d/2+.025),w*.78,.17,.022,'yellow');
    for(let i=-2;i<=2;i++)detail(x+i*w*.14,h*.64,z+side*(d/2+.032),.055,h*.36,.025,'dark');
   }
   detail(x,h-.07,z,w,.14,d,'steel');placard('RELAY / 01',x,h*.82,z+d/2+.04,w*.72,.52);
   // V2 lattice radio mast sits above this existing reactor footprint.
   detail(x,h+.12,z,2.15,.24,2.15,'dark');
  }
 }
 // Directional wayfinding, painted rather than emissive.
 placard('SOUTH  /  LOADING',0,3.25,map.half-.035,7,.66,Math.PI,'#e5e0d0','#525b59');
 placard('NORTH  /  CONTROL',0,3.25,-map.half+.035,7,.66,0,'#e5e0d0','#525b59');
 placard('WEST  /  SOLAR',-map.half+.035,3.25,0,5.5,.57,Math.PI/2);
 placard('EAST  /  SERVICE',map.half-.035,3.25,0,5.5,.57,-Math.PI/2);
 const disposeArchitecture=addRelayArchitecture(root,map);
 addRelayTraversal(root,blockers);
 for(const deck of RELAY_DECKS)placard(deck.name.toUpperCase(),0,2.28,deck.z-deck.end*2.016,4,.18,deck.end<0?0:Math.PI);
 const mx=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3();
 for(const [k,parts] of batches){const mesh=new THREE.InstancedMesh(cube,mat[k],parts.length);for(const [i,b] of parts.entries()){mx.compose(p.set(b.x,b.y,b.z),q,s.set(b.w,b.h,b.d));mesh.setMatrixAt(i,mx);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);}
 const prop=async(path:Parameters<typeof fittedModel>[0],height:number,x:number,y:number,z:number,axis:'x'|'y'|'z'='y',yaw=0)=>{
  try{const m=await fittedModel(path,height,axis,yaw);if(disposed)return;m.position.set(x,y,z);vendor.add(m);root.userData.vendorProps=++loaded;}catch{/* Original art stays visible. */}
 };
 void prop('kenney/satellite-dish.glb',1.0,0,4.26,0);
 void prop('quaternius/solar-panel.glb',2.5,-18,2.46,0,'x');
 void prop('quaternius/solar-panel.glb',2.5,18,2.46,0,'x',Math.PI);
 void prop('kenney/generator.glb',.65,9,2.34,-16);
 void prop('kenney/barrel.glb',.55,-11,2.24,16);
 root.userData.visualStyle='tactical-relay';root.userData.relayFixtures=RELAY_FIXTURES.length;root.userData.relayBuildings=RELAY_BUILDINGS.length;root.userData.materialTiles=4;root.updateMatrixWorld(true);
 return {root,blockers,dispose(){disposeArchitecture();disposed=true;root.remove(vendor);scene.remove(root);const geos=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);}});for(const g of geos)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();}};
}
