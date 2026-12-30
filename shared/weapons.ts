// Fictional arcade-device parameters: simulation-only health points, cell counts and game-space reach.
export type PrimaryId='pulse'|'spark'|'ion'|'arc'|'flare'|'prism';
export type SecondaryId='glint'|'echo';
export type WeaponId=PrimaryId|SecondaryId;
export type SlotId='primary'|'secondary';
export type FireMode='auto'|'semi'|'burst';
export type WeaponProfile={id:WeaponId;name:string;role:string;slot:SlotId;mode:FireMode;magazine:number;reserve:number;interval:number;reload:number;damage:number;trainingDamage:number;reach:number;color:number;asset:string;scale:number};
export const WEAPONS:Readonly<Record<WeaponId,Readonly<WeaponProfile>>>=Object.freeze({
 pulse:Object.freeze({id:'pulse',name:'Pulse Carbine',role:'Balanced',slot:'primary',mode:'auto',magazine:24,reserve:96,interval:.135,reload:1.3,damage:25,trainingDamage:1,reach:50,color:0x60f5dc,asset:'quaternius/pulse-carbine.glb',scale:.85}),
 spark:Object.freeze({id:'spark',name:'Spark Projector',role:'Rapid close-mid range',slot:'primary',mode:'auto',magazine:32,reserve:128,interval:.095,reload:1.15,damage:16,trainingDamage:.6,reach:28,color:0xffbf61,asset:'quaternius/spark-projector.glb',scale:.72}),
 ion:Object.freeze({id:'ion',name:'Ion Caster',role:'Slow heavy impact',slot:'primary',mode:'auto',magazine:8,reserve:40,interval:.48,reload:1.8,damage:50,trainingDamage:2,reach:40,color:0xaaa0ff,asset:'quaternius/ion-caster.glb',scale:1}),
 arc:Object.freeze({id:'arc',name:'Arc Lance',role:'Deliberate single pulse',slot:'primary',mode:'semi',magazine:10,reserve:50,interval:.32,reload:1.5,damage:40,trainingDamage:1.5,reach:60,color:0x8bd7ff,asset:'quaternius/arc-lance.glb',scale:.96}),
 flare:Object.freeze({id:'flare',name:'Flare Launcher',role:'Close-range energy wave',slot:'primary',mode:'semi',magazine:12,reserve:48,interval:.31,reload:1.35,damage:38,trainingDamage:1.6,reach:15,color:0xff8468,asset:'quaternius/flare-launcher.glb',scale:.84}),
 prism:Object.freeze({id:'prism',name:'Prism Repeater',role:'Three-pulse burst',slot:'primary',mode:'burst',magazine:21,reserve:84,interval:.12,reload:1.45,damage:18,trainingDamage:.7,reach:42,color:0xd1a0ff,asset:'quaternius/prism-repeater.glb',scale:.88}),
 glint:Object.freeze({id:'glint',name:'Glint Sidearm',role:'Single-pulse backup',slot:'secondary',mode:'semi',magazine:12,reserve:48,interval:.25,reload:.95,damage:22,trainingDamage:.8,reach:25,color:0xe5f5fc,asset:'quaternius/glint-sidearm.glb',scale:.55}),
 echo:Object.freeze({id:'echo',name:'Echo Sidearm',role:'Quick backup',slot:'secondary',mode:'auto',magazine:18,reserve:54,interval:.13,reload:1.1,damage:13,trainingDamage:.5,reach:19,color:0x84f5c5,asset:'quaternius/echo-sidearm.glb',scale:.58})
});
export function weaponId(value:unknown):WeaponId{return typeof value==='string'&&Object.hasOwn(WEAPONS,value)?value as WeaponId:'pulse';}
export function primaryWeaponId(value:unknown):PrimaryId{const id=weaponId(value);return WEAPONS[id].slot==='primary'?id as PrimaryId:'pulse';}
export function secondaryWeaponId(value:unknown):SecondaryId{return value==='echo'?'echo':'glint';}
export function weaponProfile(value:unknown):Readonly<WeaponProfile>{return WEAPONS[weaponId(value)];}
