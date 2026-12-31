import {graphicsProfile} from './graphics.ts';
import {EnvironmentFilterGate} from './graphics-textures.ts';
import * as THREE from 'three';
import { EYE_HEIGHT } from '../shared/arena.ts';
import { arenaMap } from '../shared/maps.ts';
import { buildEnvironment } from './environment.ts';
import { HANGAR_LAYOUT,HANGAR_PREVIEW_KEY } from '../shared/hangar-layout.ts';
import { buildHangarLayout,drawLayoutMap,currentLayoutZone } from './hangar-layout.ts';
import { spawnController,stepController } from '../shared/controller.ts';
import {classProfile} from '../shared/operators.ts';
import { freshCombat,beginReload,tryFire,tickCombat,damage,switchEquipment,TARGET_HEALTH,TARGET_RESPAWN } from '../shared/training.ts';
import {weaponProfile,primaryWeaponId,secondaryWeaponId} from '../shared/weapons.ts';
import type {SlotId} from '../shared/weapons.ts';
import {populateArmory,describeEquipment} from './armory.ts';
import {HitSparks,WeaponTrail} from './effects.ts';
import {AdaptiveResolution,FrameGate,FrameTiming,setData,setText} from './performance.ts';
import {frameSteps} from '../shared/presentation.ts';
import {makeTouchControls} from './touch.ts';
import {bindRoster} from './roster.ts';
import {CareerPanel} from './progression.ts';
import {bindPreferences} from './preferences.ts';
import { GameAudio,weaponReloadCue,weaponImpactCue } from './audio.ts';
import {Footsteps,surfaceAt} from './feedback.ts';
import { ViewModel } from './viewmodel.ts';
import {bindArenaPreview} from './interface.ts';
import './style.css';
import './tactical-ui.css';

function el<T extends HTMLElement=HTMLElement>(id:string):T{
 const e=document.getElementById(id);if(!e)throw new Error('Missing element '+id);return e as T;
}
const game=el('game'),viewport=el('viewport'),menu=el('menu'),start=el<HTMLButtonElement>('start'),message=el('message');
const sensitivity=el<HTMLInputElement>('sensitivity'),quality=el<HTMLSelectElement>('quality'),textureFilter=el<HTMLSelectElement>('texturefilter'),effectDetail=el<HTMLSelectElement>('effectdetail'),volume=el<HTMLInputElement>('volume'),threats=el<HTMLInputElement>('threats');
const fps=el('fps'),position=el('position'),ammo=el('ammo'),reserve=el('reserve'),health=el('health'),healthbar=el('healthbar'),scoreEl=el('score'),accuracy=el('accuracy'),weaponstate=el('weaponstate'),notice=el('notice'),hitmarker=el('hitmarker'),damageflash=el('damageflash'),death=el('death'),respawn=el('respawn');
const keys=new Set<string>();
const allowed=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyF','KeyQ','KeyR','KeyK','Digit1','Digit2']);
let active=false,fireHeld=false,aimHeld=false,jumpQueued=false,yaw=0,pitch=0;
const mapKey=new URLSearchParams(location.search).get('map');
const layoutPreview=mapKey===HANGAR_PREVIEW_KEY;
const map=layoutPreview?HANGAR_LAYOUT:arenaMap(mapKey);
let player=spawnController(map),combat=freshCombat(),score=0,hits=0,simulation=0,hitTime=0,damageTime=0,noticeTime=0,emptyTime=0;
const audio=new GameAudio(),footsteps=new Footsteps();
const mapSelect=el<HTMLSelectElement>('mapselect');mapSelect.value=map.id;el('mapname').textContent=map.name;el('mapdescription').textContent=map.description;bindArenaPreview(mapSelect,'Offline practice');
mapSelect.addEventListener('change',()=>{const url=new URL(location.href);url.searchParams.set('map',mapSelect.value);location.assign(url.href);});

function boot(){
 const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'default'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.autoClear=false;renderer.info.autoReset=false;viewport.append(renderer.domElement);
 const scene=new THREE.Scene();const sparks=new HitSparks(scene);
 const camera=new THREE.PerspectiveCamera(75,1,.06,100);camera.rotation.order='YXZ';
 const touchMode=el<HTMLInputElement>('touchmode');touchMode.checked=matchMedia('(pointer:coarse)').matches;
 const touch=makeTouchControls(game,keys,{turn(dx,dy){if(!active)return;const scale=Number(sensitivity.value)*1.2;yaw-=dx*scale;pitch=THREE.MathUtils.clamp(pitch-dy*scale,-1.45,1.45);},jump(){if(active)jumpQueued=true;},reload(){if(active)reload();},swap(){if(active)equipSlot(combat.slot==='primary'?'secondary':'primary');},pause(){if(active)pause();}});
 const view=new ViewModel();const operatorSelection=bindRoster(el<HTMLSelectElement>('operatorselect'),el('operatorcard'),id=>view.setOperator(id));const career=new CareerPanel(id=>view.setCosmetic(id));const weaponSelect=el<HTMLSelectElement>('weaponselect'),secondarySelect=el<HTMLSelectElement>('secondaryselect'),reduced=el<HTMLInputElement>('reducedmotion');
 populateArmory(weaponSelect,secondarySelect);reduced.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;bindPreferences('training',[quality,textureFilter,effectDetail,sensitivity,volume,threats,weaponSelect,secondarySelect,reduced,touchMode]);describeEquipment(weaponSelect,secondarySelect,el('armorydetail'));combat=freshCombat(primaryWeaponId(weaponSelect.value),secondaryWeaponId(secondarySelect.value),operatorSelection());view.setWeapon(combat.weapon);
 for(const select of [weaponSelect,secondarySelect,el<HTMLSelectElement>('operatorselect')])select.addEventListener('change',()=>resetTraining());
 const detailedHangar=map.id==='hangar';
 const environment=detailedHangar?buildHangarLayout(scene):buildEnvironment(scene,map),blockers=environment.blockers;
 const layoutHud=el('layout-hud'),layoutMap=el<HTMLCanvasElement>('layout-map'),layoutZone=el('layout-zone');layoutHud.hidden=!detailedHangar;let layoutMapTimer=0;
 type Drone={group:THREE.Group;body:THREE.Mesh;material:THREE.MeshStandardMaterial;hp:number;down:number;nextPulse:number;originX:number;originZ:number;phase:number;index:number};
 const drones:Drone[]=[];
 const droneShell=new THREE.MeshStandardMaterial({color:0x37475a,metalness:.35,roughness:.6});
 const ringMat=new THREE.MeshBasicMaterial({color:0xffb469});
 const coreGeometry=new THREE.IcosahedronGeometry(.52,1);
 const ringGeometry=new THREE.TorusGeometry(.68,.035,6,20);
 const sideGeometry=new THREE.BoxGeometry(.24,.18,.39);
 for(const [index,[x,z]] of map.drones.entries()){
  const group=new THREE.Group(),material=new THREE.MeshStandardMaterial({color:0xff9e51,emissive:0x9d3210,emissiveIntensity:.6,roughness:.55});
  const body=new THREE.Mesh(coreGeometry,material);group.add(body);
  const ring=new THREE.Mesh(ringGeometry,ringMat);group.add(ring);
  for(const side of [-1,1]){const fin=new THREE.Mesh(sideGeometry,droneShell);fin.position.x=side*.64;group.add(fin);}
  group.position.set(x,EYE_HEIGHT,z);scene.add(group);
  drones.push({group,body,material,hp:TARGET_HEALTH,down:0,nextPulse:7+index*.8,originX:x,originZ:z,phase:index*.7,index});
 }
 const ray=new THREE.Raycaster(),lineRay=new THREE.Raycaster();
 const trace=new WeaponTrail(scene);
 const enemyGeometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));
 const enemyMat=new THREE.LineBasicMaterial({color:0xff9b58,transparent:true,opacity:.85});
 const enemyTrace=new THREE.Line(enemyGeometry,enemyMat);enemyTrace.frustumCulled=false;enemyTrace.visible=false;scene.add(enemyTrace);
 let enemyTime=0;
 function beam(line:THREE.Line,a:THREE.Vector3,b:THREE.Vector3){
  const p=line.geometry.getAttribute('position');p.setXYZ(0,a.x,a.y,a.z);p.setXYZ(1,b.x,b.y,b.z);p.needsUpdate=true;line.visible=true;
 }
 function tell(text:string,seconds=1.1){notice.textContent=text;noticeTime=seconds;}
 function resetPlayer(){footsteps.reset();player=spawnController(map);yaw=0;pitch=0;fireHeld=false;aimHeld=false;jumpQueued=false;damageTime=0;emptyTime=0;for(const d of drones)d.nextPulse=simulation+7+d.index*.8;}
 function resetTraining(){
  combat=freshCombat(weaponSelect.value,secondarySelect.value,operatorSelection());view.setWeapon(combat.weapon);score=0;hits=0;simulation=0;hitTime=0;noticeTime=0;enemyTime=0;trace.clear();enemyTrace.visible=false;sparks.clear();
  resetPlayer();for(const d of drones){d.hp=TARGET_HEALTH;d.down=0;d.group.visible=true;d.material.color.setHex(0xff9e51);d.group.position.set(d.originX,EYE_HEIGHT,d.originZ);}
  tell('Training reset');
 }
 function reload(){const next=beginReload(combat);if(next!==combat){combat=next;audio.play(weaponReloadCue(combat.weapon));tell('Recharging cell',1.3);}}
 function equipSlot(slot:SlotId){const next=switchEquipment(combat,slot);if(next===combat)return;combat=next;view.setWeapon(combat.weapon);audio.play('switch');tell(weaponProfile(combat.weapon).name);}
 function shoot(held:boolean){
  if(combat.health<=0)return;
  if(held&&combat.ammo===0){if(combat.reserve>0){reload();}else if(emptyTime<=0){audio.play('empty');tell('No cells remaining · K resets training',2);emptyTime=.4;}}
  const shot=tryFire(combat,held);combat=shot.state;if(!shot.fired)return;
  audio.play(combat.weapon==='pulse'?'shot':combat.weapon);view.fire();camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
  ray.setFromCamera(new THREE.Vector2(0,0),camera);ray.far=weaponProfile(combat.weapon).reach;
  const visible=drones.filter(d=>d.hp>0);
  const hit=ray.intersectObjects([...blockers,...visible.map(d=>d.body)],false)[0];
  const end=hit?hit.point:ray.ray.at(ray.far,new THREE.Vector3());
  trace.show(camera.position.clone().add(new THREE.Vector3(.22,-.17,-.45).applyQuaternion(camera.quaternion)),end,combat.weapon,reduced.checked);
  const target=hit&&visible.find(d=>d.body===hit.object);
  if(target){
   sparks.burst(end.x,end.y,end.z,weaponProfile(combat.weapon).color,combat.weapon);audio.play(weaponImpactCue(combat.weapon));hits++;target.hp=Math.max(0,target.hp-weaponProfile(combat.weapon).trainingDamage);hitTime=.18;hitmarker.style.color='#eee8d7';audio.play('hit');target.material.color.setHex(0xff5252);
   if(target.hp===0){target.down=TARGET_RESPAWN;target.group.visible=false;score++;career.trainingTarget();hitmarker.style.color='#e5bd7b';audio.play('kill');tell('+1  DRONE DISABLED');}
  }else if(hit?.face){
   const normal=hit.face.normal.clone().transformDirection(hit.object.matrixWorld),surface=surfaceAt(map.id,end.x,end.z);
   if(!reduced.checked)sparks.impact(end.x,end.y,end.z,normal,surface,combat.weapon);
   audio.playAt(surface==='metal'?'impact-metal':'impact-concrete',end.x,end.z,.5);audio.playAt(weaponImpactCue(combat.weapon),end.x,end.z,.55);
  }
  pitch=THREE.MathUtils.clamp(pitch+(combat.weapon==='ion'?.018:combat.weapon==='spark'?.008:.012),-1.45,1.45);
 }
 function updateDrones(dt:number){
  for(const d of drones){
   if(d.hp<=0){d.down=Math.max(0,d.down-dt);if(d.down===0){d.hp=TARGET_HEALTH;d.group.visible=true;d.material.color.setHex(0xff9e51);d.nextPulse=simulation+3;}continue;}
   // Front target stays stationary for training and deterministic browser tests.
   if(d.index>0){d.group.position.x=d.originX+Math.sin(simulation*.8+d.phase)*.38;d.group.position.y=EYE_HEIGHT+Math.sin(simulation*2+d.phase)*.12;}
   d.group.rotation.y=Math.atan2(camera.position.x-d.group.position.x,camera.position.z-d.group.position.z);
   if(!threats.checked||combat.health<=0||simulation<d.nextPulse)continue;
   const origin=d.group.position.clone(),dir=camera.position.clone().sub(origin),dist=dir.length();
   d.nextPulse=simulation+2.9;
   if(dist<.1||dist>12)continue;
   lineRay.set(origin,dir.normalize());lineRay.far=dist-.1;
   if(lineRay.intersectObjects(blockers,false).length)continue;
   beam(enemyTrace,origin,camera.position);enemyTime=.12;
   combat=damage(combat,12);damageTime=.30;audio.playAt('shot',origin.x,origin.z,.75);audio.play('damage');
   if(combat.health===0){fireHeld=false;aimHeld=false;jumpQueued=false;audio.play('empty');}
  }
 }
 const adaptive=new AdaptiveResolution(),gate=new FrameGate(),frameTiming=new FrameTiming();let autoScale=adaptive.scale,perfSample=0,measuringActive=false;
 const maxAnisotropy=renderer.capabilities.getMaxAnisotropy(),filterGate=new EnvironmentFilterGate();
 function updateGraphics(){const profile=graphicsProfile(quality.value,autoScale,textureFilter.value,effectDetail.value);const filtering=filterGate.sync(environment.root,profile.anisotropy,maxAnisotropy);setData(viewport,'textureScanCount',String(filterGate.scans));sparks.setDetail(profile.particles);setData(viewport,'textureFiltering',String(filtering));setData(viewport,'particleDetail',String(profile.particles));return profile;}
 function resize(){renderer.setPixelRatio(updateGraphics().scale);renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();view.resize(camera.aspect);}
 function pause(){active=false;audio.setAmbience();footsteps.reset();combat={...combat,triggerHeld:false,burstRemaining:0};keys.clear();fireHeld=false;aimHeld=false;jumpQueued=false;menu.hidden=false;touch.show(false);start.textContent='Resume training';if(document.pointerLockElement===renderer.domElement)document.exitPointerLock();}
 start.addEventListener('click',()=>{
  audio.setVolume(Number(volume.value));audio.enable();active=true;menu.hidden=true;touch.show(touchMode.checked);message.textContent='';
  if(!touchMode.checked&&typeof renderer.domElement.requestPointerLock==='function'){
   try{void Promise.resolve(renderer.domElement.requestPointerLock()).catch(()=>{message.textContent='Mouse capture unavailable. Use arrow keys to look.';tell('Arrow keys to look · F to fire',3);});}catch{tell('Arrow keys to look · F to fire',3);}
  }
 });
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&active)pause();});
 document.addEventListener('pointerlockerror',()=>{tell('Arrow keys to look · F to fire',3);});
 document.addEventListener('mousemove',e=>{if(!active||document.pointerLockElement!==renderer.domElement||combat.health<=0)return;const scale=Number(sensitivity.value)*(aimHeld||keys.has('KeyQ')?.65:1);yaw-=e.movementX*scale;pitch=THREE.MathUtils.clamp(pitch-e.movementY*scale,-1.45,1.45);});
 renderer.domElement.addEventListener('mousedown',e=>{if(!active)return;if(e.button===0)fireHeld=true;if(e.button===2)aimHeld=true;e.preventDefault();});
 renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
 window.addEventListener('mouseup',e=>{if(e.button===0)fireHeld=false;if(e.button===2)aimHeld=false;});
 window.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&active){pause();return;}
  if(!active||!allowed.has(e.code))return;e.preventDefault();keys.add(e.code);
  if(!e.repeat){if(e.code==='Space')jumpQueued=true;if(e.code==='KeyR')reload();if(e.code==='KeyK')resetTraining();if(e.code==='Digit1')equipSlot('primary');if(e.code==='Digit2')equipSlot('secondary');}
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',()=>{if(active)pause();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause();});
 window.addEventListener('resize',resize);quality.addEventListener('change',()=>{adaptive.resetTrend();resize();});textureFilter.addEventListener('change',()=>{updateGraphics();});effectDetail.addEventListener('change',()=>{updateGraphics();});volume.addEventListener('input',()=>audio.setVolume(Number(volume.value)));
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();start.disabled=true;message.textContent='Graphics context lost. Reload to restart.';renderer.setAnimationLoop(null);});
 resize();let last=performance.now(),elapsed=0,frames=0,hudElapsed=.1;
 function hud(){
  el('weaponname').textContent=weaponProfile(combat.weapon).name.toUpperCase();el('stowed').textContent='['+(combat.slot==='primary'?'2':'1')+'] '+weaponProfile(combat.stowed.weapon).name+' · '+combat.stowed.ammo;ammo.textContent=String(combat.ammo);reserve.textContent=String(combat.reserve);health.textContent=String(combat.health);health.title=combat.health+' / '+classProfile(combat.operator).health+' HP';setText(el('class-health-label'),combat.operator.toUpperCase()+' · '+classProfile(combat.operator).health+' MAX');
  const cls=classProfile(combat.operator);healthbar.style.width=Math.min(100,100*combat.health/cls.health)+'%';healthbar.style.background=combat.health<=cls.health*.3?'#ff7477':'#68e7df';
  scoreEl.textContent=String(score);accuracy.textContent=(combat.shots?Math.round(hits/combat.shots*100):0)+'% accuracy';
  weaponstate.textContent=combat.health<=0?'OFFLINE':combat.reload>0?'RECHARGING':combat.ammo===0?'EMPTY':'READY';
  death.hidden=combat.health>0;respawn.textContent='Respawning in '+Math.max(0,combat.respawn).toFixed(1)+' s';
  hitmarker.style.opacity=String(Math.min(1,hitTime*9));damageflash.style.opacity=String(reduced.checked?Math.min(.25,damageTime):Math.min(.7,damageTime*2));
  if(noticeTime<=0)notice.textContent='';
  position.textContent='X '+player.x.toFixed(1)+' / Z '+player.z.toFixed(1)+' / Y '+player.y.toFixed(1);
 }
 renderer.setAnimationLoop(now=>{
  if(!gate.accept(now,active,document.hidden))return;
  if(measuringActive!==active){measuringActive=active;elapsed=0;frames=0;perfSample=0;adaptive.resetTrend();frameTiming.reset();last=now;}
  setData(viewport,'renderMode',active?'active':'menu');setData(viewport,'renderedFrames',String(gate.rendered));setData(viewport,'skippedFrames',String(gate.skipped));
  const rawDt=Math.max(0,(now-last)/1000);last=now;if(active)frameTiming.add(rawDt*1000);const dt=Math.min(rawDt,.12);
  let moving=false,sprinting=false,aiming=false;
  if(active)for(const dt of frameSteps(rawDt)){
   simulation+=dt;const old=combat;const tick=tickCombat(combat,dt);combat=tick.state;
   if(tick.respawned){view.setWeapon(combat.weapon);resetPlayer();tell('Simulation resumed');}
   if(old.reload>0&&combat.reload===0&&combat.health>0)audio.play('ready');
   hitTime=Math.max(0,hitTime-dt);damageTime=Math.max(0,damageTime-dt);noticeTime=Math.max(0,noticeTime-dt);emptyTime=Math.max(0,emptyTime-dt);
   trace.update(dt);enemyTime=Math.max(0,enemyTime-dt);enemyTrace.visible=enemyTime>0;
   if(combat.health>0){
    aiming=aimHeld||keys.has('KeyQ');const f=Number(keys.has('KeyW'))-Number(keys.has('KeyS')),s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    sprinting=(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&f>0&&!aiming;
    yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*(aiming?1:1.7);
    pitch=THREE.MathUtils.clamp(pitch+(Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')))*dt*1.4,-1.45,1.45);
    yaw=THREE.MathUtils.euclideanModulo(yaw+Math.PI,2*Math.PI)-Math.PI;
    const before=player;player=stepController(player,{forward:f,strafe:s,yaw,sprint:sprinting,jump:jumpQueued,aim:aiming},dt,map,combat.operator);jumpQueued=false;
    moving=Math.hypot(player.x-before.x,player.z-before.z)>.001;
    audio.setListener(player.x,player.z,yaw);const cue=footsteps.sample(player);
    if(cue.jump)audio.play('jump');if(cue.land)audio.play('land');if(cue.step)audio.footstep(surfaceAt(map.id,player.x,player.z),undefined,undefined,classProfile(combat.operator).footstepGain);
   }
   camera.position.set(player.x,player.y+EYE_HEIGHT,player.z);camera.rotation.set(pitch,yaw,0);camera.updateMatrixWorld(true);
   updateDrones(dt);if(combat.health>0)shoot(fireHeld||keys.has('KeyF'));
  }
  camera.position.set(player.x,player.y+EYE_HEIGHT,player.z);camera.rotation.set(pitch,yaw,0);
  const targetFov=aiming?58:sprinting?81:75,nextFov=THREE.MathUtils.lerp(camera.fov,targetFov,Math.min(1,dt*12));if(Math.abs(nextFov-camera.fov)>.015){camera.fov=nextFov;camera.updateProjectionMatrix();}camera.updateMatrixWorld(true);
  audio.setAmbience(active?map.id:undefined);sparks.update(dt);view.update(active?dt:0,!reduced.checked&&moving,sprinting,aiming,combat.reload,combat.health>0,reduced.checked);
  setData(viewport,'feedbackStyle','layered');setData(viewport,'effectHits',String(sparks.hits));setData(viewport,'effectImpacts',String(sparks.impacts));setData(viewport,'effectParticles',String(sparks.particles));setData(viewport,'footsteps',String(footsteps.count));setData(viewport,'ambientMap',audio.ambientMap);setData(viewport,'audioCues',String(audio.played));
  game.classList.toggle('aim',aiming);renderer.info.reset();renderer.clear();renderer.render(scene,camera);renderer.clearDepth();renderer.render(view.scene,view.camera);setData(viewport,'drawCalls',String(renderer.info.render.calls));setData(viewport,'triangles',String(renderer.info.render.triangles));
  frames++;elapsed+=rawDt;if(elapsed>=.5){const measured=Math.round(frames/elapsed);setText(fps,measured+' FPS');if(quality.value==='auto'&&active){perfSample+=elapsed;if(perfSample>=3){perfSample=0;const next=adaptive.sample(measured);if(next!==autoScale){autoScale=next;resize();}}}updateGraphics();setData(viewport,'renderScale',String(renderer.getPixelRatio()));const timing=frameTiming.summary();setData(viewport,'frameP95',timing.p95.toFixed(1));setData(viewport,'frameMax',timing.max.toFixed(1));setData(viewport,'slowFrames',String(timing.slow));elapsed=0;frames=0;}hudElapsed+=rawDt;if(hudElapsed>=.065){hudElapsed=0;hud();}setData(viewport,'vendorProps',String(environment.root.userData.vendorProps??0));setData(viewport,'hangarBayCount',String(environment.root.userData.hangarBayCount??0));setData(viewport,'hangarBayLoaded',String(environment.root.userData.hangarBayLoaded??0));setData(viewport,'relayBuildings',String(environment.root.userData.relayBuildings??0));setData(viewport,'relayModelProps',String(environment.root.userData.relayModelProps??0));setData(viewport,'relayEquipmentBays',String(environment.root.userData.relayEquipmentBays??0));setData(viewport,'relayDetailProps',String(environment.root.userData.relayDetailProps??0));setData(viewport,'relayBackdropProps',String(environment.root.userData.relayBackdropProps??0));for(const key of ['relayDecks','relayRamps','relayStairs','relaySteps','relayTraversalSolids','relayTraversalBatches'] as const)setData(viewport,key,String(environment.root.userData[key]??0));setData(viewport,'visualStyle',String(environment.root.userData.visualStyle??'legacy'));setData(viewport,'materialTiles',String(environment.root.userData.materialTiles??0));setData(viewport,'architectureParts',String(environment.root.userData.architectureParts??0));setData(viewport,'architectureBatches',String(environment.root.userData.architectureBatches??0));setData(viewport,'architecturePortals',String(environment.root.userData.architecturePortals??0));if(detailedHangar){setData(viewport,'dockArt',String(environment.root.userData.dockArt??''));setData(viewport,'dockShip',String(environment.root.userData.dockShip??''));setData(viewport,'dockFixtures',String(environment.root.userData.dockFixtures??0));setData(viewport,'westArt',String(environment.root.userData.westArt??''));setData(viewport,'westFixtures',String(environment.root.userData.westFixtures??0));setData(viewport,'westProps',String(environment.root.userData.westProps??0));setData(viewport,'eastArt',String(environment.root.userData.eastArt??''));setData(viewport,'eastFixtures',String(environment.root.userData.eastFixtures??0));setData(viewport,'eastProps',String(environment.root.userData.eastProps??0));setData(viewport,'polishParts',String(environment.root.userData.polishParts??0));setData(viewport,'polishBatches',String(environment.root.userData.polishBatches??0));}setData(viewport,'relayFixtures',String(environment.root.userData.relayFixtures??0));for(const key of ['districtBuildings','districtDoors','districtFixtures','districtModels','districtDecor'] as const)setData(viewport,key,String(environment.root.userData[key]??0));setData(viewport,'map',layoutPreview?HANGAR_PREVIEW_KEY:map.id);setData(viewport,'ready','true');
  if(detailedHangar){layoutMapTimer+=dt;if(layoutMapTimer>=.1){layoutMapTimer=0;drawLayoutMap(layoutMap,player.x,player.z,yaw);layoutZone.textContent=currentLayoutZone(player.x,player.z).name;}}
 });
}
try{boot();}catch(error){console.error(error);start.disabled=true;message.textContent='Unable to initialize WebGL 2. Try a browser with hardware acceleration enabled.';}
