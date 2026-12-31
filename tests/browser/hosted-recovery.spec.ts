import {test,expect} from '@playwright/test';
import {OFFICIAL_SERVER} from '../../client/connection.ts';

test('blocked cross-site health request provides a working direct-hosted link for selected map',async({page})=>{
 test.setTimeout(40000);
 await page.goto('/online.html?map=district');
 await page.locator('#endpoint').fill(OFFICIAL_SERVER);
 await page.route(OFFICIAL_SERVER+'/health',r=>r.abort('failed'));
 await page.getByRole('button',{name:'Check server'}).click();
 await expect(page.locator('#server-check-result')).toContainText('cross-site browser requests',{timeout:16000});
 await expect(page.locator('#server-check-result')).toContainText(OFFICIAL_SERVER+'/health');
 await expect(page.locator('#direct-server-link')).toHaveAttribute('href',OFFICIAL_SERVER+'/online.html?map=district');
 await page.locator('#mapselect').selectOption('relay');
 await expect(page.locator('#direct-server-link')).toHaveAttribute('href',OFFICIAL_SERVER+'/online.html?map=relay');
});
test('stale saved address fails over to official address without overriding an explicit selection',async({page})=>{
 test.setTimeout(40000);
 await page.addInitScript(()=>localStorage.setItem('fps-server','https://old-fps-server.example'));
 await page.route('https://old-fps-server.example/health',r=>r.abort('failed'));
 await page.route('http://localhost:2567/health',r=>r.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({status:'ok',multiplayer:true,protocol:17})}));
 await page.goto('/online.html?map=relay');
 await expect(page.locator('#endpoint')).toHaveValue('https://old-fps-server.example');
 await page.getByRole('button',{name:'Check server'}).click();
 await expect(page.locator('#server-check-result')).toContainText('default server is reachable',{timeout:16000});
 await expect(page.locator('#endpoint')).toHaveValue('http://localhost:2567');
 expect(await page.evaluate(()=>localStorage.getItem('fps-server'))).toBeNull();
 // A URL explicitly chosen by a friend or developer must never be replaced.
 await page.route('https://explicit-game.example/health',route=>route.abort('failed'));
 await page.goto('/online.html?map=relay&server=https://explicit-game.example');
 await expect(page.locator('#endpoint')).toHaveValue('https://explicit-game.example');
 await page.getByRole('button',{name:'Check server'}).click();
 await expect(page.locator('#server-check-result')).toContainText('Could not reach the game server',{timeout:16000});
 await expect(page.locator('#endpoint')).toHaveValue('https://explicit-game.example');
});
test('server-hosted same-origin multiplayer works without cross-site health or matchmaking',async({page})=>{
 test.setTimeout(90000);
 await page.goto('http://127.0.0.1:2567/online.html?map=district');
 await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true',{timeout:30000});
 await expect(page.locator('#endpoint')).toHaveValue('http://127.0.0.1:2567');
 await expect(page.locator('#direct-server-link')).toHaveAttribute('href',OFFICIAL_SERVER+'/online.html?map=district');
 await page.getByRole('button',{name:'Check server'}).click();
 await expect(page.locator('#server-check-result')).toHaveText('Server reachable and compatible.');
 await page.locator('#nickname').fill('DirectHostingQA');
 await page.locator('#bots').selectOption('2');
 await page.getByRole('button',{name:'Create invite room'}).click();
 await expect(page.locator('#count')).toHaveText('3 / 8',{timeout:22000});
 await page.getByRole('button',{name:'Leave room'}).click();
});
