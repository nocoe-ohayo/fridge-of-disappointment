const test=require('node:test'),assert=require('node:assert/strict');const {labelInterval}=require('../dist/glass.js');
test('upper label optical intersection is partial, stationary and directional',()=>{
 assert.deepEqual(labelInterval(0,40,0,100),[0,1]);
 assert.deepEqual(labelInterval(0,40,50,100),[.5,1]);
 assert.deepEqual(labelInterval(0,40,-50,100),[0,.5]);
 assert.deepEqual(labelInterval(0,40,120,100),[1,1]);
 assert.deepEqual(labelInterval(0,40,-120,100),[0,0]);
 for(let x=-100;x<=100;x++){const [a,b]=labelInterval(0,40,x,100);assert.ok(a>=0&&b<=1&&a<=b);}
})
