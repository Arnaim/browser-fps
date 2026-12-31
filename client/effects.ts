import {cosmeticCount} from './graphics.ts';
import * as THREE from 'three';
import type {Surface} from './feedback.ts';
import {weaponFeedback} from './weapon-feedback.ts';
import {weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';

const MAX_SPARKS=96,MAX_DUST=64,MAX_MARKS=24;
type Particle={x:number;y:number;z:number;vx:number;vy:number;vz:number;life:number;max:number;ink:THREE.Color};
class Pool{
 private readonly position:Float32Array;private readonly color:Float32Array;private readonly geometry=new THREE.BufferGeometry();
 private readonly points:THREE.Points;private readonly slots:Particle[];private cursor=0;private readonly capacity:number;private readonly gravity:number;
 constructor(scene:THREE.Scene,capacity:number,size:number,opacity:number,gravity:number){
  this.capacity=capacity;this.gravity=gravity;
  this.position=new Float32Array(capacity*3);this.color=new Float32Array(capacity*3);
  this.geometry.setAttribute('position',new THREE.BufferAttribute(this.position,3).setUsage(THREE.DynamicDrawUsage));
  this.geometry.setAttribute('color',new THREE.BufferAttribute(this.color,3).setUsage(THREE.DynamicDrawUsage));
  this.geometry.setDrawRange(0,0);
  this.points=new THREE.Points(this.geometry,new THREE.PointsMaterial({size,vertexColors:true,transparent:true,opacity,depthWrite:false}));this.points.frustumCulled=false;scene.add(this.points);
  this.slots=Array.from({length:capacity},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,max:1,ink:new THREE.Color()}));
 }
 add(x:number,y:number,z:number,vx:number,vy:number,vz:number,life:number,color:number){
  const p=this.slots[this.cursor++%this.capacity];Object.assign(p,{x,y,z,vx,vy,vz,life,max:life});p.ink.setHex(color);
 }
 update(dt:number){
  let count=0;
  for(const p of this.slots){
   if(p.life<=0)continue;p.life=Math.max(0,p.life-dt);if(!p.life)continue;
   p.vy-=this.gravity*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
   const at=count*3,fade=.45+.55*p.life/p.max;this.position[at]=p.x;this.position[at+1]=p.y;this.position[at+2]=p.z;this.color[at]=p.ink.r*fade;this.color[at+1]=p.ink.g*fade;this.color[at+2]=p.ink.b*fade;count++;
  }
  this.geometry.setDrawRange(0,count);this.geometry.attributes.position.needsUpdate=count>0;this.geometry.attributes.color.needsUpdate=count>0;this.points.visible=count>0;return count;
 }
 clear(){for(const p of this.slots)p.life=0;this.geometry.setDrawRange(0,0);this.points.visible=false;}
}
type Mark={p:THREE.Vector3;n:THREE.Vector3;life:number;size:number};
export class HitSparks{
 private sparks:Pool;private dust:Pool;private marks:THREE.InstancedMesh;
 private markSlots:Mark[];private markCursor=0;private serial=0;private detail=1;
 private readonly markRotation=new THREE.Quaternion();private readonly markMatrix=new THREE.Matrix4();private readonly markScale=new THREE.Vector3();private readonly markForward=new THREE.Vector3(0,0,1);
 hits=0;impacts=0;particles=0;markCount=0;
 constructor(scene:THREE.Scene){
  this.sparks=new Pool(scene,MAX_SPARKS,.055,.92,3.1);this.dust=new Pool(scene,MAX_DUST,.16,.32,.24);
  this.marks=new THREE.InstancedMesh(new THREE.CircleGeometry(1,7),new THREE.MeshBasicMaterial({color:0x514e45,transparent:true,opacity:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),MAX_MARKS);
  this.marks.count=0;this.marks.frustumCulled=false;scene.add(this.marks);
  this.markSlots=Array.from({length:MAX_MARKS},()=>({p:new THREE.Vector3(),n:new THREE.Vector3(0,1,0),life:0,size:.05}));
 }
 setDetail(multiplier:number){this.detail=Number.isFinite(multiplier)?Math.max(.5,Math.min(1.5,multiplier)):1;}
 burst(x:number,y:number,z:number,color:number,id:WeaponId='pulse'){
  if(![x,y,z].every(Number.isFinite))return;this.hits++;const phase=this.serial++*.79,f=weaponFeedback(id);
  const count=cosmeticCount(f.particles,this.detail);
  for(let i=0;i<count;i++){const a=i*Math.PI*2/count+phase,s=(.65+(i%5)*.24)*f.spread;
   this.sparks.add(x,y,z,Math.cos(a)*s,(.35+(i%4)*.34)*f.lift,Math.sin(a)*s,f.particleLife*(.72+(i%4)*.13),i%3===0?f.accent:color);}
  if(f.trail==='halo')for(let i=0,n=cosmeticCount(6,this.detail);i<n;i++){const a=i*Math.PI*2/n+phase;this.dust.add(x,y,z,Math.cos(a)*.8,.18,Math.sin(a)*.8,.33,color);}
 }
 impact(x:number,y:number,z:number,normal:THREE.Vector3,surface:Surface,id?:WeaponId){
  if(![x,y,z,normal.x,normal.y,normal.z].every(Number.isFinite)||normal.lengthSq()<.0001)return;
  this.impacts++;const n=normal.clone().normalize(),u=new THREE.Vector3().crossVectors(n,Math.abs(n.y)>.8?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0)).normalize(),v=new THREE.Vector3().crossVectors(n,u);
  const origin=new THREE.Vector3(x,y,z).addScaledVector(n,.026),phase=this.serial++*.83;
  const f=id===undefined?undefined:weaponFeedback(id),count=cosmeticCount(f?Math.min(18,f.particles):surface==='metal'?12:9,this.detail);
  for(let i=0;i<count;i++){
   const a=i*2.399+phase,direction=n.clone().multiplyScalar(.45+(i%4)*.19).addScaledVector(u,Math.cos(a)*.8*(f?.spread??1)).addScaledVector(v,Math.sin(a)*.8*(f?.spread??1));
   this.sparks.add(origin.x,origin.y,origin.z,direction.x,direction.y,direction.z,f?f.particleLife*(.7+(i%4)*.15):.16+(i%4)*.055,f&&id!==undefined?(i%3===0?f.accent:weaponProfile(id).color):surface==='metal'?0xe4bc83:0xc1b49b);
  }
  if(surface==='concrete')for(let i=0;i<cosmeticCount(8,this.detail);i++){
   const a=i*2.399+phase,direction=n.clone().multiplyScalar(.32).addScaledVector(u,Math.cos(a)*.42).addScaledVector(v,Math.sin(a)*.42);
   this.dust.add(origin.x,origin.y,origin.z,direction.x,direction.y+.12,direction.z,.36+(i%4)*.085,0xb9aa91);
  }
  const mark=this.markSlots[this.markCursor++%MAX_MARKS];mark.p.copy(origin);mark.n.copy(n);mark.life=7;mark.size=(.045+(this.serial%3)*.012)*(f?Math.min(1.8,f.flashX):1);
 }
 update(dt:number){
  dt=Math.min(.12,Math.max(0,dt));this.particles=this.sparks.update(dt)+this.dust.update(dt);
  const q=this.markRotation,matrix=this.markMatrix,scale=this.markScale,forward=this.markForward;let count=0;
  for(const m of this.markSlots){if(m.life<=0)continue;m.life=Math.max(0,m.life-dt);if(!m.life)continue;q.setFromUnitVectors(forward,m.n);scale.set(m.size,m.size,1);this.marks.setMatrixAt(count++,matrix.compose(m.p,q,scale));}
  this.marks.count=count;this.marks.instanceMatrix.needsUpdate=count>0;this.markCount=count;
 }
 clear(){this.sparks.clear();this.dust.clear();for(const m of this.markSlots)m.life=0;this.marks.count=0;this.particles=0;this.markCount=0;}
}
export function flashGeometry(id:WeaponId='pulse'){
 const f=weaponFeedback(id),shape=new THREE.Shape();
 for(let i=0;i<f.spokes*2;i++){const a=i*Math.PI/f.spokes,r=.075*(i%2===0?1:f.inner),x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}
 shape.closePath();return new THREE.ShapeGeometry(shape);
}
// Three reusable low-poly emissive strips, never a projectile simulation.
// In training the real ray endpoint is used; the strips cannot change a hit.
export class WeaponTrail{
 readonly group=new THREE.Group();private geo=new THREE.CylinderGeometry(1,1,1,5,1,true);
 private strips:THREE.Mesh<THREE.CylinderGeometry,THREE.MeshBasicMaterial>[]=[];
 private delta=new THREE.Vector3();private axis=new THREE.Vector3(0,1,0);private midpoint=new THREE.Vector3();private side=new THREE.Vector3();private up=new THREE.Vector3(0,1,0);
 private duration=0;private time=0;private opacity=0;
 constructor(scene:THREE.Scene){for(let i=0;i<3;i++){const mesh=new THREE.Mesh(this.geo,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:0}));mesh.visible=false;this.group.add(mesh);this.strips.push(mesh);}this.group.visible=false;scene.add(this.group);}
 show(start:THREE.Vector3,end:THREE.Vector3,id:WeaponId,reduced=false){
  const f=weaponFeedback(id),length=this.delta.subVectors(end,start).length();if(length<.01||!Number.isFinite(length)){this.clear();return;}
  this.delta.multiplyScalar(1/length);this.side.crossVectors(this.delta,this.up);if(this.side.lengthSq()<.001)this.side.set(1,0,0);else this.side.normalize();
  this.duration=reduced?.035:f.traceTime;this.time=this.duration;this.opacity=reduced?.42:.92;this.group.visible=true;
  for(let i=0;i<3;i++){
   const m=this.strips[i],mode=reduced?'solid':f.trail;
   m.visible=mode==='solid'?i===0:mode==='halo'?i<2:true;if(!m.visible)continue;
   let begin=0,finish=1,offset=0,width=f.traceWidth;
   if(mode==='dash'){begin=i*.34;finish=Math.min(1,begin+.22);}
   if(mode==='double'&&i>0){begin=.02;finish=.92;offset=(i===1?-1:1)*f.traceWidth*1.7;width*=.45;}
   if(mode==='halo'&&i===1)width*=2.2;
   if(reduced)width=Math.min(width,.014);
   m.position.copy(this.midpoint.copy(start).addScaledVector(this.delta,length*(begin+finish)/2)).addScaledVector(this.side,offset);
   m.quaternion.setFromUnitVectors(this.axis,this.delta);m.scale.set(width,length*(finish-begin),width);
   m.material.color.setHex(i===0?weaponProfile(id).color:f.accent);
   m.material.opacity=this.opacity*(mode==='halo'&&i===1?.18:i===0?1:.66);
  }
 }
 update(dt:number){if(this.time<=0)return;const before=this.time;this.time=Math.max(0,this.time-Math.max(0,dt));if(!this.time){this.clear();return;}const fade=this.time/before;for(const m of this.strips)if(m.visible)m.material.opacity*=fade;}
 clear(){this.time=0;this.group.visible=false;for(const m of this.strips)m.visible=false;}
}
