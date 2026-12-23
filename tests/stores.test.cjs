'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createStore,displayName,STORAGE_KEY,LEGACY_KEY}=require('../dist/stores.js');
const VALID=new Set(['egg','milk','rice','bread','tomato']);
const memory=(values={})=>{
  const map=new Map(Object.entries(values));
  return {getItem:key=>map.has(key)?map.get(key):null,setItem:(key,value)=>map.set(key,String(value)),map};
};

test('migrates legacy pantry once and deduplicates canonical IDs',()=>{
  const storage=memory({[LEGACY_KEY]:'["egg","milk","egg","unknown"]'});
  const a=createStore(storage);
  assert.deepEqual(a.init(undefined,VALID),{id:'default',name:'',ingredients:['egg','milk'],shopping:[]});
  assert.equal(displayName(a.active(),key=>key==='fridgeDefault'?'My fridge':key),'My fridge');
  a.saveActive(['rice','rice']);
  assert.deepEqual(a.init(['bread'],VALID).ingredients,['rice']);
  const b=createStore(storage);
  assert.deepEqual(b.init(['bread','milk'],VALID).ingredients,['rice']);
  assert.equal(storage.getItem(LEGACY_KEY),'["egg","milk","egg","unknown"]');
});

test('fridges isolate pantry and shopping, preserving active selection on reload',()=>{
  const storage=memory(),a=createStore(storage);
  a.init(['egg'],VALID);
  a.addMissing(['milk']);
  const second=a.create('  宿舍冰箱  ');
  assert.equal(second.name,'宿舍冰箱');
  assert.notEqual(second.id,'default');
  assert.deepEqual(a.active().ingredients,[]);
  assert.deepEqual(a.active().shopping,[]);
  a.saveActive(['bread','tomato']);
  a.addMissing(['rice']);
  a.check('rice');
  a.switchTo('default');
  assert.deepEqual(a.active().ingredients,['egg']);
  assert.deepEqual(a.active().shopping,[{id:'milk',checked:false}]);
  a.switchTo(second.id);
  const b=createStore(storage);b.init(['milk'],VALID);
  assert.equal(b.active().id,second.id);
  assert.deepEqual(b.active().ingredients,['bread','tomato']);
  assert.deepEqual(b.active().shopping,[{id:'rice',checked:true}]);
  b.switchTo('default');
  assert.deepEqual(b.active().ingredients,['egg']);
  assert.deepEqual(b.active().shopping,[{id:'milk',checked:false}]);
});

test('shopping only adds missing ingredients and transfer requires checked rows',()=>{
  const a=createStore(memory());a.init(['egg'],VALID);
  assert.equal(a.addMissing(['egg','milk','unknown','rice','milk']),2);
  assert.equal(a.addMissing(['milk','bread','bread']),1);
  assert.deepEqual(a.transferChecked(),['egg']);
  assert.deepEqual(a.active().shopping.map(row=>row.id),['milk','rice','bread']);
  assert.equal(a.check('milk'),true);
  assert.equal(a.check('rice'),true);
  assert.equal(a.uncheck('milk'),true);
  assert.equal(a.check('unknown'),false);
  assert.deepEqual(a.transferChecked(),['egg','rice']);
  assert.deepEqual(a.active().shopping,[{id:'milk',checked:false},{id:'bread',checked:false}]);
  assert.equal(a.check('bread'),true);
  assert.equal(a.clearPurchased(),1);
  assert.deepEqual(a.active().ingredients,['egg','rice']);
  assert.deepEqual(a.active().shopping,[{id:'milk',checked:false}]);
});

test('rename/remove never leaves zero fridges; snapshots cannot mutate state',()=>{
  const a=createStore(memory());a.init(['egg'],VALID);
  assert.equal(a.remove('default'),false);
  assert.equal(a.create('   '),null);
  const fridge=a.create('Home');
  const copy=a.active();copy.ingredients.push('bread');copy.name='bad';
  assert.deepEqual(a.active().ingredients,[]);
  assert.equal(a.active().name,'Home');
  assert.equal(a.rename(fridge.id,'Kitchen').name,'Kitchen');
  assert.equal(a.rename(fridge.id,' '),null);
  assert.equal(a.remove(fridge.id),true);
  assert.equal(a.active().id,'default');
  assert.deepEqual(a.active().ingredients,['egg']);
  assert.equal(a.remove('default'),false);
  assert.equal(a.remove('not-found'),false);
  assert.equal(a.switchTo('unknown'),null);
});

test('corrupt store migrates readable legacy instead of losing inventory',()=>{
  for(const corrupt of ['not-json','{}','{"schema":1,"fridges":[null]}','{"schema":1,"activeId":"x","fridges":[{"id":"x","name":"","ingredients":[]}]}']){
    const storage=memory({[STORAGE_KEY]:corrupt,[LEGACY_KEY]:'["milk","tomato"]'});
    const a=createStore(storage);
    assert.deepEqual(a.init(undefined,VALID).ingredients,['milk','tomato']);
    assert.deepEqual(a.list().map(x=>x.id),['default']);
  }
});

test('salvages valid fridge rows from malformed store including duplicate shopping records',()=>{
  const storage=memory({[STORAGE_KEY]:JSON.stringify({schema:1,activeId:'unknown',fridges:[
    null,{id:'default',name:'',ingredients:['milk','milk','unknown'],shopping:[
      null,{id:'rice',checked:false},{id:'rice',checked:true},{id:'milk',checked:1},{id:'unknown',checked:true}
    ]},{id:'default',name:'Duplicate',ingredients:['bread'],shopping:[]},
    {id:'named',name:'Dorm',ingredients:['tomato'],shopping:[]}
  ]})});
  const a=createStore(storage);
  assert.deepEqual(a.init(['egg'],VALID),{id:'default',name:'',ingredients:['milk'],shopping:[{id:'rice',checked:true},{id:'milk',checked:false}]});
  assert.equal(a.list().length,2);
  assert.equal(a.switchTo('named').name,'Dorm');
});

test('blocked local storage maintains safe in-memory session',()=>{
  const storage={getItem(){throw Error('denied');},setItem(){throw Error('denied');}};
  const a=createStore(storage);a.init(['egg'],VALID);a.create('New');a.addMissing(['milk']);
  assert.equal(a.check('milk'),true);assert.deepEqual(a.transferChecked(),['milk']);
  a.switchTo('default');assert.deepEqual(a.active().ingredients,['egg']);
});

// A lightweight semantic DOM harness exercises actual module event handlers,
// independent of browser tooling or third-party packages.
class Node {
  constructor(tag,text='',name=''){
    this.tagName=tag.toUpperCase();this.textContent=text;this.className=name;
    this.children=[];this.dataset={};this.attributes={};this.listeners={};this.disabled=false;
    this.checked=false;this.value='';
    this.classList={toggle:(cls,on)=>{if(on)this.className+=' '+cls;else this.className=this.className.split(' ').filter(x=>x!==cls).join(' ');}};
  }
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=items;}
  setAttribute(k,v){this.attributes[k]=String(v);}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
  fire(type){for(const fn of this.listeners[type]||[])fn({preventDefault(){}});}
  focus(){this.focused=true;}
  get firstElementChild(){return this.children[0]||null;}
  all(predicate){return [...(predicate(this)?[this]:[]),...this.children.flatMap(child=>child.all(predicate))];}
  querySelector(selector){return this.all(node=>selector==='input'?node.tagName==='INPUT':selector==='[data-active-fridge="true"]'?node.dataset.activeFridge==='true':false)[0]||null;}
}
const setupUI=store=>{
  let body=null,updates=[];
  const ctx={navigate:title=>{body=new Node('main',title);return body;},t:(key,args)=>key==='items'?String(args.n)+' items':key,
    el:(tag,text='',cls='')=>new Node(tag,text,cls),
    button:(label,cls,action)=>{const node=new Node('button',label,cls);node.addEventListener('click',action);return node;},
    ingredientName:id=>id.toUpperCase(),onPantryChange:ids=>updates.push([...ids]),pantry:()=>new Set(store.active().ingredients)};
  const ui=require('../dist/stores.js').makeUI(store);
  const findText=text=>body.all(node=>node.tagName==='BUTTON'&&node.textContent===text)[0];
  return {ctx,ui,body:()=>body,findText,updates};
};
test('fridge management UI requires explicit create form and confirmation',()=>{
  const a=createStore(memory());a.init(['egg'],VALID);
  const {ctx,ui,body,findText,updates}=setupUI(a);ui.openFridges(ctx);
  assert.equal(findText('deleteFridge'),undefined);
  findText('newFridge').fire('click');
  const form=body().all(n=>n.tagName==='FORM')[0],input=form.querySelector('input');
  assert.equal(findText('createFridge').disabled,true);
  input.value='Second';input.fire('input');assert.equal(findText('createFridge').disabled,false);
  form.fire('submit');assert.equal(a.active().name,'Second');assert.deepEqual(updates.at(-1),[]);
  assert.equal(a.list().length,2);
  const pickDefault=body().all(n=>n.dataset.fridgeId==='default')[0];pickDefault.fire('click');
  assert.equal(a.active().id,'default');assert.deepEqual(updates.at(-1),['egg']);
  const deleteSecond=body().all(n=>n.tagName==='BUTTON'&&n.attributes['aria-label']==='deleteFridge: Second')[0];
  deleteSecond.fire('click');
  assert.equal(a.list().length,2);
  findText('cancelAction').fire('click');assert.equal(a.list().length,2);
  body().all(n=>n.tagName==='BUTTON'&&n.attributes['aria-label']==='deleteFridge: Second')[0].fire('click');
  findText('deleteFridge').fire('click');assert.equal(a.list().length,1);
  assert.deepEqual(a.active().ingredients,['egg']);
});

test('shopping UI enables actions only after checking and transfers checked row',()=>{
  const a=createStore(memory());a.init(['egg'],VALID);a.addMissing(['milk','rice']);
  const {ctx,ui,body,findText,updates}=setupUI(a);ui.openShopping(ctx);
  assert.equal(findText('movePurchased').disabled,true);
  const milk=body().all(n=>n.dataset.shoppingId==='milk')[0].querySelector('input');
  milk.checked=true;milk.fire('change');
  assert.equal(findText('movePurchased').disabled,false);
  findText('movePurchased').fire('click');assert.deepEqual(updates.at(-1),['egg','milk']);
  assert.deepEqual(a.active().shopping,[{id:'rice',checked:false}]);
  assert.equal(findText('movePurchased').disabled,true);
});
