'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('android/src/main/java/org/fridgedisappointment/MainActivity.java','utf8');
const manifest=fs.readFileSync('android/src/main/AndroidManifest.xml','utf8');
const bridge=fs.readFileSync('dist/android-report.js','utf8');
test('Android declares only networking and opt-in holiday alarm permissions; preserves WebView boundary',()=>{
  assert.deepEqual([...manifest.matchAll(/<uses-permission\s+android:name="([^"]+)"/g)].map(m=>m[1]),['android.permission.INTERNET','android.permission.POST_NOTIFICATIONS','android.permission.RECEIVE_BOOT_COMPLETED','android.permission.SCHEDULE_EXACT_ALARM']);
  assert.match(manifest,/<receiver android:name="\.NewYearReminder" android:exported="false"/);
  assert.match(manifest,/android:usesCleartextTraffic="false"/);
  assert.match(manifest,/android:allowBackup="false"/);
  for(const setting of ['AllowFileAccess','AllowContentAccess','AllowFileAccessFromFileURLs','AllowUniversalAccessFromFileURLs'])
    assert.ok(source.includes('set'+setting+'(false)'));
  assert.ok(source.includes('MIXED_CONTENT_NEVER_ALLOW'));
  assert.ok(!source.includes('addJavascriptInterface'));
  assert.ok(source.includes('https://appassets.androidplatform.net'));
  assert.ok(source.includes('web.loadUrl(APP_URL)'));
  assert.ok(source.includes('shouldInterceptRequest'));
  assert.ok(source.includes('missingAsset()'));
  assert.ok(source.includes('getAssets().open(file)'));
  assert.ok(source.includes('allowedFeedback(u)'));
  assert.ok(source.includes('ACTION_CREATE_DOCUMENT'));
  assert.ok(source.includes('new WebMessage("fridge-report-port-v1"'));
  assert.ok(source.includes('Uri.parse(ASSET_ORIGIN)'));
  assert.ok(source.includes('web.clearHistory()'));
});
test('migration references exact old URL and all established keys, writes only absent entries',()=>{
  assert.ok(source.includes('file:///android_asset/index.html'));
  for(const key of ['fridge.pantry.v1','fridge.locale','fridge.theme','fridge.kun','fridge.kunPromptSeen','fridge.stores.v1','fridge.library.v1','fridge.challenge-achievements.v1','fridge.globalEvents.v1','fridge.globalServer.v1'])
    assert.ok(source.includes("'"+key+"'"));
  assert.ok(source.includes('localStorage.getItem(k)===null'));
  assert.ok(source.includes('JSONObject.quote(migrationData)'));
  assert.ok(source.includes('putBoolean(MIGRATED,true).commit()'));
  assert.ok(!source.includes('localStorage.clear'));
});
test('PNG report bridge disabled outside Android virtual origin; sends only explicit bounded PNG after handshake',()=>{
  function run(origin){
    const listeners={};const context={location:{origin},addEventListener:(name,fn)=>{listeners[name]=fn;}};
    vm.runInNewContext(bridge,context);
    return {context,listeners};
  }
  for(const origin of ['https://example.org','null','file://'])assert.equal(run(origin).context.FridgeAndroidReport,undefined);
  const {context,listeners}=run('https://appassets.androidplatform.net');
  assert.equal(context.FridgeAndroidReport.save('data:image/png;base64,abc='),false);
  const messages=[];let closed=0;
  const port={postMessage:m=>messages.push(m),close:()=>{closed++;}};
  listeners.message({data:'fridge-report-port-v1',ports:[port]});
  assert.equal(context.FridgeAndroidReport.save('data:image/png;base64,abc='),true);
  assert.deepEqual(messages,['abc=']);
  assert.equal(context.FridgeAndroidReport.save('data:text/plain;base64,abc='),false);
  assert.equal(context.FridgeAndroidReport.save('data:image/png;base64,'+'x'.repeat(11184813)),false);
  listeners.message({data:'fridge-report-port-v1',ports:[port]});
  assert.equal(closed,1);
});
