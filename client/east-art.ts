import {mountHangarBay} from './hangar-model-bays.ts';
import * as THREE from 'three';
import { EAST_FIXTURES } from '../shared/east-art.ts';
import { HANGAR_PARTITIONS,HANGAR_WING_EDGE,HANGAR_HALF } from '../shared/hangar-layout.ts';
import { fittedModel } from './vendor.ts';

export function paintEastFloor(c:CanvasRenderingContext2D,extent:number){
 const s=1024/extent,px=(v:number)=>(v+extent/2)*s;
 const rect=(x:number,z:number,w:number,d:number,color:string)=>{c.fillStyle=color;c.fillRect(px(x-w/2),px(z-d/2),w*s,d*s);};
 const outline=(x:number,z:number,w:number,d:number,color:string)=>{c.strokeStyle=color;c.lineWidth=.08*s;c.strokeRect(px(x-w/2),px(z-d/2),w*s,d*s);};
 const x=(HANGAR_HALF+HANGAR_WING_EDGE)/2,w=HANGAR_HALF-HANGAR_WING_EDGE;
 const areas=[{z:-(HANGAR_HALF+8.75)/2,d:HANGAR_HALF-8.75,bg:'#747c7c',lane:'#b9c6c6',label:'FLIGHT / 41'},{z:0,d:17.5,bg:'#6b7570',lane:'#c5b275',label:'POWER / 51'},{z:(HANGAR_HALF+8.75)/2,d:HANGAR_HALF-8.75,bg:'#837b74',lane:'#c3b2a1',label:'CREW / 61'}];
 for(const a of areas){
  rect(x,a.z,w,a.d,a.bg);const low=a.z-a.d/2,high=a.z+a.d/2;
  for(let xx=HANGAR_WING_EDGE+.15;xx<HANGAR_HALF;xx+=2.2)for(let zz=low+.1;zz<high;zz+=2.2){
   const ww=Math.min(2.10,HANGAR_HALF-xx),dd=Math.min(2.10,high-zz);
   if(ww>.1&&dd>.1)outline(xx+ww/2,zz+dd/2,ww,dd,'#535a55');
  }
  rect(21.875,a.z,4.4,a.d-.28,a.bg);
  for(const side of [-1,1])rect(21.875+side*2.25,a.z,.11,a.d-.22,a.lane);
  c.font='bold '+Math.round(.63*s)+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#d7e8ec';c.fillText(a.label,px(21.875),px(a.z+3.2));
 }
 for(const f of EAST_FIXTURES){
  outline(f.x,f.z,f.width+.50,f.depth+.50,f.zone==='power'?'#c6a35a':f.zone==='crew'?'#ad9391':'#70b0c5');
  if(f.zone==='power')for(let i=0;i<8;i++){
   c.save();c.translate(px(f.x-f.width/2+.28+i*(f.width-.55)/7),px(f.z+f.depth/2+.20));c.rotate(-Math.PI/4);
   c.fillStyle='#c0a052';c.fillRect(-.11*s,-.23*s,.22*s,.46*s);c.restore();
  }
 }
 for(const z of [-18.75,0,18.75])for(let x=11.4;x<19.2;x+=1.6){rect(x,z-.9,.75,.09,'#c0dae0');rect(x,z+.9,.75,.09,'#c0dae0');}
}

export function buildEastArt(root:THREE.Group,blockers:THREE.Mesh[]){
 const art=new THREE.Group(),vendor=new THREE.Group();art.name='Flight control, power and crew';vendor.name='Licensed east-wing details';root.add(art,vendor);
 const cube=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,14);
 const mat={
  steel:new THREE.MeshStandardMaterial({color:0x929b96,roughness:.74,metalness:.18}),
  pale:new THREE.MeshStandardMaterial({color:0xc1c5bc,roughness:.80}),
  dark:new THREE.MeshStandardMaterial({color:0x424846,roughness:.9}),
  navy:new THREE.MeshStandardMaterial({color:0x707e81,roughness:.78}),
  teal:new THREE.MeshStandardMaterial({color:0x75887d,roughness:.78}),
  ochre:new THREE.MeshStandardMaterial({color:0xb0935a,roughness:.82}),
  copper:new THREE.MeshStandardMaterial({color:0x9b795f,roughness:.78}),
  cream:new THREE.MeshStandardMaterial({color:0xbfb4a5,roughness:.92}),
  textile:new THREE.MeshStandardMaterial({color:0x867e76,roughness:1}),
  cyan:new THREE.MeshBasicMaterial({color:0xc4d7d4}),
  gold:new THREE.MeshBasicMaterial({color:0xe0c281}),
  soft:new THREE.MeshBasicMaterial({color:0xe9ddd0})
 };
 type K=keyof typeof mat;type Part={x:number;y:number;z:number;w:number;h:number;d:number;rx:number;ry:number;rz:number};
 const batches=new Map<string,{key:K;shape:'box'|'cyl';parts:Part[]}>(),textures:THREE.Texture[]=[];
 function part(shape:'box'|'cyl',x:number,y:number,z:number,w:number,h:number,d:number,key:K,rx=0,ry=0,rz=0){
  if(w<=0||h<=0||d<=0)return;const id=shape+':'+key;let b=batches.get(id);if(!b){b={key,shape,parts:[]};batches.set(id,b);}b.parts.push({x,y,z,w,h,d,rx,ry,rz});
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,k:K,rx=0,ry=0)=>part('box',x,y,z,w,h,d,k,rx,ry);
 const cyl=(x:number,y:number,z:number,w:number,h:number,d:number,k:K,rx=0,rz=0)=>part('cyl',x,y,z,w,h,d,k,rx,0,rz);
 const proxy=new THREE.MeshBasicMaterial({visible:false});
 function panel(draw:(c:CanvasRenderingContext2D)=>void,x:number,y:number,z:number,w:number,h:number,yaw=0,pitch=0){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const c=canvas.getContext('2d')!;draw(c);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));mesh.position.set(x,y,z);mesh.rotation.set(pitch,yaw,0,'YXZ');art.add(mesh);
 }
 function sign(label:string,x:number,y:number,z:number,w:number,h:number,yaw=0,accent='#90d2e0'){
  panel(c=>{c.fillStyle='#253744';c.fillRect(0,0,512,256);c.fillStyle=accent;c.fillRect(0,0,512,11);c.fillStyle='#edf3f3';c.font='bold 49px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(label,256,135);},x,y,z,w,h,yaw);
 }
 function screen(label:string,x:number,y:number,z:number,w:number,h:number,yaw=0,pitch=0,amber=false){
  panel(c=>{const ink=amber?'#ffc477':'#80e4ef';c.fillStyle='#102a37';c.fillRect(0,0,512,256);c.strokeStyle='#344e59';c.lineWidth=2;
   for(let a=16;a<512;a+=32){c.beginPath();c.moveTo(a,0);c.lineTo(a,256);c.stroke();}
   for(let a=24;a<256;a+=32){c.beginPath();c.moveTo(0,a);c.lineTo(512,a);c.stroke();}
   c.fillStyle=ink;c.font='bold 25px monospace';c.fillText(label,18,34);c.strokeStyle=ink;c.lineWidth=4;c.beginPath();for(let n=0;n<12;n++){const xx=20+n*30,yy=112+Math.sin(n*1.7)*22+Math.cos(n*.8)*15;if(n===0)c.moveTo(xx,yy);else c.lineTo(xx,yy);}c.stroke();
   for(let i=0;i<5;i++){c.fillStyle='#2f5362';c.fillRect(20,163+i*15,305,7);c.fillStyle=ink;c.fillRect(20,163+i*15,120+(i*53)%180,7);}
   c.strokeStyle=ink;c.strokeRect(381,70,107,107);c.beginPath();c.arc(434,124,36,0,Math.PI*2);c.stroke();c.fillRect(429,119,10,10);c.font='15px monospace';c.fillText('SYSTEM OK',378,207);
  },x,y,z,w,h,yaw,pitch);
 }
 let disposed=false,loaded=0;root.userData.eastProps=0;root.userData.eastFixtures=EAST_FIXTURES.length;
 async function prop(path:Parameters<typeof fittedModel>[0],x:number,y:number,z:number,w:number,h:number,d:number){
  try{const model=await fittedModel(path,h,'y');if(disposed)return;const ext=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());model.scale.setScalar(Math.min(1,w/ext.x,h/ext.y,d/ext.z));model.position.set(x,y,z);vendor.add(model);root.userData.eastProps=++loaded;}catch{/* Keep the original fixture visible. */}
 }
 for(const f of EAST_FIXTURES){
  const {x,z,width:w,depth:d,height:h}=f;const hit=new THREE.Mesh(cube,proxy);hit.position.set(x,h/2,z);hit.scale.set(w,h,d);hit.visible=false;art.add(hit);blockers.push(hit);
  if(mountHangarBay(root,art,vendor,f,()=>disposed,()=>{root.userData.eastProps=++loaded;})){
   sign(f.label,x,h*.085,z+d/2+.046,Math.min(w*.7,2.3),.24,0,'#d9b8ac');continue;
  }
  if(f.kind==='console'){
   box(x,.49,z,w,.98,d,'navy');box(x,.10,z,w,.20,d,'dark');
   box(x,.99,z,w,.14,d,'steel');box(x,h-.085,z-d*.17,w,.17,d*.66,'pale');
   box(x,1.18,z-d*.17,w*.94,.33,d*.62,'navy');
   for(const side of [-1,1]){
    box(x+side*w*.245,h-.24,z+d*.12,w*.43,.22,.76,'dark',-.24);
    screen('NAV / ONLINE',x+side*w*.245,h-.11,z+d*.12,w*.40,.59,0,-Math.PI/2+.24);
    box(x+side*w*.245,.72,z+d/2+.012,w*.36,.38,.025,'steel');
    for(let n=0;n<3;n++)box(x+side*w*.245+(n-1)*.19,.83,z+d/2+.030,.12,.04,.023,n===1?'gold':'cyan');
   }
   void prop('quaternius/roof-vent.glb',x,h-.13,z-d*.32,.8,.12,.55);
  }else if(f.kind==='comms'){
   box(x,.55,z,w,1.10,d,'navy');box(x,1.08,z,w,.16,d,'steel');
   box(x,h-.15,z-d*.26,w,.30,d*.48,'dark');for(const s of [-1,1])box(x+s*(w/2-.16),h/2,z,.32,h,d,'steel');
   cyl(x,1.35,z,1.45,.48,1.45,'dark');cyl(x,1.64,z,.80,.40,.80,'steel');
   void prop('kenney/satellite-dish.glb',x,1.80,z,w*.62,h-1.82,d*.60);
   screen('UPLINK',x, .69,z+d/2+.02,w*.60,.53);
   box(x,1.14,z+d/2+.02,w*.81,.08,.03,'cyan');
  }else if(f.kind==='server'){
   box(x,h/2,z,w,h,d,'dark');
   for(const s of [-1,1])for(let i=-1;i<=1;i++){
    const xx=x+i*w*.31;box(xx,h/2,z+s*(d/2+.008),w*.29,h*.89,.022,'navy');
    for(let j=0;j<7;j++){const y=.32+j*(h-.59)/6;box(xx,y,z+s*(d/2+.024),w*.23,.13,.022,'steel');box(xx+w*.095,y,z+s*(d/2+.038),.085,.055,.018,j%3===1?'gold':'cyan');}
   }
   box(x,h-.06,z,w,.12,d,'steel');
  }else if(f.kind==='reactor'){
   // Guarded reactor core: enclosed base and colored annular bands.
   box(x,.40,z,w,.8,d,'dark');box(x,.81,z,w,.12,d,'ochre');
   const diam=Math.min(w,d)*.66;const tall=h-1.0;
   cyl(x,.85+tall/2,z,diam,tall,diam,'steel');
   cyl(x,.94+tall*.40,z,diam*1.04,.20,diam*1.04,'gold');
   cyl(x,.94+tall*.69,z,diam*1.04,.20,diam*1.04,'teal');
   cyl(x,h-.16,z,diam*1.04,.30,diam*1.04,'dark');
   for(const s of [-1,1])for(const t of [-1,1]){
    box(x+s*(w/2-.19),h/2,z+t*(d/2-.19),.38,h,.38,'steel');
    box(x+s*(w/2-.19),h-.11,z,w*.10,.22,d,'dark');
   }
   box(x,h-.12,z,w,.24,d,'dark');box(x,.54,z+d/2+.013,w*.87,.12,.025,'gold');
   screen('CORE STABLE',x,.32,z+d/2+.024,w*.48,.38,0,0,true);
  }else if(f.kind==='battery'){
   box(x,h/2,z,w,h,d,'teal');box(x,.12,z,w,.24,d,'dark');box(x,h-.10,z,w,.20,d,'steel');
   for(let i=-1;i<=1;i++){
    const xx=x+i*w*.28;box(xx,h*.52,z+d/2+.010,w*.24,h*.61,.028,'dark');
    box(xx,h*.59,z+d/2+.028,w*.15,h*.31,.024,'ochre');
    box(xx,h*.77,z+d/2+.040,w*.16,.065,.024,'gold');
   }
   void prop('kenney/generator.glb',x-w*.22,h,z,.85,.40,.75);
   void prop('quaternius/roof-vent.glb',x+w*.22,h,z,.82,.30,.63);
  }else if(f.kind==='bunks'){
   // Two enclosed sleeping pods: broad wall, shelves and folded bedding.
   box(x,.18,z,w,.36,d,'dark');box(x,h-.12,z,w,.24,d,'cream');
   box(x,h/2,z-d/2+.16,w,h,.32,'cream');
   for(const side of [-1,1]){
    box(x+side*(w/2-.15),h/2,z,.30,h,d,'cream');
    const xx=x+side*w*.24;
    box(xx,.45,z,w*.43,.22,d*.90,'steel');
    box(xx,.65,z,w*.40,.18,d*.84,'textile');
    box(xx,.78,z-d*.26,w*.36,.18,d*.22,'pale');
    box(xx,1.45,z,w*.43,.18,d*.90,'steel');
    box(xx,1.62,z,w*.40,.18,d*.84,'textile');
    box(xx,1.75,z-d*.26,w*.36,.18,d*.22,'pale');
    box(xx,2.09,z-d*.25,w*.36,.055,d*.31,'soft');
   }
   box(x,h/2,z,.22,h,d,'cream');
   for(let i=0;i<4;i++)box(x,h*.18+i*.43,z+d/2+.01,.45,.06,.05,'steel');
  }else if(f.kind==='mess'){
   box(x,.18,z,w,.36,d,'dark');
   // Solid booth shell, table, bench cushions and tall seat backs.
   box(x,.48,z,w,.32,d,'navy');box(x,.81,z,w*.62,.18,d*.48,'cream');box(x,.50,z,w*.18,.56,d*.22,'steel');
   for(const s of [-1,1]){
    box(x+s*w*.36,.57,z,w*.25,.26,d*.91,'textile');
    box(x+s*w*.45,1.02,z,w*.10,1.02,d*.91,'textile');
    box(x+s*w*.46,h-.13,z,.21,.26,d,'cream');
   }
   box(x,h-.10,z-d*.40,w,.20,d*.20,'cream');
  }else{
   box(x,h/2,z,w,h,d,'cream');box(x,h-.08,z,w,.16,d,'steel');
   for(const s of [-1,1])for(let i=-2;i<=2;i++){const xx=x+i*w*.18;box(xx,h*.53,z+s*(d/2+.012),w*.16,h*.83,.025,'navy');box(xx,h*.62,z+s*(d/2+.027),w*.085,.06,.025,'steel');for(let j=0;j<3;j++)box(xx,h*.80-j*.075,z+s*(d/2+.030),w*.095,.024,.024,'dark');}
  }
  if(f.kind!=='bunks')sign(f.label,x,Math.min(.45,h*.3),z+d/2+.046,Math.min(w*.58,2.5),.30,0,f.zone==='power'?'#ffc56c':f.zone==='crew'?'#d9b8ac':'#9bdfe4');
 }
 // Interior wall cladding, selected by room instead of identical walls.
 for(const o of HANGAR_PARTITIONS.filter(o=>Math.abs(o.x-HANGAR_WING_EDGE)<.01&&o.width<.5)){
  const x=o.x+o.width/2+.018,d=o.depth;
  box(x,.19,o.z,.030,.37,d,'dark');box(x,3.76,o.z,.035,.46,d,'navy');
  const n=Math.max(1,Math.ceil(d/2.8));
  for(let i=0;i<n;i++){
   const z=o.z-d/2+(i+.5)*d/n,color:K=z< -8.75?'navy':z>8.75?'cream':'teal',led:K=z>8.75?'soft':z< -8.75?'cyan':'gold';
   box(x,1.96,z,.034,2.83,d/n*.92,'steel');box(x+.01,1.96,z,.038,2.58,d/n*.83,color);
   box(x+.026,3.12,z,.045,.075,d/n*.72,led);
  }
 }
 for(const [i,z] of [-(HANGAR_HALF+8.75)/2,0,(HANGAR_HALF+8.75)/2].entries()){
  const d=i===1?17.5:HANGAR_HALF-8.75,base:K=i===0?'navy':i===1?'dark':'cream',led:K=i===0?'cyan':i===1?'gold':'soft';
  box((HANGAR_HALF-0.06),2.60,z,.04,4.64,d-.6,base);box((HANGAR_HALF-0.11),.28,z,.06,.48,d-.6,'dark');box((HANGAR_HALF-0.12),3.43,z,.04,.18,d-.8,led);
  for(let zz=z-d/2+1.6;zz<z+d/2-1;zz+=3.0){box((HANGAR_HALF-0.15),2.14,zz,.08,4.15,.22,'steel');}
  for(const x of [16.4,25.3])for(const zz of [z-4.1,z+4.1]){box(x,4.60,zz,3.85,.20,1.10,'dark');box(x,4.46,zz,3.60,.07,.72,led);}
  sign(['41 / FLIGHT CONTROL','51 / POWER SYSTEMS','61 / CREW QUARTERS'][i],(HANGAR_HALF-0.22),3.96,z,6.3,.66,-Math.PI/2,i===1?'#f8ce7b':i===2?'#e0c3b4':'#91dfe6');
 }
 // Decorative observation display (not an opening or dynamic sky).
 panel(c=>{
  c.fillStyle='#152d42';c.fillRect(0,0,512,256);const g=c.createRadialGradient(382,219,8,382,219,155);g.addColorStop(0,'#b4d6dd');g.addColorStop(.70,'#426982');g.addColorStop(.98,'#28435b');g.addColorStop(1,'#152d42');c.fillStyle=g;c.fillRect(0,0,512,256);
  c.fillStyle='#e2f2f3';for(let i=0;i<46;i++){const a=(i*137+19)%500+6,b=(i*i*67+37)%244+6;c.fillRect(a,b,i%7===0?2:1,i%7===0?2:1);}
  c.strokeStyle='#83b7c5';c.lineWidth=3;c.strokeRect(10,10,492,236);c.font='bold 17px monospace';c.fillText('ORBITAL TRACKING / LIVE',24,33);
 },(HANGAR_HALF-0.23),2.45,-20,6.5,2.15,-Math.PI/2);
 // Wall-mounted displays do not consume traversable floor space.
 screen('REACTOR TELEMETRY',(HANGAR_HALF-0.23),2.30,0,5.0,1.65,-Math.PI/2,0,true);
 sign('CREW / REST AREA',(HANGAR_HALF-0.23),2.30,19.375,4.65,1.10,-Math.PI/2,'#ead2bf');
 const matrix=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(),e=new THREE.Euler();
 for(const {key,shape,parts} of batches.values()){
  const mesh=new THREE.InstancedMesh(shape==='box'?cube:cylinder,mat[key],parts.length);
  for(const [i,b] of parts.entries()){matrix.compose(p.set(b.x,b.y,b.z),q.setFromEuler(e.set(b.rx,b.ry,b.rz)),s.set(b.w,b.h,b.d));mesh.setMatrixAt(i,matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();art.add(mesh);
 }
 root.userData.eastArt='ready';
 return ()=>{disposed=true;root.remove(vendor);for(const t of textures)t.dispose();};
}
