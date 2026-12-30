import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
const lock=JSON.parse(await readFile('package-lock.json','utf8'));const sections=[];
for(const [path,entry] of Object.entries(lock.packages)){
 if(!path||entry.dev)continue;
 let metadata,names;try{metadata=JSON.parse(await readFile(join(path,'package.json'),'utf8'));names=await readdir(path);}catch(error){if(entry.optional||entry.os||entry.cpu)continue;throw error;}
 const notices=names.filter(n=>/^(licen[cs]e|copying|notice)([._-]|$)/i.test(n)).sort();const texts=[];
 for(const name of notices){try{texts.push(name+'\n'+await readFile(join(path,name),'utf8'));}catch(error){if(error.code!=='EISDIR')throw error;}}
 sections.push(`${metadata.name} ${metadata.version} — ${typeof metadata.license==='string'?metadata.license:'See package license'}\n${texts.join('\n\n')||'No standalone notice included in the installed package.'}`);
}
await mkdir('public',{recursive:true});await writeFile('public/third-party-notices.txt','Browser FPS runtime package notices\nOriginal asset credits and CC0 notices are listed in CREDITS.md and assets/vendor/.\n\n'+sections.join('\n\n========================================\n\n')+'\n');
console.log('Collected runtime notices from '+sections.length+' installed packages.');
