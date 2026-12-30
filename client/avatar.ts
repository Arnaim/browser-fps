import * as THREE from 'three';
import {operatorProfile} from '../shared/operators.ts';
import type {OperatorId} from '../shared/operators.ts';
import {weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
import type {Team} from '../shared/matches.ts';
import { fittedModel } from './vendor.ts';
import { HumanRig } from './human-rig.ts';

const fallbackGeometry=new THREE.BoxGeometry(1,1,1);
const fallbackMaterial=new THREE.MeshStandardMaterial({color:0x3e4645,roughness:.79});
export class Avatar{
 readonly group=new THREE.Group();readonly rig:HumanRig;
 private rechargePose=0;private flashTime=0;private recoil=0;
 private flash:THREE.Mesh;private indicator:THREE.Mesh;private equipment=new THREE.Group();
 private shown:THREE.Group|undefined;private equipmentId:WeaponId|undefined;private fallbackWeapon=new THREE.Group();
 private alive=true;private disposed=false;
 constructor(id:OperatorId='vanguard'){
  const g=this.group;g.userData.operator=id;g.userData.human=true;g.userData.pose='idle';g.name=operatorProfile(id).name;
  this.rig=new HumanRig(id);g.add(this.rig.body);this.rig.torso.add(this.equipment);this.equipment.add(this.fallbackWeapon);
  for(const [x,y,z,w,h,d] of [[0,0,0,.12,.12,.48],[0,.06,-.04,.10,.07,.31],[0,-.082,.06,.09,.13,.10]]){
   const mesh=new THREE.Mesh(fallbackGeometry,fallbackMaterial);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);this.fallbackWeapon.add(mesh);
  }
  this.flash=new THREE.Mesh(new THREE.SphereGeometry(.065,8,6),new THREE.MeshBasicMaterial({color:0xffe2a0,transparent:true,opacity:.9}));
  this.flash.position.z=-.48;this.flash.visible=false;this.equipment.add(this.flash);
  this.indicator=new THREE.Mesh(new THREE.RingGeometry(.48,.53,24),new THREE.MeshBasicMaterial({color:0x6de6e8,side:THREE.DoubleSide,transparent:true,opacity:.78,depthWrite:false}));
  this.indicator.rotation.x=-Math.PI/2;this.indicator.position.y=.025;this.indicator.visible=false;g.add(this.indicator);
  this.animate(0,0,true,0);
 }
 setEquipment(id:WeaponId){
  if(this.equipmentId===id||this.disposed)return;this.equipmentId=id;this.group.userData.weapon=id;
  if(this.shown){this.equipment.remove(this.shown);this.shown=undefined;}
  this.fallbackWeapon.visible=true;const p=weaponProfile(id);this.flash.position.z=-p.scale*.44;
  void fittedModel(p.asset as Parameters<typeof fittedModel>[0],p.scale*.78,'z',Math.PI/2).then(model=>{
   if(this.disposed||this.equipmentId!==id)return;
   const box=new THREE.Box3().setFromObject(model),center=box.getCenter(new THREE.Vector3());
   // Center fitted visual mesh on the rig's hand anchors.
   model.position.set(0,-center.y,0);this.equipment.add(model);this.shown=model;this.fallbackWeapon.visible=false;
  }).catch(()=>{});
 }
 setTeam(team:Team){this.indicator.visible=team!=='none';(this.indicator.material as THREE.MeshBasicMaterial).color.setHex(team==='amber'?0xffbd68:0x73e2f0);}
 setAlive(alive:boolean){if(this.alive!==alive){this.alive=alive;this.flashTime=0;this.recoil=0;}this.group.visible=alive;}
 fire(){if(!this.alive)return;this.flashTime=.07;this.recoil=Math.min(1,this.recoil+.65);}
 animate(dt:number,speed:number,grounded:boolean,pitch:number,recharging=false,moveX=0,moveZ=-1){
  const t=THREE.MathUtils.clamp(dt,0,.12);
  this.rechargePose=THREE.MathUtils.lerp(this.rechargePose,recharging?1:0,Math.min(1,t*9));
  this.recoil=Math.max(0,this.recoil-t*7.5);
  this.rig.pose(t,speed,grounded,pitch,this.rechargePose,moveX,moveZ);
  const p=weaponProfile(this.equipmentId??'pulse');
  const hold=this.rig.aimArms(pitch,this.rechargePose,p.scale,p.slot==='secondary',this.recoil);
  this.equipment.position.copy(hold.center);this.equipment.quaternion.copy(hold.rotation);
  this.flashTime=Math.max(0,this.flashTime-t);this.flash.visible=this.alive&&this.flashTime>0;
  this.group.userData.pose=!grounded?'airborne':recharging?'reload':speed>.35?'moving':'idle';
 }
 dispose(){
  this.disposed=true;this.shown=undefined;
  // Rig and fitted GLTF geometry/materials are shared caches, so do not
  // dispose them when a single remote player disconnects.
  this.flash.geometry.dispose();(this.flash.material as THREE.Material).dispose();
  this.indicator.geometry.dispose();(this.indicator.material as THREE.Material).dispose();
  this.group.clear();
 }
}
