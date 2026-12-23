const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { LOCALE_NAMES, translate, orderedLocaleIds, CHINESE_LANGUAGE_IDS, PARODY_NOTICE_IDS } = require('../dist/i18n.js');

async function drag(page, from, to, screenshot) {
  const a = await page.locator(from).boundingBox(), b = await page.locator(to).boundingBox();
  const x = a.x + a.width/2, y = a.y + a.height/2, end = b.x + b.width/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.waitForTimeout(100);
  await page.mouse.move(x+(end-x)*.30,y,{steps:6});
  if(screenshot) await page.screenshot({path:screenshot.replace('-drag.png','-overlap.png')});
  await page.mouse.move((x+end)/2,y,{steps:6});
  const group = page.locator(from).locator('..');
  assert.equal(await group.getAttribute('data-lens-dragging'),'true');
  assert.ok(await group.evaluate(node=>Number(getComputedStyle(node).getPropertyValue('--jelly-x'))>1));
  if(await group.evaluate(node=>node.classList.contains('tab-bar'))) {
    const underlay=await group.evaluate(node=>{
      const expected=getComputedStyle(node).getPropertyValue('--lens-underlay-filter').trim();
      const actual=getComputedStyle(node,'::before').backdropFilter;
      return {expected,actual};
    });
    const blur=underlay.expected.match(/blur\(\s*([\d.]+)px\s*\)/);
    assert.ok(blur&&Number(blur[1])>0,'a genuine backdrop blur token is required');
    assert.ok(underlay.actual.includes('blur('+blur[1]+'px)'),JSON.stringify(underlay));
  }
  // The live renderer no longer duplicates text or icons in an ink layer.
  assert.equal(await group.locator('.glass-ink-layer').count(),0);
  const optical=await group.evaluate(node=>{
    const dock=node.classList.contains('tab-bar'),key=dock?'dock':'segment';
    const canvas=node.querySelector('.glass-live-optics');
    const labels=[...node.querySelectorAll(dock?'button>span':'button>.segment-label')];
    return {dock,backend:node.dataset[key+'Optics'],frames:Number(node.dataset[key+'Frames']||0),
      canvas:canvas&&{aria:canvas.getAttribute('aria-hidden'),events:getComputedStyle(canvas).pointerEvents},
      labels:labels.map(label=>({transform:getComputedStyle(label).transform,opacity:getComputedStyle(label).opacity}))};
  });
  assert.ok(['webgl','cpu-pixels'].includes(optical.backend),'live optical compositor did not run');
  assert.ok(optical.frames>0,'no real optical frame was rendered');
  assert.deepEqual(optical.canvas,{aria:'true',events:'none'});
  assert.equal(optical.labels.length,2);
  assert.ok(optical.labels.every(label=>label.transform==='none'&&label.opacity===(optical.dock?'1':'0')), 'the dock retains DOM labels; the segment uses its live rendered label texture: '+JSON.stringify(optical));
  if(screenshot) await page.screenshot({path:screenshot});
  await page.mouse.move(end,y,{steps:8});
  await page.mouse.up();
  await page.waitForTimeout(750);
  assert.ok(await group.evaluate(node=>Math.abs(Number(getComputedStyle(node).getPropertyValue('--jelly-x'))-1)<.025));
  assert.ok(await group.evaluate(node=>[...node.querySelectorAll(node.classList.contains('tab-bar')?'button>span':'button>.segment-label')].every(label=>getComputedStyle(label).opacity==='1')),'real DOM labels must return after the live lens ends');
}

async function openLanguage(page) {
  await page.locator('#about').click();
  await page.locator('[data-preference="language"]').click();
}
const chooseLanguage=(page,id)=>page.locator('[data-locale-id="'+id+'"]').click();
const localeOrder=page=>page.locator('[data-locale-id]').evaluateAll(nodes=>nodes.map(node=>node.dataset.localeId));
async function main(){
  const browser = await chromium.launch({headless:true});
  fs.mkdirSync('build/qa',{recursive:true});
  const url = pathToFileURL(path.resolve('dist/index.html')).href + '?debug=1';
  try {
    const page=await browser.newPage({viewport:{width:430,height:880},hasTouch:true,isMobile:true,locale:'zh-CN'});
    const errors=[]; page.on('pageerror', e=>errors.push(e.message));
    await page.goto(url);
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    const opticalBackend=await page.locator('html').getAttribute('data-optics-backend');
    assert.ok(['webgl','cpu-field'].includes(opticalBackend));
    console.log('Live optical vector field:',opticalBackend);
    assert.equal(await page.locator('filter#glass-optics-dock feDisplacementMap').count(),3);
    assert.equal(await page.locator('.pane-heading h1').innerText(),'Pantry');
    await openLanguage(page);
    const order = await localeOrder(page);
    assert.deepEqual([...order].sort(),['auto',...Object.keys(LOCALE_NAMES)].sort());
    assert.deepEqual(order.slice(-CHINESE_LANGUAGE_IDS.length),CHINESE_LANGUAGE_IDS);
    assert.deepEqual(order.slice(0,2),['en','auto']);
    const featured = page.locator('[data-locale-id][data-featured="true"]');
    assert.equal(await featured.count(),3);
    for (const name of await featured.allTextContents()) assert.match(name,/♡$/);
    assert.ok(await featured.first().evaluate(node=>getComputedStyle(node.querySelector('span')).color !== getComputedStyle(node.parentElement.querySelector('[data-locale-id="en"] span')).color));
    await page.locator('[data-locale-search]').fill('Upside-down English');
    assert.deepEqual(await localeOrder(page),['en-x-upside']);
    await page.waitForTimeout(400);
    await page.screenshot({path:'build/qa/language-search-active.png'});
    assert.ok(await page.getByRole('button',{name:translate('en','cancelSearch')}).isVisible());
    await page.getByRole('button',{name:translate('en','clearSearch')}).click();
    assert.deepEqual(await localeOrder(page),order);
    await page.locator('[data-locale-search]').fill('zzzznotalanguage');
    assert.equal(await page.locator('[data-locale-id]').count(),0);
    assert.equal(await page.locator('[data-no-languages]').textContent(),'No languages found');
    await page.getByRole('button',{name:translate('en','cancelSearch')}).click();
    assert.equal(await page.locator('[data-locale-search]').inputValue(),'');
    assert.deepEqual(await localeOrder(page),order);
    await chooseLanguage(page,'auto');
    await page.locator('#close-dialog').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
    assert.equal(await page.locator('.pane-heading h1').innerText(),'食材库');
    await page.locator('#sample').click();
    await drag(page,'#mode-inverse','#mode-normal','build/qa/segment-lens-drag.png');
    assert.equal(await page.locator('#mode-normal').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('.seg').getAttribute('data-lens-index'),'1');
    await drag(page,'#tab-recipes','#tab-pantry','build/qa/tab-lens-drag.png');
    assert.equal(await page.locator('#tab-pantry').getAttribute('aria-current'),'page');
    assert.equal(await page.locator('#pantry-count').innerText(),'5 项');
    await openLanguage(page);
    assert.deepEqual(await localeOrder(page),order);
    await chooseLanguage(page,'en-x-american');
    assert.equal(await page.locator('[data-confirm-locale]').isVisible(),true);
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
    await page.locator('[data-cancel-locale]').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
    for(const locale of Object.keys(LOCALE_NAMES)) {
      assert.ok(await page.locator('.settings-back svg').isVisible());
      await chooseLanguage(page,locale);
      if(locale==='zh-Hans') {
        await page.locator('[data-kun-choice="no"]').click();
        assert.match(await page.locator('#dialog-body h2').innerText(),/逐出宗门/);
        assert.ok(await page.locator('.kun-meme').evaluate(async node=>{ await node.decode(); return node.naturalWidth>0; }));
        await page.screenshot({path:'build/qa/kun-exile.png'});
        await page.locator('[data-kun-continue]').click();
      }
      if(PARODY_NOTICE_IDS.includes(locale)) {
        assert.equal(await page.locator('[data-confirm-locale]').isVisible(),true);
        if(locale==='en-x-american') await page.screenshot({path:'build/qa/parody-disclaimer.png'});
        if(locale==='en-x-xqc') { assert.match(await page.locator('#dialog-body').innerText(), /mild profanity/); await page.screenshot({path:'build/qa/xqc-disclaimer.png'}); }
        await page.locator('[data-confirm-locale]').click();
      }
      assert.equal(await page.locator('html').getAttribute('lang'),locale);
      if(locale==='en-x-token') {
        await page.locator('.settings-back').click();
        await page.locator('[data-preference="about"]').click();
        assert.ok(await page.getByRole('link',{name:'Token vocabulary v2 (GitHub)'}).isVisible());
        assert.equal(await page.getByRole('link',{name:'Token vocabulary v2 (GitHub)'}).getAttribute('href'),'https://github.com/nocoe-ohayo/fridge-of-disappointment/blob/main/docs/token-vocabulary.json');
      }
      assert.equal(await page.locator('html').getAttribute('dir'),locale==='ar'?'rtl':'ltr');
      assert.equal(await page.locator('#close-dialog').innerText(),translate(locale,'done'));
      await page.locator('#close-dialog').click();
      assert.equal(await page.locator('.pane-heading h1').innerText(),translate(locale,'pantry'));
      assert.equal(await page.locator('#tab-recipes span').innerText(),translate(locale,'recipes'));
      let check=await page.evaluate(()=>runSelfTests());
      assert.equal(check.horizontalOverflow,0,locale);
      await page.locator('#tab-recipes').click();
      assert.equal(await page.locator('.results-toolbar h1').innerText(),translate(locale,'recipes'));
      check=await page.evaluate(()=>runSelfTests());
      assert.equal(check.horizontalOverflow,0,locale);
      if(locale==='ar') await page.screenshot({path:'build/qa/arabic-rtl.png'});
      if(locale==='zh-Hans-x-ciallo') await page.screenshot({path:'build/qa/ciallo-locale.png'});
      if(['zh-Hans-x-chuuni','ja-x-chuuni','zh-Hans-x-memes','en-x-memes','zh-Hans-x-maid','en-x-maid','ja-x-maid','zh-Hans-x-nacho','en-x-nacho','ja-x-nacho'].includes(locale)) await page.screenshot({path:'build/qa/'+locale+'.png'});
      if(locale==='zh-Hans-x-jiahao') await page.screenshot({path:'build/qa/jiahao-locale.png'});
      if(locale==='tlh-x-lab') await page.screenshot({path:'build/qa/klingon-locale.png'});
      if(locale==='en-x-upside') await page.screenshot({path:'build/qa/upside-down-locale.png'});
      if(locale==='lzh-x-classic') await page.screenshot({path:'build/qa/classical-chinese-locale.png'});
      if(locale==='eo') await page.screenshot({path:'build/qa/esperanto-locale.png'});
      if(locale==='jbo') await page.screenshot({path:'build/qa/lojban-locale.png'});
      if(locale==='yue') await page.screenshot({path:'build/qa/cantonese-locale.png'});
      if(locale==='en-x-lolcat') await page.screenshot({path:'build/qa/lolcat-locale.png'});
      if(locale==='en-x-pirate') await page.screenshot({path:'build/qa/pirate-locale.png'});
      if(locale==='en-x-bard') await page.screenshot({path:'build/qa/shakespearean-locale.png'});
      if(locale==='zh-Hans-x-libai') await page.screenshot({path:'build/qa/poetic-locale.png'});
      if(locale==='en-x-sga') await page.screenshot({path:'build/qa/galactic-locale.png'});
      if(locale==='en-x-xqc') await page.screenshot({path:'build/qa/xqc-locale.png'});
      for(const [id,name] of [['zh-Latn-x-pinyin','pinyin'],['ja-x-kana','kana'],['en-GB-x-ipa','british-ipa'],['en-US-x-ipa','american-ipa']]) if(locale===id) await page.screenshot({path:'build/qa/'+name+'-locale.png'});
      for(const [key,name] of [['eu','basque'],['ga','irish'],['zh-Hans-x-brat','brat-chinese'],['en-x-brat','brat-english'],['ja-x-brat','brat-japanese'],['zh-Hans-x-cctv','cctv-news'],['en-x-bbc','bbc-news'],['en-x-cnn','cnn-news'],['en-x-rally','rally'],['zh-Hans-x-sportcn','sport-cn'],['en-x-espn','espn'],['ja-x-sports','jsports'],['en-x-sky','sky-sport'],['zh-Hant-x-scoot','scooter'],['ja-x-nhk','nhk-news']]) if(locale===key) await page.screenshot({path:'build/qa/'+name+'-locale.png'});
      for(const [key,name] of [['en-x-token','token-id'],['en-x-hiero','hieroglyphs'],['en-x-ai','ai-protocol'],['en-x-binary','binary'],['zxx-x-silent','silent'],['en-x-python','python'],['en-x-c','c'],['en-x-sql','sql']]) if(locale===key) await page.screenshot({path:'build/qa/'+name+'-locale.png'});
      for(const [key,name] of [['en-x-emoji','emoji'],['en-x-morse','morse'],['zh-Hans-x-mars','martian'],['zh-Hans-x-waste','waste']]) if(locale===key) await page.screenshot({path:'build/qa/'+name+'-locale.png'});
      for(const [key,name] of [['ang-x-lab','old-english'],['en-x-anglish','anglish'],['en-x-american','super-american'],['zh-Hans-x-sino','super-chinese']]) if(locale===key) await page.screenshot({path:'build/qa/'+name+'-locale.png'});
      await page.locator('#tab-pantry').click();
      await openLanguage(page);
    }
    await chooseLanguage(page,'zh-Hant');
    await page.locator('#close-dialog').click();
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hant');
    await openLanguage(page);
    await chooseLanguage(page,'zh-Hans');
    assert.equal(await page.locator('[data-kun-choice]').count(),0,'Kun introduction must appear only once');
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
    await page.locator('.settings-back').click();
    await page.locator('[data-kun-settings]').click();
    assert.equal(await page.locator('[data-kun-choice]').count(),0);
    await page.locator('#close-dialog').click();
    await page.locator('#tab-pantry').click();
    await page.locator('#search').fill('坤');
    await page.locator('#add').click();
    assert.match(await page.locator('#chips').innerText(),/坤肉/);
    const stored = await page.evaluate(()=>JSON.parse(localStorage.getItem('fridge.pantry.v1')));
    assert.ok(stored.includes('chicken'));
    await page.locator('#about').click();
    await page.locator('[data-kun-settings]').click();
    await page.locator('#close-dialog').click();
    assert.match(await page.locator('#chips').innerText(),/鸡肉/);
    await openLanguage(page);
    await chooseLanguage(page,'en');
    await page.locator('#close-dialog').click();
    assert.match(await page.locator('#chips').innerText(),/Chicken/);
    assert.deepEqual(errors,[]);
    const fresh=await browser.newPage({viewport:{width:430,height:880},hasTouch:true,isMobile:true,locale:'zh-CN'});
    await fresh.goto(url);
    await openLanguage(fresh);
    await chooseLanguage(fresh,'zh-Hans');
    await fresh.locator('[data-kun-choice="yes"]').click();
    assert.match(await fresh.locator('#dialog-body h2').innerText(),/恭迎宗门/);
    assert.ok(await fresh.locator('.kun-meme').evaluate(async node=>{ await node.decode(); return node.naturalWidth>0; }));
    await fresh.screenshot({path:'build/qa/kun-welcome.png'});
    await fresh.locator('[data-kun-continue]').click();
    await fresh.locator('#close-dialog').click();
    assert.equal(await fresh.evaluate(()=>JSON.parse(localStorage.getItem('fridge.kunPromptSeen'))),true);
    await fresh.close();
    console.log('120 UI locales, RTL direction, factory order, persisted choice and both real pointer-drag controls passed');
    await page.close();
  } finally {await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1});
