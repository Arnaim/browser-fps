import * as THREE from 'three';
import {RELAY_DECKS,RELAY_DECK_HEIGHT,RELAY_TRAVERSAL} from '../shared/relay-vertical.ts';
import type {RelayTraversal} from '../shared/relay-vertical.ts';

// Reused geometry and instancing keep both presets on the same visible cover.
// These exact solids are also used by the training raycaster.
export function addRelayTraversal(root:THREE.Group,blockers:THREE.Mesh[]){
 const group=new THREE.Group();group.name='Relay traversable service decks';root.add(group);
 const cube=new THREE.BoxGeometry(1,1,1);
 const ramp=new THREE.BufferGeometry();
 ramp.setAttribute('position',new THREE.Float32BufferAttribute([
  -.5,0,-.5, .5,0,-.5, .5,1,-.5, -.5,0,.5, .5,0,.5, .5,1,.5
 ],3));
 ramp.setIndex([0,1,4,0,4,3,1,2,5,1,5,4,0,2,1,3,4,5,0,3,5,0,5,2]);
 const wedge=ramp.toNonIndexed();wedge.computeVertexNormals();ramp.dispose();
 const materials={
  frame:new THREE.MeshStandardMaterial({color:0x4b6069,roughness:.85}),
  metal:new THREE.MeshStandardMaterial({color:0x839798,roughness:.81,metalness:.12}),
  warning:new THREE.MeshStandardMaterial({color:0xc7a451,roughness:.9}),
  equipment:new THREE.MeshStandardMaterial({color:0x74816a,roughness:.88}),
  paint:new THREE.MeshStandardMaterial({color:0xe5c46c,roughness:.95}),
  dark:new THREE.MeshStandardMaterial({color:0x364349,roughness:.95})
 };
 type Key=keyof typeof materials;
 type Part={x:number;y:number;z:number;w:number;h:number;d:number;rz?:number;ry?:number};
 const sets=new Map<string,{key:Key;shape:'box'|'ramp';solid:boolean;parts:Part[]}>();
 function add(key:Key,shape:'box'|'ramp',solid:boolean,part:Part){
  const id=key+':'+shape+':'+solid;let set=sets.get(id);
  if(!set){set={key,shape,solid,parts:[]};sets.set(id,set);}set.parts.push(part);
 }
 const key=(o:RelayTraversal):Key=>o.kind==='ramp'||o.kind==='step'?'metal':o.kind==='rail'?'warning':o.kind==='cover'?'equipment':'frame';
 for(const o of RELAY_TRAVERSAL){
  const base=o.baseY??0;
  if(o.ramp){
   add(key(o),'ramp',true,{x:o.x,y:base,z:o.z,w:o.width,h:o.height,d:o.depth,ry:o.ramp.direction===1?0:Math.PI});
   for(let i=1;i<10;i++){
    const t=i/10;
    add('paint','box',false,{x:o.x+o.ramp.direction*(t-.5)*o.width,y:base+t*o.height+.014,z:o.z,w:.10,h:.018,d:o.depth-.18,rz:o.ramp.direction*Math.atan2(o.height,o.width)});
   }
  }else{
   add(key(o),'box',true,{x:o.x,y:base+o.height/2,z:o.z,w:o.width,h:o.height,d:o.depth});
   if(o.kind==='step')add('paint','box',false,{x:o.x,y:base+o.height+.012,z:o.z,w:.09,h:.018,d:o.depth-.16});
   if(o.kind==='cover'){
    for(const z of [o.z-o.depth/2-.006,o.z+o.depth/2+.006])add('dark','box',false,{x:o.x,y:base+.24,z,w:o.width-.15,h:.10,d:.012});
   }
  }
 }
 for(const deck of RELAY_DECKS){
  // Painted access lane and a clearly marked, open front drop-off.
  for(const z of [deck.z-.8,deck.z+.8])add('paint','box',false,{x:0,y:RELAY_DECK_HEIGHT+.012,z,w:11.7,h:.018,d:.06});
  add('paint','box',false,{x:0,y:RELAY_DECK_HEIGHT+.012,z:deck.z-deck.end*1.86,w:3.8,h:.018,d:.12});
 }
 const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),rotation=new THREE.Quaternion();
 for(const set of sets.values()){
  const mesh=new THREE.InstancedMesh(set.shape==='ramp'?wedge:cube,materials[set.key],set.parts.length);
  mesh.name='Relay traversal '+set.key+' '+set.shape+(set.solid?' solid':' paint');
  for(const [i,p] of set.parts.entries()){
   rotation.setFromEuler(new THREE.Euler(0,p.ry??0,p.rz??0));
   mesh.setMatrixAt(i,matrix.compose(position.set(p.x,p.y,p.z),rotation,scale.set(p.w,p.h,p.d)));
  }
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);if(set.solid)blockers.push(mesh);
 }
 root.userData.relayDecks=RELAY_DECKS.length;
 root.userData.relayRamps=RELAY_TRAVERSAL.filter(o=>o.kind==='ramp').length;
 root.userData.relayStairs=RELAY_DECKS.length;
 root.userData.relaySteps=RELAY_TRAVERSAL.filter(o=>o.kind==='step').length;
 root.userData.relayTraversalSolids=RELAY_TRAVERSAL.length;
 root.userData.relayTraversalBatches=sets.size;
}
