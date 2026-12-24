// Development-only gesture test. Optional CHROMIUM_EXECUTABLE and
// FRIDGE_BASE_DIST support an isolated overlay checkout.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve('dist'), fallback=process.env.FRIDGE_BASE_DIST;
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{
 try{const url=new URL(req.url,'http://localhost');const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
 const p=path.resolve(root,name);if(!p.startsWith(root+path.sep))throw 0;
 const f=fs.existsSync(p)?p:fallback?path.resolve(fallback,name):p;
 if(!fs.statSync(f).isFile())throw 0;
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);
 }catch{res.writeHead(404);res.end();}
});
async function main(){
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--no-sandbox','--no-zygote','--disable-gpu']}: {})});
 try{
 const width=Number(process.env.FRIDGE_TEST_WIDTH)||1280;const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port+'/');
 await page.locator('#sample').click();if(width<600){await page.locator('#tab-pantry').click();await page.locator('[data-appliance-scene]').scrollIntoViewIfNeeded();}
 const scene=page.frameLocator('[data-appliance-scene]'),left=scene.locator('#fridgeDoor'),right=scene.locator('#rightDoor');
 const move=async(loc,dx,dy)=>{const r=await loc.boundingBox();assert.ok(r);const x=r.x+r.width/2,y=r.y+r.height/2;await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:8});await page.mouse.up();};
 await scene.locator('#chilledFoods .food').first().waitFor({state:'attached'});
 await left.click();assert.equal(await left.getAttribute('aria-expanded'),'false');
 await page.waitForTimeout(900);
 await move(left,-76,0);assert.equal(await left.getAttribute('aria-expanded'),'true');
 await page.waitForTimeout(1000);
 await move(right,76,0);assert.equal(await right.getAttribute('aria-expanded'),'true');assert.equal(await left.getAttribute('aria-expanded'),'true');
 await page.waitForTimeout(1000);
 const food=scene.locator('.food[data-food-id="egg"]');await food.waitFor({state:'visible'});
 await food.click();assert.equal(await food.getAttribute('aria-pressed'),'true');await scene.locator('#foodCancel').click();assert.equal(await food.getAttribute('aria-pressed'),'false');
 const box=await food.boundingBox();const startX=box.x+box.width/2,startY=box.y+box.height/2;await page.mouse.move(startX,startY);await page.mouse.down();await page.mouse.move(startX,startY+13,{steps:3});
 const drop=await scene.locator('#foodRemove').boundingBox();assert.ok(drop);
 await page.mouse.move(drop.x+drop.width/2,drop.y+drop.height/2,{steps:9});await page.mouse.up();
 await page.waitForFunction(()=>document.querySelector('#pantry-count').textContent.includes('4'));
 // Pantry and its sandboxed scene synchronize by postMessage, not synchronously.
 await scene.locator('.food[data-food-id="egg"]').waitFor({state:'detached'});
 assert.equal(await scene.locator('.food[data-food-id="egg"]').count(),0);
 await scene.locator('#foodAdd').click();await page.waitForFunction(()=>document.activeElement?.id==='search');
 await page.locator('#search').fill('egg');
 const suggestion=page.locator('#suggestions button').first();await suggestion.click();await page.waitForFunction(()=>document.querySelector('#pantry-count').textContent.includes('5'));
 await scene.locator('.food[data-food-id="egg"]').waitFor({state:'attached'});
 assert.equal(await scene.locator('.food[data-food-id="egg"]').count(),1);
 await scene.locator('#back').click();assert.equal(await left.getAttribute('aria-expanded'),'false');assert.equal(await right.getAttribute('aria-expanded'),'false');
 assert.deepEqual(errors,[]);console.log('PASS focus/tap, progressive independent drags, deliberate drag-out of actual pantry ingredient and search-add restore.');
 }finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
