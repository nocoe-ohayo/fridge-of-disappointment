'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const lookup = require('../dist/feature-strings.js');
const source = require('../dist/i18n.js');
const table = require('../translation/feature-strings.json'), coverage = require('../translation/feature-coverage.json');
const expected = {
 dailyChallenge:'Today’s impossible recipe', randomChallenge:'Random challenge',
 challengeNone:'No recipe currently has a 0% match. Change your ingredients or filters and try again.',
 shareReport:'Disappointment report', copyReport:'Copy report', saveReport:'Save report image', copied:'Copied',
 feedback:'Feedback', feedbackTitle:'Send feedback', feedbackPlaceholder:'Describe the issue or share an idea.',
 feedbackDiagnostics:'Include app version and selected language',
 feedbackPrivacy:'Nothing is sent automatically. GitHub issues are public; do not include personal information.',
 copyFeedback:'Copy feedback', openIssues:'Open GitHub Issues', reportIngredients:'Ingredients in your pantry', closeReport:'Close'
};
test('new English keys match the requested copy exactly',()=>{
 assert.deepEqual(table.en,expected);
});
test('all actual interface locale IDs have the same 16 new keys, and no empty value',()=>{
 assert.deepEqual(Object.keys(table).sort(), Object.keys(source.LOCALE_NAMES).sort());
 for(const [locale,row] of Object.entries(table)){
  assert.deepEqual(Object.keys(row).sort(),Object.keys(expected).sort(),locale);
  for(const key of Object.keys(expected)){assert.ok(row[key].length,locale+':'+key);assert.equal(lookup(locale,key),row[key]);}
 }
});
test('old and prototype keys fall through, unknown locale receives English',()=>{
 for(const key of ['search','toString','__proto__','constructor','not-a-key'])assert.equal(lookup('en',key),undefined);
 assert.equal(lookup('no-such-locale','copyReport'),expected.copyReport);
});
test('fallbacks and symbolic transformations are traceable; privacy remains readable',()=>{
 assert.equal(coverage.direct.length+coverage.styled.length+coverage.symbolic.length+Object.keys(coverage.fallback).length,120);
 for(const [locale,base] of Object.entries(coverage.fallback))assert.deepEqual(table[locale],table[base]);
 for(const locale of coverage.symbolic)assert.equal(table[locale].feedbackPrivacy,locale==='zh-Hans-x-mars'?table['zh-Hans'].feedbackPrivacy:expected.feedbackPrivacy);
 assert.equal(lookup('en-x-upside','dailyChallenge'),source.upsideDown(expected.dailyChallenge));
 assert.equal(lookup('en-x-binary','copyFeedback'),source.binaryText(expected.copyFeedback));
});
