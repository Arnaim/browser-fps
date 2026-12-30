import { createServer } from 'node:http';
import { PROTOCOL_VERSION } from '../shared/arena.ts';
export function createGameServer() {
  return createServer((req,res)=>{
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    if(req.method==='GET' && req.url==='/health') {
      res.writeHead(200);
      res.end(JSON.stringify({status:'ok',milestone:1,protocol:PROTOCOL_VERSION,multiplayer:false}));
    } else {
      res.writeHead(404);
      res.end(JSON.stringify({error:'Not found'}));
    }
  });
}
