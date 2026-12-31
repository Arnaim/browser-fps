import * as THREE from 'three';
import { HANGAR_HALF,HANGAR_WING_EDGE,HANGAR_ZONES } from '../shared/hangar-layout.ts';
import { HANGAR_PORTALS,RELAY_PORTALS } from '../shared/architecture.ts';
import type { ArchitecturePortal } from '../shared/architecture.ts';
import type { ArenaMap } from '../shared/maps.ts';

// Low-cost original architectural modules. The solid arena and all physics
// continue to come from shared map data. No new traversable spaces are implied.
type Part={position:THREE.Vector3;size:THREE.Vector3;rotation:THREE.Quaternion};
type Kind='box'|'cylinder';
function kit(root:THREE.Group,name:string){
 const group=new THREE.Group();group.name=name;root.add(group);
 const mat={
  cream:new THREE.MeshStandardMaterial({color:0xc5c3b2,roughness:.94}),
  cement:new THREE.MeshStandardMaterial({color:0x999c91,roughness:.97}),
  metal:new THREE.MeshStandardMaterial({color:0x7b8581,roughness:.81,metalness:.12}),
  dark:new THREE.MeshStandardMaterial({color:0x414943,roughness:.88}),
  trim:new THREE.MeshStandardMaterial({color:0xa6aca2,roughness:.85}),
  yellow:new THREE.MeshStandardMaterial({color:0xbe9e53,roughness:.84}),
  red:new THREE.MeshStandardMaterial({color:0x955c4e,roughness:.9}),
  blue:new THREE.MeshStandardMaterial({color:0x637980,roughness:.87}),
  glass:new THREE.MeshStandardMaterial({color:0x53686c,roughness:.43,metalness:.12}),
  rubber:new THREE.MeshStandardMaterial({color:0x323934,roughness:1}),
  lamp:new THREE.MeshBasicMaterial({color:0xe6e5d6})
 };
 type Key=keyof typeof mat;
 const sets=new Map<string,{key:Key;kind:Kind;parts:Part[]}>(),textures:THREE.Texture[]=[];
 const cube=new THREE.BoxGeometry(1,1,1),cylinder=new THREE.CylinderGeometry(.5,.5,1,10);
 const identity=new THREE.Quaternion();
 function add(kind:Kind,key:Key,x:number,y:number,z:number,w:number,h:number,d:number,q=identity){
  if(Math.min(w,h,d)<=0)return;
  const id=kind+':'+key;let set=sets.get(id);if(!set){set={key,kind,parts:[]};sets.set(id,set);}
  set.parts.push({position:new THREE.Vector3(x,y,z),size:new THREE.Vector3(w,h,d),rotation:q.clone()});
 }
 function box(key:Key,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
  add('box',key,x,y,z,w,h,d,new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)));
 }
 // A beam between endpoints, suitable for pitched roofs and visible trusses.
 function beam(key:Key,a:[number,number,number],b:[number,number,number],w:number,d=w,kind:Kind='box'){
  const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),v=end.clone().sub(start),p=start.add(end).multiplyScalar(.5);
  add(kind,key,p.x,p.y,p.z,w,v.length(),d,new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()));
 }
 // Flat, opaque architectural signs, not interactive controls.
 function sign(text:string,x:number,y:number,z:number,w:number,h:number,yaw:number,theme:'plain'|'warning'|'blue'='plain'){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const c=canvas.getContext('2d')!;
  c.fillStyle=theme==='blue'?'#526973':theme==='warning'?'#b39a58':'#424a45';c.fillRect(0,0,512,128);
  c.strokeStyle=theme==='warning'?'#50492e':'#bfc4b9';c.lineWidth=3;c.strokeRect(6,6,500,116);
  c.fillStyle=theme==='warning'?'#322d22':'#f0eee2';c.font='bold 49px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,65,478);
  const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;textures.push(t);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));m.position.set(x,y,z);m.rotation.y=yaw;group.add(m);
 }
 // Coordinates on a facade: along u, up v, and positive offset into the
 // viewing side. Every at-height part sits against existing solid mass.
 function facade(axis:'x'|'z',fixed:number,side:number,center:number){
  const yaw=axis==='x'?side*Math.PI/2:side>0?0:Math.PI;
  const point=(u:number,y:number,o:number):[number,number,number]=>axis==='x'?[fixed+side*o,y,center+u]:[center+u,y,fixed+side*o];
  return {
   b(key:Key,u:number,y:number,o:number,w:number,h:number,d:number){const [x,yy,z]=point(u,y,o);box(key,x,yy,z,axis==='x'?d:w,h,axis==='x'?w:d);},
   s(text:string,u:number,y:number,o:number,w:number,h:number,theme:'plain'|'warning'|'blue'='plain'){const [x,yy,z]=point(u,y,o);sign(text,x,yy,z,w,h,yaw,theme);}
  };
 }
 function shutter(f:ReturnType<typeof facade>,u:number,w:number,h:number,base:number,number:string){
  // Shut roller door with jambs, slats, housing and identifying number.
  f.b('dark',u,base+h/2,.10,w+.20,h+.20,.18);
  f.b('metal',u,base+h/2,.207,w-.20,h-.12,.04);
  for(let y=base+.14;y<base+h-.09;y+=.16)f.b('dark',u,y,.237,w-.23,.026,.021);
  for(const s of [-1,1]){
   f.b('trim',u+s*(w/2+.075),base+h/2,.26,.18,h+.25,.13);
   f.b('yellow',u+s*(w/2+.075),base+.48,.34,.17,.82,.055);
   for(let i=0;i<3;i++)f.b('dark',u+s*(w/2+.075),base+.20+i*.23,.38,.17,.085,.027);
  }
  f.b('dark',u,base+h+.12,.25,w+.48,.32,.20);
  f.s(number,u,base+h*.72,.274,Math.min(2.1,w*.55),.38,'plain');
 }
 function personnel(f:ReturnType<typeof facade>,u:number,base:number,label:string){
  f.b('dark',u,base+1.10,.13,1.36,2.25,.15);
  f.b('blue',u,base+1.10,.225,1.18,2.10,.05);
  f.b('glass',u,base+1.64,.267,.69,.38,.022);
  f.b('trim',u,base+1.43,.282,.82,.055,.030);
  f.b('trim',u+.42,base+1.02,.29,.09,.18,.05);
  f.b('rubber',u,base+.10,.267,1.10,.16,.028);
  f.s(label,u,base+2.37,.165,1.56,.24);
 }
 function window(f:ReturnType<typeof facade>,u:number,y:number,w:number,h:number){
  f.b('dark',u,y,.15,w+.16,h+.14,.15);f.b('glass',u,y,.24,w,h,.035);
  for(let i=-1;i<=1;i++)f.b('trim',u+i*w*.33,y,.27,.055,h+.05,.05);
  f.b('trim',u,y-h/2+.03,.28,w+.12,.065,.07);
  f.b('trim',u,y+h/2-.03,.28,w+.12,.065,.07);
 }
 function vent(f:ReturnType<typeof facade>,u:number,y:number,w:number,h:number){
  f.b('dark',u,y,.12,w,h,.14);f.b('metal',u,y,.20,w-.12,h-.12,.05);
  for(let q=y-h/2+.10;q<y+h/2-.06;q+=.10)f.b('rubber',u,q,.24,w-.16,.028,.025);
  f.b('trim',u,y-h/2,.24,w,.05,.08);
 }
 function portal(p:ArchitecturePortal,relay:boolean){
  const axis=p.axis,along=axis==='x'?'z':'x',fixed=axis==='x'?p.x:p.z,center=along==='x'?p.x:p.z;
  // Jamb center is 10 cm beyond the actual gap edge. Its inner face
  // does not protrude into the collision opening.
  const sideDepth=relay?.72:.52,jamb=.20,clear=p.clearHeight;
  for(const side of [-1,1]){
   const t=center+side*(p.width/2+jamb/2);
   box('metal',axis==='x'?fixed:t,clear/2,axis==='x'?t:fixed,axis==='x'?sideDepth:jamb,clear,axis==='x'?jamb:sideDepth);
   for(const facing of [-1,1]){
    const f=facade(axis,fixed+facing*(relay?.31:.22),facing,center);
    f.b('yellow',side*(p.width/2+jamb/2),.47,.035,jamb,.84,.04);
    for(let i=0;i<3;i++)f.b('dark',side*(p.width/2+jamb/2),.20+i*.23,.06,jamb,.09,.02);
   }
  }
  const top=relay?.46:.42;
  box('dark',p.x,clear+top/2,p.z,axis==='x'?sideDepth:p.width+.4,top,axis==='x'?p.width+.4:sideDepth);
  for(const facing of [-1,1]){
   const f=facade(axis,fixed+facing*sideDepth/2,facing,center);
   f.b('trim',0,clear+.07,.025,p.width+.26,.08,.04);
   // Hangar retains the existing overhead room labels above the lintel.
   if(relay)f.s(p.label,0,clear+.27,.055,Math.min(2.2,p.width*.48),.26,'warning');
  }
 }
 function finish(){
  const matrix=new THREE.Matrix4();let total=0;
  for(const set of sets.values()){
   const batch=new THREE.InstancedMesh(set.kind==='box'?cube:cylinder,mat[set.key],set.parts.length);
   for(const [i,p] of set.parts.entries())batch.setMatrixAt(i,matrix.compose(p.position,p.rotation,p.size));
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();group.add(batch);total+=set.parts.length;
  }
  root.userData.architectureParts=total;root.userData.architectureBatches=sets.size;
  return ()=>{for(const t of textures)t.dispose();};
 }
 return {box,beam,sign,facade,shutter,personnel,window,vent,portal,finish};
}

export function addRelayArchitecture(root:THREE.Group,map:ArenaMap){
 const k=kit(root,'Industrial compound architecture V2'),h=map.half;
 // Real building silhouettes beyond the solid perimeter: three different
 // warehouse roof profiles, clerestory glazing, vents and an external tank.
 for(const side of [-1,1]){
  for(const [i,z,w,d,height] of [[0,-15,8,12,8.2],[1,2,9,16,9.0],[2,18,8,10,7.2]] as const){
   const x=side*(h+w/2+1.4),facing=x-side*w/2,face=k.facade('x',facing,-side,z);
   k.box(i===0?'cream':i===1?'metal':'cement',x,height/2,z,w,height,d);
   // Steel wall panels and alternating clerestory windows.
   for(let u=-d/2+.65;u<d/2-.45;u+=1.8){
    face.b('trim',u,height*.62,.03,.07,height*.72,.055);
    if(i!==2)k.window(face,u+.55,height-1.35,1.07,.93);
    else k.vent(face,u+.55,height-1.15,.82,.60);
   }
   face.b('dark',0,height-.30,.025,d,.34,.055);
   if(i===1){
    // Double pitched roof, whose ridge reads above the perimeter.
    const rise=1.55,span=w/2+.34,len=Math.hypot(span,rise),angle=Math.atan2(rise,span);
    for(const s of [-1,1])k.box('dark',x+s*span/2,height+rise/2,z,len,.18,d+.65,0,0,-s*angle);
    k.box('trim',x,height+rise+.08,z,.20,.16,d+.72);
    for(const t of [-1,1])for(let n=0;n<8;n++){
     const ww=w*(1-(n+.5)/8);k.box('metal',x,height+(n+.5)*rise/8,z+t*(d/2-.07),ww,rise/8+.025,.16);
    }
   }else{
    k.box('dark',x,height+.10,z,w+.44,.20,d+.44);
    k.box('metal',x,height+.69,z,1.7,1.05,1.4);k.box('dark',x,height+1.24,z,1.9,.15,1.6);
    for(const s of [-1,1])k.box('trim',x+s*w*.40,height+.36,z,.11,.52,d+.22);
   }
  }
  // The visible near side of the perimeter now reads as the ground-floor
  // warehouse facade rather than a blank bounding wall.
  const face=k.facade('x',side*h,-side,0);
  face.b('cement',0,.40,.032,h*2-.6,.72,.042);
  face.b('trim',0,5.05,.075,h*2-.6,.22,.12);
  for(const z of [-18,18]){
   k.shutter(face,z,5.6,3.30,.05,z<0?'D-08':'D-12');
   k.personnel(face,z+(z<0?4.1:-4.1),.04,'STAFF ONLY');
   k.vent(face,z,4.45,2.25,.64);
  }
  for(const z of [-7,7]){
   k.window(face,z,2.88,3.9,1.02);face.b('cream',z,4.12,.055,4.55,.53,.075);
   k.vent(face,z,.92,1.25,.58);
  }
  // Shallow wall-mounted service conduit and upright rainwater pipes.
  face.b('metal',0,4.90,.16,h*2-1.8,.07,.10);
  for(const z of [-h+1.2,h-1.2])face.b('dark',z,2.7,.15,.105,5.2,.12);
 }
 for(const side of [-1,1]){
  const z=side*(h+7.8);k.box('cream',0,4.4,z,20,8.8,9);
  k.box('dark',0,8.94,z,20.55,.24,9.45);
  const f=k.facade('z',z-side*4.5,-side,0);
  for(const x of [-8,-4,0,4,8])k.window(f,x,7.15,2.6,1.14);
  k.box('metal',-5.7,9.7,z,1.25,1.42,1.25);k.box('trim',-5.7,10.45,z,1.48,.13,1.48);
  const near=k.facade('z',side*h,-side,0);
  for(const x of [-10.2,10.2]){
   k.shutter(near,x,5.8,3.46,.05,side>0?'LOADING':'SERVICE');
   k.vent(near,x,4.58,2.4,.62);
  }
  k.personnel(near,-16.4,.04,'CREW');k.personnel(near,16.4,.04,'OFFICE');
  // Center signs from the existing map remain visible.
  near.b('trim',0,5.08,.10,h*2-1.6,.19,.14);
 }
 // Route-defining lintels are above the player jump envelope, and the
 // uprights are inside existing bulkhead footprints.
 for(const p of RELAY_PORTALS)k.portal(p,true);
 // Landmark radio tower: lattice rather than a lone rectangular post.
 // The existing reactor is 4.2m high; the base occupies that same cover.
 for(const s of [-1,1])for(const t of [-1,1])k.beam('metal',[s*.93,4.45,t*.93],[s*.42,8.1,t*.42],.12);
 for(const y of [5.55,6.65,7.75]){
  const r=.93-(y-4.45)/3.65*.51;
  for(const s of [-1,1]){k.beam('metal',[-r,y,s*r],[r,y,s*r],.09);k.beam('metal',[s*r,y,-r],[s*r,y,r],.09);}
 }
 for(const side of [-1,1]){
  k.beam('metal',[side*.91,4.45,-.91],[side*.59,6.65,.59],.08);
  k.beam('metal',[-.91,4.45,side*.91],[.59,6.65,side*.59],.08);
 }
 k.box('metal',0,8.14,0,1.15,.18,1.15);
 k.beam('metal',[0,8.2,0],[0,9.75,0],.12,.12,'cylinder');
 k.box('red',0,9.77,0,.27,.18,.27);
 root.userData.architecturePortals=RELAY_PORTALS.length;
 return k.finish();
}

export function addHangarArchitecture(root:THREE.Group){
 const k=kit(root,'Hangar architectural modules V2');
 const h=HANGAR_HALF;
 // Closed loading doors replace the shallow painted portal panels at the
 // two ends. Their mass remains behind the physical perimeter.
 for(const side of [-1,1]){
  const f=k.facade('z',side*h,-side,0);
  k.shutter(f,0,8.6,4.50,.04,side<0?'01 / CARGO DOCK':'02 / RECEIVING');
  f.b('cream',0,5.19,.05,10.4,.35,.09);
  k.personnel(f,-8.2,.04,'AUTHORIZED');k.personnel(f,8.2,.04,'SERVICE');
  for(const s of [-1,1])k.vent(f,s*6.3,4.15,1.35,.75);
 }
 for(const p of HANGAR_PORTALS)k.portal(p,false);
 // Side rooms have recognizable wall fixtures. Wall-mounted panels are
 // opaque/set dressing; no false window into a playable room.
 for(const a of HANGAR_ZONES.filter(z=>Math.abs(z.x)>HANGAR_WING_EDGE)){
  const side=Math.sign(a.x),f=k.facade('x',side*h,-side,a.z);
  const service=a.short==='MAINT'||a.short==='POWER',living=a.short==='CREW'||a.short==='CONTROL';
  const offset=a.d*.28;
  for(const s of [-1,1]){
   const u=s*offset;
   if(living){
    // Flight/crew information display in the center is preserved.
    k.window(f,u,2.62,2.5,1.1);
    f.b('cream',u,1.60,.075,2.65,.17,.095);
   }else if(service){
    k.vent(f,u,2.54,2.4,1.45);
    f.b('metal',u,1.23,.09,1.9,.18,.13);
   }else{
    k.shutter(f,u,3.15,2.85,.04,a.short==='CARGO'?'FREIGHT':'STORES');
   }
  }
  if(service){
   f.b('metal',0,4.32,.15,a.d-.75,.105,.12);
   for(const s of [-1,1])f.b('dark',s*(a.d/2-.75),2.65,.19,.11,3.2,.12);
  }
 }
 // High bridge crane spans the hall. Parallel rails and braced beams have
 // believable support without adding a new platform or walkable elevation.
 for(const side of [-1,1]){
  k.box('metal',side*9.10,6.08,0,.20,.32,h*2-1.2);
  for(const z of [-26,-18,-10,-2,6,14,22]){
   k.beam('dark',[side*10.37,5.63,z],[side*9.05,5.99,z],.14,.13);
   k.box('dark',side*10.40,5.66,z,.20,.38,.22);
  }
 }
 const cz=-12.5;
 for(const z of [cz-1.35,cz+1.35]){
  k.box('yellow',0,5.66,z,18.8,.32,.24);
  k.box('yellow',0,6.18,z,18.8,.24,.20);
  for(let x=-8.9;x<8.3;x+=1.65){
   k.beam('yellow',[x,5.74,z],[x+1.32,6.11,z],.10,.13);
  }
 }
 for(const s of [-1,1])k.box('dark',s*8.82,5.95,cz,.50,.39,3.18);
 k.box('metal',0,6.24,cz,2.45,.38,3.03);
 k.box('dark',0,5.73,cz,1.65,.55,1.35);
 k.beam('dark',[0,5.47,cz],[0,4.85,cz],.065,.065,'cylinder');
 k.box('yellow',0,4.76,cz,.29,.20,.21);
 k.box('metal',0,4.63,cz,.43,.09,.27);
 k.sign('BRIDGE CRANE / 02',0,5.66,cz+1.51,3.15,.28,0,'plain');
 root.userData.architecturePortals=HANGAR_PORTALS.length;
 return k.finish();
}
