const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../dist/achievements.js');

function memStorage(seed) {
  let data=seed;
  return {getItem:()=>data??null,setItem:(_,value)=>{data=value}};
}
function row(id,matched=0,total=3,minutes=20,country='China') {
  return {recipe:{id,country,minutes},matched,total,compatibility:matched/total};
}

test('only true evaluated 0%-match rows record achievements',()=>{
  const store=A.createStore(memStorage());
  assert.equal(store.record(row('not-zero',1),'2026-12-20'),false);
  assert.equal(store.record(row('zero-total',0,0),'2026-12-20'),false);
  assert.equal(store.record({...row('fake'),compatibility:.01},'2026-12-20'),false);
  assert.equal(store.record(row('real'),'2026-12-20'),true);
  assert.equal(store.record(row('real'),'2026-12-20'),false);
  assert.equal(store.stats('2026-12-20').uniqueRecipes,1);
  assert.equal(store.stats('2026-12-20').streak,1);
});
test('distinct date streak and dedup, longest streak and future entries',()=>{
  const storage=memStorage();
  const store=A.createStore(storage);
  for(let day=20;day<=26;day++) assert.equal(store.record(row('same'),'2026-12-'+day),true);
  assert.equal(store.record(row('else',0,3,15,'France'),'2026-12-22'),true);
  assert.equal(store.record(row('unspecified',0,3,20,'Origin unspecified'),'2026-12-22'),true);
  assert.equal(store.record(row('future'),'2026-12-31'),true);
  const state=A.createStore(storage).stats('2026-12-26');
  assert.equal(state.uniqueRecipes,3);
  assert.equal(state.distinctEvents,9);
  assert.equal(state.challengeDays,7);
  assert.equal(state.streak,7);
  assert.equal(state.longestStreak,7);
  assert.equal(state.seven,true);
  assert.deepEqual(state.unlockedCountries,['China','France']);
  assert.equal(A.createStore(storage).stats('2026-12-27').streak,7);
  assert.equal(A.createStore(storage).stats('2026-12-28').streak,0);
  assert.equal(A.createStore(storage).stats('2026-12-28').longestStreak,7);
});
test('date handling is leap-safe, validates malformed dates and local calendar day',()=>{
  assert.equal(A.dayNumber('2024-03-01')-A.dayNumber('2024-02-28'),2);
  assert.equal(A.dayNumber('2025-02-29'),null);
  assert.equal(A.dayNumber('2026-11-31'),null);
  assert.equal(A.dayNumber('0020-01-01')-A.dayNumber('0019-12-31'),1);
  assert.equal(A.localDay(new Date(2026,2,8,1,59)),'2026-03-08');
  assert.equal(A.localDay(new Date(2026,2,8,3,1)),'2026-03-08');
  assert.equal(A.localDay('not-date'),null);
  const store=A.createStore(memStorage());
  assert.equal(store.record(row('oops'),'2026-09-31'),false);
});
test('corrupt and denied storage does not crash current-session achievements',()=>{
  const broken=A.createStore(memStorage('not JSON'));
  assert.equal(broken.record(row('one'),'2026-12-20'),true);
  assert.equal(broken.stats('2026-12-20').first,true);
  const denied=A.createStore({getItem(){throw Error('denied')},setItem(){throw Error('denied')}});
  assert.equal(denied.record(row('one'),'2026-12-20'),true);
  assert.equal(denied.stats('2026-12-20').uniqueRecipes,1);
});
test('advanced target uses one decimal with exact endpoint semantics',()=>{
  const all=[row('zero',0,2),row('round-zero',1,3000),row('one-third',1,3),row('all',3,3),row('round-all',2999,3000)];
  assert.deepEqual(A.filterRows(all,{rate:0}).map(x=>x.recipe.id),['zero']);
  assert.deepEqual(A.filterRows(all,{rate:100}).map(x=>x.recipe.id),['all']);
  assert.deepEqual(A.filterRows(all,{rate:33.3}).map(x=>x.recipe.id),['one-third']);
  assert.equal(A.percentText(all[2]),'33.3% (1/3)');
  assert.equal(A.validConstraints({rate:33.33}),false);
  assert.equal(A.validConstraints({rate:100.1}),false);
  assert.equal(A.validConstraints({rate:0,min:5,max:3}),false);
});
test('min-max ingredient filters include edges; cooking time requires source-known value',()=>{
  const all=[row('three',0,3,25),row('five',0,5,35),row('six-unknown',0,6,null),row('four-zero',0,4,0),row('seven',0,7,10),row('eight-str-time',0,8,'15')];
  assert.deepEqual(A.filterRows(all,{rate:0,min:3,max:5,minutes:35}).map(x=>x.recipe.id),['five','three']);
  assert.deepEqual(A.filterRows(all,{rate:0,min:3,max:5}).map(x=>x.recipe.id),['five','four-zero','three']);
  assert.deepEqual(A.filterRows(all,{rate:0,max:8,minutes:15}).map(x=>x.recipe.id),['seven']);
  assert.equal(A.filterRows(all,{rate:0,min:10}).length,0);
});
test('actual catalog test: every result meets exact target and constraints',()=>{
  require('../dist/data.js');
  const engine=require('../dist/engine.js');
  const source=globalThis.FR_DATA.recipes;
  const rows=source.filter(r=>r.country==='Italy'&&r.category==='main'&&r.minutes>0&&r.minutes<=45).map(recipe=>engine.evaluate(recipe,new Set(['egg','rice','salt'])));
  const subset=A.filterRows(rows,{rate:0,min:2,max:20,minutes:30});
  assert.ok(rows.length>0);
  assert.ok(subset.every(r=>r.matched===0&&r.total>=2&&r.total<=20&&r.recipe.minutes<=30));
  const empty=source.map(recipe=>engine.evaluate(recipe,new Set()));
  assert.equal(A.filterRows(empty,{rate:0}).length,source.length);
  assert.equal(A.filterRows(empty,{rate:50}).length,0);
});

test('twenty real achievement milestones preserve old zero-match records and cap progress',()=>{
  const store=A.createStore(memStorage());
  const before=A.achievementCatalog(store.stats('2026-12-24'));
  assert.equal(before.length,20);
  assert.equal(new Set(before.map(x=>x.label)).size,20);
  assert.ok(before.every(x=>!x.unlocked&&x.progress===0));
  for(let day=1;day<=14;day++){
    for(let recipe=1;recipe<=5;recipe++){
      assert.equal(store.record(row('recipe'+recipe,0,2,30,'Origin '+recipe),'2026-12-'+String(day).padStart(2,'0')),true);
      assert.equal(store.record(row('recipe'+recipe,0,2,30,'Origin '+recipe),'2026-12-'+String(day).padStart(2,'0')),false);
    }
  }
  const awards=A.achievementCatalog(store.stats('2026-12-24'));
  assert.equal(awards.filter(x=>x.unlocked).length,8);
  const by=Object.fromEntries(awards.map(x=>[x.label,x]));
  assert.equal(by.achievementRecipe5.progress,5);
  assert.equal(by.achievementRecipe25.progress,5);
  assert.equal(by.achievementRecipe25.unlocked,false);
  assert.equal(by.achievementStreak14.unlocked,true);
  assert.equal(by.achievementDays10.unlocked,true);
  assert.equal(by.achievementOrigin5.unlocked,true);
  assert.equal(by.achievementOrigin20.progress,5);
});
test('all achievement messages resolve in each existing locale and native dictionary',()=>{
  const lookup=require('../dist/extra-strings.js'),langs=require('../dist/i18n.js');
  const list=A.achievementCatalog(A.createStore(memStorage()).stats());
  const keys=['achievementCompletion','achievementLocalNote',...list.flatMap(x=>[x.label,x.criterion])];
  for(const locale of Object.keys(langs.LOCALE_NAMES)){
    for(const key of keys){
      const value=lookup(locale,key);
      assert.ok(typeof value==='string'&&value.trim().length,locale+':'+key);
      assert.equal(langs.DICTIONARIES[locale][key],value);
    }
  }
  assert.equal(lookup('zh-Hans','achievementRecipe5'),'冷启动');
  assert.equal(lookup('zh-Hant','achievementRecipe25'),'缺料大師');
  assert.equal(lookup('fr','achievementRecipe25'),lookup('en','achievementRecipe25'));
});
