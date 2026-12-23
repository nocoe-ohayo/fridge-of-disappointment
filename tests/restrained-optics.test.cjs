const test=require('node:test'),assert=require('node:assert/strict');
const {dockOpticalProfile,DOCK_OPTICS}=require('../dist/glass.js');
test('refraction and spectral separation stay restrained on all dock sizes',()=>{
  for(const half of [15,25,35,60,120])for(let i=0;i<=110;i++){
    const {bend,spread}=dockOpticalProfile(i/100,half);
    assert.ok(bend>=0&&bend<=3.2);assert.ok(spread>=0&&spread<=.65);
  }
  assert.equal(DOCK_OPTICS.spectralMix,.5);
});
