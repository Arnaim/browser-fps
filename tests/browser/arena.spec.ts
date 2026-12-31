import { test,expect } from '@playwright/test';
test('production training arena supports movement, jump, target hits, reload and reset',async({page})=>{
 test.setTimeout(90000);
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
 await expect.poll(async()=>Number(await page.locator('#ammo').textContent())).toBeLessThan(24);await expect(page.locator('#careerlevel')).toContainText('XP');await expect(page.locator('#careerstats')).toContainText(/[1-9]\d* training targets/);
 await page.keyboard.press('KeyR');
 await expect(page.locator('#ammo')).toHaveText('24',{timeout:25000});
 await expect.poll(async()=>Number(await page.locator('#reserve').textContent())).toBeLessThan(96);
 await page.keyboard.press('Space');
 await expect.poll(async()=>Number((await page.locator('#position').textContent())?.match(/Y ([\d.]+)/)?.[1]??0),{intervals:[30,50,80,100],timeout:5000}).toBeGreaterThan(0);
 await page.keyboard.down('KeyW');try{await expect.poll(async()=>await page.locator('#position').textContent()).not.toContain('Z 25.0');}finally{await page.keyboard.up('KeyW');}
 await page.keyboard.press('KeyK');await expect(page.locator('#score')).toHaveText('0');await expect(page.locator('#health')).toHaveText('110');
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

test('release renderer produces bounded draw statistics at Eco scale on all three maps',async({page},info)=>{
 test.setTimeout(90000);const reports=[];await page.setViewportSize({width:640,height:360});await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 for(const map of ['hangar','relay','district']){await page.goto('/?map='+map);await page.locator('#quality').selectOption('0.5');await page.locator('#threats').uncheck();await page.getByRole('button',{name:'Enter training arena'}).click();await expect(page.locator('#viewport')).toHaveAttribute('data-render-scale','0.5');await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-draw-calls'))).toBeGreaterThan(0);const d=await page.locator('#viewport').evaluate(e=>({drawCalls:Number((e as HTMLElement).dataset.drawCalls),triangles:Number((e as HTMLElement).dataset.triangles)}));expect(d.drawCalls).toBeLessThan(1000);reports.push({map,...d,fps:await page.locator('#fps').textContent(),note:'CI software renderer, not UHD 630 hardware'});await page.screenshot({path:info.outputPath(map+'-release.png')});}
 await info.attach('renderer-evidence',{body:JSON.stringify(reports,null,2),contentType:'application/json'});console.log(JSON.stringify(reports));
});

test('operator roster offers distinct identities and persists selection',async({page})=>{await page.goto('/?map=relay');await expect(page.locator('#operatorselect option')).toHaveCount(4);await page.locator('#operatorselect').selectOption('engineer');await expect(page.locator('#operatorcard')).toContainText('Engineer');await expect(page.locator('#operatorcard')).toContainText('120 HP · 90% movement');await expect(page.locator('#health')).toHaveText('120');await expect(page.locator('#reserve')).toHaveText('120');await expect(page.locator('#class-health-label')).toHaveText('ENGINEER · 120 MAX');await expect(page.locator('#operatorcard svg')).toBeVisible();await expect(page.locator('html')).toHaveAttribute('data-operator','engineer');await page.reload();await expect(page.locator('#operatorselect')).toHaveValue('engineer');await expect(page.locator('#health')).toHaveText('120');await page.locator('#operatorselect').selectOption('scout');await expect(page.locator('#health')).toHaveText('85');await expect(page.locator('#reserve')).toHaveText('96');});

test('armory uses original tactical models and switches distinct persistent magazines',async({page})=>{test.setTimeout(90000);await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));await page.goto('/?map=relay');await expect(page.locator('#weaponselect option')).toHaveCount(6);await expect(page.locator('#secondaryselect option')).toHaveCount(2);await page.locator('#weaponselect').selectOption('arc');await page.locator('#secondaryselect').selectOption('echo');await expect(page.locator('#ammo')).toHaveText('10');await expect(page.locator('html')).toHaveAttribute('data-weapon-art','tactical-ready',{timeout:20000});await page.locator('#quality').selectOption('0.5');await page.locator('#threats').uncheck();await page.getByRole('button',{name:'Enter training arena'}).click();await page.keyboard.press('Digit2');await expect(page.locator('#weaponname')).toHaveText('ECHO SIDEARM');await expect(page.locator('#ammo')).toHaveText('18');await expect(page.locator('html')).toHaveAttribute('data-weapon-art','tactical-ready',{timeout:20000});await page.keyboard.press('Digit1');await expect(page.locator('#weaponname')).toHaveText('ARC LANCE');await expect(page.locator('#ammo')).toHaveText('10');});

test('grounded device artwork stays present through visual reload and switching',async({page},info)=>{
 test.setTimeout(90000);await page.setViewportSize({width:800,height:450});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/?map=relay');const html=page.locator('html');await expect(html).toHaveAttribute('data-weapon-art','tactical-ready');
 await page.locator('#quality').selectOption('0.75');await page.locator('#threats').uncheck();await page.getByRole('button',{name:'Enter training arena'}).click();
 await page.screenshot({path:info.outputPath('tactical-primary.png')});
 await page.keyboard.down('KeyF');try{await expect.poll(async()=>Number(await page.locator('#ammo').textContent()),{timeout:12000}).toBeLessThan(24);}finally{await page.keyboard.up('KeyF');}
 await page.keyboard.press('KeyR');await expect(html).toHaveAttribute('data-weapon-pose','reload',{timeout:7000});await expect(page.locator('#ammo')).toHaveText('24',{timeout:25000});await expect(html).toHaveAttribute('data-weapon-pose','idle');
 await page.keyboard.press('Digit2');await expect(html).toHaveAttribute('data-weapon','glint');await expect(html).toHaveAttribute('data-weapon-art','tactical-ready');await expect(html).toHaveAttribute('data-weapon-pose','idle');
 await page.screenshot({path:info.outputPath('tactical-sidearm.png')});
 expect(errors).toEqual([]);
});

test('V5 feedback responds to actual training hits and walking with bounded effects',async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:640,height:360});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/?map=relay');const v=page.locator('#viewport');await expect(v).toHaveAttribute('data-feedback-style','layered');
 await page.locator('#quality').selectOption('0.5');await page.locator('#threats').uncheck();await page.getByRole('button',{name:'Enter training arena'}).click();
 await page.keyboard.down('KeyF');try{await expect.poll(async()=>Number(await v.getAttribute('data-effect-hits')),{timeout:20000}).toBeGreaterThan(0);}finally{await page.keyboard.up('KeyF');}
 await page.keyboard.down('KeyD');try{await expect.poll(async()=>Number(await v.getAttribute('data-footsteps')),{timeout:25000}).toBeGreaterThan(0);}finally{await page.keyboard.up('KeyD');}
 expect(Number(await v.getAttribute('data-effect-particles'))).toBeLessThanOrEqual(160);
 await page.keyboard.press('Escape');await expect(page.locator('#menu')).toBeVisible();await expect(v).toHaveAttribute('data-ambient-map','none');expect(errors).toEqual([]);
});

test('V6 tactical interface groups controls and remains usable on a narrow mobile viewport',async({page},info)=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?map=hangar');
 await expect(page.locator('html')).toHaveAttribute('data-interface','tactical-v6');
 await expect(page.getByRole('heading',{name:'Training arena.'})).toBeVisible();
 await expect(page.getByRole('navigation',{name:'Game mode'})).toBeVisible();
 await expect(page.getByRole('region',{name:'Loadout',exact:true})).toBeVisible();
 await expect(page.locator('#preview-map-title')).toHaveText('Orbital Hangar');
 await expect(page.locator('#operatorselect option')).toHaveCount(4);
 const panel=await page.locator('.tactical-panel').boundingBox();expect(panel!.width).toBeLessThanOrEqual(390);
 await page.screenshot({path:info.outputPath('training-mobile-menu.png')});
 await page.setViewportSize({width:1366,height:768});
 await page.screenshot({path:info.outputPath('training-desktop-menu.png')});
 await page.locator('#mapselect').selectOption('relay');
 await expect(page.locator('#preview-map-title')).toHaveText('Crimson Relay');
 await page.locator('#quality').selectOption('0.5');
 await expect(page.locator('#quality')).toHaveValue('0.5');
});

test('V8 menu render budget resumes active frames and respects fixed Eco resolution',async({page})=>{
 test.setTimeout(90000);await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/?map=relay');const v=page.locator('#viewport');await expect(v).toHaveAttribute('data-ready','true');await expect(v).toHaveAttribute('data-render-mode','menu');
 await page.locator('#quality').selectOption('0.5');await expect(v).toHaveAttribute('data-render-scale','0.5');
 await page.getByRole('button',{name:'Enter training arena'}).click();await expect(v).toHaveAttribute('data-render-mode','active');
 const before=Number(await v.getAttribute('data-rendered-frames'));await expect.poll(async()=>Number(await v.getAttribute('data-rendered-frames'))).toBeGreaterThan(before+2);
 await page.keyboard.press('Escape');await expect(v).toHaveAttribute('data-render-mode','menu');await expect(page.locator('#menu')).toBeVisible();
});