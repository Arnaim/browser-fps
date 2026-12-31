// Visual quality is strictly client-side. Never changes collision, fog,
// target silhouettes, server cadence or map geometry.
export type DetailChoice='auto'|'low'|'medium'|'high'|'ultra';
export type GraphicsProfile={scale:number;anisotropy:number;particles:number};
const detailLevels=['low','medium','high','ultra'] as const;
const filters=[1,2,8,16],effects=[.5,1,1.25,1.5];

function level(choice:string,fallback:number){
 const index=detailLevels.indexOf(choice as typeof detailLevels[number]);
 return index<0?fallback:index;
}
export function graphicsProfile(renderChoice:string,adaptiveScale:number,filterChoice='auto',effectChoice='auto'):GraphicsProfile{
 const candidate=renderChoice==='auto'?adaptiveScale:Number(renderChoice);
 const scale=Number.isFinite(candidate)&&candidate>0?Math.max(.5,Math.min(1.5,candidate)):.75;
 const tier=scale<=.75?0:scale<=1?1:scale<=1.25?2:3;
 return {scale,anisotropy:filters[level(filterChoice,tier)],particles:effects[level(effectChoice,tier)]};
}
// A bounded particle count preserves a visible hit on every preset.
export function cosmeticCount(base:number,multiplier:number){
 if(!Number.isFinite(base)||base<=0)return 0;
 const factor=Number.isFinite(multiplier)?Math.max(.5,Math.min(1.5,multiplier)):1;
 return Math.max(1,Math.round(base*factor));
}
