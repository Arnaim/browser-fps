import * as THREE from 'three';
import {HANGAR_HALF,HANGAR_PARTITIONS,HANGAR_WING_EDGE,HANGAR_ZONES} from '../shared/hangar-layout.ts';

// Surface-only architectural details. Never alter the shared floor geometry or block doors.
export function addHangarPolish(root:THREE.Group){
 const group=new THREE.Group();group.name='Hangar architectural finish';root.add(group);
 const cube=new THREE.BoxGeometry(1,1,1);
 const materials={
  inset:new THREE.MeshStandardMaterial({color:0x344957,roughness:.88}),
  rib:new THREE.MeshStandardMaterial({color:0x82949e,roughness:.8}),
  lower:new THREE.MeshStandardMaterial({color:0x233743,roughness:.95}),
  cool:new THREE.MeshBasicMaterial({color:0x85dbe6}),
  warm:new THREE.MeshBasicMaterial({color:0xeab76b}),
  soft:new THREE.MeshBasicMaterial({color:0xd9e7e9})
 };
 type Key=keyof typeof materials;
 const batches=new Map<Key,number[][]>();
 function push(key:Key,x:number,y:number,z:number,w:number,h:number,d:number){
  if(w<=0||h<=0||d<=0)return;
  const list=batches.get(key)??[];list.push([x,y,z,w,h,d]);batches.set(key,list);
 }
 // Every segment is already bounded by actual partition geometry. No detail spans an opening.
 function wall(axis:'x'|'z',fixed:number,start:number,end:number,accent:Key){
  const length=end-start;if(length<.5)return;
  const middle=(start+end)/2;
  const box=(key:Key,t:number,y:number,w:number,h:number,depth=.035)=>{
   if(axis==='x')push(key,fixed,y,t,depth,h,w);else push(key,t,y,fixed,w,h,depth);
  };
  box('lower',middle,.38,length-.05,.48);box('rib',middle,3.16,length-.05,.10);
  const count=Math.max(1,Math.floor(length/2.6)),span=length/count;
  for(let n=0;n<count;n++){
   const t=start+span*(n+.5);
   box('inset',t,1.75,span*.82,1.83,.032);
   box('rib',t-span*.44,1.7,.065,2.5,.046);
   if(n%2===0)box(accent,t,2.82,Math.min(span*.55,1.2),.09,.056);
   // Small vents near each module, kept above navigation height.
   for(let i=0;i<3;i++)box('lower',t,2.32+i*.12,Math.min(span*.4,.85),.035,.05);
  }
 }
 const half=HANGAR_HALF;
 for(const side of [-1,1]){
  wall('x',side*(half-.025),-half+.3,half-.3,side<0?'warm':'cool');
  wall('z',side*(half-.025),-half+.3,half-.3,'cool');
 }
 for(const o of HANGAR_PARTITIONS){
  if(o.width<o.depth){for(const s of [-1,1])wall('x',o.x+s*(o.width/2+.024),o.z-o.depth/2+.05,o.z+o.depth/2-.05,s<0?'warm':'cool');}
  else {for(const s of [-1,1])wall('z',o.z+s*(o.depth/2+.024),o.x-o.width/2+.05,o.x+o.width/2-.05,'soft');}
 }
 // Recessed ceiling fixtures identify each room without shadow maps or dynamic lights.
 for(const zone of HANGAR_ZONES.filter(z=>Math.abs(z.x)>HANGAR_WING_EDGE)){
  const accent=zone.short==='POWER'||zone.short==='MAINT'?'warm':zone.short==='CREW'?'soft':'cool';
  for(const x of [zone.x-3.2,zone.x+3.2])for(const z of [zone.z-zone.d*.26,zone.z+zone.d*.26]){
   push('lower',x,4.67,z,3.4,.14,.48);push(accent,x,4.58,z,3.05,.045,.18);
  }
 }
 const matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),p=new THREE.Vector3(),s=new THREE.Vector3();let total=0;
 for(const [key,parts] of batches){
  const batch=new THREE.InstancedMesh(cube,materials[key],parts.length);
  for(let i=0;i<parts.length;i++){const [x,y,z,w,h,d]=parts[i];matrix.compose(p.set(x,y,z),q,s.set(w,h,d));batch.setMatrixAt(i,matrix);}
  batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();group.add(batch);total+=parts.length;
 }
 root.userData.polishParts=total;root.userData.polishBatches=batches.size;
}
