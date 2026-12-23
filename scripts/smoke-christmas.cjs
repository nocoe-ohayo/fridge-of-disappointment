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
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--disable-gpu']}: {})});
 try{
 const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.clock.setFixedTime(new Date(2026,11,24,12));
 await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.locator('#sample').click();
 const scene=page.frameLocator('[data-appliance-scene]'),left=scene.locator('#fridgeDoor'),turkey=scene.locator('#christmasTurkey');
 assert.equal(await turkey.isVisible(),false);
 await left.click();await page.waitForTimeout(1000);await left.click();await page.waitForTimeout(1000);await turkey.waitFor({state:'visible'});
 assert.equal(await turkey.locator('img').evaluate(i=>i.complete&&i.naturalWidth>0),true);
 const before=await page.evaluate(()=>localStorage.getItem('fridge.pantry.v1'));
 await turkey.click();await scene.locator('#christmasGreeting').waitFor({state:'visible'});
 assert.match(await scene.locator('#christmasGreeting').textContent(),/Merry Christmas/);
 await page.waitForFunction(()=>JSON.parse(localStorage.getItem('fridge.christmasTurkey.v1'))===2026);
 assert.equal(await page.evaluate(()=>localStorage.getItem('fridge.pantry.v1')),before);
 if(process.env.FRIDGE_CHRISTMAS_SCREENSHOT)await page.screenshot({path:process.env.FRIDGE_CHRISTMAS_SCREENSHOT});
 await page.clock.setFixedTime(new Date(2026,11,31,0,0));
 await turkey.waitFor({state:'hidden'});
 assert.deepEqual(errors,[]);
 console.log('Christmas visitor: actual door/turkey tap, persistent badge, unchanged pantry and automatic expiry passed.');
 }finally{await browser.close();server.close();}
})().catch(e=>{server.close();console.error(e);process.exitCode=1});
