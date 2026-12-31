import {test,expect} from '@playwright/test';

test('M6 texture filter gate stays idle after model loading and handles on-demand quality changes on every arena',async({page})=>{
 test.setTimeout(120000);
 await page.setViewportSize({width:640,height:360});
 for(const map of ['hangar','relay','district']){
  await page.goto('/?map='+map);
  const viewport=page.locator('#viewport');
  await expect(viewport).toHaveAttribute('data-ready','true');
  const loaded=map==='hangar'?['vendorProps','11']:map==='relay'?['relayDetailProps','8']:['districtModels','10'];
  await expect(viewport).toHaveAttribute('data-'+loaded[0].replace(/[A-Z]/g,s=>'-'+s.toLowerCase()),loaded[1],{timeout:30000});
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
  await expect(viewport).toHaveAttribute('data-texture-scan-count',String(initial+1));
  await expect(viewport).toHaveAttribute('data-texture-filtering',/^\d+$/);
  await expect(viewport).toHaveAttribute('data-map',map);
 }
});
function assertCount(n:number,map:string){expect(Number.isInteger(n)&&n>=1, 'missing scan diagnostics for '+map).toBeTruthy();}
