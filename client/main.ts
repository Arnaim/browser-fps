import * as THREE from 'three';
import { ARENA_HALF, EYE_HEIGHT, OBSTACLES, SPAWN, stepPlayer } from '../shared/arena.ts';
import './style.css';

function el<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error('Missing element: ' + id);
  return element as T;
}
const viewport = el('viewport');
const menu = el('menu');
const start = el<HTMLButtonElement>('start');
const message = el('message');
const fps = el('fps');
const position = el('position');
const sensitivity = el<HTMLInputElement>('sensitivity');
const quality = el<HTMLSelectElement>('quality');
const keys = new Set<string>();
const moveKeys = new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']);
let active = false;
let yaw = 0, pitch = 0;
let player = { ...SPAWN };

function boot() {
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'default' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x101b2b);
  viewport.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x101b2b, 26, 65);
  const camera = new THREE.PerspectiveCamera(75, 1, .1, 100);
  camera.rotation.order = 'YXZ';
  scene.add(new THREE.HemisphereLight(0xc5e8ff, 0x1a2330, 2.3));
  const sun = new THREE.DirectionalLight(0xffe5bd, 2);
  sun.position.set(-15, 24, 10);
  scene.add(sun);
  const materials = {
    floor: new THREE.MeshStandardMaterial({color:0x344654,roughness:1}),
    wall: new THREE.MeshStandardMaterial({color:0x425c70,roughness:.9}),
    cover: new THREE.MeshStandardMaterial({color:0x506d82,roughness:.85}),
    trim: new THREE.MeshBasicMaterial({color:0x68e7df}),
    warm: new THREE.MeshBasicMaterial({color:0xffae69})
  };
  function box(x:number,y:number,z:number,w:number,h:number,d:number,material:THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    mesh.position.set(x,y,z);
    scene.add(mesh);
    return mesh;
  }
  const size = ARENA_HALF * 2;
  box(0,-.22,0,size,.4,size,materials.floor);
  const grid = new THREE.GridHelper(size,20,0x68e7df,0x456172);
  grid.position.y=.005;
  scene.add(grid);
  for (const side of [-1,1]) {
    box(side*(ARENA_HALF+.25),2,0,.5,4,size+1,materials.wall);
    box(0,2,side*(ARENA_HALF+.25),size+1,4,.5,materials.wall);
    box(side*(ARENA_HALF-.02),3.6,0,.04,.09,size,materials.trim);
    box(0,3.6,side*(ARENA_HALF-.02),size,.09,.04,materials.trim);
  }
  for(const [i,o] of OBSTACLES.entries()) {
    box(o.x,o.height/2,o.z,o.width,o.height,o.depth,materials.cover);
    box(o.x,o.height+.025,o.z,o.width+.06,.05,o.depth+.06,i%2?materials.trim:materials.warm);
    box(o.x,o.height*.45,o.z+o.depth/2+.01,o.width*.7,.08,.03,materials.trim);
  }
  // Decorative floor-level waypoint only; not a physical obstacle.
  const pad = new THREE.Mesh(new THREE.RingGeometry(1.4,1.5,40),materials.trim);
  pad.rotation.x=-Math.PI/2;pad.position.set(SPAWN.x,.02,SPAWN.z);scene.add(pad);
  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Number(quality.value)));
    renderer.setSize(window.innerWidth,window.innerHeight);
    camera.aspect=window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
  }
  function pause() {
    active=false;keys.clear();menu.hidden=false;
    if(document.pointerLockElement===renderer.domElement) document.exitPointerLock();
  }
  start.addEventListener('click',()=>{
    active=true;menu.hidden=true;message.textContent='';
    if(typeof renderer.domElement.requestPointerLock==='function') {
      try {
        const result=renderer.domElement.requestPointerLock();
        if(result) void result.catch(()=>{message.textContent='Mouse capture unavailable. Use arrow keys to look.';});
      } catch { message.textContent='Mouse capture unavailable. Use arrow keys to look.'; }
    }
  });
  document.addEventListener('pointerlockchange',()=>{
    if(!document.pointerLockElement && active) pause();
  });
  document.addEventListener('pointerlockerror',()=>{message.textContent='Mouse capture unavailable. Use arrow keys to look.';});
  document.addEventListener('mousemove',e=>{
    if(!active || document.pointerLockElement!==renderer.domElement) return;
    const scale=Number(sensitivity.value);
    yaw-=e.movementX*scale;
    pitch=THREE.MathUtils.clamp(pitch-e.movementY*scale,-1.45,1.45);
  });
  window.addEventListener('keydown',e=>{
    if(e.code==='Escape' && active){pause();return;}
    if(active&&moveKeys.has(e.code)){e.preventDefault();keys.add(e.code);}
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{if(active)pause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause();});
  window.addEventListener('resize',resize);
  quality.addEventListener('change',resize);
  renderer.domElement.addEventListener('webglcontextlost',e=>{
    e.preventDefault();pause();start.disabled=true;message.textContent='Graphics context lost. Reload to restart.';
    renderer.setAnimationLoop(null);
  });
  resize();
  let last=performance.now(), elapsed=0, frames=0;
  renderer.setAnimationLoop(now=>{
    const rawDt=Math.max(0,(now-last)/1000);last=now;
    const dt=Math.min(rawDt,.05);
    if(active){
      yaw+=(Number(keys.has('ArrowLeft'))-Number(keys.has('ArrowRight')))*dt*1.7;
      pitch=THREE.MathUtils.clamp(pitch+(Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')))*dt*1.4,-1.45,1.45);
      yaw=THREE.MathUtils.euclideanModulo(yaw+Math.PI,2*Math.PI)-Math.PI;
      player=stepPlayer(player,Number(keys.has('KeyW'))-Number(keys.has('KeyS')),Number(keys.has('KeyD'))-Number(keys.has('KeyA')),yaw,dt);
    }
    camera.position.set(player.x,EYE_HEIGHT,player.z);
    camera.rotation.set(pitch,yaw,0);
    renderer.render(scene,camera);
    frames++;elapsed+=rawDt;
    if(elapsed>=.5){fps.textContent=Math.round(frames/elapsed)+' FPS';position.textContent='X '+player.x.toFixed(1)+' / Z '+player.z.toFixed(1);elapsed=0;frames=0;}
    viewport.dataset.ready='true';
  });
}
try { boot(); } catch (error) {
  console.error(error);
  start.disabled=true;
  message.textContent='Unable to initialize WebGL 2. Try a browser with hardware acceleration enabled.';
}
