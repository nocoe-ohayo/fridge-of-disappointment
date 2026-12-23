(() => {
'use strict';
const canvas=document.createElement('canvas');canvas.id='physical-vapor';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);
const app=document.querySelector('.app');
const ctx=canvas.getContext('2d',{alpha:true}),off=document.createElement('canvas'),o=off.getContext('2d',{alpha:true}),cold=document.querySelector('#cold'),mode=document.querySelector('#mode'),fps=document.querySelector('#fps'),motion=document.querySelector('#motion'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
if(!ctx||!o||!window.FrostFluid)return;
let fluid,W,H,image,box,paused=reduce.matches,frame=0,last=0,acc=0,simTime=0,frameCount=0,windowStart=performance.now(),obstacles=0,lastMaskAt=0;
let nativeReduced=null,manualPause=null,screenVisible=true,layoutDirty=true,maskBuffer=null;
const sources=new Map();
const key=(room,leaf)=>room+":"+leaf;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let material=null,rendererTried=false,gpuActive=false;
let viewportW=0,viewportH=0,pixelRatio=0;
function resize(){
 const vw=document.documentElement.clientWidth,vh=app.offsetHeight,pixel=Math.min(devicePixelRatio||1,1.5);
 if(vw<1||vh<1)return false;
 if(fluid&&vw===viewportW&&vh===viewportH&&pixel===pixelRatio)return true;
 const prior=fluid,oldVW=viewportW,oldVH=viewportH;viewportW=vw;viewportH=vh;pixelRatio=pixel;
 canvas.width=Math.round(vw*pixel);canvas.height=Math.round(vh*pixel);canvas.style.width=vw+'px';canvas.style.height=vh+'px';
 const cell=Math.max(4.8,Math.sqrt(vw*vh/(material?16000:10000)));W=Math.max(24,Math.ceil(vw/cell));H=Math.max(30,Math.ceil(vh/cell));fluid=new FrostFluid(W,H);
 // Keep transported vapor alive when Safari's browser chrome changes the
 // visible height; resample in CSS-pixel coordinates, not stretched screen %.
 if(prior&&oldVW&&oldVH){const pw=prior.w,ph=prior.h;for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){
  const px=x*vw/W*pw/oldVW,py=y*vh/H*ph/oldVH;if(px>=pw-1||py>=ph-1)continue;const ix=Math.floor(px),iy=Math.floor(py),fx=px-ix,fy=py-iy,k=iy*pw+ix,j=y*W+x;
  for(const prop of ['d','u','v']){const a=prior[prop];fluid[prop][j]=((a[k]*(1-fx)+a[k+1]*fx)*(1-fy)+(a[k+pw]*(1-fx)+a[k+pw+1]*fx)*fy)*(prop==='u'?W*oldVW/(pw*vw):prop==='v'?H*oldVH/(ph*vh):1);}
 }}
 off.width=W*2;off.height=H*2;image=o.createImageData(W*2,H*2);maskBuffer=new Uint8Array(W*H);geometry=[];mask();return true;
}
function ensureFluid(){
 // Closed, hidden and reduced-motion scenes do not create a GPU context or solver.
 if(!rendererTried){rendererTried=true;try{material=window.createFrostVolume?.()||null;}catch{material=null;}}
 return resize();
}
// This canvas is a document-space layer and scrolls in the same compositor
// subtree as the refrigerator. Subtract its rectangle from each element
// rect: pure page scrolling cancels out before rasterization. No scroll-time
// density shifting or asynchronous fixed-overlay collision-mask reconstruction.
function rect(el,origin=canvas.getBoundingClientRect()){const r=el.getBoundingClientRect();return {left:r.left-origin.left,top:r.top-origin.top,right:r.right-origin.left,bottom:r.bottom-origin.top,width:r.width,height:r.height};}
function intersect(a,b){
 const left=Math.max(a.left,b.left),top=Math.max(a.top,b.top),right=Math.min(a.right??a.left+a.width,b.right??b.left+b.width),bottom=Math.min(a.bottom??a.top+a.height,b.bottom??b.top+b.height);
 return {left,top,right,bottom,width:Math.max(0,right-left),height:Math.max(0,bottom-top)};
}
function visibleClip(el,stageRect,origin){
 if(!el.closest('#cold'))return null;
 const cavity=el.closest('.cavity');
 return cavity?intersect(stageRect,rect(cavity,origin)):stageRect;
}
function contains(r,x,y){return !r||(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom);}
function colliders(){
 const origin=canvas.getBoundingClientRect(),out=[],stageRect=rect(cold,origin),cavityVisibility=new Map();
 for(const el of document.querySelectorAll('[data-collider]')){
 if(el.hidden||el.closest('[hidden]'))continue;
 const cavity=el.closest('.cavity');if(cavity){if(!cavityVisibility.has(cavity))cavityVisibility.set(cavity,getComputedStyle(cavity).visibility);if(cavityVisibility.get(cavity)==='hidden')continue;}
 let r=rect(el,origin);const fkind=el.dataset.foodKind;
 if(fkind){const svg=el.querySelector('svg');if(svg){const a=rect(svg,origin),b={egg:[.06,.25,.94,.94],tomato:[.08,.20,.94,.95],milk:[.23,.06,.76,.97],cheese:[.08,.19,.93,.89],carrot:[.26,.03,.77,.94],peas:[.12,.15,.87,.93],chicken:[.05,.19,.95,.95],ice:[.14,.08,.92,.96]}[fkind]||[.23,.16,.78,.92];r={left:a.left+a.width*b[0],top:a.top+a.height*b[1],width:a.width*(b[2]-b[0]),height:a.height*(b[3]-b[1]),bottom:a.top+a.height*b[3]};}}
 const clip=visibleClip(el,stageRect,origin);if(clip){const v=intersect(r,clip);if(v.width<2||v.height<2)continue;}
 if(r.width<2||r.height<2||r.bottom<0||r.top>viewportH)continue;
 const type=el.dataset.collider||'round';let radius=parseFloat(getComputedStyle(el).borderTopLeftRadius)||0;
 if(type==='shelf')radius=1.5;if(type==='food')radius=Math.min(r.width,r.height)*.12;if(type==='logo')radius=6;
 out.push({x:r.left,y:r.top,w:r.width,h:r.height,radius:Math.min(radius,r.width*.5,r.height*.5),type,clip});
 }
 // A moving door is a narrow physical slab in its projected position, not a giant axis-aligned box.
 for(const el of document.querySelectorAll('.comp .door')){const r=rect(el,origin),v=intersect(r,stageRect);if(v.width>1&&v.height>4)out.push({x:r.left,y:r.top,w:r.width,h:r.height,radius:Math.min(8,r.width*.15),type:'door',clip:stageRect});}
 return {out,origin,stageRect};
}
let geometry=[];
function sameClip(a,b){return a===b||!!a&&!!b&&a.left===b.left&&a.top===b.top&&a.right===b.right&&a.bottom===b.bottom;}
function sameGeometry(a,b){return a.length===b.length&&a.every((r,i)=>{const q=b[i];return r.x===q.x&&r.y===q.y&&r.w===q.w&&r.h===q.h&&r.radius===q.radius&&r.type===q.type&&sameClip(r.clip,q.clip);});}
function mask(){
 if(!fluid)return;
 const {out,origin,stageRect}=colliders(),visible=[...sources.values()];
 box=visible.length?intersect(rect(document.querySelector('[data-cavity="'+visible[visible.length-1].room+'"]'),origin),stageRect):null;
 if(box&&(!box.width||!box.height))box=null;
 layoutDirty=false;
 // Identical projected geometry leaves the physical obstacle mask unchanged.
 // During actual door/drag transitions the exact geometry is still rasterized.
 if(sameGeometry(geometry,out))return;
 geometry=out;obstacles=geometry.length;
 const m=maskBuffer,sx=W/viewportW,sy=H/viewportH;m.fill(0);
 for(const r of geometry){const x0=Math.max(0,Math.floor(r.x*sx)),x1=Math.min(W,Math.ceil((r.x+r.w)*sx)),y0=Math.max(0,Math.floor(r.y*sy)),y1=Math.min(H,Math.ceil((r.y+r.h)*sy));for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
 const px=(x+.5)/sx,py=(y+.5)/sy;if(!contains(r.clip,px,py))continue;let inside;if(r.type==='ellipse'){inside=((px-r.x-r.w/2)/(r.w/2))**2+((py-r.y-r.h/2)/(r.h/2))**2<=1;}else{const cx=clamp(px,r.x+r.radius,r.x+r.w-r.radius),cy=clamp(py,r.y+r.radius,r.y+r.h-r.radius);inside=(px-cx)**2+(py-cy)**2<=r.radius*r.radius+.01&&px>=r.x&&px<=r.x+r.w&&py>=r.y&&py<=r.y+r.h;}if(inside)m[y*W+x]=1;}}
 fluid.setObstacleMask(m);
}
function release(room,leaf){sources.set(key(room,leaf),{room,leaf,start:simTime});layoutDirty=true;start();}
function emit(dt){
 const origin=canvas.getBoundingClientRect(),strength=sources.size>1?.85:1,stageRect=rect(cold,origin);
 for(const {room,leaf,start} of sources.values()){
  const age=simTime-start,box=rect(document.querySelector('[data-cavity="'+room+'"]'),origin);
  if(age<0||age>12.5||!box.width)continue;
 const sx=W/viewportW,sy=H/viewportH;
 // Only inject aerosol through the on-screen aperture; the draw mask is
 // deliberately not global so existing free vapor may still drift around UI.
 const view=intersect(stageRect,box);
 if(view.width<4||view.height<4)continue;
 const addVisible=(x,y,r,d,u,v)=>{
  const px=x/sx,py=y/sy;
  if(!contains(view,px,py))return;
  const edge=Math.min((px-stageRect.left)*sx,(stageRect.right-px)*sx,(py-stageRect.top)*sy,(stageRect.bottom-py)*sy);
  if(edge<1.2)return;
  fluid.add(x,y,Math.min(r,edge*.82),d,u,v);
 };
 const half=room==='fridge';const left=box.left+(half&&leaf==='right'?box.width*.5:0),span=box.width*(half?.5:1);
 const apertureX=left+span*.5;
 const burst=age<1.8?1.5:Math.max(0,1.15*(1-(age-1.8)/10.7)**1.4);
 // The initially cold cavity is already full; the opening releases dense condensation,
 // then gravity and pressure move it past the shelf rails and around the door.
 for(let n=0;n<9;n++){const j=(n-4)/8,px=(apertureX+j*span*.92)*sx,phase=.55+.45*Math.sin(n*2.13+simTime*4.4)**2,r=Math.max(1.6,span*sx*.075);
  for(const [fraction,mass,down] of [[.14,.75,.42],[.48,.60,.75],[.87,1,1.1]]){
   const yy=(box.top+box.height*fraction)*sy+Math.sin(n+simTime*2.2)*.4;if(yy<0||yy>H)continue;
   addVisible(px,yy,r,dt*34.8*burst*strength*phase*mass,j*dt*18*burst,dt*43*down*burst);
  }
 }
 if(age<2.4){const edge=leaf==='left'?left+span*.15:left+span*.85;for(let k=0;k<4;k++){let yy=(box.top+box.height*(.12+k*.23))*sy;addVisible(edge*sx,yy,Math.max(2,span*sx*.16),dt*26*burst*strength,dt*(leaf==='left'?-32:32),dt*(18+k*9)*burst);}}
}
}
// Render the advected density as a thin aerosol with domain-warped wisps.
function hash(x,y){let m=Math.imul(x,374761393)+Math.imul(y,668265263);m=Math.imul(m^(m>>>13),1274126177);return ((m^(m>>>16))>>>0)/4294967295;}
function noise(x,y){let ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);let a=hash(ix,iy),b=hash(ix+1,iy),c=hash(ix,iy+1),d=hash(ix+1,iy+1);return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy;}
function draw(){let dark=document.body.classList.contains('dark');const gpu=material?.draw(fluid,canvas.width,canvas.height,simTime,dark,box?[ (box.left+box.width*.5)/viewportW,(box.top+box.height*.4)/viewportH ]:null);gpuActive=!!gpu;if(!gpu){const {d,solid,u,v}=fluid,data=image.data,ow=W*2,oh=H*2;
 for(let yy=0;yy<oh;yy++){const sy=yy/2,iy=Math.floor(sy),fy=sy-iy,iy1=Math.min(H-1,iy+1);for(let xx=0;xx<ow;xx++){
  const sx=xx/2,ix=Math.floor(sx),fx=sx-ix,ix1=Math.min(W-1,ix+1),k=iy*W+ix,k1=iy*W+ix1,k2=iy1*W+ix,k3=iy1*W+ix1,j=(yy*ow+xx)*4;
  const tx=fx*fx*(3-2*fx),ty=fy*fy*(3-2*fy);let mass=(d[k]*(1-tx)+d[k1]*tx)*(1-ty)+(d[k2]*(1-tx)+d[k3]*tx)*ty;
  if(mass<.008||solid[Math.min(H-1,Math.round(sy))*W+Math.min(W-1,Math.round(sx))]){data[j+3]=0;continue;}
  // Local wind bends the fine structure; the physical density itself still controls its location.
  // Multiple optically overlapping vapor layers. Lighting is an approximation
  // of scattering in water-droplet mist; transport and collisions remain physical.
  const ux=(u[k]*(1-fx)+u[k1]*fx)*(1-fy)+(u[k2]*(1-fx)+u[k3]*fx)*fy,vy=(v[k]*(1-fx)+v[k1]*fx)*(1-fy)+(v[k2]*(1-fx)+v[k3]*fx)*fy;const t=simTime,px=sx-ux*.34+t*.16,py=sy-vy*.34-t*.75;
  const coarse=noise(px*.13,py*.16),curlX=noise(px*.20+5.3,py*.24)*3.2,curlY=noise(px*.23,py*.19+8.2)*3.1;
  const a=noise(px*.28+curlX,py*.39+curlY),b=noise(px*.58+curlX*1.2,py*.74-curlY*.9);
  const c=noise(px*.24-curlY+17.6,py*.34+curlX-9.1);
  const filament=clamp((a*.66+b*.11+c*.23-.23)*1.55,0.02,1);
  const billow=clamp((coarse*.36+c*.64-.22)*1.6,0,1);
  const layer1=1-Math.exp(-mass*(.24+filament*1.30));
  const layer2=1-Math.exp(-mass*billow*.67);
  const optical=1-(1-layer1)*(1-layer2);
  // A soft shaded underside and illuminated rim give the rolling plumes depth.
  const ky=Math.max(0,iy-2)*W+Math.max(0,ix-1),ky1=Math.max(0,iy-2)*W+Math.min(W-1,ix),ky2=Math.max(0,iy-1)*W+Math.max(0,ix-1),ky3=Math.max(0,iy-1)*W+Math.min(W-1,ix);const sd=(d[ky]*(1-fx)+d[ky1]*fx)*(1-fy)+(d[ky2]*(1-fx)+d[ky3]*fx)*fy;
  const shadow=clamp((mass-sd)*.29+.25,0,.75);
  const lit=clamp(.36+filament*.47+billow*.22-shadow*.29,0,1);const bx=box?(box.left+box.width*.5)*W/viewportW:-100,by=box?(box.top+box.height*.4)*H/viewportH:-100;const coldLight=box?Math.exp(-((sx-bx)**2+(sy-by)**2)/Math.max(1,W*H*.032))*.58:0;
  data[j]=Math.round((dark?163+lit*83:108+lit*144)*(1-coldLight*.35)+coldLight*22);
  data[j+1]=Math.round(Math.min(255,(dark?186+lit*66:139+lit*113)+coldLight*15));
  data[j+2]=Math.round(Math.min(255,(dark?194+lit*61:150+lit*104)+coldLight*41));
  data[j+3]=Math.round(Math.min(.70,optical*(.56+filament*.23))*255);
 }}
 o.putImageData(image,0,0);}ctx.clearRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='medium';ctx.drawImage(gpu||off,0,0,canvas.width,canvas.height);
 // A second sightline mask keeps interpolation from bleeding into button edges.
 ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='#000';let sx=canvas.width/viewportW,sy=canvas.height/viewportH;
 for(const r of geometry){ctx.save();if(r.clip){ctx.beginPath();ctx.rect(r.clip.left*sx,r.clip.top*sy,r.clip.width*sx,r.clip.height*sy);ctx.clip();}ctx.beginPath();if(r.type==='ellipse')ctx.ellipse((r.x+r.w*.5)*sx,(r.y+r.h*.5)*sy,r.w*sx*.5,r.h*sy*.5,0,0,Math.PI*2);else if(ctx.roundRect)ctx.roundRect(r.x*sx,r.y*sy,r.w*sx,r.h*sy,r.radius*Math.min(sx,sy));else ctx.rect(r.x*sx,r.y*sy,r.w*sx,r.h*sy);ctx.fill();ctx.restore();}
 ctx.restore();
}
function densityAlive(){return !!fluid&&fluid.d.some(d=>d>.008);}
function sourceAlive(){for(const source of sources.values())if(simTime-source.start<=12.5)return true;return false;}
function hasWork(){return sourceAlive()||densityAlive();}
function canRun(){return !paused&&screenVisible&&!document.hidden;}
function idle(){ctx.clearRect(0,0,canvas.width,canvas.height);mode.textContent='·';fps.textContent='待机 · '+obstacles+' 个碰撞体';}
function halt(){cancelAnimationFrame(frame);frame=0;last=0;acc=0;}
function step(t){
 frame=0;if(!canRun())return;
 if(!hasWork()){idle();return;}
 if(!fluid&&!ensureFluid())return;
 const delta=last?Math.min(.066,(t-last)/1000):.033;last=t;acc+=delta;
 if(layoutDirty||t-lastMaskAt>28){mask();lastMaskAt=t;}
 const dt=1/30;let loops=0;while(acc>=dt&&loops<2){simTime+=dt;emit(dt);fluid.step(dt,simTime);acc-=dt;loops++;}
 if(loops){draw();frameCount+=loops;}
 if(t-windowStart>1300){fps.textContent=Math.round(frameCount*1000/(t-windowStart))+' Hz 物理 · '+obstacles+' 个碰撞体';frameCount=0;windowStart=t;}
 mode.textContent=gpuActive?'GPU':'CPU';
 if(!hasWork()){idle();return;}
 frame=requestAnimationFrame(step);
}
function start(){
 if(!frame&&canRun()&&hasWork()){
  last=0;acc=0;frameCount=0;windowStart=performance.now();layoutDirty=true;frame=requestAnimationFrame(step);
 }
}
function applyPause(){
 paused=manualPause??(nativeReduced??reduce.matches);
 motion.setAttribute('aria-pressed',String(paused));document.querySelector('#pauseIcon').setAttribute('d',paused?'M9 5l10 7-10 7Z':'M9 5v14m6-14v14');
 if(paused){halt();mode.textContent='Ⅱ';fps.textContent='已暂停';}else{if(!hasWork())idle();start();}
}
function preferenceChanged(reduced){manualPause=null;nativeReduced=reduced;applyPause();}
window.addEventListener('fridge-open',e=>release(e.detail.room,e.detail.leaf));
window.addEventListener('fridge-close',e=>{if(e.detail)sources.delete(key(e.detail.room,e.detail.leaf));else sources.clear();queueLayout();});
window.addEventListener('fridge-layout',queueLayout);
window.addEventListener('fridge-reduced-motion',e=>{if(typeof e.detail?.reduced==='boolean'&&e.detail.reduced!==nativeReduced)preferenceChanged(e.detail.reduced);});
motion.addEventListener('click',()=>{manualPause=!paused;applyPause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendVisible();else{queueLayout();start();}});
reduce.addEventListener?.('change',()=>preferenceChanged(null));
if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
 const visible=!!entry?.isIntersecting&&entry.intersectionRatio>0;
 if(visible===screenVisible)return;screenVisible=visible;
 if(!visible)suspendVisible();else{queueLayout();start();}
},{threshold:0}).observe(cold);
let resizePending=0;
function suspendVisible(){halt();if(resizePending){cancelAnimationFrame(resizePending);resizePending=0;}clearPointer();}
function queueLayout(){
 layoutDirty=true;
 if(resizePending||!screenVisible||document.hidden)return;
 resizePending=requestAnimationFrame(()=>{
  resizePending=0;
  if(!screenVisible||document.hidden)return;
  if(fluid&&resize()){if(paused||!frame){mask();if(densityAlive())draw();else if(!paused&&!sourceAlive())idle();}}
  // A visible scene that had zero size or no available canvas can retry here.
  start();
 });
}
window.addEventListener('resize',queueLayout);
if('ResizeObserver' in window)new ResizeObserver(queueLayout).observe(app);
window.addEventListener('scroll',()=>{prev=null;},{passive:true});
let prev=null,activePointer=null;
cold.addEventListener('pointerdown',e=>{if(!fluid||!frame||paused||(e.pointerType==='mouse'&&e.button!==0))return;activePointer=e.pointerId;prev=[(e.clientX-canvas.getBoundingClientRect().left)*W/viewportW,(e.clientY-canvas.getBoundingClientRect().top)*H/viewportH];},{passive:true});
window.addEventListener('pointermove',e=>{if(paused||!fluid||!frame||activePointer!==e.pointerId||!e.buttons){prev=null;return;}let p=[(e.clientX-canvas.getBoundingClientRect().left)*W/viewportW,(e.clientY-canvas.getBoundingClientRect().top)*H/viewportH];if(prev){let dx=clamp((p[0]-prev[0])*6,-15,15),dy=clamp((p[1]-prev[1])*6,-15,15);fluid.add(p[0],p[1],3.2,0,dx,dy);}prev=p;},{passive:true});
const clearPointer=()=>{prev=null;activePointer=null;};window.addEventListener('pointerup',clearPointer,{passive:true});window.addEventListener('pointercancel',clearPointer,{passive:true});
document.querySelector('#theme')?.addEventListener('click',queueLayout);
applyPause();
})();
