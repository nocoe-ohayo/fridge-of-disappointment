const {test}=require('node:test');
const assert=require('node:assert/strict');
const {traceLensSample,advanceElastic}=require('../dist/glass.js');
test('optical center and field exterior remain neutral',()=>{
  assert.deepEqual(traceLensSample(.5,.5,2),[.5,.5,0]);
  assert.deepEqual(traceLensSample(0,0,2),[.5,.5,0]);
});
test('convex ray offsets point inward and are symmetric',()=>{
  const left=traceLensSample(.10,.5,2),right=traceLensSample(.90,.5,2);
  assert.ok(left[0]>.5 && right[0]<.5);
  assert.ok(Math.abs(left[0]+right[0]-1)<1e-9);
  const top=traceLensSample(.5,.10,2),bottom=traceLensSample(.5,.90,2);
  assert.ok(top[1]>.5 && bottom[1]<.5);
  assert.ok(Math.abs(top[1]+bottom[1]-1)<1e-9);
});
test('dispersion and reflection coefficients remain bounded',()=>{
  const a=traceLensSample(.10,.5,2,1.445),b=traceLensSample(.10,.5,2,1.475);
  assert.notEqual(a[0],b[0]);
  for(const v of [a,b]) assert.ok(v.every(x=>x>=0 && x<=1));
  assert.ok(a[2]>=0 && a[2]<=.2);
});

test('radial sampling remains monotone across a capsule, preventing folds',()=>{
  let previous=-Infinity;
  for(let k=0;k<=100;k++){
    const v=.5+k*.5/100, sample=traceLensSample(.5,v,2);
    const sampledV=v+(sample[1]-.5)*.36*2;
    assert.ok(sampledV>=previous-1e-9);
    previous=sampledV;
  }
});

test('jelly spring converges with a bounded rebound',()=>{
  let value=1,velocity=0,peak=1;
  for(let k=0;k<100;k++) { [value,velocity]=advanceElastic(value,velocity,1.35,1/60); peak=Math.max(peak,value); }
  assert.ok(peak>1.35 && peak<1.5);
  for(let k=0;k<100;k++) [value,velocity]=advanceElastic(value,velocity,1,1/60);
  assert.ok(Math.abs(value-1)<.001);
});
