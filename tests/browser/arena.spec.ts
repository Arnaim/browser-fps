import { test,expect } from '@playwright/test';
test('production training arena supports movement, jump, target hits, reload and reset',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/');
 await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true');
 await expect(page.locator('#viewport canvas')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Training arena.'})).toBeVisible();
 await page.locator('#threats').uncheck();
 await page.getByRole('button',{name:'Enter training arena'}).click();
 await expect(page.locator('#menu')).toBeHidden();
 await expect(page.locator('#ammo')).toHaveText('24');
 await page.keyboard.down('KeyF');
 try{await expect.poll(async()=>Number(await page.locator('#score').textContent()),{timeout:10000}).toBeGreaterThan(0);}
 finally{await page.keyboard.up('KeyF');}
 await expect.poll(async()=>Number(await page.locator('#ammo').textContent())).toBeLessThan(24);
 await page.keyboard.press('KeyR');
 await expect(page.locator('#ammo')).toHaveText('24',{timeout:10000});
 await expect.poll(async()=>Number(await page.locator('#reserve').textContent())).toBeLessThan(96);
 await page.keyboard.press('Space');
 await expect.poll(async()=>Number((await page.locator('#position').textContent())?.match(/Y ([\d.]+)/)?.[1]??0),{intervals:[30,50,80,100],timeout:5000}).toBeGreaterThan(0);
 await page.keyboard.down('KeyW');try{await expect.poll(async()=>await page.locator('#position').textContent()).not.toContain('Z 12.0');}finally{await page.keyboard.up('KeyW');}
 await page.keyboard.press('KeyK');await expect(page.locator('#score')).toHaveText('0');await expect(page.locator('#health')).toHaveText('100');
 await page.keyboard.press('Escape');await expect(page.locator('#menu')).toBeVisible();expect(errors).toEqual([]);
});

test('second map renders and starts from its distinct training spawn',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/');await expect(page.locator('#viewport')).toHaveAttribute('data-map','hangar');
 await page.locator('#mapselect').selectOption('relay');await expect(page.locator('#viewport')).toHaveAttribute('data-map','relay');
 await expect(page.locator('#mapname')).toHaveText('Crimson Relay');await page.getByRole('button',{name:'Enter training arena'}).click();
 await expect(page.locator('#position')).toContainText('Z 16.0');
 await page.keyboard.down('KeyF');try{await expect.poll(async()=>Number(await page.locator('#score').textContent()),{timeout:10000}).toBeGreaterThan(0);}finally{await page.keyboard.up('KeyF');}
});
