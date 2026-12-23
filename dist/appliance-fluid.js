/* Original 2D incompressible smoke approximation; not a thermodynamic solver.
   Eulerian advection, pressure projection, density-weighted negative buoyancy,
   viscosity/diffusion, solid mask and open-edge dissipation. */
(function(root){
const clampForce=x=>Math.max(-16,Math.min(16,x));
class Fluid {
 constructor(w,h){
  this.w=w;this.h=h;this.n=w*h;
  for(const k of ['u','v','d','a','b','c','p','q','div','curl'])this[k]=new Float32Array(this.n);
  this.solid=new Uint8Array(this.n);
 }
 setObstacleMask(mask){if(mask.length!==this.n)throw new Error('bad mask');this.solid.set(mask);for(let i=0;i<this.n;i++)if(mask[i]){this.u[i]=this.v[i]=this.d[i]=0;}}
 add(x,y,r,amount,dx,dy){let {w,h,solid,d,u,v}=this;
  for(let j=Math.max(1,Math.floor(y-r));j<=Math.min(h-2,Math.ceil(y+r));j++)
  for(let i=Math.max(1,Math.floor(x-r));i<=Math.min(w-2,Math.ceil(x+r));i++){
   const k=i+j*w;if(solid[k])continue;const s=Math.max(0,1-((i-x)**2+(j-y)**2)/(r*r));if(!s)continue;
   d[k]=Math.min(3,d[k]+amount*s*s);u[k]+=dx*s;v[k]+=dy*s;
  }}
 boundary(u,v){let {w,h,solid}=this;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let k=y*w+x;if(solid[k]){u[k]=v[k]=0;continue;}if((solid[k-1]&&u[k]<0)||(solid[k+1]&&u[k]>0))u[k]=0;if((solid[k-w]&&v[k]<0)||(solid[k+w]&&v[k]>0))v[k]=0;}}
 project(u,v){let {w,h,solid,div}=this,p=this.p,q=this.q;p.fill(0);q.fill(0);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let k=y*w+x;if(solid[k]){div[k]=0;continue;}let l=solid[k-1]?0:u[k-1],r=solid[k+1]?0:u[k+1],t=solid[k-w]?0:v[k-w],b=solid[k+w]?0:v[k+w];div[k]=-.5*(r-l+b-t);}
  for(let z=0;z<14;z++){for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let k=y*w+x;if(solid[k]){q[k]=0;continue;}let sum=0,c=0;if(!solid[k-1]){sum+=p[k-1];c++;}if(!solid[k+1]){sum+=p[k+1];c++;}if(!solid[k-w]){sum+=p[k-w];c++;}if(!solid[k+w]){sum+=p[k+w];c++;}q[k]=c?(sum+div[k])/c:0;}let temp=p;p=q;q=temp;}
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let k=y*w+x;if(solid[k])continue;u[k]-=.5*((solid[k+1]?p[k]:p[k+1])-(solid[k-1]?p[k]:p[k-1]));v[k]-=.5*((solid[k+w]?p[k]:p[k+w])-(solid[k-w]?p[k]:p[k-w]));}
  this.boundary(u,v);
 }
 advect(o,s,u,v,dt,decay){const {w,h,solid}=this;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const k=y*w+x;if(solid[k]){o[k]=0;continue;}
   let bx=Math.max(.5,Math.min(w-1.5,x-u[k]*dt)),by=Math.max(.5,Math.min(h-1.5,y-v[k]*dt));
   // Trace the backstep through the solid geometry, avoiding tunneling.
   const steps=Math.max(1,Math.ceil(Math.max(Math.abs(x-bx),Math.abs(y-by))));
   for(let j=1;j<=steps;j++){const xx=x+(bx-x)*j/steps,yy=y+(by-y)*j/steps;if(solid[Math.round(yy)*w+Math.round(xx)]){bx=x+(bx-x)*(j-1)/steps;by=y+(by-y)*(j-1)/steps;break;}}
   const i=Math.floor(bx),j=Math.floor(by),fx=bx-i,fy=by-j,k0=i+j*w;
   const w0=(1-fx)*(1-fy)*(1-solid[k0]),w1=fx*(1-fy)*(1-solid[k0+1]),w2=(1-fx)*fy*(1-solid[k0+w]),w3=fx*fy*(1-solid[k0+w+1]),sum=w0+w1+w2+w3;
   o[k]=sum>1e-6?(s[k0]*w0+s[k0+1]*w1+s[k0+w]*w2+s[k0+w+1]*w3)/sum*decay:0;
  }}
 step(dt,time){const {w,h,n,solid}=this;let {u,v,d,a,b,c}=this;
  const curl=this.curl;curl.fill(0);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;if(!solid[i])curl[i]=.5*((v[i+1]-v[i-1])-(u[i+w]-u[i-w]));}
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;if(solid[i])continue;
   // Vorticity confinement retains small rolling eddies lost to numerical diffusion.
   let nx=(Math.abs(curl[i+1])-Math.abs(curl[i-1]))*.5,ny=(Math.abs(curl[i+w])-Math.abs(curl[i-w]))*.5;
   const mag=Math.hypot(nx,ny)+.001,omega=curl[i],eps=5.2;
   u[i]+=dt*clampForce(ny/mag*omega*eps);v[i]-=dt*clampForce(nx/mag*omega*eps);
   // Cold aerosol sinks; small vortices are time-varying forces, not paths.
   v[i]+=dt*(6.8*Math.min(d[i],1.4));u[i]+=dt*(Math.sin(y*.23+time*.8)*Math.cos(x*.13-time*.5)*1.7)*Math.min(d[i],1);
   u[i]=Math.max(-36,Math.min(36,u[i]));v[i]=Math.max(-36,Math.min(36,v[i]));
  }
  this.boundary(u,v);this.project(u,v);
  this.advect(a,u,u,v,dt,.987);this.advect(b,v,u,v,dt,.987);u.set(a);v.set(b);this.project(u,v);
  this.advect(c,d,u,v,dt,Math.exp(-dt*.29));
  // Diffusion blends with fluid neighbors only; edges release rather than reflect.
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let k=y*w+x;if(solid[k]){d[k]=0;continue;}let sum=0,m=0;for(const j of [k-1,k+1,k-w,k+w])if(!solid[j]){sum+=c[j];m++;}d[k]=Math.max(0,c[k]*.967+(m?sum/m:c[k])*.033);if(x===1||x===w-2||y===1||y===h-2)d[k]*=.86;}
 }
}
if(typeof module!=='undefined')module.exports=Fluid;else root.FrostFluid=Fluid;
})(typeof window==='undefined'?globalThis:window);
