import type {ArenaMap} from './maps.ts';
import type {Point} from './arena.ts';
import {canStandAt} from './controller.ts';
// Bounded walkability graph of the fictional game arena only; shared collision is authoritative.
type Node=Point & {edges:number[]};
export function segmentWalkable(map:ArenaMap,a:Point,b:Point){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.4));for(let i=0;i<=n;i++){const t=i/n;if(!canStandAt(a.x+(b.x-a.x)*t,0,a.z+(b.z-a.z)*t,map))return false;}return true;}
export class ArenaNavigation{
 readonly nodes:Node[]=[];readonly map:ArenaMap;readonly spacing:number;
 constructor(map:ArenaMap,spacing=1.25){this.map=map;this.spacing=spacing;
  const width=Math.floor(map.half*2/spacing),start=-(width-1)*spacing/2,indices=new Map<string,number>();
  for(let x=0;x<width;x++)for(let z=0;z<width;z++){const px=start+x*spacing,pz=start+z*spacing;if(!canStandAt(px,0,pz,map))continue;indices.set(x+':'+z,this.nodes.length);this.nodes.push({x:px,z:pz,edges:[]});}
  for(let x=0;x<width;x++)for(let z=0;z<width;z++){const id=indices.get(x+':'+z);if(id===undefined)continue;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const other=indices.get((x+dx)+':'+(z+dz));if(other!==undefined&&segmentWalkable(map,this.nodes[id],this.nodes[other]))this.nodes[id].edges.push(other);}}
 }
 private nearest(p:Point,requireClear=true){const candidates=this.nodes.map((n,i)=>({i,d:(p.x-n.x)**2+(p.z-n.z)**2})).sort((a,b)=>a.d-b.d);for(const {i} of candidates){if(!requireClear||segmentWalkable(this.map,p,this.nodes[i]))return i;}return -1;}
 route(from:Point,to:Point):Point[]{
  if(segmentWalkable(this.map,from,to))return [{x:to.x,z:to.z}];
  const start=this.nearest(from),goal=this.nearest(to,canStandAt(to.x,0,to.z,this.map));if(start<0||goal<0)return [];
  const prev=new Int32Array(this.nodes.length);prev.fill(-2);prev[start]=-1;const queue=new Int32Array(this.nodes.length);queue[0]=start;let end=1;
  for(let at=0;at<end&&prev[goal]===-2;at++){const i=queue[at];for(const j of this.nodes[i].edges)if(prev[j]===-2){prev[j]=i;queue[end++]=j;}}
  if(prev[goal]===-2)return [];
  const reverse:number[]=[];for(let id=goal;id>=0;id=prev[id])reverse.push(id);reverse.reverse();const result:Point[]=[];let cursor=from;
  // Smooth the grid path only across verified walkable segments.
  for(let i=0;i<reverse.length;){let last=i;for(let j=i+1;j<Math.min(reverse.length,i+12);j++){if(segmentWalkable(this.map,cursor,this.nodes[reverse[j]]))last=j;else break;}const n=this.nodes[reverse[last]];result.push({x:n.x,z:n.z});cursor=n;i=last+1;}
  if(segmentWalkable(this.map,cursor,to))result.push({x:to.x,z:to.z});return result;
 }
}
const maps=new WeakMap<ArenaMap,ArenaNavigation>();
export function navigationFor(map:ArenaMap){let nav=maps.get(map);if(!nav){nav=new ArenaNavigation(map);maps.set(map,nav);}return nav;}
