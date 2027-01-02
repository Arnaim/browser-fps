// Real Internet browser check. Exercises both the GitHub Pages -> Render
// cross-origin path and Render's same-origin fallback, not localhost mocks.
// Creates one temporary private QA room per page and leaves it immediately.
import {chromium,expect} from '@playwright/test';
import {mkdir} from 'node:fs/promises';

const origin='https://arnaim-browser-fps-server.onrender.com';
const targets=[
 {name:'github-pages',url:'https://arnaim.github.io/browser-fps/online.html?map=district'},
 {name:'same-origin',url:origin+'/online.html?map=district'}
];
await mkdir('test-results',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader']});
let completed=0;
try{
 for(const target of targets){
  const context=await browser.newContext({viewport:{width:1024,height:640},reducedMotion:'reduce'});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('requestfailed',request=>{
   if(request.url().includes('onrender.com/health')||request.url().includes('onrender.com/matchmake'))
    errors.push(request.url()+' '+request.failure()?.errorText);
  });
  try{
   await page.goto(target.url,{waitUntil:'domcontentloaded',timeout:60000});
   await expect(page.locator('#viewport')).toHaveAttribute('data-ready','true',{timeout:45000});
   await expect(page.locator('#endpoint')).toHaveValue(origin,{timeout:10000});
   await page.locator('#reset-server').click();
   await page.locator('#test-server').click();
   await expect(page.locator('#server-check-result')).toHaveText('Server reachable and compatible.',{timeout:120000});
   await page.locator('#nickname').fill('ReleaseQA');
   await page.locator('#bots').selectOption('1');
   await page.getByRole('button',{name:'Create invite room'}).click();
   await expect(page.locator('#count')).toHaveText('2 / 8',{timeout:40000});
   await expect(page.locator('#sharecode')).not.toHaveText('—');
   await page.screenshot({path:'test-results/hosted-'+target.name+'.png'});
   await page.getByRole('button',{name:'Leave room'}).click();
   await expect(page.locator('#count')).toHaveText('0 / 8',{timeout:12000});
   if(errors.length)throw Error(target.name+' browser errors: '+errors.join('; '));
   completed++;
   console.log('HOSTED BROWSER OK '+JSON.stringify({path:target.name,url:target.url,health:true,inviteRoom:true,bots:1,cleanup:true}));
  }catch(err){
   console.error('HOSTED BROWSER FAILED '+target.name+': '+(err instanceof Error?err.stack:String(err)));
   console.error('Browser/request errors: '+errors.join(' | '));
   console.error('Current server check: '+(await page.locator('#server-check-result').textContent().catch(()=>'')));
   console.error('Current join status: '+(await page.locator('#message').textContent().catch(()=>'')));
   await page.screenshot({path:'test-results/hosted-'+target.name+'-failure.png'}).catch(()=>{});
   throw err;
  }finally{await context.close();}
 }
}finally{await browser.close();}
if(completed!==targets.length)throw Error('Hosted browser cases incomplete');
