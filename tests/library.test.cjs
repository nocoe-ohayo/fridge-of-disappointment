const test = require('node:test');
const assert = require('node:assert/strict');
const {createStore, STORAGE_KEY, HISTORY_LIMIT} = require('../dist/library.js');
function memory(initial) {
  let value = initial ?? null;
  return { getItem(k){ assert.equal(k,STORAGE_KEY);return value; }, setItem(k,v){assert.equal(k,STORAGE_KEY);value=v;} };
}
test('favorites unique, persisted, toggled independently from history',()=>{
  const storage=memory();
  const s=createStore(storage);
  assert.equal(s.toggle('recipe-1'),true);
  assert.equal(s.isFavorite('recipe-1'),true);
  assert.equal(s.toggle('recipe-2'),true);
  assert.deepEqual(s.snapshot(),{favorites:['recipe-2','recipe-1'],history:[]});
  assert.equal(s.toggle('recipe-1'),false);
  assert.equal(createStore(storage).isFavorite('recipe-1'),false);
  assert.equal(createStore(storage).isFavorite('recipe-2'),true);
});
test('actual explicit record creates recent deduplicated browsing order and caps it',()=>{
  const storage=memory(), s=createStore(storage);
  s.record('A');s.record('B');s.record('A');
  assert.deepEqual(s.snapshot().history,['A','B']);
  for(let i=0;i<HISTORY_LIMIT+4;i++)s.record('item-'+i);
  assert.equal(s.snapshot().history.length,HISTORY_LIMIT);
  assert.equal(s.snapshot().history[0],'item-'+(HISTORY_LIMIT+3));
  assert.deepEqual(createStore(storage).snapshot(),s.snapshot());
});
test('clear browsing history leaves favorites unchanged',()=>{
  const storage=memory(),s=createStore(storage);
  s.toggle('kept');s.record('seen');s.clearHistory();
  assert.deepEqual(createStore(storage).snapshot(),{favorites:['kept'],history:[]});
});
test('malformed storage and invalid IDs are safe',()=>{
  for(const bad of [null,'{not json','[]','null','1','"text"']){
    assert.deepEqual(createStore(memory(bad)).snapshot(),{favorites:[],history:[]});
  }
  const s=createStore(memory(JSON.stringify({favorites:['a','a',null,' ',{},'\u0000','b'],history:[1,'b','b','a']})));
  assert.deepEqual(s.snapshot(),{favorites:['a','b'],history:['b','a']});
  for(const invalid of [null,'',' ',{},'\u0000','x'.repeat(513)]){
    assert.equal(s.toggle(invalid),false);assert.equal(s.record(invalid),false);
  }
  assert.deepEqual(s.snapshot(),{favorites:['a','b'],history:['b','a']});
});
test('storage denial stays usable in memory and snapshot cannot mutate the store',()=>{
 const s=createStore({getItem(){throw new Error('denied');},setItem(){throw new Error('quota');}});
 s.toggle('a');s.record('b');
 const snapshot=s.snapshot();snapshot.history.push('fake');
 assert.deepEqual(s.snapshot(),{favorites:['a'],history:['b']});
});
