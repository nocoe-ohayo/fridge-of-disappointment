const {test}=require('node:test'), assert=require('node:assert/strict');
const {reviewApproved,inspectReleaseCoverage}=require('../scripts/prepare-content-locales.cjs');
test('reviewed status requires explicit independent human approval and no review flag',()=>{
  assert.equal(reviewApproved({productionApproved:true}),false);
  assert.equal(reviewApproved({productionApproved:true,humanReviewed:false}),false);
  assert.equal(reviewApproved({productionApproved:true,humanReviewed:true,reviewRequired:true}),false);
  assert.equal(reviewApproved({productionApproved:true,humanReviewed:true,reviewRequired:false}),true);
});
test('production coverage includes the base and authored style pack, never silent fallback',()=>{
  const config={locales:{en:{base:'en'},ja:{base:'ja'},'ja-style':{base:'ja',stylePack:'ja-style'}}};
  let result=inspectReleaseCoverage(config,{ja:{entries:100,metadata:{productionApproved:true,humanReviewed:true}}},100);
  assert.deepEqual(result,{missing:['ja-style'],incomplete:[]});
  result=inspectReleaseCoverage(config,{ja:{entries:100,metadata:{productionApproved:true,humanReviewed:true}},'ja-style':{entries:99,metadata:{productionApproved:true,humanReviewed:true}}},100);
  assert.deepEqual(result,{missing:[],incomplete:['ja-style']});
});
