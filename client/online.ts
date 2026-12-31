import {graphicsProfile} from './graphics.ts';
import {EnvironmentFilterGate} from './graphics-textures.ts';
import * as THREE from 'three';
import { Client,Room } from 'colyseus.js';
import { EYE_HEIGHT } from '../shared/arena.ts';
import { arenaMap,mapId } from '../shared/maps.ts';
import { buildEnvironment } from './environment.ts';
import { buildHangarLayout } from './hangar-layout.ts';
import { Avatar } from './avatar.ts';
import { NET_PROTOCOL,idleInput } from '../shared/net.ts';
import type { Snapshot,PlayerSnapshot,Input } from '../shared/net.ts';
import { ViewModel } from './viewmodel.ts';
import {bindRoster} from './roster.ts';
import {resolveLoadout} from '../shared/loadouts.ts';
import {operatorProfile,classProfile} from '../shared/operators.ts';
import {matchMode,matchOutcome} from '../shared/matches.ts';
import {primaryWeaponId,secondaryWeaponId,weaponProfile} from '../shared/weapons.ts';
import type {SlotId} from '../shared/weapons.ts';
import {populateArmory,describeEquipment} from './armory.ts';
import {HitSparks} from './effects.ts';
import {reconcile,MAX_PENDING} from '../shared/prediction.ts';
import type {PendingMove} from '../shared/prediction.ts';
import {stepController} from '../shared/controller.ts';
import {LocalMotion,PREDICTION_STALE_MS} from './local-motion.ts';
import {AdaptiveResolution,FrameGate,setData,setText,InputCadence,FrameTiming,remotePoseInterval} from './performance.ts';
import {drawRadar} from './radar.ts';
import {makeTouchControls} from './touch.ts';
import {CareerPanel} from './progression.ts';
import {bindPreferences} from './preferences.ts';
import { GameAudio,weaponReloadCue,weaponImpactCue } from './audio.ts';
import {Footsteps,surfaceAt} from './feedback.ts';
import './style.css';
import './online.css';
import './tactical-ui.css';
import {bindArenaPreview,syncLobbyRows} from './interface.ts';
import {bindControlShop,updateControlUI,createControlMarker} from './control-ui.ts';
import {OFFICIAL_SERVER,directServerGameUrl,normalizeServer,chooseEndpoint,waitForServer,joinError} from './connection.ts';

function el<T extends HTMLElement=HTMLElement>(id:string):T{const e=document.getElementById(id);if(!e)throw new Error('Missing '+id);return e as T;}
const viewport=el('viewport'),menu=el('menu'),message=el('message'),joined=el('joined'),joinform=el('joinform'),rejoinbox=el('rejoinbox');
const endpoint=el<HTMLInputElement>('endpoint'),nickname=el<HTMLInputElement>('nickname'),invite=el<HTMLInputElement>('invite');
const quality=el<HTMLSelectElement>('quality'),textureFilter=el<HTMLSelectElement>('texturefilter'),effectDetail=el<HTMLSelectElement>('effectdetail'),sensitivity=el<HTMLInputElement>('sensitivity'),volume=el<HTMLInputElement>('volume');
const buttons=['quick','private','join','reconnect'].map(id=>el<HTMLButtonElement>(id));
const keys=new Set<string>(),allowed=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyF','KeyQ','KeyR','Digit1','Digit2']);
let room:Room|undefined,client:Client|undefined,token='',snapshot:Snapshot|undefined,self:PlayerSnapshot|undefined;
let desiredSlot:SlotId='primary';let sequence=0,pending:PendingMove[]=[],lastJumpSent=false;
const localMotion=new LocalMotion(),inputCadence=new InputCadence();
let active=false,connecting=false,fire=false,aim=false,jumpPulse=false,reloadPulse=false,yaw=0,pitch=0,intentional=false,canRender=true,latency=0,hitTime=0,damageTime=0,lastPing=0,lastSend=0,lastSnapshot=0;
const audio=new GameAudio(),localSteps=new Footsteps();
const params=new URLSearchParams(location.search);
let view:ViewModel|undefined,sparks:HitSparks|undefined,career:CareerPanel|undefined;
const operatorSelection=bindRoster(el<HTMLSelectElement>('operatorselect'),el('operatorcard'),id=>view?.setOperator(id));
const weaponSelect=el<HTMLSelectElement>('weaponselect'),secondarySelect=el<HTMLSelectElement>('secondaryselect'),reduced=el<HTMLInputElement>('reducedmotion'),touchMode=el<HTMLInputElement>('touchmode');touchMode.checked=matchMedia('(pointer:coarse)').matches;
 populateArmory(weaponSelect,secondarySelect);reduced.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;bindPreferences('online',[quality,textureFilter,effectDetail,sensitivity,volume,weaponSelect,secondarySelect,reduced,touchMode]);describeEquipment(weaponSelect,secondarySelect,el('armorydetail'));
const mapSelect=el<HTMLSelectElement>('mapselect');mapSelect.value=mapId(params.get('map'));const refreshArenaPreview=bindArenaPreview(mapSelect,'Live matches');
const updateMapLabel=()=>{const map=arenaMap(snapshot?.map??mapSelect.value);el('mapdescription').textContent=map.description;el('mapname').textContent=map.name;};updateMapLabel();mapSelect.addEventListener('change',updateMapLabel);
const defaultEndpoint=['localhost','127.0.0.1'].includes(location.hostname)?(location.port==='2567'?location.origin:'http://localhost:2567'):OFFICIAL_SERVER;
// Direct hosting intentionally defaults to its own origin, not a previously saved custom host.
const sameServerPage=location.origin===OFFICIAL_SERVER||location.port==='2567'&&['localhost','127.0.0.1'].includes(location.hostname);
let savedEndpoint:string|null=null;try{savedEndpoint=localStorage.getItem('fps-server');nickname.value=localStorage.getItem('fps-guest')||'';}catch{}
endpoint.value=chooseEndpoint(params.get('server'),sameServerPage?null:savedEndpoint,sameServerPage?'':import.meta.env.VITE_GAME_SERVER_URL||'',defaultEndpoint,location.protocol);
invite.value=params.get('room')||'';
function serverUrl(){return normalizeServer(endpoint.value,location.protocol);}
const statusLink=el<HTMLAnchorElement>('server-health-link'),directServerLink=el<HTMLAnchorElement>('direct-server-link'),statusLabel=el('server-check-result'),resetServer=el<HTMLButtonElement>('reset-server'),testServer=el<HTMLButtonElement>('test-server');
let manuallySelectedServer=false;
const savedSelection=endpoint.value;
function syncDirectLink(){directServerLink.href=directServerGameUrl(mapSelect.value);}
syncDirectLink();mapSelect.addEventListener('change',syncDirectLink);
function recoveryHint(phase:'address'|'health'|'matchmaking'){
 return phase==='health'&&location.origin!==OFFICIAL_SERVER?' Try “Play multiplayer on the game server” below: it avoids cross-site browser requests.':'';
}
// Preserve intentional custom servers and invite-link URLs; only recover from a
// stale automatically restored server address after its health check fails.
async function checkServerWithRecovery(url:string,onRetry:(attempt:number,total:number)=>void){
 try{await waitForServer(url,{onRetry});return {url,recovered:false};}
 catch(error){
  const staleSaved=!sameServerPage&&!params.get('server')&&!manuallySelectedServer&&!!savedEndpoint&&url===savedSelection&&url!==defaultEndpoint;
  if(!staleSaved)throw error;
  statusLabel.textContent='Saved server unreachable. Trying the official server instead…';
  await waitForServer(defaultEndpoint,{onRetry});
  endpoint.value=defaultEndpoint;savedEndpoint=null;
  try{localStorage.removeItem('fps-server');}catch{}
  syncStatusLink();return {url:defaultEndpoint,recovered:true};
 }
}
function syncStatusLink(){try{statusLink.href=new URL('/health',serverUrl()).href;}catch{statusLink.href=OFFICIAL_SERVER+'/health';}}
syncStatusLink();endpoint.addEventListener('input',()=>{manuallySelectedServer=true;syncStatusLink();statusLabel.textContent='';});
resetServer.addEventListener('click',()=>{if(connecting||room)return;endpoint.value=defaultEndpoint;manuallySelectedServer=false;savedEndpoint=null;try{localStorage.removeItem('fps-server');}catch{}syncStatusLink();statusLabel.textContent='Default server restored.';});
testServer.addEventListener('click',async()=>{if(connecting||room)return;setBusy(true);statusLabel.textContent='Checking server…';
 try{const result=await checkServerWithRecovery(serverUrl(),(a,n)=>statusLabel.textContent='Checking server… attempt '+a+'/'+n);statusLabel.textContent=result.recovered?'Saved address was unavailable; official server is reachable.':'Server reachable and compatible.';}
 catch(error){statusLabel.textContent=joinError(error,'health')+recoveryHint('health');}finally{setBusy(false);}
});
function setLoadoutLocked(locked:boolean){for(const id of ['operatorselect','weaponselect','secondaryselect'])el<HTMLSelectElement>(id).disabled=locked;el('loadout-lock').hidden=!locked;}
function setBusy(b:boolean){connecting=b;for(const button of buttons)button.disabled=b||!canRender;resetServer.disabled=b;testServer.disabled=b;endpoint.disabled=b;}
function neutral(){return {...idleInput(),yaw,pitch};}
function send(input:Input){try{if(!room)return;const move={...input,slot:desiredSlot,sequence:++sequence};room.send('input',move);lastSend=performance.now();if(self&&active&&self.health>0&&snapshot?.round.phase==='playing'){pending.push({sequence,input:{...input,jump:input.jump&&!lastJumpSent}});pending=pending.slice(-MAX_PENDING);}lastJumpSent=input.jump;}catch{/* closed socket */}}
let touch:ReturnType<typeof makeTouchControls>|undefined;
function pause(){el('game').classList.remove('scoreboard-expanded');active=false;audio.setAmbience();localSteps.reset();touch?.show(false);keys.clear();fire=false;aim=false;jumpPulse=false;reloadPulse=false;pending=[];localMotion.reset(self);inputCadence.reset();send(neutral());menu.hidden=false;if(document.pointerLockElement)document.exitPointerLock();}
function disconnectUI(text:string,offerReconnect:boolean){el('radar-panel').hidden=true;pause();room=undefined;snapshot=undefined;self=undefined;pending=[];localMotion.reset();inputCadence.reset();updateMapLabel();joined.hidden=true;joinform.hidden=false;setLoadoutLocked(false);rejoinbox.hidden=!offerReconnect;message.textContent=text;el('connection').textContent='OFFLINE';setText(el('count'),'0 / 8');el('match-banner').hidden=true;setText(el('human-count'),'0 HUMAN · 0 CPU');el('roomid').textContent='—';el('players').replaceChildren();syncLobbyRows([],'Waiting for players');delete el('players').dataset.signature;el('death').hidden=true;el('round-shop').hidden=true;el('control-hud').hidden=true;el('shop-result').textContent='';}
function attach(next:Room){
 room=next;token=next.reconnectionToken;intentional=false;self=undefined;snapshot=undefined;pending=[];localMotion.reset();inputCadence.reset();lastJumpSent=false;lastSnapshot=performance.now();latency=0;lastPing=0;lastSend=0;
 joinform.hidden=true;joined.hidden=false;setLoadoutLocked(true);rejoinbox.hidden=true;menu.hidden=false;el('sharecode').textContent=next.roomId;el('roomid').textContent=next.roomId;message.textContent='Connected. Enter the arena when ready.';
 next.onMessage('snapshot',(s:Snapshot)=>{
  if(room!==next)return;
  const p=s.players.find(p=>p.id===next.sessionId);if(!p)return;
  if(self&&snapshot&&snapshot.round.round!==s.round.round&&!p.ready)pause();
  const spawnChanged=!self||snapshot?.map!==s.map||snapshot?.round.round!==s.round.round||(self.health<=0&&p.health>0);
  const phaseChanged=snapshot?.round.phase!==s.round.phase;
  if(spawnChanged){yaw=p.yaw;pitch=p.pitch;desiredSlot=p.slot;lastJumpSent=false;}
  const canPredict=active&&p.health>0&&s.round.phase==='playing';
  if(spawnChanged||phaseChanged||!canPredict)pending=[];
  sequence=Math.max(sequence,p.ack);const map=arenaMap(s.map),reconciled=reconcile(p,pending,p.ack,map,p.operator);pending=reconciled.remaining;
  let anchor=reconciled.position;
  // Include the fractional render time after the last unacknowledged input.
  // Jump is an edge on the server, never repeated during this fraction.
  const lastPending=pending[pending.length-1];if(canPredict&&lastPending){const fraction=Math.max(0,Math.min(1/30,(performance.now()-lastSend)/1000));if(fraction>0)anchor=stepController(anchor,{...lastPending.input,jump:false},fraction,map,p.operator);}
  localMotion.correct(anchor,map,spawnChanged||phaseChanged||!canPredict);
  if(!self||p.weapon!==self.weapon){view?.setWeapon(p.weapon);if(self&&active)audio.play('switch');}if(!self||p.operator!==self.operator)view?.setOperator(p.operator);
  if(self&&p.shots>self.shots){audio.play(p.weapon==='pulse'?'shot':p.weapon);view?.fire();}
  if(self&&p.health<self.health){damageTime=.3;audio.play('damage');}
  if(self&&p.reload>0&&self.reload===0&&p.health>0)audio.play(weaponReloadCue(p.weapon));
  if(self&&self.reload>0&&p.reload===0&&p.ammo>self.ammo)audio.play('ready');
  const outcome=matchOutcome(s.round,p);if(outcome&&(p.shots>0||s.round.mode==='control'&&p.ready))career?.match(next.roomId+':'+s.round.round,outcome,p.kills);
  if(!self||snapshot?.map!==s.map||snapshot?.round.round!==s.round.round||p.health<=0||self.health<=0)localSteps.reset();
  if(active&&p.health>0&&s.round.phase==='playing'){audio.setListener(p.x,p.z,yaw);const cue=localSteps.sample(p);if(cue.step)audio.footstep(surfaceAt(s.map,p.x,p.z),undefined,undefined,classProfile(p.operator).footstepGain);if(cue.land)audio.play('land');if(cue.jump)audio.play('jump');}else localSteps.reset();
  if(snapshot?.round.phase!==s.round.phase){if(s.round.phase==='playing')audio.play('roundstart');else if(s.round.phase==='intermission')audio.play('roundend');}
  const mapChanged=!snapshot||snapshot.map!==s.map;self=p;snapshot=s;if(mapChanged){mapSelect.value=mapId(s.map);refreshArenaPreview();updateMapLabel();syncDirectLink();}lastSnapshot=performance.now();updateHud(s,p);
 });
 next.onMessage('hit',(event:{killed:boolean;x:number;y:number;z:number})=>{if(room!==next)return;hitTime=.2;el('hitmarker').style.color=event.killed?'#e5bd7b':'#eee8d7';audio.play(event.killed?'kill':'hit');const id=weaponProfile(self?.weapon).id;sparks?.burst(event.x,event.y,event.z,weaponProfile(id).color,id);audio.play(weaponImpactCue(id));});
 next.onMessage('purchase-result',(result:{ok:boolean})=>{if(room===next)el('shop-result').textContent=result.ok?'Equipment acquired.':'Purchase unavailable.';});
 next.onMessage('pong',(sent:number)=>{latency=Math.round(Math.max(0,performance.now()-sent));});
 next.onError((_code,msg)=>{if(room===next)message.textContent=msg||'Connection error';});
 next.onLeave(()=>{if(room!==next)return;disconnectUI(intentional?'You left the room.':'Connection lost. Reconnect within 15 seconds if the server still has your slot.',!intentional&&!!token);});
}
async function connect(kind:'quick'|'private'|'join'|'reconnect'){
 if(connecting||room)return;setBusy(true);message.textContent='Connecting… a sleeping free server may need time to wake up.';
 let phase:'address'|'health'|'matchmaking'='address';
 try{
  let url=serverUrl();phase='health';syncStatusLink();statusLabel.textContent='Checking server…';
  const checked=await checkServerWithRecovery(url,(a,n)=>{message.textContent='Waking server… attempt '+a+'/'+n;statusLabel.textContent=message.textContent;});url=checked.url;
  statusLabel.textContent=checked.recovered?'Recovered using the official server.':'Server reachable and compatible.';message.textContent='Joining match…';phase='matchmaking';client=new Client(url);const options={name:nickname.value,protocol:NET_PROTOCOL,map:mapId(mapSelect.value),loadout:resolveLoadout({operator:operatorSelection(),primary:primaryWeaponId(weaponSelect.value),secondary:secondaryWeaponId(secondarySelect.value)}),mode:matchMode(el<HTMLSelectElement>('mode').value),bots:Number(el<HTMLSelectElement>('bots').value),rotate:el<HTMLInputElement>('rotate').checked};
  const id=invite.value.trim();
  if(kind==='join'&&!/^[A-Za-z0-9_-]{1,32}$/.test(id))throw new Error('Enter a valid invite code.');
  const publicName=options.mode==='control'?'public_control_'+options.map:options.mode==='team'?'public_team_'+options.map:options.map==='hangar'?'public_arena':'public_'+options.map;
  const next=kind==='quick'?await client.joinOrCreate(publicName,options):kind==='private'?await client.create('invite',options):kind==='join'?await client.joinById(id,options):await client.reconnect(token);
  try{localStorage.setItem('fps-server',url);localStorage.setItem('fps-guest',nickname.value);}catch{}
  attach(next);
 }catch(error){const detail=joinError(error,phase)+recoveryHint(phase);message.textContent='Unable to join: '+detail;statusLabel.textContent=detail;}
 finally{setBusy(false);}
}
async function refreshRooms(){
 const button=el<HTMLButtonElement>('refreshrooms'),list=el('roomlist');button.disabled=true;list.textContent='Checking public rooms…';
 try{const url=new URL(serverUrl());url.protocol=url.protocol==='wss:'?'https:':url.protocol==='ws:'?'http:':url.protocol;
  const response=await fetch(new URL('/rooms',url),{signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error('Directory unavailable');const result=await response.json();if(!Array.isArray(result.rooms))throw new Error('Unexpected directory response');list.replaceChildren();
  for(const r of result.rooms.slice(0,8)){if(!r||!['hangar','relay','district'].includes(r.map)||!['ffa','team','control'].includes(r.mode)||typeof r.id!=='string'||!/^[-_A-Za-z0-9]{1,32}$/.test(r.id)||!Number.isInteger(r.players)||r.players<1||r.players>8)continue;
   const row=document.createElement('button');row.className='secondary room-row';row.type='button';row.textContent=arenaMap(r.map).name+' · '+(r.mode==='control'?'Control':r.mode==='team'?'Team':'FFA')+' · '+r.players+' human / '+(Number.isInteger(r.bots)?r.bots:0)+' CPU';row.disabled=r.players>=8;row.addEventListener('click',()=>{invite.value=r.id;void connect('join');});list.append(row);
  }if(!list.children.length)list.textContent='No public rooms yet. Start Quick play to create one.';
 }catch{list.textContent='Room directory unavailable. Quick play and invite codes still work.';}finally{button.disabled=false;}
}
el('refreshrooms').addEventListener('click',()=>void refreshRooms());
el('quick').addEventListener('click',()=>void connect('quick'));el('private').addEventListener('click',()=>void connect('private'));el('join').addEventListener('click',()=>void connect('join'));el('reconnect').addEventListener('click',()=>void connect('reconnect'));
el('leave').addEventListener('click',()=>{const current=room;intentional=true;token='';pause();disconnectUI('You left the room.',false);if(current)void current.leave().catch(()=>{});});
el('copy').addEventListener('click',async()=>{if(!room)return;const url=new URL(location.href);url.search='';url.searchParams.set('room',room.roomId);url.searchParams.set('map',mapId(snapshot?.map??mapSelect.value));url.searchParams.set('server',serverUrl());try{await navigator.clipboard.writeText(url.href);message.textContent='Invite link copied.';}catch{message.textContent=url.href;}});

function updateHud(s:Snapshot,p:PlayerSnapshot){
 setText(el('weaponname'),weaponProfile(p.weapon).name.toUpperCase());setText(el('stowed'),'['+(p.slot==='primary'?'2':'1')+'] '+weaponProfile(p.stowedWeapon).name+' · '+p.stowedAmmo);setText(el('health'),String(p.health));const cls=classProfile(p.operator);el('healthbar').style.width=Math.min(100,100*p.health/cls.health)+'%';setText(el('class-health-label'),p.operator.toUpperCase()+' · '+cls.health+' MAX');el('health').title=p.health+' / '+cls.health+' HP';setText(el('radar-caption'),'ALLIES · '+cls.radarRange+' M');setText(el('ammo'),String(p.ammo));setText(el('reserve'),String(p.reserve));
 setText(el('weaponstate'),p.health<=0?'OFFLINE':p.reload>0?'RECHARGING':p.ammo===0?'EMPTY':'READY');
 const seconds=Math.ceil(s.round.seconds);const time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');setText(el('matchmode'),s.round.mode==='control'?'CONTROL':s.round.mode==='team'?'TEAM MATCH':'FREE FOR ALL');setText(el('roundinfo'),s.round.phase==='lobby'?'Ready '+s.round.readyCount+'/'+s.round.humanCount+' · waiting for players':s.round.phase==='warmup'?(s.round.mode==='control'?'Buy phase · ':'Starting in ')+seconds+'s':s.round.phase==='intermission'?s.round.winner+' · Next round '+time:'Round '+s.round.round+' · '+time+(s.round.mode!=='ffa'?' · '+s.round.cyan+' : '+s.round.amber+' · '+p.team.toUpperCase():''));setText(el('human-count'),s.round.humanCount+' HUMAN · '+(s.players.length-s.round.humanCount)+' CPU');const ready=el<HTMLButtonElement>('ready');ready.textContent=p.ready?'Ready ✓ (toggle)':'Ready for match';ready.disabled=s.round.phase==='playing'||s.round.phase==='intermission';const banner=el('match-banner');let headline='',detail='';if(s.round.phase==='lobby'){headline='Waiting for ready players';detail=s.round.readyCount+' / '+s.round.humanCount+' ready';}else if(s.round.phase==='warmup'){headline='Match starts in '+seconds;detail=s.round.mode==='control'?'Buy equipment in the menu · one life per round':s.round.mode==='team'?'Team arena':'Free for all';}else if(s.round.phase==='intermission'){const outcome=matchOutcome(s.round,p);headline=outcome==='win'?'VICTORY':outcome==='loss'?'ROUND COMPLETE':'DRAW';detail=s.round.winner+' · '+p.kills+' eliminations / '+p.deaths+' deaths · next lobby '+time;}banner.hidden=!headline;if(headline){setText(el('match-banner-title'),headline);setText(el('match-banner-detail'),detail);}setText(el('count'),s.players.length+' / 8');setText(el('position'),'X '+p.x.toFixed(1)+' / Z '+p.z.toFixed(1));
 el('death').hidden=p.health>0;setText(el('respawn'),s.round.mode==='control'?'Waiting for next round':'Respawn in '+Math.max(0,p.respawn).toFixed(1)+' s');updateControlUI(s,p);
 const signature=s.round.phase+'|'+s.players.map(q=>q.id+':'+q.name+':'+q.operator+':'+q.ready+':'+q.kills+':'+q.deaths+':'+q.team).join('|');const board=el('players');
 if(board.dataset.signature!==signature){board.dataset.signature=signature;
  const rows=s.players.slice().sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths).map(q=>{
  const r=document.createElement('div');r.className='board-row'+(q.id===p.id?' self':'');r.setAttribute('role','listitem');r.dataset.team=q.team;
  const name=document.createElement('span'),kills=document.createElement('span'),deaths=document.createElement('span');name.textContent=(q.team!=='none'?(q.team==='cyan'?'◆ ':'◇ '):'')+q.name+(q.bot?' [BOT]':s.round.phase==='lobby'?(q.ready?' ✓':' · waiting'):'')+(q.id===p.id?' (you)':'');name.dataset.team=q.team;name.title=operatorProfile(q.operator).name;kills.textContent=String(q.kills);deaths.textContent=String(q.deaths);kills.title='Eliminations';deaths.title='Deaths';r.append(name,kills,deaths);return r;
 });board.replaceChildren(...rows);syncLobbyRows(rows,el('roundinfo').textContent??'');}else{const label=document.getElementById('lobby-round');if(label)label.textContent=el('roundinfo').textContent;}

}
function boot(){
 const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'default'});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.autoClear=false;renderer.info.autoReset=false;viewport.append(renderer.domElement);
 const scene=new THREE.Scene();sparks=new HitSparks(scene);const updateMarker=createControlMarker(scene);bindControlShop(id=>{if(room)room.send('purchase',id);});
 const camera=new THREE.PerspectiveCamera(75,1,.06,100);camera.rotation.order='YXZ';camera.position.set(0,EYE_HEIGHT,12);
 touch=makeTouchControls(el('game'),keys,{turn(dx,dy){if(!active)return;const scale=Number(sensitivity.value)*1.2;yaw-=dx*scale;pitch=THREE.MathUtils.clamp(pitch-dy*scale,-1.45,1.45);},jump(){if(active)jumpPulse=true;},reload(){if(active)reloadPulse=true;},swap(){if(active)desiredSlot=desiredSlot==='primary'?'secondary':'primary';},pause(){if(active)pause();}});
 const gun=new ViewModel();view=gun;gun.setOperator(operatorSelection());career=new CareerPanel(id=>gun.setCosmetic(id));
 let selected=arenaMap(mapSelect.value);
 const makeEnvironment=()=>selected.id==='hangar'?buildHangarLayout(scene):buildEnvironment(scene,selected);
 let environment=makeEnvironment();camera.position.set(selected.trainingSpawn.x,EYE_HEIGHT,selected.trainingSpawn.z);
 const avatars=new Map<string,{model:Avatar;shots:number;steps:Footsteps;poseTime:number}>();
 const remotePos=new THREE.Vector3();
 function avatar(p:PlayerSnapshot){
  let a=avatars.get(p.id);if(a)return a;
  const model=new Avatar(p.operator);model.setTeam(p.team);model.setEquipment(p.weapon);model.group.position.set(p.x,p.y,p.z);scene.add(model.group);a={model,shots:p.shots,steps:new Footsteps(),poseTime:1};avatars.set(p.id,a);return a;
 }
 const adaptive=new AdaptiveResolution(),gate=new FrameGate(),frameTiming=new FrameTiming();let autoScale=adaptive.scale,perfSample=0,measuringActive=false;
 const maxAnisotropy=renderer.capabilities.getMaxAnisotropy(),filterGate=new EnvironmentFilterGate();
 function updateGraphics(){const profile=graphicsProfile(quality.value,autoScale,textureFilter.value,effectDetail.value);const filtering=filterGate.sync(environment.root,profile.anisotropy,maxAnisotropy);setData(viewport,'textureScanCount',String(filterGate.scans));sparks?.setDetail(profile.particles);setData(viewport,'textureFiltering',String(filtering));setData(viewport,'particleDetail',String(profile.particles));return profile;}
 function resize(){renderer.setPixelRatio(updateGraphics().scale);renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();gun.resize(camera.aspect);}
 resize();window.addEventListener('resize',resize);quality.addEventListener('change',()=>{adaptive.resetTrend();resize();});textureFilter.addEventListener('change',()=>{updateGraphics();});effectDetail.addEventListener('change',()=>{updateGraphics();});volume.addEventListener('input',()=>audio.setVolume(Number(volume.value)));
 el('ready').addEventListener('click',()=>{if(!room||!self)return;try{room.send('ready',!self.ready);}catch{}});
 el('enter').addEventListener('click',()=>{if(!room||!self){message.textContent='Waiting for the first server update.';return;}try{room.send('ready',true);}catch{}active=true;menu.hidden=true;touch?.show(touchMode.checked);audio.setVolume(Number(volume.value));audio.enable();try{if(!touchMode.checked&&renderer.domElement.requestPointerLock)void Promise.resolve(renderer.domElement.requestPointerLock()).catch(()=>{});}catch{}});
 document.addEventListener('pointerlockchange',()=>{if(active&&!document.pointerLockElement)pause();});
 document.addEventListener('mousemove',e=>{if(!active||document.pointerLockElement!==renderer.domElement)return;const s=Number(sensitivity.value)*(aim||keys.has('KeyQ')?.65:1);yaw-=e.movementX*s;pitch=THREE.MathUtils.clamp(pitch-e.movementY*s,-1.45,1.45);});
 window.addEventListener('keydown',e=>{if(active&&e.code==='Tab'){e.preventDefault();el('game').classList.add('scoreboard-expanded');return;}if(e.code==='Escape'&&active){pause();return;}if(active&&allowed.has(e.code)){e.preventDefault();keys.add(e.code);if(!e.repeat){if(e.code==='Space')jumpPulse=true;if(e.code==='KeyR')reloadPulse=true;if(e.code==='Digit1')desiredSlot='primary';if(e.code==='Digit2')desiredSlot='secondary';}}});
 window.addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Tab')el('game').classList.remove('scoreboard-expanded');});window.addEventListener('blur',()=>{if(active)pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause();});
 renderer.domElement.addEventListener('mousedown',e=>{if(!active)return;e.preventDefault();if(e.button===0)fire=true;if(e.button===2)aim=true;});renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());window.addEventListener('mouseup',e=>{if(e.button===0)fire=false;if(e.button===2)aim=false;});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();canRender=false;pause();setBusy(false);el<HTMLButtonElement>('enter').disabled=true;message.textContent='Graphics context lost. Refresh to restart.';renderer.setAnimationLoop(null);});
 let last=performance.now(),frames=0,elapsed=0,fps=0,radarTime=0;
 renderer.setAnimationLoop(now=>{
  if(!gate.accept(now,active,document.hidden))return;
  if(measuringActive!==active){measuringActive=active;elapsed=0;frames=0;perfSample=0;adaptive.resetTrend();frameTiming.reset();last=now;}
  setData(viewport,'renderMode',active?'active':'menu');setData(viewport,'renderedFrames',String(gate.rendered));setData(viewport,'skippedFrames',String(gate.skipped));
  const frameMs=Math.max(0,now-last),dt=Math.min(.12,frameMs/1000);elapsed+=frameMs/1000;last=now;frames++;if(active)frameTiming.add(frameMs);if(elapsed>=.5){fps=Math.round(frames/elapsed);if(quality.value==='auto'&&active){perfSample+=elapsed;if(perfSample>=3){perfSample=0;const next=adaptive.sample(fps);if(next!==autoScale){autoScale=next;resize();}}}updateGraphics();setData(viewport,'renderScale',String(renderer.getPixelRatio()));const timing=frameTiming.summary();setData(viewport,'frameP95',timing.p95.toFixed(1));setData(viewport,'frameMax',timing.max.toFixed(1));const detail='Frame time p95: '+timing.p95.toFixed(1)+' ms · longest: '+timing.max.toFixed(1)+' ms · slow frames (>33.5 ms): '+timing.slow;if(el('connection').title!==detail)el('connection').title=detail;elapsed=0;frames=0;}
  let f=0,s=0,aiming=false,sprint=false;
  if(active&&self&&self.health>0&&snapshot?.round.phase==='playing'){
   f=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));aiming=aim||keys.has('KeyQ');sprint=(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&f>0&&!aiming;
   yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*1.7;pitch=THREE.MathUtils.clamp(pitch+(Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')))*dt*1.4,-1.45,1.45);yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
  }
  const playing=!!(active&&self&&self.health>0&&snapshot?.round.phase==='playing');
  const input:Input=playing?{forward:f,strafe:s,yaw,pitch,sprint,aim:aiming,jump:jumpPulse||keys.has('Space'),fire:fire||keys.has('KeyF'),reload:reloadPulse||keys.has('KeyR')}:neutral();
  const fresh=playing&&now-lastSnapshot<PREDICTION_STALE_MS;
  if(fresh&&snapshot&&self)localMotion.advance(input,dt,arenaMap(snapshot.map),self.operator);
  if(room&&self&&inputCadence.ready(now,playing)){send(input);jumpPulse=false;reloadPulse=false;}
  setData(viewport,'motionMode',fresh?'render-prediction':playing?'network-hold':'authoritative');
  if(room&&now-lastPing>=2000){lastPing=now;try{room.send('ping',performance.now());}catch{}}
  if(room){const stale=now-lastSnapshot>1500;setText(el('connection'),stale?'NETWORK STALLED':latency+' ms · '+fps+' FPS');setText(el('notice'),stale?'Waiting for server…':'');}else{setText(el('connection'),'OFFLINE');setText(el('notice'),'');}
  updateMarker(snapshot);const nextMap=arenaMap(snapshot?.map??mapSelect.value);
  if(nextMap.id!==selected.id){sparks?.clear();localSteps.reset();for(const a of avatars.values())a.steps.reset();environment.dispose();selected=nextMap;environment=makeEnvironment();camera.position.set(selected.trainingSpawn.x,EYE_HEIGHT,selected.trainingSpawn.z);}
  setData(viewport,'vendorProps',String(environment.root.userData.vendorProps??0));setData(viewport,'hangarBayCount',String(environment.root.userData.hangarBayCount??0));setData(viewport,'hangarBayLoaded',String(environment.root.userData.hangarBayLoaded??0));setData(viewport,'relayBuildings',String(environment.root.userData.relayBuildings??0));setData(viewport,'relayModelProps',String(environment.root.userData.relayModelProps??0));setData(viewport,'relayEquipmentBays',String(environment.root.userData.relayEquipmentBays??0));setData(viewport,'relayDetailProps',String(environment.root.userData.relayDetailProps??0));setData(viewport,'relayBackdropProps',String(environment.root.userData.relayBackdropProps??0));for(const key of ['relayDecks','relayRamps','relayStairs','relaySteps','relayTraversalSolids','relayTraversalBatches'] as const)setData(viewport,key,String(environment.root.userData[key]??0));setData(viewport,'visualStyle',String(environment.root.userData.visualStyle??'legacy'));setData(viewport,'materialTiles',String(environment.root.userData.materialTiles??0));setData(viewport,'architectureParts',String(environment.root.userData.architectureParts??0));setData(viewport,'architectureBatches',String(environment.root.userData.architectureBatches??0));setData(viewport,'architecturePortals',String(environment.root.userData.architecturePortals??0));for(const key of ['districtBuildings','districtDoors','districtFixtures','districtModels','districtDecor'] as const)setData(viewport,key,String(environment.root.userData[key]??0));setData(viewport,'map',selected.id);setData(viewport,'hangarArt',String(environment.root.userData.polishParts??0));
  radarTime+=dt;el('radar-panel').hidden=!active||!self;
  if(active&&self&&snapshot&&radarTime>=.125){radarTime=0;drawRadar(el<HTMLCanvasElement>('radar'),selected,snapshot,self);}
  const present=new Set<string>();
  for(const p of snapshot?.players??[]){
   if(p.id===room?.sessionId)continue;present.add(p.id);
   const a=avatar(p),g=a.model.group;a.model.setEquipment(p.weapon);a.model.setAlive(p.health>0);
   const pos=remotePos.set(p.x,p.y,p.z),dx=pos.x-g.position.x,dz=pos.z-g.position.z,distance=g.position.distanceTo(pos);
   if(distance>4)g.position.copy(pos);else g.position.lerp(pos,Math.min(1,dt*15));
   g.rotation.y=p.yaw;if(p.shots>a.shots){a.model.fire();if(active&&snapshot?.round.phase==='playing'&&p.health>0)audio.playAt(p.weapon==='pulse'?'shot':p.weapon,p.x,p.z,.72);}a.shots=p.shots;
   if(active&&snapshot?.round.phase==='playing'&&p.health>0){const cue=a.steps.sample(p);if(cue.step)audio.footstep(surfaceAt(selected.id,p.x,p.z),p.x,p.z,classProfile(p.operator).footstepGain);if(cue.land)audio.playAt('land',p.x,p.z,.65*classProfile(p.operator).footstepGain);}else a.steps.reset();
   const c=Math.cos(p.yaw),s=Math.sin(p.yaw),speed=distance>4?0:Math.min(9,Math.hypot(dx,dz)*15);
   if(p.health>0){a.poseTime+=dt;const interval=remotePoseInterval(Math.hypot(p.x-camera.position.x,p.z-camera.position.z),renderer.getPixelRatio()<=.75);if(a.poseTime>=interval){a.model.animate(Math.min(.12,a.poseTime),speed,p.grounded,p.pitch,p.reload>0,dx*c-dz*s,dx*s+dz*c,reduced.checked);a.poseTime=0;}}else a.poseTime=1;
  }
  for(const [id,a] of avatars)if(!present.has(id)){scene.remove(a.model.group);a.model.dispose();avatars.delete(id);}
  setData(viewport,'humanAvatars',String([...avatars.values()].filter(a=>a.model.group.userData.human===true).length));setData(viewport,'remotePoses',[...avatars.values()].map(a=>String(a.model.group.userData.pose)).sort().join(','));setData(viewport,'remoteOperators',[...avatars.values()].map(a=>String(a.model.group.userData.operator)).sort().join(','));
  if(self){const local=localMotion.position??self;camera.position.set(local.x,local.y+EYE_HEIGHT,local.z);camera.rotation.set(pitch,yaw,0);}
  audio.setAmbience(active&&self?selected.id:undefined);audio.setListener(camera.position.x,camera.position.z,yaw);
  const nextFov=THREE.MathUtils.lerp(camera.fov,aiming?58:sprint?81:75,1-Math.exp(-dt*12));if(Math.abs(nextFov-camera.fov)>.015){camera.fov=nextFov;camera.updateProjectionMatrix();}gun.update(dt,!reduced.checked&&!!(f||s),sprint,aiming,self?.reload??0,!!self&&self.health>0,reduced.checked);
  hitTime=Math.max(0,hitTime-dt);damageTime=Math.max(0,damageTime-dt);el('hitmarker').style.opacity=String(Math.min(1,hitTime*9));el('damageflash').style.opacity=String(reduced.checked?Math.min(.25,damageTime):Math.min(.7,damageTime*2));el('game').classList.toggle('aim',aiming);
  sparks?.update(dt);setData(viewport,'feedbackStyle','layered');setData(viewport,'effectHits',String(sparks?.hits??0));setData(viewport,'effectParticles',String(sparks?.particles??0));setData(viewport,'footsteps',String(localSteps.count));setData(viewport,'ambientMap',audio.ambientMap);setData(viewport,'audioCues',String(audio.played));renderer.info.reset();renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(gun.scene,gun.camera);setData(viewport,'drawCalls',String(renderer.info.render.calls));setData(viewport,'triangles',String(renderer.info.render.triangles));setData(viewport,'ready','true');
 });
}
try{boot();}catch(error){console.error(error);canRender=false;setBusy(false);message.textContent='WebGL 2 is required. Offline training remains available from the main page.';}
