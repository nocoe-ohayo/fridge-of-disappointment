'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {bindGlassSwitch}=require('../dist/glass.js');
const vaporSource=fs.readFileSync(require('node:path').join(__dirname,'../dist/appliance-vapor.js'),'utf8');

function eventTarget(extra={}){
 const handlers=new Map();
 return Object.assign({
  addEventListener(name,fn){if(!handlers.has(name))handlers.set(name,[]);handlers.get(name).push(fn);},
  emit(name,event={}){for(const fn of handlers.get(name)||[])fn(event);}
 },extra);
}
function clock(){
 let now=0,next=1;
 const pending=new Map();
 return {pending,now:()=>now,request(fn){const id=next++;pending.set(id,fn);return id;},
  cancel(id){pending.delete(id);},tick(ms=35){now+=ms;const todo=[...pending.values()];pending.clear();for(const fn of todo)fn(now);},
  settle(max=300){let count=0;while(pending.size&&count++<max)this.tick(16);assert.equal(pending.size,0,'renderer did not settle');}
 };
}
function vaporHarness({reduced=false}={}){
 const c=clock(),reduce=eventTarget({matches:reduced});let observers,allocations=0,draws=0,steps=0,masks=0,originReads=0;
 const rect=(x=0,y=0,w=390,h=430)=>({left:x,top:y,right:x+w,bottom:y+h,width:w,height:h});
 const motion=eventTarget({attributes:{},setAttribute(k,v){this.attributes[k]=v;}});
 const status={textContent:''},fps={textContent:''},app={offsetHeight:430},cold=eventTarget({getBoundingClientRect:()=>rect()});
 const cavity={getBoundingClientRect:()=>rect(60,40,260,320)};
 let colliderX=60;
 const collider={dataset:{collider:'shelf'},getBoundingClientRect:()=>rect(colliderX,95,250,8),closest(s){return s==='#cold'?cold:null;}};
 const ctx={clearRect(){},drawImage(){draws++;},save(){},restore(){},beginPath(){},rect(){},clip(){},roundRect(){},fill(){},ellipse(){},
  createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){}};
 const elements={'#cold':cold,'.app':app,'#motion':motion,'#mode':status,'#fps':fps,'#pauseIcon':{setAttribute(){}},'#theme':eventTarget()};
 const doc=eventTarget({hidden:false,documentElement:{clientWidth:390},body:{append(){},classList:{contains(){return false;}}},
  createElement(){return {style:{},width:300,height:150,setAttribute(){},getContext:()=>ctx,getBoundingClientRect(){originReads++;return rect();}};},
  querySelector(s){return s.startsWith('[data-cavity=')?cavity:elements[s];},
  querySelectorAll(s){return s==='[data-collider]'?[collider]:[];}
 });
 class FakeFluid{
  constructor(w,h){this.w=w;this.h=h;for(const name of ['d','u','v'])this[name]=new Float32Array(w*h);this.solid=new Uint8Array(w*h);}
  setObstacleMask(m){masks++;this.solid.set(m);}
  add(_x,_y,_r,amount){this.d[2]=Math.max(this.d[2],amount);}
  step(){steps++;this.d[2]=0;}
 }
 class IO{constructor(fn){observers=fn;}observe(){}}
 class RO{observe(){}}
 const win=eventTarget({FrostFluid:FakeFluid,createFrostVolume(){allocations++;return {draw(){return {};}};},IntersectionObserver:IO,ResizeObserver:RO});
 const scope={window:win,document:doc,FrostFluid:FakeFluid,IntersectionObserver:IO,ResizeObserver:RO,devicePixelRatio:1,
  matchMedia:()=>reduce,getComputedStyle:()=>({borderTopLeftRadius:'2px'}),performance:{now:c.now},requestAnimationFrame:c.request,
  cancelAnimationFrame:c.cancel,console};
 vm.runInNewContext(vaporSource,scope);
 const detail={room:'fridge',leaf:'left'};
 return {c,doc,win,motion,status,reduce,open:()=>win.emit('fridge-open',{detail}),close:()=>win.emit('fridge-close',{detail}),layout:()=>win.emit('fridge-layout'),
  visibility:v=>observers([{isIntersecting:v,intersectionRatio:v?1:0}]),shift:()=>{colliderX+=5;},counts:()=>({allocations,draws,steps,masks,originReads})};
}
test('closed fridge stays fully idle, first opening lazily initializes physical renderer',()=>{
 const h=vaporHarness();assert.equal(h.counts().allocations,0);assert.equal(h.c.pending.size,0);
 h.layout();h.c.settle();assert.equal(h.counts().allocations,0);
 h.open();assert.equal(h.c.pending.size,1);h.c.tick();h.c.tick();
 assert.equal(h.counts().allocations,1);assert.ok(h.counts().steps>0);
 assert.equal(h.counts().masks,1,'unchanged obstacle geometry is not rerasterized');
 h.shift();h.layout();h.c.tick();assert.equal(h.counts().masks,2,'moving obstacles update physical mask');
 h.close();h.c.settle();assert.equal(h.status.textContent,'·');
});
test('reduced-motion, hidden iframe and document background stop the solver and resume without catch-up',()=>{
 const h=vaporHarness({reduced:true});assert.equal(h.motion.attributes['aria-pressed'],'true');
 h.open();assert.equal(h.counts().allocations,0);assert.equal(h.c.pending.size,0);
 h.motion.emit('click');h.c.tick();h.c.tick();
 assert.equal(h.motion.attributes['aria-pressed'],'false');assert.equal(h.counts().allocations,1);
 const before=h.counts().steps;h.visibility(false);assert.equal(h.c.pending.size,0);
 h.c.tick(60_000);assert.equal(h.counts().steps,before);
 h.visibility(true);h.c.tick();assert.ok(h.counts().steps-before<=2);
 h.layout();h.doc.hidden=true;h.doc.emit('visibilitychange');assert.equal(h.c.pending.size,0);
 h.doc.hidden=false;h.doc.emit('visibilitychange');h.c.tick();
 h.win.emit('fridge-reduced-motion',{detail:{reduced:true}});assert.equal(h.motion.attributes['aria-pressed'],'true');
 assert.equal(h.c.pending.size,0); // no solver running after native setting switches
});

function glassHarness(){
 const c=clock(),m=eventTarget({matches:false});let chosen=0,captured=null,activations=[];
 function element(){return eventTarget({style:{setProperty(k,v){this[k]=v;}},append(){},prepend(){},replaceChildren(){},setAttribute(){},childNodes:[],dataset:{}});}
 global.document=eventTarget({createElement:element,hidden:false});global.window=eventTarget();
 global.matchMedia=()=>m;global.MutationObserver=class{observe(){}};global.ResizeObserver=class{observe(){}};
 global.requestAnimationFrame=c.request;global.cancelAnimationFrame=c.cancel;global.performance={now:c.now};
 const choice=i=>Object.assign(element(),{closest:()=>choices[i],getBoundingClientRect:()=>({left:i*100,top:0,width:100,height:44}),focus(){},click(){chosen=i;activations.push(i);}});
 const choices=[choice(0),choice(1)],group=Object.assign(element(),{classList:{contains:n=>n==='tab-bar',add(){}},querySelectorAll:()=>choices,contains:()=>true,clientLeft:0,clientTop:0,getBoundingClientRect:()=>({left:0,top:0,width:200,height:44}),setPointerCapture(id){captured=id;},hasPointerCapture(id){return captured===id;},releasePointerCapture(){captured=null;}});
 global.getComputedStyle=()=>({width:'100px',height:'44px',direction:'ltr',getPropertyValue:()=> '1.12'});
 bindGlassSwitch(group,choice=>choices.indexOf(choice)===chosen,{backend:'test',update(){}});
 const ev=(x,i=0)=>({pointerId:1,pointerType:'touch',button:0,isPrimary:true,target:choices[i],clientX:x,clientY:22,cancelable:true,preventDefault(){},stopImmediatePropagation(){}});
 return {c,m,group,activations,doc:global.document,down:x=>group.emit('pointerdown',ev(x)),move:x=>document.emit('pointermove',ev(x)),up:x=>document.emit('pointerup',ev(x))};
}
test('stationary held optical gesture sleeps, next drag wakes, release settles without residual animation',()=>{
 const h=glassHarness();
 h.down(50);h.c.settle();assert.equal(h.group.dataset.lensActive,'true');
 assert.equal(Number(h.group.style['--jelly-x']),1.12);
 h.move(150);assert.ok(h.c.pending.size>0);h.c.settle();assert.equal(Number(h.group.style['--lens-position']),1);
 h.up(150);h.c.settle();assert.deepEqual(h.activations,[1]);assert.equal(Number(h.group.style['--jelly-x']),1);
 h.down(50);h.doc.hidden=true;h.doc.emit('visibilitychange');assert.equal(h.c.pending.size,0);
 assert.equal(h.group.dataset.lensActive,undefined);assert.deepEqual(h.activations,[1]);
});
