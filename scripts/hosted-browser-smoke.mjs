// A small hosted browser smoke, not a load test. Uses a fresh browser
// and a temporary private room with three CPU participants.
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const site='https://arnaim.github.io/browser-fps/online.html';
const host='https://arnaim-browser-fps-server.onrender.com';
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:800,height:450}});
const page=await context.newPage();
const logs=[];
page.on('requestfailed',r=>{if(r.url().startsWith(host))logs.push({kind:'failed',url:r.url(),error:r.failure()?.errorText});});
page.on('response',r=>{if(r.url().startsWith(host))logs.push({kind:'response',url:r.url(),status:r.status(),cors:r.headers()['access-control-allow-origin']});});
page.on('websocket',s=>{if(s.url().includes('arnaim-browser-fps-server.onrender.com')){logs.push({kind:'socket',url:s.url().split('?')[0]});s.on('socketerror',e=>logs.push({kind:'socketerror',error:e}));}});
try{
 await page.goto(site+'?map=relay&server='+encodeURIComponent(host),{waitUntil:'domcontentloaded',timeout:90000});
 await page.locator('#viewport[data-ready="true"]').waitFor({timeout:60000});await page.getByRole('button',{name:'Check server',exact:true}).waitFor({timeout:30000});
 const result=await page.evaluate(async url=>{
  try{const response=await fetch(url+'/health',{signal:AbortSignal.timeout(90000),cache:'no-store'});return {status:response.status,body:(await response.text()).slice(0,300)};}
  catch(e){return {error:String(e)};}
 },host);
 console.log('PUBLIC_BROWSER_HEALTH',JSON.stringify(result));assert.equal(result.status,200);assert.equal(JSON.parse(result.body).version,'1.2.1');
 await page.locator('#endpoint').fill(host);await page.locator('#nickname').fill('Hosted QA Bots');await page.locator('#mode').selectOption('team');await page.locator('#bots').selectOption('3');
 await page.getByRole('button',{name:'Create invite room'}).click();
 await page.locator('#joined').waitFor({state:'visible',timeout:90000});
 await page.waitForFunction(()=>document.getElementById('human-count')?.textContent==='1 HUMAN · 3 CPU',{},{timeout:20000});
 await page.getByRole('button',{name:'Ready for match'}).click();
 await page.waitForFunction(()=>document.getElementById('roundinfo')?.textContent?.startsWith('Round 1'),{},{timeout:25000});
 console.log('HOSTED_PRIVATE_BOTS_OK',await page.locator('#human-count').textContent(),await page.locator('#roundinfo').textContent());
 await page.getByRole('button',{name:'Leave room'}).click();
}catch(e){console.log('HOSTED_BROWSER_ERROR',String(e));console.log('CLIENT_MESSAGE',await page.locator('#message').textContent({timeout:5000}).catch(()=>''));throw e;}
finally{console.log('HOSTED_NETWORK',JSON.stringify(logs));await context.close();await browser.close();}
