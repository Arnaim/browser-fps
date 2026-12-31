import * as THREE from 'three';
import type {Environment} from './environment.ts';
import type {ArenaMap} from '../shared/maps.ts';
import {DISTRICT07_BUILDINGS,DISTRICT07_DOORS,DISTRICT07_FIXTURES,DISTRICT07_PROPS} from '../shared/district07-layout.ts';
import type {DistrictFixture,DistrictBuilding} from '../shared/district07-layout.ts';
import {fittedEnvironmentModel} from './environment-library.ts';

// Original, low-cost city visuals. The authoritative collision remains in
// shared/district07-layout.ts, never in decorations or downloaded GLB meshes.
function streetSurface(half:number){
 const n=1024,canvas=document.createElement('canvas');canvas.width=canvas.height=n;
 const ctx=canvas.getContext('2d')!,s=n/(half*2),p=(v:number)=>(v+half)*s;
 ctx.fillStyle='#515760';ctx.fillRect(0,0,n,n);
 // Residential lots, inset walkways and continuous traffic routes.
 for(const b of DISTRICT07_BUILDINGS){
  ctx.fillStyle='#8b8580';ctx.fillRect(p(b.x-9.6),p(b.z-9.1),19.2*s,18.2*s);
  ctx.fillStyle=b.id==='garage'?'#626d72':b.id==='cafe'?'#927a70':b.id==='warehouse'?'#737f7c':'#947e68';
  ctx.fillRect(p(b.x-7.8),p(b.z-7.3),15.6*s,14.6*s);
  ctx.strokeStyle='#b7b0a2';ctx.lineWidth=.14*s;
  ctx.strokeRect(p(b.x-9),p(b.z-8.6),18*s,17.2*s);
 }
 ctx.fillStyle='#414b53';ctx.fillRect(p(-5),0,10*s,n);ctx.fillRect(0,p(-5),n,10*s);
 ctx.fillStyle='#b7ae91';
 for(let z=-half+3;z<half-2;z+=4){
  ctx.fillRect(p(-.055),p(z),.11*s,1.9*s);
 }
 for(let x=-half+3;x<half-2;x+=4){
  ctx.fillRect(p(x),p(-.055),1.9*s,.11*s);
 }
 ctx.fillStyle='#d1c6a7';
 for(const side of [-1,1])for(let i=-3;i<=3;i++){
  ctx.fillRect(p(side*6.2-.06),p(i*1.1-.42),.12*s,.84*s);
  ctx.fillRect(p(i*1.1-.42),p(side*6.2-.06),.84*s,.12*s);
 }
 // Painted parking bays communicate the true footprint of roadside cover.
 ctx.strokeStyle='#e4bb6c';ctx.lineWidth=.075*s;
 for(const f of DISTRICT07_PROPS.filter(f=>f.kind==='vehicle'||f.kind==='barricade')){
  ctx.strokeRect(p(f.x-f.width/2-.32),p(f.z-f.depth/2-.32),(f.width+.64)*s,(f.depth+.64)*s);
 }
 // Deterministic asphalt grain, small enough to avoid large textures.
 let seed=73;for(let i=0;i<4100;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%n;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=seed%n;
  ctx.fillStyle=i%2?'rgba(228,223,205,.08)':'rgba(15,25,29,.07)';ctx.fillRect(x,y,2+(i%3),1+(i%3));
 }
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=2;
 return tex;
}

export function buildDistrict07(scene:THREE.Scene,map:ArenaMap):Environment{
 const root=new THREE.Group();root.name='District 07 / downtown crossroads';scene.add(root);
 scene.background=new THREE.Color(0x84939e);scene.fog=new THREE.Fog(0x84939e,65,145);
 const blockers:THREE.Mesh[]=[],textures:THREE.Texture[]=[],geometries:THREE.BufferGeometry[]=[],materials:THREE.Material[]=[];
 const cube=new THREE.BoxGeometry(1,1,1);geometries.push(cube);
 const color=(hex:number,roughness=.88,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color:hex,roughness,metalness});materials.push(m);return m;};
 const flat=(hex:number)=>{const m=new THREE.MeshBasicMaterial({color:hex});materials.push(m);return m;};
 const mat={
  road:color(0xffffff,.98),asphalt:color(0x515760,.99),pavement:color(0x98928b,.97),
  steel:color(0x637380,.75,.18),dark:color(0x303d46),cream:color(0xd1bda2),
  brick:color(0x976f65),clay:color(0x9d8976),mint:color(0x77928f),
  gold:flat(0xffc17b),cyan:flat(0x92d1da),glass:color(0x668695,.38),
  green:color(0x597864),red:color(0xb2715f)
 };
 type Material=keyof typeof mat;
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:Material,solid=false){
  const mesh=new THREE.Mesh(cube,mat[m]);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);root.add(mesh);
  if(solid)blockers.push(mesh);return mesh;
 }
 function placard(text:string,x:number,y:number,z:number,w:number,h:number,yaw:number,background='#273e4a'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d')!;
  c.fillStyle=background;c.fillRect(0,0,512,128);c.fillStyle='#efc17a';c.fillRect(0,0,512,8);
  c.fillStyle='#e9e6d8';c.font='bold 43px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(text.toUpperCase(),256,67,475);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.push(texture);
  const material=new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide});materials.push(material);
  const geo=new THREE.PlaneGeometry(w,h);geometries.push(geo);
  const sign=new THREE.Mesh(geo,material);sign.position.set(x,y,z);sign.rotation.y=yaw;root.add(sign);
 }
 const surface=streetSurface(map.half);textures.push(surface);
 const roadMaterial=new THREE.MeshStandardMaterial({map:surface,roughness:1});materials.push(roadMaterial);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(map.half*2,map.half*2),roadMaterial);
 geometries.push(ground.geometry);ground.rotation.x=-Math.PI/2;ground.position.y=.012;root.add(ground);
 box(0,-.22,0,map.half*2,.40,map.half*2,'asphalt',true);
 const outside=new THREE.Mesh(new THREE.PlaneGeometry(220,220),mat.asphalt);
 geometries.push(outside.geometry);outside.rotation.x=-Math.PI/2;outside.position.y=-.055;root.add(outside);
 root.add(new THREE.HemisphereLight(0xd9e9f5,0x6f615b,1.75));
 const sun=new THREE.DirectionalLight(0xffd6a5,2.15);sun.position.set(-28,42,12);root.add(sun);
 // Perimeter serves the same visibility/collision role as the other arenas.
 for(const side of [-1,1]){
  box(side*(map.half+.28),3,0,.56,6,map.half*2+1,'brick',true);
  box(0,3,side*(map.half+.28),map.half*2+1,6,.56,'brick',true);
  box(side*(map.half+.02),5.72,0,.14,.2,map.half*2,'cream');
  box(0,5.72,side*(map.half+.02),map.half*2,.2,.14,'cream');
 }
 const buildingMat:Readonly<Record<DistrictBuilding['id'],Material>>={
  garage:'steel',cafe:'clay',warehouse:'brick',market:'mint'
 };
 for(const f of DISTRICT07_FIXTURES.filter(f=>f.kind==='wall')){
  const isX=f.width<1,side=f.building??'garage',m=buildingMat[side];
  box(f.x,f.height/2,f.z,f.width,f.height,f.depth,m,true);
  box(f.x,f.height-.09,f.z,f.width+(isX?.025:.035),.18,f.depth+(isX?.035:.025),'cream');
  if(isX){
   // Narrow inset brick/stucco bays below a continuous lintel.
   for(let z=f.z-f.depth/2+.8;z<f.z+f.depth/2-.5;z+=2.2){
    box(f.x,f.height*.53,z,.46,2.2,1.02,'dark');
    box(f.x,f.height*.53,z,.48,1.8,.81,'glass');
   }
  }else for(let x=f.x-f.width/2+.8;x<f.x+f.width/2-.5;x+=2.2){
   box(x,f.height*.53,f.z,1.02,2.2,.46,'dark');
   box(x,f.height*.53,f.z,.81,1.8,.48,'glass');
  }
 }
 // Distinct gabled signs, fascia and roof silhouettes. The roofs stay above
 // the accessible movement envelope and add no invisible floor collision.
 for(const b of DISTRICT07_BUILDINGS){
  const edge=b.id==='garage'?'gold':b.id==='cafe'?'red':b.id==='warehouse'?'cyan':'green';
  box(b.x,4.78,b.z,b.width+.35,.26,b.depth+.35,'dark');
  box(b.x,4.99,b.z,b.width+.75,.16,b.depth+.75,edge);
  for(const z of [b.z-4.6,b.z+4.6])box(b.x,5.21,z,b.width-.6,.22,.35,'steel');
  const facingX=b.x-Math.sign(b.x)*b.width/2,facingZ=b.z-Math.sign(b.z)*b.depth/2;
  // Each entrance has a distinct awning, door surround and street-facing sign.
  box(facingX,4.19,b.z,.8,.22,5.35,edge);
  box(b.x,4.19,facingZ,5.35,.22,.8,edge);
  placard(b.name,facingX-Math.sign(b.x)*.38,3.78,b.z,4.3,.55,Math.sign(b.x)*Math.PI/2);
  placard(b.name,b.x,3.78,facingZ-Math.sign(b.z)*.38,4.3,.55,b.z<0?0:Math.PI);
  // Roof-level skylights, not a physically walkable floor.
  for(const s of [-1,1])box(b.x+s*4.4,5.18,b.z,1.8,.12,3,'glass');
  box(b.x,5.37,b.z+b.depth*.24,3.6,.65,1.2,'steel');
 }
 const vendor=new THREE.Group();root.add(vendor);
 let disposed=false,loaded=0;root.userData.districtBuildings=DISTRICT07_BUILDINGS.length;
 root.userData.districtDoors=DISTRICT07_DOORS.length;
 root.userData.districtFixtures=DISTRICT07_FIXTURES.length;
 root.userData.districtModels=0;
 root.userData.districtDecor='ready';root.userData.visualStyle='district07-urban';root.userData.materialTiles=1;
 // Every actor-blocking object is a shared collision volume. A visible
 // cabinet/parking frame marks the full proxy even after a GLB has loaded.
 for(const f of DISTRICT07_PROPS){
  const {x,z,width:w,depth:d,height:h}=f;
  const hit=box(x,h/2,z,w,h,d,'dark',true);hit.visible=false;
  const m:Material=f.kind==='vehicle'?'steel':f.kind==='planter'?'green':f.kind==='market'?'red':f.kind==='barricade'?'gold':'clay';
  const rail=.11,base=.14;
  box(x,base/2,z,w,base,d,'dark');
  // Open equipment frames outline the EXACT server-owned AABB. A solid wall
  // across all four sides (and a solid lid) previously hid every imported
  // truck and piece of furniture even after its model had loaded.
  for(const side of [-1,1]){
   // Keep the visual frame in the collision footprint without hiding the GLB.
   box(x+side*(w/2-rail/2),h-.075,z,rail,.15,d,'cream');
   box(x,h-.075,z+side*(d/2-rail/2),w,.15,rail,'cream');
   box(x+side*(w/2-rail/2),base+.065,z,rail,.13,d,m);
   box(x,base+.065,z+side*(d/2-rail/2),w,.13,rail,m);
   for(const front of [-1,1])
    box(x+side*(w/2-rail/2),h/2,z+front*(d/2-rail/2),rail,h,rail,m);
  }
  const fallback=new THREE.Group();root.add(fallback);
  const innerW=w-2*rail-.1,innerD=d-2*rail-.1,innerH=h-base-.18;
  // Original shape remains readable if the optional asset fails to load.
  const casing=new THREE.Mesh(cube,mat[m]);
  casing.position.set(x,base+innerH*.4,z);casing.scale.set(innerW*.87,innerH*.80,innerD*.84);
  fallback.add(casing);
  if(f.kind==='planter'){
   const bush=new THREE.Mesh(new THREE.IcosahedronGeometry(.43,0),mat.green);
   geometries.push(bush.geometry);bush.position.set(x,h*.52,z);fallback.add(bush);
  }
  if(!f.asset)continue;
  void fittedEnvironmentModel(f.asset,innerH,'y').then(model=>{
   if(disposed)return;
   const ext=new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
   if(![ext.x,ext.y,ext.z].every(v=>Number.isFinite(v)&&v>0))return;
   model.scale.setScalar(Math.min(1,innerW/ext.x,innerH/ext.y,innerD/ext.z));
   model.position.set(x,base,z);vendor.add(model);
   fallback.visible=false;root.userData.districtModels=++loaded;
  }).catch(()=>{/* Solid, visible cover stays in place on asset failure. */});
 }
 // Outdoor street furniture is purely decorative and located above routes
 // or behind perimeter walls. No low-level invisible cover is introduced.
 for(const side of [-1,1])for(const v of [-24,-8,8,24]){
  box(side*30.9,3.50,v,.22,7,.22,'dark');
  box(side*30.0,6.80,v,1.8,.12,.18,'gold');
  box(v,3.50,side*30.9,.22,7,.22,'dark');
  box(v,6.80,side*30.0,.18,.12,1.8,'gold');
 }
 for(const side of [-1,1])for(const [i,z] of [-23,-7,9,25].entries()){
  // Outer city facades sit beyond the collision wall to create depth.
  const x=side*(map.half+7.5),height=8+(i%3)*2.4;
  box(x,height/2,z,10,height,11,i%2?'brick':'clay');
  box(x,height+.17,z,10.4,.34,11.4,'dark');
  for(let y=2.4;y<height-1;y+=2.35)for(let dz=-4.0;dz<=4;dz+=2.3){
   box(x-side*5.06,y,z+dz,.08,1.18,1.12,'glass');
  }
 }
 placard('DISTRICT 07',0,4.25,-map.half+.035,7.5,.65,0);
 placard('DOWNTOWN / NIGHT ROUTE',0,4.25,map.half-.035,7.5,.65,Math.PI);
 root.updateMatrixWorld(true);
 return {root,blockers,dispose(){
  disposed=true;root.remove(vendor);scene.remove(root);
  for(const t of textures)t.dispose();
  for(const g of geometries)g.dispose();
  for(const m of materials)m.dispose();
 }};
}
