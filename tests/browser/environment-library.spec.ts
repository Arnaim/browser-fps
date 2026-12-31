import {test,expect} from '@playwright/test';
test('142 verified CC0 models are cataloged and all ten asset collections load in the lab',async({page,request})=>{
 test.setTimeout(120000);
 const r=await request.get('/assets/environment/manifest.json');expect(r.ok()).toBeTruthy();
 const manifest=await r.json();expect(manifest.models.length).toBe(142);expect(manifest.totalBytes).toBeLessThan(25*1024*1024);
 const counts:Record<string,number>={city:16,nature:16,space:10,modular:18,downtown:18,essentials:8,warehouse:20,household:12,conveyor:12,industrial:12};
 for(const [pack,count] of Object.entries(counts)){
  expect(manifest.models.filter((m:{pack:string})=>m.pack===pack)).toHaveLength(count);
  expect((await request.get('/assets/environment/'+pack+'/LICENSE.txt')).ok()).toBeTruthy();
 }
 const provenance=await request.get('/assets/environment/expansion-provenance.json');expect(provenance.ok()).toBeTruthy();expect((await provenance.json()).models.length).toBe(100);
 await page.goto('/asset-lab.html');
 for(const id of ['city/cargo-truck.glb','nature/cactus.glb','space/space-truck.glb','modular/column-metalsupport.glb','downtown/brick-plain-1.glb','essentials/prop-chair.glb','warehouse/cable-reel.glb','household/2-seat-sofa-01.glb','conveyor/conveyor.glb','industrial/chainlink-fence.glb']){
  await page.locator('#asset-select').selectOption(id);
  await expect(page.locator('#asset-view')).toHaveAttribute('data-asset',id);
  await expect(page.locator('#asset-view')).toHaveAttribute('data-status','ready');
  await expect(page.locator('#asset-view canvas')).toBeVisible();
 }
 await page.locator('#asset-pack').selectOption('nature');await page.locator('#asset-search').fill('palm');
 await expect(page.locator('#asset-select option')).toHaveCount(1);await expect(page.locator('#asset-view')).toHaveAttribute('data-asset','nature/palm-tree.glb');
 await page.locator('#asset-search').fill('no-match-xyz');await expect(page.locator('#asset-view')).toHaveAttribute('data-status','empty');
});
