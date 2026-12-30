import * as THREE from 'three';
import {setText} from './performance.ts';
import {SHOP_PRICES,CAPTURE_SECONDS} from '../shared/control.ts';
import {WEAPONS} from '../shared/weapons.ts';
import type {WeaponId} from '../shared/weapons.ts';
import type {Snapshot,PlayerSnapshot} from '../shared/net.ts';
const byId=(id:string)=>document.getElementById(id)!;
export function bindControlShop(purchase:(id:WeaponId)=>void){
 const items=byId('shop-items');for(const id of Object.keys(SHOP_PRICES) as WeaponId[]){
  const b=document.createElement('button');b.type='button';b.dataset.buy=id;b.className='secondary shop-item';b.addEventListener('click',()=>purchase(id));items.append(b);
 }
}
export function updateControlUI(s:Snapshot,p:PlayerSnapshot){
 const c=s.control;byId('round-shop').hidden=!c;byId('control-hud').hidden=!c;
 if(!c)return;
 const hasWallet=typeof p.credits==='number'&&Number.isSafeInteger(p.credits)&&p.credits>=0;
 const credits=hasWallet?p.credits!:0,buy=hasWallet&&(s.round.phase==='lobby'||s.round.phase==='warmup');
 setText(byId('shop-wallet'),hasWallet?credits+' CR':'Wallet unavailable');setText(byId('control-wallet'),hasWallet?credits+' CR':'— CR');
 setText(byId('shop-phase'),!hasWallet?'Waiting for authoritative wallet state.':buy?'Buy equipment before the round starts. Credits are match-only.':'Shop closed. Available before the next round.');
 for(const b of byId('shop-items').querySelectorAll<HTMLButtonElement>('[data-buy]')){
  const id=b.dataset.buy as WeaponId,equipped=p.weapon===id||p.stowedWeapon===id;
  const disabled=!buy||equipped||credits<SHOP_PRICES[id];if(b.disabled!==disabled)b.disabled=disabled;setText(b,WEAPONS[id].name+' · '+(equipped?'EQUIPPED':SHOP_PRICES[id]+' CR'));
 }
 (byId('control-cyan') as HTMLProgressElement).value=c.cyan;(byId('control-amber') as HTMLProgressElement).value=c.amber;
 setText(byId('control-title'),'CONTROL · '+s.round.cyan+' : '+s.round.amber+' / 5');
 setText(byId('control-status'),c.seriesWinner!=='none'?c.seriesWinner.toUpperCase()+' SERIES WIN':s.round.phase==='intermission'?c.reason:c.contested?'CONTESTED':c.occupant==='none'?c.zone.label:c.occupant.toUpperCase()+' CAPTURING · '+Math.floor(100*c[c.occupant]/CAPTURE_SECONDS)+'%');
}
export function createControlMarker(scene:THREE.Scene){
 const mesh=new THREE.Mesh(new THREE.RingGeometry(.93,1,40),new THREE.MeshBasicMaterial({color:0xd7bd80,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false}));
 mesh.rotation.x=-Math.PI/2;mesh.visible=false;scene.add(mesh);
 return (s?:Snapshot)=>{const c=s?.control;mesh.visible=!!c;if(!c)return;mesh.position.set(c.zone.x,.025,c.zone.z);mesh.scale.setScalar(c.zone.radius);mesh.material.color.setHex(c.contested?0xe0dbcc:c.occupant==='cyan'?0x91d7d1:c.occupant==='amber'?0xe4bb7b:0xd7bd80);};
}
