// Record the actual renderer. No overlays, captions, synthetic UI, or music.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
let ffmpeg;
try { ffmpeg = require('@ffmpeg-installer/ffmpeg').path; } catch { ffmpeg = 'ffmpeg'; }

async function record(browser, mobile) {
  const viewport = mobile ? { width: 430, height: 900 } : { width: 1280, height: 800 };
  const context = await browser.newContext({
    viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
    colorScheme: 'light', recordVideo: { dir: 'build/recordings/raw', size: viewport }
  });
  const page = await context.newPage();
  const video = page.video();
  const pause = ms => page.waitForTimeout(ms);
  const click = async selector => { await page.locator(selector).click(); await pause(900); };
  const drag = async (from,to) => {
    const a=await page.locator(from).boundingBox(), b=await page.locator(to).boundingBox();
    const x=a.x+a.width/2, y=a.y+a.height/2, end=b.x+b.width/2;
    await page.mouse.move(x,y); await page.mouse.down();
    for(let i=1;i<=12;i++){await page.mouse.move(x+(end-x)*i/12,y); await pause(40);}
    await pause(300); await page.mouse.up(); await pause(900);
  };
  try {
    await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
    await pause(900);
    await page.locator('#search').click();
    await page.locator('#search').pressSequentially('garlic', { delay: 100 });
    await pause(700);
    await click('#add');
    assert.match(await page.locator('#pantry-count').innerText(), /1 item/);
    await click('#sample');
    assert.match(await page.locator('#result-list .recipe-card').first().innerText(), /Katong laksa/);
    if (mobile) {
      await click('#result-list .recipe-card:first-child');
      await pause(650);
      await page.locator('#dialog-body').evaluate(node => node.scrollTo({ top: node.scrollHeight / 2, behavior: 'smooth' }));
      await pause(1000);
      await click('#close-dialog');
    } else {
      await click('#result-list .recipe-card:nth-child(2)');
      await pause(600);
      await click('#result-list .recipe-card:first-child');
      await click('.hero-action');
      await pause(700);
      await click('#close-dialog');
    }
    await drag('#mode-inverse','#mode-normal');
    assert.match(await page.locator('#result-list .recipe-card').first().innerText(), /Karelian pies/);
    await click('#mode-inverse');
    await click('#theme');
    await pause(1000);
    await click('#about');
    await pause(600);
    await page.locator('[data-locale-search]').click();
    await page.locator('[data-locale-search]').pressSequentially('Chuunibyou',{delay:110});
    await pause(800);
    assert.equal(await page.locator('[data-locale-picker] option').count(),3);
    await page.getByRole('button',{name:'Clear search'}).click();
    await pause(500);
    await page.locator('[data-locale-search]').pressSequentially('Upside-down English',{delay:70});
    await pause(600);
    await page.getByRole('button',{name:'Cancel language search'}).click();
    await pause(600);
    await click('#close-dialog');
    if (mobile) await drag('#tab-recipes','#tab-pantry');
    await pause(1000);
  } finally { await context.close(); }
  const source = await video.path();
  const name = mobile ? 'mobile' : 'desktop';
  const dest = 'build/recordings/' + name + '-actual-use.mp4';
  fs.copyFileSync(source, 'build/recordings/' + name + '-actual-use.webm');
  execFileSync(ffmpeg, ['-hide_banner','-loglevel','error','-y','-i',source,'-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',dest]);
  execFileSync(ffmpeg, ['-hide_banner','-loglevel','error','-i',dest,'-f','null','-']);
  console.log(name, fs.statSync(dest).size, 'bytes', 'decoded successfully');
  for (const [time, suffix] of [[3,'early'],[8,'middle'],[14,'later']]) {
    execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-ss',String(time),'-i',dest,'-frames:v','1','build/recordings/'+name+'-'+suffix+'.png']);
  }
}

// Separate light-theme recording of the real tab drag; never switch theme.
async function recordDock(browser) {
  const viewport={width:430,height:900};
  const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,colorScheme:'light',recordVideo:{dir:'build/recordings/raw',size:viewport}});
  const page=await context.newPage(), video=page.video();
  try {
    await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
    await page.locator('#sample').click();
    await page.locator('#tab-recipes').click();
    await page.waitForTimeout(700);
    const a=await page.locator('#tab-recipes').boundingBox(), b=await page.locator('#tab-pantry').boundingBox();
    let start=a.x+a.width/2, end=b.x+b.width/2, y=a.y+a.height/2;
    await page.mouse.move(start,y); await page.mouse.down(); await page.waitForTimeout(300);
    for(let pass=0;pass<3;pass++){
      for(let k=1;k<=36;k++){await page.mouse.move(start+(end-start)*k/36,y);await page.waitForTimeout(18);}
      await page.waitForTimeout(250);
      [start,end]=[end,start];
    }
    await page.mouse.up();await page.waitForTimeout(900);
  } finally {await context.close();}
  const source=await video.path();
  const dest='build/recordings/glass-dock-light.mp4';
  execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',source,'-c:v','libx264','-preset','fast','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',dest]);
  execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-i',dest,'-f','null','-']);
  console.log('light dock',fs.statSync(dest).size,'bytes decoded successfully');
}

(async () => {
  fs.mkdirSync('build/recordings', { recursive: true });
  const browser = await chromium.launch({ headless: true });
  try {
    const results = await Promise.allSettled([record(browser, false), record(browser, true)]);
    for (const result of results) if (result.status === 'rejected') throw result.reason;
    await recordDock(browser);
  }
  finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
