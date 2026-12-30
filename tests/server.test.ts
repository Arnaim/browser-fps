import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createGameServer } from '../server/app.ts';
test('server reports honest health and rejects unknown routes', async()=>{
 const server=createGameServer();
 server.listen(0,'127.0.0.1'); await once(server,'listening');
 try {
  const address=server.address();
  assert.ok(address && typeof address==='object');
  const base='http://127.0.0.1:'+address.port;
  const health=await fetch(base+'/health');
  assert.equal(health.status,200);
  assert.deepEqual(await health.json(),{status:'ok',milestone:1,protocol:1,multiplayer:false});
  assert.equal((await fetch(base+'/unknown')).status,404);
  assert.equal((await fetch(base+'/health',{method:'POST'})).status,404);
 } finally { await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve())); }
});
