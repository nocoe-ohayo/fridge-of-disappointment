const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const atlas=require('../dist/atlas.js'),geo=require('../data/atlas-geometry.json');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'../dist/data.js'),'utf8').replace(/^globalThis\.FR_DATA\s*=\s*/, '').trim().replace(/;$/,''));
const grouped=atlas.groupRecipes(data.recipes);
assert.equal(data.recipes.length,3332);
assert.equal(grouped.size,131);
assert.equal(grouped.get('Origin unspecified').length,2054);
assert.equal(grouped.get('Poland').length,420);
assert.equal(grouped.get('Italy').length,65);
const eligible=[...grouped.keys()].filter(k=>k!=='Origin unspecified').sort();
const mapped=geo.countries.filter(c=>c.recipes).map(c=>c.name).sort();
assert.deepEqual(mapped,eligible);
assert.equal(new Set(mapped).size,130);
assert.equal(geo.countries.filter(c=>c.name==='Korea').length,1);
assert.equal(geo.countries.find(c=>c.name==='Korea').code,'KOR+PRK');
assert(geo.countries.find(c=>c.name==='Korea').sourceGroup);
assert(!geo.countries.some(c=>c.name==='Origin unspecified'));
assert.equal(geo.countries.length,241);
for(const c of geo.countries){
  assert(c.rings.length);
  assert(c.rings.every(r=>r.length>=3&&r.every(([x,y])=>x>=0&&x<=960&&y>=0&&y<=480)));
  assert(atlas.geometryPath(c).startsWith('M'));
}
const sample=[{ingredients:[{id:'a'},{id:'b'},{id:'b'}]},{ingredients:[{id:'a'}]},{ingredients:[{id:'z'}]}];
assert.deepEqual(atlas.personalMissing(sample,new Set(['a'])),{mean:0.5,sample:3});
assert.deepEqual(atlas.personalMissing(sample,new Set()),{mean:1,sample:3});
assert.equal(atlas.personalMissing([],new Set()),null);
let across=0;
for(const c of geo.countries)for(const ring of c.rings)for(let i=0;i<ring.length;i++){
  if(Math.abs(ring[i][0]-ring[(i+1)%ring.length][0])>480)across++;
}
console.log(JSON.stringify({recipes:data.recipes.length,origins:eligible.length,unlabeled:grouped.get('Origin unspecified').length,geometry:geo.countries.length, mapped,mappedCount:mapped.length,totalRingCount:geo.countries.reduce((n,c)=>n+c.rings.length,0), acrossAntimeridianLargeSegments:across, tests:'all passed'},null,2));
