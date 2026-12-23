'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const lookup=require('../dist/extra-strings.js'),english=require('../translation/english.json'),table=require('../translation/extra-strings.json'),coverage=require('../translation/coverage.json');
const source=require('../dist/i18n.js');
const p=s=>(s.match(/\{\w+\}/g)||[]).sort();
test('requested English copy, corrected units and unique zero-match semantics',()=>{
 assert.deepEqual(table.en,english);assert.equal(lookup('en','matchRate'),'Match rate (%)');
 assert.equal(lookup('en','maxCookingTime'),'Maximum cooking time (minutes)');
 assert.equal(lookup('en','totalChallenges'),'Unique zero-match recipes');
 assert.equal(lookup('en','atlasKoreaNote'),'The source labels these recipes as Korea; the map does not assign them to either country.');
});
test('exact locale parity, 77 complete keys, and placeholders preserved',()=>{
 assert.equal(Object.keys(english).length,77);
 assert.equal(Object.keys(table).length,120);
 assert.deepEqual(Object.keys(table).sort(),Object.keys(source.LOCALE_NAMES).sort());
 for(const [locale,row] of Object.entries(table)){
   assert.deepEqual(Object.keys(row).sort(),Object.keys(english).sort());
   for(const [key,value] of Object.entries(row)){
     assert.ok(typeof value==='string'&&value.length,locale+':'+key);
     assert.deepEqual(p(value),p(english[key]),locale+':'+key);
     assert.equal(lookup(locale,key),value);
   }
 }
});
test('unknown or prototype keys fall through; unknown locale uses English',()=>{
 for(const key of ['search','__proto__','constructor','toString','dailyChallenge'])assert.equal(lookup('en',key),undefined);
 assert.equal(lookup('unknown-locale','addFavorite'),english.addFavorite);
});
test('coverage honest and each partial style documented',()=>{
 const all=[...coverage.direct,...Object.keys(coverage.partialStyled),...coverage.symbolic,...Object.keys(coverage.fallback)];
 assert.equal(all.length,120);assert.equal(new Set(all).size,120);
 assert.equal(coverage.direct.length,21);
 for(const [id,base] of Object.entries(coverage.fallback))assert.deepEqual(table[id],table[base]);
 for(const [id,{base,overrideKeys}] of Object.entries(coverage.partialStyled)){
   assert.ok(overrideKeys.length>0);
   for(const key of Object.keys(english))if(!overrideKeys.includes(key))assert.equal(table[id][key],table[base][key]);
 }
});
test('critical privacy and geographical neutrality messages remain readable in symbolic modes',()=>{
 for(const id of coverage.symbolic){
   for(const key of ['globalConsent','globalOptIn','globalTrendGap','globalMapUnavailable','atlasKoreaNote','deleteConfirm','clearConfirm'])assert.equal(table[id][key],table[id==='zh-Hans-x-mars'?'zh-Hans':'en'][key],id+':'+key);
 }
 assert.equal(lookup('en-x-upside','shoppingList'),source.upsideDown(english.shoppingList));
 assert.equal(lookup('en-x-binary','days'),source.binaryText(english.days));
});
