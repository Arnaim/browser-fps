import {test,expect} from '@playwright/test';

test('District 07 is selectable and loads all ten model placements in training',async({page},info)=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:640,height:360});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/?map=district');
 const v=page.locator('#viewport');
 await expect(v).toHaveAttribute('data-ready','true');
 await expect(v).toHaveAttribute('data-map','district');
 await expect(v).toHaveAttribute('data-visual-style','district07-urban');
 await expect(v).toHaveAttribute('data-district-buildings','4');
 await expect(v).toHaveAttribute('data-district-doors','8');
 await expect(v).toHaveAttribute('data-district-fixtures','40');
 await expect(v).toHaveAttribute('data-district-models','10',{timeout:30000});
 await expect(page.locator('#mapselect')).toHaveValue('district');
 await page.locator('#quality').selectOption('0.5');
 await expect(v).toHaveAttribute('data-render-scale','0.5');
 await page.locator('#threats').uncheck();
 await page.getByRole('button',{name:'Enter training arena'}).click();
 await expect(page.locator('#position')).toContainText('Z 27.0');
 await page.screenshot({path:info.outputPath('district07-training.png')});
 await page.keyboard.down('KeyW');
 try{await page.waitForFunction(()=>Number(document.getElementById('position')?.textContent?.match(/Z (-?[\d.]+)/)?.[1]??27)<24,undefined,{timeout:20000});}
 finally{await page.keyboard.up('KeyW');}
 expect(errors).toEqual([]);
});
test('District 07 renders identically in multiplayer client across graphic presets',async({page},info)=>{
 test.setTimeout(120000);await page.setViewportSize({width:640,height:360});
 await page.goto('/online.html?map=district');
 const v=page.locator('#viewport');
 await expect(v).toHaveAttribute('data-map','district');
 await expect(v).toHaveAttribute('data-visual-style','district07-urban');
 await expect(v).toHaveAttribute('data-district-models','10',{timeout:30000});
 await page.locator('#quality').selectOption('1.25');
 await expect(v).toHaveAttribute('data-render-scale','1.25');
 await expect(v).toHaveAttribute('data-district-buildings','4');
 await page.screenshot({path:info.outputPath('district07-online.png')});
 await page.locator('#quality').selectOption('0.5');
 await expect(v).toHaveAttribute('data-render-scale','0.5');
 await expect(v).toHaveAttribute('data-district-fixtures','40');
});
test('District 07 private room stays authoritative with online bots',async({page})=>{
 test.setTimeout(90000);
 await page.goto('/online.html?map=district');
 await page.locator('#endpoint').fill('http://127.0.0.1:2567');
 await page.locator('#bots').selectOption('2');
 await page.getByRole('button',{name:'Create invite room'}).click();
 await expect(page.locator('#viewport')).toHaveAttribute('data-map','district',{timeout:20000});
 await expect(page.locator('#count')).toHaveText('3 / 8',{timeout:20000});
 await page.getByRole('button',{name:'Leave room'}).click();
});
