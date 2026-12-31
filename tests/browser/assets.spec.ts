import {test,expect} from '@playwright/test';
test('original tactical equipment and verified vendor map props load in both training maps',async({page})=>{
 test.setTimeout(45000);
 for(const map of ['hangar','relay']){
  await page.goto('/?map='+map);await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true');
  await expect(page.locator('html')).toHaveAttribute('data-weapon-art','tactical-ready',{timeout:15000});
  if(map==='relay')await expect(page.locator('#viewport')).toHaveAttribute('data-relay-fixtures','35');
  await expect.poll(async()=>Number(await page.locator('#viewport').getAttribute('data-vendor-props')),{timeout:15000}).toBe(map==='hangar'?11:5);
 }
});
