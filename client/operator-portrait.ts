import type {OperatorProfile} from '../shared/operators.ts';
// Original grounded vector portraits matching the human operator uniforms.
export function operatorPortrait(p:Readonly<OperatorProfile>):SVGSVGElement{
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
 const col=(n:number)=>'#'+n.toString(16).padStart(6,'0');
 const shape=(d:string,fill:string,stroke='#29322e')=>{const e=document.createElementNS(ns,'path');e.setAttribute('d',d);e.setAttribute('fill',fill);e.setAttribute('stroke',stroke);e.setAttribute('stroke-width','1.1');e.setAttribute('stroke-linejoin','round');svg.append(e);};
 const suit=col(p.suit),armor=col(p.armor),plate=col(p.plates),visor=col(p.visor);
 svg.setAttribute('viewBox','0 0 96 108');svg.setAttribute('aria-hidden','true');svg.classList.add('operator-portrait');
 shape('M2 2H94V106H2Z','#323b37','#737c70');
 shape('M2 78L94 37V106H2Z','#465048','none');
 shape('M7 105L12 83 27 68 39 61H57L69 68 84 83 89 105Z',suit);
 shape('M26 76L35 65 40 80H56L61 65 71 76 65 105H31Z',armor);
 shape('M32 86H45V102H32ZM51 86H64V102H51Z',plate);
 shape('M31 83H46V88H31ZM50 83H65V88H50Z','#454b40');
 shape('M39 55H57V73L48 78 39 73Z','#9b795f');
 shape('M31 31Q48 22 65 31L66 51 59 64 48 70 37 64 30 51Z','#ba9375');
 shape('M29 42L25 40 25 51 32 55ZM67 42L71 40 71 51 64 55Z','#a17b62');
 const mask=p.id==='scout'||p.id==='specter';
 if(mask)shape('M30 45L48 49 66 45 64 59 57 66 48 70 39 66 32 59Z',suit);
 else{
  shape('M35 43H44L43 47H36ZM52 43H61L60 47H53Z','#41443b','none');
  shape('M47 46L44 55 51 55Z','#98755e','none');
  shape('M42 61Q48 58 54 61L52 63H44Z','#80624f','none');
 }
 if(p.id==='scout'){
  shape('M25 36L27 23 37 15H60L70 25 72 35Z',armor);
  shape('M26 35H73L69 40H30Z',plate);
 }else{
  shape('M23 37L26 23 35 15 48 12 61 15 70 23 73 37 67 42H29Z',plate);
  shape('M25 35H71L68 41H28Z',armor);
  shape('M27 41H34V54H27ZM62 41H69V54H62Z',armor);
 }
 if(p.id==='specter'||p.id==='vanguard'){
  shape('M30 42L48 43 66 42 64 52H32Z','#303734');
  shape('M33 44H45V50H34ZM51 44H63L62 50H51Z',visor);
 }else if(p.id==='engineer'){
  shape('M35 31H61V37H35Z','#343d38');shape('M37 32H46V36H37ZM50 32H59V36H50Z',visor);
 }
 shape('M24 43H30V54H24ZM66 43H72V54H66Z','#303632');
 shape('M26 53L34 56H40V58H33L26 55Z','#323934','none');
 if(p.id==='scout')shape('M23 81L24 67H29L30 81Z','#424a41');
 return svg;
}
