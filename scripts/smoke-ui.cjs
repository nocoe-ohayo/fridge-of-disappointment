// Development-only renderer check. The released apps do not ship Playwright.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

async function main() {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve('dist/index.html')).href);
    await page.locator('#sample').click();
    fs.mkdirSync('build/qa', { recursive: true });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({path: 'build/qa/desktop-light.png', animations: 'disabled'});
    assert.match(await page.locator('#hero').innerText(), /Katong laksa/);
    assert.match(await page.locator('#hero').innerText(), /17\/17/);

    await page.locator('.hero-action').click();
    assert.match(await page.locator('#dialog-body').innerText(), /Missing \(17\)/);
    await page.locator('#close-dialog').click();
    await page.locator('#mode-normal').click();
    assert.match(await page.locator('#hero').innerText(), /Karelian pies/);
    await page.locator('#mode-inverse').click();
    await page.locator('#country').selectOption('Japan');
    assert.match(await page.locator('#status').innerText(), /8 recipes/);

    await page.locator('#search').fill('garlic');
    await page.locator('#add').click();
    assert.equal(await page.locator('#pantry-count').innerText(), '6 items');
    await page.reload();
    assert.equal(await page.locator('#pantry-count').innerText(), '6 items');
    await page.locator('#theme').click();
    await page.locator('#sample').click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({path: 'build/qa/desktop-dark.png', animations: 'disabled'});
    await page.locator('#about').click();
    assert.ok((await page.locator('#dialog-body').innerText()).includes('Version ' + require('../package.json').version));
    assert.equal(await page.getByRole('link', { name: 'Check for updates' }).getAttribute('href'),
      'https://github.com/nocoe-ohayo/fridge-of-disappointment/releases');
    assert.equal((await page.locator('#dialog-body').innerText()).includes('preview'), false);
    assert.deepEqual(errors, []);
    console.log('Desktop renderer smoke test passed');

    await page.locator('#close-dialog').click();
    await page.setViewportSize({ width: 390, height: 844 });
    const layout = await page.locator('body').evaluate(node => ({ width: node.scrollWidth, viewport: innerWidth }));
    assert.ok(layout.width <= layout.viewport, 'mobile viewport must not scroll horizontally');
    assert.equal(await page.locator('.gauge-ring').count(), 1);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({path: 'build/qa/mobile-dark.png', animations: 'disabled'});
    await page.locator('#hero').scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.waitForTimeout(250);
    assert.equal(await page.locator('.recipe-card').count(), 8);
    assert.equal(await page.locator('.recipe-card').first().evaluate(node => getComputedStyle(node).opacity), '1');
    await page.screenshot({path: 'build/qa/mobile-result-dark.png', animations: 'disabled'});
    await page.locator('#theme').click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({path: 'build/qa/mobile-light.png', animations: 'disabled'});
    await page.locator('#hero').scrollIntoViewIfNeeded();
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.waitForTimeout(250);
    assert.equal(await page.locator('#hero .hero').evaluate(node => getComputedStyle(node).opacity), '1');
    await page.screenshot({path: 'build/qa/mobile-result-light.png', animations: 'disabled'});
    assert.equal(await page.locator('#filters').evaluate(node => node.open), false);
    await page.locator('#filters summary').click();
    assert.equal(await page.locator('#filters').evaluate(node => node.open), true);
    console.log('Mobile renderer width check passed');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
