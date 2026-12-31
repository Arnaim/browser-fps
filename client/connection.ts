import {serverCompatibility} from '../shared/net.ts';
export const OFFICIAL_SERVER='https://arnaim-browser-fps-server.onrender.com';
// Serving the multiplayer client from the SAME origin as the Colyseus server
// avoids a second cross-site request from Pages, which privacy extensions or
// network policies can block even when the server itself is healthy.
export function directServerGameUrl(map:string){
 const target=new URL('/online.html',OFFICIAL_SERVER);
 if(map==='hangar'||map==='relay'||map==='district')target.searchParams.set('map',map);
 return target.href;
}
const loopback=(hostname:string)=>['localhost','127.0.0.1','[::1]'].includes(hostname);
export function normalizeServer(raw:string,pageProtocol:string){
 let url:URL;try{url=new URL(raw.trim());}catch{throw Error('Enter a valid server URL.');}
 if(url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('Use the base server URL without a path or credentials.');
 if(url.protocol==='wss:')url.protocol='https:';else if(url.protocol==='ws:')url.protocol='http:';
 if(url.protocol!=='https:'&&!(url.protocol==='http:'&&pageProtocol!=='https:'&&loopback(url.hostname)))throw Error('Use a secure HTTPS server URL (HTTP is allowed only for local testing).');
 return url.origin;
}
export function chooseEndpoint(explicit:string|null,saved:string|null,configured:string,defaultUrl:string,pageProtocol:string){
 if(explicit!==null&&explicit.trim())return explicit;
 for(const value of [saved,configured,defaultUrl]){if(value)try{return normalizeServer(value,pageProtocol);}catch{/* stale or insecure stored URL */}}
 return defaultUrl;
}
export type HealthOptions={fetcher?:typeof fetch;attempts?:number;timeoutMs?:number;retryMs?:number;onRetry?:(attempt:number,total:number)=>void};
const sleep=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
export async function waitForServer(origin:string,options:HealthOptions={}){
 const fetcher=options.fetcher??fetch,attempts=options.attempts??3,timeoutMs=options.timeoutMs??35000,retryMs=options.retryMs??1500;
 let problem='Server unreachable';
 for(let i=0;i<attempts;i++){
  if(i>0){options.onRetry?.(i+1,attempts);await sleep(retryMs);}
  let response:Response|undefined,payload:unknown;
  try{response=await fetcher(new URL('/health',origin),{signal:AbortSignal.timeout(timeoutMs),cache:'no-store'});if(response.ok)payload=await response.json();}
  catch(error){
   if(error instanceof Error&&(error.name==='TimeoutError'||error.name==='AbortError'))problem='The request timed out';
   else if(error instanceof TypeError)problem='The browser could not make the request (DNS, TLS, privacy protection or cross-site blocking)';
   else problem='Network or browser connection error';
   continue;
  }
  if(!response.ok){problem='HTTP '+response.status;if(response.status>=500||response.status===429)continue;throw Error('Server health check returned '+problem+'. Check the server URL.');}
  const compatibility=serverCompatibility(payload);
  if(compatibility==='incompatible')throw Error('Client and server versions differ. Refresh this page after the update finishes.');
  if(compatibility!=='compatible')throw Error('Multiplayer service unavailable. Offline training is still available.');
  return payload;
 }
 throw Error('Could not reach the game server ('+new URL('/health',origin).href+'): '+problem+'. Check the selected server address; a deployed server can still be unreachable from this browser.');
}
export function joinError(error:unknown,phase:'address'|'health'|'matchmaking'){
 const detail=error instanceof Error?error.message:String(error);
 if(phase==='matchmaking'&&/failed to fetch|network|timeout|websocket|connection/i.test(detail))return 'Server health check passed, but matchmaking or the game socket could not connect. Check your network or browser restrictions, then retry. ('+detail+')';
 return detail||'Check the server address and try again.';
}
