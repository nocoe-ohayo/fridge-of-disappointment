// Source-local report layout regression: no browser, no real user data, no network.
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const app=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8');
const reportSource=app.slice(app.indexOf('function reportValues(row)'),app.indexOf('async function copyLocalText'));
const labels={recipe:'Recipe',shareReport:'Disappointment report',matched:'Matched',missing:'Missing',
  required:'Required',reportIngredients:'Ingredients in your pantry',none:'None'};
function harness({rtl=false,translation={},inventory=['egg','rice']}={}){
  const draws=[];
  const ctx={
    measureText(t){return{width:Array.from(t).length*(Number(this.font?.match(/ (\d+)px/)?.[1])||20)*.54};},
    fillText(t,x,y,w){draws.push({type:'text',t,x,y,w,ink:this.fillStyle,align:this.textAlign});},
    fillRect(x,y,w,h){draws.push({type:'rect',x,y,w,h,ink:this.fillStyle});},
    strokeRect(){},save(){},restore(){},setLineDash(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fill(){},closePath(){}
  };
  const canvas={getContext:()=>ctx};
  const sandbox={
    document:{documentElement:{dir:rtl?'rtl':'ltr'},createElement:()=>canvas},
    pantry:new Set(inventory),
    catalog:{records:new Map(inventory.map(id=>[id,{name:id}]))},
    ingredientName:x=>x.name,recipeName:r=>r.name,
    pct:x=>(Math.round(x*1000)/10)+'%',
    tr:(key,args={})=>key==='missingCount'?args.a+'/'+args.b+' missing':key==='detailScore'?args.a+' missing · '+args.b+' matched':translation[key]??labels[key]??key
  };
  vm.createContext(sandbox);
  vm.runInContext(reportSource,sandbox);
  return {sandbox,draws,canvas,ctx};
}
function row(matched,total,name='Impossible recipe'){
  return {recipe:{name},matched,total,missing:Array(total-matched).fill({}),compatibility:matched/total,disappointment:(total-matched)/total};
}

test('exact zero uses the actual match and missing counts; copy keeps full inventory',()=>{
  const {sandbox,draws,canvas}=harness();
  const values=sandbox.reportValues(row(0,4));
  assert.equal(values.matched,'0%');
  assert.equal(values.missing,'100%');
  assert.equal(values.matchedCount,0);
  assert.equal(values.missingCount,4);
  assert.equal(values.pantryCount,2);
  assert.match(sandbox.reportText(values),/0% matched/);
  assert.match(sandbox.reportText(values),/0\/4/);
  assert.match(sandbox.reportText(values),/4\/4 missing/);
  assert.match(sandbox.reportText(values),/egg · rice/);
  assert.equal(sandbox.makeReportCanvas(values),canvas);
  assert.ok(draws.some(d=>d.type==='text'&&d.t==='0%'&&d.ink==='#8b302e'));
  assert.ok(draws.some(d=>d.type==='text'&&d.t==='100%'));
  assert.ok(draws.some(d=>d.type==='text'&&d.t==='4'));
  assert.equal(draws.filter(d=>d.type==='rect'&&d.h===10).length,1,'unmatched bar is empty');
});

test('nonzero report uses proportional fill from actual counts even when displayed as rounded zero',()=>{
  const {sandbox,draws}=harness();
  const partial=sandbox.reportValues(row(1,4));
  sandbox.makeReportCanvas(partial);
  assert.ok(draws.some(d=>d.type==='text'&&d.t==='25%'&&d.ink==='#20231e'));
  assert.ok(draws.some(d=>d.type==='rect'&&d.h===10&&d.w===193));
  draws.length=0;
  // Use a synthetic row to check the difference between exact zero and rounding.
  const rounded=sandbox.reportValues(row(1,10000));
  sandbox.makeReportCanvas(rounded);
  assert.ok(draws.some(d=>d.type==='text'&&d.t==='0%'&&d.ink==='#20231e'));
  assert.ok(draws.some(d=>d.type==='rect'&&d.h===10&&d.w>0&&d.w<1));
});

test('RTL and unusually long translations stay inside the receipt; full copy is untruncated',()=>{
  const {sandbox,draws,canvas,ctx}=harness({rtl:true,translation:{shareReport:'مرحبا '.repeat(80),missing:'عناصر مفقودة '.repeat(30)}});
  const dish='🍅ض '.repeat(150);
  const values=sandbox.reportValues(row(2,5,dish));
  sandbox.makeReportCanvas(values);
  assert.equal(ctx.direction,'rtl');
  assert.ok(draws.some(d=>d.type==='text'&&d.t.includes('…')));
  assert.ok(draws.filter(d=>d.type==='text').every(d=>d.y>=0&&d.y<canvas.height&&d.x>=0&&d.x<=canvas.width));
  assert.ok(sandbox.reportText(values).includes(dish));
  assert.ok(draws.some(d=>d.type==='text'&&d.align==='right'));
});
