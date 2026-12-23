const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../dist/app.js'),'utf8');
const code=source.slice(source.indexOf('function bindSheetDrag(){'),source.indexOf('function settingsNavigation('));
class Element {
 constructor(kind){this.kind=kind;this.style={setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}};this.offsetHeight=700;this.dataset={};this.handlers={};this.classList={contains:k=>k==='settings-screen'};}
 closest(selector){if(selector.includes('.dialog-grabber')&&this.kind==='grabber')return this;if(selector.includes('input')&&this.kind==='input')return this;return null;}
 addEventListener(name,fn,opts){(this.handlers[name]||=[]).push({fn,opts});}
 removeEventListener(name,fn){this.handlers[name]=(this.handlers[name]||[]).filter(h=>h.fn!==fn);}
 emit(name,ev={}){for(const h of [...(this.handlers[name]||[])])h.fn(ev);}
 contains(t){return ['body','row','input'].includes(t.kind);}
}
function harness({scrollTop=0,scrollable=false,reduced=true}={}){
 const d=new Element('dialog'),b=new Element('body'),g=new Element('grabber'),r=new Element('row'),input=new Element('input'),w=new Element('window');
 d.open=true;d.querySelector=()=>g;d.getBoundingClientRect=()=>({height:700,width:380,left:8,top:100});d.close=()=>{d.transformAtClose=d.style.transform;d.open=false;d.emit('close')};g.setPointerCapture=()=>{};
 b.scrollTop=scrollTop;b.clientHeight=600;b.scrollHeight=scrollable?1000:600;
 let clock=0;
 const sandbox={document:{querySelector:()=>null},Element,window:w,$:x=>x==='dialog'?d:b,matchMedia:()=>({matches:reduced}),performance:{now:()=>clock},setTimeout,clearTimeout,MutationObserver:class{observe(){}},requestAnimationFrame:()=>1};
 vm.runInNewContext(code+'\nbindSheetDrag()',sandbox);
 const touch=(name,x,y,target=r,id=1)=>{clock+=20;let p=false;let stopped=false;const t={identifier:id,clientX:x,clientY:y};d.emit(name,{target,touches:name==='touchend'?[]:[t],changedTouches:[t],cancelable:true,preventDefault(){p=true},stopImmediatePropagation(){stopped=true}});return p;};
 const ptr=(n,x,y,target=r)=>{clock+=20;let p=false;const e={target,pointerType:'mouse',pointerId:2,button:0,clientX:x,clientY:y,cancelable:true,preventDefault(){p=true}};(n==='pointerdown'?d:w).emit(n,e);return p;};
 return {d,b,g,r,input,w,touch,ptr};
}
{
 const h=harness();h.touch('touchstart',10,100);assert(h.touch('touchmove',11,160));assert.equal(h.d.style.transform,'translate3d(0,60px,0)');h.touch('touchmove',11,220);h.touch('touchend',11,220);assert.equal(h.d.open,false);
}
{
 const h=harness();h.touch('touchstart',10,100,h.g);h.touch('touchmove',10,190,h.g);h.touch('touchend',10,190,h.g);assert.equal(h.d.open,false);
}
{
 const h=harness();h.touch('touchstart',10,100);h.touch('touchmove',10,115);h.touch('touchend',10,115);assert.equal(h.d.open,true);assert.equal(h.d.style.transform,'');
}
{
 const h=harness();h.touch('touchstart',10,100);assert(!h.touch('touchmove',10,50));h.touch('touchend',10,50);assert.equal(h.d.open,true);
}
{
 const h=harness({scrollTop:100,scrollable:true});h.touch('touchstart',10,100);assert(!h.touch('touchmove',10,250));h.touch('touchend',10,250);assert.equal(h.d.open,true);
}
{
 const h=harness({scrollTop:100,scrollable:true});h.touch('touchstart',10,100,h.g);h.touch('touchmove',10,250,h.g);h.touch('touchend',10,250,h.g);assert.equal(h.d.open,false);
}
{
 const h=harness();h.touch('touchstart',10,100,h.input);assert(!h.touch('touchmove',10,300,h.input));h.touch('touchend',10,300,h.input);assert.equal(h.d.open,true);
}
{
 const h=harness();h.touch('touchstart',10,100);h.touch('touchmove',10,220);h.d.emit('touchcancel');assert.equal(h.d.open,true);assert.equal(h.d.style.transform,'');
}
{
 const h=harness();h.ptr('pointerdown',10,100);h.ptr('pointermove',10,220);h.ptr('pointerup',10,220);assert.equal(h.d.open,false);
}
{
 const h=harness();h.touch('touchstart',10,100);h.touch('touchend',10,100);assert.equal(h.d.open,true);assert.equal(h.d.style.transform,undefined);
}
{
 const h=harness({reduced:false});h.touch('touchstart',10,100);h.touch('touchmove',10,220);
 assert.equal(h.d.dataset.sheetInteracted,'true');assert.equal(h.d.dataset.sheetDragging,'true');
 assert.match(h.d.style.transform,/scale\(0\.98\d+,1\.01\d+\)/,'soft bounded deformation during the drag');assert.ok(Number(h.d.style['--sheet-pull'])>0);
 h.touch('touchend',10,220);assert.equal(h.d.open,true);
 assert.equal(h.d.dataset.sheetInteracted,'true','entrance keyframes remain disabled throughout dismissal');
 assert.equal(h.d.dataset.sheetSettling,'closing');assert.equal(h.d.style.transform,'translate3d(0,748px,0)');
 h.d.emit('transitionend',{target:h.d,propertyName:'transform'});
 assert.equal(h.d.transformAtClose,'translate3d(0,748px,0)','top layer closed before transform reset');
 assert.equal(h.d.open,false);assert.equal(h.d.dataset.sheetInteracted,undefined);
}
{
 const h=harness({reduced:false});h.touch('touchstart',10,100);h.touch('touchmove',10,115);h.touch('touchend',10,115);
 assert.equal(h.d.dataset.sheetInteracted,'true');assert.equal(h.d.dataset.sheetSettling,'returning');assert.equal(h.d.open,true);
 h.d.emit('transitionend',{target:h.d,propertyName:'transform'});
 assert.equal(h.d.dataset.sheetInteracted,'true');assert.equal(h.d.dataset.sheetSettling,undefined);assert.equal(h.d.open,true);
 h.touch('touchstart',10,100);h.touch('touchmove',10,220);h.touch('touchend',10,220);
 h.d.emit('transitionend',{target:h.d,propertyName:'transform'});assert.equal(h.d.open,false);
}
{
 const h=harness({reduced:false});h.touch('touchstart',10,100);h.touch('touchmove',10,220);h.touch('touchend',10,220);
 h.d.close();assert.equal(h.d.handlers.transitionend.length,0,'external close invalidates settle listener');
}
const css=fs.readFileSync(path.join(__dirname,'../dist/design-polish.css'),'utf8');
assert.match(css,/dialog\[data-sheet-interacted="true"\]\{animation:none!important\}/);
console.log('13/13 gesture + animation regression checks passed');
