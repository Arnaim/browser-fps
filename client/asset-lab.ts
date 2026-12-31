import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {environmentCatalog,fittedEnvironmentModel} from './environment-library.ts';
import type {EnvironmentAsset} from './environment-library.ts';
import './asset-lab.css';
const node=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const viewport=node<HTMLDivElement>('asset-view'),select=node<HTMLSelectElement>('asset-select'),pack=node<HTMLSelectElement>('asset-pack'),search=node<HTMLInputElement>('asset-search'),status=node('asset-status'),count=node('asset-count'),name=node('asset-name'),stats=node('asset-stats'),creator=node('asset-creator'),license=node<HTMLAnchorElement>('asset-license'),source=node<HTMLAnchorElement>('asset-source');
async function boot(){
 const {models,totalBytes}=await environmentCatalog();
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x1b2525);
 const camera=new THREE.PerspectiveCamera(39,1,.05,100);
 const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));renderer.outputColorSpace=THREE.SRGBColorSpace;viewport.append(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xe7f3fc,0x91816c,2.1));const sun=new THREE.DirectionalLight(0xffe2ba,2.6);sun.position.set(5,8,4);scene.add(sun);
 const fill=new THREE.DirectionalLight(0xb3d1f2,.8);fill.position.set(-5,4,-6);scene.add(fill);
 const grid=new THREE.GridHelper(14,14,0x61746d,0x3a4744);grid.position.y=-.01;scene.add(grid);
 const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=1;controls.maxDistance=30;
 const render=()=>renderer.render(scene,camera);controls.addEventListener('change',render);
 function resize(){const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render();}
 const observer=new ResizeObserver(resize);observer.observe(viewport);
 let selected:THREE.Group|undefined,request=0;
 async function show(asset:EnvironmentAsset){
  const token=++request;viewport.dataset.status='loading';status.textContent='Loading '+asset.name+'...';name.textContent=asset.name;stats.textContent=asset.triangles.toLocaleString()+' mesh triangles / '+Math.round(asset.bytes/1024)+' KB';creator.textContent=asset.creator+' / '+asset.license;license.href=new URL('assets/environment/'+asset.pack+'/LICENSE.txt',document.baseURI).href;license.hidden=false;source.href=asset.source;source.textContent=asset.sourcePath?'Original asset pack':'Original model';source.hidden=false;
  try{const model=await fittedEnvironmentModel(asset.id,4,'max');if(token!==request)return;
   if(selected)scene.remove(selected);selected=model;scene.add(model);
   const box=new THREE.Box3().setFromObject(model),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());const dimension=Math.max(size.x,size.y,size.z),distance=Math.max(6,dimension*1.9/Math.min(1,camera.aspect));camera.position.set(center.x+distance*.7,center.y+distance*.42,center.z+distance*.78);controls.target.copy(center);controls.minDistance=Math.max(.5,dimension*.23);controls.maxDistance=Math.max(30,dimension*4);controls.update();viewport.dataset.asset=asset.id;viewport.dataset.status='ready';status.textContent='Ready';render();
  }catch(e){if(token===request){viewport.dataset.status='error';status.textContent=e instanceof Error?e.message:'Model failed to load';}}
 }
 function filter(){
  const q=search.value.toLowerCase().trim(),old=select.value,filtered=models.filter(m=>(pack.value==='all'||pack.value===m.pack)&&(!q||m.name.toLowerCase().includes(q)));
  select.replaceChildren(...filtered.map(m=>{const o=document.createElement('option');o.value=m.id;o.textContent=m.name;return o;}));
  count.textContent=filtered.length+' / '+models.length+' models · '+(totalBytes/1048576).toFixed(2)+' MiB library';
  if(filtered.length){select.value=filtered.some(m=>m.id===old)?old:filtered[0].id;const asset=filtered.find(m=>m.id===select.value)!;void show(asset);}else{++request;if(selected){scene.remove(selected);selected=undefined;}viewport.dataset.status='empty';delete viewport.dataset.asset;name.textContent='No matches';stats.textContent='';creator.textContent='';license.hidden=true;source.hidden=true;status.textContent='No models match your search';render();}
 }
 select.addEventListener('change',()=>{const a=models.find(m=>m.id===select.value);if(a)void show(a);});pack.addEventListener('change',filter);search.addEventListener('input',filter);
 camera.position.set(8,6,9);controls.target.set(0,2,0);controls.update();resize();filter();
}
boot().catch(e=>{viewport.dataset.status='error';status.textContent=e instanceof Error?e.message:'Environment library unavailable';});
