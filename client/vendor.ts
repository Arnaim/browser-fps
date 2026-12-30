import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
type Model='quaternius/pulse-carbine.glb'|'quaternius/spark-projector.glb'|'quaternius/ion-caster.glb'|'quaternius/arc-lance.glb'|'quaternius/flare-launcher.glb'|'quaternius/prism-repeater.glb'|'quaternius/glint-sidearm.glb'|'quaternius/echo-sidearm.glb'|'kenney/astronaut.glb'|'kenney/barrel.glb'|'kenney/satellite-dish.glb'|'kenney/cargo-craft.glb'|'kenney/generator.glb'|'quaternius/solar-panel.glb'|'quaternius/roof-vent.glb';
const cache=new Map<Model,Promise<THREE.Group>>();
const loader=new GLTFLoader();
function source(path:Model){
 let p=cache.get(path);if(!p){p=loader.loadAsync(new URL('assets/vendor/'+path,document.baseURI).href).then(gltf=>gltf.scene);cache.set(path,p);}return p;
}
// Normalize original transforms, then scale and center horizontally, with feet/base at y=0.
export async function fittedModel(path:Model,size:number,axis:'x'|'y'|'z'='y',yaw=0):Promise<THREE.Group>{
 const model=(await source(path)).clone(true),holder=new THREE.Group();holder.add(model);model.rotation.y+=yaw;holder.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(holder),extent=bounds.getSize(new THREE.Vector3());
 if(!Number.isFinite(extent[axis])||extent[axis]<=0)throw Error('Invalid model extent: '+path);
 const scale=size/extent[axis];holder.scale.setScalar(scale);holder.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(holder),center=box.getCenter(new THREE.Vector3());const result=new THREE.Group();
 holder.position.set(-center.x,-box.min.y,-center.z);result.add(holder);result.userData.vendor=true;return result;
}
