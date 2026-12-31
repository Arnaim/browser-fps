import {mountHangarBay} from './hangar-model-bays.ts';
import { fittedEnvironmentModel } from './environment-library.ts';
import * as THREE from 'three';
import {WEST_FIXTURES} from '../shared/west-art.ts';
import {HANGAR_PARTITIONS,HANGAR_WING_EDGE,HANGAR_HALF} from '../shared/hangar-layout.ts';
import {fittedModel} from './vendor.ts';
export function paintWestFloor(c:CanvasRenderingContext2D,extent:number){
 const scale=1024/extent,px=(v:number)=>(v+extent/2)*scale;
 const rect=(x:number,z:number,w:number,d:number,color:string)=>{c.fillStyle=color;c.fillRect(px(x-w/2),px(z-d/2),w*scale,d*scale);};
 const outline=(x:number,z:number,w:number,d:number,color:string)=>{c.strokeStyle=color;c.lineWidth=.07*scale;c.strokeRect(px(x-w/2),px(z-d/2),w*scale,d*scale);};
 const labels=[{z:-(HANGAR_HALF+8.75)/2,d:HANGAR_HALF-8.75,bg:'#79796a',trim:'#cba356',name:'CARGO  /  11'},{z:0,d:17.5,bg:'#72736e',trim:'#b8a064',name:'SERVICE  /  21'},{z:(HANGAR_HALF+8.75)/2,d:HANGAR_HALF-8.75,bg:'#787572',trim:'#b8c0bd',name:'STORES  /  31'}];
 const x=(-HANGAR_HALF-HANGAR_WING_EDGE)/2,w=HANGAR_HALF-HANGAR_WING_EDGE;
 for(const a of labels){
  rect(x,a.z,w,a.d,a.bg);
  for(let xx=-29;xx< -11;xx+=2)for(let z=a.z-a.d/2+1;z<a.z+a.d/2;z+=2){
   const d=Math.min(1.94,a.z+a.d/2-z+.96);if(d>0)outline(xx,z,1.94,d,'#53564e');
  }
  for(const s of [-1,1])rect(-21.875+s*2.6,a.z,.10,a.d-.35,a.trim);
  c.font='bold '+Math.round(.66*scale)+'px sans-serif';c.fillStyle='#d5dbe1';c.textBaseline='middle';c.textAlign='center';c.fillText(a.name,px(-20.6),px(a.z+3.1));
 }
 for(const f of WEST_FIXTURES){
  outline(f.x,f.z,f.width+.55,f.depth+.55,f.zone==='maint'?'#be8954':'#91ac9c');
  for(let n=-1;n<=1;n++)rect(f.x+n*.43,f.z+f.depth/2+.18,.22,.09,'#b9aa7a');
 }
 for(const z of [-18.75,0,18.75])for(let x=-18.4;x<-11;x+=1.6){rect(x,z-.95,.8,.09,'#cfbf91');rect(x,z+.95,.8,.09,'#cfbf91');}
}
export function buildWestArt(root:THREE.Group,blockers:THREE.Mesh[]){
 const art=new THREE.Group(),vendor=new THREE.Group();art.name='Cargo, maintenance and storage';vendor.name='Licensed west-wing details';root.add(art,vendor);
 const cube=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,10),cone=new THREE.CylinderGeometry(.35,.5,1,10);
 const mat={
  steel:new THREE.MeshStandardMaterial({color:0x919992,roughness:.78,metalness:.18}),
  dark:new THREE.MeshStandardMaterial({color:0x424844,roughness:.9}),
  grey:new THREE.MeshStandardMaterial({color:0x6f7770,roughness:.83}),
  olive:new THREE.MeshStandardMaterial({color:0x7e8265,roughness:.9}),
  ochre:new THREE.MeshStandardMaterial({color:0xa78d56,roughness:.8}),
  orange:new THREE.MeshStandardMaterial({color:0x98725b,roughness:.85}),
  blue:new THREE.MeshStandardMaterial({color:0x75838b,roughness:.84}),
  pale:new THREE.MeshStandardMaterial({color:0xbcc0b5,roughness:.8}),
  light:new THREE.MeshBasicMaterial({color:0xe2e6dd}),
  amber:new THREE.MeshBasicMaterial({color:0xd9c291})
 };
 type K=keyof typeof mat;type Shape='box'|'cyl'|'cone';type Part={x:number;y:number;z:number;w:number;h:number;d:number;rz:number;rx:number};
 const batches=new Map<string,{key:K;shape:Shape;parts:Part[]}>(),textures:THREE.Texture[]=[];
 function shape(g:Shape,x:number,y:number,z:number,w:number,h:number,d:number,key:K,rx=0,rz=0){
  if(w<=0||h<=0||d<=0)return;const id=g+':'+key;let b=batches.get(id);
  if(!b){b={key,shape:g,parts:[]};batches.set(id,b);}b.parts.push({x,y,z,w,h,d,rx,rz});
 }
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,k:K)=>shape('box',x,y,z,w,h,d,k);
 const cyl=(x:number,y:number,z:number,w:number,h:number,d:number,k:K,rx=0,rz=0)=>shape('cyl',x,y,z,w,h,d,k,rx,rz);
 const proxy=new THREE.MeshBasicMaterial({visible:false});
 function sign(text:string,x:number,y:number,z:number,w:number,h:number,angle=0){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d')!;
  c.fillStyle='#24323d';c.fillRect(0,0,512,128);c.fillStyle='#bba165';c.fillRect(0,0,512,6);c.fillStyle='#dce9e9';c.textAlign='center';c.textBaseline='middle';c.font='bold 53px sans-serif';c.fillText(text,256,65);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));mesh.position.set(x,y,z);mesh.rotation.y=angle;art.add(mesh);
 }
 let disposed=false,loaded=0;root.userData.westProps=0;root.userData.westFixtures=WEST_FIXTURES.length;
 async function prop(path:Parameters<typeof fittedModel>[0],x:number,y:number,z:number,w:number,h:number,d:number,environmentId?:string){
  try{const model=await (environmentId?fittedEnvironmentModel(environmentId,h,'y').catch(()=>fittedModel(path,h,'y')):fittedModel(path,h,'y'));if(disposed)return;
   const ext=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());model.scale.setScalar(Math.min(1,w/ext.x,h/ext.y,d/ext.z));model.position.set(x,y,z);vendor.add(model);root.userData.westProps=++loaded;
  }catch{/* Original fitted cabinet and crate geometry remains visible. */}
 }
 function freight(x:number,y:number,z:number,w:number,h:number,d:number,k:K){
  box(x,y+h/2,z,w,h,d,k);
  box(x,y+.07,z,w,.14,d,'dark');box(x,y+h-.07,z,w,.14,d,'steel');
  for(const s of [-1,1]){
   for(const t of [-1,1]){box(x+t*(w/2-.10),y+h/2,z+s*(d/2+.006),.20,h,.02,'steel');box(x+s*(w/2+.006),y+h/2,z+t*(d/2-.10),.02,h,.20,'steel');}
   for(let i=-2;i<=2;i++){box(x+i*w*.14,y+h*.56,z+s*(d/2+.012),.08,h*.73,.028,'grey');box(x+s*(w/2+.012),y+h*.56,z+i*d*.14,.028,h*.73,.08,'grey');}
  }
  box(x,y+h*.22,z+d/2+.02,w*.63,.09,.03,'ochre');
 }
 for(const f of WEST_FIXTURES){
  const {x,z,width:w,depth:d,height:h}=f;
  const mesh=new THREE.Mesh(cube,proxy);mesh.position.set(x,h/2,z);mesh.scale.set(w,h,d);mesh.visible=false;art.add(mesh);blockers.push(mesh);
  const accent:K=f.zone==='cargo'?'olive':f.zone==='store'?'blue':'orange';
  if(mountHangarBay(root,art,vendor,f,()=>disposed,()=>{root.userData.westProps=++loaded;})){
   sign(f.label,x,h*.085,z+d/2+.044,Math.min(w*.7,2.3),.24);continue;
  }
  if(f.kind==='freight'){
   // Joined freight cases, one narrow seam creates a stacked silhouette.
   freight(x,0,z,w,h*.57,d,accent);freight(x,h*.57,z,w*.98,h*.43,d*.96,f.zone==='store'?'grey':'ochre');
  }else if(f.kind==='rack'){
   const shelf=.13;box(x,.13,z,w,.26,d,'dark');
   for(const s of [-1,1])for(const t of [-1,1])box(x+s*(w/2-.13),h/2,z+t*(d/2-.13),.26,h,.26,'steel');
   for(let i=1;i<=3;i++){const y=i*h/3;box(x,y-shelf/2,z,w,shelf,d,'steel');for(const s of [-1,1])freight(x+s*w*.245,(i-1)*h/3+.16,z,w*.47,h/3-.16,d*.95,(i+(s>0?1:0))%2?accent:'grey');}
   box(x,h-.05,z,w,.10,d,'ochre');
  }else if(f.kind==='loader'){
   // Cargo tug with low solid chassis, cylindrical wheels and a raised cab.
   box(x,.49,z,w,.98,d,'ochre');box(x,.82,z,w*.91,.44,d*.93,'dark');
   box(x,h*.72,z+d*.17,w*.64,h*.52,d*.57,'grey');
   box(x,h*.81,z+d*.46,w*.57,h*.30,.04,'dark');
   for(const s of [-1,1])for(const t of [-1,1]){
    cyl(x+s*(w*.42),.54,z+t*d*.31,1.02,.30,1.02,'dark',0,Math.PI/2);
    cyl(x+s*(w*.44),.54,z+t*d*.31,.57,.32,.57,'steel',0,Math.PI/2);
   }
   box(x,h-.10,z+d*.15,w*.68,.20,d*.62,'ochre');
   for(const s of [-1,1]){box(x+s*w*.31,.32,z-d*.38,.33,.25,d*.24,'steel');box(x+s*w*.36,.76,z-d/2+.01,.35,.22,.025,'light');}
  }else if(f.kind==='workbench'){
   // Solid drawer bank and a row of compact tool cabinets.
   box(x,.56,z,w,1.12,d,'grey');box(x,h-.09,z,w,.18,d,'steel');
   for(const s of [-1,1])for(let i=-1;i<=1;i++){box(x+i*w*.25,.62,z+s*(d/2+.008),w*.22,.75,.028,'dark');box(x+i*w*.25,.78,z+s*(d/2+.025),w*.15,.05,.04,'steel');}
   box(x,.12,z,w,.24,d,'dark');box(x,h*.56,z+d/2+.025,w*.88,.095,.04,'orange');
  }else if(f.kind==='machine'){
   // Heavy service cabinet with three cylindrical pump assemblies.
   box(x,.47,z,w,.94,d,'grey');box(x,h-.10,z,w,.2,d,'steel');
   for(const s of [-1,1])box(x+s*(w/2-.13),h/2,z,.26,h,d,'dark');
   for(const s of [-1,0,1]){const xx=x+s*w*.27;cyl(xx,h*.58,z,w*.24,h*.67,d*.56,'steel');cyl(xx,h*.75,z,w*.25,.16,d*.58,'dark');cyl(xx,h*.37,z,w*.25,.13,d*.58,'orange');}
   box(x,h*.67,z+d*.43,w*.93,h*.55,d*.14,'grey');box(x,h*.77,z+d/2+.008,w*.60,.10,.025,'light');
   for(const s of [-1,1])box(x+s*w*.30,h*.23,z+d/2+.008,.23,.25,.025,'amber');
  }else{
   box(x,h/2,z,w,h,d,'blue');box(x,h-.075,z,w,.15,d,'steel');
   for(const s of [-1,1])for(let i=-2;i<=2;i++){box(x+i*w*.18,h*.54,z+s*(d/2+.01),w*.16,h*.84,.035,'grey');box(x+i*w*.18,h*.66,z+s*(d/2+.025),w*.08,.055,.05,'steel');for(let n=0;n<3;n++)box(x+i*w*.18,h*.28+n*.09,z+s*(d/2+.03),w*.10,.035,.025,'dark');}
  }
  sign(f.label,x,Math.min(.78,h*.5),z+d/2+.044,Math.min(w*.7,2.3),.32);
  // Small licensed components are integrated into a marked equipment top,
  // never placed loose in the clear walking aisle.
  if(f.kind==='workbench'){void prop('kenney/generator.glb',x-w*.23,h,z,.8,.48,.75,'warehouse/cable-reel.glb');void prop('quaternius/roof-vent.glb',x+w*.24,h,z,.7,.30,.6);}
  if(f.kind==='freight'&&f.height<2){void prop('kenney/barrel.glb',x-w*.24,h,z,.66,.58,.66);void prop('kenney/barrel.glb',x+w*.24,h,z,.66,.58,.66);}
 }
 // West-facing internal bulkhead panels. The collision-bearing partition
 // remains authoritative; cladding stays within a few centimetres of it.
 for(const o of HANGAR_PARTITIONS.filter(o=>Math.abs(o.x+HANGAR_WING_EDGE)<.01&&o.width<.5)){
  const x=o.x-o.width/2-.018,d=o.depth;box(x,.20,o.z,.03,.39,d,'dark');box(x,3.68,o.z,.03,.54,d,'grey');
  const n=Math.max(1,Math.ceil(d/2.9));for(let i=0;i<n;i++){const z=o.z-d/2+(i+.5)*d/n;box(x,1.96,z,.034,2.82,d/n*.91,'steel');box(x-.01,1.96,z,.04,2.56,d/n*.84,'grey');box(x-.025,3.12,z,.045,.075,d/n*.73,'amber');}
 }
 for(const [i,z] of [-(HANGAR_HALF+8.75)/2,0,(HANGAR_HALF+8.75)/2].entries()){
  const d=i===1?17.5:HANGAR_HALF-8.75;const color:K=i===0?'olive':i===1?'orange':'blue';
  box((-HANGAR_HALF+0.06),2.6,z,.04,4.6,d-.6,'grey');box((-HANGAR_HALF+0.09),3.38,z,.035,.38,d-.8,color);
  for(let a=z-d/2+1.7;a<z+d/2-1;a+=3.1){box((-HANGAR_HALF+0.12),2.1,a,.08,4.1,.24,'steel');box((-HANGAR_HALF+0.14),3.53,a,.075,.09,1.75,'light');}
  for(const x of [-26.3,-17.3])for(const zz of [z-4.1,z+4.1]){box(x,4.58,zz,3.8,.20,1.10,'dark');box(x,4.45,zz,3.55,.07,.76,'light');}
  sign(['11 / CARGO','21 / SERVICE','31 / STORAGE'][i],(-HANGAR_HALF+0.18),3.90,z,5.7,.66,Math.PI/2);
 }
 // One low-cost instanced draw for every repeated material and primitive.
 const matrix=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3(),e=new THREE.Euler();
 for(const {key,shape:g,parts} of batches.values()){
  const mesh=new THREE.InstancedMesh(g==='box'?cube:g==='cyl'?cylinder:cone,mat[key],parts.length);
  for(const [i,b] of parts.entries()){matrix.compose(p.set(b.x,b.y,b.z),q.setFromEuler(e.set(b.rx,0,b.rz)),s.set(b.w,b.h,b.d));mesh.setMatrixAt(i,matrix);}mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();art.add(mesh);
 }
 root.userData.westArt='ready';
 return ()=>{disposed=true;root.remove(vendor);for(const t of textures)t.dispose();};
}
