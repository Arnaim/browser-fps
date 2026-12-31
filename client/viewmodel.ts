import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {operatorProfile,classProfile} from '../shared/operators.ts';
import type {OperatorId} from '../shared/operators.ts';
import {COSMETICS} from '../shared/progression.ts';
import type {CosmeticId} from '../shared/progression.ts';
import {weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
import {createDeviceArt,visualReload} from './device-art.ts';
import {flashGeometry} from './effects.ts';
import {weaponFeedback} from './weapon-feedback.ts';
import type {DeviceArt} from './device-art.ts';

const rounded=new RoundedBoxGeometry(1,1,1,1,.13),round=new THREE.SphereGeometry(.5,12,8);
const down=new THREE.Vector3(0,-1,0);
type Arm={sleeve:THREE.Group;hand:THREE.Group;side:number};
function piece(parent:THREE.Object3D,geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number){
 const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
}
export class ViewModel{
 readonly scene=new THREE.Scene();readonly camera=new THREE.PerspectiveCamera(65,1,.02,10);
 readonly gun=new THREE.Group();readonly flash:THREE.Mesh;
 private held=new THREE.Group();private arms:Arm[]=[];private devices=new Map<WeaponId,DeviceArt>();private weapon:WeaponId='pulse';private art:DeviceArt;
 private gloveMat=new THREE.MeshStandardMaterial({color:0x303a33,roughness:.94});
 private sleeveMat=new THREE.MeshStandardMaterial({color:0x505b4b,roughness:.96});
 private trimMat=new THREE.MeshStandardMaterial({color:0x9aa9b5,roughness:.87});
 private padMat=new THREE.MeshStandardMaterial({color:0x484e46,roughness:.91});
 private operator:OperatorId='vanguard';private recoil=0;private kick=0;private flashTime=0;private phase=0;private switchTime=0;private aiming=0;private run=0;private motion=0;private shownRecoil=0;private shownKick=0;
 constructor(){
  this.gun.add(this.held);this.scene.add(this.gun,new THREE.HemisphereLight(0xf0f0e6,0x777a70,1.95));
  const light=new THREE.DirectionalLight(0xffedda,1.65);light.position.set(-2,3,1);this.scene.add(light);
  for(const side of [-1,1]){
   const sleeve=new THREE.Group(),hand=new THREE.Group();this.gun.add(sleeve,hand);
   // Rounded cloth sleeve and wrist cuff. Segment length is visual-only.
   piece(sleeve,rounded,this.sleeveMat,0,-.50,0,.142,1,.147);
   piece(sleeve,rounded,this.padMat,0,-.08,0,.143,.14,.15);
   piece(sleeve,rounded,this.trimMat,0,-.20,0,.146,.035,.155);
   piece(sleeve,rounded,this.padMat,0,-.34,.060,.103,.19,.036);
   // Gloved palm, individual rounded finger silhouettes and knuckle panel.
   piece(hand,rounded,this.gloveMat,0,0,0,.103,.078,.123);
   piece(hand,rounded,this.padMat,0,.036,.012,.088,.020,.085);
   for(let i=0;i<4;i++){
    const x=(i-1.5)*.025;
    const finger=piece(hand,round,this.gloveMat,x,-.021,-.058,.026,.059,.064);finger.rotation.x=.29;
    piece(hand,rounded,this.padMat,x,.012,-.053,.022,.019,.035);
   }
   const thumb=piece(hand,round,this.gloveMat,side*.049,-.012,.005,.035,.059,.064);thumb.rotation.z=side*.43;
   this.arms.push({sleeve,hand,side});
  }
  this.flash=new THREE.Mesh(flashGeometry(),new THREE.MeshBasicMaterial({color:0xffe0a5,transparent:true,opacity:.86,depthWrite:false,side:THREE.DoubleSide}));this.flash.visible=false;this.held.add(this.flash);
  this.art=createDeviceArt('pulse');this.devices.set('pulse',this.art);this.held.add(this.art.group);
  this.gun.position.set(.26,-.24,-.64);this.refresh();this.update(0,false,false,false,0,true);
 }
 setOperator(id:OperatorId){this.operator=id;const p=operatorProfile(id);this.sleeveMat.color.setHex(p.suit);this.gloveMat.color.setHex(p.armor).multiplyScalar(.60);if(typeof document!=='undefined')document.documentElement.dataset.operator=id;}
 setCosmetic(id:CosmeticId){this.trimMat.color.setHex(COSMETICS[id].color);}
 private refresh(){
  this.flash.position.copy(this.art.tip);this.flash.geometry.dispose();this.flash.geometry=flashGeometry(this.weapon);
  (this.flash.material as THREE.MeshBasicMaterial).color.setHex(weaponProfile(this.weapon).color);
  this.flash.visible=false;
  if(typeof document!=='undefined'){const d=document.documentElement.dataset;d.weapon=this.weapon;d.weaponArt='tactical-ready';d.vendorWeapon='original';d.weaponFeedback=this.weapon;}
 }
 setWeapon(id:WeaponId){
  if(this.weapon===id)return;this.held.remove(this.art.group);
  let next=this.devices.get(id);if(!next){next=createDeviceArt(id);this.devices.set(id,next);}
  this.art=next;this.weapon=id;this.held.add(this.art.group);this.art.cell.position.copy(this.art.cellHome);this.switchTime=this.operator==='specter'?.17:.25;this.recoil=0;this.kick=0;this.shownRecoil=0;this.shownKick=0;this.flashTime=0;this.refresh();
 }
 resize(aspect:number){this.camera.aspect=aspect;this.camera.updateProjectionMatrix();}
 fire(){const f=weaponFeedback(this.weapon);this.recoil=Math.min(.14,this.recoil+f.recoil);this.kick=Math.min(.15,this.kick+f.kick);this.flashTime=f.duration;this.flash.visible=true;}
 private positionArm(a:Arm,anchor:THREE.Vector3,rotate:number){
  // Anchors are derived from rendered artwork, not input/gameplay.
  const wrist=anchor.clone().add(new THREE.Vector3(a.side*.018,-.024,.035));
  const outside=new THREE.Vector3(a.side<0?-.40:.33,-.40,.27);
  const delta=outside.clone().sub(wrist),length=Math.max(.001,delta.length());
  a.sleeve.position.copy(wrist);a.sleeve.quaternion.setFromUnitVectors(down,delta.normalize());a.sleeve.scale.set(1,length,1);
  a.hand.position.copy(anchor);a.hand.rotation.set(rotate,0,a.side*.23);
 }
 update(dt:number,moving:boolean,sprint:boolean,aim:boolean,reload:number,alive:boolean,reduced=false){
  const t=THREE.MathUtils.clamp(dt,0,.12),p=weaponProfile(this.weapon);
  this.gun.visible=alive;
  const fx=weaponFeedback(this.weapon),cls=classProfile(this.operator);this.recoil*=Math.exp(-t*fx.recovery*cls.recoilRecovery);this.kick*=Math.exp(-t*(fx.recovery-.8)*cls.recoilRecovery);this.flashTime=Math.max(0,this.flashTime-t);this.flash.visible=alive&&this.flashTime>0&&!reduced;const fade=this.flashTime/fx.duration;
  (this.flash.material as THREE.MeshBasicMaterial).opacity=.88*fade;const size=.65+.6*fade;this.flash.scale.set(fx.flashX*size,fx.flashY*size,1);this.flash.rotation.z=this.weapon==='arc'?0:this.phase*.7;
  this.aiming=THREE.MathUtils.lerp(this.aiming,aim?1:0,Math.min(1,t*15));
  this.run=THREE.MathUtils.lerp(this.run,sprint?1:0,1-Math.exp(-t*10));
  this.motion=THREE.MathUtils.lerp(this.motion,moving&&!reduced?1:0,1-Math.exp(-t*12));this.phase+=t*(9+4*this.run);
  const motionScale=reduced?.25:1;this.shownRecoil=THREE.MathUtils.lerp(this.shownRecoil,this.recoil*motionScale,1-Math.exp(-t*38));this.shownKick=THREE.MathUtils.lerp(this.shownKick,this.kick*motionScale,1-Math.exp(-t*36));
  this.switchTime=Math.max(0,this.switchTime-t);
  const change=this.switchTime/(this.operator==='specter'?.17:.25),progress=reload>0?THREE.MathUtils.clamp(1-reload/(p.reload*cls.reloadMultiplier),0,1):0;
  const pose=visualReload(progress),lower=reload>0?pose.lower:0,transfer=reload>0?pose.module:0;
  const bob=reduced?0:.0015+this.motion*(.004+.007*this.run),small=p.slot==='secondary';
  const x=THREE.MathUtils.lerp(small?.23:.27,0,this.aiming)+Math.sin(this.phase)*bob;
  const y=THREE.MathUtils.lerp(small?-.22:-.24,-.145,this.aiming)+(.5-.5*Math.cos(this.phase*2))*bob-.085*this.run*(reduced?.4:1)-.21*change-.095*lower;
  const z=(small?-.65:-.68)+this.shownRecoil;
  this.gun.position.set(x,y,z);this.gun.rotation.set(-this.shownKick-.12*this.run*motionScale-.22*change,-.075*this.run*motionScale,.013*Math.sin(this.phase)*this.motion-.08*this.run*motionScale);
  // Separate device and hands: visible fictional module transfer, tilt and
  // return to idle. Timing follows the existing authoritative reload value.
  this.held.rotation.set(-lower*.21,lower*.16,-lower*.24);
  this.art.cell.position.copy(this.art.cellHome).add(new THREE.Vector3(-.065*transfer,-.14*transfer,.055*transfer));this.art.cell.rotation.z=transfer*.25;
  this.held.updateMatrix();
  const right=this.art.primary.clone().applyMatrix4(this.held.matrix);
  const left=this.art.support.clone().lerp(this.art.cell.position.clone().add(new THREE.Vector3(-.045,-.015,.025)),reload>0?pose.reach:0).applyMatrix4(this.held.matrix);
  this.positionArm(this.arms[0],left,-.12+lower*.18);this.positionArm(this.arms[1],right,.13+lower*.12);
  if(typeof document!=='undefined')document.documentElement.dataset.weaponPose=!alive?'hidden':reload>0?'reload':change>0?'switch':sprint?'sprint':aim?'aim':'idle';
 }
}
