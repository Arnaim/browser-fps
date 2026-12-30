import { test, expect } from '@playwright/test';
test('production build opens a rendered arena and keyboard movement works',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 // Pointer lock is browser/user-gesture dependent; exercise the documented keyboard fallback.
 await page.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
 await page.goto('/');
 await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true');
 await expect(page.locator('#viewport canvas')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Development arena.'})).toBeVisible();
 await page.getByRole('button',{name:'Enter test arena'}).click();
 await expect(page.locator('#menu')).toBeHidden();
 await page.keyboard.down('KeyW');
 try { await expect.poll(async()=>await page.locator('#position').textContent()).not.toContain('Z 12.0'); }
 finally { await page.keyboard.up('KeyW'); }
 await page.keyboard.press('Escape');
 await expect(page.locator('#menu')).toBeVisible();
 expect(errors).toEqual([]);
});
