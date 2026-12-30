import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { RELEASE_VERSION,RELEASE_MILESTONE } from '../shared/release.ts';
import { NET_PROTOCOL } from '../shared/net.ts';
import { createGameServer } from '../server/app.ts';
test('HTTP foundation reports status and rejects unknown routes',async()=>{
 const server=createGameServer();server.listen(0,'127.0.0.1');await once(server,'listening');
 try{const address=server.address();assert.ok(address&&typeof address==='object');const base='http://127.0.0.1:'+address.port;
 const health=await fetch(base+'/health');assert.equal(health.status,200);assert.deepEqual(await health.json(),{status:'ok',milestone:RELEASE_MILESTONE,version:RELEASE_VERSION,protocol:NET_PROTOCOL,multiplayer:false});assert.equal((await fetch(base+'/unknown')).status,404);
 }finally{await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve()));}
});
