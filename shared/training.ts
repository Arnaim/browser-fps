import {weaponProfile,weaponId} from './weapons.ts';
import type {WeaponId} from './weapons.ts';
// Seconds are simulation time, not wall-clock time. All state is plain data.
export const MAGAZINE=24, START_RESERVE=96, MAX_HEALTH=100;
export const SHOT_INTERVAL=.135, RELOAD_SECONDS=1.3, RESPAWN_SECONDS=2.2;
export const TARGET_HEALTH=2, TARGET_RESPAWN=3;
export type CombatState={ weapon:WeaponId; ammo:number; reserve:number; health:number; cooldown:number; reload:number; respawn:number; shots:number };
export const freshCombat=(id:unknown='pulse'):CombatState=>{const p=weaponProfile(id);return {weapon:weaponId(id),ammo:p.magazine,reserve:p.reserve,health:MAX_HEALTH,cooldown:0,reload:0,respawn:0,shots:0};};
export function beginReload(s:CombatState):CombatState {
 if(s.health<=0||s.reload>0||s.ammo>=weaponProfile(s.weapon).magazine||s.reserve<=0)return s;
 return {...s,reload:weaponProfile(s.weapon).reload};
}
export function tryFire(s:CombatState):{state:CombatState; fired:boolean}{
 if(s.health<=0||s.cooldown>0||s.reload>0||s.ammo<=0)return {state:s,fired:false};
 return {state:{...s,ammo:s.ammo-1,cooldown:weaponProfile(s.weapon).interval,shots:s.shots+1},fired:true};
}
export function damage(s:CombatState,amount:number):CombatState{
 if(s.health<=0||!Number.isFinite(amount)||amount<=0)return s;
 const health=Math.max(0,s.health-amount);
 return {...s,health,...(health===0?{respawn:RESPAWN_SECONDS,reload:0}:{})};
}
export function tickCombat(s:CombatState,dt:number):{state:CombatState;respawned:boolean}{
 if(!Number.isFinite(dt)||dt<=0)return {state:s,respawned:false};
 dt=Math.min(dt,.05);
 if(s.health<=0){
  const respawn=Math.max(0,s.respawn-dt);
  return respawn===0?{state:{...freshCombat(s.weapon),shots:s.shots},respawned:true}:{state:{...s,respawn},respawned:false};
 }
 const reload=Math.max(0,s.reload-dt),cooldown=Math.max(0,s.cooldown-dt);
 const loaded=s.reload>0&&reload===0?Math.min(weaponProfile(s.weapon).magazine-s.ammo,s.reserve):0;
 return {state:{...s,reload,cooldown,ammo:s.ammo+loaded,reserve:s.reserve-loaded},respawned:false};
}
