import type {ArenaMap} from '../shared/maps.ts';
import type {Controller} from '../shared/controller.ts';
import type {Point} from '../shared/arena.ts';
import type {Team} from '../shared/matches.ts';
import {opponents} from '../shared/matches.ts';
import {idleInput,targetHit} from '../shared/net.ts';
import type {Input} from '../shared/net.ts';
import {navigationFor} from '../shared/navigation.ts';
import {weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
export type VirtualParticipant={id:string;slot:number;team:Team;position:Controller;health:number;weapon:WeaponId;ammo:number;reserve:number};
export type BotBrain={route:Point[];index:number;nextThink:number;patrol:number;lastPosition?:Point;visibleId?:string;lastSeen?:Point;seenTick:number;reactTick:number;stuck:number};
export function newBotBrain(slot:number):BotBrain{return {route:[],index:0,nextThink:0,patrol:slot,seenTick:-1000,reactTick:0,stuck:0};}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const heading=(a:Point,b:Point)=>Math.atan2(a.x-b.x,a.z-b.z);
// Virtual opponent behavior: capped planning cadence, no visibility through map cover,
// reaction delay and imprecise arcade input. The normal server simulation decides outcomes.
export function botInput(brain:BotBrain,bot:VirtualParticipant,players:readonly VirtualParticipant[],map:ArenaMap,tick:number,objective?:Point):Input{
 if(bot.health<=0)return idleInput();
 const profile=weaponProfile(bot.weapon),nav=navigationFor(map);
 if(tick>=brain.nextThink){
  brain.nextThink=tick+12+(bot.slot%3);const p=bot.position;
  if(brain.lastPosition&&distance(p,brain.lastPosition)<.14)brain.stuck++;else brain.stuck=0;brain.lastPosition={x:p.x,z:p.z};
  const seen=players.filter(q=>q.id!==bot.id&&q.health>0&&opponents(bot.team,q.team)).map(q=>({q,d:distance(p,q.position)})).filter(q=>q.d<Math.min(19,profile.reach)).sort((a,b)=>a.d-b.d).find(({q})=>targetHit(p,heading(p,q.position),0,[{id:q.id,position:q.position}],map,profile.reach)===q.id);
  let destination:Point|undefined;
  if(seen){if(brain.visibleId!==seen.q.id)brain.reactTick=tick+8+(bot.slot%3)*3;brain.visibleId=seen.q.id;brain.lastSeen={x:seen.q.position.x,z:seen.q.position.z};brain.seenTick=tick;if(seen.d>7)destination=brain.lastSeen;else{brain.route=[];brain.index=0;}}
  else{brain.visibleId=undefined;if(brain.lastSeen&&tick-brain.seenTick<60&&distance(p,brain.lastSeen)>1.4)destination=brain.lastSeen;else if(brain.index>=brain.route.length||brain.stuck>=3){brain.patrol++;const [x,z]=map.drones[brain.patrol%map.drones.length];destination=objective??{x,z};}}
  if(destination){brain.route=nav.route(p,destination);brain.index=0;if(!brain.route.length){brain.patrol++;brain.stuck=0;}}
 }
 while(brain.index<brain.route.length&&distance(bot.position,brain.route[brain.index])<.72)brain.index++;
 const point=brain.route[brain.index],aimAt=brain.visibleId?brain.lastSeen:undefined;
 const yaw=aimAt?heading(bot.position,aimAt)+Math.sin(tick*.07+bot.slot)*.095:point?heading(bot.position,point):bot.slot*Math.PI/4;
 let forward=0,strafe=0;
 if(point){const dx=point.x-bot.position.x,dz=point.z-bot.position.z,len=Math.hypot(dx,dz);if(len>.1){forward=-(dx*Math.sin(yaw)+dz*Math.cos(yaw))/len;strafe=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/len;}}
 else if(aimAt)strafe=Math.sin(tick*.045+bot.slot)*.22;
 // Deliberate short virtual trigger windows, not continuous perfect aim.
 const fire=!!aimAt&&tick>=brain.reactTick&&Math.floor((tick+bot.slot*5)/8)%3===0;
 return {...idleInput(),yaw,forward:forward*.70,strafe:strafe*.70,fire,reload:bot.ammo===0&&bot.reserve>0,slot:bot.reserve===0&&bot.ammo===0?'secondary':undefined};
}
