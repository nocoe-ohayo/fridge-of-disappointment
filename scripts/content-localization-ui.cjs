const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const os=require('node:os');
async function main(){
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'fridge-content-test-'));
const fixture=path.join(temp,'dist');fs.cpSync(path.resolve('dist'),fixture,{recursive:true});
require('../dist/data.js');const ranked=require('../dist/engine').rankRecipes(globalThis.FR_DATA.recipes,['egg','rice','tomato','milk','bread']);
const recipe=ranked[0].recipe, firstStep=recipe.steps[0].text;
const pack={schemaVersion:1,locale:'zh-Hans',sourceSha256:'test',entries:{[recipe.name]:'测试菜名',...Object.fromEntries(recipe.steps.map((step,i)=>[step.text,'测试步骤 '+(i+1)])),Bread:'面包',Egg:'鸡蛋',Rice:'米饭'}};
const dir=path.join(fixture,'content-locales');fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'manifest.js'),'globalThis.FR_CONTENT_MANIFEST='+JSON.stringify({schemaVersion:1,sourceSha256:'test',packs:{'zh-Hans':{entries:5}}})+';');
fs.writeFileSync(path.join(dir,'locales.js'),'globalThis.FR_CONTENT_LOCALES='+JSON.stringify(require('../data/content-locales/locales.json'))+';');
fs.writeFileSync(path.join(dir,'zh-Hans.js'),'(globalThis.FR_CONTENT_PACKS ||= Object.create(null))["zh-Hans"]='+JSON.stringify(pack)+';');
const browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{}),args:['--no-sandbox'],headless:true});
try{
const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:"reduce"});
const errors=[];page.on('pageerror',err=>errors.push(err.message));
await page.goto(pathToFileURL(path.join(fixture,'index.html')).href);
await page.locator('#sample').click();
await page.locator('#about').click();
await page.locator('[data-locale-picker]').selectOption('zh-Hans');
await page.locator('[data-kun-choice="no"]').click();
await page.locator('#close-dialog').click();
await page.waitForFunction(()=>!!globalThis.FR_CONTENT_PACKS?.['zh-Hans']);
const title=await page.locator('#result-list .recipe-card h3').first().innerText();
assert.match(title,/测试菜名/);
await page.locator('#hero .hero-action').click();
assert.match(await page.locator('.recipe-steps li').first().innerText(),/测试步骤/);
assert.ok(!(await page.locator('.recipe-steps').innerText()).includes(firstStep));
assert.equal(await page.locator('.recipe-steps li').count(),recipe.steps.length);
const closeTop=await page.locator('#close-dialog').boundingBox();
await page.locator('#dialog-body').evaluate(node=>node.scrollTop=node.scrollHeight);
const closeBottom=await page.locator('#close-dialog').boundingBox();
assert.ok(closeTop&&closeBottom&&Math.abs(closeTop.y-closeBottom.y)<1,'Close button remains fixed while recipe scrolls');
await page.locator('#close-dialog').click();
assert.equal(await page.locator('#dialog').evaluate(node=>node.open),false);
await page.locator('#result-list .recipe-card').nth(1).click();
assert.match(await page.locator('#hero h3').innerText(), /菜名未翻译/);
await page.locator('#hero .hero-action').click();
assert.match(await page.locator('#dialog-body').innerText(), /制作方法尚未完整翻译/);
assert.equal(await page.locator('.recipe-steps li').count(),0);
assert.equal(errors.length,0,errors.join('\n'));
console.log('file:// lazy pack, Chinese-only complete fixture and blocked incomplete instructions: OK');
}finally{await browser.close();fs.rmSync(temp,{recursive:true,force:true})}
}
main().catch(err=>{console.error(err);process.exitCode=1});
