export type CosmeticId='aurora'|'amber'|'violet'|'frost';
export type Career={xp:number;cosmetic:CosmeticId;awards:string[];trainingTargets:number;completedMatches:number;wins:number;eliminations:number};
export const COSMETICS:Readonly<Record<CosmeticId,{name:string;xp:number;hex:string;color:number}>>={
 aurora:{name:'Aurora',xp:0,hex:'#68e7df',color:0x9aa9b5},amber:{name:'Solar',xp:100,hex:'#ffc36b',color:0xc39b63},violet:{name:'Nebula',xp:250,hex:'#c4a5ff',color:0x967bb4},frost:{name:'Frost',xp:500,hex:'#d9f0ff',color:0xd3e6ee}
};
export const newCareer=():Career=>({xp:0,cosmetic:'aurora',awards:[],trainingTargets:0,completedMatches:0,wins:0,eliminations:0});
const count=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?Math.min(1e7,Math.max(0,Math.floor(v))):0;
export function decodeCareer(value:unknown):Career{
 if(!value||typeof value!=='object'||Array.isArray(value))return newCareer();
 const v=value as Record<string,unknown>;const xp=typeof v.xp==='number'&&Number.isFinite(v.xp)?Math.min(1e7,Math.max(0,Math.floor(v.xp))):0;
 const c=v.cosmetic==='amber'||v.cosmetic==='violet'||v.cosmetic==='frost'?v.cosmetic:'aurora';
 const completedMatches=count(v.completedMatches);
 return {xp,cosmetic:xp>=COSMETICS[c].xp?c:'aurora',trainingTargets:count(v.trainingTargets),completedMatches,wins:Math.min(completedMatches,count(v.wins)),eliminations:count(v.eliminations),awards:Array.isArray(v.awards)?v.awards.filter((x):x is string=>typeof x==='string'&&x.length<=80).slice(-32):[]};
}
export function awardXP(c:Career,amount:number,id?:string):Career{
 if(!Number.isFinite(amount)||amount<=0||id&&c.awards.includes(id))return c;
 return {...c,xp:Math.min(1e7,c.xp+Math.min(200,Math.floor(amount))),awards:id?[...c.awards,id.slice(0,80)].slice(-32):c.awards};
}
export function equip(c:Career,id:unknown):Career{
 if(typeof id!=='string'||!Object.hasOwn(COSMETICS,id)||c.xp<COSMETICS[id as CosmeticId].xp)return c;
 return {...c,cosmetic:id as CosmeticId};
}

export function recordTrainingTarget(c:Career):Career{
 return {...awardXP(c,8),trainingTargets:count(c.trainingTargets+1)};
}
export function recordMatch(c:Career,id:string,outcome:'win'|'loss'|'draw',kills:number):Career{
 if(!id||id.length>80||c.awards.includes(id))return c;
 const n=count(kills),next=awardXP(c,15+Math.min(60,n*4)+(outcome==='win'?15:0),id);
 return {...next,completedMatches:count(c.completedMatches+1),wins:count(c.wins+(outcome==='win'?1:0)),eliminations:count(c.eliminations+n)};
}
