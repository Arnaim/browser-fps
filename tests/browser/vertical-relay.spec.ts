import {test,expect} from '@playwright/test';

test('training controls traverse the Relay ramp, upper deck, stairs and underpass',async({page},info)=>{
 test.setTimeout(150000);await page.setViewportSize({width:640,height:360});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/?map=relay');const viewport=page.locator('#viewport');
 await expect(viewport).toHaveAttribute('data-ready','true',{timeout:30000});
 await expect(viewport).toHaveAttribute('data-relay-decks','2');
 await expect(viewport).toHaveAttribute('data-relay-ramps','2');
 await expect(viewport).toHaveAttribute('data-relay-stairs','2');
 await expect(viewport).toHaveAttribute('data-relay-steps','16');
 await expect.poll(async()=>Number(await viewport.getAttribute('data-relay-traversal-batches'))).toBeLessThanOrEqual(8);
 await page.locator('#quality').selectOption('0.5');await page.locator('#threats').uncheck();
 await page.getByRole('button',{name:'Enter training arena'}).click();
 async function move(key:string,axis:'X'|'Y'|'Z',target:number,sign:number){
  await page.keyboard.down(key);
  try{
   await page.waitForFunction(({axis,target,sign})=>{
    const value=Number(document.getElementById('position')?.textContent?.match(new RegExp(axis+' (-?[\\d.]+)'))?.[1]);
    return Number.isFinite(value)&&sign*(value-target)>=0;
   },{axis,target,sign},{timeout:25000});
  }finally{await page.keyboard.up(key);}
 }
 async function look(angle:number){
  const frames=Number(await viewport.getAttribute('data-rendered-frames'));
  // Deliver a normal mouse delta while emulating capture in headless CI.
  await page.evaluate(angle=>{
   const canvas=document.querySelector('#viewport canvas');
   Object.defineProperty(document,'pointerLockElement',{get:()=>canvas,configurable:true});
   const event=new MouseEvent('mousemove');
   const sensitivity=Number((document.getElementById('sensitivity') as HTMLInputElement).value);
   Object.defineProperty(event,'movementX',{value:-angle/sensitivity});
   document.dispatchEvent(event);
   Object.defineProperty(document,'pointerLockElement',{get:()=>null,configurable:true});
  },angle);
  await expect.poll(async()=>Number(await viewport.getAttribute('data-rendered-frames'))).toBeGreaterThan(frames);
 }
 // Go around the equipment into the ramp's clear outer approach. Inputs
 // exercise the production controller without teleport/debug interfaces.
 await move('KeyS','Z',21.5,1);await move('KeyD','X',14.2,1);await move('KeyS','Z',25.8,1);
 await look(Math.PI/2);
 await page.screenshot({path:info.outputPath('relay-ramp-approach.png')});
 await look(-Math.PI/2);
 await move('KeyA','X',.25,-1);
 await expect(page.locator('#position')).toContainText('Y 2.4');
 await page.screenshot({path:info.outputPath('relay-upper-deck.png')});
 await move('KeyA','X',-11,-1);await expect(page.locator('#position')).toContainText('Y 0.0');
 await move('KeyW','Z',22,-1);await move('KeyD','X',0,1);await move('KeyS','Z',26,1);
 await expect(page.locator('#position')).toContainText('Y 0.0');
 await page.screenshot({path:info.outputPath('relay-underpass.png')});
 expect(errors).toEqual([]);
});
