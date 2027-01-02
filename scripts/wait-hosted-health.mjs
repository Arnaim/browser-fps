// Hosted release readiness gate. Runs only after Pages has successfully
// deployed. Waits for Render to serve the matching version/protocol.
import assert from 'node:assert/strict';
import {RELEASE_VERSION} from '../shared/release.ts';
import {NET_PROTOCOL} from '../shared/net.ts';

const origin=process.argv[2]??'https://arnaim-browser-fps-server.onrender.com';
const u=new URL(origin);
assert.equal(u.protocol,'https:');
assert.equal(u.pathname,'/');
const sleep=(ms)=>new Promise(resolve=>setTimeout(resolve,ms));
const healthUrl=new URL('/health',u);
let lastError='unknown',payload;
const deadline=Date.now()+240_000;
for(let attempt=1;Date.now()<deadline;attempt++){
 try{
  const response=await fetch(healthUrl,{signal:AbortSignal.timeout(15000),headers:{Origin:'https://arnaim.github.io','Cache-Control':'no-cache'}});
  const body=await response.json();
  if(response.status===200&&body.status==='ok'&&body.multiplayer===true&&body.version===RELEASE_VERSION&&body.protocol===NET_PROTOCOL){
   assert.equal(response.headers.get('access-control-allow-origin'),'*');
   payload=body;
   break;
  }
  lastError='HTTP '+response.status+' / '+JSON.stringify(body);
 }catch(err){lastError=err instanceof Error?err.message:String(err);}
 console.log('Render not ready ('+attempt+'): '+lastError);
 await sleep(7000);
}
assert.ok(payload,'Hosted service did not serve the expected release. Last result: '+lastError);
// Chrome may preflight cross-origin cache-control /health and /rooms requests.
for(const path of ['/health','/rooms']){
 const preflight=await fetch(new URL(path,u),{method:'OPTIONS',signal:AbortSignal.timeout(15000),headers:{
  Origin:'https://arnaim.github.io',
  'Access-Control-Request-Method':'GET',
  'Access-Control-Request-Headers':'cache-control'
 }});
 assert.equal(preflight.status,204,path+' CORS preflight status');
 assert.equal(preflight.headers.get('access-control-allow-origin'),'*',path+' CORS origin');
 assert.match(preflight.headers.get('access-control-allow-methods')??'',/GET/);
 assert.match(preflight.headers.get('access-control-allow-headers')??'',/Cache-Control/i);
}
const directory=await fetch(new URL('/rooms',u),{signal:AbortSignal.timeout(15000)});
assert.equal(directory.status,200);
assert.ok(Array.isArray((await directory.json()).rooms));
const page=await fetch(new URL('/online.html',u),{signal:AbortSignal.timeout(15000)});
assert.equal(page.status,200,'Direct multiplayer page not served by Render');
assert.match(page.headers.get('content-type')??'',/text\/html/);
assert.match(await page.text(),/direct-server-link/);
console.log('HOSTED READY '+JSON.stringify({origin,version:RELEASE_VERSION,protocol:NET_PROTOCOL,multiplayer:true,corsPreflight:true,roomDirectory:true,hostedClient:true}));
