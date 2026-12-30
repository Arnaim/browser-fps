import * as THREE from 'three';
// Small fixed-budget cosmetic energy burst. No impacts or collision are simulated here.
export class HitSparks{
 private readonly points:THREE.Points;
 private readonly position=new Float32Array(36);
 private readonly velocity=new Float32Array(36);
 private readonly material=new THREE.PointsMaterial({color:0xffffff,size:.095,transparent:true,opacity:0,depthWrite:false});
 private readonly geometry=new THREE.BufferGeometry();
 private life=0;
 constructor(scene:THREE.Scene){this.geometry.setAttribute('position',new THREE.BufferAttribute(this.position,3));this.points=new THREE.Points(this.geometry,this.material);this.points.frustumCulled=false;this.points.visible=false;scene.add(this.points);}
 burst(x:number,y:number,z:number,color:number){
  if(![x,y,z].every(Number.isFinite))return;
  this.life=.24;this.material.color.setHex(color);this.material.opacity=1;this.points.visible=true;
  for(let i=0;i<12;i++){const a=i*Math.PI/6;this.position.set([x,y,z],i*3);this.velocity.set([Math.cos(a)*.6,.3+((i%4)*.22),Math.sin(a)*.6],i*3);}
  this.geometry.attributes.position.needsUpdate=true;
 }
 update(dt:number){if(this.life<=0)return;this.life=Math.max(0,this.life-dt);this.material.opacity=this.life/.24;this.points.visible=this.life>0;
  for(let i=0;i<this.position.length;i++)this.position[i]+=this.velocity[i]*dt;this.geometry.attributes.position.needsUpdate=true;}
}
