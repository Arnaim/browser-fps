export type MatchMode='ffa'|'team'|'control';
export type Team='cyan'|'amber'|'none';
export type MatchPhase='lobby'|'warmup'|'playing'|'intermission';
export type RoundState={mode:MatchMode;phase:MatchPhase;round:number;seconds:number;limit:number;cyan:number;amber:number;winner:string;winnerId:string;winnerTeam:Team;humanCount:number;readyCount:number;participantCount:number};
export type Readiness={humans:number;ready:number;participants:number};
export const ROUND_SECONDS=240, INTERMISSION_SECONDS=8,WARMUP_SECONDS=3,PUBLIC_FILL_TARGET=4;
export const matchMode=(v:unknown):MatchMode=>v==='control'?'control':v==='team'?'team':'ffa';
export const playerTeam=(mode:MatchMode,slot:number):Team=>mode!=='ffa'?(slot%2===0?'cyan':'amber'):'none';
export function freshRound(mode:MatchMode,round=1):RoundState{return {mode,phase:'lobby',round,seconds:0,limit:mode==='control'?5:mode==='team'?20:15,cyan:0,amber:0,winner:'',winnerId:'',winnerTeam:'none',humanCount:0,readyCount:0,participantCount:0};}
export function addPoint(s:RoundState,team:Team):RoundState{return s.phase==='playing'&&team!=='none'?{...s,[team]:s[team]+1}:s;}
export function opponents(a:Team,b:Team):boolean{return a==='none'||b==='none'||a!==b;}
// Reserve disconnected human slots. Public rooms fill toward a small target, not an eight-bot empty farm.
export function desiredBots(publicRoom:boolean,configured:number,connectedHumans:number,reservedHumanSlots:number,maxPlayers:number):number{
 if(connectedHumans<=0)return 0;const free=Math.max(0,maxPlayers-reservedHumanSlots);
 return Math.min(free,publicRoom?Math.max(0,PUBLIC_FILL_TARGET-connectedHumans):Math.max(0,configured));
}
export function advanceRound(s:RoundState,dt:number,leaders:readonly {id:string;name:string;kills:number}[],roster:Readiness):{state:RoundState;reset:boolean;started:boolean}{
 const updated={...s,humanCount:roster.humans,readyCount:roster.ready,participantCount:roster.participants};
 const eligible=roster.humans>0&&roster.ready===roster.humans&&roster.participants>=2;
 if(s.phase==='lobby')return {state:eligible?{...updated,phase:'warmup',seconds:WARMUP_SECONDS}:updated,reset:false,started:false};
 if(s.phase==='warmup'&&!eligible)return {state:{...updated,phase:'lobby',seconds:0},reset:false,started:false};
 // Empty rooms pause, preserving a short human reconnection reservation without bot work.
 if(roster.humans===0)return {state:updated,reset:false,started:false};
 const seconds=Math.max(0,s.seconds-(Number.isFinite(dt)?Math.max(0,Math.min(.1,dt)):0));
 if(s.phase==='warmup')return seconds>0?{state:{...updated,seconds},reset:false,started:false}:{state:{...updated,phase:'playing',seconds:ROUND_SECONDS},reset:false,started:true};
 if(s.phase==='intermission')return seconds>0?{state:{...updated,seconds},reset:false,started:false}:{state:{...freshRound(s.mode,s.round+1),humanCount:roster.humans,readyCount:roster.ready,participantCount:roster.participants},reset:true,started:false};
 const sorted=leaders.slice().sort((a,b)=>b.kills-a.kills);const top=sorted[0],tie=s.mode==='team'?s.cyan===s.amber:!top||top.kills===0||sorted[1]?.kills===top.kills;
 const done=seconds===0||(s.mode==='team'?Math.max(s.cyan,s.amber)>=s.limit:(top?.kills??0)>=s.limit);
 if(!done)return {state:{...updated,seconds},reset:false,started:false};
 const winnerTeam:Team=!tie&&s.mode==='team'?(s.cyan>s.amber?'cyan':'amber'):'none';
 const winnerId=!tie&&s.mode==='ffa'?top.id:'';
 const winner=tie?'Draw':s.mode==='team'?(winnerTeam==='cyan'?'Cyan team':'Amber team'):top.name;
 return {state:{...updated,seconds:INTERMISSION_SECONDS,phase:'intermission',winner,winnerId,winnerTeam},reset:false,started:false};
}

export type OccupiedSlot={slot:number;bot:boolean;team:Team};
// Human teams are balanced among human reservations; bots fill the smaller total team.
export function chooseOpenSlot(mode:MatchMode,occupied:readonly OccupiedSlot[],maxPlayers:number,bot=false):number{
 const used=new Set(occupied.map(p=>p.slot)),slots=Array.from({length:maxPlayers},(_,i)=>i).filter(i=>!used.has(i));if(bot)slots.reverse();if(mode==='ffa')return slots[0]??-1;
 const balance=bot?occupied:occupied.filter(p=>!p.bot);const cyan=balance.filter(p=>p.team==='cyan').length,amber=balance.filter(p=>p.team==='amber').length,preferred=cyan<=amber?'cyan':'amber';
 return slots.find(i=>playerTeam(mode,i)===preferred)??slots[0]??-1;
}
export function chooseBotToRemove(mode:MatchMode,occupied:readonly OccupiedSlot[]):number{
 const bots=occupied.filter(p=>p.bot).sort((a,b)=>b.slot-a.slot);if(mode==='ffa')return bots[0]?.slot??-1;
 const cyan=occupied.filter(p=>p.team==='cyan').length,amber=occupied.filter(p=>p.team==='amber').length;const larger=cyan>=amber?'cyan':'amber';
 return bots.find(p=>p.team===larger)?.slot??bots[0]?.slot??-1;
}

export function matchOutcome(s:RoundState,p:{id:string;team:Team}):'win'|'loss'|'draw'|null{
 if(s.phase!=='intermission')return null;
 if(s.winnerTeam!=='none')return p.team===s.winnerTeam?'win':'loss';
 if(s.winnerId)return p.id===s.winnerId?'win':'loss';
 return 'draw';
}
