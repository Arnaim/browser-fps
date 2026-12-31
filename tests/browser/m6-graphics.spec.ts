import {test,expect} from '@playwright/test';

test('M6 texture filter gate stays idle after model loading and handles on-demand quality changes on every arena',async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:640,height:360});
 for(const map of ['hangar','relay','district']){
  await page.goto('/?map='+map);
  const viewport=page.locator('#viewport');
  await expect(viewport).toHaveAttribute('data-ready','true');
  const expected=map==='hangar'?[['vendor-props','11'],['hangar-bay-loaded','6']]:map==='relay'?[['relay-detail-props','8'],['relay-model-props','3'],['vendor-props','5']]:[['district-models','10']];
  for(const [name,value] of expected)await expect(viewport).toHaveAttribute('data-'+name,value,{timeout:30000});
  if(map==='hangar'){
   await expect.poll(async()=>Number(await viewport.getAttribute('data-west-props')),{timeout:30000}).toBeGreaterThanOrEqual(8);
   await expect.poll(async()=>Number(await viewport.getAttribute('data-east-props')),{timeout:30000}).toBeGreaterThanOrEqual(7);
  }
  // Changing the filter forces exactly one new scan, not a re-scan every
  // half-second throughout the match.
  await page.locator('#texturefilter').selectOption('low');
  await expect(viewport).toHaveAttribute('data-texture-filtering','1');
  await page.waitForTimeout(900);
  const initial=Number(await viewport.getAttribute('data-texture-scan-count'));
  assertCount(initial,map);
  await page.waitForTimeout(1300);
  const stable=Number(await viewport.getAttribute('data-texture-scan-count'));
  expect(stable).toBe(initial);
  await page.locator('#texturefilter').selectOption('high');
  const after=Number(await viewport.getAttribute('data-texture-scan-count'));
  const effective=Number(await viewport.getAttribute('data-texture-filtering'));
  expect(after-initial).toBeGreaterThanOrEqual(0);
  expect(after-initial).toBeLessThanOrEqual(1);
  // SwiftShader or integrated GPUs may cap anisotropy at one.
  if(effective>1)expect(after).toBe(initial+1);
  await page.waitForTimeout(650);
  expect(Number(await viewport.getAttribute('data-texture-scan-count'))).toBe(after);
  await expect(viewport).toHaveAttribute('data-map',map);
 }
});
function assertCount(n:number,map:string){expect(Number.isInteger(n)&&n>=1, 'missing scan diagnostics for '+map).toBeTruthy();}
