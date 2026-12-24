'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve('dist');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'};
const server=http.createServer((req,res)=>{try{
 const file=path.resolve(root,'.'+(req.url==='/'?'/index.html':new URL(req.url,'http://localhost').pathname));
 if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error();
 res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
}catch{res.writeHead(404);res.end();}});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{try{localStorage.setItem('fridge.locale',JSON.stringify('zh-Hans'));localStorage.setItem('fridge.kunPromptSeen','true')}catch{}});
  await page.clock.setFixedTime(new Date(2026,11,31,23,59,55));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.locator('#sample').click();await page.locator('#about').click();
  const toggle=page.locator('[data-newyear-toggle]');
  await toggle.waitFor();assert.equal(await toggle.isChecked(),false);
  await toggle.check();await page.waitForFunction(()=>localStorage.getItem('fridge.newYear.foreground.v1')==='true');
  await page.locator('#close-dialog').click();const before=await page.evaluate(()=>localStorage.getItem('fridge.pantry.v1'));
  assert.equal(await page.locator('.newyear-notice').count(),0);
  await page.clock.setFixedTime(new Date(2027,0,1,0,0,0));
  const notice=page.locator('.newyear-notice');await notice.waitFor({state:'visible'});
  assert.match(await notice.innerText(),/🎆 新年快乐！🎉/);assert.match(await notice.innerText(),/所愿皆成/);
  assert.equal(await page.evaluate(()=>localStorage.getItem('fridge.pantry.v1')),before);
  await notice.locator('button').click();await page.waitForTimeout(2300);
  assert.equal(await notice.count(),0);
  await page.clock.setFixedTime(new Date(2027,0,1,0,1,0));await page.waitForTimeout(1200);assert.equal(await notice.count(),0);
  await page.locator('#about').click();await toggle.uncheck();await page.locator('#close-dialog').click();
  await page.clock.setFixedTime(new Date(2028,0,1));await page.waitForTimeout(1200);assert.equal(await notice.count(),0);
  assert.deepEqual(errors,[]);console.log('PASS: New Year UI opt-in, Chinese blessing, midnight, once-only, opt-out and unchanged inventory.');
 }finally{await browser.close();server.close();}
})().catch(e=>{server.close();console.error(e);process.exitCode=1});
