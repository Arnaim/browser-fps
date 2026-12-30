import * as THREE from 'three';
import { Client,Room } from 'colyseus.js';
import { ARENA_HALF,EYE_HEIGHT,OBSTACLES } from '../shared/arena.ts';
import { NET_PROTOCOL,idleInput } from '../shared/net.ts';
import type { Snapshot,PlayerSnapshot,Input } from '../shared/net.ts';
import { ViewModel } from './viewmodel.ts';
import { GameAudio } from './audio.ts';
import './style.css';
import './online.css';

function el<T extends HTMLElement=HTMLElement>(id:string):T{const e=document.getElementById(id);if(!e)throw new Error('Missing '+id);return e as T;}
const viewport=el('viewport'),menu=el('menu'),message=el('message'),joined=el('joined'),joinform=el('joinform'),rejoinbox=el('rejoinbox');
const endpoint=el<HTMLInputElement>('endpoint'),nickname=el<HTMLInputElement>('nickname'),invite=el<HTMLInputElement>('invite');
const quality=el<HTMLSelectElement>('quality'),sensitivity=el<HTMLInputElement>('sensitivity'),volume=el<HTMLInputElement>('volume');
const buttons=['quick','private','join','reconnect'].map(id=>el<HTMLButtonElement>(id));
const keys=new Set<string>(),allowed=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyF','KeyQ','KeyR']);
let room:Room|undefined,client:Client|undefined,token='',snapshot:Snapshot|undefined,self:PlayerSnapshot|undefined;
let active=false,connecting=false,fire=false,aim=false,jumpPulse=false,reloadPulse=false,yaw=0,pitch=0,intentional=false,canRender=true,latency=0,hitTime=0,damageTime=0,lastPing=0,lastSend=0,lastSnapshot=0;
const audio=new GameAudio();
const params=new URLSearchParams(location.search);
try{endpoint.value=params.get('server')||localStorage.getItem('fps-server')||import.meta.env.VITE_GAME_SERVER_URL||(['localhost','127.0.0.1'].includes(location.hostname)?'http://localhost:2567':'');nickname.value=localStorage.getItem('fps-guest')||'';}catch{endpoint.value=params.get('server')||'';}
invite.value=params.get('room')||'';
function serverUrl():string{
 const u=new URL(endpoint.value.trim());
 if(u.username||u.password||u.search||u.hash||u.pathname!=='/')throw new Error('Use the base server URL without a path or credentials.');
 if(u.protocol!=='https:'&&u.protocol!=='wss:'&&!(location.protocol!=='https:'&&['localhost','127.0.0.1'].includes(u.hostname)&&['http:','ws:'].includes(u.protocol)))throw new Error('Use a secure HTTPS server URL (HTTP allowed only for local testing).');
 return u.origin;
}
function setBusy(b:boolean){connecting=b;for(const button of buttons)button.disabled=b||!canRender;}
function neutral(){return {...idleInput(),yaw,pitch};}
function send(input:Input){try{room?.send('input',input);}catch{/* closed socket */}}
function pause(){active=false;keys.clear();fire=false;aim=false;jumpPulse=false;reloadPulse=false;send(neutral());menu.hidden=false;if(document.pointerLockElement)document.exitPointerLock();}
function disconnectUI(text:string,offerReconnect:boolean){pause();room=undefined;snapshot=undefined;self=undefined;joined.hidden=true;joinform.hidden=false;rejoinbox.hidden=!offerReconnect;message.textContent=text;el('connection').textContent='OFFLINE';el('count').textContent='0 / 8';el('roomid').textContent='—';el('players').replaceChildren();el('death').hidden=true;}
function attach(next:Room){
 room=next;token=next.reconnectionToken;intentional=false;self=undefined;snapshot=undefined;lastSnapshot=performance.now();latency=0;lastPing=0;lastSend=0;
 joinform.hidden=true;joined.hidden=false;rejoinbox.hidden=true;menu.hidden=false;el('sharecode').textContent=next.roomId;el('roomid').textContent=next.roomId;message.textContent='Connected. Enter the arena when ready.';
 next.onMessage('snapshot',(s:Snapshot)=>{
  if(room!==next)return;
  const p=s.players.find(p=>p.id===next.sessionId);if(!p)return;
  if(!self||(self.health<=0&&p.health>0)){yaw=p.yaw;pitch=p.pitch;}
  if(self&&p.shots>self.shots){audio.play('shot');view?.fire();}
  if(self&&p.health<self.health){damageTime=.3;audio.play('damage');}
  if(self&&p.reload>0&&self.reload===0&&p.health>0)audio.play('reload');
  if(self&&self.reload>0&&p.reload===0&&p.ammo>self.ammo)audio.play('ready');
  self=p;snapshot=s;lastSnapshot=performance.now();updateHud(s,p);
 });
 next.onMessage('hit',(event:{killed:boolean})=>{hitTime=.2;audio.play(event.killed?'kill':'hit');});
 next.onMessage('pong',(sent:number)=>{latency=Math.round(Math.max(0,performance.now()-sent));});
 next.onError((_code,msg)=>{if(room===next)message.textContent=msg||'Connection error';});
 next.onLeave(()=>{if(room!==next)return;disconnectUI(intentional?'You left the room.':'Connection lost. Reconnect within 15 seconds if the server still has your slot.',!intentional&&!!token);});
}
async function connect(kind:'quick'|'private'|'join'|'reconnect'){
 if(connecting||room)return;setBusy(true);message.textContent='Connecting… a sleeping free server may need time to wake up.';
 try{
  const url=serverUrl();client=new Client(url);const options={name:nickname.value,protocol:NET_PROTOCOL};
  try{localStorage.setItem('fps-server',url);localStorage.setItem('fps-guest',nickname.value);}catch{}
  const id=invite.value.trim();
  if(kind==='join'&&!/^[A-Za-z0-9_-]{1,32}$/.test(id))throw new Error('Enter a valid invite code.');
  const next=kind==='quick'?await client.joinOrCreate('public_arena',options):kind==='private'?await client.create('invite',options):kind==='join'?await client.joinById(id,options):await client.reconnect(token);
  attach(next);
 }catch(error){message.textContent='Unable to join: '+(error instanceof Error?error.message:'Check the server URL and try again.');}
 finally{setBusy(false);}
}
el('quick').addEventListener('click',()=>void connect('quick'));el('private').addEventListener('click',()=>void connect('private'));el('join').addEventListener('click',()=>void connect('join'));el('reconnect').addEventListener('click',()=>void connect('reconnect'));
el('leave').addEventListener('click',()=>{const current=room;intentional=true;token='';pause();disconnectUI('You left the room.',false);if(current)void current.leave().catch(()=>{});});
el('copy').addEventListener('click',async()=>{if(!room)return;const url=new URL(location.href);url.search='';url.searchParams.set('room',room.roomId);url.searchParams.set('server',serverUrl());try{await navigator.clipboard.writeText(url.href);message.textContent='Invite link copied.';}catch{message.textContent=url.href;}});
let view:ViewModel|undefined;
function updateHud(s:Snapshot,p:PlayerSnapshot){
 el('health').textContent=String(p.health);el('healthbar').style.width=p.health+'%';el('ammo').textContent=String(p.ammo);el('reserve').textContent=String(p.reserve);
 el('weaponstate').textContent=p.health<=0?'OFFLINE':p.reload>0?'RECHARGING':p.ammo===0?'EMPTY':'READY';
 el('count').textContent=s.players.length+' / 8';el('position').textContent='X '+p.x.toFixed(1)+' / Z '+p.z.toFixed(1);
 el('death').hidden=p.health>0;el('respawn').textContent='Respawn in '+Math.max(0,p.respawn).toFixed(1)+' s';
 const rows=s.players.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths).map(q=>{
  const r=document.createElement('div');r.className='board-row'+(q.id===p.id?' self':'');
  const name=document.createElement('span'),score=document.createElement('span');name.textContent=q.name+(q.id===p.id?' (you)':'');score.textContent=q.kills+' / '+q.deaths;r.append(name,score);return r;
 });el('players').replaceChildren(...rows);
}
function boot(){
 const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'default'});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.autoClear=false;viewport.append(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x101b2b);scene.fog=new THREE.Fog(0x101b2b,26,65);
 const camera=new THREE.PerspectiveCamera(75,1,.06,100);camera.rotation.order='YXZ';camera.position.set(0,EYE_HEIGHT,12);
 const gun=new ViewModel();view=gun;
 scene.add(new THREE.HemisphereLight(0xc5e8ff,0x1a2330,2.3));const sun=new THREE.DirectionalLight(0xffe5bd,2);sun.position.set(-15,24,10);scene.add(sun);
 const mats={floor:new THREE.MeshStandardMaterial({color:0x344654}),wall:new THREE.MeshStandardMaterial({color:0x425c70}),cover:new THREE.MeshStandardMaterial({color:0x506d82}),trim:new THREE.MeshBasicMaterial({color:0x68e7df})};
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);scene.add(mesh);}
 const size=ARENA_HALF*2;box(0,-.22,0,size,.4,size,mats.floor);const grid=new THREE.GridHelper(size,20,0x68e7df,0x456172);grid.position.y=.005;scene.add(grid);
 for(const side of [-1,1]){box(side*(ARENA_HALF+.25),2,0,.5,4,size+1,mats.wall);box(0,2,side*(ARENA_HALF+.25),size+1,4,.5,mats.wall);box(side*(ARENA_HALF-.02),3.6,0,.04,.09,size,mats.trim);box(0,3.6,side*(ARENA_HALF-.02),size,.09,.04,mats.trim);}
 for(const o of OBSTACLES){box(o.x,o.height/2,o.z,o.width,o.height,o.depth,mats.cover);box(o.x,o.height+.025,o.z,o.width+.06,.05,o.depth+.06,mats.trim);}
 const avatars=new Map<string,THREE.Group>(),bodyGeo=new THREE.CapsuleGeometry(.35,.85,4,8),headGeo=new THREE.SphereGeometry(.25,10,8),visorGeo=new THREE.BoxGeometry(.37,.1,.10),bodyMat=new THREE.MeshStandardMaterial({color:0xca784d,metalness:.35,roughness:.65}),headMat=new THREE.MeshStandardMaterial({color:0x9db1c4}),visorMat=new THREE.MeshBasicMaterial({color:0xffcc79});
 function avatar(p:PlayerSnapshot){
  let g=avatars.get(p.id);if(g)return g;
  g=new THREE.Group();const body=new THREE.Mesh(bodyGeo,bodyMat),head=new THREE.Mesh(headGeo,headMat),visor=new THREE.Mesh(visorGeo,visorMat);
  body.position.y=.75;head.position.y=1.51;visor.position.set(0,1.52,-.23);g.add(body,head,visor);g.position.set(p.x,p.y,p.z);scene.add(g);avatars.set(p.id,g);return g;
 }
 function resize(){renderer.setPixelRatio(Number(quality.value));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();gun.resize(camera.aspect);}
 resize();window.addEventListener('resize',resize);quality.addEventListener('change',resize);volume.addEventListener('input',()=>audio.setVolume(Number(volume.value)));
 el('enter').addEventListener('click',()=>{if(!room||!self){message.textContent='Waiting for the first server update.';return;}active=true;menu.hidden=true;audio.setVolume(Number(volume.value));audio.enable();try{if(renderer.domElement.requestPointerLock)void Promise.resolve(renderer.domElement.requestPointerLock()).catch(()=>{});}catch{}});
 document.addEventListener('pointerlockchange',()=>{if(active&&!document.pointerLockElement)pause();});
 document.addEventListener('mousemove',e=>{if(!active||document.pointerLockElement!==renderer.domElement)return;const s=Number(sensitivity.value)*(aim||keys.has('KeyQ')?.65:1);yaw-=e.movementX*s;pitch=THREE.MathUtils.clamp(pitch-e.movementY*s,-1.45,1.45);});
 window.addEventListener('keydown',e=>{if(e.code==='Escape'&&active){pause();return;}if(active&&allowed.has(e.code)){e.preventDefault();keys.add(e.code);if(!e.repeat){if(e.code==='Space')jumpPulse=true;if(e.code==='KeyR')reloadPulse=true;}}});
 window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{if(active)pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause();});
 renderer.domElement.addEventListener('mousedown',e=>{if(!active)return;e.preventDefault();if(e.button===0)fire=true;if(e.button===2)aim=true;});renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());window.addEventListener('mouseup',e=>{if(e.button===0)fire=false;if(e.button===2)aim=false;});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();canRender=false;pause();setBusy(false);el<HTMLButtonElement>('enter').disabled=true;message.textContent='Graphics context lost. Refresh to restart.';renderer.setAnimationLoop(null);});
 let last=performance.now(),frames=0,elapsed=0,fps=0,hadSelf=false;
 renderer.setAnimationLoop(now=>{
  const dt=Math.min(.05,Math.max(0,(now-last)/1000));elapsed+=Math.max(0,(now-last)/1000);last=now;frames++;if(elapsed>=.5){fps=Math.round(frames/elapsed);elapsed=0;frames=0;}
  let f=0,s=0,aiming=false,sprint=false;
  if(active&&self&&self.health>0){
   f=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));aiming=aim||keys.has('KeyQ');sprint=(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&f>0&&!aiming;
   yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*1.7;pitch=THREE.MathUtils.clamp(pitch+(Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')))*dt*1.4,-1.45,1.45);yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
  }
  if(room&&self&&now-lastSend>=1000/30){lastSend=now;send(active&&self.health>0?{forward:f,strafe:s,yaw,pitch,sprint,aim:aiming,jump:jumpPulse||keys.has('Space'),fire:fire||keys.has('KeyF'),reload:reloadPulse||keys.has('KeyR')}:neutral());jumpPulse=false;reloadPulse=false;}
  if(room&&now-lastPing>=2000){lastPing=now;try{room.send('ping',performance.now());}catch{}}
  if(room){const stale=now-lastSnapshot>1500;el('connection').textContent=stale?'NETWORK STALLED':latency+' ms · '+fps+' FPS';el('notice').textContent=stale?'Waiting for server…':'';}else{el('connection').textContent='OFFLINE';el('notice').textContent='';}
  const present=new Set<string>();
  for(const p of snapshot?.players??[]){if(p.id===room?.sessionId)continue;present.add(p.id);const g=avatar(p);g.visible=p.health>0;const pos=new THREE.Vector3(p.x,p.y,p.z);if(g.position.distanceTo(pos)>4)g.position.copy(pos);else g.position.lerp(pos,Math.min(1,dt*15));g.rotation.y=p.yaw;}
  for(const [id,g] of avatars)if(!present.has(id)){scene.remove(g);avatars.delete(id);}
  if(self){const dest=new THREE.Vector3(self.x,self.y+EYE_HEIGHT,self.z);if(!hadSelf||camera.position.distanceTo(dest)>3)camera.position.copy(dest);else camera.position.lerp(dest,Math.min(1,dt*18));camera.rotation.set(pitch,yaw,0);hadSelf=true;}else hadSelf=false;
  camera.fov=THREE.MathUtils.lerp(camera.fov,aiming?58:sprint?81:75,Math.min(1,dt*12));camera.updateProjectionMatrix();gun.update(dt,!!(f||s),sprint,aiming,self?.reload??0,!!self&&self.health>0);
  hitTime=Math.max(0,hitTime-dt);damageTime=Math.max(0,damageTime-dt);el('hitmarker').style.opacity=String(Math.min(1,hitTime*9));el('damageflash').style.opacity=String(Math.min(.7,damageTime*2));el('game').classList.toggle('aim',aiming);
  renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(gun.scene,gun.camera);viewport.dataset.ready='true';
 });
}
try{boot();}catch(error){console.error(error);canRender=false;setBusy(false);message.textContent='WebGL 2 is required. Offline training remains available from the main page.';}
