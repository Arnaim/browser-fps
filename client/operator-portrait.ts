import type {OperatorProfile} from '../shared/operators.ts';
// Original vector portraits: each matches its playable model's palette and silhouette.
export function operatorPortrait(p:Readonly<OperatorProfile>):SVGSVGElement{
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 const col=(n:number)=>'#'+n.toString(16).padStart(6,'0');
 const shape=(d:string,fill:string,stroke='#15222b')=>{const e=document.createElementNS(ns,'path');e.setAttribute('d',d);e.setAttribute('fill',fill);e.setAttribute('stroke',stroke);e.setAttribute('stroke-width','1.2');e.setAttribute('stroke-linejoin','round');svg.append(e);};
 const suit=col(p.suit),armor=col(p.armor),plate=col(p.plates),visor=col(p.visor);
 svg.setAttribute('viewBox','0 0 96 108');svg.setAttribute('aria-hidden','true');svg.classList.add('operator-portrait');
 shape('M2 2H94V106H2Z','#0e1c2b','#486071');
 shape('M2 77L94 42V106H2Z','#142b3a','none');
 shape('M11 102L14 83 26 67 40 61H56L70 67 83 83 85 102Z',suit);
 shape('M22 74L33 66 40 82 48 88 56 82 64 66 76 74 68 96H28Z',armor);
 shape('M16 79L28 70 33 83 28 98H12Z',plate);
 shape('M80 79L68 70 63 83 68 98H84Z',plate);
 shape('M33 97L38 91H58L63 97 60 102H36Z',plate);
 shape('M42 73H54L52 79H44Z',visor,'none');
 if(p.id==='vanguard'){
  shape('M27 22Q48 8 69 22L77 37 75 55 63 67H33L21 55 19 37Z',plate);
  shape('M23 28L30 18 38 16 34 28Z',armor);
  shape('M73 28L66 18 58 16 62 28Z',armor);
  shape('M24 38Q48 31 72 38L69 51Q48 61 27 51Z',suit);
  shape('M31 39Q49 35 65 39L63 45Q48 49 33 45Z',visor,'none');
 }else if(p.id==='scout'){
  shape('M48 10L73 24 78 45 66 65 48 73 30 65 18 45 23 24Z',suit);
  shape('M25 29L48 18 71 29 65 47 57 60H39L31 47Z',armor);
  shape('M26 37H70L64 47H32Z',visor);
  shape('M66 15L69 4 73 5 72 21Z',plate);
 }else if(p.id==='engineer'){
  shape('M23 23L34 15H62L73 23 80 49 67 67H29L16 49Z',armor);
  shape('M30 26H66L70 34H26Z',plate);
  shape('M23 38H73V52L64 57H32L23 52Z',suit);
  shape('M29 41H67V48H29Z',visor,'none');
  shape('M36 57H60V64H36Z',plate);
 }else{
  shape('M29 17H67L79 35 72 56 60 69H36L24 56 17 35Z',suit);
  shape('M29 19L41 22 48 34 55 22 67 19 74 32 66 44 60 57 48 66 36 57 30 44 22 32Z',armor);
  shape('M28 37L43 41 41 48 31 44Z',visor,'none');
  shape('M68 37L53 41 55 48 65 44Z',visor,'none');
  shape('M44 46H52L51 58 48 62 45 58Z',plate);
 }
 return svg;
}
