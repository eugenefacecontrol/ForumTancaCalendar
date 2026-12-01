import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch();const page=await browser.newPage();const cdp=await page.context().newCDPSession(page);await cdp.send('DOM.enable');await cdp.send('Network.enable');const requests=[];cdp.on('Network.requestWillBeSent',p=>{if(['Fetch','XHR'].includes(p.type))requests.push({type:p.type,url:p.request.url.split('?')[0]});});
await page.goto('https://forumtanca.pl/grafik');await page.getByRole('button',{name:'Odrzucam',exact:true}).click();await page.locator('h3').first().waitFor();
const before=await page.locator('h3').allTextContents();await page.getByRole('button',{name:'Środa',exact:true}).click();await page.waitForTimeout(1000);const after=await page.locator('h3').allTextContents();const dom=await cdp.send('DOM.getDocument',{depth:1});
await writeFile('docs/devtools.json',JSON.stringify({protocol:'Chrome DevTools Protocol via Playwright',root:dom.root.nodeName,requests,before,after,weekControls:await page.getByRole('button',{name:/tydzień|week/i}).count()},null,2));await browser.close();
