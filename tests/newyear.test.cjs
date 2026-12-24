'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),N=require('../dist/newyear.js');
test('local New Year midnight is annually scheduled and never fires twice',()=>{
 for(const y of [2026,2027,2028,2099]){
  assert.equal(+N.nextOccurrence(new Date(y,11,31,23,59,59)),+new Date(y+1,0,1));
  assert.equal(N.due(new Date(y+1,0,1,0,0,0),y),true);
  assert.equal(N.due(new Date(y+1,0,1,0,0,30),y+1),false);
  assert.equal(N.due(new Date(y+1,0,1,0,1),y),false);
  assert.equal(N.due(new Date(y+1,0,2),y),false);
 }
});
test('localized greetings contain the intended emoji and standard-language fallback',()=>{
 assert.equal(N.copy('zh-Hans-x-ciallo').title,'🎆 新年快乐！🎉');
 assert.equal(N.copy('zh-Hant-x-scoot').title,'🎆 新年快樂！🎉');
 assert.deepEqual(N.copy('ja-x-maid'),N.copy('ja'));// deep comparison follows
});
test('native notification code uses permission-gated local scheduling and no JS interface',()=>{
 const fs=require('node:fs');
 const a=fs.readFileSync('android/src/main/java/org/fridgedisappointment/NewYearReminder.java','utf8');
 const host=fs.readFileSync('android/src/main/java/org/fridgedisappointment/MainActivity.java','utf8');
 const swift=fs.readFileSync('ios/Sources/FridgeModel.swift','utf8');
 assert.match(a,/if\(!enabled\(c\)\|\|!permitted\(c\)\)return/);
 assert.match(a,/setExactAndAllowWhileIdle/);
 assert.match(a,/Calendar\.JANUARY,1,0,0,0/);
 assert.match(a,/getInt\("lastYear",0\)<year/);
 assert.match(host,/new WebMessage\("fridge-newyear-port-v1"/);
 assert.doesNotMatch(host,/addJavascriptInterface/);
 assert.match(swift,/requestAuthorization\(options:\[\.alert,\.sound\]\)/);
 assert.match(swift,/date.month=1;date.day=1;date.hour=0;date.minute=0;date.second=0/);
 assert.match(swift,/UNCalendarNotificationTrigger\(dateMatching:NewYearSchedule.components\(\),repeats:true\)/);
});
