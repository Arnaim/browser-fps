import type {ArenaMap} from './maps.ts';
import type {Point} from './arena.ts';
import {canStandAt,STEP_HEIGHT,supportHeights} from './controller.ts';

export type NavigationPoint=Point & {y:number};
type Destination=Point & {y?:number};
type Node=NavigationPoint & {edges:number[]};
const SUPPORT_TOLERANCE=.025;
const height=(p:Destination)=>p.y??0;
const distanceSquared=(a:Destination,b:Destination)=>(a.x-b.x)**2+(height(a)-height(b))**2+(a.z-b.z)**2;
function supported(map:ArenaMap,p:Destination){return supportHeights(p.x,p.z,map).some(y=>Math.abs(y-height(p))<=SUPPORT_TOLERANCE);}

// Trace a walking surface, rather than a line through empty 3D space. Each
// sample must remain on the same floor or a legal step/ramp transition. This
// keeps the two routes through an underpass separate even at identical x/z.
export function segmentWalkable(map:ArenaMap,a:Destination,b:Destination):boolean{
 if(![a.x,a.z,height(a),b.x,b.z,height(b)].every(Number.isFinite)||!supported(map,a))return false;
 const length=Math.hypot(b.x-a.x,b.z-a.z);
 if(length<1e-6)return Math.abs(height(a)-height(b))<=SUPPORT_TOLERANCE&&supported(map,b);
 const count=Math.max(1,Math.ceil(length/.15));let y=height(a);
 for(let n=1;n<=count;n++){
  const t=n/count,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
  const levels=supportHeights(x,z,map).filter(next=>Math.abs(next-y)<=STEP_HEIGHT+1e-5);
  if(!levels.length)return false;
  // The closest supporting level preserves the current layer beneath a deck.
  y=levels.reduce((best,next)=>Math.abs(next-y)<Math.abs(best-y)?next:best);
 }
 return Math.abs(y-height(b))<=SUPPORT_TOLERANCE;
}

// The graph is bounded by the map and cached once per immutable map object.
// Grid columns can contain more than one floor; no edge is implied solely by
// matching x/z coordinates or by the ability to stand on an isolated roof.
export class ArenaNavigation{
 readonly nodes:Node[]=[];readonly map:ArenaMap;readonly spacing:number;
 constructor(map:ArenaMap,spacing=1.25){
  this.map=map;this.spacing=spacing;
  const width=Math.floor(map.half*2/spacing),start=-(width-1)*spacing/2;
  const columns=new Map<string,number[]>();
  for(let x=0;x<width;x++)for(let z=0;z<width;z++){
   const px=start+x*spacing,pz=start+z*spacing,ids:number[]=[];
   for(const y of supportHeights(px,pz,map)){
    ids.push(this.nodes.length);this.nodes.push({x:px,y,z:pz,edges:[]});
   }
   if(ids.length)columns.set(x+':'+z,ids);
  }
  for(let x=0;x<width;x++)for(let z=0;z<width;z++){
   const ids=columns.get(x+':'+z);if(!ids)continue;
   for(const [dx,dz] of [[1,0],[0,1]]){
    const neighbors=columns.get((x+dx)+':'+(z+dz));if(!neighbors)continue;
    for(const id of ids)for(const other of neighbors){
     if(segmentWalkable(map,this.nodes[id],this.nodes[other]))this.nodes[id].edges.push(other);
     if(segmentWalkable(map,this.nodes[other],this.nodes[id]))this.nodes[other].edges.push(id);
    }
   }
  }
 }
 private nearest(p:Destination,requireClear=true):number{
  // Most bot destinations are already on the reachable ground graph.
  // Find the nearest node in one linear pass; only allocate and sort the
  // full candidate array when an obstacle/ceiling blocks that connection.
  let nearest=-1,best=Infinity;
  for(let i=0;i<this.nodes.length;i++){
   const d=distanceSquared(p,this.nodes[i]);
   if(d<best){best=d;nearest=i;}
  }
  if(nearest<0)return -1;
  if(!requireClear||segmentWalkable(this.map,p,this.nodes[nearest]))return nearest;
  const candidates=this.nodes.map((n,i)=>({i,d:distanceSquared(p,n)})).sort((a,b)=>a.d-b.d);
  for(const {i} of candidates)if(segmentWalkable(this.map,p,this.nodes[i]))return i;
  return -1;
 }
 route(from:Destination,to:Destination):NavigationPoint[]{
  const endPoint={x:to.x,y:height(to),z:to.z};
  if(segmentWalkable(this.map,from,to))return [endPoint];
  const start=this.nearest(from),goal=this.nearest(to,supported(this.map,to)&&canStandAt(to.x,height(to),to.z,this.map));
  if(start<0||goal<0)return [];
  const prev=new Int32Array(this.nodes.length);prev.fill(-2);prev[start]=-1;
  const queue=new Int32Array(this.nodes.length);queue[0]=start;let end=1;
  for(let at=0;at<end&&prev[goal]===-2;at++){
   const i=queue[at];for(const j of this.nodes[i].edges)if(prev[j]===-2){prev[j]=i;queue[end++]=j;}
  }
  if(prev[goal]===-2)return [];
  const reverse:number[]=[];for(let id=goal;id>=0;id=prev[id])reverse.push(id);reverse.reverse();
  const result:NavigationPoint[]=[];let cursor:Destination=from;
  // Smoothing uses the same continuous surface trace as graph construction,
  // so shortcuts cannot cut across a stair edge, a ceiling or a second floor.
  for(let i=0;i<reverse.length;){
   let last=i;
   for(let j=i+1;j<Math.min(reverse.length,i+12);j++){
    if(segmentWalkable(this.map,cursor,this.nodes[reverse[j]]))last=j;else break;
   }
   const n=this.nodes[reverse[last]],point={x:n.x,y:n.y,z:n.z};result.push(point);cursor=point;i=last+1;
  }
  if(segmentWalkable(this.map,cursor,to))result.push(endPoint);
  return result;
 }
}
const maps=new WeakMap<ArenaMap,ArenaNavigation>();
export function navigationFor(map:ArenaMap){let nav=maps.get(map);if(!nav){nav=new ArenaNavigation(map);maps.set(map,nav);}return nav;}
