import {OPERATORS,operatorId,operatorProfile,classProfile} from '../shared/operators.ts';
import type {OperatorId} from '../shared/operators.ts';
import {operatorPortrait} from './operator-portrait.ts';
const KEY='browser-fps:operator';
export function bindRoster(select:HTMLSelectElement,card:HTMLElement,onChange:(id:OperatorId)=>void){
 select.replaceChildren(...Object.values(OPERATORS).map(p=>{const option=document.createElement('option');option.value=p.id;option.textContent=p.name+' · '+p.role;return option;}));
 let selected:OperatorId='vanguard';try{selected=operatorId(localStorage.getItem(KEY));}catch{}select.value=selected;
 const draw=()=>{const profile=operatorProfile(select.value);selected=profile.id;card.replaceChildren();const swatch=operatorPortrait(profile);const body=document.createElement('div');const title=document.createElement('strong');title.textContent=profile.name;const desc=document.createElement('p');desc.textContent=profile.description;const cls=classProfile(selected),stats=document.createElement('strong'),passive=document.createElement('small'),tradeoff=document.createElement('small');stats.textContent=cls.health+' HP · '+Math.round(cls.speed*100)+'% movement';passive.textContent=cls.passive;tradeoff.textContent='Trade-off: '+cls.tradeoff;body.append(title,desc,stats,passive,tradeoff);card.append(swatch,body);onChange(selected);};
 draw();select.addEventListener('change',()=>{draw();try{localStorage.setItem(KEY,selected);}catch{}});
 return ()=>selected;
}
