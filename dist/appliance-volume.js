(() => {
'use strict';
window.createFrostVolume=()=>{
 const c=document.createElement('canvas'),gl=c.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 if(!gl)return null;
 const vert=`#version 300 es
 in vec2 p;out vec2 uv;void main(){gl_Position=vec4(p,0.,1.);uv=vec2(p.x*.5+.5,.5-p.y*.5);}`;
 const frag=`#version 300 es
 precision highp float;in vec2 uv;out vec4 color;
 uniform sampler2D flow;uniform vec2 grid;uniform float clockTime;uniform float dark;uniform vec2 lamp;
 float h(vec3 p){p=fract(p*.3183099+vec3(.11,.27,.17));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){vec4 state=texture(flow,uv);float d=state.r*3.;if(d<.015||state.a>.53){color=vec4(0.);return;}
 vec2 v=(state.gb-.5)*72.;vec2 p=uv*grid-v*.25+vec2(clockTime*.12,-clockTime*.52);
 float warpX=noise3(vec3(p*.11,clockTime*.13)),warpY=noise3(vec3(p*.12+8.,clockTime*.12+4.));p+=vec2(warpX,warpY)*2.6;
 float trans=1.;vec3 rgb=vec3(0.);float depth=0.;for(int i=0;i<4;i++){float z=float(i)*.65;vec3 q=vec3(p*.28+z*.52,z+clockTime*.16);float shape=noise3(q)*.71+noise3(q*1.9+vec3(0,0,2.3))*.23+noise3(q*3.4)*.06;
 float den=d*smoothstep(.13,.74,shape)*.48;float a=1.-exp(-den);
 float n2=noise3(q-vec3(.15,.28,.23));float lighting=clamp(.55+shape*.28+(shape-n2)*.65,0.,1.);
 vec3 shade=mix(vec3(.39,.51,.56),vec3(.93,.97,.99),lighting);shade=mix(shade,mix(vec3(.48,.56,.61),vec3(.94,.97,.99),lighting),dark);
 rgb+=trans*a*shade;trans*=1.-a;depth+=den;}
 float opacity=1.-trans;vec3 c=rgb/max(opacity,.001);float glow=exp(-dot((uv-lamp)*vec2(grid.x/grid.y,1.),(uv-lamp)*vec2(grid.x/grid.y,1.))*10.)*.55;c=mix(c,c*vec3(.70,1.00,1.18),glow);color=vec4(c,min(.76,opacity*.89));}
 `;
 try{
  function shader(type,txt){let s=gl.createShader(type);gl.shaderSource(s,txt);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const p=gl.createProgram();gl.attachShader(p,shader(gl.VERTEX_SHADER,vert));gl.attachShader(p,shader(gl.FRAGMENT_SHADER,frag));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);let a=gl.getAttribLocation(p,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  let tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(gl.getUniformLocation(p,'flow'),0);
  const grid=gl.getUniformLocation(p,'grid'),time=gl.getUniformLocation(p,'clockTime'),dark=gl.getUniformLocation(p,'dark'),lamp=gl.getUniformLocation(p,'lamp');let bytes=null,W=0,H=0;
  return {draw(f,ww,hh,t,night,light){if(gl.isContextLost())return null;const scale=Math.min(1,Math.sqrt(650000/(ww*hh))),w=Math.max(1,Math.round(ww*scale)),h=Math.max(1,Math.round(hh*scale));if(c.width!==w||c.height!==h){c.width=w;c.height=h;gl.viewport(0,0,w,h);}
  const clamp=x=>Math.max(0,Math.min(255,x));if(W!==f.w||H!==f.h){W=f.w;H=f.h;bytes=new Uint8Array(W*H*4);}
  for(let i=0;i<f.n;i++){const j=i*4;bytes[j]=clamp(f.d[i]*85);bytes[j+1]=clamp(127.5+f.u[i]*3.54);bytes[j+2]=clamp(127.5+f.v[i]*3.54);bytes[j+3]=f.solid[i]?255:0;}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes);gl.uniform2f(grid,W,H);gl.uniform1f(time,t);gl.uniform1f(dark,night?1:0);gl.uniform2fv(lamp,light||[-10,-10]);gl.drawArrays(gl.TRIANGLES,0,3);return c;}};
 }catch(e){console.warn('Volume shader unavailable:',e);return null;}
};
})();
