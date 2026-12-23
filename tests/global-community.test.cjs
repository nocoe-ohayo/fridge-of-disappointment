'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const app=fs.readFileSync('dist/app.js','utf8');
const accept=vm.runInNewContext(app.slice(app.indexOf('function normalizeCommunityTrend('),app.indexOf('function communityTrendView('))+'\nnormalizeCommunityTrend');
const lookup=require('../dist/extra-strings.js');
const valid=()=>Array.from({length:7},(_,i)=>({day:'2026-12-0'+(i+1),submissions:i===0?5:null,meanDisappointmentPercent:i===0?75:null}));
test('community trend preserves published real values and gaps, not invented zeroes',()=>{
 const r=accept(valid());assert.equal(r.length,7);assert.equal(r[0].mean,75);assert.equal(r[0].count,5);assert.equal(r[1].mean,null);assert.equal(r[1].count,null);
 assert.equal(accept(undefined),null);assert.equal(accept([]),null);
});
test('community trend rejects bad dates, unsorted buckets, low samples and bad scores',()=>{
 for(const fault of [{day:'2026-02-31'},{day:'2026-12-02'},{submissions:4},{submissions:null},{meanDisappointmentPercent:101},{meanDisappointmentPercent:null}]){
   const t=valid();Object.assign(t[0],fault);assert.equal(accept(t),null);
 }
});
test('new privacy and trend labels remain readable with explicit base-language fallback',()=>{
 assert.equal(lookup('en','globalMapUnavailable'),'No community location map: location is not collected.');
 assert.equal(lookup('zh-Hans','globalContribution'),'个人贡献记录');
 assert.equal(lookup('ja-x-kana','globalShared'),'投稿済み');
 assert.equal(lookup('de','globalShared'),'Geteilt');
 const source=require('../translation/extra-strings.json');
 for(const [id,strings] of Object.entries(source))for(const key of ['globalTrend','globalMapUnavailable','globalShared','globalSharedCount'])assert.equal(lookup(id,key),strings[key],id+': '+key);
 assert.match(lookup('zh-Hant','globalSharedCount'),/\{n\}/);
});
