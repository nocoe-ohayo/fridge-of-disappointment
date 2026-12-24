'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const H=require('../dist/holiday.js');
test('Christmas turkey recurs only on local December 24 and 25 each year from 2026',()=>{
 for(const year of [2026,2027,2028,2030,2100]){
  for(const [m,d,expected] of [[11,23,null],[11,24,year],[11,25,year],[11,26,null],[11,30,null],[11,31,null],[0,1,null]])assert.equal(H.season(new Date(year,m,d,12)),expected);
  assert.equal(H.season(new Date(year,11,23,23,59,59,999)),null);
  assert.equal(H.season(new Date(year,11,24,0,0,0,0)),year);
  assert.equal(H.season(new Date(year,11,25,23,59,59,999)),year);
  assert.equal(H.season(new Date(year,11,26,0,0,0,0)),null);
 }
 assert.equal(H.season(new Date(NaN)),null);
 assert.equal(H.season(new Date(2025,11,24)),null);
});
test('seasonal badge persists and claims once per year without touching pantry',()=>{
 const values=new Map([['fridge.pantry.v1','["egg"]']]);
 const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
 const s=H.createStore(storage);
 assert.equal(s.claim(new Date(2026,11,23)),false);
 assert.equal(s.claim(new Date(2026,11,24)),true);
 assert.equal(s.claim(new Date(2026,11,25)),false);
 assert.equal(H.createStore(storage).earned(),2026);
 assert.equal(s.state(new Date(2026,11,31)).year,null);
 const again=H.createStore(storage);
 assert.equal(again.claim(new Date(2027,11,23)),false);
 assert.equal(again.claim(new Date(2027,11,24)),true);
 assert.equal(again.claim(new Date(2027,11,25)),false);
 assert.equal(H.createStore(storage).earned(),2027);
 assert.equal(again.claim(new Date(2026,11,25)),false);
 assert.equal(again.state(new Date(2027,11,26)).year,null);
 assert.equal(values.get('fridge.pantry.v1'),'["egg"]');
});
