// Development-only renderer check. No browser runtime ships in the application.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
require('../dist/data.js');
const D=globalThis.FR_DATA, E=require('../dist/engine.js');
const SAMPLE=['egg','rice','tomato','milk','bread'];
const inverse=E.rankRecipes(D.recipes,SAMPLE), forward=E.rankRecipes(D.recipes,SAMPLE,{mode:'normal'});
const expectText = async (locator, value) => assert.ok((await locator.innerText()).includes(value), value);

async function screenshot(page, name) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.waitForTimeout(180);
  await page.screenshot({ path: `build/qa/${name}.png`, animations: 'disabled' });
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  fs.mkdirSync('build/qa', { recursive: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
    await page.locator('#sample').click();
    await expectText(page.locator('#result-list .recipe-card').first(), inverse[0].recipe.name);
    assert.match(await page.locator('#hero').innerText(), new RegExp('Missing\\s+'+inverse[0].missing.length));
    await screenshot(page, 'desktop-light');

    await page.locator('#result-list .recipe-card').nth(1).click();
    await expectText(page.locator('#hero'), inverse[1].recipe.name);
    assert.equal(await page.locator('#result-list .is-selected').count(), 1);
    await page.locator('#result-list .recipe-card').first().click();
    await page.locator('.hero-action').click();
    await expectText(page.locator('#dialog-body'), 'Missing ('+inverse[0].missing.length+')');
    await expectText(page.locator('#dialog-body'), 'Method');
    assert.equal(await page.locator('.recipe-steps li').count(), inverse[0].recipe.steps.length);
    assert.ok(await page.locator('.recipe-measure').count()>0);
    await page.locator('.recipe-method > h3').first().scrollIntoViewIfNeeded();
    await screenshot(page, 'desktop-method');
    await page.locator('#close-dialog').click();

    await page.locator('#mode-normal').click();
    await expectText(page.locator('#hero'), forward[0].recipe.name);
    await page.locator('#mode-inverse').click();
    await page.locator('#country').selectOption('Japan');
    await expectText(page.locator('#status'), E.rankRecipes(D.recipes,SAMPLE,{country:'Japan'}).length+' results');
    await page.locator('#search').fill('garlic');
    await page.locator('#add').click();
    assert.equal(await page.locator('#pantry-count').innerText(), '6 items');
    await page.reload();
    assert.equal(await page.locator('#pantry-count').innerText(), '6 items');
    await page.locator('#sample').click();
    await page.locator('#theme').click();
    await screenshot(page, 'desktop-dark');
    await page.locator('#about').click();
    await page.locator('[data-preference="about"]').click();
    assert.ok((await page.locator('#dialog-body').innerText()).includes('Version ' + require('../package.json').version));
    assert.equal(await page.getByRole('link', { name: 'Check for updates' }).getAttribute('href'), 'https://github.com/nocoe-ohayo/fridge-of-disappointment/releases');
    await page.locator('#close-dialog').click();

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#tab-pantry').click();
    assert.ok(await page.locator('#pantry-view').isVisible());
    assert.equal(await page.locator('#recipes-view').isVisible(), false);
    await page.locator('#theme').click();
    await screenshot(page, 'mobile-pantry-light');
    await page.locator('#show-recipes').click();
    assert.ok(await page.locator('#recipes-view').isVisible());
    assert.equal(await page.locator('#pantry-view').isVisible(), false);
    assert.equal(await page.locator('#tab-recipes').getAttribute('aria-current'), 'page');
    await screenshot(page, 'mobile-recipes-light');
    await page.locator('#result-list .recipe-card').first().click();
    await expectText(page.locator('#dialog-body'), inverse[0].recipe.name);
    assert.equal(await page.locator('#dialog').evaluate(node => node.scrollTop), 0);
    await screenshot(page, 'mobile-details-light');
    await page.locator('.recipe-method > h3').first().scrollIntoViewIfNeeded();
    await screenshot(page, 'mobile-method-light');
    await page.locator('#close-dialog').click();
    await page.locator('#theme').click();
    await screenshot(page, 'mobile-recipes-dark');
    const layout = await page.locator('body').evaluate(node => ({ width: node.scrollWidth, viewport: innerWidth }));
    assert.ok(layout.width <= layout.viewport, 'mobile viewport must not scroll horizontally');
    assert.deepEqual(errors, []);
    console.log('Desktop selection, mobile tabs, detail dialog, filters, inventory persistence and updates passed');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
