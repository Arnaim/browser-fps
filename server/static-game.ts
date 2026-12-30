import { stat,realpath } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { resolve,sep,extname } from 'node:path';
import type { IncomingMessage,ServerResponse } from 'node:http';
const mime:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.gltf':'model/gltf+json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8','.woff2':'font/woff2','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'};
// Only the built dist directory is eligible. Never serve sources, package files,
// arbitrary local paths, directory listings, or the matchmaking API.
export async function serveGameFile(req:IncomingMessage,res:ServerResponse,rawPath:string,root:string):Promise<boolean>{
 if(req.method!=='GET'&&req.method!=='HEAD')return false;
 try{
  let path=decodeURIComponent(rawPath);
  if(path==='/')path='/index.html';
  if(!path.startsWith('/')||path.includes('\\')||path.includes('\0')||path.split('/').some(part=>part==='.'||part==='..'||part.startsWith('.')))return false;
  const type=mime[extname(path).toLowerCase()];if(!type)return false;
  const directory=await realpath(root);const file=await realpath(resolve(directory,'.'+path));
  if(!file.startsWith(directory+sep))return false;
  const info=await stat(file);if(!info.isFile())return false;
  res.setHeader('Content-Type',type);res.setHeader('Content-Length',info.size);res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Cache-Control',path.endsWith('.html')?'no-store':'public, max-age=3600');
  res.writeHead(200);if(req.method==='HEAD'){res.end();return true;}
  const stream=createReadStream(file);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);return true;
 }catch{return false;}
}
