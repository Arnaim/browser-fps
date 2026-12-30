export type MatchMode='ffa'|'team';
export type Team='cyan'|'amber'|'none';
export type RoundState={mode:MatchMode;phase:'playing'|'intermission';round:number;seconds:number;limit:number;cyan:number;amber:number;winner:string};
export const ROUND_SECONDS=240, INTERMISSION_SECONDS=8;
export const matchMode=(v:unknown):MatchMode=>v==='team'?'team':'ffa';
export const playerTeam=(mode:MatchMode,slot:number):Team=>mode==='team'?(slot%2===0?'cyan':'amber'):'none';
export function freshRound(mode:MatchMode,round=1):RoundState{return {mode,phase:'playing',round,seconds:ROUND_SECONDS,limit:mode==='team'?20:15,cyan:0,amber:0,winner:''};}
export function addPoint(s:RoundState,team:Team):RoundState{return s.phase==='playing'&&team!=='none'?{...s,[team]:s[team]+1}:s;}
export function opponents(a:Team,b:Team):boolean{return a==='none'||b==='none'||a!==b;}
export function advanceRound(s:RoundState,dt:number,leaders:readonly {name:string;kills:number}[]):{state:RoundState;reset:boolean}{
 const seconds=Math.max(0,s.seconds-Math.max(0,Math.min(.1,dt)));
 if(s.phase==='intermission')return seconds>0?{state:{...s,seconds},reset:false}:{state:freshRound(s.mode,s.round+1),reset:true};
 const sorted=leaders.slice().sort((a,b)=>b.kills-a.kills);const top=sorted[0],tie=s.mode==='team'?s.cyan===s.amber:!top||top.kills===0||sorted[1]?.kills===top.kills;
 const done=seconds===0||(s.mode==='team'?Math.max(s.cyan,s.amber)>=s.limit:(top?.kills??0)>=s.limit);
 if(!done)return {state:{...s,seconds},reset:false};
 const winner=tie?'Draw':s.mode==='team'?(s.cyan>s.amber?'Cyan team':'Amber team'):top.name;
 return {state:{...s,seconds:INTERMISSION_SECONDS,phase:'intermission',winner},reset:false};
}
