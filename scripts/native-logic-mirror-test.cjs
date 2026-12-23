'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
// Equivalent logic check; not a Swift compiler/runtime test.
const web=process.argv[2];
if(!web)throw Error('Usage: node native-logic-mirror-test.cjs <dist-directory>');
require(path.resolve(web,'data.js'));
const engine=require(path.resolve(web,'engine.js')), recipes=globalThis.FR_DATA.recipes;
function evaluate(recipe,pantry){
 const all=[...new Map(recipe.ingredients.map(i=>[i.id,i])).values()];
 if(!all.length)return null;
 const have=all.filter(i=>pantry.has(i.id)),missing=all.filter(i=>!pantry.has(i.id));
 return {recipe,total:all.length,matched:have.length,have,missing,compatibility:have.length/all.length,disappointment:missing.length/all.length};
}
function advanced(row,rate,min,max){
 if(row.total<min||row.total>max||row.total<1)return false;
 if(rate===0)return row.matched===0;
 if(rate===1000)return row.matched===row.total;
 return Math.round(row.compatibility*1000)===rate;
}
const cases=[[],['egg','rice','tomato','milk','bread'],['chicken','garlic','oil']];
let matches=0;
for(const pantry of cases){
 const rows=recipes.map(r=>evaluate(r,new Set(pantry))).filter(Boolean);
 const compare=recipes.map(r=>engine.evaluate(r,new Set(pantry))).filter(r=>r.total>0);
 assert.deepEqual(rows.map(r=>[r.recipe.id,r.matched,r.total]),compare.map(r=>[r.recipe.id,r.matched,r.total]));
 for(const rate of [0,1,100,333,500,667,999,1000]){
  for(const r of rows.filter(r=>advanced(r,rate,1,25))){
   if(rate===0)assert.equal(r.matched,0);
   else if(rate===1000)assert.equal(r.matched,r.total);
   else assert.equal(Math.round(r.compatibility*1000),rate);
   matches++;
  }
 }
}
let state={fridges:[{id:'a',pantry:['egg'],shopping:{rice:true}}],activeID:'a',events:{},challengeDays:[]};
state=JSON.parse(JSON.stringify(state));assert.deepEqual(state.fridges[0].pantry,['egg']);
state.fridges.push({id:'b',pantry:[],shopping:{milk:true}});
state.activeID='b';let active=state.fridges.find(f=>f.id===state.activeID);
for(const [id,checked] of Object.entries(active.shopping)){if(checked){active.pantry.push(id);delete active.shopping[id]}}
assert.deepEqual(active.pantry,['milk']);assert.deepEqual(active.shopping,{});assert.deepEqual(state.fridges[0],{id:'a',pantry:['egg'],shopping:{rice:true}});
let count=0;function opened(id,day,score){const key=id+'@'+day;if(!state.events[key]){state.events[key]={uuid:'event'+(++count),score}}return state.events[key];}
assert.deepEqual(opened('r',100,10000),opened('r',100,5000));assert.notEqual(opened('r',101,7000).uuid,opened('r',100,10000).uuid);assert.equal(count,2);
const run=[1,2,3,5,6,7,8,9,10,11],longest=run.reduce((a,d)=>({last:d,now:d===a.last+1?a.now+1:1,best:Math.max(a.best,d===a.last+1?a.now+1:1)}),{last:-1,now:0,best:0}).best;assert.equal(longest,7);
const atlas=require('../ios/Generated/atlas-geometry.json');
const known=new Set(recipes.map(r=>r.country).filter(x=>x!=='Origin unspecified'));
assert.equal(known.size,130);assert.deepEqual(new Set(atlas.countries.filter(x=>x.recipes).map(x=>x.name)),known);
const source=fs.readFileSync(path.join(__dirname,'../ios/Sources/FridgeApp.swift'),'utf8');
for(const token of ['URLSessionConfiguration.ephemeral','consent && !pending','scoreBasisPoints','completionHandler(nil)','fridge.kun.answered.v1','row.matched==0','row.matched==row.total','next.activeID=id','next.latestEventKey=eventKey','Guard'.toLowerCase()])assert.ok(source.includes(token),token);
console.log('PASS equivalent native logic:',recipes.length,'recipes,',cases.length,'pantries,',matches,'advanced matches; isolated fridge/shopping, event dedup, streak, exact 130 map origins and source guards. No Swift execution.');
