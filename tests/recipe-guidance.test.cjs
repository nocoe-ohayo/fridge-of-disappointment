const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('../dist/recipe-guidance');
test('all five user-selected video platforms receive only the dish name and cooking query',()=>{
  const recipe={id:'sample',name:'Foo & bar/乌冬',ingredients:[]};
  const links=G.videoLinks(recipe);
  assert.deepEqual(links.map(x=>x.name),['YouTube','TikTok','抖音','blibli','Google']);
  assert.ok(links.every(x=>G.externalGuidanceAllowed(x.url)));
  assert.deepEqual(links.map(x=>x.icon),['youtube','tiktok','douyin','bilibili','google']);
  for(const x of links) assert.ok(require('node:fs').existsSync('dist/brand-'+x.icon+'.svg'));
  assert.match(links[0].url,/%26/);
  assert.equal(new URL(links[0].url).searchParams.get('search_query'),recipe.name+' recipe cooking tutorial');
  assert.equal(new URL(links[4].url).searchParams.get('tbm'),'vid');
});
test('external allowlist rejects hostile origins, unapproved paths and extra query keys',()=>{
  for(const u of [
    'http://www.youtube.com/results?search_query=x','https://www.youtube.com.evil.com/results?search_query=x',
    'https://www.youtube.com/results?search_query=x&redirect=https://evil.com',
    'https://user@www.youtube.com/results?search_query=x','https://www.google.com/search?q=x',
    'https://www.google.com/search?tbm=vid&q=x#fragment',
    'https://www.douyin.com/profile/foo','https://www.tiktok.com/search?q=x&q=y',
    'https://www.youtube.com/watch?v=not-curated','https://evil.example' ]) assert.equal(G.externalGuidanceAllowed(u),false,u);
  assert.equal(G.externalGuidanceAllowed(G.curatedVideo({id:'bigos'}).url),true);
  assert.ok(G.SOURCES.every(G.externalGuidanceAllowed));
});
test('safety checks flag possible allergens and explicit temperature conditions, never guarantee absence',()=>{
 const r={name:'test',ingredients:[{id:'chicken',name:'Chicken'},{id:'egg',name:'Eggs'},{id:'sesame',name:'Sesame seeds'}]};
 const f=G.foodFlags(r),en=G.guidanceFor(r),zh=G.guidanceFor(r,'zh-Hans');
 assert.deepEqual(f.allergens,['egg','sesame']);
 assert.equal(f.poultry,true);assert.match(en.safetyNotes.join(' '),/74°C/);assert.match(zh.safetyNotes.join(' '),/74°C/);
 const no=G.guidanceFor({name:'no',ingredients:[{id:'water',name:'Water'}]});
 assert.match(no.allergyText,/keyword check/);assert.match(no.safetyNotes.join(' '),/not an allergy assessment/);
});
