const {test}=require('node:test');
const assert=require('node:assert/strict');
const engine=require('../dist/engine.js');
const challenge=require('../dist/challenges.js');
const recipes=[
  {id:'a',country:'A',category:'Dinner',minutes:15,ingredients:[{id:'egg'},{id:'flour'}]},
  {id:'b',country:'B',category:'Dinner',minutes:45,ingredients:[{id:'pea'}]},
  {id:'c',country:'B',category:'Lunch',minutes:10,ingredients:[{id:'milk'}]},
  {id:'d',country:'B',category:'Dinner',minutes:0,ingredients:[{id:'salt'}]}
];
test('explicit empty pantry challenges are genuine zero matches; ordinary rank unchanged',()=>{
 const rows=engine.challengeRows(recipes,[],{});
 assert.equal(rows.length,4);assert.ok(rows.every(r=>r.total>0&&r.compatibility===0&&r.disappointment===1));assert.deepEqual(engine.rankRecipes(recipes,[]),[]);
});
test('filters and unavailable ingredients are respected, tie order stable',()=>{
 const rows=engine.challengeRows(recipes,['pea'],{country:'B',category:'Dinner',maxMinutes:60});
 assert.deepEqual(rows,[]);
 const ok=engine.challengeRows(recipes,['egg'],{country:'B',maxMinutes:60});
 assert.deepEqual(ok.map(r=>r.recipe.id),['b','c']);
});
test('daily challenge stable per local date and moves on next day',()=>{
 const rows=engine.challengeRows(recipes,['egg']);
 const a=challenge.daily(rows,'2026-12-23'),b=challenge.daily([...rows].reverse(),'2026-12-23');
 assert.equal(a.recipe.id,b.recipe.id);assert.notEqual(a.recipe.id,challenge.daily(rows,'2026-12-24').recipe.id);
});
test('random challenge avoids immediate repeat and never returns partial match',()=>{
 const all=recipes.map(r=>engine.evaluate(r,['egg']));
 const first=challenge.random(all,null,()=>0);
 const second=challenge.random(all,first.recipe.id,()=>0);
 assert.notEqual(first.recipe.id,second.recipe.id);assert.equal(second.compatibility,0);
 assert.equal(challenge.random([all[0]],null),null);
});
test('empty eligible set is honest',()=>{
 assert.equal(challenge.daily([],'2026-12-23'),null);
 assert.equal(challenge.random([],null),null);
});
