'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const H=require('../dist/holiday.js');
test('Christmas turkey is visible only during the local 2026 December 24–30 event',()=>{
 for(const [m,d,year] of [[11,23,null],[11,24,2026],[11,25,2026],[11,26,2026],[11,30,2026],[11,31,null],[0,1,null]])assert.equal(H.season(new Date(2026,m,d,12)),year);
 assert.equal(H.season(new Date(NaN)),null);assert.equal(H.season(new Date(2027,11,24)),null);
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
 assert.equal(H.createStore(storage).claim(new Date(2027,11,24)),false);
 assert.equal(values.get('fridge.pantry.v1'),'["egg"]');
});
