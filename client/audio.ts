// Original synthesized sound cues; no samples or network requests.
type Cue='spark'|'ion'|'arc'|'flare'|'prism'|'glint'|'echo'|'shot'|'hit'|'kill'|'reload'|'ready'|'empty'|'step'|'damage'|'jump'|'land'|'roundstart'|'roundend';
const sounds:Record<Cue,[OscillatorType,number,number,number,number]> = {
 shot:['sawtooth',190,58,.12,.12],spark:['triangle',520,220,.085,.095],ion:['sine',115,37,.24,.15],arc:['triangle',850,160,.16,.12],flare:['sawtooth',98,44,.18,.13],prism:['triangle',720,280,.095,.11],glint:['sine',490,180,.09,.10],echo:['triangle',350,120,.07,.08],hit:['sine',880,440,.075,.13],kill:['triangle',520,1080,.19,.13],
 reload:['triangle',210,340,.14,.09],ready:['sine',540,740,.10,.10],empty:['square',105,70,.05,.045],
 roundstart:['sine',280,720,.22,.10],roundend:['triangle',520,165,.30,.10],
 step:['triangle',75,36,.075,.045],damage:['sawtooth',95,45,.16,.07],jump:['sine',105,180,.10,.05],land:['triangle',85,35,.11,.065]
};
export class GameAudio {
 private context:AudioContext|null=null;
 private bus:GainNode|null=null;
 private level=.4;
 enable(){
  try {
   if(!this.context){this.context=new AudioContext();this.bus=this.context.createGain();this.bus.gain.value=this.level;this.bus.connect(this.context.destination);}
   void this.context.resume().catch(()=>{});
  }catch{/* Audio is optional. */}
 }
 setVolume(n:number){this.level=Math.max(0,Math.min(1,n));if(this.bus)this.bus.gain.value=this.level;}
 play(cue:Cue){
  const ctx=this.context,bus=this.bus;
  if(!ctx||!bus||ctx.state!=='running'||this.level===0)return;
  try{
   const [type,from,to,duration,amp]=sounds[cue],now=ctx.currentTime;
   const tone=ctx.createOscillator(),gain=ctx.createGain();
   tone.type=type;tone.frequency.setValueAtTime(from,now);tone.frequency.exponentialRampToValueAtTime(to,now+duration);
   gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(amp,now+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
   tone.connect(gain);gain.connect(bus);tone.onended=()=>{tone.disconnect();gain.disconnect();};tone.start(now);tone.stop(now+duration+.01);
  }catch{/* A failed cue must not interrupt gameplay. */}
 }
}
