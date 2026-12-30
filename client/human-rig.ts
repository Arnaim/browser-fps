import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {operatorProfile} from '../shared/operators.ts';
import type {OperatorId} from '../shared/operators.ts';

// Original low-poly characters. All four identities use the same human
// proportions and shared gameplay bounds. One vertex-colored mesh per
// articulated segment, cached across players, rather than one draw per pouch.
type Part={kind:'box'|'ellipsoid'|'taper';x:number;y:number;z:number;w:number;h:number;d:number;ink:number;rotation?:number};
const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:.02});
const templates=new Map<OperatorId,Map<string,THREE.BufferGeometry>>();
const dark=0x292e2d,boot=0x343832,webbing=0x474c40,skin=0xba9375,skinShade=0x92725d,glass=0x48565a,steel=0x79817c;
function buildTemplate(id:OperatorId){
 const p=operatorProfile(id),s=p.suit,a=p.armor,plate=p.plates;
 const map=new Map<string,Part[]>();
 const add=(name:string,kind:Part['kind'],x:number,y:number,z:number,w:number,h:number,d:number,ink:number,rotation=0)=>{
  const items=map.get(name)??[];items.push({kind,x,y,z,w,h,d,ink,rotation});map.set(name,items);
 };
 const box=(n:string,x:number,y:number,z:number,w:number,h:number,d:number,c:number,r=0)=>add(n,'box',x,y,z,w,h,d,c,r);
 const ell=(n:string,x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>add(n,'ellipsoid',x,y,z,w,h,d,c);
 const taper=(n:string,x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>add(n,'taper',x,y,z,w,h,d,c);
 // Pelvis and upper body; torso local origin is waist height 0.91.
 ell('hips',0,-.045,0,.37,.24,.245,s);
 box('hips',0,.036,0,.37,.075,.265,webbing);
 box('hips',0,.036,-.141,.095,.057,.035,steel);
 for(const side of [-1,1])box('hips',side*.17,.015,.035,.105,.14,.11,a);
 taper('torso',0,.26,0,.43,.49,.265,s);
 ell('torso',0,.43,.005,.49,.18,.285,s);
 // Plate carrier: contoured fabric, shoulder straps and sewn pouch flaps.
 box('torso',0,.25,-.086,.38,.36,.185,a);
 box('torso',0,.25,.10,.36,.33,.12,a);
 for(const side of [-1,1]){
  box('torso',side*.14,.42,-.062,.075,.19,.20,webbing,side*.09);
  box('torso',side*.195,.20,0,.075,.24,.235,webbing);
  box('torso',side*.123,.18,-.191,.102,.147,.072,plate);
  box('torso',side*.123,.244,-.229,.105,.036,.025,webbing);
 }
 box('torso',0,.34,-.19,.16,.09,.04,webbing);
 box('torso',0,.34,-.216,.11,.04,.014,plate);
 box('torso',0,.095,-.193,.30,.042,.046,webbing);
 box('torso',-.125,.33,.184,.13,.23,.09,a);
 box('torso',.105,.31,.175,.115,.19,.075,webbing);
 if(id==='engineer'){
  box('torso',0,.28,.20,.28,.34,.16,a);
  box('torso',0,.42,.266,.26,.075,.09,plate);
  box('torso',.145,.29,.257,.055,.19,.075,dark);
 }else if(id==='scout'){
  box('torso',0,.28,.192,.24,.25,.105,s);
  box('torso',-.16,.35,-.198,.064,.14,.07,dark);
  box('torso',-.16,.465,-.195,.018,.10,.019,dark);
 }else if(id==='specter'){
  box('torso',0,.25,.187,.245,.29,.105,dark);
  box('torso',0,.22,-.209,.17,.13,.055,a);
 }
 // Human head proportions. No luminous visor or astronaut shell.
 // Head pivot at neck (world y 1.43); eyes face -Z.
 taper('head',0,.025,0,.116,.15,.106,skinShade);
 ell('head',0,.181,-.003,.188,.255,.185,skin);
 ell('head',0,.114,-.024,.156,.122,.14,skin);
 for(const side of [-1,1])ell('head',side*.094,.172,.002,.038,.064,.040,skinShade);
 ell('head',0,.176,-.093,.039,.065,.056,skin);
 if(id==='specter'||id==='scout'){
  // Fabric face covering leaves a narrow eye opening.
  ell('head',0,.114,-.035,.164,.13,.155,s);
  ell('head',0,.206,.019,.199,.223,.19,s);
  box('head',0,.183,-.103,.151,.057,.025,dark);
 }else{
  for(const side of [-1,1]){
   box('head',side*.042,.183,-.091,.044,.018,.012,skinShade);
   box('head',side*.042,.180,-.100,.028,.012,.009,dark);
  }
  box('head',0,.115,-.094,.055,.008,.013,skinShade);
 }
 // Protective helmet / patrol cap, with headset and chin straps.
 if(id==='scout'){
  ell('head',0,.269,.006,.212,.115,.215,a);
  box('head',0,.249,-.105,.208,.024,.102,a);
 }else{
  ell('head',0,.272,.011,.221,.137,.225,plate);
  box('head',0,.228,-.018,.219,.045,.229,a);
  box('head',0,.24,-.113,.188,.034,.055,a);
  for(const side of [-1,1])box('head',side*.092,.19,.021,.044,.102,.10,a);
 }
 if(id==='specter'||id==='vanguard'){
  box('head',0,.192,-.106,.172,.055,.028,dark);
  for(const side of [-1,1])box('head',side*.043,.195,-.127,.068,.039,.018,glass);
  box('head',0,.192,-.136,.019,.032,.014,steel);
 }else if(id==='engineer'){
  box('head',0,.252,-.127,.153,.036,.030,dark);
  for(const side of [-1,1])box('head',side*.041,.253,-.146,.066,.026,.017,glass);
 }
 for(const side of [-1,1]){
  ell('head',side*.111,.179,.026,.045,.086,.081,dark);
  box('head',side*.081,.112,-.030,.016,.095,.017,webbing,side*.24);
 }
 box('head',-.102,.151,-.035,.018,.025,.115,dark);
 ell('head',-.102,.151,-.093,.029,.029,.029,dark);
 // Limb templates use local -Y along each bone. The ankle, knee, elbow
 // and wrist are independent joints. The rig solves their visual pose.
 for(const side of [-1,1]){
  const suffix=side<0?'L':'R',upper='upperArm'+suffix,lower='forearm'+suffix,hand='hand'+suffix,thigh='thigh'+suffix,shin='shin'+suffix,foot='foot'+suffix;
  ell(upper,0,-.036,0,.166,.153,.164,s);
  taper(upper,0,-.149,0,.136,.285,.142,s);
  box(upper,side*.050,-.054,.013,.085,.13,.128,a);
  box(upper,side*.074,-.11,-.008,.017,.057,.079,plate);
  ell(lower,0,-.024,0,.133,.103,.132,s);
  taper(lower,0,-.132,0,.116,.253,.125,s);
  box(lower,0,-.045,.050,.10,.10,.046,a);
  box(lower,0,-.232,0,.115,.057,.122,webbing);
  ell(hand,0,-.028,-.007,.104,.125,.087,dark);
  box(hand,0,-.025,.033,.088,.061,.034,a);
  ell(hand,side*.04,-.009,-.040,.041,.066,.042,dark);
  taper(thigh,0,-.211,0,.176,.423,.194,s);
  ell(thigh,0,-.072,.005,.205,.17,.21,s);
  box(thigh,side*.072,-.18,.014,.084,.155,.123,a);
  box(thigh,side*.084,-.125,.014,.065,.05,.13,webbing);
  ell(shin,0,-.045,0,.157,.139,.161,s);
  box(shin,0,-.047,-.067,.130,.132,.055,a);
  taper(shin,0,-.205,0,.142,.395,.146,s);
  box(shin,0,-.342,0,.142,.103,.151,boot);
  box(foot,0,-.045,-.049,.143,.115,.273,boot);
  box(foot,0,-.095,-.057,.154,.043,.289,dark);
  ell(foot,0,-.020,-.104,.146,.098,.165,boot);
  for(let i=0;i<3;i++)box(foot,0,.010+i*.009,-.038-i*.027,.083,.016,.018,webbing);
 }
 const result=new Map<string,THREE.BufferGeometry>();
 for(const [name,parts] of map){
  const geos=parts.map(b=>{
   let g:THREE.BufferGeometry=b.kind==='ellipsoid'?new THREE.SphereGeometry(.5,12,8):b.kind==='taper'?new THREE.CylinderGeometry(.5,.38,1,10,1):new RoundedBoxGeometry(1,1,1,1,.12);
   if(g.index){const old=g;g=old.toNonIndexed();old.dispose();}
   g.scale(b.w,b.h,b.d);if(b.rotation)g.rotateZ(b.rotation);g.translate(b.x,b.y,b.z);
   const n=g.getAttribute('position').count,col=new Float32Array(n*3),ink=new THREE.Color(b.ink);
   for(let i=0;i<n;i++){col[i*3]=ink.r;col[i*3+1]=ink.g;col[i*3+2]=ink.b;}
   g.setAttribute('color',new THREE.BufferAttribute(col,3));
   for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='color')g.deleteAttribute(k);
   return g;
  });
  const merged=mergeGeometries(geos);for(const g of geos)g.dispose();
  if(!merged)throw Error('Cannot merge operator segment '+name);
  merged.computeBoundingSphere();merged.computeBoundingBox();result.set(name,merged);
 }
 templates.set(id,result);return result;
}

const down=new THREE.Vector3(0,-1,0);
type Limb={upper:THREE.Group;lower:THREE.Group;end:THREE.Group;length1:number;length2:number};
// Analytic two-segment IK. Points are local to the rig parent; clamp target
// to reachable distance and choose a stable bend direction.
function solve(limb:Limb,start:THREE.Vector3,target:THREE.Vector3,pole:THREE.Vector3){
 const delta=target.clone().sub(start),d=Math.max(.001,delta.length()),axis=delta.multiplyScalar(1/d);
 const a=limb.length1,b=limb.length2,dist=THREE.MathUtils.clamp(d,Math.abs(a-b)+.001,a+b-.001);
 const along=(a*a-b*b+dist*dist)/(2*dist),bend=Math.sqrt(Math.max(0,a*a-along*along));
 const perpendicular=pole.clone().addScaledVector(axis,-pole.dot(axis));
 if(perpendicular.lengthSq()<1e-7)perpendicular.set(1,0,0).addScaledVector(axis,-axis.x);
 if(perpendicular.lengthSq()<1e-7)perpendicular.set(0,0,1).addScaledVector(axis,-axis.z);
 perpendicular.normalize();
 const joint=start.clone().addScaledVector(axis,along).addScaledVector(perpendicular,bend);
 const end=start.clone().addScaledVector(axis,dist);
 limb.upper.position.copy(start);limb.upper.quaternion.setFromUnitVectors(down,joint.clone().sub(start).normalize());
 limb.lower.position.copy(joint);limb.lower.quaternion.setFromUnitVectors(down,end.clone().sub(joint).normalize());
 limb.end.position.copy(end);
}

export class HumanRig{
 readonly body=new THREE.Group();readonly hips:THREE.Group;readonly torso:THREE.Group;readonly head:THREE.Group;
 readonly arms:Limb[]=[];readonly legs:Limb[]=[];
 private cycle=0;private stride=0;private landing=0;private wasGrounded=true;
 private direction=new THREE.Vector2(0,-1);
 constructor(id:OperatorId){
  const meshes=templates.get(id)??buildTemplate(id);
  const node=(name:string,parent:THREE.Group)=>{
   const group=new THREE.Group();group.name=name;const geo=meshes.get(name);
   if(!geo)throw Error('Missing human segment '+name);
   group.add(new THREE.Mesh(geo,material));parent.add(group);return group;
  };
  this.body.name='human-body';
  this.hips=node('hips',this.body);this.torso=node('torso',this.body);this.head=node('head',this.torso);this.head.position.set(0,.52,0);
  for(const suffix of ['L','R']){
   this.arms.push({upper:node('upperArm'+suffix,this.torso),lower:node('forearm'+suffix,this.torso),end:node('hand'+suffix,this.torso),length1:.30,length2:.27});
   this.legs.push({upper:node('thigh'+suffix,this.body),lower:node('shin'+suffix,this.body),end:node('foot'+suffix,this.body),length1:.43,length2:.40});
  }
  this.pose(0,0,true,0,0,0,-1);
 }
 pose(dt:number,speed:number,grounded:boolean,pitch:number,reload:number,moveX:number,moveZ:number,poseArms=true){
  const t=THREE.MathUtils.clamp(dt,0,.12),blend=Math.min(1,t*10);
  this.stride=THREE.MathUtils.lerp(this.stride,Math.min(1,Math.max(0,speed)/6),blend);
  if(Math.hypot(moveX,moveZ)>.001){
   const dir=new THREE.Vector2(moveX,moveZ).normalize();this.direction.lerp(dir,Math.min(1,t*12)).normalize();
  }
  if(grounded&&!this.wasGrounded)this.landing=1;
  this.wasGrounded=grounded;this.landing=Math.max(0,this.landing-t*4.2);
  this.cycle+=t*(3.4+Math.min(9,speed)*1.40);
  const bob=grounded?Math.sin(this.cycle*2)*.020*this.stride-.045*this.landing:-.065;
  this.hips.position.set(0,.91+bob,0);this.torso.position.copy(this.hips.position);
  this.torso.rotation.set(-.055*this.stride,0,-this.direction.x*.06*this.stride);
  this.head.rotation.x=THREE.MathUtils.clamp(pitch*.32,-.34,.34);
  for(const [i,leg] of this.legs.entries()){
   const side=i===0?-1:1,phase=this.cycle+i*Math.PI;
   const step=grounded?Math.sin(phase)*.27*this.stride:side*.13;
   const lift=grounded?Math.max(0,Math.cos(phase))*.13*this.stride:.17;
   const hip=new THREE.Vector3(side*.116,.91+bob,0);
   const ankle=new THREE.Vector3(side*.128+this.direction.x*step,.118+lift,this.direction.y*step+(grounded?0:.06));
   solve(leg,hip,ankle,new THREE.Vector3(side*.12,0,-1));
   leg.end.rotation.set(grounded?Math.max(0,Math.cos(phase))*.15*this.stride:-.19,side*.07,0);
  }
  if(poseArms)this.aimArms(pitch,reload,.85,false,0);
 }
 aimArms(pitch:number,reload:number,length:number,sidearm:boolean,recoil:number,anchors?:{primary:THREE.Vector3;support:THREE.Vector3}){
  const angle=THREE.MathUtils.clamp(pitch*.58,-.62,.62)+reload*.21;
  const center=new THREE.Vector3(.115,.335-reload*.09,-.255+reload*.06+recoil*.035);
  const rotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),angle);
  // Cosmetic hand anchors for fictional device meshes, not real weapon dimensions.
  const front=Math.min(.30,Math.max(.12,length*.32));
  for(const [i,arm] of this.arms.entries()){
   const side=i===0?-1:1,shoulder=new THREE.Vector3(side*.231,.405,0);
   const grip=anchors?(side<0?anchors.support:anchors.primary).clone():side<0?new THREE.Vector3(sidearm?-.04:-.10,-.055,-(sidearm?.045:front)):new THREE.Vector3(.01,-.115,.075);
   grip.applyQuaternion(rotation).add(center);
   solve(arm,shoulder,grip,new THREE.Vector3(side*.75,-1,.12));
   arm.end.rotation.set(-Math.PI*.48+angle,0,side*.10);
  }
  return {center,rotation};
 }
}
