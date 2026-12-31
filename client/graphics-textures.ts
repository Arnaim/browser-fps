import * as THREE from 'three';
// The same geometry, textures, lighting and occlusion remain visible at
// every setting. Only sampling quality changes; no material replacement.
// Revisit periodically so asynchronously loaded GLBs receive the same policy.
export function applyEnvironmentFiltering(root:THREE.Object3D,requested:number,maximum:number){
 const limit=Number.isFinite(maximum)?Math.max(1,maximum):1;
 const value=Math.max(1,Math.min(limit,Number.isFinite(requested)?requested:1));
 const seen=new Set<THREE.Texture>();
 root.traverse(node=>{
  if(!(node instanceof THREE.Mesh))return;
  for(const material of Array.isArray(node.material)?node.material:[node.material]){
   if(!(material instanceof THREE.MeshStandardMaterial||material instanceof THREE.MeshBasicMaterial))continue;
   for(const texture of [material.map,material.alphaMap,material instanceof THREE.MeshStandardMaterial?material.normalMap:null,material instanceof THREE.MeshStandardMaterial?material.roughnessMap:null,material instanceof THREE.MeshStandardMaterial?material.metalnessMap:null]){
    if(!texture||seen.has(texture))continue;seen.add(texture);
    if(texture.anisotropy!==value){texture.anisotropy=value;texture.needsUpdate=true;}
   }
  }
 });
 return value;
}

// Map art is immutable after construction except for optional async GLB
// placement. The old periodic full-scene traversal ran twice a second even
// after every texture had already been configured. This gate only scans when
// the map, filtering setting, GPU cap or a successful prop load changes.
const ASSET_REVISIONS=[
 'vendorProps','dockProps','westProps','eastProps','hangarBayLoaded',
 'relayModelProps','relayDetailProps','relayBackdropProps','districtModels'
] as const;
export function environmentAssetRevision(root:THREE.Object3D):number{
 return ASSET_REVISIONS.reduce((sum,key)=>{
  const value=Number(root.userData[key]);
  return sum+(Number.isSafeInteger(value)&&value>0?value:0);
 },0);
}
export class EnvironmentFilterGate {
 private root:THREE.Object3D|undefined;
 private requested=-1;private maximum=-1;private revision=-1;
 scans=0;
 sync(root:THREE.Object3D,requested:number,maximum:number):number{
  const cap=Number.isFinite(maximum)?Math.max(1,maximum):1;
  const filtering=Math.max(1,Math.min(cap,Number.isFinite(requested)?requested:1));
  const revision=environmentAssetRevision(root);
  if(root!==this.root||filtering!==this.requested||cap!==this.maximum||revision!==this.revision){
   applyEnvironmentFiltering(root,filtering,cap);this.scans++;
   this.root=root;this.requested=filtering;this.maximum=cap;this.revision=revision;
  }
  return filtering;
 }
}
