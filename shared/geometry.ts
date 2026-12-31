import type { Obstacle } from './arena.ts';

export type Vector = { x:number; y:number; z:number };
export const GEOMETRY_EPSILON=0.00001;
export const obstacleBase=(o:Obstacle)=>o.baseY??0;

export function overlapsFootprint(x:number,z:number,o:Obstacle,radius=0):boolean {
 // A mathematically touching stair edge must remain non-overlapping after
 // decimal snapshot rounding and binary floating-point subtraction.
 return Math.abs(x-o.x)<o.width/2+radius-GEOMETRY_EPSILON&&Math.abs(z-o.z)<o.depth/2+radius-GEOMETRY_EPSILON;
}

// Highest point below the square player footprint. At a ramp this is the
// uphill contact edge, so the standing hull never sinks into its visible face.
export function obstacleTop(x:number,z:number,o:Obstacle,radius=0):number {
 const base=obstacleBase(o);
 if(!o.ramp)return base+o.height;
 const {axis,direction}=o.ramp,extent=axis==='x'?o.width:o.depth;
 const coordinate=(axis==='x'?x:z)+direction*radius;
 const progress=Math.max(0,Math.min(1,.5+direction*(coordinate-o[axis])/extent));
 return base+o.height*progress;
}

// Clip against the actual closed convex solid, including the ramp's sloped
// top plane. A bounding box alone would incorrectly block shots above its toe.
export function rayObstacle(origin:Vector,dir:Vector,o:Obstacle,reach=60):number|null {
 let lo=0,hi=reach;
 const base=obstacleBase(o);
 const min={x:o.x-o.width/2,y:base,z:o.z-o.depth/2};
 const max={x:o.x+o.width/2,y:base+o.height,z:o.z+o.depth/2};
 for(const k of ['x','y','z'] as const){
  if(Math.abs(dir[k])<1e-8){if(origin[k]<min[k]||origin[k]>max[k])return null;continue;}
  const a=(min[k]-origin[k])/dir[k],b=(max[k]-origin[k])/dir[k];
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>hi)return null;
 }
 if(o.ramp){
  const {axis,direction}=o.ramp;
  const slope=direction*o.height/(axis==='x'?o.width:o.depth);
  const intercept=base+o.height/2-slope*o[axis];
  const offset=origin.y-slope*origin[axis]-intercept;
  const rate=dir.y-slope*dir[axis];
  if(Math.abs(rate)<1e-8){if(offset>GEOMETRY_EPSILON)return null;}
  else if(rate>0)hi=Math.min(hi,-offset/rate);
  else lo=Math.max(lo,-offset/rate);
 }
 return lo<=hi?lo:null;
}
