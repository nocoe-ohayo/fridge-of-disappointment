const test=require('node:test'),assert=require('node:assert/strict');const {segmentRayShift,segmentRimLight}=require('../dist/glass.js');
test('upper lens only refracts pixels horizontally at the capsule lip, with a small bounded shift',()=>{
 assert.equal(segmentRayShift(0,0,0,0,200,44),0);
 assert.equal(segmentRayShift(150,0,0,0,200,44),0);
 const left=segmentRayShift(-95,0,0,0,200,44),right=segmentRayShift(95,0,0,0,200,44);
 assert.ok(Math.abs(left)>0&&Math.abs(left)<=1.15);assert.ok(Math.abs(left+right)<1e-9);
});
test('reflection follows surface normals and changes with the moving light',()=>{
 assert.ok(segmentRimLight(0,-1,.5,0).glint>segmentRimLight(0,1,.5,0).glint);
 assert.notEqual(segmentRimLight(-.7,-.7,0,0).glint,segmentRimLight(-.7,-.7,1,0).glint);
});
