import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';

// Original fictional energy-device artwork only. These are opaque visual
// housings, not working mechanisms or replicas of actual firearms.
// Geometry uses arbitrary viewmodel-space proportions for visual framing.
type Design={width:number;height:number;length:number;ink:number;form:'compact'|'long'|'heavy'|'scout'|'broad'|'burst'|'side'|'side-fast'};
const designs:Readonly<Record<WeaponId,Design>>={
 pulse:{width:.18,height:.16,length:1,ink:0x777d72,form:'long'},
 spark:{width:.19,height:.18,length:.90,ink:0x555d58,form:'compact'},
 ion:{width:.27,height:.24,length:1,ink:0x85817a,form:'heavy'},
 arc:{width:.16,height:.16,length:1,ink:0x6e7b80,form:'scout'},
 flare:{width:.28,height:.22,length:.93,ink:0x8a7863,form:'broad'},
 prism:{width:.21,height:.18,length:1,ink:0x72766e,form:'burst'},
 glint:{width:.15,height:.19,length:.86,ink:0x90918a,form:'side'},
 echo:{width:.17,height:.18,length:.95,ink:0x676e6c,form:'side-fast'}
};
const shellMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.10});
const coatedMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0});
const dark=0x303632,edge=0x92968e,rubber=0x424742,detail=0x59615c,indicator=0xbaa36f;
type Layer='shell'|'coated';
type Component={x:number;y:number;z:number;w:number;h:number;d:number;ink:number;kind:'box'|'round'|'ellipsoid';layer:Layer;tilt:number};
type Template={body:ReadonlyArray<{geometry:THREE.BufferGeometry;material:THREE.Material}>;cell:ReadonlyArray<{geometry:THREE.BufferGeometry;material:THREE.Material}>;cellAt:THREE.Vector3;primary:THREE.Vector3;support:THREE.Vector3;tip:THREE.Vector3;length:number};
const cache=new Map<WeaponId,Template>();
function merge(parts:Component[]){
 const result:{geometry:THREE.BufferGeometry;material:THREE.Material}[]=[];
 for(const layer of ['shell','coated'] as const){
  const geos=parts.filter(b=>b.layer===layer).map(b=>{
   let g:THREE.BufferGeometry=b.kind==='ellipsoid'?new THREE.SphereGeometry(.5,10,7):b.kind==='round'?new RoundedBoxGeometry(1,1,1,1,.10):new THREE.BoxGeometry(1,1,1);
   if(g.index){const old=g;g=old.toNonIndexed();old.dispose();}
   g.scale(b.w,b.h,b.d);if(b.tilt)g.rotateX(b.tilt);g.translate(b.x,b.y,b.z);
   const color=new THREE.Color(b.ink),n=g.getAttribute('position').count,colors=new Float32Array(n*3);
   // A restrained baked edge tint gives the small silhouette depth.
   const normals=g.getAttribute('normal');
   for(let i=0;i<n;i++){const light=.93+.07*Math.max(0,normals.getY(i));colors[i*3]=color.r*light;colors[i*3+1]=color.g*light;colors[i*3+2]=color.b*light;}
   g.setAttribute('color',new THREE.BufferAttribute(colors,3));for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='color')g.deleteAttribute(k);return g;
  });
  if(!geos.length)continue;const g=mergeGeometries(geos);for(const p of geos)p.dispose();if(!g)throw Error('device merge failed');g.computeBoundingBox();g.computeBoundingSphere();result.push({geometry:g,material:layer==='shell'?shellMat:coatedMat});
 }
 return result;
}
function template(id:WeaponId):Template{
 const existing=cache.get(id);if(existing)return existing;
 const d=designs[id],profile=weaponProfile(id),side=profile.slot==='secondary',l=profile.scale*d.length,w=d.width,h=d.height;
 const parts:Component[]=[],cellParts:Component[]=[];
 function part(x:number,y:number,z:number,ww:number,hh:number,dd:number,ink:number,layer:Layer='shell',kind:Component['kind']='round',tilt=0){parts.push({x,y,z,w:ww,h:hh,d:dd,ink,kind,layer,tilt});}
 // Continuous rounded exterior, with differentiated silhouette and a
 // restrained neutral finish. No internal or functional construction.
 part(0,0,.04*l,w,h,l*.59,d.ink);
 part(0,h*.35,-.025*l,w*.86,h*.43,l*.62,edge);
 part(0,-h*.30,.015*l,w*.91,h*.41,l*.58,dark,'coated');
 const noseZ=-l*.34;
 if(d.form==='heavy'||d.form==='broad'){
  part(0,.005,noseZ,w*1.05,h*.92,l*.29,d.ink);
  part(0,.012,-l*.47,w*.72,h*.68,l*.065,dark,'coated');
  for(const s of [-1,1])part(s*w*.43,.016,noseZ,w*.13,h*.58,l*.24,detail);
 }else if(d.form==='compact'||d.form==='side-fast'){
  part(0,.01,noseZ,w*.83,h*.83,l*.32,dark,'coated');
  part(0,.012,-l*.48,w*.62,h*.54,l*.05,edge);
 }else{
  part(0,.015,noseZ,w*.70,h*.70,l*.32,d.ink);
  part(0,.015,-l*.48,w*.51,h*.50,l*.045,dark,'coated');
 }
 // Distinct back housings and simple cosmetic viewing ridge.
 if(!side){
  part(0,-.012,l*.37,w*.73,h*.68,l*.23,dark,'coated');
  part(0,.025,l*.47,w*.85,h*.75,l*.053,rubber,'coated');
 }else part(0,-.006,l*.34,w*.84,h*.74,l*.23,dark,'coated');
 part(0,-h*.63,l*.22,w*.65,.16,l*.15,rubber,'coated','round',-.12);
 for(const s of [-1,1]){
  part(s*w*.495,.013,-l*.045,.012,h*.54,l*.32,detail);
  for(let n=0;n<5;n++)part(s*w*.50,.018,-l*.17+n*l*.061,.016,h*.25,.012,dark,'coated','box');
  part(s*w*.505,.039,l*.08,.013,.026,.045,indicator,'shell','box');
  part(s*w*.495,-.038,l*.12,.011,.022,.086,edge,'shell','box');
 }
 // Cosmetic silhouettes distinguish all eight entries in the armory.
 if(d.form==='scout'){
  part(0,h*.74,-l*.09,w*.56,h*.31,l*.27,dark,'coated');
  part(0,h*.80,-l*.09,w*.36,h*.17,l*.23,detail);
 }else if(d.form==='burst'){
  part(0,h*.65,-l*.045,w*.86,h*.21,l*.38,detail);
  for(const s of [-1,1])part(s*w*.32,h*.76,-l*.10,w*.16,.023,l*.24,edge);
 }else if(d.form==='heavy'){
  part(0,h*.62,-l*.04,w*.80,h*.29,l*.30,detail);
  part(0,h*.79,-l*.04,w*.52,.026,l*.19,indicator);
 }else{
  part(0,h*.59,l*.12,w*.50,.036,l*.11,dark,'coated');
  part(0,h*.64,-l*.25,w*.35,.035,l*.055,detail);
 }
 // Fictional replaceable power module, animated independently for visual
 // feedback. Its movement never alters game timing or ammunition.
 const cellAt=new THREE.Vector3(0,-h*.67,-l*.04),cw=w*.64,ch=side?.092:.128,cd=l*.17;
 cellParts.push({x:0,y:0,z:0,w:cw,h:ch,d:cd,ink:rubber,kind:'round',layer:'coated',tilt:0});
 cellParts.push({x:0,y:-ch*.38,z:0,w:cw*.94,h:.035,d:cd*.91,ink:d.ink,kind:'round',layer:'shell',tilt:0});
 cellParts.push({x:0,y:.006,z:-cd*.51,w:cw*.62,h:.025,d:.009,ink:indicator,kind:'box',layer:'shell',tilt:0});
 const t={body:merge(parts),cell:merge(cellParts),cellAt,
  primary:new THREE.Vector3(.025,-h*.77,l*.22),
  support:new THREE.Vector3(-w*.22,-h*.44,side?l*.13:-l*.28),
  tip:new THREE.Vector3(0,.015,-l*.515),length:l};
 cache.set(id,t);return t;
}
export type DeviceArt={group:THREE.Group;cell:THREE.Group;cellHome:THREE.Vector3;primary:THREE.Vector3;support:THREE.Vector3;tip:THREE.Vector3;length:number};
export function createDeviceArt(id:WeaponId):DeviceArt{
 const t=template(id),group=new THREE.Group(),cell=new THREE.Group();
 group.name='original-device-'+id;group.userData.visual='tactical-device';cell.name='visual-power-module';
 for(const p of t.body)group.add(new THREE.Mesh(p.geometry,p.material));
 for(const p of t.cell)cell.add(new THREE.Mesh(p.geometry,p.material));
 cell.position.copy(t.cellAt);group.add(cell);
 return {group,cell,cellHome:t.cellAt.clone(),primary:t.primary.clone(),support:t.support.clone(),tip:t.tip.clone(),length:t.length};
}
export function visualReload(progress:number){
 const p=THREE.MathUtils.clamp(progress,0,1),smooth=(n:number)=>{const x=THREE.MathUtils.clamp(n,0,1);return x*x*(3-2*x);};
 return {lower:smooth(p/.20)*(1-smooth((p-.76)/.24)),module:smooth((p-.18)/.20)*(1-smooth((p-.60)/.19)),reach:smooth(p/.20)*(1-smooth((p-.78)/.22))};
}
