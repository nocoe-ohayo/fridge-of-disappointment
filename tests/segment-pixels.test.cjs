const test=require('node:test'),assert=require('node:assert/strict');const {segmentPixelProfile,SEGMENT_PIXELS}=require('../dist/glass.js');
test('upper glyph lens remains sub-word and bounded',()=>{
 for(const half of [20,30,50,100])for(let i=0;i<=105;i++){
  const p=segmentPixelProfile(i/100,half);assert.ok(p.bend>=0&&p.bend<=2.2);assert.ok(p.spread>=0&&p.spread<=1);
 }
 assert.ok(SEGMENT_PIXELS.spectralMix<=.6);
});
