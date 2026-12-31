import type {MapId} from '../shared/maps.ts';
import {spatialMix} from './feedback.ts';
import type {Surface} from './feedback.ts';
import {weaponFeedback} from './weapon-feedback.ts';
import type {WeaponId} from '../shared/weapons.ts';

// Original synthetic game cues, rendered once into small reusable buffers.
// The layers are artistic envelopes, not recordings or physical simulations.
type BaseCue='spark'|'ion'|'arc'|'flare'|'prism'|'glint'|'echo'|'shot'|'hit'|'kill'|'reload'|'ready'|'empty'|'step'|'damage'|'jump'|'land'|'roundstart'|'roundend'|'step-metal'|'step-concrete'|'impact-metal'|'impact-concrete'|'switch';
export type Cue=BaseCue|`reload-${WeaponId}`|`impact-${WeaponId}`;
export function weaponReloadCue(id:WeaponId):Cue{return `reload-${id}`;}
export function weaponImpactCue(id:WeaponId):Cue{return `impact-${id}`;}
const shotIds:Partial<Record<BaseCue,WeaponId>>={shot:'pulse',spark:'spark',ion:'ion',arc:'arc',flare:'flare',prism:'prism',glint:'glint',echo:'echo'};
type Recipe={duration:number;from:number;to:number;tone:number;noise:number;bright:number;decay:number;accent:number};
function recipe(duration:number,from:number,to:number,tone:number,noise:number,bright:number,decay:number,accent=0):Recipe{return {duration,from,to,tone,noise,bright,decay,accent};}
const cues:Record<BaseCue,Recipe>={
 shot:recipe(.22,180,65,.34,.52,.48,6,.12),spark:recipe(.14,230,94,.24,.43,.72,8,.12),
 ion:recipe(.33,108,42,.46,.45,.23,5,.07),arc:recipe(.28,310,110,.33,.46,.57,6,.10),
 flare:recipe(.29,125,49,.37,.55,.27,5,.11),prism:recipe(.17,210,85,.29,.46,.63,7,.14),
 glint:recipe(.14,245,100,.23,.42,.61,8,.10),echo:recipe(.12,280,128,.20,.39,.78,9,.08),
 hit:recipe(.12,740,430,.18,.11,.50,6,.12),kill:recipe(.25,510,810,.21,.045,.30,3,.13),
 reload:recipe(.24,205,135,.09,.28,.74,4,.18),ready:recipe(.14,440,620,.14,.12,.61,5,.08),
 empty:recipe(.065,170,100,.075,.30,.80,7,.12),switch:recipe(.16,160,90,.07,.24,.48,5,.12),
 'step-metal':recipe(.17,112,65,.16,.34,.49,5,.13),'step-concrete':recipe(.15,94,50,.09,.40,.26,6,.06),
 step:recipe(.15,94,50,.09,.40,.26,6,.06),land:recipe(.21,82,40,.22,.44,.30,5,.06),jump:recipe(.10,130,80,.045,.26,.40,6,.04),
 'impact-metal':recipe(.19,760,280,.19,.28,.74,6,.10),'impact-concrete':recipe(.13,185,60,.12,.43,.30,7,.04),
 damage:recipe(.20,105,52,.20,.16,.30,5,.04),roundstart:recipe(.32,330,660,.17,.035,.25,2,.10),roundend:recipe(.38,510,220,.17,.04,.22,2,.08)
};
export function renderCue(cue:Cue,sampleRate=22050,seed=1):Float32Array{
 const reload=cue.startsWith('reload-'),impact=cue.startsWith('impact-')&&cue!=='impact-metal'&&cue!=='impact-concrete';
 const id=reload||impact?cue.slice(7) as WeaponId:shotIds[cue as BaseCue],f=id===undefined?undefined:weaponFeedback(id);
 const r=reload?recipe(.27+f!.duration*.7,180+f!.sound*.12,100+f!.sound*.08,.12,.23,.64,4,.16):impact?recipe(.12+f!.particleLife*.32,260+f!.sound*.35,90+f!.sound*.14,.19,.21,.52,6,.09):cues[cue as BaseCue];
 const length=Math.ceil(sampleRate*r.duration),out=new Float32Array(length);
 let phase=0,filtered=0,state=seed>>>0;
 for(let i=0;i<length;i++){
  const t=i/sampleRate,p=t/r.duration;state=(Math.imul(state,1664525)+1013904223)>>>0;
  const white=state/4294967296*2-1;filtered+=(white-filtered)*(.04+r.bright*.38);
  const pitch=r.from*(r.to/r.from)**p;phase+=2*Math.PI*pitch/sampleRate;
  const tail=Math.exp(-p*r.decay),attack=Math.min(1,t/.004),end=Math.min(1,(r.duration-t)/.015);
  const pulse=Math.sin(phase)*r.tone+Math.sin(phase*1.98)*r.tone*.16;
  const texture=(filtered*(1-r.bright*.45)+white*r.bright*.45)*r.noise;
  const transient=(white*.65+Math.sin(phase*3.1)*.35)*r.accent*(Math.exp(-t*95)+.25*Math.exp(-Math.abs(t-.065)*85));
  let signature=0;if(f){const hz=f.sound*(reload?.55:impact?.85:1),chirp=hz*t+(id==='arc'?1700:id==='ion'?-30:110)*t*t;
   const wave=Math.sin(2*Math.PI*chirp),mod=f.modulation?(.55+.45*Math.cos(2*Math.PI*f.modulation*t)):1;
   const harmonics=id==='prism'?Math.sin(2*Math.PI*chirp*1.5)*.35:id==='ion'?Math.sin(2*Math.PI*chirp*.5)*.5:id==='flare'?filtered*.7:Math.sin(2*Math.PI*chirp*2.03)*.16;
   const contour=reload?(.35+Math.exp(-Math.abs(t-.10)*30)*.65):1;
   signature=(wave+harmonics)*mod*contour*tail*(reload?.15:impact?.22:.36);
  }
  out[i]=Math.tanh((pulse*tail+texture*tail+transient+signature)*attack*end)*.90;
 }
 return out;
}
export function ambientSamples(map:MapId,sampleRate=22050){
 const duration=2,out=new Float32Array(sampleRate*duration);
 for(let i=0;i<out.length;i++){
  const t=i/sampleRate,mod=.78+.22*Math.sin(Math.PI*t);
  out[i]=map==='hangar'?(Math.sin(2*Math.PI*54*t)*.07+Math.sin(2*Math.PI*108*t)*.024+Math.sin(2*Math.PI*161.5*t)*.012)*mod
   :(Math.sin(2*Math.PI*43*t)*.026+Math.sin(2*Math.PI*67.5*t)*.018+Math.sin(2*Math.PI*94*t)*.012)*mod;
 }
 return out;
}
export class GameAudio{
 private context:AudioContext|null=null;private bus:GainNode|null=null;private level=.4;
 private buffers=new Map<string,AudioBuffer>();private serial=0;private voices=new Set<AudioBufferSourceNode>();
 private listener={x:0,z:0,yaw:0};private ambient:AudioBufferSourceNode|undefined;private ambientGain:GainNode|undefined;private map:MapId|undefined;
 played=0;get voiceCount(){return this.voices.size;}get ambientMap(){return this.map??'none';}
 enable(){
  try{
   if(!this.context){const ctx=new AudioContext();this.context=ctx;this.bus=ctx.createGain();this.bus.gain.value=this.level;
    const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-19;compressor.ratio.value=3;this.bus.connect(compressor);compressor.connect(ctx.destination);}
   void this.context.resume().catch(()=>{});
  }catch{/* Audio is optional. */}
 }
 setVolume(n:number){this.level=Math.max(0,Math.min(1,Number.isFinite(n)?n:0));if(this.bus)this.bus.gain.value=this.level;}
 setListener(x:number,z:number,yaw:number){if([x,z,yaw].every(Number.isFinite))this.listener={x,z,yaw};}
 private buffer(key:string,samples:()=>Float32Array){
  let buffer=this.buffers.get(key);if(!buffer){const data=samples();buffer=this.context!.createBuffer(1,data.length,22050);buffer.getChannelData(0).set(data);this.buffers.set(key,buffer);}return buffer;
 }
 private emit(cue:Cue,level:number,pan:number){
  const ctx=this.context,bus=this.bus;if(!ctx||!bus||ctx.state!=='running'||this.level===0||level<.012||this.voices.size>=18)return;
  try{
   const variant=(this.serial++)%3,key=cue+':'+variant;
   const source=ctx.createBufferSource(),gain=ctx.createGain(),stereo=ctx.createStereoPanner();
   source.buffer=this.buffer(key,()=>renderCue(cue,22050,101+variant*173));gain.gain.value=Math.min(1,level);stereo.pan.value=pan;
   source.connect(gain);gain.connect(stereo);stereo.connect(bus);this.voices.add(source);
   source.onended=()=>{this.voices.delete(source);source.disconnect();gain.disconnect();stereo.disconnect();};
   source.start();this.played++;
  }catch{/* A cue failure must not interrupt the game. */}
 }
 play(cue:Cue){this.emit(cue,.85,0);}
 playAt(cue:Cue,x:number,z:number,level=1){const mix=spatialMix(this.listener,{x,z});this.emit(cue,mix.gain*level,mix.pan);}
 footstep(surface:Surface,x?:number,z?:number,volume=1){const cue=surface==='metal'?'step-metal':'step-concrete',gain=Math.max(0,Math.min(1,volume));if(x===undefined||z===undefined)this.emit(cue,.62*gain,0);else this.playAt(cue,x,z,.60*gain);}
 setAmbience(map?:MapId){
  const ctx=this.context,bus=this.bus;if(map===this.map)return;
  if(this.ambient){const old=this.ambient,gain=this.ambientGain;this.ambient=undefined;this.ambientGain=undefined;
   try{gain?.gain.setTargetAtTime(0,ctx!.currentTime,.035);old.stop(ctx!.currentTime+.13);}catch{}}
  this.map=undefined;if(!map||!ctx||!bus||ctx.state!=='running')return;
  try{
   const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=this.buffer('ambient:'+map,()=>ambientSamples(map));source.loop=true;
   gain.gain.value=0;gain.gain.setTargetAtTime(.16,ctx.currentTime,.25);source.connect(gain);gain.connect(bus);
   source.onended=()=>{source.disconnect();gain.disconnect();};source.start();this.ambient=source;this.ambientGain=gain;this.map=map;
  }catch{/* Silent ambience fallback. */}
 }
}
