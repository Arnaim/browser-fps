// Validate vendored model bytes and prepare a self-contained, same-origin catalog.
// No network or third-party executable code at build time. Only the pinned, stored ZIP is accepted.
import {readFile,readdir,writeFile,mkdir,rm,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
const source=resolve('assets/environment-library'),target=resolve('public/assets/environment');
const packs=['city','nature','space'];
const catalog=[],licenses=[];
const extraModels=new Map(),extraLicenses=new Map();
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
// The uploaded archive is byte-pinned, uncompressed, and limited to exactly the
// reviewed files. Never use a general unzip command on arbitrary input.
const expansionPath=resolve('browser-fps-environment-expansion.zip');
const expansion=await readFile(expansionPath);
const expectedHash='379be8e26f74a39774e93024cd395a5282466c1c27f4f6a07586ce75050006ae';
assert(createHash('sha256').update(expansion).digest('hex')===expectedHash,'Expansion archive hash mismatch');
const expectedPacks={modular:18,downtown:18,essentials:8,warehouse:20,household:12,conveyor:12,industrial:12};
const entries=new Map();let at=0;
while(at+30<=expansion.length&&expansion.readUInt32LE(at)===0x04034b50){
 const flags=expansion.readUInt16LE(at+6),method=expansion.readUInt16LE(at+8),packed=expansion.readUInt32LE(at+18),size=expansion.readUInt32LE(at+22),n=expansion.readUInt16LE(at+26),extra=expansion.readUInt16LE(at+28);
 const start=at+30+n+extra,end=start+size,name=expansion.toString('utf8',at+30,at+30+n);
 assert(flags===0&&method===0&&packed===size&&end<=expansion.length&&entries.size<108&&!entries.has(name),'Unexpected expansion entry '+name);
 assert(name==='manifest.json'||/^(modular|downtown|essentials|warehouse|household|conveyor|industrial)\/(?:[a-z0-9-]+\.glb|LICENSE\.txt)$/.test(name),'Unsafe expansion path '+name);
 entries.set(name,expansion.subarray(start,end));at=end;
}
assert(entries.size===108&&at+4<=expansion.length&&expansion.readUInt32LE(at)===0x02014b50,'Incomplete expansion archive');
const manifest=JSON.parse(entries.get('manifest.json').toString('utf8'));
assert(manifest.version===1&&Array.isArray(manifest.models)&&manifest.models.length===100&&Array.isArray(manifest.packs)&&manifest.packs.length===7,'Invalid expansion manifest');
const packMeta=new Map();
for(const p of manifest.packs){
 assert(Object.hasOwn(expectedPacks,p.id)&&!packMeta.has(p.id)&&p.selectedModels===expectedPacks[p.id]&&p.license==='CC0-1.0'&&typeof p.creator==='string'&&/^https:\/\/[a-z0-9.-]+\.itch\.io\/[a-z0-9-]+$/i.test(p.source)&&/^[a-f0-9]{64}$/.test(p.archiveSha256),'Invalid expansion pack provenance');
 const notice=entries.get(p.id+'/LICENSE.txt');
 assert(notice&&/CC0|Creative Commons Zero/i.test(notice.toString('utf8')),'Missing CC0 expansion notice '+p.id);
 packMeta.set(p.id,p);extraLicenses.set(p.id,notice);
}
let expansionTotal=0;
for(const file of manifest.models){
 const p=packMeta.get(file.pack),id=file.id;
 assert(p&&typeof id==='string'&&id.startsWith(file.pack+'/')&&/^[a-z0-9-]+\/[a-z0-9-]+\.glb$/.test(id)&&!extraModels.has(id)&&file.license==='CC0-1.0'&&file.creator===p.creator&&file.source===p.source&&typeof file.sourcePath==='string'&&typeof file.name==='string'&&/^[a-f0-9]{64}$/.test(file.sourceSha256),'Invalid expansion model provenance '+id);
 const bytes=entries.get(id);
 assert(bytes&&bytes.length===file.bytes&&bytes.length<=1024*1024,'Invalid expansion model size '+id);
 const hash=createHash('sha256').update(bytes).digest('hex'),gitHash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert(hash===file.sha256&&gitHash===file.blobSha,'Expansion model integrity failure '+id);
 const geometry=inspectGlb(bytes,id);
 assert(geometry.triangles===file.triangles&&geometry.primitives===file.primitives,'Expansion model geometry mismatch '+id);
 extraModels.set(id,bytes);expansionTotal+=bytes.length;total+=bytes.length;
 catalog.push({id,pack:file.pack,name:file.name,bytes:bytes.length,...geometry,license:'CC0-1.0',creator:file.creator,source:file.source,sourcePath:file.sourcePath,sha256:hash});
}
for(const [pack,count] of Object.entries(expectedPacks))assert([...extraModels.keys()].filter(id=>id.startsWith(pack+'/')).length===count,'Expansion pack count mismatch '+pack);
assert(expansionTotal===manifest.totalBytes&&expansionTotal<=24*1024*1024,'Expansion byte budget failure');

catalog.sort((a,b)=>a.id.localeCompare(b.id));
assert(catalog.length===142&&new Set(catalog.map(a=>a.id)).size===142&&total<=25*1024*1024,'Library count or total size budget failed');
if(!process.argv.includes('--check')){
 await rm(target,{recursive:true,force:true});
 await mkdir(target,{recursive:true});
 for(const {pack,source:license} of licenses){await mkdir(join(target,pack),{recursive:true});await copyFile(license,join(target,pack,'LICENSE.txt'));}
 for(const [pack,notice] of extraLicenses){await mkdir(join(target,pack),{recursive:true});await writeFile(join(target,pack,'LICENSE.txt'),notice);}
 for(const item of catalog){const bytes=extraModels.get(item.id);if(bytes)await writeFile(join(target,item.id),bytes);else await copyFile(join(source,item.id),join(target,item.id));}
 await writeFile(join(target,'expansion-provenance.json'),entries.get('manifest.json'));
 await writeFile(join(target,'manifest.json'),JSON.stringify({version:1,models:catalog,totalBytes:total},null,2)+'\n');
}
console.log('Verified '+catalog.length+' CC0 environment models, '+total+' bytes, '+catalog.reduce((n,a)=>n+a.triangles,0)+' source mesh triangles.');
