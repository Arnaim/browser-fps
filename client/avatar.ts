import * as THREE from 'three';
import {operatorProfile,classProfile} from '../shared/operators.ts';
import type {OperatorId} from '../shared/operators.ts';
import {weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
import type {Team} from '../shared/matches.ts';
import { createDeviceArt } from './device-art.ts';
import type { DeviceArt } from './device-art.ts';
import { HumanRig } from './human-rig.ts';
import {weaponFeedback} from './weapon-feedback.ts';
import {flashGeometry} from './effects.ts';

export class Avatar{
 readonly group=new THREE.Group();readonly rig:HumanRig;
 private operator:OperatorId;private rechargePose=0;private flashTime=0;private recoil=0;
 private flash:THREE.Mesh;private indicator:THREE.Mesh;private equipment=new THREE.Group();
 private shown:DeviceArt|undefined;private anchors:{primary:THREE.Vector3;support:THREE.Vector3}|undefined;private equipmentId:WeaponId|undefined;
 private alive=true;private disposed=false;
 constructor(id:OperatorId='vanguard'){
  this.operator=id;const g=this.group;g.userData.operator=id;g.userData.human=true;g.userData.pose='idle';g.name=operatorProfile(id).name;
  this.rig=new HumanRig(id);g.add(this.rig.body);this.rig.torso.add(this.equipment);
  this.flash=new THREE.Mesh(flashGeometry(),new THREE.MeshBasicMaterial({color:0xffe2a0,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide}));
  this.flash.position.z=-.48;this.flash.visible=false;this.equipment.add(this.flash);
  this.indicator=new THREE.Mesh(new THREE.RingGeometry(.48,.53,24),new THREE.MeshBasicMaterial({color:0x6de6e8,side:THREE.DoubleSide,transparent:true,opacity:.78,depthWrite:false}));
  this.indicator.rotation.x=-Math.PI/2;this.indicator.position.y=.025;this.indicator.visible=false;g.add(this.indicator);
  this.setEquipment('pulse');this.animate(0,0,true,0);
 }
 setEquipment(id:WeaponId){
  if(this.equipmentId===id||this.disposed)return;this.equipmentId=id;this.group.userData.weapon=id;
  if(this.shown)this.equipment.remove(this.shown.group);
  this.shown=createDeviceArt(id);this.anchors={primary:this.shown.primary.clone().multiplyScalar(.78),support:this.shown.support.clone().multiplyScalar(.78)};this.shown.group.scale.setScalar(.78);this.equipment.add(this.shown.group);
  this.flash.position.copy(this.shown.tip).multiplyScalar(.78);this.flash.geometry.dispose();this.flash.geometry=flashGeometry(id);(this.flash.material as THREE.MeshBasicMaterial).color.setHex(weaponProfile(id).color);this.flashTime=0;this.flash.visible=false;this.group.userData.equipmentArt='tactical-device';
 }
 setTeam(team:Team){this.indicator.visible=team!=='none';(this.indicator.material as THREE.MeshBasicMaterial).color.setHex(team==='amber'?0xffbd68:0x73e2f0);}
 setAlive(alive:boolean){if(this.alive!==alive){this.alive=alive;this.flashTime=0;this.recoil=0;}this.group.visible=alive;}
 fire(){if(!this.alive)return;const f=weaponFeedback(this.equipmentId);this.flashTime=f.duration;this.recoil=Math.min(1,this.recoil+f.recoil*12);}
 animate(dt:number,speed:number,grounded:boolean,pitch:number,recharging=false,moveX=0,moveZ=-1,reduced=false){
  const t=THREE.MathUtils.clamp(dt,0,.12);
  this.rechargePose=THREE.MathUtils.lerp(this.rechargePose,recharging?1:0,Math.min(1,t*9));
  const fx=weaponFeedback(this.equipmentId);this.recoil=Math.max(0,this.recoil-t*fx.recovery*.5*classProfile(this.operator).recoilRecovery);
  this.rig.pose(t,speed,grounded,pitch,this.rechargePose,moveX,moveZ,false);
  const p=weaponProfile(this.equipmentId??'pulse');
  const hold=this.rig.aimArms(pitch,this.rechargePose,p.scale,p.slot==='secondary',this.recoil,this.anchors);
  this.equipment.position.copy(hold.center);this.equipment.quaternion.copy(hold.rotation);
  this.flashTime=Math.max(0,this.flashTime-t);this.flash.visible=this.alive&&this.flashTime>0&&!reduced;const fade=this.flashTime/fx.duration;(this.flash.material as THREE.MeshBasicMaterial).opacity=.88*fade;this.flash.scale.set(fx.flashX*(.65+.6*fade),fx.flashY*(.65+.6*fade),1);
  this.group.userData.pose=!grounded?'airborne':recharging?'reload':speed>.35?'moving':'idle';
 }
 dispose(){
  this.disposed=true;this.shown=undefined;
  // Rig and device geometry/materials are shared caches, so do not
  // dispose them when a single remote player disconnects.
  this.flash.geometry.dispose();(this.flash.material as THREE.Material).dispose();
  this.indicator.geometry.dispose();(this.indicator.material as THREE.Material).dispose();
  this.group.clear();
 }
}
