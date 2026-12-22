'use strict';

/* The field stores displacement vectors and a Fresnel reflection coefficient,
   not image pixels. Live backdrop pixels are sampled by the compositor. */
const OPTICAL_SCALE = .36;
const clampOptical = (n,min,max) => Math.min(max,Math.max(min,n));
const smoothOptical = (a,b,x) => { const v=clampOptical((x-a)/(b-a),0,1); return v*v*(3-2*v); };
function traceLensSample(u,v,aspect,ior=1.46) {
  const x=(u-.5)*aspect, y=v-.5;
  const cap=Math.max(0,(aspect-1)/2), qx=x-clampOptical(x,-cap,cap), qy=y;
  const distance=Math.hypot(qx,qy), r=distance*2;
  if (distance<1e-8 || r>=1) return [.5,.5,0];
  const nx=qx/distance, ny=qy/distance;
  const slope=.64*r/Math.sqrt(Math.max(.045,1-r*r));
  const theta=Math.atan(slope);
  // A monotone radial sampling profile prevents foldovers/caustic aliasing
  // on tiny UI glyphs. Refraction strength is derived from the index.
  const strength=clampOptical((ior-1)*.46,.12,.24);
  const fade=1-smoothOptical(.91,1,r);
  const shift=.5*r*strength*(1-Math.pow(r,6));
  const r0=((ior-1)/(ior+1))**2;
  const fresnel=r0+(1-r0)*(1-Math.cos(theta))**5;
  const light=.35+.65*Math.max(0,-.58*nx-.82*ny);
  const reflection=clampOptical(fresnel*light*.8*smoothOptical(.68,.95,r)*fade,0,.20);
  return [clampOptical(.5-nx*shift/(aspect*OPTICAL_SCALE),0,1),
    clampOptical(.5-ny*shift/(aspect*OPTICAL_SCALE),0,1),reflection];
}
function createFieldRenderer() {
  const canvas=document.createElement('canvas');
  canvas.width=384; canvas.height=192;
  let gl;
  try { gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true}); } catch {}
  if (gl) {
    try {
      const vertex='attribute vec2 p; varying vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
      const fragment=`
        precision highp float;
        varying vec2 uv;
        uniform float aspect;
        uniform float ior;
        void main(){
          vec2 xy=(vec2(uv.x,1.-uv.y)-.5)*vec2(aspect,1.);
          float cap=max(0.,(aspect-1.)/2.);
          vec2 q=vec2(xy.x-clamp(xy.x,-cap,cap),xy.y);
          float d=length(q), r=d*2.;
          if(d<.000001 || r>=1.) {gl_FragColor=vec4(.5,.5,0.,1.);return;}
          vec2 n=q/d;
          float slope=.64*r/sqrt(max(.045,1.-r*r));
          float theta=atan(slope);
          float strength=clamp((ior-1.)*.46,.12,.24);
          float fade=1.-smoothstep(.91,1.,r);
          float shift=.5*r*strength*(1.-pow(r,6.));
          float r0=pow((ior-1.)/(ior+1.),2.);
          float fresnel=r0+(1.-r0)*pow(1.-cos(theta),5.);
          float light=.35+.65*max(0.,dot(n,vec2(-.58,-.82)));
          float reflectance=clamp(fresnel*light*.8*smoothstep(.68,.95,r)*fade,0.,.20);
          vec2 field=.5-n*shift/(aspect*.36);
          gl_FragColor=vec4(clamp(field,0.,1.),reflectance,1.);
        }`;
      const compile=(type,src)=>{
        const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw new Error('optical shader unavailable');
        return shader;
      };
      const program=gl.createProgram();
      gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
      gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('optical shader unavailable');
      gl.useProgram(program);
      const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const pos=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
      const aspectLocation=gl.getUniformLocation(program,'aspect'), iorLocation=gl.getUniformLocation(program,'ior');
      return {backend:'webgl',render(aspect,ior){
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.uniform1f(aspectLocation,aspect);gl.uniform1f(iorLocation,ior);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        return canvas.toDataURL('image/png');
      }};
    } catch {}
  }
  // Same analytic ray model on devices without a WebGL context.
  const fallback=document.createElement('canvas');fallback.width=384;fallback.height=192;
  const ctx=fallback.getContext('2d');
  return {backend:'cpu-field',render(aspect,ior){
    const data=ctx.createImageData(fallback.width,fallback.height);
    for(let y=0;y<fallback.height;y++)for(let x=0;x<fallback.width;x++){
      const sample=traceLensSample((x+.5)/fallback.width,(y+.5)/fallback.height,aspect,ior);
      const at=(y*fallback.width+x)*4;
      data.data[at]=Math.round(sample[0]*255);
      data.data[at+1]=Math.round(sample[1]*255);
      data.data[at+2]=Math.round(sample[2]*255);
      data.data[at+3]=255;
    }
    ctx.putImageData(data,0,0);return fallback.toDataURL('image/png');
  }};
}
function createLensOptics() {
  const ns='http://www.w3.org/2000/svg';
  const node=(name,attrs={})=>{
    const el=document.createElementNS(ns,name);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));
    return el;
  };
  const svg=node('svg',{class:'glass-definitions',width:0,height:0,'aria-hidden':'true',focusable:'false'});
  const defs=node('defs');
  const renderer=createFieldRenderer();
  const registry=new Map();
  for(const kind of ['segment','dock']){
    const filter=node('filter',{id:'glass-optics-'+kind,x:0,y:0,width:1,height:1,filterUnits:'objectBoundingBox',primitiveUnits:'objectBoundingBox','color-interpolation-filters':'sRGB'});
    const maps=new Map();
    for(const [channel,index] of [['neutral',1.46],['red',1.445],['blue',1.475]]){
      const image=node('feImage',{href:renderer.render(kind==='dock'?2.1:4,index),x:0,y:0,width:1,height:1,preserveAspectRatio:'none',result:'field-'+channel});
      maps.set(channel,{image,index});
      filter.append(image,node('feDisplacementMap',{in:'SourceGraphic',in2:'field-'+channel,scale:OPTICAL_SCALE,xChannelSelector:'R',yChannelSelector:'G',result:'ray-'+channel}));
    }
    // Separate physically close wavelengths and blend into the neutral ray.
    for(const [channel,source,values] of [
      ['r','red','1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
      ['g','neutral','0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
      ['b','blue','0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']]){
      filter.append(node('feColorMatrix',{in:'ray-'+source,type:'matrix',values,result:channel}));
    }
    filter.append(node('feBlend',{in:'r',in2:'g',mode:'screen',result:'rg'}),
      node('feBlend',{in:'rg',in2:'b',mode:'screen',result:'spectrum'}),
      node('feComposite',{in:'spectrum',in2:'ray-neutral',operator:'arithmetic',k1:0,k2:.15,k3:.85,k4:0,result:'refraction'}),
      node('feColorMatrix',{in:'field-neutral',type:'matrix',values:'0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 1 0 0',result:'reflection'}),
      node('feComposite',{in:'reflection',in2:'refraction',operator:'over'}));
    defs.append(filter);registry.set(kind,{maps,aspect:kind==='dock'?2.1:4});
  }
  svg.append(defs);document.body.prepend(svg);
  return {backend:renderer.backend,update(kind,width,height){
    if(!Number.isFinite(width)||!Number.isFinite(height)||height<=0)return;
    const aspect=Math.max(1,width/height), entry=registry.get(kind);
    if(Math.abs(entry.aspect-aspect)<.025)return;
    entry.aspect=aspect;
    for(const {image,index} of entry.maps.values()) image.setAttribute('href',renderer.render(aspect,index));
  }};
}

// Semi-implicit spring integration. A velocity-dependent target deforms the
// optical surface while its position responds independently to the finger.
function advanceElastic(value,velocity,target,dt) {
  const speed=velocity+(320*(target-value)-22*velocity)*dt;
  return [value+speed*dt,speed];
}
function bindGlassSwitch(group, selected, optics) {
  const choices = [...group.querySelectorAll('button')];
  const kind=group.classList.contains('tab-bar')?'dock':'segment';
  group.dataset.opticsBackend=optics.backend;
  if (choices.length !== 2) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const threshold = 6; // pointer movement threshold, physical CSS pixels
  let pointer = null;
  let ignoreClickUntil = 0;
  const jelly={x:1,y:1,vx:0,vy:0,frame:0,lastTime:0,visual:0};
  const index = () => Math.max(0, choices.findIndex(selected));
  const position = value => {
    group.style.setProperty('--lens-position', String(value));
    if (!pointer?.geometry) return;
    const {baseWidth,baseHeight,rects} = pointer.geometry;
    const width=baseWidth*jelly.x, height=baseHeight*jelly.y;
    const [first,last] = pointer.centers;
    const cx = first+(last-first)*value;
    for (let index=0;index<choices.length;index++) {
      const choice=choices[index], rect=rects[index];
      choice.style.setProperty('--lens-mask-width',width+'px');
      choice.style.setProperty('--lens-mask-height',height+'px');
      choice.style.setProperty('--lens-mask-x',(cx-rect.left-width/2)+'px');
      choice.style.setProperty('--lens-mask-y',((rect.height-height)/2)+'px');
    }
  };
  const paintJelly=()=>{
    group.style.setProperty('--jelly-x',String(jelly.x));
    group.style.setProperty('--jelly-y',String(jelly.y));
  };
  const animateJelly = now => {
    jelly.frame=0;
    const dt=Math.min(.032,Math.max(.002,jelly.lastTime?(now-jelly.lastTime)/1000:.016));
    jelly.lastTime=now;
    if(reduce.matches) {
      jelly.x=jelly.y=1; jelly.vx=jelly.vy=0;paintJelly();
      if(pointer?.dragging) position(pointer.fraction);
      delete group.dataset.lensSettling;
      return;
    }
    let targetX=1,targetY=1;
    if(pointer) {
      pointer.speed*=Math.exp(-dt*8);
      const pull=Math.min(.19,Math.abs(pointer.speed)*.14);
      targetX=pointer.geometry.pressX*(1+pull);
      targetY=pointer.geometry.pressY*(1-pull*.60);
    }
    [jelly.x,jelly.vx]=advanceElastic(jelly.x,jelly.vx,targetX,dt);
    [jelly.y,jelly.vy]=advanceElastic(jelly.y,jelly.vy,targetY,dt);
    jelly.x=clampOptical(jelly.x,.88,1.70);jelly.y=clampOptical(jelly.y,.85,1.55);
    paintJelly();
    if(pointer) {
      if(pointer.dragging) {
        // A short inertia tail follows the actual pointer continuously.
        jelly.visual+=(pointer.fraction-jelly.visual)*(1-Math.exp(-dt*38));
        position(jelly.visual);
      } else position(index());
    }
    const moving=pointer || Math.abs(jelly.x-1)+Math.abs(jelly.y-1)+Math.abs(jelly.vx)+Math.abs(jelly.vy)>.005;
    if(moving) jelly.frame=requestAnimationFrame(animateJelly);
    else {jelly.x=jelly.y=1;jelly.vx=jelly.vy=0;paintJelly();delete group.dataset.lensSettling;jelly.lastTime=0;}
  };
  const startJelly=()=>{
    if(!jelly.frame){jelly.lastTime=0;jelly.frame=requestAnimationFrame(animateJelly);}
  };
  const sync = () => {
    group.dataset.lensIndex = String(index());
    if (!pointer?.dragging) { jelly.visual=index(); position(index()); }
  };
  group.classList.add('glass-switch');
  if (group.classList.contains('tab-bar')) {
    const material = document.createElement('div');
    material.className = 'glass-dock-material';
    material.setAttribute('aria-hidden','true');
    group.prepend(material);
  }
  // Decorative ink is clipped by the moving lens. The original buttons alone
  // receive input and accessibility focus. No bitmap or duplicate controls.
  const inkLayer = document.createElement('div');
  inkLayer.className = 'glass-ink-layer';
  inkLayer.setAttribute('aria-hidden','true');
  const inkField = document.createElement('div');
  inkField.className = 'glass-ink-field';
  inkLayer.append(inkField);
  const ink = choices.map(() => {
    const item = document.createElement('div');
    item.className = 'glass-ink-item';
    inkField.append(item);
    return item;
  });
  group.append(inkLayer);
  const syncInk = () => {
    const bounds = group.getBoundingClientRect();
    choices.forEach((choice,i) => {
      const item = ink[i], rect = choice.getBoundingClientRect(), style = getComputedStyle(choice);
      Object.assign(item.style, {
        left: (rect.left-bounds.left-group.clientLeft)+'px',
        top: (rect.top-bounds.top-group.clientTop)+'px',
        width: rect.width+'px', height: rect.height+'px',
        font: style.font, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing,
        padding: style.padding, gap: style.gap,
        flexDirection: style.flexDirection, textAlign: style.textAlign
      });
      item.replaceChildren(...[...choice.childNodes].map(child=>child.cloneNode(true)));
    });
  };
  sync();
  syncInk();
  const observer = new MutationObserver(()=>{sync();syncInk();});
  choices.forEach(choice => observer.observe(choice, {attributes:true,attributeFilter:['aria-pressed','aria-current'],childList:true,characterData:true,subtree:true}));
  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(syncInk);
    resize.observe(group);
    choices.forEach(choice => resize.observe(choice));
  } else window.addEventListener('resize',syncInk);
  group.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.target.closest('button') || pointer) return;
    const centers = choices.map(choice => {
      const bounds = choice.getBoundingClientRect();
      return bounds.left + bounds.width / 2;
    });
    const lens=getComputedStyle(group,'::before'), groupStyle=getComputedStyle(group);
    const geometry={
      baseWidth:parseFloat(lens.width), baseHeight:parseFloat(lens.height),
      pressX:Number(groupStyle.getPropertyValue('--lens-press-scale-x')),
      pressY:Number(groupStyle.getPropertyValue('--lens-press-scale-y')),
      rects:choices.map(choice=>choice.getBoundingClientRect())
    };
    pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, centers, geometry, dragging:false, fraction:index(), speed:0, lastX:event.clientX,lastTime:performance.now() };
    jelly.visual=index();
    optics.update(kind,geometry.baseWidth*geometry.pressX,geometry.baseHeight*geometry.pressY);
    position(index());
    group.dataset.lensActive = 'true';
    delete group.dataset.lensSettling;
    syncInk();
    startJelly();
  });
  group.addEventListener('pointermove', event => {
    if (!pointer || event.pointerId !== pointer.id) return;
    if (!pointer.dragging && Math.abs(event.clientX - pointer.x) < threshold) return;
    if (!pointer.dragging && Math.abs(event.clientY - pointer.y) > Math.abs(event.clientX - pointer.x)) return;
    if (!pointer.dragging) {
      pointer.dragging = true;
      group.setPointerCapture(event.pointerId);
      group.dataset.lensDragging = 'true';
    }
    const [first,last] = pointer.centers;
    if (first === last) return;
    const fraction = Math.max(0, Math.min(1, (event.clientX - first) / (last - first)));
    const now=performance.now();
    pointer.speed=clampOptical((event.clientX-pointer.lastX)/Math.max(8,now-pointer.lastTime),-2.5,2.5);
    pointer.lastX=event.clientX;pointer.lastTime=now;
    pointer.fraction = fraction;
    if(reduce.matches) position(fraction); else startJelly();
  });
  const finish = (event, cancelled = false) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const state = pointer;
    pointer = null;
    delete group.dataset.lensActive;
    delete group.dataset.lensDragging;
    if(!reduce.matches) { group.dataset.lensSettling='true'; startJelly(); }
    if (group.hasPointerCapture(event.pointerId)) group.releasePointerCapture(event.pointerId);
    if (state.dragging && !cancelled && Number.isFinite(state.fraction)) {
      ignoreClickUntil = performance.now() + 300;
      choices[Math.round(state.fraction)].click();
    }
    sync();
  };
  group.addEventListener('pointerup', event => finish(event));
  group.addEventListener('pointercancel', event => finish(event, true));
  group.addEventListener('lostpointercapture', event => finish(event, true));
  group.addEventListener('pointerleave', event => {
    if (pointer && !pointer.dragging) finish(event,true);
  });
  group.addEventListener('click', event => {
    if (event.isTrusted && performance.now() < ignoreClickUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  group.addEventListener('keydown', event => {
    if (!choices.includes(event.target) || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const direction = getComputedStyle(group).direction === 'rtl' ? -1 : 1;
    const next = Math.max(0, Math.min(1, choices.indexOf(event.target) + (event.key === 'ArrowRight' ? 1 : -1) * direction));
    choices[next].focus();
    choices[next].click();
  });
}
function initializeGlassSwitches() {
  const optics=createLensOptics();
  document.documentElement.dataset.opticsBackend=optics.backend;
  bindGlassSwitch(document.querySelector('.seg'), choice => choice.getAttribute('aria-pressed') === 'true',optics);
  bindGlassSwitch(document.querySelector('.tab-bar'), choice => choice.getAttribute('aria-current') === 'page',optics);
}

if(typeof module!=='undefined')module.exports={traceLensSample,OPTICAL_SCALE,advanceElastic};
