import {canStandAt,stepController} from '../shared/controller.ts';
import type {Controller,MoveInput} from '../shared/controller.ts';
import type {ArenaMap} from '../shared/maps.ts';
export const PREDICTION_STALE_MS=350;
const MAX_CORRECTION=1.25, MAX_CORRECTION_SPEED=2.5, CORRECTION_RATE=9;
// The authoritative server still owns every collision, hit, spawn and score.
// This presentation state advances on render time instead of waiting for a
// 30Hz input send or 15Hz network snapshot. Keep small corrections continuous
// by carrying the difference in a decaying render-only offset.
export class LocalMotion{
 private simulated:Controller|undefined;
 private shown:Controller|undefined;
 private ox=0;private oy=0;private oz=0;private jumpHeld=false;
 get position():Readonly<Controller>|undefined{return this.shown;}
 get correction(){return Math.hypot(this.ox,this.oy,this.oz);}
 reset(p?:Controller){this.simulated=p?{...p}:undefined;this.shown=p?{...p}:undefined;this.ox=0;this.oy=0;this.oz=0;this.jumpHeld=false;}
 correct(p:Controller,map:ArenaMap,hard=false){
  const shown=this.shown;
  if(hard||!shown||Math.hypot(shown.x-p.x,shown.y-p.y,shown.z-p.z)>MAX_CORRECTION||!canStandAt(shown.x,shown.y,shown.z,map)){this.reset(p);return;}
  this.simulated={...p};this.ox=shown.x-p.x;this.oy=shown.y-p.y;this.oz=shown.z-p.z;
 }
 advance(input:MoveInput,dt:number,map:ArenaMap,operator:unknown='vanguard'){
  if(!this.simulated||!this.shown||!Number.isFinite(dt)||dt<=0)return this.shown;
  const t=Math.min(.12,dt);let remaining=t,jump=input.jump&&!this.jumpHeld;this.jumpHeld=input.jump;
  // Small collision-safe substeps, including when a browser drops a frame.
  while(remaining>1e-6){const step=Math.min(1/30,remaining);this.simulated=stepController(this.simulated,{...input,jump},step,map,operator);jump=false;remaining-=step;}
  const magnitude=this.correction,amount=Math.min(magnitude*(1-Math.exp(-CORRECTION_RATE*t)),MAX_CORRECTION_SPEED*t);
  const scale=magnitude<.0005?0:1-amount/magnitude;this.ox*=scale;this.oy*=scale;this.oz*=scale;
  const p=this.simulated,shown={...p,x:p.x+this.ox,y:Math.max(0,p.y+this.oy),z:p.z+this.oz};
  if(!canStandAt(shown.x,shown.y,shown.z,map)){this.ox=this.oy=this.oz=0;this.shown={...p};}
  else this.shown=shown;
  return this.shown;
 }
}
