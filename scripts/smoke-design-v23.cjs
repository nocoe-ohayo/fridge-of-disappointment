// Exercise the real bundled appliance and settings material at desktop and phone
// viewports, without starting a production server or sending any data off-device.
'use strict';
const fs=require('node:fs'), path=require('node:path'), http=require('node:http');
const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const root=path.resolve('dist');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));
    if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw new Error('not found');
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  } catch {res.writeHead(404);res.end();}
});
const wait=async(page,fn)=>page.waitForFunction(fn);
async function check(browser,base,opts){
  const page=await browser.newPage(opts),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base);
  if(opts.viewport.width<600){
    const brand=await page.evaluate(()=>{
      const title=document.querySelector('.brand-text strong'),node=title.firstChild;
      const word='Disappointment',start=node.textContent.indexOf(word),range=document.createRange();
      range.setStart(node,start);range.setEnd(node,start+word.length);
      const rects=Array.from(range.getClientRects());
      const bounds=title.getBoundingClientRect();
      return {segments:rects.length,visible:rects.every(r=>r.right<=bounds.right+1),minAction:Math.min(...Array.from(document.querySelectorAll('.toolbar-actions button'),b=>b.getBoundingClientRect().width))};
    });
    assert.equal(brand.segments,1,'do not break brand mid-word');
    assert.ok(brand.visible,'complete brand word fits');
    assert.ok(brand.minAction>=43.5,'compact toolbar retains 44px touch targets');
  }
  await page.locator('#sample').click();
  if(opts.viewport.width<600) await page.locator('#tab-pantry').click();
  const scene=page.frameLocator('[data-appliance-scene]');
  await scene.locator('#chilledFoods .food').first().waitFor({state:'attached'});
  assert.equal(await scene.locator('#chilledFoods .food').count(),5,'canonical sample inventory');
  const left=scene.locator('#fridgeDoor'),right=scene.locator('#rightDoor');
  await left.click();
  assert.equal(await left.getAttribute('aria-expanded'),'false','first tap focuses');
  await left.click();
  assert.equal(await left.getAttribute('aria-expanded'),'true','second tap opens');
  await right.click();
  assert.equal(await right.getAttribute('aria-expanded'),'true','independent right door opens');
  assert.equal(await left.getAttribute('aria-expanded'),'true','left remains open');
  const motion=scene.locator('#motion');
  if(await motion.getAttribute('aria-pressed')==='false')await motion.click();
  assert.equal(await motion.getAttribute('aria-pressed'),'true','motion pause');
  await scene.locator('#back').click();
  assert.equal(await left.getAttribute('aria-expanded'),'false');
  assert.equal(await right.getAttribute('aria-expanded'),'false');
  await page.locator('#about').click();
  const dialog=page.locator('#dialog'),lens=page.locator('.settings-live-lens');
  await dialog.waitFor();
  if(opts.forcedColors==='active'){
    await wait(page,()=>document.querySelector('.settings-live-lens').hidden);
  }else{
    await lens.waitFor();
    await wait(page,()=>{
      const a=document.querySelector('#dialog').getBoundingClientRect(),b=document.querySelector('.settings-live-lens').getBoundingClientRect();
      return ['x','y','width','height'].every(k=>Math.abs(a[k]-b[k])<2);
    });
  }
  const rect=await dialog.boundingBox();
  assert.ok(rect.x>=0&&rect.x+rect.width<=opts.viewport.width+.5);
  if(opts.viewport.width<600)assert.ok(rect.height>opts.viewport.height*.75,'tall mobile sheet');
  await page.locator('[data-preference="language"]').click();
  await page.locator('[data-locale-search]').fill('Japanese');
  assert.ok(await page.locator('[data-locale-id="ja"]').isVisible());
  await page.locator('.settings-back').click();
  await page.locator('[data-preference="appearance"]').click();
  await page.locator('[data-theme-choice="dark"]').click();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.locator('.settings-back').click();
  const grab=await page.locator('.dialog-grabber').boundingBox();
  await page.mouse.move(grab.x+grab.width/2,grab.y+grab.height/2);
  await page.mouse.down();
  await page.mouse.move(grab.x+grab.width/2,grab.y+grab.height/2+100,{steps:6});
  await page.mouse.up();
  await wait(page,()=>!document.querySelector('#dialog').open&&document.querySelector('.settings-live-lens').hidden);
  assert.deepEqual(errors,[]);
  console.log('PASS',opts.viewport.width,opts.colorScheme,opts.forcedColors||'normal');
  await page.close();
}
async function main(){
  await new Promise((ok,bad)=>server.listen(0,'127.0.0.1',ok).once('error',bad));
  const base='http://127.0.0.1:'+server.address().port+'/';
  let browser;
  try{
    browser=await chromium.launch({headless:true,...(process.env.FRIDGE_TEST_CHROMIUM?{executablePath:process.env.FRIDGE_TEST_CHROMIUM,args:['--no-zygote','--disable-gpu','--disable-dev-shm-usage']}:{})});
    for(const opts of [
      {viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme:'light'},
      {viewport:{width:320,height:740},hasTouch:true,isMobile:true,colorScheme:'dark'},
      {viewport:{width:1280,height:900},colorScheme:'light'},
      {viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme:'dark',forcedColors:'active',reducedMotion:'reduce'}
    ])await check(browser,base,opts);
  }finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
