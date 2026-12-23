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
// Single-source foreground rendering: sample the moving capsule at each
// actual glyph center, then transform that original glyph (never clone it).
// The intersection is in the actual text's physical coordinate space, so
// clipping follows the lens even for long labels and right-to-left locales.
function labelInterval(x,glyphWidth,cx,width){
  const w=Math.max(1,glyphWidth),left=x-w/2;
  return [clampOptical((cx-width/2-left)/w,0,1),clampOptical((cx+width/2-left)/w,0,1)];
}
function labelCoverage(x,glyphWidth,cx,width){
  const half=Math.max(.5,glyphWidth/2);
  const overlap=Math.max(0,Math.min(x+half,cx+width/2)-Math.max(x-half,cx-width/2));
  return smoothOptical(0,1,overlap/(2*half));
}
function glyphOptics(x,y,cx,cy,width,height) {
  if(!(width>0&&height>0))return {x:0,y:0,scale:1,tint:0,dispersion:0,edge:0};
  const aspect=width/height,u=(x-cx)/width+.5,v=(y-cy)/height+.5;
  const lx=(u-.5)*aspect,ly=v-.5,cap=Math.max(0,(aspect-1)/2);
  const r=2*Math.hypot(lx-clampOptical(lx,-cap,cap),ly);
  const tint=1-smoothOptical(.78,1.12,r);
  const edge=smoothOptical(.48,.85,r)*(1-smoothOptical(.93,1.16,r));
  const neutral=traceLensSample(u,v,aspect,1.46), red=traceLensSample(u,v,aspect,1.41), blue=traceLensSample(u,v,aspect,1.51);
  const dx=clampOptical((.5-neutral[0])*width*OPTICAL_SCALE,-2.2,2.2);
  const dy=clampOptical((.5-neutral[1])*width*OPTICAL_SCALE,-2.2,2.2);
  const spread=Math.hypot(red[0]-blue[0],red[1]-blue[1])*width*OPTICAL_SCALE;
  return {x:dx,y:dy,scale:1+.035*tint,tint,dispersion:clampOptical(spread*.9+.15*edge,0,.65),edge};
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

// Deliberately restrained optical calibration, in CSS pixels. Keep both
// shader and CPU paths mathematically aligned rather than exaggerating at DPR.
const DOCK_OPTICS=Object.freeze({core:.035,lip:.12,dispersion:.035,maxBend:3.2,maxSpread:.65,spectralMix:.5});
function dockOpticalProfile(radius,halfHeight){
  const {core,lip,dispersion,maxBend,maxSpread}=DOCK_OPTICS;
  return {
    bend:Math.min(maxBend,halfHeight*(core*radius+lip*radius*radius)*(1-smoothOptical(.86,1.025,radius))),
    spread:Math.min(maxSpread,halfHeight*dispersion*smoothOptical(.45,.88,radius)*(1-smoothOptical(.96,1.035,radius)))
  };
}
// A live foreground compositor for the bottom dock. During a gesture, the
// same real DOM glyphs are rendered from their measured vector paths/text into
// a texture. A GPU capsule samples that texture *per output pixel*. The
// original accessible buttons remain the only interaction targets.
const SEGMENT_PIXELS=Object.freeze({core:.025,lip:.18,dispersion:.055,maxBend:2.2,maxSpread:1.0,spectralMix:.6});
function segmentPixelProfile(radius,halfHeight){
  const {core,lip,dispersion,maxBend,maxSpread}=SEGMENT_PIXELS;
  return {bend:Math.min(maxBend,halfHeight*(core*radius+lip*radius*radius)*(1-smoothOptical(.86,1.025,radius))),spread:Math.min(maxSpread,halfHeight*dispersion*smoothOptical(.45,.88,radius)*(1-smoothOptical(.96,1.035,radius)))};
}
function createDockCompositor(group,choices,kind='dock') {
  const segment=kind==='segment',profile=segment?SEGMENT_PIXELS:DOCK_OPTICS;

  const makeVisual=()=>{const c=document.createElement('canvas');c.className='glass-live-optics';c.setAttribute('aria-hidden','true');return c;};
  let visual=makeVisual();
  const source=document.createElement('canvas'),ctx=source.getContext('2d');
  let gl;
  try{gl=visual.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});}catch{}
  if(!ctx)return null;
  const vertex='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fragment=`
    precision highp float;
    uniform sampler2D glyphs;
    uniform vec2 viewport;
    uniform float density;
    uniform vec4 capsule;
    uniform vec3 ink;
    uniform vec3 accent;
    float alphaAt(vec2 p){return texture2D(glyphs,clamp(p/viewport,0.,1.)).a;}
    void main(){
      vec2 p=vec2(gl_FragCoord.x/density,viewport.y-gl_FragCoord.y/density);
      vec2 local=p-capsule.xy;
      float halfHeight=max(1.,capsule.w*.5);
      float cap=max(0.,capsule.z*.5-halfHeight);
      vec2 q=vec2(local.x-clamp(local.x,-cap,cap),local.y);
      float radius=length(q)/halfHeight;
      float coverage=1.-smoothstep(.965,1.025,radius);
      vec2 normal=length(q)>.001?q/length(q):vec2(0.);
      // The flatter core is magnified slightly, the steeper lip bends much
      // more strongly before returning to the original image at the rim.
      float bend=min(${profile.maxBend.toFixed(2)},halfHeight*(${profile.core.toFixed(3)}*radius+${profile.lip.toFixed(3)}*radius*radius)*(1.-smoothstep(.86,1.025,radius)));
      float dispersion=min(${profile.maxSpread.toFixed(2)},halfHeight*${profile.dispersion.toFixed(3)}*smoothstep(.45,.88,radius)*(1.-smoothstep(.96,1.035,radius)));
      normal.y *= ${segment?"0.0":"1.0"};
      vec2 samplePoint=p-normal*bend;
      float a0=alphaAt(p);
      float ar=alphaAt(samplePoint+normal*dispersion);
      float ag=alphaAt(samplePoint);
      float ab=alphaAt(samplePoint-normal*dispersion);
      ar=mix(ag,ar,${profile.spectralMix.toFixed(2)});ab=mix(ag,ab,${profile.spectralMix.toFixed(2)});
      float a=max(ar,max(ag,ab));
      vec3 channelAlpha=vec3(ar,ag,ab);
      // Unmatched wavelengths are colored by the complementary channel;
      // all three aligned wavelengths retain the exact accent color.
      vec3 refractPremul=accent*channelAlpha+vec3(a)-channelAlpha;
      vec3 refract= a>0.001 ? refractPremul/a : accent;
      float outAlpha=mix(a0,a,coverage);
      vec3 premul=mix(ink*a0,refract*a,coverage);
      gl_FragColor=vec4(outAlpha>.001?premul/outAlpha:vec3(0.),outAlpha);
    }`;
  function compile(type,text){const shader=gl.createShader(type);gl.shaderSource(shader,text);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('dock optics shader');return shader;}
  let program,uniform;
  if(gl)try{
    program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('dock optics link');
    gl.useProgram(program);
    const vertices=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertices);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const attr=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    uniform=Object.fromEntries(['glyphs','viewport','density','capsule','ink','accent'].map(k=>[k,gl.getUniformLocation(program,k)]));
  }catch{gl=null;visual=makeVisual();}
  let tex=null,cpu=null;
  if(gl){tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  }else{try{cpu=visual.getContext('2d',{alpha:true});}catch{}if(!cpu){visual=makeVisual();cpu=visual.getContext('2d',{alpha:true});}if(!cpu)return null;}
  let raster=null,baseFrame=null,output=null,baseInk,accentInk;
  const pad=16;let origin,dpr=1,w=0,h=0,ready=false;
  const rgb=value=>{
    const probe=document.createElement('canvas').getContext('2d');probe.fillStyle=value.trim();const color=probe.fillStyle;
    if(/^#[\da-f]{6}$/i.test(color))return [1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);
    const m=color.match(/\d+(?:\.\d+)?/g);return m&&m.length>=3?m.slice(0,3).map(x=>Number(x)/255):[.3,.3,.33];
  };
  function drawIcon(svg){
    const r=svg.getBoundingClientRect(),view=svg.viewBox.baseVal;
    if(!view.width||!view.height||!r.width||!r.height)return;
    ctx.save();ctx.translate(r.left-origin.x,r.top-origin.y);ctx.scale(r.width/view.width,r.height/view.height);ctx.translate(-view.x,-view.y);
    for(const shape of svg.querySelectorAll('path,rect,circle,line,polyline,ellipse')){
      const st=getComputedStyle(shape),a=k=>Number(shape.getAttribute(k)||0);
      let path;
      if(shape.localName==='path'){path=new Path2D(shape.getAttribute('d')||'');}
      else {path=new Path2D();if(shape.localName==='rect'){if(path.roundRect)path.roundRect(a('x'),a('y'),a('width'),a('height'),a('rx'));else path.rect(a('x'),a('y'),a('width'),a('height'));}
        else if(shape.localName==='circle')path.arc(a('cx'),a('cy'),a('r'),0,2*Math.PI);
        else if(shape.localName==='ellipse')path.ellipse(a('cx'),a('cy'),a('rx'),a('ry'),0,0,2*Math.PI);
        else if(shape.localName==='line'){path.moveTo(a('x1'),a('y1'));path.lineTo(a('x2'),a('y2'));}
        else if(shape.localName==='polyline'){const pts=(shape.getAttribute('points')||'').trim().split(/[\s,]+/).map(Number);for(let i=0;i+1<pts.length;i+=2){if(i===0)path.moveTo(pts[i],pts[i+1]);else path.lineTo(pts[i],pts[i+1]);}}
      }
      ctx.fillStyle=ctx.strokeStyle='#000';ctx.globalAlpha=Number(st.opacity)||1;
      if(st.fill!=='none')ctx.fill(path);
      if(st.stroke!=='none'){ctx.lineWidth=parseFloat(st.strokeWidth)||1.6;ctx.lineCap=st.strokeLinecap||'round';ctx.lineJoin=st.strokeLinejoin||'round';ctx.stroke(path);}
    }
    ctx.restore();
  }

  // Match the live localized label's DOM baseline, font, and width.
  // For unusual multi-line labels keep the ordinary DOM fallback rather than
  // drawing an inaccurate texture at the wrong coordinates.
  function drawSegmentText(label){
    const text=label.textContent || '',r=label.getBoundingClientRect(),st=getComputedStyle(label);
    if(!text||!r.width||!r.height)return false;
    const size=parseFloat(st.fontSize)||13,line=parseFloat(st.lineHeight)||size*1.35;
    if(r.height>line*1.45)return false;
    const probe=document.createElement('span');
    probe.style.cssText='display:inline-block;width:0;height:0;padding:0;margin:0;border:0;vertical-align:baseline;';
    probe.setAttribute('aria-hidden','true');label.append(probe);
    const baseline=probe.getBoundingClientRect().top;probe.remove();
    ctx.save();
    ctx.font=[st.fontWeight||'600',size+'px',st.fontFamily||'sans-serif'].join(' ');
    if('fontKerning' in ctx)ctx.fontKerning=st.fontKerning||'auto';
    if('letterSpacing' in ctx)ctx.letterSpacing=st.letterSpacing==='normal'?'0px':st.letterSpacing;
    ctx.direction=st.direction==='rtl'?'rtl':'ltr';
    ctx.fillStyle='#000';ctx.textAlign='center';ctx.textBaseline='alphabetic';
    ctx.fillText(text,r.left-origin.x+r.width/2,baseline-origin.y,r.width+.5);
    ctx.restore();return true;
  }
  function start(){
    try{
      const rect=group.getBoundingClientRect();if(!rect.width||!rect.height)return false;
      origin={x:rect.left-pad,y:rect.top-pad};w=rect.width+2*pad;h=rect.height+2*pad;dpr=Math.min(gl?2:1.5,Math.max(1,devicePixelRatio||1));
      visual.width=source.width=Math.ceil(w*dpr);visual.height=source.height=Math.ceil(h*dpr);
      visual.style.width=w+'px';visual.style.height=h+'px';
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      if(segment){for(const choice of choices){const label=choice.querySelector('.segment-label');if(!label||!drawSegmentText(label))return false;}}
      else for(const choice of choices)for(const node of choice.querySelectorAll('svg'))drawIcon(node);
      const style=getComputedStyle(group);
      baseInk=rgb(style.getPropertyValue('--secondary'));accentInk=rgb(style.getPropertyValue('--accent'));
      if(gl){
        gl.viewport(0,0,visual.width,visual.height);gl.useProgram(program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
        gl.uniform1i(uniform.glyphs,0);gl.uniform2f(uniform.viewport,visual.width/dpr,visual.height/dpr);gl.uniform1f(uniform.density,dpr);
        gl.uniform3fv(uniform.ink,baseInk);gl.uniform3fv(uniform.accent,accentInk);
      }else{
        raster=ctx.getImageData(0,0,source.width,source.height).data;
        baseFrame=cpu.createImageData(source.width,source.height);
        output=cpu.createImageData(source.width,source.height);
        for(let i=0;i<raster.length;i+=4){baseFrame.data[i]=baseInk[0]*255;baseFrame.data[i+1]=baseInk[1]*255;baseFrame.data[i+2]=baseInk[2]*255;baseFrame.data[i+3]=raster[i+3];}
      }
      if(!visual.isConnected)group.append(visual);ready=true;return true;
    }catch{return false;}
  }
  function sampleAlpha(x,y){
    x=clampOptical(x*dpr-.5,0,source.width-1);y=clampOptical(y*dpr-.5,0,source.height-1);
    const x0=Math.floor(x),y0=Math.floor(y),x1=Math.min(x0+1,source.width-1),y1=Math.min(y0+1,source.height-1),tx=x-x0,ty=y-y0;
    const at=(a,b)=>raster[(b*source.width+a)*4+3]/255;
    return (at(x0,y0)*(1-tx)+at(x1,y0)*tx)*(1-ty)+(at(x0,y1)*(1-tx)+at(x1,y1)*tx)*ty;
  }
  function drawCpu(cx,cy,width,height){
    const half=Math.max(1,height*.5),cap=Math.max(0,width*.5-half),W=source.width,H=source.height,out=output.data;
    out.set(baseFrame.data);
    const x0=Math.max(0,Math.floor((cx-width*.5-2)*dpr)),x1=Math.min(W,Math.ceil((cx+width*.5+2)*dpr));
    const y0=Math.max(0,Math.floor((cy-half-2)*dpr)),y1=Math.min(H,Math.ceil((cy+half+2)*dpr));
    for(let py=y0;py<y1;py++)for(let px=x0;px<x1;px++){
      const x=(px+.5)/dpr,y=(py+.5)/dpr,lx=x-cx,ly=y-cy,qx=lx-clampOptical(lx,-cap,cap),d=Math.hypot(qx,ly),r=d/half;
      if(r>=1.025)continue;
      const cover=1-smoothOptical(.965,1.025,r),nx=d>.001?qx/d:0,ny=segment?0:(d>.001?ly/d:0);
      const {bend,spread}=segment?segmentPixelProfile(r,half):dockOpticalProfile(r,half);
      const sx=x-nx*bend,sy=y-ny*bend,a0=sampleAlpha(x,y);
      const ag=sampleAlpha(sx,sy),ar=ag+(sampleAlpha(sx+nx*spread,sy+ny*spread)-ag)*profile.spectralMix,ab=ag+(sampleAlpha(sx-nx*spread,sy-ny*spread)-ag)*profile.spectralMix;
      const a=Math.max(ar,ag,ab),oa=a0*(1-cover)+a*cover,idx=(py*W+px)*4;
      const rr=accentInk[0]*ar+a-ar,gg=accentInk[1]*ag+a-ag,bb=accentInk[2]*ab+a-ab;
      if(oa>.001){out[idx]=255*(baseInk[0]*a0*(1-cover)+rr*cover)/oa;out[idx+1]=255*(baseInk[1]*a0*(1-cover)+gg*cover)/oa;out[idx+2]=255*(baseInk[2]*a0*(1-cover)+bb*cover)/oa;}
      out[idx+3]=255*oa;
    }
    cpu.putImageData(output,0,0);
  }
  function draw(cx,cy,width,height){
    if(!ready||gl?.isContextLost())return false;
    const x=cx-origin.x,y=cy-origin.y;
    if(gl){gl.uniform4f(uniform.capsule,x,y,width,height);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
    else drawCpu(x,y,width,height);
    const key=segment?'segment':'dock';group.dataset[key+'Optics']=gl?'webgl':'cpu-pixels';group.dataset[key+'Frames']=String(Number(group.dataset[key+'Frames']||0)+1);
    return true;
  }
  function stop(){ready=false;delete group.dataset.liveOptics;if(visual.isConnected)visual.remove();}
  return {start,draw,stop};
}

// Upper lens optics. The visible text stays the real localized DOM span.
// Only horizontal glyph pixels within the moving capsule lip are displaced;
// the baseline, layout box and actual text selection geometry never move.
function segmentRayShift(x,y,cx,cy,width,height){
  const half=Math.max(1,height/2),cap=Math.max(0,width/2-half);
  const lx=x-cx,ly=y-cy,qx=lx-clampOptical(lx,-cap,cap),d=Math.hypot(qx,ly),r=d/half;
  if(r<=.001||r>=1.02)return 0;
  const edge=smoothOptical(.48,.84,r)*(1-smoothOptical(.93,1.02,r));
  return clampOptical(-qx/d*1.15*edge,-1.15,1.15);
}
function segmentRimLight(nx,ny,fraction,speed){
  const lx=clampOptical((fraction-.5)*.9-speed*.10,-.55,.55);
  const norm=Math.hypot(lx,1);
  const dot=(nx*lx-ny)/norm;
  return {glint:.12+.78*Math.pow(Math.max(0,dot),5),shade:.11+.26*Math.pow(Math.max(0,-dot),3)};
}
function createSegmentReflection(group){
  const visual=document.createElement('canvas'),ctx=visual.getContext('2d');
  if(!ctx)return null;
  visual.className='segment-reflection';visual.setAttribute('aria-hidden','true');
  const pad=10;let origin,w,h,dpr,ready=false;
  function start(){
    const rect=group.getBoundingClientRect();if(!rect.width||!rect.height)return false;
    origin={x:rect.left-pad,y:rect.top-pad};w=rect.width+pad*2;h=rect.height+pad*2;dpr=Math.min(2,Math.max(1,devicePixelRatio||1));
    visual.width=Math.ceil(w*dpr);visual.height=Math.ceil(h*dpr);
    visual.style.width=w+'px';visual.style.height=h+'px';
    if(!visual.isConnected)group.append(visual);ready=true;return true;
  }
  function draw(cx,cy,width,height,fraction,speed){
    if(!ready)return;
    const x=cx-origin.x,y=cy-origin.y,r=height/2-.8,cap=Math.max(0,width/2-height/2);
    if(r<=0)return;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const dark=document.documentElement.dataset.theme==='dark';
    const points=[];
    // Top and bottom straights plus two sampled semicircles. The normal at
    // every point is derived from the actual moving capsule geometry.
    for(let i=0;i<=12;i++)points.push([x-cap+2*cap*i/12,y-r,0,-1]);
    for(let i=0;i<=32;i++){const a=-Math.PI/2+Math.PI*i/32;points.push([x+cap+r*Math.cos(a),y+r*Math.sin(a),Math.cos(a),Math.sin(a)]);}
    for(let i=0;i<=12;i++)points.push([x+cap-2*cap*i/12,y+r,0,1]);
    for(let i=0;i<=32;i++){const a=Math.PI/2+Math.PI*i/32;points.push([x-cap+r*Math.cos(a),y+r*Math.sin(a),Math.cos(a),Math.sin(a)]);}
    ctx.lineCap='round';
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],light=segmentRimLight(b[2],b[3],fraction,speed);
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);
      ctx.lineWidth=1.1;ctx.strokeStyle='rgba(255,255,255,'+(light.glint*(dark?.85:1))+')';ctx.stroke();
      ctx.beginPath();ctx.moveTo(a[0]+a[2]*.8,a[1]+a[3]*.8);ctx.lineTo(b[0]+b[2]*.8,b[1]+b[3]*.8);
      ctx.lineWidth=.7;ctx.strokeStyle='rgba(104,143,177,'+light.shade+')';ctx.stroke();
    }
    group.dataset.segmentReflection='true';group.dataset.segmentReflectionFrames=String(Number(group.dataset.segmentReflectionFrames||0)+1);
  }
  function stop(){ready=false;if(visual.isConnected)visual.remove();delete group.dataset.segmentReflection;}
  return {start,draw,stop};
}
function createSegmentLabelOptics(){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),defs=document.createElementNS(ns,'defs');
  svg.setAttribute('class','glass-definitions');svg.setAttribute('aria-hidden','true');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.append(defs);document.body.prepend(svg);
  const entries=new Map();
  function entryFor(node){
    if(entries.has(node))return entries.get(node);
    const id='segment-pixel-optics-'+entries.size,filter=document.createElementNS(ns,'filter'),field=document.createElementNS(ns,'feImage'),disp=document.createElementNS(ns,'feDisplacementMap');
    for(const [k,v] of Object.entries({id,x:'-.1',y:'-.15',width:'1.2',height:'1.3',filterUnits:'objectBoundingBox',primitiveUnits:'objectBoundingBox','color-interpolation-filters':'sRGB'}))filter.setAttribute(k,v);
    for(const [k,v] of Object.entries({x:'0',y:'0',width:'1',height:'1',preserveAspectRatio:'none',result:'field'}))field.setAttribute(k,v);
    for(const [k,v] of Object.entries({in:'SourceGraphic',in2:'field',xChannelSelector:'R',yChannelSelector:'G',x:'0',y:'0',width:'1',height:'1'}))disp.setAttribute(k,v);
    filter.append(field,disp);defs.append(filter);
    const c=document.createElement('canvas');c.width=64;c.height=24;const ctx=c.getContext('2d');
    const entry={id,field,disp,c,ctx,last:0,lastCenter:NaN};entries.set(node,entry);return entry;
  }
  function draw(glyph,cx,cy,width,height){
    const {node,x,y,glyphWidth,glyphHeight}=glyph;const e=entryFor(node);
    if(!e.ctx||glyphWidth<1||glyphHeight<1)return;
    const [a,b]=labelInterval(x,glyphWidth,cx,width);
    if((a===b)||(a===0&&b===1)){node.style.setProperty('--segment-optic-filter','none');return;}
    const now=performance.now();if(now-e.last<32&&Math.abs(cx-e.lastCenter)<3)return;e.last=now;e.lastCenter=cx;
    const im=e.ctx.createImageData(e.c.width,e.c.height),data=im.data;
    for(let iy=0;iy<e.c.height;iy++)for(let ix=0;ix<e.c.width;ix++){
      const px=x-glyphWidth/2+(ix+.5)*glyphWidth/e.c.width,py=y-glyphHeight/2+(iy+.5)*glyphHeight/e.c.height;
      const shift=segmentRayShift(px,py,cx,cy,width,height),at=(iy*e.c.width+ix)*4;
      data[at]=Math.round(clampOptical(.5+shift/2.4,0,1)*255);data[at+1]=128;data[at+2]=0;data[at+3]=255;
    }
    e.ctx.putImageData(im,0,0);e.field.setAttribute('href',e.c.toDataURL('image/png'));e.disp.setAttribute('scale',String(2.4/glyphWidth));
    node.style.setProperty('--segment-optic-filter','url("#'+e.id+'")');
  }
  function stop(){for(const node of entries.keys())node.style.setProperty('--segment-optic-filter','none');}
  return {draw,stop};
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
  const opaque = matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)');
  const threshold = 6; // pointer movement threshold, physical CSS pixels
  let pointer = null;
  let ignoreClickUntil = 0;
  let compositor=null,segmentReflection=null,segmentOptics=null;
  const jelly={x:1,y:1,vx:0,vy:0,frame:0,lastTime:0,visual:0};
  const index = () => Math.max(0, choices.findIndex(selected));
  const position = value => {
    group.style.setProperty('--lens-position', String(value));
    if (!pointer?.geometry) return;
    const {baseWidth,baseHeight, glyphs} = pointer.geometry;
    const width=baseWidth*jelly.x,height=baseHeight*jelly.y;
    const [first,last] = pointer.centers;
    const cx=first+(last-first)*value;
    const cy=pointer.geometry.cy;
    if(kind==='segment'&&!reduce.matches&&!opaque.matches&&segmentReflection)segmentReflection.draw(cx,cy,width,height,value,pointer.speed||0);
    let composited=false;
    if(compositor&&group.dataset.liveOptics==='true'){
      composited=compositor.draw(cx,cy,width,height);
      if(!composited)compositor.stop();
    }
    for(const glyph of glyphs) {
      const {node,x,y,icon,glyphWidth}=glyph;
      if(composited&&(icon||kind==='segment'))continue;
      // Keep labels at the exact DOM baseline and size from rest through drag
      // and release. The optical rim may deform icons, never move whole words.
      if(!icon){
        const tint=reduce.matches||opaque.matches?0:labelCoverage(x,glyphWidth,cx,width);
        node.style.setProperty('--glyph-x','0px');node.style.setProperty('--glyph-y','0px');
        node.style.setProperty('--glyph-scale','1');node.style.setProperty('--glyph-tint',String(tint));
        node.style.setProperty('--glyph-dispersion','0px');node.style.setProperty('--glyph-edge','0');
        if(kind==='segment'){
          const [left,right]=labelInterval(x,glyphWidth,cx,width);
          node.style.setProperty('--segment-label-left',(left*100)+'%');
          node.style.setProperty('--segment-label-right',(right*100)+'%');
          if(!reduce.matches&&!opaque.matches&&segmentOptics)segmentOptics.draw(glyph,cx,cy,width,height);
        }
        continue;
      }
      const sample=reduce.matches||opaque.matches?{x:0,y:0,scale:1,tint:0,dispersion:0,edge:0}:glyphOptics(x,y,cx,cy,width,height);
      node.style.setProperty('--glyph-x',sample.x+'px');
      node.style.setProperty('--glyph-y',sample.y+'px');
      node.style.setProperty('--glyph-scale',String(sample.scale));
      node.style.setProperty('--glyph-tint',String(sample.tint));
      node.style.setProperty('--glyph-dispersion',sample.dispersion+'px');
      node.style.setProperty('--glyph-edge',String(sample.edge*.65));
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
    if(reduce.matches||opaque.matches||document.hidden) {
      jelly.x=jelly.y=1; jelly.vx=jelly.vy=0;paintJelly();
      if(pointer?.dragging) position(pointer.fraction);
      delete group.dataset.lensSettling;
      return;
    }
    let targetX=1,targetY=1;
    if(pointer) {
      pointer.speed*=Math.exp(-dt*8);
      const pull=Math.min(.19,Math.abs(pointer.speed)*.14);
      targetX=clampOptical(pointer.geometry.pressX*(1+pull),.88,1.70);
      targetY=clampOptical(pointer.geometry.pressY*(1-pull*.60),.85,1.55);
    }
    [jelly.x,jelly.vx]=advanceElastic(jelly.x,jelly.vx,targetX,dt);
    [jelly.y,jelly.vy]=advanceElastic(jelly.y,jelly.vy,targetY,dt);
    jelly.x=clampOptical(jelly.x,.88,1.70);jelly.y=clampOptical(jelly.y,.85,1.55);
    paintJelly();
    if(pointer) {
      if(pointer.dragging) {
        // Position follows the finger without interpolation; the spring only
        // deforms the material so it can be interrupted and reversed.
        jelly.visual=pointer.fraction;position(jelly.visual);
      } else position(index());
    }
    // A held, motionless finger must not make the GPU render forever. Once
    // the spring reaches its pressed target, let it sleep until the next move
    // (or release), keeping its last optical geometry exactly in place.
    const moving=Math.abs(jelly.x-targetX)+Math.abs(jelly.y-targetY)+Math.abs(jelly.vx)+Math.abs(jelly.vy)>.005||
      (!!pointer&&Math.abs(pointer.speed)>.002);
    if(moving) jelly.frame=requestAnimationFrame(animateJelly);
    else {
      jelly.x=targetX;jelly.y=targetY;jelly.vx=jelly.vy=0;paintJelly();
      if(pointer)position(pointer.dragging?pointer.fraction:index());
      delete group.dataset.lensSettling;jelly.lastTime=0;
    }
  };
  const startJelly=()=>{
    if(reduce.matches||opaque.matches||document.hidden)return;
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
  sync();
  const observer = new MutationObserver(sync);
  choices.forEach(choice => observer.observe(choice,{attributes:true,attributeFilter:['aria-pressed','aria-current']}));
  const resetGlyphs = state => {
    for(const {node} of state.geometry.glyphs)
      for(const [name,value] of [['--glyph-x','0px'],['--glyph-y','0px'],['--glyph-scale','1'],['--glyph-tint','0'],['--glyph-dispersion','0px'],['--glyph-edge','0']])node.style.setProperty(name,value);
  };
  // A selected lens is a real touch control, not selectable document text.
  // WebKit's long-press callout must never steal the pointer from this track.
  for(const eventName of ['contextmenu','selectstart','dragstart']){
    group.addEventListener(eventName,event=>event.preventDefault(),{capture:true});
  }
  group.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.isPrimary===false || pointer) return;
    const target=event.target.closest?.('button');
    if(!target && !group.contains(event.target))return;
    if(target && !choices.includes(target))return;
    if(event.cancelable)event.preventDefault();
    const centers = choices.map(choice => {
      const bounds = choice.getBoundingClientRect();
      return bounds.left + bounds.width / 2;
    });
    const lens=getComputedStyle(group,'::before'), groupStyle=getComputedStyle(group);
    const geometry={
      baseWidth:parseFloat(lens.width), baseHeight:parseFloat(lens.height),
      pressX:Number(groupStyle.getPropertyValue('--lens-press-scale-x')),
      pressY:Number(groupStyle.getPropertyValue('--lens-press-scale-y')),
      cy:group.getBoundingClientRect().top+group.getBoundingClientRect().height/2,
      glyphs:choices.flatMap(choice=>[...(choice.querySelectorAll?.('svg,span')||[])].map(node=>{
        const r=node.getBoundingClientRect();
        return {node,x:r.left+r.width/2,y:r.top+r.height/2,glyphWidth:r.width,glyphHeight:r.height,icon:node.localName==='svg'};
      }))
    };
    const tapped=target?choices.indexOf(target):(Math.abs(centers[0]-event.clientX)<=Math.abs(centers[1]-event.clientX)?0:1);
    if(choices[tapped].disabled)return;
    pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, centers, geometry, tapped, dragging:false, fraction:index(), speed:0, lastX:event.clientX,lastTime:performance.now() };
    // Capture immediately, including a stationary long-press. Delaying capture
    // to the first drag frame permits Safari text selection and pointer loss.
    try{group.setPointerCapture(event.pointerId);}catch{}
    if(event.pointerType==='mouse')choices[tapped].focus({preventScroll:true});
    jelly.visual=index();
    if(!reduce.matches&&!opaque.matches)optics.update(kind,geometry.baseWidth*geometry.pressX,geometry.baseHeight*geometry.pressY);
    position(index());
    group.dataset.lensActive = 'true';
    delete group.dataset.lensSettling;
    if(kind==='segment'&&!reduce.matches&&!opaque.matches){
      try{segmentReflection ||= createSegmentReflection(group);if(segmentReflection?.start())position(index());}catch{segmentReflection?.stop();}
    }
    if(!reduce.matches&&!opaque.matches){
      try{
        compositor ||= createDockCompositor(group,choices,kind);
        if(compositor){
          group.dataset.liveOptics='preparing';
          if(compositor.start()){
            group.dataset.liveOptics='true';
            position(index());
          }else {compositor.stop();if(kind==='segment')segmentOptics ||= createSegmentLabelOptics();}
        }
      }catch{compositor?.stop();}
    }
    startJelly();
  });
  const move = event => {
    if (!pointer || event.pointerId !== pointer.id) return;
    if (!pointer.dragging && Math.abs(event.clientX - pointer.x) < threshold) return;
    if (!pointer.dragging && Math.abs(event.clientY - pointer.y) > Math.abs(event.clientX - pointer.x)) return;
    if (!pointer.dragging) {
      pointer.dragging = true;
      group.dataset.lensDragging = 'true';
      if(event.cancelable)event.preventDefault();
    }
    const [first,last] = pointer.centers;
    if (first === last) return;
    const fraction = Math.max(0, Math.min(1, (event.clientX - first) / (last - first)));
    const now=performance.now();
    pointer.speed=clampOptical((event.clientX-pointer.lastX)/Math.max(8,now-pointer.lastTime),-2.5,2.5);
    pointer.lastX=event.clientX;pointer.lastTime=now;
    pointer.fraction = fraction;
    if(event.cancelable)event.preventDefault();
    jelly.visual=fraction;position(fraction);
    if(!reduce.matches&&!opaque.matches)startJelly();
  };
  // Document-level capture is also the fallback for iOS embedded browsers
  // where setPointerCapture throws or the finger leaves the button.
  document.addEventListener('pointermove',move,{capture:true,passive:false});
  const finish = (event, cancelled = false) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const state = pointer;
    pointer = null;
    resetGlyphs(state);
    compositor?.stop();segmentReflection?.stop();segmentOptics?.stop();
    delete group.dataset.lensActive;
    delete group.dataset.lensDragging;
    if(!reduce.matches&&!opaque.matches&&!document.hidden) { group.dataset.lensSettling='true'; startJelly(); }
    try{if(group.hasPointerCapture(event.pointerId))group.releasePointerCapture(event.pointerId);}catch{}
    if (!cancelled) {
      // Both taps and drags commit exactly once. Manual activation is required
      // because the early pointer capture can retarget native clicks to the group.
      const chosen=state.dragging&&Number.isFinite(state.fraction)?Math.round(state.fraction):state.tapped;
      ignoreClickUntil=performance.now()+450;
      if(!choices[chosen].disabled)choices[chosen].click();
    }
    sync();
  };
  document.addEventListener('pointerup', event => finish(event),true);
  document.addEventListener('pointercancel', event => finish(event,true),true);
  group.addEventListener('lostpointercapture', event => {
    if(event.target===group)finish(event,true);
  });
  window.addEventListener('blur',()=>{if(pointer)finish({pointerId:pointer.id},true);});
  // The document may background while a finger still owns pointer capture
  // (notably mobile WebViews). Do not resume a stale gesture or spring.
  const resetMotion = () => {
    if(pointer)finish({pointerId:pointer.id},true);
    if(jelly.frame)cancelAnimationFrame(jelly.frame);
    jelly.frame=0;jelly.lastTime=0;jelly.x=jelly.y=1;jelly.vx=jelly.vy=0;
    paintJelly();delete group.dataset.lensSettling;sync();
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)resetMotion();});
  reduce.addEventListener?.('change',()=>{if(reduce.matches)resetMotion();});
  opaque.addEventListener?.('change',()=>{if(opaque.matches)resetMotion();});
  group.addEventListener('click', event => {
    if (event.isTrusted && (event.detail>0 || event.pointerType==='touch' || event.pointerType==='pen') && performance.now() < ignoreClickUntil) {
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

if(typeof module!=='undefined')module.exports={traceLensSample,glyphOptics,labelCoverage,labelInterval,dockOpticalProfile,segmentRayShift,segmentRimLight,segmentPixelProfile,SEGMENT_PIXELS,DOCK_OPTICS,OPTICAL_SCALE,advanceElastic,bindGlassSwitch};
