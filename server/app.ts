import { createServer } from 'node:http';
import { serveGameFile } from './static-game.ts';
import { RELEASE_VERSION,RELEASE_MILESTONE } from '../shared/release.ts';
import { NET_PROTOCOL } from '../shared/net.ts';
export function createGameServer(multiplayer=false,roomList:()=>unknown[]=()=>[],staticRoot?:string) {
 return createServer(async(req,res)=>{
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Access-Control-Allow-Origin','*');
  // HTTP status routes must ignore harmless URL query parameters, including
  // link tracking added by external apps. Match the path, not the raw URL.
  const path=(req.url??'').split('?')[0];
  if(req.method==='GET'&&path==='/health'){
   res.writeHead(200);res.end(JSON.stringify({status:'ok',milestone:RELEASE_MILESTONE,version:RELEASE_VERSION,protocol:NET_PROTOCOL,multiplayer}));
  }else if(req.method==='GET'&&path==='/rooms'){res.writeHead(200);res.end(JSON.stringify({rooms:roomList()}));}else if(staticRoot&&await serveGameFile(req,res,path,staticRoot)){return;}else{res.writeHead(404);res.end(JSON.stringify({error:'Not found'}));}
 });
}
