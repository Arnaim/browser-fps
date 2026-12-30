import {arenaMap} from '../shared/maps.ts';
export function bindArenaPreview(select:HTMLSelectElement,caption:string){
 const preview=document.querySelector<HTMLElement>('.arena-preview'),title=document.getElementById('preview-map-title'),subtitle=document.getElementById('preview-map-caption');
 const refresh=()=>{const map=arenaMap(select.value);if(preview)preview.dataset.map=map.id;if(title)title.textContent=map.name;if(subtitle)subtitle.textContent=map.half*2+' × '+map.half*2+' m · '+caption;};
 refresh();select.addEventListener('change',refresh);return refresh;
}
export function syncLobbyRows(rows:readonly HTMLElement[],status:string){
 const lobby=document.getElementById('lobby-players'),label=document.getElementById('lobby-round');
 if(lobby)lobby.replaceChildren(...rows.map(row=>row.cloneNode(true)));
 if(label)label.textContent=status;
}
