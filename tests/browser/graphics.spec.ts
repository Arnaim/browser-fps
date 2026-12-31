import {test,expect} from '@playwright/test';
test('graphics settings remain independent, persist and never hide Hangar cover',async({page})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:640,height:360});
 for(const url of ['/?map=hangar','/online.html?map=hangar']){
  await page.goto(url);
  const v=page.locator('#viewport');
  await expect(v).toHaveAttribute('data-ready','true');
  await expect(v).toHaveAttribute('data-hangar-bay-count','6');
  await page.locator('#quality').selectOption('0.5');
  await expect(v).toHaveAttribute('data-render-scale','0.5');
  await expect(v).toHaveAttribute('data-particle-detail','0.5');
  await page.locator('#quality').selectOption('1.25');
  await expect(v).toHaveAttribute('data-render-scale','1.25');
  await expect(v).toHaveAttribute('data-particle-detail','1.25');
  await page.locator('#texturefilter').selectOption('low');
  await page.locator('#effectdetail').selectOption('ultra');
  await expect(v).toHaveAttribute('data-texture-filtering','1');
  await expect(v).toHaveAttribute('data-particle-detail','1.5');
  await expect(v).toHaveAttribute('data-hangar-bay-loaded','6',{timeout:30000});
  await page.reload();
  await expect(page.locator('#quality')).toHaveValue('1.25');
  await expect(page.locator('#texturefilter')).toHaveValue('low');
  await expect(page.locator('#effectdetail')).toHaveValue('ultra');
  await expect(v).toHaveAttribute('data-render-scale','1.25');
  await expect(v).toHaveAttribute('data-hangar-bay-count','6');
 }
});
