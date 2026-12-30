import {recordTrainingTarget,recordMatch,COSMETICS,decodeCareer,equip,newCareer} from '../shared/progression.ts';
import type {Career,CosmeticId} from '../shared/progression.ts';
const KEY='browser-fps:career-v1';
export class CareerPanel{
 private career:Career=newCareer();private select:HTMLSelectElement;private label:HTMLElement;private meter:HTMLProgressElement;
 constructor(private onEquip:(id:CosmeticId)=>void){
  this.select=document.getElementById('cosmetic') as HTMLSelectElement;this.label=document.getElementById('careerlevel')!;this.meter=document.getElementById('careerxp') as HTMLProgressElement;
  this.reload();window.addEventListener('storage',e=>{if(e.key===KEY)this.reload();});
  this.select.addEventListener('change',()=>{const selected=this.select.value;this.readLatest();this.career=equip(this.career,selected);this.save();this.render();});
 }
 private readLatest(){try{const saved=localStorage.getItem(KEY);if(saved!==null)this.career=decodeCareer(JSON.parse(saved));}catch{/* Preserve the in-memory career if storage is unavailable. */}}
 private reload(){this.readLatest();this.render();}
 private save(){try{localStorage.setItem(KEY,JSON.stringify(this.career));}catch{/* Local progression optional. */}}
 private render(){const c=this.career;this.label.textContent='Level '+(1+Math.floor(c.xp/100))+' · '+c.xp+' XP';this.meter.value=c.xp%100;document.getElementById('careerstats')!.textContent=c.completedMatches+' matches · '+c.wins+' wins · '+c.eliminations+' eliminations · '+c.trainingTargets+' training targets';
  for(const option of this.select.options){const profile=COSMETICS[option.value as CosmeticId];option.disabled=c.xp<profile.xp;option.textContent=profile.name+(option.disabled?' — '+profile.xp+' XP':'');}
  this.select.value=c.cosmetic;document.documentElement.style.setProperty('--accent',COSMETICS[c.cosmetic].hex);this.onEquip(c.cosmetic);
 }
 trainingTarget(){this.readLatest();this.career=recordTrainingTarget(this.career);this.save();this.render();}
 match(id:string,outcome:'win'|'loss'|'draw',kills:number){this.readLatest();const next=recordMatch(this.career,id,outcome,kills);if(next===this.career)return;this.career=next;this.save();this.render();}
}
