const test=require('node:test'),assert=require('node:assert/strict');
const {labelCoverage}=require('../dist/glass.js');
test('text tint is continuous over lens crossing and never overshoots',()=>{
  assert.equal(labelCoverage(0,30,100,100),0);
  assert.equal(labelCoverage(0,30,0,100),1);
  assert.equal(labelCoverage(0,30,50,100),.5);
  let prev=labelCoverage(0,30,65,100);
  for(let x=65;x>=35;x-=.25){
    const next=labelCoverage(0,30,x,100);
    assert.ok(next>=prev-1e-9&&next<=1&&next>=0);
    assert.ok(next-prev<.02);prev=next;
  }
});
