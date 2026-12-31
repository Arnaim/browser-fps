// Validate vendored model bytes and prepare a self-contained, same-origin catalog.
// No network, archive extraction, or third-party executable code at build time.
import {readFile,readdir,writeFile,mkdir,rm,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
const source=resolve('assets/environment-library'),target=resolve('public/assets/environment');
const packs=['city','nature','space'];
const catalog=[],licenses=[];
let total=0;
function assert(ok,message){if(!ok)throw Error(message);}
function inspectGlb(bytes,id){
 assert(bytes.length>=28&&bytes.readUInt32LE(0)===0x46546c67&&bytes.readUInt32LE(4)===2&&bytes.readUInt32LE(8)===bytes.length,'Invalid GLB '+id);
 const jsonLength=bytes.readUInt32LE(12),end=20+jsonLength;
 assert(jsonLength%4===0&&end+8<=bytes.length&&bytes.readUInt32LE(16)===0x4e4f534a,'Invalid JSON chunk '+id);
 const gltf=JSON.parse(bytes.toString('utf8',20,end));
 const binLength=bytes.readUInt32LE(end);
 assert(binLength%4===0&&bytes.readUInt32LE(end+4)===0x004e4942&&end+8+binLength===bytes.length,'Invalid BIN chunk '+id);
 assert(gltf.asset?.version==='2.0'&&gltf.buffers?.length===1&&!gltf.buffers[0].uri&&gltf.buffers[0].byteLength<=binLength,'External or invalid buffer '+id);
 assert((gltf.images??[]).every(i=>!i.uri&&Number.isInteger(i.bufferView)&&i.bufferView>=0&&i.bufferView<(gltf.bufferViews??[]).length&&['image/png','image/jpeg'].includes(i.mimeType)),'External or invalid image '+id);
 assert((gltf.bufferViews??[]).every(v=>v.buffer===0&&Number.isSafeInteger(v.byteLength)&&v.byteLength>=0&&Number.isSafeInteger(v.byteOffset??0)&&(v.byteOffset??0)>=0&&(v.byteOffset??0)+v.byteLength<=gltf.buffers[0].byteLength),'Out-of-bounds buffer view '+id);
 assert((gltf.meshes??[]).length>0&&Array.isArray(gltf.nodes)&&gltf.nodes.length>0,'Empty model '+id);
 let triangles=0,primitives=0;
 for(const mesh of gltf.meshes)for(const p of mesh.primitives??[]){
  const mode=p.mode??4,a=gltf.accessors?.[p.indices??p.attributes?.POSITION];
  assert(mode===4&&Number.isSafeInteger(a?.count)&&a.count>0&&a.count%3===0,'Unsupported mesh primitive '+id);
  triangles+=a.count/3;primitives++;
 }
 assert(triangles>0&&triangles<=30000&&primitives<=160,'Model geometry exceeds budget '+id);
 return {triangles,primitives};
}
for(const pack of packs){
 const dir=join(source,pack),names=(await readdir(dir)).sort(),seen=new Set();
 const license=await readFile(join(dir,'LICENSE.txt'),'utf8');
 assert(/CC0|Creative Commons Zero/i.test(license),'Missing CC0 notice '+pack);
 licenses.push({pack,source:join(dir,'LICENSE.txt')});
 for(const name of names.filter(n=>/^manifest-[a-z0-9-]+\.json$/.test(n))){
  const manifest=JSON.parse(await readFile(join(dir,name),'utf8'));
  assert(manifest.license==='CC0-1.0'&&/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(manifest.source)&&/^[a-f0-9]{40}$/.test(manifest.ref)&&typeof manifest.creator==='string'&&Array.isArray(manifest.files),'Invalid provenance '+name);
  for(const file of manifest.files){
   assert(/^[a-z0-9-]+\.glb$/.test(file.path)&&!seen.has(file.path)&&typeof file.sourcePath==='string'&&/^[a-f0-9]{40}$/.test(file.blobSha),'Invalid or duplicate model '+pack+'/'+file.path);
   seen.add(file.path);
   const bytes=await readFile(join(dir,file.path)),id=pack+'/'+file.path;
   const gitHash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
   assert(bytes.length===file.bytes&&gitHash===file.blobSha&&bytes.length<=512*1024,'Byte integrity or size budget failure '+id);
   const geometry=inspectGlb(bytes,id);total+=bytes.length;
   catalog.push({id,pack,name:file.path.replace(/\.glb$/,'').replaceAll('-',' '),bytes:bytes.length,...geometry,license:'CC0-1.0',creator:manifest.creator,source:'https://github.com/'+manifest.source+'/blob/'+manifest.ref+'/'+file.sourcePath,sha256:createHash('sha256').update(bytes).digest('hex')});
  }
 }
 assert(seen.size>0&&names.filter(n=>n.endsWith('.glb')).every(n=>seen.has(n)),'Unregistered model '+pack);
}
catalog.sort((a,b)=>a.id.localeCompare(b.id));
assert(catalog.length>=42&&total<=5*1024*1024,'Library count or total size budget failed');
if(!process.argv.includes('--check')){
 await rm(target,{recursive:true,force:true});
 await mkdir(target,{recursive:true});
 for(const {pack,source:license} of licenses){await mkdir(join(target,pack),{recursive:true});await copyFile(license,join(target,pack,'LICENSE.txt'));}
 for(const item of catalog)await copyFile(join(source,item.id),join(target,item.id));
 await writeFile(join(target,'manifest.json'),JSON.stringify({version:1,models:catalog,totalBytes:total},null,2)+'\n');
}
console.log('Verified '+catalog.length+' CC0 environment models, '+total+' bytes, '+catalog.reduce((n,a)=>n+a.triangles,0)+' source mesh triangles.');
