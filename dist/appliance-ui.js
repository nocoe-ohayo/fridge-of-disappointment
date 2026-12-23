(() => {
'use strict';
const by=id=>document.getElementById(id),camera=by('camera'),stage=by('cold'),back=by('back'),title=by('title'),hint=by('hint');
let inventory=[],labels={pantry:'Pantry',fridge:'My fridge',view:'View',done:'Done',none:'None',add:'Add ingredients',cancel:'Cancel'},locale='en',revision=null,selectedFood=null,foodDrag=null,doorDrag=null,feedbackTimer=0,arriving=new Set();
const flow=by('foodGestureUI'),removeButton=by('foodRemove'),addButton=by('foodAdd'),cancelButton=by('foodCancel'),feedback=by('foodFeedback');
const clamp01=x=>Math.max(0,Math.min(1,x));
let holiday=null,holidayTimer=0;
const turkey=by('christmasTurkey'),greeting=by('christmasGreeting');
function refreshHoliday(){
 const leaves=opened.fridge,now=new Date(),active=now.getFullYear()===2026&&now.getMonth()===11&&now.getDate()>=24&&now.getDate()<=30;
 const visible=!!holiday&&active&&leaves.size>0;
 turkey.hidden=!visible;turkey.closest('.comp').classList.toggle('holiday-visitor',visible);turkey.dataset.side=leaves.has('right')?'right':'left';
 if(visible){turkey.setAttribute('aria-label',holiday.title);turkey.title=holiday.title;}
 else{greeting.hidden=true;clearTimeout(holidayTimer);}
}
turkey.addEventListener('click',e=>{
 if(!e.isTrusted)return;refreshHoliday();if(turkey.hidden||!holiday)return;
 requestHost('christmas-turkey');haptic();
 greeting.textContent=holiday.greeting;greeting.hidden=false;
 clearTimeout(holidayTimer);holidayTimer=setTimeout(()=>{greeting.hidden=true;},4500);
});
function requestHost(action,id){if(revision===null)return;const msg={type:'fridge-scene-action',action,revision};if(typeof id==='string')msg.id=id;if(parent!==window)parent.postMessage(msg,'*');else window.webkit?.messageHandlers?.fridgeScene?.postMessage(msg);}
function haptic(){if(parent===window&&window.webkit?.messageHandlers?.fridgeScene){requestHost('haptic');return;}if(typeof navigator.vibrate==='function')navigator.vibrate(8);}
function status(text){clearTimeout(feedbackTimer);feedback.textContent=text;feedbackTimer=setTimeout(()=>{feedback.textContent='';},1600);}
function selected(){return inventory.find(x=>x.id===selectedFood);}
function syncFoodControls(){const current=selected();flow.hidden=!(opened.fridge.size||opened.freezer.size);removeButton.hidden=!current;cancelButton.hidden=!current;addButton.hidden=!!current;by('foodRemoveLabel').textContent=current?.remove||'';addButton.setAttribute('aria-label',labels.add);addButton.title=labels.add;cancelButton.setAttribute('aria-label',labels.cancel);stage.querySelectorAll('.food').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.foodId===selectedFood)));}
function selectFood(id){selectedFood=inventory.some(x=>x.id===id)?id:null;syncFoodControls();}
function removeSelected(){const current=selected();if(!current)return;requestHost('remove',current.id);selectedFood=null;syncFoodControls();}
addButton.addEventListener('click',e=>{if(!e.isTrusted)return;requestHost('add');});
removeButton.addEventListener('click',e=>{if(e.isTrusted)removeSelected();});
cancelButton.addEventListener('click',()=>selectFood(null));
const escape=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const art={
 egg:`<defs><radialGradient id="e" cx=".38" cy=".24" r=".85"><stop stop-color="#fff2de"/><stop offset=".67" stop-color="#dfb88d"/><stop offset="1" stop-color="#a96d47"/></radialGradient><linearGradient id="t" x2="0" y2="1"><stop stop-color="#d7c4a2"/><stop offset="1" stop-color="#9a8b6f"/></linearGradient></defs><ellipse cx="45" cy="65" rx="40" ry="7" fill="#38545d" opacity=".18"/><path d="M6 44h78l-6 22H12Z" fill="url(#t)"/><g fill="url(#e)" stroke="#b98e64" stroke-width=".35"><ellipse cx="19" cy="38" rx="11" ry="16" transform="rotate(-12 19 38)"/><ellipse cx="43" cy="35" rx="11" ry="16"/><ellipse cx="66" cy="38" rx="11" ry="16" transform="rotate(10 66 38)"/><ellipse cx="30" cy="47" rx="11" ry="15"/><ellipse cx="55" cy="47" rx="11" ry="15"/></g><path d="M7 53h76l-5 13H12Z" fill="url(#t)" stroke="#7d745c" stroke-width=".5"/>`,
 tomato:`<defs><radialGradient id="r" cx=".34" cy=".25" r=".9"><stop stop-color="#ffba8b"/><stop offset=".38" stop-color="#e74e35"/><stop offset=".82" stop-color="#aa2827"/><stop offset="1" stop-color="#711c1d"/></radialGradient></defs><ellipse cx="43" cy="65" rx="37" ry="5" fill="#36535b" opacity=".25"/><circle cx="28" cy="43" r="21" fill="url(#r)"/><circle cx="59" cy="41" r="23" fill="url(#r)"/><circle cx="44" cy="51" r="18" fill="url(#r)"/><g fill="#426a39"><path d="m28 21 4 8 8-2-7 6 3 6-8-5-9 4 4-7-7-4 9 1Z"/><path d="m57 17 4 10 10-3-7 7 4 7-10-5-9 3 4-7-9-3 10-2Z"/></g><path d="M18 33q-7 5-5 11m41-16q-8 0-10 7" stroke="#ffe9bf" stroke-opacity=".8" stroke-width="3" fill="none" stroke-linecap="round"/>`,
 milk:`<defs><linearGradient id="m"><stop stop-color="#c5d6dd"/><stop offset=".3" stop-color="#fbffff"/><stop offset=".76" stop-color="#e0edef"/><stop offset="1" stop-color="#8daeb7"/></linearGradient></defs><ellipse cx="43" cy="69" rx="24" ry="4" fill="#405c65" opacity=".3"/><path d="M29 14h30l9 14v37q0 6-6 6H27q-6 0-6-6V28Z" fill="url(#m)" stroke="#9eb9c1"/><path d="M29 14 40 5h21l-2 9Z" fill="#d8e7e9"/><path d="M40 5h21v8H40z" fill="#4a91ac"/><path d="M22 30h45v26H22z" fill="#75a7c0"/><path d="M38 34q-12 10-8 14t8 0q5-5 0-14" fill="#fff"/><text x="54" y="45" font-size="8" fill="#fff" text-anchor="middle" font-weight="bold">MILK</text>`,
 cheese:`<defs><linearGradient id="c" x2="1" y2="1"><stop stop-color="#ffe797"/><stop offset=".65" stop-color="#efa748"/><stop offset="1" stop-color="#cb782d"/></linearGradient></defs><path d="m7 48 45-34 32 24v27L7 65Z" fill="url(#c)" stroke="#bd8d41"/><path d="m7 48 77-10v27L7 65Z" fill="#e8ad55"/><g fill="#b78035" opacity=".7"><ellipse cx="29" cy="51" rx="6" ry="4"/><ellipse cx="59" cy="54" rx="6" ry="5"/><ellipse cx="61" cy="30" rx="5" ry="3"/><ellipse cx="39" cy="31" rx="4" ry="3"/></g>`,
 carrot:`<defs><linearGradient id="k"><stop stop-color="#ffb45f"/><stop offset=".5" stop-color="#e88031"/><stop offset="1" stop-color="#ad4922"/></linearGradient></defs><g transform="rotate(25 42 40)"><path d="M30 20q-4 30 13 47 18-25 10-47Z" fill="url(#k)"/><path d="M39 21Q16 4 29 1l10 12Q43-4 49 1l-3 15Q57 0 64 7L50 24Z" fill="#67934c"/><path d="m33 29 9 3m-7 8 9 3m-5 8 7 2" stroke="#af4b20" fill="none"/></g>`,
 peas:`<defs><linearGradient id="p" x2="1" y2="1"><stop stop-color="#d9ecb8"/><stop offset=".5" stop-color="#6e9a5b"/><stop offset="1" stop-color="#41673d"/></linearGradient></defs><path d="M11 12q33 5 67 0l-5 52q-28 8-58 0Z" fill="url(#p)" stroke="#81a779"/><path d="M12 15h64v8H12Z" fill="#f4f8dd"/><path d="M21 29h48v18H21Z" rx="4" fill="#fafce3" opacity=".88"/><text x="45" y="41" font-size="10" font-weight="bold" text-anchor="middle" fill="#315d39">PEAS</text><g fill="#b9e08f" stroke="#426a3b" stroke-width=".5"><circle cx="27" cy="57" r="7"/><circle cx="43" cy="60" r="7"/><circle cx="58" cy="55" r="7"/></g>`,
 chicken:`<defs><radialGradient id="g" cx=".35" cy=".3" r=".85"><stop stop-color="#ffe4d6"/><stop offset=".45" stop-color="#d8a89a"/><stop offset="1" stop-color="#ac726c"/></radialGradient></defs><rect x="5" y="40" width="80" height="29" rx="7" fill="#e6eef0" stroke="#a5b7bb"/><path d="M19 42q-5-17 10-26 21-8 28 10l-2 15 13 11q6 10-3 13-5 0-9-7l-17-7q-12 4-20-9Z" fill="url(#g)"/><rect x="7" y="41" width="76" height="26" rx="5" fill="#d4edf322" stroke="#f4ffffaa"/>`,
 ice:`<defs><linearGradient id="i" x2="1" y2="1"><stop stop-color="#f1feff"/><stop offset=".65" stop-color="#b1dbe9"/><stop offset="1" stop-color="#71a6bc"/></linearGradient></defs><g fill="url(#i)" stroke="#81bdcf" stroke-width="1.1"><path d="M14 39 35 26 56 35 56 59 34 70 14 57Z"/><path d="M39 19 60 7 81 16 81 40 59 51 39 39Z"/><path d="M14 39 34 48 56 35M34 48v22M39 19 59 28 81 16M59 28v23" stroke="#efffff" fill="none"/></g>`,
 generic:`<defs><linearGradient id="box"><stop stop-color="#ddcbc0"/><stop offset=".5" stop-color="#f0e4d8"/><stop offset="1" stop-color="#957d68"/></linearGradient></defs><rect x="21" y="14" width="48" height="53" rx="6" fill="url(#box)" stroke="#9c8976"/><rect x="23" y="13" width="44" height="10" rx="3" fill="#749192"/><rect x="27" y="30" width="36" height="23" rx="3" fill="#fff7eb"/>`
};
function foodSVG(id,unique){let svg=art[id]||art.generic;svg=svg.replace(/id="([a-z]+)"/g,(_,s)=>'id="'+unique+'-'+s+'"').replace(/url\(#([a-z]+)\)/g,(_,s)=>'url(#'+unique+'-'+s+')');return '<svg viewBox="0 0 90 74" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+svg+'</svg>';}

const keyFor=id=>{id=id.toLowerCase();if(/^(?:egg|eggs)$/.test(id))return 'egg';if(/tomato/.test(id))return 'tomato';if(/milk/.test(id))return 'milk';if(/cheese/.test(id))return 'cheese';if(/carrot/.test(id))return 'carrot';if(/pea/.test(id))return 'peas';if(/ice[_ -]?cube|^ice$/.test(id))return 'ice';if(/chicken/.test(id))return 'chicken';return 'generic';};
function render(){const a=by('frozenFoods'),b=by('chilledFoods');a.replaceChildren();b.replaceChildren();const groups=[[],[]];for(const f of inventory){const freezer=/^ice$|ice[_ -]?cube|frozen/.test(f.id.toLowerCase());groups[freezer?0:1].push(f)}
 groups.forEach((g,idx)=>{const dest=idx===0?a:b,limit=idx===0?3:9;g.slice(0,limit).forEach((f,i)=>{const item=document.createElement('button');item.type='button';const kind=keyFor(f.id);item.className=arriving.has(f.id)?'food food-arriving':'food';item.dataset.foodId=f.id;item.setAttribute('aria-pressed',String(f.id===selectedFood));item.dataset.foodKind=kind;item.dataset.collider=kind==='tomato'||kind==='egg'?'ellipse':'food';item.setAttribute('aria-label',f.name);item.innerHTML=foodSVG(kind,'food'+idx+'-'+i)+'<span class="food-name">'+escape(f.name)+'</span>';bindFood(item,f);dest.append(item);});if(g.length>limit){const more=document.createElement('span');more.className='overflow-food';more.textContent='+'+(g.length-limit);dest.append(more);}});
 by('frozenEmpty').hidden=!!a.children.length;by('chilledEmpty').hidden=!!b.children.length;by('frozenEmpty').textContent=by('chilledEmpty').textContent=labels.none;syncFoodControls();window.dispatchEvent(new Event('fridge-layout'));
}
let focus=null;
const opened={fridge:new Set(),freezer:new Set()};
const doorButtons=room=>Array.from(document.querySelectorAll('[data-door="'+room+'"]'));
const sceneCopy=()=>locale==='zh-Hant'?{
 fridge:'冷藏室',freezer:'冷凍室',overview:'輕觸上方對開門或下方冷凍抽屜，拉近觀看。',freezerOpen:'冷凍室已打開，輕觸抽屜關閉。',freezerClosed:'再點抽屜，打開冷凍室。',both:'雙門已打開，輕觸任意門即可單獨關閉。',one:'另一扇門也可以打開；輕觸已打開的門即可關閉。',closed:'再點左門或右門，兩扇門可以獨立開關。'
}:locale.startsWith('zh')||locale==='yue'?{
 fridge:'冷藏室',freezer:'冷冻室',overview:'轻触上方对开门或下方冷冻抽屉，拉近观看。',freezerOpen:'冷冻室已打开，轻触抽屉关闭。',freezerClosed:'再点抽屉，打开冷冻室。',both:'双门已打开，轻触任意门即可单独关闭。',one:'另一扇门也可以打开；轻触已打开的门即可关闭。',closed:'再点左门或右门，两扇门可以独立开关。'
}:{
 fridge:'Refrigerator',freezer:'Freezer',overview:'Tap the upper doors or lower freezer drawer to zoom in.',freezerOpen:'Freezer open. Tap the drawer to close it.',freezerClosed:'Tap the drawer again to open the freezer.',both:'Both doors are open. Tap either door to close it.',one:'Open the other door or tap the open door to close it.',closed:'Tap either door again. The doors open independently.'
};
const label=(room,isOpen,leaf)=>(isOpen?labels.done:labels.view)+' · '+sceneCopy()[room]+' · '+(room==='freezer'?'−18°C':'4°C '+(leaf==='right'?'›':'‹'));
function bindFood(item,food){let dragged=false;
 item.addEventListener('click',e=>{if(dragged){dragged=false;return;}if(!e.isTrusted)return;selectFood(selectedFood===food.id?null:food.id);haptic();});
 item.addEventListener('pointerdown',e=>{if(!e.isTrusted||!e.isPrimary||e.button!==0)return;dragged=false;foodDrag={id:food.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,item,active:false};item.setPointerCapture(e.pointerId);});
 item.addEventListener('pointermove',e=>{const d=foodDrag;if(!d||d.pointer!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.active&&Math.hypot(dx,dy)>9){d.active=true;dragged=true;selectFood(food.id);item.classList.add('food-dragging');stage.classList.add('food-pulling');}if(d.active){const b=removeButton.getBoundingClientRect();const hit=e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom;removeButton.classList.toggle('drop-ready',hit);item.style.setProperty('--food-dx',Math.max(-18,Math.min(18,dx*.14))+'px');item.style.setProperty('--food-dy',Math.max(-18,Math.min(18,dy*.14))+'px');}});
 const finish=e=>{const d=foodDrag;if(!d||d.pointer!==e.pointerId)return;foodDrag=null;item.classList.remove('food-dragging');stage.classList.remove('food-pulling');item.style.removeProperty('--food-dx');item.style.removeProperty('--food-dy');const b=removeButton.getBoundingClientRect();const hit=e.type==='pointerup'&&d.active&&e.clientX>=b.left&&e.clientX<=b.right&&e.clientY>=b.top&&e.clientY<=b.bottom;removeButton.classList.remove('drop-ready');if(hit)removeSelected();else if(d.active)selectFood(null);};
 item.addEventListener('pointerup',finish);item.addEventListener('pointercancel',finish);item.addEventListener('lostpointercapture',finish);
}
function refresh(room){
 const c=document.querySelector('[data-room="'+room+'"]'),leaves=opened[room];
 c.classList.toggle('open',leaves.size>0);c.setAttribute('aria-label',sceneCopy()[room]);
 c.dataset.leaf=leaves.size===2?'both':[...leaves][0]||'';
 doorButtons(room).forEach(d=>{const isOpen=leaves.has(d.dataset.leaf);d.classList.toggle('open',isOpen);d.setAttribute('aria-expanded',String(isOpen));d.setAttribute('aria-label',label(room,isOpen,d.dataset.leaf));});
 const closeBtn=c.querySelector('[data-close]');closeBtn.textContent='✓';closeBtn.setAttribute('aria-label',labels.done+' · '+(room==='freezer'?'−18°C':'4°C'));
 stage.dataset.open=['fridge','freezer'].filter(r=>opened[r].size).join(' ');refreshHoliday();if(!opened.fridge.size&&!opened.freezer.size)selectedFood=null;syncFoodControls();
}
function reset(){
 selectedFood=null;
 for(const room of ['fridge','freezer']){for(const leaf of opened[room])window.dispatchEvent(new CustomEvent('fridge-close',{detail:{room,leaf}}));opened[room].clear();}
 focus=null;refresh('fridge');refresh('freezer');camera.style.transform='';stage.dataset.focus='';back.hidden=true;title.textContent=labels.fridge;hint.textContent=sceneCopy().overview;window.dispatchEvent(new Event('fridge-layout'));
}
function cameraTo(room){
 const r=stage.getBoundingClientRect(),fr=document.querySelector('.fridge'),comp=document.querySelector('[data-room="'+room+'"]');const sw=r.width,w=fr.offsetWidth,h=fr.offsetHeight;const baseY=comp.offsetTop+comp.offsetHeight/2-h/2;
 const leaves=opened[room],isOpen=leaves.size>0,both=room==='fridge'&&leaves.size===2;
 const upperVisible=opened.fridge.size>0,lowerVisible=opened.freezer.size>0;
 // Keep the entire opened appliance framed when moving between compartments,
 // especially the protruding drawer. Focus is still recorded independently.
 const showWhole=room==='freezer'&&upperVisible||room==='fridge'&&lowerVisible;
 const scale=showWhole?Math.min(sw*(opened.fridge.size===2?.55:.68)/w,r.height*.79/(h*(lowerVisible?1.21:1)),1.15):Math.min(1.45,sw*(both?.56:isOpen?.65:.82)/w);
 const dx=!showWhole&&room==='fridge'&&isOpen&&!both?(leaves.has('right')?-sw*.085:sw*.085):0,dy=showWhole?(lowerVisible?-h*.085*scale:0):-baseY*scale;camera.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')';
}
function updateHint(room){const n=opened[room].size,copy=sceneCopy();hint.textContent=room==='freezer'?(n?copy.freezerOpen:copy.freezerClosed):(n===2?copy.both:n===1?copy.one:copy.closed);}
function zoom(room){focus=room;stage.dataset.focus=room;cameraTo(room);back.hidden=false;title.textContent=sceneCopy()[room];refresh('fridge');refresh('freezer');updateHint(room);}
function close(room,leaf){
 const targets=leaf?[leaf]:[...opened[room]];
 for(const l of targets){if(opened[room].delete(l))window.dispatchEvent(new CustomEvent('fridge-close',{detail:{room,leaf:l}}));}
 refresh(room);if(focus===room){cameraTo(room);updateHint(room);}window.dispatchEvent(new Event('fridge-layout'));if(targets.length)haptic();
}
function act(room,leaf){
 if(focus!==room){zoom(room);haptic();return;}
 if(opened[room].has(leaf)){close(room,leaf);return;}
 openDoor(room,leaf);
}
function openDoor(room,leaf){if(opened[room].has(leaf))return;opened[room].add(leaf);refresh(room);cameraTo(room);updateHint(room);window.dispatchEvent(new CustomEvent('fridge-open',{detail:{room,leaf}}));haptic();}
function dragProgress(start,room,leaf,dx,dy,span){const projected=room==='freezer'?dy:(leaf==='left'?-dx:dx);return clamp01(start+projected/span);}
function bindDoor(el){const room=el.dataset.door,leaf=el.dataset.leaf;let skip=false;
 el.addEventListener('pointerdown',e=>{if(!e.isTrusted||!e.isPrimary||e.button!==0||doorDrag)return;skip=false;doorDrag={el,room,leaf,pointer:e.pointerId,x:e.clientX,y:e.clientY,start:opened[room].has(leaf)?1:0,span:Math.max(48,Math.min(110,stage.clientWidth*.24)),active:false,progress:0};el.setPointerCapture(e.pointerId);});
 el.addEventListener('pointermove',e=>{const d=doorDrag;if(!d||d.el!==el||d.pointer!==e.pointerId)return;const dx=e.clientX-d.x,dy=e.clientY-d.y,main=room==='freezer'?Math.abs(dy):Math.abs(dx),cross=room==='freezer'?Math.abs(dx):Math.abs(dy);if(!d.active){if(main<10||main<cross*1.25)return;d.active=true;skip=true;if(focus!==room)zoom(room);el.classList.add('door-dragging');el.closest('.comp').classList.add('door-preview');}d.progress=dragProgress(d.start,room,leaf,dx,dy,d.span);el.style.setProperty('--drag-p',String(d.progress));el.style.setProperty('--drag-x',String(1-1.59*d.progress));el.style.setProperty('--drag-skew',(leaf==='left'?-1.5:1.5)*d.progress+'deg');el.style.setProperty('--drag-y',85*d.progress+'%');el.style.setProperty('--drag-scale',String(1+.04*d.progress));el.dataset.dragSide=d.progress>=.63?'inside':'outside';window.dispatchEvent(new Event('fridge-layout'));});
 const finish=e=>{const d=doorDrag;if(!d||d.el!==el||d.pointer!==e.pointerId)return;doorDrag=null;if(!d.active)return;const commit=e.type==='pointerup',next=commit?(d.start===0?d.progress>.42:d.progress>.58):!!d.start;el.classList.remove('door-dragging');el.closest('.comp').classList.remove('door-preview');delete el.dataset.dragSide;for(const k of ['--drag-p','--drag-x','--drag-skew','--drag-y','--drag-scale'])el.style.removeProperty(k);if(next&&!d.start)openDoor(room,leaf);else if(!next&&d.start)close(room,leaf);else window.dispatchEvent(new Event('fridge-layout'));};
 el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish);el.addEventListener('lostpointercapture',finish);
 el.addEventListener('click',()=>{if(skip){skip=false;return;}act(room,leaf);});
}
document.querySelectorAll('[data-door]').forEach(bindDoor);
document.querySelectorAll('[data-close]').forEach(e=>e.addEventListener('click',()=>close(e.dataset.close)));back.addEventListener('click',reset);
let lastStageSize=[stage.clientWidth,stage.clientHeight],pendingCamera=0;
function syncCamera(){if(pendingCamera)return;pendingCamera=requestAnimationFrame(()=>{pendingCamera=0;const size=[stage.clientWidth,stage.clientHeight];if(size[0]===lastStageSize[0]&&size[1]===lastStageSize[1])return;lastStageSize=size;if(focus)cameraTo(focus);window.dispatchEvent(new Event('fridge-layout'));});}
if('ResizeObserver' in window)new ResizeObserver(syncCamera).observe(stage);else window.addEventListener('resize',syncCamera);
refresh('fridge');refresh('freezer');

function update(data){if(!data||!Array.isArray(data.items)||typeof data.labels!=='object')return;const previous=new Set(inventory.map(x=>x.id));const initial=revision===null;inventory=data.items.filter(x=>typeof x.id==='string'&&typeof x.name==='string').slice(0,10000).map(x=>({id:x.id.slice(0,200),name:x.name.slice(0,240),remove:typeof x.remove==='string'?x.remove.slice(0,400):x.name.slice(0,240)}));arriving=new Set(initial?[]:inventory.filter(x=>!previous.has(x.id)).map(x=>x.id));revision=typeof data.revision==='number'?data.revision:null;if(data.feedback&&typeof data.feedback==='string')status(data.feedback.slice(0,400));if(selectedFood&&!inventory.some(x=>x.id===selectedFood))selectedFood=null;labels={...labels,...data.labels};locale=typeof data.locale==='string'?data.locale:'en';holiday=data.holiday&&typeof data.holiday.title==='string'&&typeof data.holiday.greeting==='string'?data.holiday:null;document.documentElement.lang=locale;if(typeof data.reduceMotion==='boolean')window.dispatchEvent(new CustomEvent('fridge-reduced-motion',{detail:{reduced:data.reduceMotion}}));document.documentElement.dataset.theme=data.dark===true?'dark':'light';document.documentElement.dataset.embedded=String(parent!==window);document.body.classList.toggle('dark',data.dark===true);stage.setAttribute('aria-label',labels.pantry);back.setAttribute('aria-label',labels.pantry);by('motion').setAttribute('aria-label',labels.pantry+' · ⏯');refresh('fridge');refresh('freezer');title.textContent=focus?sceneCopy()[focus]:labels.fridge;if(focus)updateHint(focus);else hint.textContent=sceneCopy().overview;render();}
window.FridgeScene={update};
setInterval(refreshHoliday,1000);document.addEventListener('visibilitychange',refreshHoliday);
window.addEventListener('message',e=>{if(e.source===parent&&e.data?.type==='fridge-scene-state')update(e.data);});
if(parent!==window)parent.postMessage({type:'fridge-scene-ready'},'*');
render();
})();
