import * as THREE from 'three';
import type {Team} from '../shared/matches.ts';
import { fittedModel } from './vendor.ts';
// Shared geometries and materials; limbs are articulated per-player.
const armor=new THREE.MeshStandardMaterial({color:0xd98a51,metalness:.3,roughness:.65});
const suit=new THREE.MeshStandardMaterial({color:0x263747,roughness:.8});
const plates=new THREE.MeshStandardMaterial({color:0x9bb3c2,metalness:.32,roughness:.6});
const visor=new THREE.MeshBasicMaterial({color:0x75efe8});
const cube=new THREE.BoxGeometry(1,1,1),helmet=new THREE.SphereGeometry(.245,10,8);
function part(parent:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material,geo:THREE.BufferGeometry=cube){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
export class Avatar{
 readonly group=new THREE.Group();private arms:THREE.Object3D[]=[];private legs:THREE.Object3D[]=[];private phase=0;private flashTime=0;private flash:THREE.Mesh;private indicator:THREE.Mesh;
 constructor(){
  const g=this.group;
  part(g,0,1.08,0,.55,.60,.33,suit);part(g,0,1.19,-.045,.57,.35,.33,armor);part(g,0,1.40,.02,.48,.12,.32,plates);part(g,0,.82,0,.47,.16,.30,plates);
  part(g,0,1.55,0,1,1,1,plates,helmet);part(g,0,1.56,-.213,.32,.12,.08,suit);part(g,0,1.56,-.26,.29,.07,.025,visor);
  part(g,0,1.14,.22,.36,.47,.16,suit);part(g,0,1.16,.31,.19,.25,.035,visor);
  for(const s of [-1,1]){
   const arm=new THREE.Group();arm.position.set(s*.32,1.31,0);g.add(arm);this.arms.push(arm);
   part(arm,0,0,0,.24,.24,.29,armor);part(arm,0,-.18,0,.17,.31,.20,suit);part(arm,0,-.35,-.03,.19,.22,.20,plates);
   const leg=new THREE.Group();leg.position.set(s*.15,.77,0);g.add(leg);this.legs.push(leg);
   part(leg,0,-.16,0,.25,.37,.27,suit);part(leg,0,-.39,-.025,.26,.16,.27,armor);part(leg,0,-.53,0,.21,.26,.24,plates);part(leg,0,-.69,-.045,.25,.15,.36,suit);
  }
  const fallback=g.children.slice();
  part(g,.26,1.16,-.36,.16,.17,.55,suit);part(g,.26,1.23,-.39,.18,.10,.35,plates);part(g,.26,1.15,-.65,.10,.10,.13,visor);
  this.flash=part(g,.26,1.15,-.77,.19,.19,.19,visor);this.flash.visible=false;
  this.indicator=new THREE.Mesh(new THREE.RingGeometry(.48,.58,16),new THREE.MeshBasicMaterial({color:0x6de6e8,side:THREE.DoubleSide}));this.indicator.rotation.x=-Math.PI/2;this.indicator.position.y=.035;this.indicator.visible=false;g.add(this.indicator);
  void fittedModel('kenney/astronaut.glb',1.76,'y',Math.PI).then(model=>{
   const legs=['legLeft','legRight'].map(n=>model.getObjectByName(n)),arms=['armLeft','armRight'].map(n=>model.getObjectByName(n));
   if(legs.some(n=>!n)||arms.some(n=>!n))throw Error('Astronaut limb nodes missing');
   g.add(model);for(const node of fallback)node.visible=false;
   this.legs=legs as THREE.Object3D[];this.arms=arms as THREE.Object3D[];g.userData.vendor=true;
  }).catch(()=>{});
 }
 setTeam(team:Team){this.indicator.visible=team!=='none';(this.indicator.material as THREE.MeshBasicMaterial).color.setHex(team==='amber'?0xffbd68:0x73e2f0);}
 fire(){this.flashTime=.08;}
 animate(dt:number,speed:number,grounded:boolean,pitch:number){
  const amount=Math.min(1,speed/5);this.phase+=dt*(5+speed*.8);
  const swing=grounded?Math.sin(this.phase)*amount*.52:.24;
  this.legs[0].rotation.x=swing;this.legs[1].rotation.x=-swing;
  this.arms[0].rotation.x=-.72+pitch*.45-swing*.12;this.arms[1].rotation.x=-1.0+pitch*.45+swing*.12;
  this.flashTime=Math.max(0,this.flashTime-dt);this.flash.visible=this.flashTime>0;
 }
}
