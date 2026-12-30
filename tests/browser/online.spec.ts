import { test,expect } from '@playwright/test';
test('two browser sessions can join an invite room and receive server state',async({browser})=>{
 test.setTimeout(45000);
 const a=await browser.newContext(),b=await browser.newContext();
 try{
  for(const c of [a,b])await c.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
  const pa=await a.newPage(),pb=await b.newPage();await pa.goto('/online.html');await expect(pa.locator('#viewport')).toHaveAttribute('data-ready','true');
  await pa.locator('#endpoint').fill('http://127.0.0.1:2567');await pa.locator('#nickname').fill('Alpha');await pa.locator('#mapselect').selectOption('relay');await expect(pa.locator('#viewport')).toHaveAttribute('data-map','relay');await pa.getByRole('button',{name:'Create invite room'}).click();
  await expect(pa.locator('#sharecode')).not.toHaveText('',{timeout:12000});await expect(pa.locator('#count')).toHaveText('1 / 8');
  const id=(await pa.locator('#sharecode').textContent())!;
  await pb.goto('/online.html');await pb.locator('#endpoint').fill('http://127.0.0.1:2567');await pb.locator('#nickname').fill('Bravo');await pb.locator('#invite').fill(id);await pb.getByRole('button',{name:'Join invite room'}).click();
  await expect(pa.locator('#count')).toHaveText('2 / 8',{timeout:12000});await expect(pb.locator('#count')).toHaveText('2 / 8');await expect(pb.locator('#viewport')).toHaveAttribute('data-map','relay');await expect(pb.locator('#mapname')).toHaveText('Crimson Relay');await expect(pa.locator('#viewport')).toHaveAttribute('data-vendor-avatars','1',{timeout:15000});await expect(pb.locator('#viewport')).toHaveAttribute('data-vendor-avatars','1',{timeout:15000});
  await expect(pa.locator('#players')).toContainText('Bravo');await expect(pb.locator('#players')).toContainText('Alpha');
  await pa.getByRole('button',{name:'Enter online arena'}).click();await expect(pa.locator('#menu')).toBeHidden();
  const initial=await pa.locator('#position').textContent();await pa.keyboard.down('KeyW');try{await expect.poll(async()=>await pa.locator('#position').textContent(),{timeout:7000}).not.toBe(initial);}finally{await pa.keyboard.up('KeyW');}
  await pa.keyboard.press('Escape');await expect(pa.locator('#menu')).toBeVisible();await pa.getByRole('button',{name:'Leave room'}).click();await expect(pb.locator('#count')).toHaveText('1 / 8');
 }finally{await a.close();await b.close();}
});
