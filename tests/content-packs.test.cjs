'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const local=path.join(root,'ios','Generated','content-locales');
const web=path.join(root,'dist','content-locales');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const {sourceTexts}=require('../scripts/prepare-content-locales.cjs');

test('offline content packs share the original source and all locale mappings',()=>{
 const raw=fs.readFileSync(path.join(root,'dist','data.js'));
 const data=JSON.parse(raw.toString().replace(/^globalThis\.FR_DATA\s*=\s*/,'').replace(/;\s*$/,''));
 const keys=sourceTexts(data);
 const manifest=json(path.join(local,'manifest.json'));
 const plan=json(path.join(local,'locales.json'));
 const {LOCALE_NAMES}=require('../dist/i18n.js');
 assert.equal(manifest.sourceSha256,sha(raw));
 assert.deepEqual(Object.keys(plan.locales).sort(),Object.keys(LOCALE_NAMES).sort());
 assert.deepEqual(plan,json(path.join(root,'data','content-locales','locales.json')));
 const sandbox={};vm.createContext(sandbox);
 for(const f of ['manifest.js','locales.js'])vm.runInContext(fs.readFileSync(path.join(web,f),'utf8'),sandbox);
 assert.deepEqual(JSON.parse(JSON.stringify(sandbox.FR_CONTENT_MANIFEST)),manifest);
 assert.deepEqual(JSON.parse(JSON.stringify(sandbox.FR_CONTENT_LOCALES)),plan);
 for(const [locale,record] of Object.entries(manifest.packs)){
   const nativePack=json(path.join(local,locale+'.json'));
   vm.runInContext(fs.readFileSync(path.join(web,locale+'.js'),'utf8'),sandbox);
   assert.equal(nativePack.locale,locale);
   assert.equal(nativePack.sourceSha256,sha(raw));
   assert.equal(Object.keys(nativePack.entries).length,record.entries);
   assert.deepEqual(JSON.parse(JSON.stringify(sandbox.FR_CONTENT_PACKS[locale])),nativePack);
   for(const [source,translated] of Object.entries(nativePack.entries)){
     assert.ok(keys.has(source),source);assert.equal(typeof translated,'string');assert.ok(translated.trim());
   }
 }
});
