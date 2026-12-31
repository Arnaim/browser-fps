import * as THREE from 'three';
import { HANGAR_HALF,HANGAR_WING_EDGE,HANGAR_ZONES,HANGAR_LAYOUT } from '../shared/hangar-layout.ts';

function seeded(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
type Tile='concrete'|'paint'|'galvanized';
function surfaceTile(kind:Tile){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d')!,rng=seeded(4717+kind.length),pixels=c.createImageData(256,256);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const base=kind==='concrete'?224:kind==='galvanized'?232:239;
  const grain=kind==='concrete'?19:kind==='galvanized'?12:7;
  const streak=kind==='galvanized'?Math.sin(y*.43)*4:Math.sin(x*.10)*Math.cos(y*.12)*2.5;
  const v=Math.round(base+(rng()-.5)*grain*2+streak),i=(y*256+x)*4;
  pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v;pixels.data[i+3]=255;
 }
 c.putImageData(pixels,0,0);
 if(kind==='concrete'){
  for(let i=0;i<55;i++){const x=rng()*256,y=rng()*256,r=4+rng()*14;
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(55,49,41,.065)');g.addColorStop(1,'rgba(55,49,41,0)');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);}
  c.strokeStyle='rgba(50,46,38,.12)';c.lineWidth=.85;
  for(let i=0;i<7;i++){let x=rng()*256,y=rng()*256;c.beginPath();c.moveTo(x,y);for(let j=0;j<5;j++){x+=rng()*7-3.5;y+=rng()*5;c.lineTo(x,y);}c.stroke();}
 }else{
  for(let i=0;i<75;i++){const x=rng()*256,y=rng()*256;c.strokeStyle=i%4===0?'rgba(255,255,255,.27)':'rgba(35,39,39,.11)';c.lineWidth=.6;c.beginPath();c.moveTo(x,y);c.lineTo(x+1+rng()*8,y+rng()*1.3);c.stroke();}
 }
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=2;return tex;
}

// Paint believable ambient occlusion, scuffs and practical light pools over
// the existing markings. Runs once while creating the floor texture.
export function finishHangarFloor(c:CanvasRenderingContext2D,extent:number){
 const n=1024,s=n/extent,p=(v:number)=>(v+extent/2)*s,rng=seeded(11072);
 const fill=(x:number,z:number,w:number,d:number,color:string)=>{c.fillStyle=color;c.fillRect(p(x-w/2),p(z-d/2),w*s,d*s);};
 function pool(x:number,z:number,w:number,d:number,inner:string,outer:string){
  c.save();c.translate(p(x),p(z));c.scale(w*s/2,d*s/2);const g=c.createRadialGradient(0,0,.06,0,0,1);g.addColorStop(0,inner);g.addColorStop(1,outer);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
 }
 // Warm light under loading fixtures and cool-neutral fluorescents in rooms.
 for(const z of [-25,-12.5,0,12.5,25])pool(0,z,18,12,'rgba(244,236,207,.16)','rgba(244,236,207,0)');
 for(const a of HANGAR_ZONES.filter(a=>Math.abs(a.x)>HANGAR_WING_EDGE)){
  const warm=a.short==='POWER'||a.short==='MAINT'||a.short==='CREW';
  for(const x of [a.x-3.2,a.x+3.2])for(const z of [a.z-a.d*.26,a.z+a.d*.26])pool(x,z,9,8,warm?'rgba(245,222,180,.13)':'rgba(230,242,242,.15)','rgba(235,235,235,0)');
 }
 // Dust, small irregular stains, concrete seams and tire scuffs.
 for(let i=0;i<2100;i++){
  const x=rng()*n,z=rng()*n;c.fillStyle=i%3===0?'rgba(228,222,206,.12)':'rgba(35,35,31,.085)';c.fillRect(x,z,1+rng()*2.2,.6+rng()*1.2);
 }
 for(let i=0;i<34;i++){
  const x=(rng()-.5)*extent,z=(rng()-.5)*extent;pool(x,z,.45+rng()*1.8,.4+rng()*2.1,'rgba(48,43,35,.12)','rgba(48,43,35,0)');
 }
 for(const x of [-3.85,3.85])for(let z=-27;z<27;z+=3.4){fill(x,z,.11,2.2,'rgba(46,42,35,.16)');fill(x+.22,z+.4,.07,1.5,'rgba(48,45,40,.12)');}
 // Match the current shared collision bounds, including all fixture sides.
 // Rounded shadow falloff is baked into the paint, not a render pass.
 for(const o of HANGAR_LAYOUT.obstacles){
  const x=p(o.x-o.width/2),z=p(o.z-o.depth/2),w=o.width*s,d=o.depth*s;
  for(let i=9;i>=1;i--){c.strokeStyle='rgba(29,33,33,.055)';c.lineWidth=i*2.0;c.lineJoin='round';c.strokeRect(x,z,w,d);}
  c.fillStyle='rgba(22,25,26,.18)';c.fillRect(x,z,w,d);
 }
 for(const side of [-1,1]){
  const x=side>0?n:0,g=c.createLinearGradient(x,0,x-side*2.2*s,0);g.addColorStop(0,'rgba(35,34,32,.32)');g.addColorStop(1,'rgba(35,34,32,0)');c.fillStyle=g;c.fillRect(side>0?n-2.2*s:0,0,2.2*s,n);
  const z=side>0?n:0,gz=c.createLinearGradient(0,z,0,z-side*2.2*s);gz.addColorStop(0,'rgba(35,34,32,.32)');gz.addColorStop(1,'rgba(35,34,32,0)');c.fillStyle=gz;c.fillRect(0,side>0?n-2.2*s:0,n,2.2*s);
 }
}

// The map's structural boxes need world-proportional UVs; the small
// instanced surface details retain their single-box UVs and batching.
export function hangarStructuralGeometry(w:number,h:number,d:number){
 const geo=new THREE.BoxGeometry(w,h,d),uv=geo.getAttribute('uv');
 for(let i=0;i<uv.count;i++){
  const face=Math.floor(i/4),u=face<2?d:w,v=face<2?h:face<4?d:h;
  uv.setXY(i,uv.getX(i)*u*.5,uv.getY(i)*v*.5);
 }
 uv.needsUpdate=true;return geo;
}

export function addTacticalHangarSurfaces(root:THREE.Group,wall:THREE.MeshStandardMaterial,roof:THREE.MeshStandardMaterial){
 const concrete=surfaceTile('concrete'),paint=surfaceTile('paint'),galvanized=surfaceTile('galvanized');
 wall.map=concrete;wall.needsUpdate=true;roof.map=galvanized;roof.needsUpdate=true;
 // Limit to original environment materials, not cached vendor asset maps.
 // The fixture builders have created their local materials synchronously.
 const seen=new Set<THREE.Material>();let surfaces=0;
 root.traverse(node=>{
  if(!(node instanceof THREE.Mesh))return;
  for(const m of Array.isArray(node.material)?node.material:[node.material]){
   if(seen.has(m))continue;seen.add(m);
   if(!(m instanceof THREE.MeshStandardMaterial)||m.map||m.transparent||m.roughness<.35)continue;
   m.map=m.metalness>.13?galvanized:paint;m.needsUpdate=true;surfaces++;
  }
 });
 // Functional high-up ductwork and steel roof purlins. Nothing intrudes
 // on a doorway or any player-height collision volume.
 const frame=new THREE.Group();frame.name='Industrial ventilation and ceiling services';root.add(frame);
 const steel=new THREE.MeshStandardMaterial({color:0x7d8480,map:galvanized,roughness:.78,metalness:.12});
 const casing=new THREE.MeshStandardMaterial({color:0x5c635e,map:paint,roughness:.86});
 const diffuser=new THREE.MeshBasicMaterial({color:0xe7e7d7});
 const box=new THREE.BoxGeometry(1,1,1);type Part=[number,number,number,number,number,number];
 const parts:Record<'steel'|'casing'|'diffuser',Part[]>={steel:[],casing:[],diffuser:[]};
 function put(k:keyof typeof parts,x:number,y:number,z:number,w:number,h:number,d:number){parts[k].push([x,y,z,w,h,d]);}
 for(const side of [-1,1]){
  // Continuous upper-hall air trunk with flange joints, high above cover.
  put('steel',side*9.2,6.66,0,1.05,.62,HANGAR_HALF*2-.8);
  for(let z=-HANGAR_HALF+2.5;z<=HANGAR_HALF-2.5;z+=5){put('casing',side*9.2,6.66,z,1.15,.73,.13);put('casing',side*9.2,6.90,z,1.22,.20,.36);}
  // Side-wing ceiling utility trunks above the normal jump envelope.
  put('casing',side*24.6,4.72,0,.54,.13,HANGAR_HALF*2-.7);
  for(const a of HANGAR_ZONES.filter(z=>Math.sign(z.x)===side&&Math.abs(z.x)>HANGAR_WING_EDGE)){
   for(const z of [a.z-a.d*.29,a.z+a.d*.29]){
    put('steel',a.x,4.66,z,a.w-.7,.17,.24);
    put('casing',a.x,4.60,z,3.2,.16,.60);
    put('diffuser',a.x,4.50,z,2.98,.035,.38);
   }
  }
 }
 for(let z=-HANGAR_HALF+2.5;z<=HANGAR_HALF-2.5;z+=5){
  put('steel',0,6.94,z,HANGAR_WING_EDGE*2,.20,.18);
  put('casing',0,6.81,z,4.8,.13,.55);
  put('diffuser',0,6.72,z,4.5,.035,.36);
 }
 const mats={steel,casing,diffuser},matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3();let detailCount=0;
 for(const k of Object.keys(parts) as (keyof typeof parts)[]){
  const list=parts[k],batch=new THREE.InstancedMesh(box,mats[k],list.length);
  for(const [i,b] of list.entries()){matrix.compose(p.set(b[0],b[1],b[2]),q,s.set(b[3],b[4],b[5]));batch.setMatrixAt(i,matrix);}
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();frame.add(batch);detailCount+=list.length;
 }
 root.userData.visualStyle='tactical-hangar';root.userData.materialTiles=3;root.userData.texturedMaterials=surfaces+2;root.userData.tacticalDetailParts=detailCount;
 return ()=>{concrete.dispose();paint.dispose();galvanized.dispose();};
}
