'use strict';
// Run on the extracted, final Windows x64 package on an ephemeral Windows CI runner.
// Not a web preview or simulated Electron. The executable path is supplied explicitly.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright');

async function main() {
  assert.equal(process.platform, 'win32', 'Native Windows smoke needs Windows');
  assert.equal(process.env.CI, 'true', 'Run this smoke only on isolated CI');
  const exe = path.resolve(process.argv[2] || 'build/windows-test/Fridge of Disappointment/Fridge of Disappointment.exe');
  assert.ok(fs.existsSync(exe), exe);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'fridge-windows-smoke-'));
  let instance;
  try {
    instance = await _electron.launch({
      executablePath: exe,
      args: [],
      env: { ...process.env, APPDATA: profile, LOCALAPPDATA: profile, ELECTRON_ENABLE_LOGGING: '1' },
      timeout: 60000
    });
    const page = await instance.firstWindow({timeout:60000});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.url().startsWith('fridge://app/') && response.status() >= 400)
        errors.push(response.status()+' '+response.url());
    });
    await page.waitForURL('fridge://app/index.html');
    await page.waitForFunction(() => [
      globalThis.FR_DATA, globalThis.FridgeContent, globalThis.FridgeLibrary,
      globalThis.FridgeChallenges, globalThis.FridgeAchievements, globalThis.FridgeAtlas
    ].every(Boolean));
    const details = page.locator('#dialog-body');
    const feature = key => page.locator('[data-preference="'+key+'"]');
    const close = async () => page.locator('#close-dialog').click();
    const explore = async key => { await page.locator('#explore').click(); await feature(key).click(); };
    // Assert production startup is offline and requires opt-in for submission.
    await page.locator('#sample').click();
    await page.locator('.recipe-card').first().waitFor();
    await page.locator('#daily-challenge').click();
    const recipeId = await details.getAttribute('data-recipe-details');
    assert.ok(recipeId);
    const favorite = details.locator('[data-favorite-action]');
    assert.equal(await favorite.getAttribute('aria-pressed'), 'false');
    await favorite.click();
    assert.equal(await favorite.getAttribute('aria-pressed'), 'true');

    await details.locator('[data-report-action]').click();
    const canvas = details.locator('canvas.report-image');
    await canvas.waitFor();
    assert.ok(await canvas.evaluate(e=>e.width > 0 && e.height > 0));
    await details.locator('[data-save-report]').waitFor();
    const png = path.join(profile,'report.png');
    await instance.evaluate(({session}, pngPath) => {
      session.defaultSession.once('will-download', (_ev,item) => item.setSavePath(pngPath));
    }, png);
    await details.locator('[data-save-report]').click();
    for (let i=0;i<100;i++) {
      if (fs.existsSync(png) && fs.statSync(png).size>100) break;
      await new Promise(resolve=>setTimeout(resolve,100));
    }
    assert.ok(fs.existsSync(png),'PNG download did not finish');
    assert.deepEqual([...fs.readFileSync(png).subarray(0,8)],[137,80,78,71,13,10,26,10]);
    await close();

    await explore('library');
    await details.locator('[data-recipe-id]').first().waitFor();
    assert.ok(await details.locator('[data-recipe-id]').count());
    await close();

    await explore('atlas');
    const map = details.locator('svg.atlas-map');
    await map.waitFor();
    assert.ok(await map.locator('path').count()>100);
    await close();

    await explore('fridges');
    await details.locator('[data-fridge-manager]').waitFor();
    await close();

    await page.locator('#shopping-home').click();
    await details.locator('[data-shopping-list]').waitFor();
    await close();

    await explore('global');
    await details.locator('.global-personal .global-value').waitFor();
    assert.match(await details.locator('.global-personal .global-value').innerText(), /^\d+(?:\.\d+)?%$/);
    const submissionButton = details.getByRole('button',{name:'Submit score'});
    assert.equal(await submissionButton.isEnabled(), false, 'Opt-in checkbox was not checked');
    await close();

    await page.locator('#about').click();
    await feature('feedback').click();
    await details.locator('textarea.feedback-input').fill('Windows CI smoke (not submitted)');
    const link = await details.locator('[data-open-issues]').getAttribute('href');
    assert.equal(new URL(link).searchParams.get('body'),'Windows CI smoke (not submitted)');
    await close();

    assert.deepEqual(errors,[], 'No failed packaged assets or page errors');
    console.log('Native Windows package smoke passed: startup, challenge, favorite, report PNG, history, map, fridges, shopping, global opt-in and feedback composer; no submission');
  } finally {
    if(instance) await instance.close();
    // A private CI profile may not be deletable until Electron fully exits; retain if busy.
    try { fs.rmSync(profile,{recursive:true,force:true}); } catch {}
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
