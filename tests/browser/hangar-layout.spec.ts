import {test,expect} from '@playwright/test';
test('offline layout lab renders, exposes zone map and allows training combat',async({page},info)=>{
 test.setTimeout(45000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/?map=hangar-layout');await expect(page.locator('#viewport')).toHaveAttribute('data-map','hangar-layout');
 await expect(page.locator('#viewport')).toHaveAttribute('data-dock-art','ready');
 await expect(page.locator('#viewport')).toHaveAttribute('data-dock-ship','ready',{timeout:15000});
 await expect(page.locator('#viewport')).toHaveAttribute('data-dock-fixtures','10');
 await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-vendor-props')),{timeout:15000}).toBeGreaterThanOrEqual(8);
 await expect(page.locator('#layout-hud')).toBeVisible();await expect(page.locator('#layout-zone')).toHaveText('Arrival hall');
 await page.locator('#threats').uncheck();await page.getByRole('button',{name:'Enter training arena'}).click();
 await expect(page.locator('#position')).toContainText('Z 25.0');
 await page.screenshot({path:info.outputPath('arrival-hall.png')});
 await page.keyboard.down('KeyF');try{await expect.poll(async()=>Number(await page.locator('#score').textContent()),{timeout:10000}).toBeGreaterThan(0);}finally{await page.keyboard.up('KeyF');}
 // Enter an adjacent room via the south doorway; the zone name changes.
 await page.keyboard.down('KeyW');try{await expect.poll(async()=>Number((await page.locator('#position').textContent())?.match(/Z (-?[\d.]+)/)?.[1]??25),{intervals:[50,100,150],timeout:5000}).toBeLessThan(20.5);}finally{await page.keyboard.up('KeyW');}
 await page.keyboard.down('KeyD');try{await expect(page.locator('#layout-zone')).toHaveText('Crew quarters',{timeout:7000});}finally{await page.keyboard.up('KeyD');}
 expect(errors).toEqual([]);
});
