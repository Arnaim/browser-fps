import {test,expect} from '@playwright/test';
test('42 verified CC0 models are cataloged and each asset collection loads in the lab',async({page,request})=>{
 test.setTimeout(60000);
 const r=await request.get('/assets/environment/manifest.json');expect(r.ok()).toBeTruthy();
 const manifest=await r.json();expect(manifest.models.length).toBe(42);expect(manifest.totalBytes).toBeLessThan(5*1024*1024);
 expect(new Set(manifest.models.map((m:{pack:string})=>m.pack))).toEqual(new Set(['city','nature','space']));
 await page.goto('/asset-lab.html');
 for(const id of ['city/cargo-truck.glb','nature/cactus.glb','space/space-truck.glb']){
  await page.locator('#asset-select').selectOption(id);
  await expect(page.locator('#asset-view')).toHaveAttribute('data-asset',id);
  await expect(page.locator('#asset-view')).toHaveAttribute('data-status','ready');
  await expect(page.locator('#asset-view canvas')).toBeVisible();
 }
 await page.locator('#asset-pack').selectOption('nature');await page.locator('#asset-search').fill('palm');
 await expect(page.locator('#asset-select option')).toHaveCount(1);await expect(page.locator('#asset-view')).toHaveAttribute('data-asset','nature/palm-tree.glb');
 await page.locator('#asset-search').fill('no-match-xyz');await expect(page.locator('#asset-view')).toHaveAttribute('data-status','empty');
});
