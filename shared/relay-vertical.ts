import type { Obstacle } from './arena.ts';

// These volumes are shared by movement, server hit tests, navigation and art.
// Each deck has two approaches; the middle remains a ground-level underpass.
export const RELAY_DECK_HEIGHT = 2.4;
export const RELAY_DECKS = [
 {id:'north',name:'North service deck',x:0,z:-26.5,end:-1},
 {id:'south',name:'South service deck',x:0,z:26.5,end:1}
] as const;
export type RelayTraversal = Obstacle & {
 id:string;
 kind:'deck'|'ramp'|'step'|'rail'|'support'|'cover';
};

export const RELAY_TRAVERSAL:readonly RelayTraversal[] = RELAY_DECKS.flatMap(deck => {
 const {id,z,end}=deck;
 const volumes:RelayTraversal[] = [
  {id:id+'-deck',kind:'deck',x:0,z,width:12,depth:4,baseY:2.15,height:.25},
  {id:id+'-ramp',kind:'ramp',x:end*9.6,z,width:7.2,depth:3.2,height:RELAY_DECK_HEIGHT,ramp:{axis:'x',direction:end===-1?1:-1}},
  {id:id+'-back-rail',kind:'rail',x:0,z:z+end*1.92,width:12,depth:.16,baseY:RELAY_DECK_HEIGHT,height:.85},
  {id:id+'-left-rail',kind:'rail',x:-4,z:z-end*1.92,width:4,depth:.16,baseY:RELAY_DECK_HEIGHT,height:.85},
  {id:id+'-right-rail',kind:'rail',x:4,z:z-end*1.92,width:4,depth:.16,baseY:RELAY_DECK_HEIGHT,height:.85},
  {id:id+'-equipment',kind:'cover',x:end*3.5,z:z+end*1.05,width:1.6,depth:1,height:1.1,baseY:RELAY_DECK_HEIGHT}
 ];
 // Eight real 30 cm risers. The upper tread meets the deck with no gap.
 for(let step=1;step<=8;step++)volumes.push({
  id:id+'-step-'+step,kind:'step',x:-end*(6+(8-step+.5)*.55),z,
  width:.55,depth:3.2,height:step*.3
 });
 for(const x of [-5.6,5.6])for(const offset of [-1.6,1.6])volumes.push({
  id:id+'-support-'+x+'-'+offset,kind:'support',x,z:z+offset,width:.3,depth:.3,height:2.15
 });
 return volumes;
});
