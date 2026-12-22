// Record only the real application's renderer, with no overlays or mock UI.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const root='build/recordings-zh';
const url=pathToFileURL(path.resolve('dist/index.html')).href;
async function record(browser,mobile){
 const size=mobile?{width:430,height:900}:{width:1280,height:800};
 const name=mobile?'mobile':'desktop';
 const context=await browser.newContext({viewport:size,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,colorScheme:'light',recordVideo:{dir:root+'/raw',size}});
 await context.addInitScript(() => { localStorage.setItem('fridge.locale', JSON.stringify('zh-Hans')); });
 const page=await context.newPage(), video=page.video(), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const wait=ms=>page.waitForTimeout(ms);
 const shot=async(label)=>{await wait(300);await page.screenshot({path:root+'/'+name+'-'+label+'.png'});};
 const scroll=async locator=>{await page.locator(locator).first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'smooth'}));await wait(1050);};
 try{
   await page.goto(url);await wait(800);
   assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
   await page.locator('#search').click();
   await page.locator('#search').fill('大蒜');await wait(350);
   await page.locator('#add').click();await wait(1000);
   assert.match(await page.locator('body').innerText(), /大蒜/);
   if(mobile)await page.locator('#tab-recipes').click();
   assert.ok(await page.locator('.recipe-card').count()>0);
   await shot('recommendation');
   if(mobile)await page.locator('.recipe-card').first().click();else await page.locator('#hero .hero-action').click();
   await wait(600);
   assert.ok(await page.locator('.recipe-steps li').count()>0);
   await page.locator('.recipe-jump').click();await wait(1000);await shot('method');
   await scroll('.recipe-video-links');assert.equal(await page.locator('.recipe-video-links a').count(),5);
   assert.equal(await page.locator('.recipe-video-links a img:visible').count(),5);
   assert.equal(await page.locator('.recipe-video-links a').nth(3).innerText(),'blibli');await shot('video-search');
   await scroll('.recipe-safety-note');await shot('food-safety');
   await page.locator('#close-dialog').click();await wait(550);
   await page.locator('#about').click();
   await page.locator('[data-locale-search]').fill('Upside-down English');await wait(750);
   await shot('language');
   await page.getByRole('button',{name:'Cancel language search'}).click();
   await page.locator('#close-dialog').click();
   await wait(850);
   assert.deepEqual(errors,[]);
 } finally {await context.close();}
 const src=await video.path(),out=root+'/'+name+'-recipe-features.webm';
 fs.copyFileSync(src,out);
 const sizeBytes=fs.statSync(out).size;
 assert.ok(sizeBytes>10000,'Empty renderer recording');
 console.log(name,'actual feature recording',sizeBytes,'bytes');
 // Raw WebM is the actual Playwright recording. Decode/convert it on a media computer.
}
(async()=>{
 fs.mkdirSync(root,{recursive:true});
 const browser=await chromium.launch({headless:true});
 try{await record(browser,false);await record(browser,true);}
 finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
