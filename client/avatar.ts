import * as THREE from 'three';
import {operatorProfile} from '../shared/operators.ts';
import type {OperatorId} from '../shared/operators.ts';
import {weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
import type {Team} from '../shared/matches.ts';
import { fittedModel } from './vendor.ts';
// Shared geometries and materials; limbs are articulated per-player.
const palettes=new Map<OperatorId,{armor:THREE.MeshStandardMaterial;suit:THREE.MeshStandardMaterial;plates:THREE.MeshStandardMaterial;visor:THREE.MeshBasicMaterial}>();
function palette(id:OperatorId){let p=palettes.get(id);if(!p){const c=operatorProfile(id);p={armor:new THREE.MeshStandardMaterial({color:c.armor,metalness:.3,roughness:.65}),suit:new THREE.MeshStandardMaterial({color:c.suit,roughness:.8}),plates:new THREE.MeshStandardMaterial({color:c.plates,metalness:.32,roughness:.6}),visor:new THREE.MeshBasicMaterial({color:c.visor})};palettes.set(id,p);}return p;}
const cube=new THREE.BoxGeometry(1,1,1),helmet=new THREE.SphereGeometry(.245,10,8);
function part(parent:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material,geo:THREE.BufferGeometry=cube){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
export class Avatar{
 readonly group=new THREE.Group();private arms:THREE.Object3D[]=[];private legs:THREE.Object3D[]=[];private phase=0;private stride=0;private rechargePose=0;private flashTime=0;private flash:THREE.Mesh;private indicator:THREE.Mesh;private equipment=new THREE.Group();private shown:THREE.Group|undefined;private equipmentId:WeaponId|undefined;private fallbackWeapon=new THREE.Group();
 constructor(id:OperatorId='vanguard'){
  const identity=operatorProfile(id),{armor,suit,plates,visor}=palette(id);const g=this.group;g.userData.operator=id;g.name=identity.name;
  part(g,0,1.08,0,.55,.60,.33,suit);part(g,0,1.19,-.045,.57,.35,.33,armor);part(g,0,1.40,.02,.48,.12,.32,plates);part(g,0,.82,0,.47,.16,.30,plates);
  part(g,0,1.55,0,1,1,1,plates,helmet);part(g,0,1.56,-.213,.32,.12,.08,suit);part(g,0,1.56,-.26,.29,.07,.025,visor);
  part(g,0,1.14,.22,.36,.47,.16,suit);part(g,0,1.16,.31,.19,.25,.035,visor);
  for(const s of [-1,1]){
   const arm=new THREE.Group();arm.position.set(s*.32,1.31,0);g.add(arm);this.arms.push(arm);
   part(arm,0,0,0,.24,.24,.29,armor);part(arm,0,-.18,0,.17,.31,.20,suit);part(arm,0,-.35,-.03,.19,.22,.20,plates);
   const leg=new THREE.Group();leg.position.set(s*.15,.77,0);g.add(leg);this.legs.push(leg);
   part(leg,0,-.16,0,.25,.37,.27,suit);part(leg,0,-.39,-.025,.26,.16,.27,armor);part(leg,0,-.53,0,.21,.26,.24,plates);part(leg,0,-.69,-.045,.25,.15,.36,suit);
  }
  // Original low-poly variations in silhouette and gear; same shared collision shape.
  if(id==='scout'){
   part(g,0,1.58,.015,.43,.43,.44,suit);part(g,0,1.60,-.245,.31,.085,.036,visor);
   part(g,.15,1.76,.02,.055,.17,.065,plates);part(g,-.17,1.34,.22,.15,.28,.12,armor);
   part(g,0,.94,.20,.31,.20,.12,plates);
  }else if(id==='engineer'){
   part(g,0,1.14,.33,.52,.52,.23,armor);for(const x of [-.19,.19])part(g,x,1.18,.46,.12,.35,.055,visor);
   for(const arm of this.arms)part(arm,0,.04,.03,.28,.27,.31,plates);
   part(g,0,1.59,-.19,.36,.12,.12,plates);part(g,0,1.59,-.26,.28,.065,.025,visor);
   part(g,0,.83,.01,.53,.18,.36,armor);
  }else if(id==='specter'){
   part(g,0,1.59,.01,.44,.43,.43,suit);part(g,0,1.60,-.25,.10,.20,.03,plates);
   for(const x of [-.105,.105]){const blade=part(g,x,1.60,-.27,.12,.045,.027,visor);blade.rotation.z=x<0?.22:-.22;}
   for(const arm of this.arms){const pad=part(arm,0,.05,.025,.27,.19,.30,armor);pad.rotation.z=.18;}
   part(g,0,1.15,.26,.31,.44,.15,plates);
  }
  // Small original armor detailing keeps silhouette readable without extra textures.
  part(g,0,1.23,-.231,.28,.09,.035,plates);
  for(const x of [-.16,.16])part(g,x,1.27,-.245,.045,.045,.027,visor);
  for(const x of [-.21,.21])part(g,x,.82,-.14,.09,.12,.055,armor);
  const fallback=g.children.slice();
  this.equipment.position.set(.26,1.16,-.36);g.add(this.equipment);this.equipment.add(this.fallbackWeapon);part(this.fallbackWeapon,0,0,0,.16,.17,.55,suit);part(this.fallbackWeapon,0,.07,-.03,.18,.10,.35,plates);part(this.fallbackWeapon,0,-.01,-.29,.10,.10,.13,visor);
  this.flash=part(g,.26,1.15,-.77,.19,.19,.19,visor);this.flash.visible=false;
  this.indicator=new THREE.Mesh(new THREE.RingGeometry(.48,.58,16),new THREE.MeshBasicMaterial({color:0x6de6e8,side:THREE.DoubleSide}));this.indicator.rotation.x=-Math.PI/2;this.indicator.position.y=.035;this.indicator.visible=false;g.add(this.indicator);
  if(id==='vanguard')void fittedModel('kenney/astronaut.glb',1.76,'y',Math.PI).then(model=>{
   const legs=['legLeft','legRight'].map(n=>model.getObjectByName(n)),arms=['armLeft','armRight'].map(n=>model.getObjectByName(n));
   if(legs.some(n=>!n)||arms.some(n=>!n))throw Error('Astronaut limb nodes missing');
   g.add(model);for(const node of fallback)node.visible=false;
   this.legs=legs as THREE.Object3D[];this.arms=arms as THREE.Object3D[];g.userData.vendor=true;
  }).catch(()=>{});
 }
 setEquipment(id:WeaponId){if(this.equipmentId===id)return;this.equipmentId=id;this.group.userData.weapon=id;if(this.shown){this.equipment.remove(this.shown);this.shown=undefined;}this.fallbackWeapon.visible=true;const p=weaponProfile(id);void fittedModel(p.asset as Parameters<typeof fittedModel>[0],p.scale*.78,'z',Math.PI/2).then(model=>{if(this.equipmentId!==id)return;model.position.set(0,-.08,-.03);this.equipment.add(model);this.shown=model;this.fallbackWeapon.visible=false;}).catch(()=>{});}
 setTeam(team:Team){this.indicator.visible=team!=='none';(this.indicator.material as THREE.MeshBasicMaterial).color.setHex(team==='amber'?0xffbd68:0x73e2f0);}
 fire(){this.flashTime=.08;}
 animate(dt:number,speed:number,grounded:boolean,pitch:number,recharging=false){
  this.stride=THREE.MathUtils.lerp(this.stride,Math.min(1,speed/5),Math.min(1,dt*10));this.phase+=dt*(4+speed*.8);
  this.rechargePose=THREE.MathUtils.lerp(this.rechargePose,recharging?1:0,Math.min(1,dt*9));
  const swing=grounded?Math.sin(this.phase)*this.stride*.52:.24;
  const idle=Math.sin(this.phase*.48)*.035*(1-this.stride);
  this.legs[0].rotation.x=swing;this.legs[1].rotation.x=grounded?-swing:-.12;
  this.arms[0].rotation.x=-.72+pitch*.45-swing*.12+this.rechargePose*.24+idle;this.arms[1].rotation.x=-1.0+pitch*.45+swing*.12-this.rechargePose*.25+idle;
  this.equipment.rotation.x=-pitch*.35+this.rechargePose*.26;this.equipment.position.y=1.16+idle-this.rechargePose*.14;
  this.equipment.position.z=-.36+this.rechargePose*.08;

  this.flashTime=Math.max(0,this.flashTime-dt);this.flash.visible=this.flashTime>0;
 }
}
