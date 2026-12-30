import * as THREE from 'three';
import {operatorProfile} from '../shared/operators.ts';
import type {OperatorId} from '../shared/operators.ts';
import {COSMETICS} from '../shared/progression.ts';
import type {CosmeticId} from '../shared/progression.ts';
import {weaponProfile,WEAPONS} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
import { fittedModel } from './vendor.ts';
export class ViewModel {
 readonly scene=new THREE.Scene();
 readonly camera=new THREE.PerspectiveCamera(65,1,.02,10);
 readonly gun=new THREE.Group();
 readonly flash:THREE.Mesh;
 private recoil=0;private flashTime=0;private phase=0;private weapon:WeaponId='pulse';private models=new Map<WeaponId,THREE.Group>();private loading=new Set<WeaponId>();private failed=new Set<WeaponId>();private fallback:THREE.Mesh[]=[];private variants=new Map<WeaponId,THREE.Group>();private sleeveMat:THREE.MeshStandardMaterial;private gloveMat:THREE.MeshStandardMaterial;
 constructor(){
  const metal=new THREE.MeshStandardMaterial({color:0x26394b,metalness:.45,roughness:.55});
  const shell=new THREE.MeshStandardMaterial({color:0xb8cbd7,metalness:.25,roughness:.55});
  const glove=new THREE.MeshStandardMaterial({color:0x33475c,roughness:.9});this.gloveMat=glove;
  const sleeve=new THREE.MeshStandardMaterial({color:0x9aa9b5,roughness:.7,metalness:.15});this.sleeveMat=sleeve;
  const dark=new THREE.MeshStandardMaterial({color:0x101923,roughness:.8});
  const glow=new THREE.MeshBasicMaterial({color:0x60f5dc});
  const fallback=this.fallback;
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>{
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);this.gun.add(mesh);if(m!==glove&&m!==sleeve)fallback.push(mesh);return mesh;
  };
  // Stylized fictional energy carbine; original low-poly geometry.
  box(0,0,-.11,.19,.17,.48,metal);
  box(0,.06,-.19,.21,.09,.31,shell);
  box(0,-.035,-.34,.15,.12,.30,metal);
  box(0,.035,-.37,.13,.035,.25,glow);
  box(-.102,.015,-.13,.015,.05,.20,glow);
  box(.102,.015,-.13,.015,.05,.20,glow);
  box(0,-.115,-.01,.12,.18,.14,dark).rotation.x=-.22;
  box(0,-.09,-.21,.13,.13,.11,shell);
  box(0,.12,-.06,.085,.045,.085,dark);
  box(0,.148,-.06,.025,.015,.035,glow);
  // Original molded casing details and armored first-person gloves.
  box(0,-.018,.14,.16,.12,.19,metal);box(0,.041,.16,.19,.07,.18,shell);
  box(0,-.09,-.11,.13,.09,.06,dark);box(0,-.09,-.15,.11,.035,.02,glow);
  for(const side of [-1,1])for(let k=0;k<4;k++)box(side*.096,.015,-.25+k*.048,.014,.035,.022,dark);
  box(.08,-.145,.015,.15,.11,.20,glove).rotation.x=.24;
  box(.13,-.21,.105,.17,.16,.21,sleeve).rotation.x=.37;
  box(-.08,-.12,-.31,.14,.12,.16,glove).rotation.z=-.3;
  box(-.17,-.20,-.19,.16,.16,.24,sleeve).rotation.z=-.42;
  box(0,.055,-.44,.095,.055,.15,dark);

  const ring=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.095,8),metal);ring.rotation.x=Math.PI/2;ring.position.z=-.52;this.gun.add(ring);fallback.push(ring);
  this.flash=new THREE.Mesh(new THREE.SphereGeometry(.085,8,6),new THREE.MeshBasicMaterial({color:0xffed98,transparent:true,opacity:.9}));this.flash.position.z=-.60;this.flash.visible=false;this.gun.add(this.flash);
  // Two distinct original energy-device silhouettes (not real gun counterparts).
  for(const id of Object.keys(WEAPONS).filter(id=>id!=='pulse') as WeaponId[]){
   const group=new THREE.Group();this.variants.set(id,group);this.gun.add(group);group.visible=false;
   const glowMat=new THREE.MeshBasicMaterial({color:weaponProfile(id).color});
   const add=(geo:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m;};
   if(id==='spark'){
    add(new THREE.BoxGeometry(.23,.17,.34),metal,0,0,-.10);add(new THREE.SphereGeometry(.11,10,8),shell,0,.025,-.31);
    for(const x of [-.085,.085]){add(new THREE.BoxGeometry(.045,.06,.25),glowMat,x,.045,-.38);add(new THREE.BoxGeometry(.06,.13,.24),dark,x,-.04,-.35);}
    add(new THREE.BoxGeometry(.13,.17,.12),shell,0,-.10,-.05);
   }else if(id==='ion'){
    add(new THREE.BoxGeometry(.30,.21,.48),metal,0,0,-.13);const core=add(new THREE.CylinderGeometry(.095,.095,.32,10),glowMat,0,.015,-.41);core.rotation.x=Math.PI/2;
    for(const x of [-.14,.14]){add(new THREE.BoxGeometry(.075,.19,.42),shell,x,.01,-.29);add(new THREE.BoxGeometry(.025,.055,.35),glowMat,x,.11,-.29);}
    add(new THREE.BoxGeometry(.16,.16,.16),dark,0,-.14,-.1);
   }else{const small=weaponProfile(id).slot==='secondary';const length=small?.26:id==='arc'?.57:.42;add(new THREE.BoxGeometry(small?.14:.23,.15,length),metal,0,0,-length*.22);add(new THREE.BoxGeometry(.12,.05,length*.82),glowMat,0,.08,-length*.20);add(new THREE.BoxGeometry(.10,.16,.10),dark,0,-.12,-.04);if(id==='flare')add(new THREE.SphereGeometry(.10,8,6),shell,0,.005,-length*.55);}

  }
  this.scene.add(this.gun,new THREE.HemisphereLight(0xd6eeff,0x243044,2.2));
  const light=new THREE.DirectionalLight(0xffdfb0,2.0);light.position.set(-2,3,1);this.scene.add(light);
  this.gun.position.set(.30,-.24,-.56);
  this.setWeapon('pulse');
 }
 setOperator(id:OperatorId){this.gloveMat.color.setHex(operatorProfile(id).suit);document.documentElement.dataset.operator=id;}
 setCosmetic(id:CosmeticId){this.sleeveMat.color.setHex(COSMETICS[id].color);}
 private refresh(){const id=this.weapon,ready=this.models.has(id);for(const m of this.fallback)m.visible=id==='pulse'&&!ready;for(const [key,g] of this.variants)g.visible=key===id&&!ready;for(const [key,g] of this.models)g.visible=key===id;document.documentElement.dataset.vendorWeapon=ready?'ready':this.failed.has(id)?'fallback':'loading';document.documentElement.dataset.weapon=id;}
 setWeapon(id:WeaponId){this.weapon=id;const profile=weaponProfile(id);(this.flash.material as THREE.MeshBasicMaterial).color.setHex(profile.color);this.flash.position.z=-Math.max(.35,profile.scale*.7);this.refresh();if(this.models.has(id)||this.loading.has(id)||this.failed.has(id))return;this.loading.add(id);void fittedModel(profile.asset as Parameters<typeof fittedModel>[0],profile.scale,'z',Math.PI/2).then(model=>{model.position.set(0,-.14,-.16);this.gun.add(model);this.models.set(id,model);this.refresh();}).catch(()=>{this.failed.add(id);this.refresh();}).finally(()=>this.loading.delete(id));}

 resize(aspect:number){this.camera.aspect=aspect;this.camera.updateProjectionMatrix();}
 fire(){this.recoil=Math.min(.12,this.recoil+(this.weapon==='ion'?.095:this.weapon==='spark'?.038:.058));this.flashTime=.065;this.flash.visible=true;}
 update(dt:number,moving:boolean,sprint:boolean,aim:boolean,reload:number,alive:boolean){
  this.gun.visible=alive;this.phase+=dt*(sprint?15:10);this.recoil=Math.max(0,this.recoil-dt*.44);
  this.flashTime=Math.max(0,this.flashTime-dt);this.flash.visible=this.flashTime>0;
  const b=moving?(sprint?.024:.012):.003;
  const r=reload>0?Math.sin(Math.min(1,reload/weaponProfile(this.weapon).reload)*Math.PI):0;
  const targetX=(aim?0:.30)+Math.sin(this.phase)*b;
  const targetY=(aim?-.16:-.24)+Math.abs(Math.cos(this.phase))*b-.30*r-(sprint?.08:0);
  this.gun.position.x=THREE.MathUtils.lerp(this.gun.position.x,targetX,Math.min(1,dt*14));
  this.gun.position.y=THREE.MathUtils.lerp(this.gun.position.y,targetY,Math.min(1,dt*14));
  this.gun.position.z=-.56+this.recoil;this.gun.rotation.set(-this.recoil*2-r*.65,0,-r*.42-(sprint?.17:0));
 }
}
