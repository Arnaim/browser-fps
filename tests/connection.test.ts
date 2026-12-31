import {test} from 'node:test';
import assert from 'node:assert/strict';
import {OFFICIAL_SERVER,directServerGameUrl,normalizeServer,chooseEndpoint,waitForServer,joinError} from '../client/connection.ts';
import {NET_PROTOCOL} from '../shared/net.ts';
const health=()=>new Response(JSON.stringify({status:'ok',multiplayer:true,protocol:NET_PROTOCOL}),{status:200});
test('server origin normalization preserves secure custom origins and rejects stale insecure addresses',()=>{
 assert.equal(normalizeServer('wss://example.org/','https:'),'https://example.org');
 assert.equal(normalizeServer('ws://localhost:2567','http:'),'http://localhost:2567');
 assert.throws(()=>normalizeServer('http://localhost:2567','https:'));
 assert.throws(()=>normalizeServer('https://example.org/health','https:'));
 assert.equal(chooseEndpoint(null,'http://localhost:2567','',OFFICIAL_SERVER,'https:'),OFFICIAL_SERVER);
 assert.equal(chooseEndpoint('https://example.org',OFFICIAL_SERVER,'',OFFICIAL_SERVER,'https:'),'https://example.org');
});
test('cold-start and transient network failure retry health only',async()=>{
 let calls=0;const retries:number[]=[];
 const fetcher=async()=>{calls++;if(calls===1)throw new TypeError('Failed to fetch');if(calls===2)return new Response('Starting',{status:503});return health();};
 await waitForServer(OFFICIAL_SERVER,{fetcher,retryMs:0,onRetry:n=>retries.push(n)});
 assert.equal(calls,3);assert.deepEqual(retries,[2,3]);
});
test('incompatible server is not retried; persistent network error is actionable',async()=>{
 let calls=0;await assert.rejects(waitForServer(OFFICIAL_SERVER,{fetcher:async()=>{calls++;return new Response(JSON.stringify({status:'ok',multiplayer:true,protocol:NET_PROTOCOL-1}));},retryMs:0}),/versions differ/);assert.equal(calls,1);
 await assert.rejects(waitForServer(OFFICIAL_SERVER,{fetcher:async()=>{throw new TypeError('Failed to fetch');},attempts:2,retryMs:0}),/Could not reach the game server/);
 assert.match(joinError(new TypeError('Failed to fetch'),'matchmaking'),/health check passed/);
});

test('official direct-hosted multiplayer link retains only the selected map, never a stale server address',()=>{
 assert.equal(directServerGameUrl('district'),OFFICIAL_SERVER+'/online.html?map=district');
 assert.equal(directServerGameUrl('relay'),OFFICIAL_SERVER+'/online.html?map=relay');
 assert.equal(directServerGameUrl('hangar'),OFFICIAL_SERVER+'/online.html?map=hangar');
 assert.equal(directServerGameUrl('https://example.invalid'),OFFICIAL_SERVER+'/online.html');
});
test('unreachable health check explains the attempted address and likely browser/network causes',async()=>{
 await assert.rejects(waitForServer('https://unreachable.example',{fetcher:async()=>{throw new TypeError('Failed to fetch');},retryMs:0,attempts:2}),
  /https:\/\/unreachable\.example\/health.*DNS, TLS, privacy protection or cross-site blocking/);
 await assert.rejects(waitForServer('https://unreachable.example',{fetcher:async()=>{throw new DOMException('Timed out','TimeoutError');},retryMs:0,attempts:1}),
  /The request timed out/);
});
