const {test}=require('node:test');
const assert=require('node:assert/strict');
const c=require('../dist/content-localization.js');
const {LOCALE_NAMES}=require('../dist/i18n.js');
const e=require('../dist/engine.js');
const sample={schemaVersion:1,locale:'zh-Hans',sourceSha256:'test',entries:{Egg:'鸡蛋',Rice:'白米饭','Boil for 10 minutes.':'煮沸10分钟。'}};
test('all supported UI locale IDs have a content behavior',()=>{
  assert.deepEqual(Object.keys(c.mapping),Object.keys(LOCALE_NAMES));
  for(const locale of Object.keys(c.mapping)){
    const result=c.localize('Egg 10 g',locale);
    assert.equal(result.original,'Egg 10 g');
    assert.ok(result.display.length>0);
    assert.ok(['source','translation','style','approximate','symbolic','unsupported'].includes(result.mode));
    if(locale!=='en')assert.ok(c.status(locale));
  }
});
test('translated source lookup preserves exact source and original fallback',()=>{
  assert.deepEqual(c.localize('Egg','zh-Hans','name',{pack:sample,kun:true}).display,'坤蛋');
  assert.equal(c.localize('Boil for 10 minutes.','zh-Hans','step',{pack:sample,kun:true}).display,'煮沸10分钟。');
  assert.equal(c.localize('unknown','zh-Hans','step',{pack:sample}).fallback,true);
  assert.equal(c.localize('constructor','zh-Hans','name',{pack:sample}).display,'constructor');
});
test('style mode uses authored phrases, guards negation, and never adds universal suffixes; symbolic steps are blocked',()=>{
  assert.equal(c.localize('Egg','en-x-maid').display,'Egg');
  const stylePack={entries:{Egg:'Eggy, if you please!'}};
  assert.equal(c.localize('Egg','en-x-maid','name',{stylePack}).display,'Eggy, if you please!');
  assert.equal(c.localize('Add the egg and stir.','en-x-maid','step').display,'Kindly add the egg and please stir.');
  assert.equal(c.localize('Do not boil for 10 minutes.','en-x-maid','step').display,'Do not boil for 10 minutes.');
  assert.equal(c.localize('Boil for 10 minutes.','en-x-maid','step').display,'Boil for 10 minutes.');
  assert.equal(c.localize('200 g','en-x-morse','measurement').display,'200 g');
  assert.equal(c.localize('Cook 5 minutes','zxx-x-silent','step').blocked,true);
  assert.equal(c.localize('Egg','en-x-binary').display,'01000101 01100111 01100111');
  assert.equal(c.localize('Egg','en-x-base64').display,'RWdn');
  assert.equal(c.localize('Egg','en-x-hex').display,'45 67 67');
});
test('localized search retains source IDs, and ambiguous translations do not auto-select',()=>{
  const items=[{id:'egg',name:'Egg',aliases:[],count:2},{id:'rice',name:'Rice',aliases:[],count:1},{id:'yolk',name:'Yolk',aliases:[],count:1}];
  const source=e.buildCatalog(items);
  const names=item=>[item.id==='yolk'?'鸡蛋':c.localize(item.name,'zh-Hans','name',{pack:sample}).display];
  assert.equal(c.exactLocalized(items,'egg',names,source.exact),'egg');
  assert.equal(c.exactLocalized(items,'鸡蛋',names,source.exact),null);
  assert.equal(c.exactLocalized(items,'白米饭',names,source.exact),'rice');
  assert.deepEqual(c.searchLocalized(items,'鸡蛋',10,names,source.search).map(i=>i.id),['egg','yolk']);
});
