import type {ArenaMap} from '../shared/maps.ts';
import type {Snapshot,PlayerSnapshot} from '../shared/net.ts';
import {classProfile} from '../shared/operators.ts';
import {friendlyMarkers} from '../shared/presentation.ts';
// Only shared map geometry and team-visible friendly markers. No enemy tracking.
export function drawRadar(canvas:HTMLCanvasElement,map:ArenaMap,snapshot:Snapshot,self:PlayerSnapshot){
 const ctx=canvas.getContext('2d');if(!ctx)return;
 const w=canvas.width,h=canvas.height,scale=(Math.min(w,h)-16)/(map.half*2);
 const x=(value:number)=>w/2+value*scale,z=(value:number)=>h/2+value*scale;
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#0b1725';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#344d61';ctx.strokeRect(x(-map.half),z(-map.half),map.half*2*scale,map.half*2*scale);
 for(const o of map.obstacles){
  const base=o.baseY??0,top=base+o.height;
  const left=x(o.x-o.width/2),front=z(o.z-o.depth/2),width=Math.max(1,o.width*scale),depth=Math.max(1,o.depth*scale);
  if(base>=self.y+1.8||top<=self.y+.02){ctx.strokeStyle='#385663';ctx.lineWidth=1;ctx.strokeRect(left,front,width,depth);}
  else{ctx.fillStyle=o.ramp?'#68858a':'#456478';ctx.fillRect(left,front,width,depth);}
 }
 if(snapshot.control){const c=snapshot.control;ctx.strokeStyle='#d7bd80';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x(c.zone.x),z(c.zone.z),Math.max(3,c.zone.radius*scale),0,Math.PI*2);ctx.stroke();}
 const teamColor=self.team==='amber'?'#ffca80':'#79e9ed';
 ctx.save();ctx.strokeStyle='#7695a1';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.beginPath();ctx.arc(x(self.x),z(self.z),classProfile(self.operator).radarRange*scale,0,Math.PI*2);ctx.stroke();ctx.restore();
 for(const p of friendlyMarkers(self,snapshot.players)){
  ctx.fillStyle=teamColor;ctx.beginPath();ctx.arc(x(p.x),z(p.z),3,0,Math.PI*2);ctx.fill();
  if(Math.abs(p.y-self.y)>1){const direction=p.y>self.y?-1:1;ctx.beginPath();ctx.moveTo(x(p.x)-3,z(p.z)+direction*5);ctx.lineTo(x(p.x),z(p.z)+direction*8);ctx.lineTo(x(p.x)+3,z(p.z)+direction*5);ctx.fill();}
 }
 ctx.save();ctx.translate(x(self.x),z(self.z));ctx.rotate(-self.yaw);ctx.fillStyle='#f9ffff';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(4,5);ctx.lineTo(0,3);ctx.lineTo(-4,5);ctx.closePath();ctx.fill();ctx.restore();
}
