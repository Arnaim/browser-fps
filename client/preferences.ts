// Only non-sensitive presentation controls live on this device.
export function bindPreferences(prefix:string,inputs:readonly (HTMLInputElement|HTMLSelectElement)[]){
 for(const input of inputs){const key='browser-fps:'+prefix+':'+input.id;
  try{const saved=localStorage.getItem(key);if(saved!==null){
   if(input instanceof HTMLSelectElement){if([...input.options].some(o=>o.value===saved))input.value=saved;}
   else if(input.type==='checkbox')input.checked=saved==='true';
   else if(input.type==='range'){const n=Number(saved);if(Number.isFinite(n))input.value=String(Math.max(Number(input.min),Math.min(Number(input.max),n)));}
  }}catch{/* Storage is optional. */}
  input.addEventListener('change',()=>{try{localStorage.setItem(key,input instanceof HTMLInputElement&&input.type==='checkbox'?String(input.checked):input.value);}catch{/* Optional. */}});
 }
}
