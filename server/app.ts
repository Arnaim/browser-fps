import { createServer } from 'node:http';
import { RELEASE_VERSION,RELEASE_MILESTONE } from '../shared/release.ts';
import { NET_PROTOCOL } from '../shared/net.ts';
export function createGameServer(multiplayer=false,roomList:()=>unknown[]=()=>[]) {
 return createServer((req,res)=>{
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Access-Control-Allow-Origin','*');
  if(req.method==='GET'&&req.url==='/health'){
   res.writeHead(200);res.end(JSON.stringify({status:'ok',milestone:RELEASE_MILESTONE,version:RELEASE_VERSION,protocol:NET_PROTOCOL,multiplayer}));
  }else if(req.method==='GET'&&req.url==='/rooms'){res.writeHead(200);res.end(JSON.stringify({rooms:roomList()}));}else{res.writeHead(404);res.end(JSON.stringify({error:'Not found'}));}
 });
}
