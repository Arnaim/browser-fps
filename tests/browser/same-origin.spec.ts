import {test,expect} from '@playwright/test';
test('same-origin hosted game supports health and private bots without cross-origin requests',async({page})=>{
 const origin='http://127.0.0.1:2567';
 await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort('blockedbyclient'));
 await page.goto(origin+'/online.html?map=relay');
 await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true',{timeout:30000});
 await expect(page.locator('#endpoint')).toHaveValue(origin);
 await page.getByRole('button',{name:'Check server',exact:true}).click();
 await expect(page.locator('#server-check-result')).toHaveText('Server reachable and compatible.');
 await page.locator('#nickname').fill('Same Origin QA');await page.locator('#mode').selectOption('team');await page.locator('#bots').selectOption('3');
 await page.getByRole('button',{name:'Create invite room'}).click();
 await expect(page.locator('#joined')).toBeVisible({timeout:30000});await expect(page.locator('#human-count')).toHaveText('1 HUMAN · 3 CPU',{timeout:20000});
 await page.getByRole('button',{name:'Ready for match'}).click();
 await expect(page.locator('#roundinfo')).toContainText('Round 1',{timeout:25000});
 await page.getByRole('button',{name:'Leave room'}).click();
});
