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
 await expect.poll(async()=>Number(await page.locator('#ammo').textContent())).toBeLessThan(24);await expect(page.locator('#careerlevel')).toContainText('XP');
 await page.keyboard.press('KeyR');
 await expect(page.locator('#ammo')).toHaveText('24',{timeout:10000});
 await expect.poll(async()=>Number(await page.locator('#reserve').textContent())).toBeLessThan(96);
 await page.keyboard.press('Space');
 await expect.poll(async()=>Number((await page.locator('#position').textContent())?.match(/Y ([\d.]+)/)?.[1]??0),{intervals:[30,50,80,100],timeout:5000}).toBeGreaterThan(0);
 await page.keyboard.down('KeyW');try{await expect.poll(async()=>await page.locator('#position').textContent()).not.toContain('Z 25.0');}finally{await page.keyboard.up('KeyW');}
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

test('training supports distinct energy devices',async({page})=>{
 await page.goto('/?map=relay');await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true');await page.locator('#weaponselect').selectOption('ion');await expect(page.locator('#ammo')).toHaveText('8');await expect(page.locator('#weaponname')).toHaveText('ION CASTER');await page.locator('#weaponselect').selectOption('spark');await expect(page.locator('#ammo')).toHaveText('32');await expect(page.locator('html')).toHaveAttribute('data-weapon','spark');await page.reload();await expect(page.locator('#weaponselect')).toHaveValue('spark');await expect(page.locator('#ammo')).toHaveText('32');
});

test('local career restores unlocked cosmetic without making an account',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('browser-fps:career-v1',JSON.stringify({xp:260,cosmetic:'violet',awards:[]})));await page.goto('/?map=relay');await expect(page.locator('#careerlevel')).toHaveText('Level 3 · 260 XP');await expect(page.locator('#cosmetic')).toHaveValue('violet');await expect(page.locator('#cosmetic option[value=frost]')).toBeDisabled();
});

test('touch mode exposes controls and the joystick moves the player',async({browser})=>{
 const context=await browser.newContext({viewport:{width:770,height:430},hasTouch:true,isMobile:true});const page=await context.newPage();
 try{await page.goto('/?map=relay');await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true');await page.locator('#touchmode').check();await page.locator('#threats').uncheck();await page.locator('#quality').selectOption('0.5');await page.getByRole('button',{name:'Enter training arena'}).click();await expect(page.locator('#touch-controls')).toBeVisible();const b=await page.locator('#touch-stick').boundingBox();expect(b).not.toBeNull();
 const before=await page.locator('#position').textContent();await page.locator('#touch-stick').dispatchEvent('pointerdown',{pointerId:7,pointerType:'touch',clientX:b!.x+b!.width/2,clientY:b!.y+5});
 try{await expect.poll(async()=>await page.locator('#position').textContent(),{timeout:8000}).not.toBe(before);}finally{await page.locator('#touch-stick').dispatchEvent('pointerup',{pointerId:7,pointerType:'touch'});}
 await page.locator('#touch-controls').getByRole('button',{name:'MENU'}).click();await expect(page.locator('#menu')).toBeVisible();await expect(page.locator('#touch-controls')).toBeHidden();
 }finally{await context.close();}
});
