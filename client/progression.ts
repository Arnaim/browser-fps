import {awardXP,COSMETICS,decodeCareer,equip,newCareer} from '../shared/progression.ts';
import type {Career,CosmeticId} from '../shared/progression.ts';
const KEY='browser-fps:career-v1';
export class CareerPanel{
 private career:Career=newCareer();private select:HTMLSelectElement;private label:HTMLElement;private meter:HTMLProgressElement;
 constructor(private onEquip:(id:CosmeticId)=>void){
  this.select=document.getElementById('cosmetic') as HTMLSelectElement;this.label=document.getElementById('careerlevel')!;this.meter=document.getElementById('careerxp') as HTMLProgressElement;
  this.reload();window.addEventListener('storage',e=>{if(e.key===KEY)this.reload();});
  this.select.addEventListener('change',()=>{this.career=equip(this.career,this.select.value);this.save();this.render();});
 }
 private reload(){try{this.career=decodeCareer(JSON.parse(localStorage.getItem(KEY)??'null'));}catch{this.career=newCareer();}this.render();}
 private save(){try{localStorage.setItem(KEY,JSON.stringify(this.career));}catch{/* Local progression optional. */}}
 private render(){const c=this.career;this.label.textContent='Level '+(1+Math.floor(c.xp/100))+' · '+c.xp+' XP';this.meter.value=c.xp%100;
  for(const option of this.select.options){const profile=COSMETICS[option.value as CosmeticId];option.disabled=c.xp<profile.xp;option.textContent=profile.name+(option.disabled?' — '+profile.xp+' XP':'');}
  this.select.value=c.cosmetic;document.documentElement.style.setProperty('--accent',COSMETICS[c.cosmetic].hex);this.onEquip(c.cosmetic);
 }
 award(amount:number,id?:string){const next=awardXP(this.career,amount,id);if(next===this.career)return;this.career=next;this.save();this.render();}
}
