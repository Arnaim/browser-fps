import type {ArenaMap} from '../shared/maps.ts';
import type {Controller} from '../shared/controller.ts';
import type {Point} from '../shared/arena.ts';
import type {Team} from '../shared/matches.ts';
import {opponents} from '../shared/matches.ts';
import {idleInput,targetHit} from '../shared/net.ts';
import type {Input} from '../shared/net.ts';
import {navigationFor,segmentWalkable} from '../shared/navigation.ts';
import type {NavigationPoint} from '../shared/navigation.ts';
import {EYE_HEIGHT} from '../shared/arena.ts';
import {weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
export type VirtualParticipant={id:string;slot:number;team:Team;position:Controller;health:number;weapon:WeaponId;ammo:number;reserve:number};
export type BotBrain={route:NavigationPoint[];index:number;nextThink:number;patrol:number;lastPosition?:NavigationPoint;visibleId?:string;lastSeen?:NavigationPoint;seenTick:number;reactTick:number;stuck:number};
export function newBotBrain(slot:number):BotBrain{return {route:[],index:0,nextThink:0,patrol:slot,seenTick:-1000,reactTick:0,stuck:0};}
type Position=Point & {y?:number};
const distance=(a:Position,b:Position)=>Math.hypot(a.x-b.x,(a.y??0)-(b.y??0),a.z-b.z);
const heading=(a:Point,b:Point)=>Math.atan2(a.x-b.x,a.z-b.z);
const pitchTo=(a:Position,b:Position)=>Math.atan2((b.y??0)+1.15-((a.y??0)+EYE_HEIGHT),Math.hypot(a.x-b.x,a.z-b.z));
const remember=(p:Controller):NavigationPoint=>({x:p.x,y:p.y,z:p.z});
// Virtual opponent behavior: capped planning cadence, no visibility through map cover,
// reaction delay and imprecise arcade input. The normal server simulation decides outcomes.
export function botInput(brain:BotBrain,bot:VirtualParticipant,players:readonly VirtualParticipant[],map:ArenaMap,tick:number,objective?:Point):Input{
 if(bot.health<=0)return idleInput();
 const profile=weaponProfile(bot.weapon),nav=navigationFor(map);
 if(tick>=brain.nextThink){
  brain.nextThink=tick+12+(bot.slot%3);const p=bot.position;
  if(brain.lastPosition&&distance(p,brain.lastPosition)<.14)brain.stuck++;else brain.stuck=0;brain.lastPosition=remember(p);
  const seen=players.filter(q=>q.id!==bot.id&&q.health>0&&opponents(bot.team,q.team)).map(q=>({q,d:distance(p,q.position)})).filter(q=>q.d<Math.min(19,profile.reach)).sort((a,b)=>a.d-b.d).find(({q})=>targetHit(p,heading(p,q.position),pitchTo(p,q.position),[{id:q.id,position:q.position}],map,profile.reach)===q.id);
  let destination:Position|undefined;
  if(seen){if(brain.visibleId!==seen.q.id)brain.reactTick=tick+8+(bot.slot%3)*3;brain.visibleId=seen.q.id;brain.lastSeen=remember(seen.q.position);brain.seenTick=tick;if(seen.d>7)destination=brain.lastSeen;else{brain.route=[];brain.index=0;}}
  else{brain.visibleId=undefined;if(brain.lastSeen&&tick-brain.seenTick<60&&distance(p,brain.lastSeen)>1.4)destination=brain.lastSeen;else if(brain.index>=brain.route.length||brain.stuck>=3){
   brain.patrol++;
   const patrols=map.patrolPoints;
   const [x,z]=map.drones[brain.patrol%map.drones.length]??[map.trainingSpawn.x,map.trainingSpawn.z];
   destination=objective??(patrols?.length?patrols[brain.patrol%patrols.length]:{x,y:0,z});
  }}
  if(destination){brain.route=nav.route(p,destination);brain.index=0;if(!brain.route.length){brain.patrol++;brain.stuck=0;}}
 }
 // A tolerance alone can cut a tight doorway corner before the bot is lined
 // up with it. Advance early only when the next segment is walkable from the
 // actual position, including its current floor.
 while(brain.index<brain.route.length&&distance(bot.position,brain.route[brain.index])<.45&&Math.abs(bot.position.y-brain.route[brain.index].y)<.16){
  const next=brain.route[brain.index+1];
  if(next&&!segmentWalkable(map,bot.position,next))break;
  brain.index++;
 }
 const point=brain.route[brain.index],aimAt=brain.visibleId?brain.lastSeen:undefined;
 const yaw=aimAt?heading(bot.position,aimAt)+Math.sin(tick*.07+bot.slot)*.095:point?heading(bot.position,point):bot.slot*Math.PI/4;
 const pitch=aimAt?Math.max(-1.4,Math.min(1.4,pitchTo(bot.position,aimAt)+Math.sin(tick*.09+bot.slot)*.024)):0;
 let forward=0,strafe=0;
 if(point){const dx=point.x-bot.position.x,dz=point.z-bot.position.z,len=Math.hypot(dx,dz);if(len>.1){forward=-(dx*Math.sin(yaw)+dz*Math.cos(yaw))/len;strafe=(dx*Math.cos(yaw)-dz*Math.sin(yaw))/len;}}
 else if(aimAt)strafe=Math.sin(tick*.045+bot.slot)*.22;
 // Deliberate short virtual trigger windows, not continuous perfect aim.
 const fire=!!aimAt&&tick>=brain.reactTick&&Math.floor((tick+bot.slot*5)/8)%3===0;
 return {...idleInput(),yaw,pitch,forward:forward*.70,strafe:strafe*.70,fire,reload:bot.ammo===0&&bot.reserve>0,slot:bot.reserve===0&&bot.ammo===0?'secondary':undefined};
}
