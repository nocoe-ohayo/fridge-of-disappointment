const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const baseline = require('./hig-baseline.json');
test('design declarations: all pixel dimensions and literal colors centralized', () => {
  const css = ['app','library','stores','achievements','atlas'].map(name=>fs.readFileSync('dist/'+name+'.css','utf8')).join('\n').replace(/@media[^{}]*/g, '').replace(/@supports[^{}]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal(/\b\d+(?:\.\d+)?px\b/.test(css), false);
  assert.equal(/#[0-9a-f]{3,8}\b|rgba?\(/i.test(css), false);
  assert.ok(css.includes('backdrop-filter: var(--glass-filter)'));
});
test('existing static control ids, catalog, ranking and Android permission boundary unchanged', () => {
  const html = fs.readFileSync('dist/index.html', 'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(ids, [...baseline.ids,'challenge-status','daily-challenge','explore','fridges-home','random-challenge','shopping-home'].sort());
  // Intentional scope changes: advanced challenge engine, six new controls,
  // and opt-in HTTPS networking. Preserve the immutable source data hash.
  const data=fs.readFileSync('dist/data.js');
  assert.equal(crypto.createHash('sha256').update(data).digest('hex'),baseline.unchanged['dist/data.js']);
  const manifest=fs.readFileSync('android/src/main/AndroidManifest.xml','utf8');
  const perms=[...manifest.matchAll(/<uses-permission\s+android:name="([^"]+)"/g)].map(m=>m[1]).sort();
  assert.deepEqual(perms,['android.permission.INTERNET','android.permission.POST_NOTIFICATIONS','android.permission.RECEIVE_BOOT_COMPLETED','android.permission.SCHEDULE_EXACT_ALARM'].sort(),'Only explicitly requested networking and New Year notification permissions');
  const source=fs.readFileSync('android/src/main/java/org/fridgedisappointment/MainActivity.java','utf8');
  assert.ok(source.includes('https://github.com/nocoe-ohayo/fridge-of-disappointment/blob/main/docs/token-vocabulary.json'));
  assert.ok(!/setAllowUniversalAccessFromFileURLs\s*\(\s*true/.test(source));
});
