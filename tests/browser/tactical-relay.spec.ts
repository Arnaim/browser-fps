import {test,expect} from '@playwright/test';
test('tactical relay uses original textured compound art with expanded, enterable service buildings',async({page},info)=>{
 test.setTimeout(90000);await page.setViewportSize({width:640,height:360});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error'&&/THREE.WebGLProgram|shader error|VALIDATE_STATUS/i.test(msg.text()))errors.push(msg.text());});
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/?map=relay');const v=page.locator('#viewport');
 await expect(v).toHaveAttribute('data-visual-style','tactical-relay',{timeout:25000});
 await expect(v).toHaveAttribute('data-material-tiles','4');
 await expect(v).toHaveAttribute('data-relay-fixtures','35');
 await expect(v).toHaveAttribute('data-architecture-portals','6');
 await expect(v).toHaveAttribute('data-relay-buildings','2');
 await expect(v).toHaveAttribute('data-relay-model-props','3',{timeout:30000});
 await expect(v).toHaveAttribute('data-relay-equipment-bays','4');
 await expect(v).toHaveAttribute('data-relay-detail-props','8',{timeout:30000});
 await expect(v).toHaveAttribute('data-relay-backdrop-props','4');
 await expect.poll(async()=>Number(await v.getAttribute('data-architecture-parts'))).toBeGreaterThan(300);
 await expect.poll(async()=>Number(await v.getAttribute('data-architecture-batches'))).toBeLessThanOrEqual(16);
 await expect.poll(async()=>Number(await v.getAttribute('data-vendor-props')),{timeout:20000}).toBeGreaterThanOrEqual(5);
 await page.locator('#quality').selectOption('0.75');await page.locator('#threats').uncheck();await page.getByRole('button',{name:'Enter training arena'}).click();
 await expect(page.locator('#position')).toContainText('Z 16.0');
 await page.screenshot({path:info.outputPath('tactical-relay-yard.png')});
 await page.keyboard.down('KeyD');try{await page.waitForFunction(()=>Number(document.getElementById('position')?.textContent?.match(/X (-?[\d.]+)/)?.[1]??0)>1.2,undefined,{timeout:25000});}finally{await page.keyboard.up('KeyD');}
 expect(errors).toEqual([]);
});

test('Relay industrial detail is loaded by the online client at Eco quality without hiding cover',async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:640,height:360});
 await page.goto('/online.html?map=relay');const v=page.locator('#viewport');
 await page.locator('#quality').selectOption('0.5');
 await expect(v).toHaveAttribute('data-map','relay');
 await expect(v).toHaveAttribute('data-relay-buildings','2');
 await expect(v).toHaveAttribute('data-relay-equipment-bays','4');
 await expect(v).toHaveAttribute('data-relay-decks','2');
 await expect(v).toHaveAttribute('data-relay-ramps','2');
 await expect(v).toHaveAttribute('data-relay-steps','16');
 await expect(v).toHaveAttribute('data-relay-detail-props','8',{timeout:30000});
 await expect(v).toHaveAttribute('data-relay-model-props','3');
 await expect(v).toHaveAttribute('data-render-scale','0.5');
 await page.locator('#quality').selectOption('1.25');
 await expect(v).toHaveAttribute('data-render-scale','1.25');
 await expect(v).toHaveAttribute('data-relay-detail-props','8');
 await expect(v).toHaveAttribute('data-relay-decks','2');
 await expect(v).toHaveAttribute('data-relay-traversal-solids','36');
});
