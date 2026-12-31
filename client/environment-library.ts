import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export type EnvironmentAsset={id:string;pack:'city'|'nature'|'space'|'modular'|'downtown'|'essentials'|'warehouse'|'household'|'conveyor'|'industrial';name:string;bytes:number;triangles:number;primitives:number;license:'CC0-1.0';creator:string;source:string;sourcePath?:string;sha256:string};
export type EnvironmentCatalog={version:1;models:EnvironmentAsset[];totalBytes:number};
const loader=new GLTFLoader();
const sources=new Map<string,Promise<THREE.Group>>();
let catalog:Promise<EnvironmentCatalog>|undefined;
const assetUrl=(id:string)=>new URL('assets/environment/'+id,document.baseURI).href;
export function environmentCatalog(){
 if(!catalog)catalog=fetch(assetUrl('manifest.json')).then(async r=>{
  if(!r.ok)throw Error('Environment catalog unavailable');
  const value=await r.json() as EnvironmentCatalog;
  if(value.version!==1||!Array.isArray(value.models)||value.models.some(m=>! /^(city|nature|space|modular|downtown|essentials|warehouse|household|conveyor|industrial)\/[a-z0-9-]+\.glb$/.test(m.id)))throw Error('Invalid environment catalog');
  return value;
 }).catch(e=>{catalog=undefined;throw e;});
 return catalog;
}
// Lazy, same-origin loading; no environmental library is downloaded by gameplay unless used.
export async function fittedEnvironmentModel(id:string,size:number,axis:'x'|'y'|'z'|'max'='y',yaw=0){
 if(!Number.isFinite(size)||size<=0||!Number.isFinite(yaw))throw Error('Invalid asset fit');
 const {models}=await environmentCatalog();
 if(!models.some(m=>m.id===id))throw Error('Unknown environment asset '+id);
 let cached=sources.get(id);
 if(!cached){cached=loader.loadAsync(assetUrl(id)).then(g=>g.scene).catch(e=>{sources.delete(id);throw e;});sources.set(id,cached);}
 const model=(await cached).clone(true),holder=new THREE.Group();
 holder.add(model);model.rotation.y+=yaw;holder.updateMatrixWorld(true);
 const extent=new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
 const dimension=axis==='max'?Math.max(extent.x,extent.y,extent.z):extent[axis];
 if(!Number.isFinite(dimension)||dimension<=0)throw Error('Empty environment model '+id);
 holder.scale.setScalar(size/dimension);holder.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(holder),center=box.getCenter(new THREE.Vector3()),result=new THREE.Group();
 holder.position.set(-center.x,-box.min.y,-center.z);result.add(holder);result.userData.environmentAsset=id;return result;
}
