export type TouchActions={turn:(dx:number,dy:number)=>void;jump:()=>void;reload:()=>void;pause:()=>void;swap?:()=>void};
// A single fixed touch layer; joystick and look track different pointer IDs.
export function makeTouchControls(game:HTMLElement,keys:Set<string>,actions:TouchActions){
 const layer=document.createElement('div');layer.id='touch-controls';layer.className='touch-controls';layer.hidden=true;
 const stick=document.createElement('div');stick.id='touch-stick';stick.className='touch-stick';stick.setAttribute('aria-label','Move joystick');
 const knob=document.createElement('div');knob.className='touch-knob';stick.append(knob);
 const look=document.createElement('div');look.id='touch-look';look.className='touch-look';look.setAttribute('aria-label','Drag to look');look.textContent='LOOK';
 const buttons=document.createElement('div');buttons.className='touch-buttons';
 const held=new Set<string>();let moveId:number|undefined,lookId:number|undefined,lastX=0,lastY=0;
 const release=(key:string)=>{if(held.delete(key))keys.delete(key);};const press=(key:string)=>{keys.add(key);held.add(key);};
 function move(x:number,y:number){const rect=stick.getBoundingClientRect(),dx=x-rect.left-rect.width/2,dy=y-rect.top-rect.height/2,max=rect.width*.33,len=Math.hypot(dx,dy),scale=len>max?max/len:1;knob.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;
  for(const [key,value] of [['KeyW',-dy],['KeyS',dy],['KeyA',-dx],['KeyD',dx]] as const){if(value>max*.28)press(key);else release(key);}}
 const stopMove=()=>{moveId=undefined;knob.style.transform='';for(const k of ['KeyW','KeyS','KeyA','KeyD'])release(k);};
 stick.addEventListener('pointerdown',e=>{if(moveId!==undefined)return;e.preventDefault();moveId=e.pointerId;try{stick.setPointerCapture(e.pointerId);}catch{}move(e.clientX,e.clientY);});
 stick.addEventListener('pointermove',e=>{if(e.pointerId===moveId){e.preventDefault();move(e.clientX,e.clientY);}});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,e=>{if((e as PointerEvent).pointerId===moveId)stopMove();});
 look.addEventListener('pointerdown',e=>{if(lookId!==undefined)return;e.preventDefault();lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;try{look.setPointerCapture(e.pointerId);}catch{}});
 look.addEventListener('pointermove',e=>{if(e.pointerId!==lookId)return;e.preventDefault();actions.turn(e.clientX-lastX,e.clientY-lastY);lastX=e.clientX;lastY=e.clientY;});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])look.addEventListener(event,e=>{if((e as PointerEvent).pointerId===lookId)lookId=undefined;});
 const hold=(label:string,key:string)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',label);buttons.append(b);b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}press(key);});for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,e=>{e.preventDefault();release(key);});};
 const tap=(label:string,fn:()=>void)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',label);buttons.append(b);b.addEventListener('click',e=>{e.preventDefault();fn();});};
 hold('FIRE','KeyF');hold('AIM','KeyQ');hold('RUN','ShiftLeft');tap('JUMP',actions.jump);tap('RELOAD',actions.reload);if(actions.swap)tap('SWAP',actions.swap);tap('MENU',actions.pause);
 layer.append(stick,look,buttons);game.append(layer);
 function clear(){stopMove();lookId=undefined;for(const key of [...held])release(key);}
 return {show(visible:boolean){if(layer.hidden===!visible)return;layer.hidden=!visible;if(!visible)clear();},clear};
}
