import {WEAPONS,weaponProfile} from '../shared/weapons.ts';
export function populateArmory(primary:HTMLSelectElement,secondary:HTMLSelectElement){
 for(const [select,slot] of [[primary,'primary'],[secondary,'secondary']] as const){const previous=select.value;select.replaceChildren(...Object.values(WEAPONS).filter(p=>p.slot===slot).map(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name+' · '+p.role;return o;}));if([...select.options].some(o=>o.value===previous))select.value=previous;}
}
export function describeEquipment(primary:HTMLSelectElement,secondary:HTMLSelectElement,detail:HTMLElement){const draw=()=>{const a=weaponProfile(primary.value),b=weaponProfile(secondary.value);detail.textContent=a.name+' · '+a.mode.toUpperCase()+' · '+a.magazine+' cells · '+a.damage+' damage / '+b.name+' · '+b.mode.toUpperCase()+' · '+b.magazine+' cells · '+b.damage+' damage';};draw();primary.addEventListener('change',draw);secondary.addEventListener('change',draw);}
