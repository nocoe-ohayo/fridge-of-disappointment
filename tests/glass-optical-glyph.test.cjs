const test=require('node:test'),assert=require('node:assert/strict');
const {glyphOptics}=require('../dist/glass.js');
test('neutral outside and centered tint without duplication',()=>{
 assert.deepEqual(glyphOptics(250,100,0,0,120,52),{x:0,y:0,scale:1,tint:0,dispersion:0,edge:0});
 const c=glyphOptics(0,0,0,0,120,52);assert.equal(c.tint,1);assert.equal(c.x,0);assert.equal(c.y,0);assert.equal(c.dispersion,0);
});
test('both rims use symmetric bounded dispersion and opposite displacement',()=>{
 const a=glyphOptics(51,0,0,0,120,52),b=glyphOptics(-51,0,0,0,120,52);
 assert.ok(a.edge>0&&a.dispersion>0);assert.ok(Math.abs(a.x+b.x)<1e-8);
 assert.ok(a.dispersion<=2&&Math.abs(a.x)<=4.2&&a.tint<=1);
});
