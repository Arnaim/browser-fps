// Presentation-only scheduling. Neither scale nor menu frame cadence
// changes server tick, movement substeps, collision or combat parameters.
export function adaptiveScale(current:number,fps:number){if(!Number.isFinite(fps)||fps<=0)return current;if(fps<27)return Math.max(.5,current-.125);if(fps>55)return Math.min(1,current+.125);return current;}
export class AdaptiveResolution{
 scale=.75;private good=0;
 sample(fps:number){
  if(!Number.isFinite(fps)||fps<=0){this.good=0;return this.scale;}
  if(fps<27){this.good=0;this.scale=adaptiveScale(this.scale,fps);}
  else if(fps>55){if(++this.good>=3){this.scale=adaptiveScale(this.scale,fps);this.good=0;}}
  else this.good=0;return this.scale;
 }
 resetTrend(){this.good=0;}
}
export class FrameGate{
 private last=-Infinity;private wasActive=false;private visible=false;
 rendered=0;skipped=0;
 accept(now:number,active:boolean,hidden:boolean){
  if(!Number.isFinite(now)||hidden){this.visible=false;this.skipped++;return false;}
  const changed=!this.visible||this.wasActive!==active;
  if(!changed&&!active&&now-this.last<1000/12-.1){this.skipped++;return false;}
  this.last=now;this.wasActive=active;this.visible=true;this.rendered++;return true;
 }
}
export function inputInterval(activeCombat:boolean){return activeCombat?1000/30:200;}
export function remotePoseInterval(distance:number,lowQuality:boolean){if(!Number.isFinite(distance)||distance<0)return 0;return distance>26?1/12:lowQuality&&distance>14?1/20:0;}
export function setText(node:HTMLElement,value:string){if(node.textContent!==value)node.textContent=value;}
export function setData(node:HTMLElement,key:string,value:string){if(node.dataset[key]!==value)node.dataset[key]=value;}
