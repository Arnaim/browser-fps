import {weaponProfile,primaryWeaponId,secondaryWeaponId} from './weapons.ts';
import type {WeaponId,SlotId} from './weapons.ts';
import {classProfile,operatorId} from './operators.ts';
import type {OperatorId} from './operators.ts';
// Seconds are simulation time. Active and stowed magazines are unique state, never duplicated.
export const MAGAZINE=24, START_RESERVE=96, MAX_HEALTH=120;
export const SHOT_INTERVAL=.135, RELOAD_SECONDS=1.3, RESPAWN_SECONDS=2.2;
export const TARGET_HEALTH=2, TARGET_RESPAWN=3;
type Magazine={weapon:WeaponId;ammo:number;reserve:number};
export type CombatState=Magazine & {operator:OperatorId;slot:SlotId;stowed:Magazine;health:number;cooldown:number;reload:number;respawn:number;shots:number;triggerHeld:boolean;burstRemaining:number};
const magazine=(id:WeaponId,operator:OperatorId):Magazine=>{const p=weaponProfile(id);return {weapon:id,ammo:p.magazine,reserve:Math.floor(p.reserve*classProfile(operator).reserveMultiplier)};};
export const freshCombat=(id:unknown='pulse',secondary:unknown='glint',selected:unknown='vanguard'):CombatState=>{const operator=operatorId(selected);return {...magazine(primaryWeaponId(id),operator),operator,slot:'primary',stowed:magazine(secondaryWeaponId(secondary),operator),health:classProfile(operator).health,cooldown:0,reload:0,respawn:0,shots:0,triggerHeld:false,burstRemaining:0};};
export function switchEquipment(s:CombatState,slot:SlotId):CombatState{
 if(s.health<=0||slot===s.slot)return s;
 return {...s,...s.stowed,slot,stowed:{weapon:s.weapon,ammo:s.ammo,reserve:s.reserve},reload:0,cooldown:Math.max(s.cooldown,classProfile(s.operator).swapSeconds),triggerHeld:false,burstRemaining:0};
}
export function beginReload(s:CombatState):CombatState {
 if(s.health<=0||s.reload>0||s.ammo>=weaponProfile(s.weapon).magazine||s.reserve<=0)return s;
 return {...s,reload:weaponProfile(s.weapon).reload*classProfile(s.operator).reloadMultiplier,burstRemaining:0};
}
// Call with held=false as well as true; the state owns semi/burst edge handling.
export function tryFire(s:CombatState,held=true):{state:CombatState; fired:boolean}{
 const p=weaponProfile(s.weapon),rising=held&&!s.triggerHeld;let state={...s,triggerHeld:held};
 if(p.mode==='burst'&&rising&&s.burstRemaining===0&&s.health>0&&s.reload===0&&s.ammo>0)state.burstRemaining=3;
 if(s.health<=0||s.cooldown>0||s.reload>0||s.ammo<=0){if(s.health<=0||s.reload>0||s.ammo<=0)state.burstRemaining=0;return {state,fired:false};}
 const wants=p.mode==='auto'?held:p.mode==='semi'?rising:state.burstRemaining>0;
 if(!wants)return {state,fired:false};
 return {state:{...state,ammo:s.ammo-1,cooldown:p.interval,shots:s.shots+1,burstRemaining:p.mode==='burst'?Math.max(0,state.burstRemaining-1):0},fired:true};
}
export function damage(s:CombatState,amount:number):CombatState{
 if(s.health<=0||!Number.isFinite(amount)||amount<=0)return s;
 const health=Math.max(0,s.health-amount);return {...s,health,...(health===0?{respawn:RESPAWN_SECONDS,reload:0,burstRemaining:0,triggerHeld:false}:{})};
}
export function tickCombat(s:CombatState,dt:number):{state:CombatState;respawned:boolean}{
 if(!Number.isFinite(dt)||dt<=0)return {state:s,respawned:false};dt=Math.min(dt,.05);
 if(s.health<=0){const respawn=Math.max(0,s.respawn-dt);return respawn===0?{state:{...freshCombat(s.slot==='primary'?s.weapon:s.stowed.weapon,s.slot==='secondary'?s.weapon:s.stowed.weapon,s.operator),shots:s.shots},respawned:true}:{state:{...s,respawn},respawned:false};}
 const reload=Math.max(0,s.reload-dt),cooldown=Math.max(0,s.cooldown-dt);const loaded=s.reload>0&&reload===0?Math.min(weaponProfile(s.weapon).magazine-s.ammo,s.reserve):0;
 return {state:{...s,reload,cooldown,ammo:s.ammo+loaded,reserve:s.reserve-loaded},respawned:false};
}
