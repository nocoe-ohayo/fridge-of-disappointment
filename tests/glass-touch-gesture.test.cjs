const test=require('node:test');
const assert=require('node:assert/strict');
const {bindGlassSwitch}=require('../dist/glass.js');
function harness(kind){
 let now=0,chosen=0,activations=[],captured=null;
 const events=new Map();
 function eventTarget(){let handlers=new Map();return {addEventListener(name,fn){(handlers.get(name)||handlers.set(name,[]).get(name)).push(fn);},emit(name,event){for(const fn of handlers.get(name)||[])fn(event);}}}
 function element(){return Object.assign(eventTarget(),{style:{setProperty(k,v){this[k]=v}},append(){},prepend(){},replaceChildren(){},setAttribute(){},childNodes:[],dataset:{}})}
 global.document=Object.assign(eventTarget(),{createElement:element});
 global.window=eventTarget();global.matchMedia=()=>({matches:true});
 global.MutationObserver=class{observe(){}};global.ResizeObserver=class{observe(){}};
 global.requestAnimationFrame=()=>1;global.performance={now:()=>now};
 const button=(i)=>Object.assign(element(),{closest:()=>choices[i],getBoundingClientRect:()=>({left:i*100,top:0,width:100,height:44}),focus(){},click(){chosen=i;activations.push(i);}});
 const choices=[button(0),button(1)];
 const group=Object.assign(element(),{classList:{contains:n=>n==='tab-bar'&&kind==='dock',add(){}},querySelectorAll:()=>choices,contains:()=>true,clientLeft:0,clientTop:0,getBoundingClientRect:()=>({left:0,top:0,width:200,height:44}),setPointerCapture(id){captured=id},hasPointerCapture(id){return captured===id},releasePointerCapture(id){captured=null}});
 global.getComputedStyle=()=>({width:'100px',height:'44px',direction:'ltr',getPropertyValue:(name)=>name.includes('scale')?'1.12':''});
 bindGlassSwitch(group,choice=>choices.indexOf(choice)===chosen,{backend:'test',update(){}});
 const event=(x,i=0,extra={})=>({pointerId:1,pointerType:'touch',button:0,isPrimary:true,target:choices[i],clientX:x,clientY:22,cancelable:true,prevented:false,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;},...extra});
 return {group,choices,event,advance:n=>now+=n,down:(x,i=0)=>{const ev=event(x,i);group.emit('pointerdown',ev);return ev},move:x=>{const ev=event(x);document.emit('pointermove',ev);return ev},up:x=>document.emit('pointerup',event(x)),cancel:()=>document.emit('pointercancel',event(0)),chosen:()=>chosen,activations,hasCapture:()=>captured===1};
}
for(const kind of ['segment','dock']){
 test(kind+' long press then drag captures immediately and selects once',()=>{
   const h=harness(kind);
   assert.ok(h.down(50).prevented);assert.ok(h.hasCapture());assert.equal(h.group.dataset.lensActive,'true');
   h.advance(1200);
   const menu=h.event(50);h.group.emit('contextmenu',menu);assert.ok(menu.prevented);
   const select=h.event(50);h.group.emit('selectstart',select);assert.ok(select.prevented);
   assert.ok(h.move(125).prevented);assert.equal(h.group.dataset.lensDragging,'true');
   assert.equal(Number(h.group.style['--lens-position']),.75);
   h.move(150);h.up(150);assert.equal(h.chosen(),1);assert.deepEqual(h.activations,[1]);
   const ghost=h.event(150,1,{isTrusted:true,detail:1});h.group.emit('click',ghost);assert.ok(ghost.prevented&&ghost.stopped);
   const keyboard=h.event(150,1,{isTrusted:true,detail:0,pointerType:''});h.group.emit('click',keyboard);assert.equal(keyboard.prevented,false);
 });
 test(kind+' tap and reverse drag, then cancelled gesture',()=>{
   const h=harness(kind);
   h.down(150,1);h.up(150);assert.deepEqual(h.activations,[1]);
   h.advance(800);h.down(150,1);h.advance(900);h.move(50);h.up(50);assert.equal(h.chosen(),0);
   h.advance(800);h.down(50);h.move(150);h.cancel();assert.equal(h.chosen(),0);assert.deepEqual(h.activations,[1,0]);
   assert.equal(h.group.dataset.lensActive,undefined);
 });
}
