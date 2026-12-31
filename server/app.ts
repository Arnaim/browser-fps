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
  // Browser-controlled cache headers or extensions can cause a CORS
  // preflight. Respond to the health/directory preflight without rejecting
  // an otherwise healthy deployed server as a generic "Failed to fetch".
  if(req.method==='OPTIONS'&&(path==='/health'||path==='/rooms')){
   res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');
   res.setHeader('Access-Control-Allow-Headers','Content-Type, Cache-Control, Pragma');
   res.setHeader('Access-Control-Max-Age','600');
   res.writeHead(204);res.end();
  }else if(req.method==='GET'&&path==='/health'){
   res.writeHead(200);res.end(JSON.stringify({status:'ok',milestone:RELEASE_MILESTONE,version:RELEASE_VERSION,protocol:NET_PROTOCOL,multiplayer}));
  }else if(req.method==='GET'&&path==='/rooms'){res.writeHead(200);res.end(JSON.stringify({rooms:roomList()}));}else if(staticRoot&&await serveGameFile(req,res,path,staticRoot)){return;}else{res.writeHead(404);res.end(JSON.stringify({error:'Not found'}));}
 });
}
