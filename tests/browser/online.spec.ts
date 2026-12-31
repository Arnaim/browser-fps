import { test,expect } from '@playwright/test';
test('two browser sessions can join an invite room and receive server state',async({browser})=>{
 test.setTimeout(90000);
 const a=await browser.newContext(),b=await browser.newContext();
 try{
  for(const c of [a,b])await c.addInitScript(()=>Object.defineProperty(HTMLElement.prototype,'requestPointerLock',{value:undefined,configurable:true}));
  const pa=await a.newPage(),pb=await b.newPage();await pa.goto('/online.html');await expect(pa.locator('#viewport')).toHaveAttribute('data-ready','true');
  await pa.locator('#endpoint').fill('http://127.0.0.1:2567');await pa.locator('#nickname').fill('Alpha');await pa.locator('#mapselect').selectOption('relay');await expect(pa.locator('#viewport')).toHaveAttribute('data-map','relay');await expect(pa.locator('#viewport')).toHaveAttribute('data-architecture-portals','6');await pa.getByRole('button',{name:'Create invite room'}).click();
  await expect(pa.locator('#sharecode')).not.toHaveText('',{timeout:12000});await expect(pa.locator('#count')).toHaveText('1 / 8');
  const id=(await pa.locator('#sharecode').textContent())!;
  await pb.goto('/online.html');await pb.locator('#endpoint').fill('http://127.0.0.1:2567');await pb.locator('#nickname').fill('Bravo');await pb.locator('#invite').fill(id);await pb.getByRole('button',{name:'Join invite room'}).click();
  await expect(pa.locator('#count')).toHaveText('2 / 8',{timeout:12000});await expect(pb.locator('#count')).toHaveText('2 / 8');await expect(pb.locator('#viewport')).toHaveAttribute('data-map','relay');await expect(pb.locator('#viewport')).toHaveAttribute('data-architecture-portals','6');await expect(pb.locator('#mapname')).toHaveText('Crimson Relay');await expect(pa.locator('#viewport')).toHaveAttribute('data-human-avatars','1',{timeout:15000});await expect(pb.locator('#viewport')).toHaveAttribute('data-human-avatars','1',{timeout:15000});
  await expect(pa.locator('#players')).toContainText('Bravo');await expect(pb.locator('#players')).toContainText('Alpha');await expect(pa.locator('#lobby-players')).toContainText('Bravo');await expect(pb.locator('#lobby-players')).toContainText('Alpha');
  await pb.getByRole('button',{name:'Ready for match'}).click();await pa.getByRole('button',{name:'Enter online arena'}).click();await expect(pa.locator('#menu')).toBeHidden();await expect(pa.locator('#radar-panel')).toBeVisible();await pa.keyboard.down('Tab');try{await expect(pa.locator('#game')).toHaveClass(/scoreboard-expanded/);}finally{await pa.keyboard.up('Tab');}await expect(pa.locator('#game')).not.toHaveClass(/scoreboard-expanded/);await expect(pa.locator('#roundinfo')).toContainText('Round 1',{timeout:20000});
  const initial=await pa.locator('#position').textContent();await pa.keyboard.down('KeyW');try{await expect.poll(async()=>await pa.locator('#position').textContent(),{timeout:7000}).not.toBe(initial);}finally{await pa.keyboard.up('KeyW');}
  await pa.keyboard.press('Escape');await expect(pa.locator('#menu')).toBeVisible();await pa.getByRole('button',{name:'Leave room'}).click();await expect(pb.locator('#count')).toHaveText('1 / 8');
 }finally{await a.close();await b.close();}
});

test('expanded Hangar is authoritative and renders the finished room art in two browsers',async({browser})=>{
 test.setTimeout(90000);const contexts=await Promise.all([browser.newContext(),browser.newContext()]);
 try{const [a,b]=await Promise.all(contexts.map(c=>c.newPage()));
  for(const p of [a,b]){await p.goto('/online.html?map=hangar');await p.locator('#endpoint').fill('http://127.0.0.1:2567');await p.locator('#quality').selectOption('.75');await expect(p.locator('#viewport')).toHaveAttribute('data-map','hangar');await expect.poll(async()=>Number(await p.locator('#viewport').getAttribute('data-hangar-art'))).toBeGreaterThan(100);}
  await a.locator('#nickname').fill('HangarAlpha');await a.getByRole('button',{name:'Create invite room'}).click();await expect(a.locator('#count')).toHaveText('1 / 8');
  await b.locator('#nickname').fill('HangarBravo');await b.locator('#invite').fill((await a.locator('#sharecode').textContent())!);await b.getByRole('button',{name:'Join invite room'}).click();
  await expect(a.locator('#count')).toHaveText('2 / 8');await expect(b.locator('#count')).toHaveText('2 / 8');await expect(a.locator('#position')).toContainText('Z 25.0');await expect(b.locator('#position')).toContainText('Z -25.0');await expect(b.locator('#mapname')).toHaveText('Orbital Hangar');
 }finally{await Promise.all(contexts.map(c=>c.close()));}
});

test('private team room adds identified CPU participants',async({page})=>{
 test.setTimeout(60000);await page.goto('/online.html?map=relay');await page.locator('#endpoint').fill('http://127.0.0.1:2567');await page.locator('#mode').selectOption('team');await page.locator('#bots').selectOption('2');await page.locator('#nickname').fill('TeamHost');await page.getByRole('button',{name:'Create invite room'}).click();
 await expect(page.locator('#count')).toHaveText('3 / 8');await expect(page.locator('#matchmode')).toHaveText('TEAM MATCH');await expect(page.locator('#players')).toContainText('[BOT]');await expect(page.locator('#roundinfo')).toContainText('Ready');await expect(page.locator('#human-count')).toContainText('1 HUMAN · 2 CPU');await page.getByRole('button',{name:'Leave room'}).click();
});

test('lobby directory lists only public rooms and supports joining',async({browser})=>{
 test.setTimeout(60000);const [a,b]=await Promise.all([browser.newContext(),browser.newContext()]);
 try{const pa=await a.newPage(),pb=await b.newPage();for(const p of [pa,pb]){await p.goto('/online.html?map=relay');await p.locator('#endpoint').fill('http://127.0.0.1:2567');}
 await pa.getByRole('button',{name:'Quick play'}).click();await expect(pa.locator('#human-count')).toHaveText('1 HUMAN · 3 CPU');await pb.getByRole('button',{name:'Refresh',exact:true}).click();await expect(pb.locator('#roomlist')).toContainText('Crimson Relay');await pb.locator('#roomlist button').filter({hasText:'Crimson Relay'}).first().click();await expect(pa.locator('#human-count')).toHaveText('2 HUMAN · 2 CPU');await expect(pb.locator('#human-count')).toHaveText('2 HUMAN · 2 CPU');await pa.getByRole('button',{name:'Leave room'}).click();await pb.getByRole('button',{name:'Leave room'}).click();}finally{await a.close();await b.close();}
});

test('different selected operators replicate through the authoritative multiplayer room',async({browser})=>{test.setTimeout(90000);const [a,b]=await Promise.all([browser.newContext(),browser.newContext()]);try{const pa=await a.newPage(),pb=await b.newPage();for(const p of [pa,pb]){await p.goto('/online.html?map=relay');await p.locator('#endpoint').fill('http://127.0.0.1:2567');await p.locator('#quality').selectOption('0.5');}await pa.locator('#operatorselect').selectOption('scout');await pb.locator('#operatorselect').selectOption('specter');await pa.getByRole('button',{name:'Create invite room'}).click();await expect(pa.locator('#count')).toHaveText('1 / 8');await pb.locator('#invite').fill((await pa.locator('#sharecode').textContent())!);await pb.getByRole('button',{name:'Join invite room'}).click();await expect(pa.locator('#count')).toHaveText('2 / 8');await expect(pa.locator('#health')).toHaveText('85');await expect(pb.locator('#health')).toHaveText('95');await expect(pa.locator('#class-health-label')).toHaveText('SCOUT · 85 MAX');await expect(pb.locator('#class-health-label')).toHaveText('SPECTER · 95 MAX');await expect(pa.locator('#viewport')).toHaveAttribute('data-remote-operators','specter',{timeout:20000});await expect(pb.locator('#viewport')).toHaveAttribute('data-remote-operators','scout',{timeout:20000});await expect(pa.locator('#viewport')).toHaveAttribute('data-human-avatars','1');await expect(pb.locator('#viewport')).toHaveAttribute('data-human-avatars','1');await expect(pa.locator('#viewport')).toHaveAttribute('data-remote-poses','idle');await pa.getByRole('button',{name:'Leave room'}).click();await pb.getByRole('button',{name:'Leave room'}).click();}finally{await a.close();await b.close();}});

test('incompatible client displays a clear update message before joining',async({page})=>{
 await page.goto('/online.html?map=relay');
 await page.locator('#endpoint').fill('http://127.0.0.1:2567');
 await page.route('http://127.0.0.1:2567/health',route=>route.fulfill({json:{status:'ok',multiplayer:true,protocol:7},headers:{'Access-Control-Allow-Origin':'*'}}));
 await page.getByRole('button',{name:'Quick play'}).click();
 await expect(page.locator('#message')).toContainText('Client and server versions differ');
 await expect(page.locator('#joinform')).toBeVisible();
 await expect(page.locator('#joined')).toBeHidden();
});


test('control lobby exposes match-only credits and server-authorized purchases',async({page})=>{
 test.setTimeout(90000);await page.goto('/online.html?map=relay');await page.locator('#endpoint').fill('http://127.0.0.1:2567');await page.locator('#mode').selectOption('control');await page.locator('#bots').selectOption('1');await page.locator('#nickname').fill('ControlHost');await page.getByRole('button',{name:'Create invite room'}).click();
 await expect(page.locator('#matchmode')).toHaveText('CONTROL');await expect(page.locator('#round-shop')).toBeVisible();await expect(page.locator('#shop-wallet')).toHaveText('900 CR');await page.locator('[data-buy="ion"]').click();
 await expect(page.locator('#shop-wallet')).toHaveText('200 CR');await expect(page.locator('[data-buy="ion"]')).toBeDisabled();await expect(page.locator('[data-buy="arc"]')).toBeDisabled();await expect(page.locator('#shop-result')).toHaveText('Equipment acquired.');
 await expect(page.locator('#control-title')).toHaveText('CONTROL · 0 : 0 / 5');
 await page.getByRole('button',{name:'Ready for match'}).click();
 await expect(page.locator('#roundinfo')).toContainText('Buy phase',{timeout:10000});
 await expect(page.locator('#roundinfo')).toContainText('Round 1',{timeout:35000});
 await expect(page.locator('#shop-phase')).toContainText('Shop closed');
 await expect(page.locator('[data-buy="pulse"]')).toBeDisabled();
 await expect(page.locator('#shop-wallet')).toHaveText('200 CR');
 await page.getByRole('button',{name:'Leave room'}).click();
});

test('connection recovers from transient health failure and private bots start',async({page})=>{
 test.setTimeout(90000);await page.goto('/online.html?map=relay');const endpoint=page.locator('#endpoint');
 await endpoint.fill('https://example.invalid');await page.getByRole('button',{name:'Reset server address'}).click();await expect(endpoint).toHaveValue('http://localhost:2567');
 await endpoint.fill('http://127.0.0.1:2567');let healthCalls=0;
 await page.route('http://127.0.0.1:2567/health',route=>++healthCalls===1?route.abort('failed'):route.continue());
 await page.locator('#bots').selectOption('3');await page.locator('#mode').selectOption('team');await page.getByRole('button',{name:'Create invite room'}).click();
 await expect(page.locator('#human-count')).toHaveText('1 HUMAN · 3 CPU',{timeout:30000});
 expect(healthCalls).toBeGreaterThanOrEqual(2);
 await page.getByRole('button',{name:'Ready for match'}).click();await expect(page.locator('#roundinfo')).toContainText('Round 1',{timeout:20000});
 await page.getByRole('button',{name:'Leave room'}).click();
});