import {test,expect} from '@playwright/test';
test('same-origin hosted game supports health and private bots without cross-origin requests',async({page})=>{
 test.setTimeout(60000);
 const origin='http://127.0.0.1:2567';
 await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort('blockedbyclient'));
 await page.goto(origin+'/online.html?map=relay');
 await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true',{timeout:30000});
 await expect(page.locator('#endpoint')).toHaveValue(origin);
 await page.getByRole('button',{name:'Check server',exact:true}).click();
 await expect(page.locator('#server-check-result')).toHaveText('Server reachable and compatible.');
 await page.locator('#touchmode').check();await page.locator('#nickname').fill('Same Origin QA');await page.locator('#mode').selectOption('team');await page.locator('#bots').selectOption('3');
 await page.getByRole('button',{name:'Create invite room'}).click();
 await expect(page.locator('#joined')).toBeVisible({timeout:30000});await expect(page.locator('#human-count')).toHaveText('1 HUMAN · 3 CPU',{timeout:20000});
 await page.getByRole('button',{name:'Ready for match'}).click();
 await expect(page.locator('#roundinfo')).toContainText('Round 1',{timeout:25000});
 await page.getByRole('button',{name:'Enter online arena'}).click();
 await expect(page.locator('#viewport')).toHaveAttribute('data-motion-mode','render-prediction');
 const position=await page.locator('#position').textContent();await page.keyboard.down('w');await page.keyboard.down('Shift');await page.keyboard.down('f');
 try{await expect(page.locator('#position')).not.toHaveText(position??'',{timeout:8000});await expect(page.locator('#viewport')).toHaveAttribute('data-frame-p95',/^[0-9]+[.][0-9]+$/);}
 finally{await page.keyboard.up('f');await page.keyboard.up('Shift');await page.keyboard.up('w');}
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'Leave room'}).click();
});
