import * as THREE from 'three';
import { fittedModel } from './vendor.ts';
export class ViewModel {
 readonly scene=new THREE.Scene();
 readonly camera=new THREE.PerspectiveCamera(65,1,.02,10);
 readonly gun=new THREE.Group();
 readonly flash:THREE.Mesh;
 private recoil=0;private flashTime=0;private phase=0;
 constructor(){
  const metal=new THREE.MeshStandardMaterial({color:0x26394b,metalness:.45,roughness:.55});
  const shell=new THREE.MeshStandardMaterial({color:0xb8cbd7,metalness:.25,roughness:.55});
  const glove=new THREE.MeshStandardMaterial({color:0x33475c,roughness:.9});
  const sleeve=new THREE.MeshStandardMaterial({color:0x9aa9b5,roughness:.7,metalness:.15});
  const dark=new THREE.MeshStandardMaterial({color:0x101923,roughness:.8});
  const glow=new THREE.MeshBasicMaterial({color:0x60f5dc});
  const fallback:THREE.Mesh[]=[];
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
  this.scene.add(this.gun,new THREE.HemisphereLight(0xd6eeff,0x243044,2.2));
  const light=new THREE.DirectionalLight(0xffdfb0,2.0);light.position.set(-2,3,1);this.scene.add(light);
  this.gun.position.set(.30,-.24,-.56);
  void fittedModel('quaternius/pulse-carbine.glb',.85,'z',Math.PI/2).then(model=>{
   model.position.set(0,-.14,-.16);this.gun.add(model);
   for(const mesh of fallback)mesh.visible=false;
   document.documentElement.dataset.vendorWeapon='ready';
  }).catch(()=>{document.documentElement.dataset.vendorWeapon='fallback';});

 }
 resize(aspect:number){this.camera.aspect=aspect;this.camera.updateProjectionMatrix();}
 fire(){this.recoil=Math.min(.12,this.recoil+.058);this.flashTime=.065;this.flash.visible=true;}
 update(dt:number,moving:boolean,sprint:boolean,aim:boolean,reload:number,alive:boolean){
  this.gun.visible=alive;this.phase+=dt*(sprint?15:10);this.recoil=Math.max(0,this.recoil-dt*.44);
  this.flashTime=Math.max(0,this.flashTime-dt);this.flash.visible=this.flashTime>0;
  const b=moving?(sprint?.024:.012):.003;
  const r=reload>0?Math.sin(Math.min(1,reload/1.3)*Math.PI):0;
  const targetX=(aim?0:.30)+Math.sin(this.phase)*b;
  const targetY=(aim?-.16:-.24)+Math.abs(Math.cos(this.phase))*b-.30*r-(sprint?.08:0);
  this.gun.position.x=THREE.MathUtils.lerp(this.gun.position.x,targetX,Math.min(1,dt*14));
  this.gun.position.y=THREE.MathUtils.lerp(this.gun.position.y,targetY,Math.min(1,dt*14));
  this.gun.position.z=-.56+this.recoil;this.gun.rotation.set(-this.recoil*2-r*.65,0,-r*.42-(sprint?.17:0));
 }
}
