import {weaponId,weaponProfile} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
// Presentation only: no simulation, accuracy, damage, reach or cadence changes.
export type WeaponFeedback={label:string;accent:number;spokes:number;inner:number;flashX:number;flashY:number;duration:number;recoil:number;kick:number;recovery:number;particles:number;spread:number;lift:number;particleLife:number;traceWidth:number;traceTime:number;trail:'solid'|'dash'|'double'|'halo';sound:number;modulation:number};
export const WEAPON_FEEDBACK:Readonly<Record<WeaponId,Readonly<WeaponFeedback>>>=Object.freeze({
 pulse:Object.freeze({label:'Clean teal pulse',accent:0xe5fff9,spokes:4,inner:.35,flashX:1.55,flashY:1.45,duration:.085,recoil:.044,kick:.045,recovery:15,particles:11,spread:1.0,lift:.85,particleLife:.25,traceWidth:.012,traceTime:.075,trail:'solid',sound:460,modulation:0}),
 spark:Object.freeze({label:'Fast amber flicker',accent:0xffe6a0,spokes:7,inner:.22,flashX:1.2,flashY:1.25,duration:.055,recoil:.025,kick:.025,recovery:21,particles:8,spread:1.6,lift:.55,particleLife:.17,traceWidth:.008,traceTime:.055,trail:'dash',sound:1320,modulation:34}),
 ion:Object.freeze({label:'Violet compression burst',accent:0xede4ff,spokes:8,inner:.80,flashX:2.45,flashY:2.45,duration:.145,recoil:.095,kick:.095,recovery:8,particles:23,spread:.85,lift:1.3,particleLife:.42,traceWidth:.052,traceTime:.16,trail:'halo',sound:86,modulation:12}),
 arc:Object.freeze({label:'Focused ice-blue lance',accent:0xffffff,spokes:4,inner:.16,flashX:.85,flashY:2.65,duration:.11,recoil:.071,kick:.072,recovery:10,particles:13,spread:.6,lift:1.75,particleLife:.33,traceWidth:.019,traceTime:.14,trail:'double',sound:1950,modulation:0}),
 flare:Object.freeze({label:'Broad coral energy bloom',accent:0xffd39a,spokes:10,inner:.55,flashX:3.0,flashY:1.5,duration:.13,recoil:.084,kick:.081,recovery:9,particles:21,spread:2.0,lift:.8,particleLife:.35,traceWidth:.068,traceTime:.105,trail:'halo',sound:150,modulation:7}),
 prism:Object.freeze({label:'Magenta crystalline pulse',accent:0x8eeaff,spokes:3,inner:.42,flashX:1.75,flashY:1.75,duration:.095,recoil:.039,kick:.038,recovery:17,particles:15,spread:1.3,lift:1.1,particleLife:.27,traceWidth:.023,traceTime:.085,trail:'double',sound:740,modulation:19}),
 glint:Object.freeze({label:'Compact white diamond',accent:0xffffff,spokes:4,inner:.72,flashX:.95,flashY:.95,duration:.070,recoil:.032,kick:.036,recovery:19,particles:6,spread:.55,lift:.6,particleLife:.19,traceWidth:.010,traceTime:.065,trail:'solid',sound:1080,modulation:0}),
 echo:Object.freeze({label:'Mint twin ripple',accent:0xc5ffd6,spokes:5,inner:.50,flashX:1.4,flashY:.86,duration:.064,recoil:.018,kick:.021,recovery:23,particles:9,spread:1.15,lift:.45,particleLife:.21,traceWidth:.013,traceTime:.07,trail:'dash',sound:560,modulation:48})
});
export function weaponFeedback(value:unknown){return WEAPON_FEEDBACK[weaponId(value)];}
export function feedbackColor(value:unknown){return weaponProfile(value).color;}
