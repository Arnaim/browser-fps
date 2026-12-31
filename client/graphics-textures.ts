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
