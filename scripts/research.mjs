import {chromium,devices} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch();
for(const [name,opts] of [['desktop',{viewport:{width:1440,height:1000}}],['mobile',devices['iPhone 13']]]){
 const page=await browser.newPage(opts); const network=[];
 page.on('response',async r=>{if(['fetch','xhr'].includes(r.request().resourceType())){let body;try{body=await r.json()}catch{}network.push({url:r.url(),status:r.status(),body});}});
 await page.goto('https://forumtanca.pl/grafik');await page.waitForTimeout(6000);
 const html=(await page.content()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'').replace(/<link\b[^>]*>/g,'').replace(/<img\b[^>]*>/g,'').replace(/<iframe\b[\s\S]*?<\/iframe>/g,'');
 await writeFile(`tests/fixtures/${name}.html`,html);
 await page.screenshot({path:`docs/${name}.png`,fullPage:true});
 await writeFile(`docs/${name}-endpoints.json`,JSON.stringify(network.map(({url,status})=>({url:url.split('?')[0],status})),null,2));
 console.log(name,(await page.locator('body').innerText()).slice(0,12500));
 console.log('BUTTONS',await page.locator('button').evaluateAll(bs=>bs.map(b=>({text:b.textContent,aria:b.getAttribute('aria-label')}))));
 await page.close();
}await browser.close();
