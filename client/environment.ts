import * as THREE from 'three';
import { fittedModel } from './vendor.ts';
import type { ArenaMap } from '../shared/maps.ts';
import { RELAY_FIXTURES } from '../shared/relay-layout.ts';
import { buildTacticalRelay } from './tactical-relay.ts';
import { buildDistrict07 } from './district07.ts';
type ColorTheme={sky:number;fog:number;floor:number;wall:number;cover:number;dark:number;panel:number;trim:number;warm:number;sun:number};
const THEMES:Record<ArenaMap['id'],ColorTheme>={
 hangar:{sky:0x0c1629,fog:0x192d44,floor:0x344758,wall:0x233b52,cover:0x4a6275,dark:0x122338,panel:0x748c9c,trim:0x66e4ed,warm:0xffb14d,sun:0xa9c9f8},
 relay:{sky:0xb6735a,fog:0xb3755c,floor:0x85664c,wall:0x6b4540,cover:0x78524b,dark:0x372b33,panel:0xb58a67,trim:0xffae54,warm:0x66dad9,sun:0xffd2a0},
 district:{sky:0x84939e,fog:0x667b8c,floor:0x515760,wall:0x976f65,cover:0x637380,dark:0x303d46,panel:0x91a7ab,trim:0xffc17b,warm:0xffd09a,sun:0xffd6a5}
};
type Block={x:number;y:number;z:number;w:number;h:number;d:number};
export type Environment={root:THREE.Group;blockers:THREE.Mesh[];dispose:()=>void};
function floorTexture(theme:ColorTheme,id:ArenaMap['id']){
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const c=canvas.getContext('2d')!;
 const color=new THREE.Color(theme.floor);c.fillStyle='#'+color.getHexString();c.fillRect(0,0,256,256);
 let seed=17;for(let i=0;i<900;i++){seed=(seed*1664525+1013904223)>>>0;const x=seed%256;seed=(seed*1664525+1013904223)>>>0;const y=seed%256;c.fillStyle=i%2?'rgba(255,255,255,.055)':'rgba(0,0,0,.09)';c.fillRect(x,y,2+(i%4),1+(i%3));}
 c.strokeStyle='rgba(0,0,0,.40)';c.lineWidth=4;c.strokeRect(2,2,252,252);c.strokeStyle='rgba(255,255,255,.1)';c.lineWidth=1;c.strokeRect(7,7,242,242);
 if(id==='hangar'){for(const x of [15,241])for(const y of [15,241]){c.fillStyle='#1d303f';c.beginPath();c.arc(x,y,3,0,Math.PI*2);c.fill();}}
 else {c.strokeStyle='rgba(215,165,110,.17)';for(let n=0;n<8;n++){c.beginPath();c.moveTo(0,n*31);c.lineTo(256,n*31+13);c.stroke();}}
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(10,10);t.anisotropy=2;return t;
}
export function buildEnvironment(scene:THREE.Scene,map:ArenaMap):Environment {
 return map.id==='relay'?buildTacticalRelay(scene,map):map.id==='district'?buildDistrict07(scene,map):buildLegacyEnvironment(scene,map);
}
function buildLegacyEnvironment(scene:THREE.Scene,map:ArenaMap):Environment {
 const theme=THEMES[map.id],root=new THREE.Group();root.name=map.name;scene.add(root);scene.background=new THREE.Color(theme.sky);scene.fog=new THREE.Fog(theme.fog,30,100);
 const blockers:THREE.Mesh[]=[];const decals:THREE.Texture[]=[];const cube=new THREE.BoxGeometry(1,1,1);const floorMap=floorTexture(theme,map.id);
 const material={
  floor:new THREE.MeshStandardMaterial({map:floorMap,roughness:1}),wall:new THREE.MeshStandardMaterial({color:theme.wall,roughness:.83}),
  cover:new THREE.MeshStandardMaterial({color:theme.cover,roughness:.7,metalness:.2}),dark:new THREE.MeshStandardMaterial({color:theme.dark,roughness:.8}),
  panel:new THREE.MeshStandardMaterial({color:theme.panel,roughness:.75,metalness:.18}),trim:new THREE.MeshBasicMaterial({color:theme.trim}),
  warm:new THREE.MeshBasicMaterial({color:theme.warm}),black:new THREE.MeshBasicMaterial({color:0x101720})
 };
 type M=keyof typeof material;const batches:Record<M,Block[]>={floor:[],wall:[],cover:[],dark:[],panel:[],trim:[],warm:[],black:[]};
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:M,solid=false){
  if(solid){const mesh=new THREE.Mesh(cube,material[m]);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);root.add(mesh);blockers.push(mesh);}
  else batches[m].push({x,y,z,w,h,d});
 }
 const h=map.half,size=h*2;
 box(0,-.22,0,size,.4,size,'floor',true);
 root.add(new THREE.HemisphereLight(map.id==='hangar'?0xc6e3ff:0xffdfbf,theme.dark,map.id==='hangar'?2.0:2.3));
 const light=new THREE.DirectionalLight(theme.sun,2.35);light.position.set(-15,24,10);root.add(light);
 // Walls are exactly outside the shared playable bounds.
 for(const side of [-1,1]){
  box(side*(h+.28),2.8,0,.56,5.6,size+1,'wall',true);box(0,2.8,side*(h+.28),size+1,5.6,.56,'wall',true);
  box(side*(h-.008),.13,0,.015,.24,size,'dark');box(0,.13,side*(h-.008),size,.24,.015,'dark');
  box(side*(h-.009),4.9,0,.018,.08,size,'trim');box(0,4.9,side*(h-.009),size,.08,.018,'trim');
  for(let i=-h+4;i<=h-4;i+=4){
   box(side*(h+.03),2.65,i,.09,4.6,.45,'panel');box(i,2.65,side*(h+.03),.45,4.6,.09,'panel');
   box(side*(h-.01),3.9,i+.85,.02,.24,1.35,'trim');box(i+.85,3.9,side*(h-.01),1.35,.24,.02,'trim');
   box(side*(h-.012),1.2,i+.9,.022,.95,2.4,'dark');box(i+.9,1.2,side*(h-.012),2.4,.95,.022,'dark');
  }
 }
 for(const [i,o] of map.obstacles.entries()){
  const x=o.x,z=o.z,w=o.width,d=o.depth,hh=o.height;
  const fixture=map.id==='relay'?RELAY_FIXTURES.find(f=>f===o):undefined;
  box(x,hh/2,z,w,hh,d,fixture?.kind==='bulkhead'?'wall':'cover',true);
  // Thin surface panels and inset edge bands, preserving the shared AABB.
  for(const s of [-1,1]){
   box(x+s*(w/2+.006),hh*.23,z,.012,hh*.14,d*.95,'dark');
   box(x+s*(w/2+.007),hh*.72,z,.014,hh*.12,d*.8,i%2?'trim':'warm');
   box(x,hh*.23,z+s*(d/2+.006),w*.95,hh*.14,.012,'dark');
   box(x,hh*.72,z+s*(d/2+.007),w*.78,hh*.12,.014,i%2?'trim':'warm');
   for(const t of [-1,1]){
    box(x+t*w*.42,hh/2,z+s*(d/2+.008),.13,hh*.94,.016,'panel');
    box(x+s*(w/2+.008),hh/2,z+t*d*.42,.016,hh*.94,.13,'panel');
   }
  }
  box(x,hh+.004,z,w,.008,d,'dark');
  box(x,hh+.011,z,w*.72,.014,d*.7,'panel');
  for(let k=-1;k<=1;k++)box(x+k*w*.19,hh+.020,z,.10,.014,d*.62,'dark');
  if(fixture?.kind==='bulkhead'){
   // Modular buttresses and a continuous lintel make this read as architecture.
   for(const side of [-1,1])for(let j=-w/2+.45;j<w/2;j+=1.6){box(x+j,hh*.5,z+side*(d/2+.035),.14,hh*.90,.066,'dark');box(x+j,hh*.75,z+side*(d/2+.08),.17,.10,.04,'warm');}
  }else if(fixture?.kind==='solar'){
   for(let j=-2;j<=2;j++)box(x+j*w*.17,hh+.055,z,w*.14,.07,d*.84,'dark');
   box(x,hh+.1,z,w*.90,.05,.13,'trim');
  }else if(fixture?.kind==='generator'){
   for(const side of [-1,1])for(let j=0;j<4;j++)box(x-w*.32+j*w*.21,hh*.47,z+side*(d/2+.018),.13,hh*.55,.03,'black');
   box(x,hh+.075,z,w*.68,.13,d*.52,'dark');
  }else if(fixture?.kind==='terminal'){
   const canvas=document.createElement('canvas');canvas.width=384;canvas.height=160;const c=canvas.getContext('2d')!;
   c.fillStyle='#172e36';c.fillRect(0,0,384,160);c.fillStyle='#b9f5e8';c.font='bold 26px monospace';c.fillText('RELAY / NETWORK',15,38);c.strokeStyle='#78d8ca';c.lineWidth=3;c.beginPath();
   for(let j=0;j<13;j++){const px=20+j*28,py=95+Math.sin(j*1.9)*22;j===0?c.moveTo(px,py):c.lineTo(px,py);}c.stroke();c.fillStyle='#eab76b';c.fillRect(16,130,240,9);
   const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;decals.push(t);const panel=new THREE.Mesh(new THREE.PlaneGeometry(w*.66,hh*.35),new THREE.MeshBasicMaterial({map:t}));panel.position.set(x,hh*.58,z+d/2+.020);root.add(panel);
  }else if(fixture?.kind==='cargo'){
   for(const side of [-1,1])for(let j=-1;j<=1;j++)box(x+j*w*.28,hh*.5,z+side*(d/2+.025),.16,hh*.9,.05,'dark');
  }else if(fixture?.kind==='reactor'){
   for(const y of [.48,hh*.48,hh*.88])for(const side of [-1,1]){box(x+side*(w/2+.02),y,z,.04,.14,d*.91,'trim');box(x,y,z+side*(d/2+.02),w*.91,.14,.04,'trim');}
  }

 }
 // Floor markings never add physical obstacles.
 for(const side of [-1,1]){
  for(let z=-h+3;z<=h-3;z+=3)box(side*3.3,.002,z,.10,.008,1.4,'warm');
  box(side*(h-1.4),.002,0,.12,.008,size-2,'trim');box(0,.002,side*(h-1.4),size-2,.008,.12,'trim');
 }
 const pad=new THREE.Mesh(new THREE.RingGeometry(1.12,1.22,40),material.trim);pad.rotation.x=-Math.PI/2;pad.position.set(map.trainingSpawn.x,.013,map.trainingSpawn.z);root.add(pad);
 if(map.id==='hangar'){
  // Overhead freight gantry and ceiling trusses, beyond jumping height.
  for(const z of [-16,-8,0,8,16]){box(0,6.5,z,size+1,.42,.52,'dark');box(0,6.23,z,size,.10,.13,'panel');box(0,6.16,z,8,.035,.10,'trim');}
  for(const x of [-14,14])box(x,6.8,0,.65,.45,size,'wall');
  box(0,7.1,0,size,.22,size,'wall');
  for(const x of [-10,10])for(const z of [-12,0,12]){box(x,6.94,z,5,.10,1.8,'dark');box(x,6.87,z,4.6,.06,1.45,'trim');}
 }else{
  // Decorative relay antenna above the central reactor; outside accessible height.
  box(0,4.55,0,2.8,.7,2.8,'dark');box(0,5.6,0,.18,2.2,.18,'panel');box(0,6.6,0,2.6,.12,.2,'warm');
  const tower=new THREE.Mesh(new THREE.CylinderGeometry(.8,1.25,1.65,12),material.panel);tower.position.set(0,5.2,0);root.add(tower);
  for(const side of [-1,1]){for(const z of [-9,9]){box(side*14.7,4.25,z,4.7,.31,.8,'dark');box(side*14.7,4.05,z,3.8,.06,.22,'warm');}box(side*10,.003,0,.095,.012,h*2-3,'trim');}
  for(const s of [-1,1])for(let j=0;j<6;j++){const x=s*(25+j%2*6),z=-24+j*10;box(x,2+j%3,z,4+j%2,4+j%3*2,5,'wall');}
  const planet=new THREE.Mesh(new THREE.SphereGeometry(6,20,14),new THREE.MeshBasicMaterial({color:0xffc389}));planet.position.set(-37,30,-55);root.add(planet);
 }
 const matrix=new THREE.Matrix4(),q=new THREE.Quaternion();
 for(const [key,list] of Object.entries(batches) as [M,Block[]][]){
  if(!list.length)continue;const mesh=new THREE.InstancedMesh(cube,material[key],list.length);
  for(const [i,b] of list.entries()){matrix.compose(new THREE.Vector3(b.x,b.y,b.z),q,new THREE.Vector3(b.w,b.h,b.d));mesh.setMatrixAt(i,matrix);}
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);
 }
 const vendorRoot=new THREE.Group();root.add(vendorRoot);let disposed=false,loaded=0;root.userData.vendorProps=0;
 const prop=async(path:Parameters<typeof fittedModel>[0],size:number,x:number,y:number,z:number,axis:'x'|'y'|'z'='y',yaw=0)=>{
  try{const model=await fittedModel(path,size,axis,yaw);if(disposed)return;model.position.set(x,y,z);vendorRoot.add(model);root.userData.vendorProps=++loaded;}catch{/* Original map geometry remains playable. */}
 };
 // Set dressing sits on high inaccessible cover or outside arena bounds.
 if(map.id==='hangar'){
  void prop('kenney/cargo-craft.glb',3.4,-8,3.24,-6,'z',Math.PI/2);
  void prop('kenney/barrel.glb',.65,8,3.24,-6);
  void prop('kenney/barrel.glb',.65,8.65,3.24,-6);
  void prop('kenney/generator.glb',.85,-8,2.54,7);
  void prop('quaternius/roof-vent.glb',.7,0,2.54,-13);
 }else{
  void prop('kenney/satellite-dish.glb',1.9,0,4.24,0);
  void prop('quaternius/solar-panel.glb',2.8,-18,2.49,0,'x');
  void prop('quaternius/solar-panel.glb',2.8,18,2.49,0,'x',Math.PI);
  void prop('kenney/generator.glb',.9,9,2.49,-16);
  void prop('kenney/barrel.glb',.6,-11,2.25,16);
  root.userData.relayFixtures=RELAY_FIXTURES.length;
 }
 root.updateMatrixWorld(true);
 return {root,blockers,dispose(){disposed=true;root.remove(vendorRoot);scene.remove(root);const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();root.traverse(o=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m);}});for(const g of geos)g.dispose();for(const m of mats)m.dispose();floorMap.dispose();for(const t of decals)t.dispose();}};
}
