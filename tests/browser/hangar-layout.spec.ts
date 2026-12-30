import {test,expect} from '@playwright/test';
test('offline layout lab renders, exposes zone map and allows training combat',async({page})=>{
 test.setTimeout(30000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/?map=hangar-layout');await expect(page.locator('#viewport')).toHaveAttribute('data-map','hangar-layout');
 await expect(page.locator('#layout-hud')).toBeVisible();await expect(page.locator('#layout-zone')).toHaveText('Arrival hall');
 await page.locator('#threats').uncheck();await page.getByRole('button',{name:'Enter training arena'}).click();
 await expect(page.locator('#position')).toContainText('Z 20.0');
 await page.keyboard.down('KeyF');try{await expect.poll(async()=>Number(await page.locator('#score').textContent()),{timeout:10000}).toBeGreaterThan(0);}finally{await page.keyboard.up('KeyF');}
 // Enter an adjacent room via the south doorway; the zone name changes.
 await page.keyboard.down('KeyW');try{await expect.poll(async()=>Number((await page.locator('#position').textContent())?.match(/Z (-?[\d.]+)/)?.[1]??20),{intervals:[50,100,150],timeout:5000}).toBeLessThan(16.5);}finally{await page.keyboard.up('KeyW');}
 await page.keyboard.down('KeyD');try{await expect(page.locator('#layout-zone')).toHaveText('Crew quarters',{timeout:7000});}finally{await page.keyboard.up('KeyD');}
 expect(errors).toEqual([]);
});
