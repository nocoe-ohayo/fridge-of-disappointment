'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { STATIC_ASSETS, assetName, resolveAppAsset, externalAllowed } = require('../desktop/protocol-policy.cjs');
const { externalGuidanceAllowed } = require('../dist/recipe-guidance.js');
const dist = path.resolve(__dirname, '../dist');

test('Windows scheme serves every packaged web script, css, and graphic including lazy locales', () => {
  for (const name of STATIC_ASSETS) {
    assert.equal(resolveAppAsset('fridge://app/'+name, dist), path.join(dist,name), name);
  }
  for (const name of fs.readdirSync(path.join(dist, 'content-locales'))) {
    assert.equal(resolveAppAsset('fridge://app/content-locales/'+name, dist), path.join(dist,'content-locales',name), name);
  }
  const html = fs.readFileSync(path.join(dist,'index.html'),'utf8');
  for (const [,name] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (!name.startsWith('#') && !name.startsWith('https:')) assert.ok(resolveAppAsset('fridge://app/'+name,dist),name);
  }
});

test('Windows scheme does not grant arbitrary file access or ambiguous encoded paths', () => {
  for (const url of [
    'file:///etc/passwd','fridge://app/../desktop/main.cjs','fridge://app/%2e%2e/package.json',
    'fridge://evil/index.html','fridge://app:443/index.html','fridge://user@app/index.html',
    'fridge://app/index.html?x=y','fridge://app/index.html#fragment','fridge://app/.git/config',
    'fridge://app/content-locales/../data.js','fridge://app/content-locales/.hidden.js',
    'fridge://app/content-locales/en.js/extra','fridge://app/secret.js',
  ]) assert.equal(assetName(url),null,url);
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fridge-policy-'));
  try {
    const nested=path.join(tmp,'dist');
    fs.mkdirSync(nested); fs.writeFileSync(path.join(tmp,'secret'),'secret');
    fs.symlinkSync(path.join(tmp,'secret'),path.join(nested,'index.html'));
    assert.equal(resolveAppAsset('fridge://app/index.html',nested),null);
    const local = path.join(nested,'content-locales');
    fs.mkdirSync(local);
    fs.writeFileSync(path.join(local,'manifest.js'),'globalThis.FR_CONTENT_MANIFEST = {"schemaVersion":1,"packs":{"zh-Hans":{},"bad":{}}};\n');
    fs.writeFileSync(path.join(local,'locales.js'),'globalThis.FR_CONTENT_LOCALES = {"schemaVersion":1,"locales":{"zh-Hans":{"base":"zh-Hans"},"zh-Hans-x-ciallo":{"base":"zh-Hans","stylePack":"zh-Hans-x-ciallo"}}};\n');
    fs.writeFileSync(path.join(local,'zh-Hans.js'),'');
    fs.writeFileSync(path.join(local,'bad.js'),'');
    fs.writeFileSync(path.join(local,'zh-Hans-x-ciallo.js'),'');
    assert.equal(resolveAppAsset('fridge://app/content-locales/zh-Hans.js',nested),path.join(local,'zh-Hans.js'));
    assert.equal(resolveAppAsset('fridge://app/content-locales/bad.js',nested),null);
    assert.equal(resolveAppAsset('fridge://app/content-locales/zh-Hans-x-ciallo.js',nested),null);
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
});

test('Windows permits intended atlas and prefilled issue links but not arbitrary GitHub URLs', () => {
  const allow=value=>externalAllowed(value,externalGuidanceAllowed);
  const issue='https://github.com/nocoe-ohayo/fridge-of-disappointment/issues/new';
  for (const url of [
    issue, issue+'?title=Test&body=Example',
    'https://www.naturalearthdata.com/about/terms-of-use/',
    'https://github.com/nocoe-ohayo/fridge-of-disappointment/releases',
    'https://www.youtube.com/results?search_query=salad'
  ]) assert.equal(allow(url),true,url);
  for (const url of [
    issue+'?title=Test&body=Example&assignees=other', issue+'?title=x&title=y&body=z',
    issue+'?title=A&body=', issue+'?title=x&body='+('a'.repeat(7000)),
    'https://github.com/other/repo/issues/new','https://evil.test/?target='+issue,
    'https://www.naturalearthdata.com/wrong-route','javascript:alert(1)'
  ]) assert.equal(allow(url),false,url);
});
