const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const baseline = require('./hig-baseline.json');
test('design declarations: all pixel dimensions and literal colors centralized', () => {
  const css = fs.readFileSync('dist/app.css', 'utf8').replace(/@media[^{}]*/g, '').replace(/@supports[^{}]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.equal(/\b\d+(?:\.\d+)?px\b/.test(css), false);
  assert.equal(/#[0-9a-f]{3,8}\b|rgba?\(/i.test(css), false);
  assert.ok(css.includes('backdrop-filter: var(--glass-filter)'));
});
test('existing static control ids, catalog, ranking and Android permission boundary unchanged', () => {
  const html = fs.readFileSync('dist/index.html', 'utf8');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(ids, baseline.ids);
  for (const [file, expected] of Object.entries(baseline.unchanged)) {
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'), expected, file);
  }
});
