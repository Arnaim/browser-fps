// Fictional arcade energy-device profiles, measured purely in game units.
export type WeaponId='pulse'|'spark'|'ion';
export type WeaponProfile={id:WeaponId;name:string;magazine:number;reserve:number;interval:number;reload:number;damage:number;trainingDamage:number;color:number};
export const WEAPONS:Readonly<Record<WeaponId,WeaponProfile>>={
 pulse:{id:'pulse',name:'Pulse Carbine',magazine:24,reserve:96,interval:.135,reload:1.3,damage:25,trainingDamage:1,color:0x60f5dc},
 spark:{id:'spark',name:'Spark Projector',magazine:32,reserve:128,interval:.095,reload:1.15,damage:16,trainingDamage:.6,color:0xffbf61},
 ion:{id:'ion',name:'Ion Caster',magazine:8,reserve:40,interval:.48,reload:1.8,damage:50,trainingDamage:2,color:0xaaa0ff}
};
export function weaponId(value:unknown):WeaponId{return value==='spark'||value==='ion'?value:'pulse';}
export function weaponProfile(value:unknown):WeaponProfile{return WEAPONS[weaponId(value)];}
