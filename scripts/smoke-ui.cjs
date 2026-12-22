// Development-only renderer check. No browser runtime ships in the application.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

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
    assert.match(await page.locator('#result-list .recipe-card').first().innerText(), /Katong laksa/);
    assert.match(await page.locator('#hero').innerText(), /Missing\s+17/);
    await screenshot(page, 'desktop-light');

    await page.locator('#result-list .recipe-card').nth(1).click();
    assert.match(await page.locator('#hero').innerText(), /Bigos/);
    assert.equal(await page.locator('#result-list .is-selected').count(), 1);
    await page.locator('#result-list .recipe-card').first().click();
    await page.locator('.hero-action').click();
    assert.match(await page.locator('#dialog-body').innerText(), /Missing \(17\)/);
    await page.locator('#close-dialog').click();

    await page.locator('#mode-normal').click();
    assert.match(await page.locator('#hero').innerText(), /Karelian pies/);
    await page.locator('#mode-inverse').click();
    await page.locator('#country').selectOption('Japan');
    assert.match(await page.locator('#status').innerText(), /8 results/);
    await page.locator('#search').fill('garlic');
    await page.locator('#add').click();
    assert.equal(await page.locator('#pantry-count').innerText(), '6 items');
    await page.reload();
    assert.equal(await page.locator('#pantry-count').innerText(), '6 items');
    await page.locator('#sample').click();
    await page.locator('#theme').click();
    await screenshot(page, 'desktop-dark');
    await page.locator('#about').click();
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
    assert.match(await page.locator('#dialog-body').innerText(), /Katong laksa/);
    assert.equal(await page.locator('#dialog').evaluate(node => node.scrollTop), 0);
    await screenshot(page, 'mobile-details-light');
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
