import {test,expect} from '@playwright/test';
test('offline layout lab renders, exposes zone map and allows training combat',async({page},info)=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:640,height:360});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error'&&/THREE.WebGLProgram|shader error|VALIDATE_STATUS/i.test(msg.text()))errors.push(msg.text());});
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 const importedAssets=new Set<string>();page.on('response',r=>{if(r.ok()&&r.url().includes('/assets/environment/'))importedAssets.add(new URL(r.url()).pathname);});
 await page.goto('/?map=hangar-layout');await expect(page.locator('#viewport')).toHaveAttribute('data-map','hangar-layout');
 await expect(page.locator('#viewport')).toHaveAttribute('data-visual-style','tactical-hangar');
 await expect(page.locator('#viewport')).toHaveAttribute('data-material-tiles','3');
 await expect(page.locator('#viewport')).toHaveAttribute('data-architecture-portals','10');
 await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-architecture-parts'))).toBeGreaterThan(150);
 await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-architecture-batches'))).toBeLessThanOrEqual(16);
 await expect(page.locator('#viewport')).toHaveAttribute('data-dock-art','ready');
 await expect(page.locator('#viewport')).toHaveAttribute('data-dock-ship','ready',{timeout:15000});
 await expect(page.locator('#viewport')).toHaveAttribute('data-dock-fixtures','12');
 await expect(page.locator('#viewport')).toHaveAttribute('data-west-art','ready');
 await expect(page.locator('#viewport')).toHaveAttribute('data-west-fixtures','15');
 await expect(page.locator('#viewport')).toHaveAttribute('data-east-art','ready');
 await expect(page.locator('#viewport')).toHaveAttribute('data-east-fixtures','15');
 await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-polish-parts'))).toBeGreaterThan(100);
 await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-polish-batches'))).toBeLessThanOrEqual(6);
 await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-east-props')),{timeout:20000}).toBeGreaterThanOrEqual(7);
 await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-west-props')),{timeout:20000}).toBeGreaterThanOrEqual(8);
 await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-vendor-props')),{timeout:15000}).toBeGreaterThanOrEqual(8);
 await expect.poll(()=>[...importedAssets].some(p=>p.endsWith('/conveyor/conveyor.glb'))).toBeTruthy();
 await expect.poll(()=>[...importedAssets].some(p=>p.endsWith('/warehouse/cable-reel.glb'))).toBeTruthy();
 await expect(page.locator('#viewport')).toHaveAttribute('data-hangar-bay-count','6');
 await expect(page.locator('#viewport')).toHaveAttribute('data-hangar-bay-loaded','6',{timeout:30000});
 await expect(page.locator('#layout-hud')).toBeVisible();await expect(page.locator('#layout-zone')).toHaveText('Arrival hall');
 await page.locator('#quality').selectOption('0.75');await page.locator('#threats').uncheck();await page.getByRole('button',{name:'Enter training arena'}).click();
 await expect(page.locator('#position')).toContainText('Z 25.0');
 await page.screenshot({path:info.outputPath('arrival-hall.png')});
 await page.keyboard.down('KeyF');try{await expect.poll(async()=>Number(await page.locator('#score').textContent()),{timeout:10000}).toBeGreaterThan(0);}finally{await page.keyboard.up('KeyF');}
 // Navigate to the center of the doorway using current HUD position. Stop
 // key input between adjustments so a slow CI render cannot overshoot it.
 const readZ=async()=>Number((await page.locator('#position').textContent())?.match(/Z (-?[\d.]+)/)?.[1]??25);
 for(let i=0;i<12;i++){
  const z=await readZ();if(Math.abs(z-18.75)<.65)break;
  const key=z>18.75?'KeyW':'KeyS';await page.keyboard.down(key);
  try{await page.waitForFunction(({forward})=>{const v=Number(document.getElementById('position')?.textContent?.match(/Z (-?[\d.]+)/)?.[1]??25);return forward?v<=19:v>=18.5;},{forward:z>18.75},{timeout:8000});}
  finally{await page.keyboard.up(key);}
 }
 expect(Math.abs((await readZ())-18.75)).toBeLessThan(1.0);
 await page.keyboard.down('KeyD');
 try{await page.waitForFunction(()=>Number(document.getElementById('position')?.textContent?.match(/X (-?[\d.]+)/)?.[1]??0)>11.5,undefined,{timeout:60000});}
 finally{await page.keyboard.up('KeyD');console.log('Traversal result:',await page.locator('#position').textContent(),await page.locator('#fps').textContent(),await page.locator('#menu').isHidden());}
 await expect(page.locator('#layout-zone')).toHaveText('Crew quarters');
 await page.screenshot({path:info.outputPath('crew-entry.png')});
 expect(errors).toEqual([]);
});
