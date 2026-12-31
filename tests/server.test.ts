import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp,mkdir,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { RELEASE_VERSION,RELEASE_MILESTONE } from '../shared/release.ts';
import { NET_PROTOCOL } from '../shared/net.ts';
import { createGameServer } from '../server/app.ts';
test('HTTP foundation reports status and rejects unknown routes',async()=>{
 const server=createGameServer();server.listen(0,'127.0.0.1');await once(server,'listening');
 try{const address=server.address();assert.ok(address&&typeof address==='object');const base='http://127.0.0.1:'+address.port;
 const health=await fetch(base+'/health');assert.equal(health.status,200);assert.deepEqual(await health.json(),{status:'ok',milestone:RELEASE_MILESTONE,version:RELEASE_VERSION,protocol:NET_PROTOCOL,multiplayer:false});assert.equal((await fetch(base+'/unknown')).status,404);
 }finally{await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve()));}
});


test('status and room routes accept query parameters without changing payloads or CORS',async()=>{
 const server=createGameServer(true,()=>[{id:'example'}]);server.listen(0,'127.0.0.1');await once(server,'listening');
 try{const address=server.address();assert.ok(address&&typeof address==='object');const base='http://127.0.0.1:'+address.port;
  const health=await fetch(base+'/health?utm_source=chatgpt.com',{headers:{Origin:'https://arnaim.github.io'}});assert.equal(health.status,200);assert.equal(health.headers.get('access-control-allow-origin'),'*');assert.equal((await health.json()).multiplayer,true);
  const rooms=await fetch(base+'/rooms?refresh=1');assert.equal(rooms.status,200);assert.deepEqual(await rooms.json(),{rooms:[{id:'example'}]});
  const preflight=await fetch(base+'/health?cache=0',{method:'OPTIONS',headers:{
   Origin:'https://arnaim.github.io',
   'Access-Control-Request-Method':'GET',
   'Access-Control-Request-Headers':'cache-control'
  }});
  assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'*');
  assert.match(preflight.headers.get('access-control-allow-methods')??'',/GET/);
  assert.match(preflight.headers.get('access-control-allow-headers')??'',/Cache-Control/);
  const directoryPreflight=await fetch(base+'/rooms',{method:'OPTIONS'});
  assert.equal(directoryPreflight.status,204);
  assert.equal((await fetch(base+'/health',{method:'OPTIONS'})).status,204);
  assert.equal((await fetch(base+'/private',{method:'OPTIONS'})).status,404);
  assert.equal((await fetch(base+'/health-unknown?path=/health')).status,404);
 }finally{await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve()));}
});


test('optional built game serves same-origin pages and assets without exposing files or changing health',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'browser-fps-static-'));const root=join(folder,'dist');await mkdir(join(root,'assets'),{recursive:true});await writeFile(join(root,'index.html'),'<html>Training</html>');await writeFile(join(root,'online.html'),'<html>Online</html>');await writeFile(join(root,'assets','game.js'),'console.log("test");');await writeFile(join(folder,'private.txt'),'private');
 const server=createGameServer(true,()=>[],root);server.listen(0,'127.0.0.1');await once(server,'listening');
 try{const address=server.address();assert.ok(address&&typeof address==='object');const base='http://127.0.0.1:'+address.port;
  const home=await fetch(base+'/');assert.equal(home.status,200);assert.equal(home.headers.get('content-type'),'text/html; charset=utf-8');assert.match(await home.text(),/Training/);
  const online=await fetch(base+'/online.html?map=relay');assert.equal(online.status,200);assert.match(await online.text(),/Online/);assert.equal(online.headers.get('cache-control'),'no-store');
  const js=await fetch(base+'/assets/game.js');assert.equal(js.status,200);assert.match(js.headers.get('content-type')??'',/javascript/);
  const head=await fetch(base+'/assets/game.js',{method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');
  for(const path of ['/assets/%2e%2e%2f%2e%2e%2fprivate.txt','/private.txt','/server/index.ts','/assets/unknown.js'])assert.equal((await fetch(base+path)).status,404);
  assert.equal((await fetch(base+'/online.html',{method:'POST'})).status,404);assert.equal((await fetch(base+'/health')).status,200);
 }finally{await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve()));await rm(folder,{recursive:true,force:true});}
});
