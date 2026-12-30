import {test,expect} from '@playwright/test';
test('verified vendor rifle and map props load in both training maps',async({page})=>{
 test.setTimeout(45000);
 for(const map of ['hangar','relay']){
  await page.goto('/?map='+map);await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true');
  await expect(page.locator('html')).toHaveAttribute('data-vendor-weapon','ready',{timeout:15000});
  if(map==='relay')await expect(page.locator('#viewport')).toHaveAttribute('data-relay-fixtures','21');
  await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-vendor-props')),{timeout:15000}).toBe(map==='hangar'?8:5);
 }
});
