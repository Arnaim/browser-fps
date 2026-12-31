import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dirname,resolve} from 'node:path';
const expected='07c8fd050fc52692e86cd67e5b0dffaab3606336d4d0fb32ca5a42a91e62a670';
const names=new Set(['quaternius/pulse-carbine.glb','quaternius/spark-projector.glb','quaternius/ion-caster.glb','quaternius/arc-lance.glb','quaternius/flare-launcher.glb','quaternius/prism-repeater.glb','quaternius/glint-sidearm.glb','quaternius/echo-sidearm.glb','kenney/astronaut.glb','kenney/barrel.glb','kenney/satellite-dish.glb','kenney/cargo-craft.glb','kenney/generator.glb','quaternius/solar-panel.glb','quaternius/roof-vent.glb','licenses/quaternius-space.txt','licenses/quaternius-guns.txt','licenses/kenney-space.txt','manifest.json']);
const bytes=await readFile(new URL('../browser-fps-assets.zip',import.meta.url)).catch(()=>{throw Error('Missing browser-fps-assets.zip. Upload the prepared CC0 model bundle to the repository root.');});
if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Asset bundle hash mismatch; use the exact prepared ZIP.');
const root=resolve('public/assets/vendor');const entries=new Map();let at=0;
// The prepared archive uses only uncompressed, ASCII-named regular files.
while(at+30<=bytes.length&&bytes.readUInt32LE(at)===0x04034b50){
 const flags=bytes.readUInt16LE(at+6),method=bytes.readUInt16LE(at+8),packed=bytes.readUInt32LE(at+18),size=bytes.readUInt32LE(at+22),n=bytes.readUInt16LE(at+26),extra=bytes.readUInt16LE(at+28);
 const start=at+30+n+extra,end=start+size,name=bytes.toString('utf8',at+30,at+30+n);
 if(flags!==0||method!==0||packed!==size||end>bytes.length||!names.has(name)||entries.has(name))throw Error('Unexpected asset archive entry: '+name);
 entries.set(name,bytes.subarray(start,end));at=end;
}
if(entries.size!==names.size)throw Error('Incomplete prepared bundle.');
const manifest=JSON.parse(entries.get('manifest.json').toString('utf8'));
for(const file of manifest.files){
 const b=entries.get(file.path);if(!b||file.license!=='CC0-1.0'||b.length!==file.bytes||createHash('sha256').update(b).digest('hex')!==file.sha256)throw Error('Invalid asset: '+file.path);
}
for(const [name,b] of entries){const destination=resolve(root,name);await mkdir(dirname(destination),{recursive:true});await writeFile(destination,b);}
console.log('Verified and extracted 15 CC0 GLB models and original license notices.');

await import('./prepare-environment-library.mjs');
