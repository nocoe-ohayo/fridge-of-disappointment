const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const fs = require('node:fs');

async function main() {
  const browser = await chromium.launch({ headless: true });
  const file = pathToFileURL(path.resolve('dist/index.html')).href + '?debug=1';
  const reports = [];
  try {
    for (const colorScheme of ['light', 'dark']) {
      for (const width of [320, 375, 430, 768, 1024, 1440]) {
        const mobile = width < 600;
        const page = await browser.newPage({ viewport: { width, height: 850 }, colorScheme, hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce' });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(file);
        for (const scale of [1, 2]) {
          console.log("HIG matrix",colorScheme,width,scale);
          await page.evaluate(scale => document.documentElement.style.fontSize = (scale * 100) + '%', scale);
          if (mobile) await page.locator('#tab-pantry').click();
          let result = await page.evaluate(() => runSelfTests());
          reports.push({ phase: 'pantry', ...result });
          await page.locator('#sample').click();
          if (mobile) await page.locator('#tab-recipes').click();
          result = await page.evaluate(() => runSelfTests());
          reports.push({ phase: 'recipes', ...result });
          if (mobile) await page.locator('.recipe-card').first().click();
          else await page.locator('#hero .hero-action').click();
          const dialog = await page.locator('#dialog').evaluate(node => ({
            scrollTop: node.scrollTop,
            name: node.querySelector('h2').id,
            width: node.getBoundingClientRect().width,
            viewport: innerWidth,
            motion: getComputedStyle(node).animationName
          }));
          assert.equal(dialog.scrollTop, 0);
          assert.equal(dialog.name, 'dialog-title');
          assert.ok(dialog.width <= dialog.viewport);
          assert.equal(dialog.motion, 'none');
          await page.keyboard.press('Tab');
          assert.ok(await page.evaluate(() => document.activeElement.closest('#dialog') !== null));
          await page.locator('#close-dialog').click();
          assert.equal(await page.locator('#dialog').evaluate(node => node.open), false);
          if (mobile) await page.locator('#tab-pantry').click();
          await page.locator('#clear').click();
        }
        assert.deepEqual(errors, []);
        await page.close();
      }
    }
    fs.mkdirSync('build/qa', { recursive: true });
    fs.writeFileSync('build/qa/hig-report.json', JSON.stringify(reports, null, 2));
    const failures = reports.filter(r => !r.tokenCoverage || !r.contrastPassed || r.horizontalOverflow > 0 || r.undersized.length);
    console.log(JSON.stringify({ cases: reports.length, failures }, null, 2));
    assert.equal(failures.length, 0, 'HIG geometry/contrast failures; see report');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
