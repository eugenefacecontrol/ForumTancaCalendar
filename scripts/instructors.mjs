import {chromium} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch();
try {
 const page=await browser.newPage();
 const response=page.waitForResponse(r=>r.url().includes('/rest/v1/instructors?')&&r.ok());
 await page.goto('https://forumtanca.pl/o-nas');
 const rows=await (await response).json();
 await page.waitForFunction(()=>[...document.querySelectorAll('h3')].some(h=>h.textContent==='Julka Pawlik'&&h.parentElement?.querySelector('img')));
 const visible=await page.locator('h3').evaluateAll(hs=>hs.flatMap(h=>{const image=h.parentElement?.querySelector('img');return image?[{name:h.textContent?.trim(),photo:image.src,styles:[...h.parentElement.querySelectorAll('div.flex.flex-wrap > div')].map(d=>d.textContent?.trim())}]:[];}));
 const profiles=visible.flatMap(v=>{const row=rows.find(r=>r.name===v.name);return row?[{name:v.name,bio:row.bio||'',photo:v.photo,styles:v.styles}]:[];});
 const unique=[...new Map(profiles.map(p=>[p.name,p])).values()];
 if(unique.length<2)throw new Error(`Missing about profiles: ${rows.length} API rows, ${visible.length} DOM cards`);
 await writeFile('src/data/instructors.json',JSON.stringify({source:'https://forumtanca.pl/o-nas',fetchedAt:new Date().toISOString(),profiles:unique},null,2)+'\n');
 console.log(`Saved ${unique.length} public profiles from /o-nas`);
}finally{await browser.close();}
