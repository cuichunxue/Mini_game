'use strict';
/* DESERT RALLY KING 3D : 外部ライブラリなし WebGL2。座標は +z 前方 / +y 上 / +x 左 */
{
const $=i=>document.getElementById(i), clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t;
const sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}, damp=(a,b,k,dt)=>lerp(b,a,Math.exp(-k*dt));
let seed=7; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const cv=$('c'), gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
if(!gl){$('start').textContent='WebGL2非対応の端末です';throw new Error('no webgl2')}
/* ───────── 1. 地形データ ───────── */
const NX=512,NZ=2728,CS=4,X0=-1024,Z0=-400,FIN=9000;
const H=new Float32Array(NX*NZ), G=new Float32Array(NX*NZ*4), F=new Float32Array(NX*NZ);
const MZ0=1500,MZ1=1690; let HA,HB; // 風で動く砂丘の行範囲 (z=5600..6360)
const perm=new Float32Array(65536);for(let i=0;i<65536;i++)perm[i]=rnd();
const n2=(x,z)=>{const i=Math.floor(x),j=Math.floor(z);let u=x-i,v=z-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
 const a=(i&255)|((j&255)<<8),b=((i+1)&255)|((j&255)<<8),c=(i&255)|(((j+1)&255)<<8),d=((i+1)&255)|(((j+1)&255)<<8);
 return (perm[a]*(1-u)+perm[b]*u)*(1-v)+(perm[c]*(1-u)+perm[d]*u)*v};
/* コースの中心線: [z,x] の点を滑らかにつなぐ。同じ x が続く所は直線(スタート・2つの大ジャンプ・ゴール前) */
const LINE=[[-400,0],[420,0],[720,150],[1040,-25],[1310,-165],[1610,20],[1900,170],[2230,40],[3430,40],[3740,-120],[4030,45],[4320,-110],[4620,55],[4920,-95],[5260,95],[5580,-80],[5930,-260],[6260,-85],[6560,85],[6850,-60],[7130,0],[8170,0],[8420,130],[8690,0],[1e5,0]];
const CXN=4800,cxT=new Float32Array(CXN+2);for(let i=0,k=0;i<CXN+2;i++){const z=i*2-400;while(z>LINE[k+1][0])k++;const a=LINE[k],b=LINE[k+1],t=(z-a[0])/(b[0]-a[0]);cxT[i]=lerp(a[1],b[1],.5-.5*Math.cos(Math.PI*t))}
const cx=z=>{const q=clamp((z+400)/2,0,CXN),i=q|0;return lerp(cxT[i],cxT[i+1],q-i)};
const slope=z=>(cx(z+12)-cx(z-12))/24,bend=z=>(cx(z+24)-2*cx(z)+cx(z-24))/576; // 向きと曲がり具合(+は左へ)
const ROAD=19; // 路面の半幅
/* カーブの一覧: 山と谷の頂点。dir=-1 右 / 1 左 */
const CURVES=[];for(let i=2;i<LINE.length-2;i++){const a=LINE[i-1],b=LINE[i],c=LINE[i+1];const d=Math.sign(c[1]-b[1]||a[1]-b[1]);if(b[1]==c[1]||a[1]==b[1])continue;const k=Math.abs(bend(b[0]));if(k>.002)CURVES.push({z:b[0],x:b[1],dir:d,k})}
const prof=(u,p,k)=>{u-=Math.floor(u);if(u<p)return Math.pow(u/p,k);const t=(u-p)/(1-p);return (1-t)*(1-t)*(1+t*.6)};
let firmOut=0;
function hgt(x,z,w){
 const calm=sst(120,650,z)*(1-sst(8550,8850,z)), rockZ=sst(3650,3850,z)*(1-sst(4850,5050,z));
 let h=26*n2(x/620+3,z/620)+8*n2(x/210,z/210+9);
 const m1=sst(.22,.75,n2(x/210+40,z/380));
 const off=Math.abs(x-cx(z)),bd=bend(z),bk=clamp(Math.abs(bd)*130,0,1),flat=1-.55*(1-sst(50,130,off))*(1-sst(2150,2400,z)*(1-sst(3400,3560,z)))*(1-sst(7100,7250,z)*(1-sst(8120,8260,z)));
 h+=prof(z/290+1.1*n2(x/380,z/640+w)+w*.55,.74,1.55)*(7+17*m1)*calm*(1-.85*rockZ)*flat;
 h+=prof(z/104+x/420+1.4*n2(x/150+7,z/240),.7,1.4)*3.4*sst(.35,.7,n2(x/260+90,z/420))*calm*flat;
 {const ou=(x-cx(z))*-Math.sign(bd);h+=7*bk*sst(16,46,ou)*(1-.8*sst(52,130,ou))} // カーブ外側の土手
 h+=1.1*n2(x/27,z/27)*calm;
 // 象徴となる2つの超巨大砂丘
 const big=(c,A,run,drop,dep)=>{const cr=c+70*(n2(x/240+c,5)-.5),d=z-cr;if(d<-run||d>900)return 0;
  const hh=A*(.8+.35*n2(x/300,c));if(d<0)return hh*Math.pow(1+d/run,1.7);
  const e=sst(0,1,d/drop);return lerp(hh,-dep,1-Math.pow(1-d/drop<0?0:1-d/drop,1.8))*(1-sst(420,900,d))};
 const fl=1-.8*(sst(2250,2500,z)*(1-sst(3400,3700,z)));
 h=h*fl+(1-fl)*14+big(2800,74,430,190,30)+big(7650,62,380,170,18);
 let firm=sst(.42,.66,n2(x/150+20,z/290+4))*(1-m1*.7);
 const road=1-sst(ROAD-4,ROAD+5,off);firm=Math.max(lerp(firm*.35,1,road),1-calm,rockZ*.45);
 const edge=175+90*n2(3,z/160)+ (x>0?30:0);
 const me=rockZ*sst(edge,edge+34,off+34*(n2(x/46,z/46)-.5));
 if(me>0){h+=me*(46+46*n2(x/120+5,z/150)+10*Math.floor(3*n2(x/60,z/60)));firm=1+me}
 // 遠景の岩山
 const o2=sst(560,680,Math.abs(x)+120*(n2(x/90,z/90)-.5))*sst(.56,.7,n2(x/330+60,z/420));
 if(o2>0){h+=o2*(80+60*n2(x/130,z/130));firm=Math.max(firm,1+o2)}
 firmOut=firm;return h}
// 太陽: 前方やや右の低い夕日
const SUN=(()=>{const el=.36,az=.66;return[-Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)]})();
const mirX=i=>{i=((i%1024)+1024)%1024;return i<512?i:1023-i};
function lightRow(j){const sx=SUN[0]/SUN[2],tn=SUN[1]/SUN[2]*CS;
 for(let i=0;i<NX;i++){const k=j*NX+i,h=H[k];
  const jm=Math.max(j-1,0)*NX+i,jp=Math.min(j+1,NZ-1)*NX+i;
  const gx=(H[j*NX+Math.min(i+1,NX-1)]-H[j*NX+Math.max(i-1,0)])/8,gz=(H[jp]-H[jm])/8,il=1/Math.sqrt(1+gx*gx+gz*gz);
  let oc=0;for(let s=1;s<52&&j+s<NZ;s++){const fx=i+sx*s,a=Math.floor(fx),f=fx-a;if(a<0||a>NX-2)break;
   const q=(j+s)*NX+a,o=(H[q]*(1-f)+H[q+1]*f-h-tn*s)/(.5+s*.13);if(o>oc){oc=o;if(oc>1)break}}
  const g=k*4;G[g]=-gx*il;G[g+1]=-gz*il;G[g+2]=1-clamp(oc,0,1);G[g+3]=F[k]}}
/* 3次Bスプライン補間: JS物理とGPU頂点で同一の面になる */
let hH=0,hX=0,hZ=0,hF=0,hS=0;const wx=new Float64Array(4),wz=new Float64Array(4),dx=new Float64Array(4),dz=new Float64Array(4);
const bs=(w,d,t)=>{const u=1-t;w[0]=u*u*u/6;w[1]=(3*t*t*t-6*t*t+4)/6;w[2]=(-3*t*t*t+3*t*t+3*t+1)/6;w[3]=t*t*t/6;
 d[0]=-u*u/2;d[1]=(3*t*t-4*t)/2;d[2]=(-3*t*t+2*t+1)/2;d[3]=t*t/2};
function ground(x,z){const fx=(x-X0)/CS,fz=(z-Z0)/CS,i=Math.floor(fx),j=Math.floor(fz);bs(wx,dx,fx-i);bs(wz,dz,fz-j);hH=hX=hZ=0;
 for(let b=0;b<4;b++){const r=clamp(j-1+b,0,NZ-1)*NX;let s=0,e=0;for(let a=0;a<4;a++){const v=H[r+mirX(i-1+a)];s+=v*wx[a];e+=v*dx[a]}hH+=s*wz[b];hX+=e*wz[b];hZ+=s*dz[b]}
 hX/=CS;hZ/=CS;const k=(clamp(j,0,NZ-1)*NX+mirX(i))*4;hS=G[k+2];hF=G[k+3];return hH}
/* ───────── 2. WebGL補助 ───────── */
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o};
const nrm=v=>{const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const viewRot=(f,roll=0)=>{f=nrm(f);let r=nrm(crs(f,[0,1,0])),u=crs(r,f);const c=Math.cos(roll),s=Math.sin(roll);const r2=r.map((v,i)=>v*c+u[i]*s),u2=u.map((v,i)=>v*c-r[i]*s);
 return new Float32Array([r2[0],u2[0],-f[0],0,r2[1],u2[1],-f[1],0,r2[2],u2[2],-f[2],0,0,0,0,1])};
const persp=(t,as,n,f)=>new Float32Array([1/(t*as),0,0,0,0,1/t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);
const basis=(X,U,Fw,p)=>new Float32Array([X[0],X[1],X[2],0,U[0],U[1],U[2],0,Fw[0],Fw[1],Fw[2],0,p[0],p[1],p[2],1]);
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);
  gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;\n'+s);gl.compileShader(o);
  if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o)+s.slice(0,200));gl.attachShader(p,o)}
 ['a0','a1','a2','a3','a4','a5'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
 const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),l=gl.getUniformLocation(p,a.name),T=a.type;
  u[a.name]=T==gl.FLOAT_MAT4?v=>gl.uniformMatrix4fv(l,false,v):T==gl.FLOAT_VEC4?v=>gl.uniform4fv(l,v):T==gl.FLOAT_VEC3?v=>gl.uniform3fv(l,v):T==gl.FLOAT_VEC2?v=>gl.uniform2fv(l,v):T==gl.FLOAT?v=>gl.uniform1f(l,v):v=>gl.uniform1i(l,v)}
 return{p,u,use(o){gl.useProgram(p);this.set(o)},set(o){for(const k in o)if(u[k])u[k](o[k])}}}
const vbuf=(d,t=gl.ARRAY_BUFFER,m=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,m);return b};
const tex=(w,h,int,fmt,ty,d,min=gl.LINEAR,mag=gl.LINEAR,wrap=gl.CLAMP_TO_EDGE)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,int,w,h,0,fmt,ty,d);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,mag);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);return t};
const bindT=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
const fbo=(t)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(t)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return f};
gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
// タイル可能なノイズ (R:fbm G:別fbm B:細粒 A:中粒)
const noiseT=(()=>{const N=256,d=new Uint8Array(N*N*4),per=(x,y,p,o)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const q=(a,b)=>perm[(((a%p)+p)%p+o*31&255)|((((b%p)+p)%p+o*17&255)<<8)];
  return lerp(lerp(q(i,j),q(i+1,j),u),lerp(q(i,j+1),q(i+1,j+1),u),v)};
 const fb=(x,y,p,o)=>{let s=0,a=.5;for(let k=0;k<5;k++){s+=a*per(x*p,y*p,p,o+k);p*=2;a*=.5}return s/.97};
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4,x=i/N,y=j/N;d[k]=fb(x,y,4,1)*255;d[k+1]=fb(x,y,6,9)*255;d[k+2]=rnd()*255;d[k+3]=fb(x,y,24,20)*255}
 const t=tex(N,N,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,d,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);
 const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4);return t})();
/* ───────── 3. シェーダー ───────── */
const COM=`
uniform vec3 uCam,uSun;uniform float uT,uDens,uDust;uniform sampler2D uNoise;
vec3 horizon(vec3 d){float s=max(dot(normalize(d.xz),normalize(uSun.xz)),0.);return mix(vec3(.74,.60,.47),vec3(1.25,.86,.48),s*s*s);}
const vec3 DUST=vec3(.74,.40,.17);
vec3 fogC(vec3 d){return mix(horizon(d),DUST,uDust);}
vec3 skyB(vec3 d){float y=max(d.y,0.);vec3 c=mix(horizon(d),vec3(.13,.29,.56),1.-exp(-y*4.2));float s=max(dot(d,uSun),0.);
 c+=vec3(1.,.62,.28)*(pow(s,10.)*.35+pow(s,90.)*1.8);return mix(c,DUST*(.75+.5*s),uDust);}
vec3 fogit(vec3 c,vec3 rel){float l=length(rel);vec3 d=rel/l;float f=1.-exp(-pow(l*uDens,1.35));vec3 k=fogC(d)+vec3(1.,.55,.2)*pow(max(dot(d,uSun),0.),12.)*.45*(1.-uDust);return mix(c,k,clamp(f,0.,1.));}
vec3 tone(vec3 x){x*=.46;x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);return pow(clamp(x,0.,1.),vec3(1./2.2));}
`;
const SHD=`uniform mat4 uSM,uHM;uniform sampler2DShadow uShad,uHS;
float hsh(vec3 rel){vec3 p=(uHM*vec4(rel,1.)).xyz*.5+.5;if(p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.)return 1.;p.z-=.00012;float s=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*1.3/1024.;s+=texture(uHS,vec3(p.xy+o,p.z));}return s/9.;}
float fsh(vec3 rel){vec4 q=uSM*vec4(rel,1.);vec3 p=q.xyz*.5+.5;if(p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.)return 1.;p.z-=.0016;float s=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*1.4/1024.;s+=texture(uShad,vec3(p.xy+o,p.z));}return s*.25;}
float shd(vec3 rel){return min(fsh(rel),hsh(rel));}
`;
const HVS=`uniform sampler2D uH;
int mx(int i){i=((i%1024)+1024)%1024;return i<512?i:1023-i;}
vec4 bw(float t){float u=1.-t;return vec4(u*u*u,3.*t*t*t-6.*t*t+4.,-3.*t*t*t+3.*t*t+3.*t+1.,t*t*t)/6.;}
float hh(vec2 p){vec2 f=(p-vec2(${X0}.,${Z0}.))/4.,i=floor(f);vec4 a=bw(f.x-i.x),b=bw(f.y-i.y);float s=0.;for(int y=0;y<4;y++){int r=clamp(int(i.y)-1+y,0,${NZ-1});for(int x=0;x<4;x++)s+=texelFetch(uH,ivec2(mx(int(i.x)-1+x),r),0).r*a[x]*b[y];}return s;}
`;
const pTer=prog(COM+HVS+`in vec2 a0;uniform mat4 uVP;uniform vec2 uC;uniform float uS,uExt;uniform vec2 uOrg;out vec3 vR;out vec2 vW,vP;
void main(){vec2 p=uC+a0*uS;vec2 q=abs(p-uCam.xz);float k=smoothstep(.6,.9,max(q.x,q.y)/uExt);p-=mod(a0,2.)*uS*k;
 float y=hh(p);vR=vec3(p.x-uCam.x,y-uCam.y,p.y-uCam.z);vW=p-uOrg;vP=p;gl_Position=uVP*vec4(vR,1.);}`,
COM+SHD+`in vec3 vR;in vec2 vW,vP;uniform sampler2D uNrm,uTrk,uRd;uniform vec4 uIn;uniform vec3 uTc;uniform float uStreak;out vec4 o;
void main(){if(vP.x>uIn.x&&vP.x<uIn.z&&vP.y>uIn.y&&vP.y<uIn.w)discard;
 vec2 uv=vec2((vP.x-(${X0}.))/2048.+.5/512.,(vP.y-(${Z0}.))/${NZ*CS}.+.5/${NZ}.);vec4 g=texture(uNrm,uv);
 float firm=clamp(g.w,0.,1.),rock=smoothstep(.15,.7,g.w-1.);vec3 N=vec3(g.x,sqrt(max(1.-g.x*g.x-g.y*g.y,.05)),g.y);
 rock=max(rock,smoothstep(.62,.8,length(g.xy))*step(1.02,g.w));
 vec4 a=texture(uNoise,vW/64.),b=texture(uNoise,vW/8.),c=texture(uNoise,vW/512.*3.);float L=length(vR);
 // 風紋
 float p1=dot(vW,vec2(92.,1140.)/512.)*6.2832+a.r*13.+b.g*2.5,p2=dot(vW,vec2(-30.,156.)/512.)*6.2832+c.g*22.+a.g*7.;
 float f1=1.-smoothstep(.5,2.4,fwidth(p1)),f2=1.-smoothstep(.6,2.6,fwidth(p2));float sf=(1.-firm*.8)*(1.-rock);
 float r1=cos(p1)*f1*sf,r2=cos(p2)*f2*sf;vec3 n=N;n.z+=r1*.17+r2*.08;n.x+=r1*.03+(b.r-.5)*.22*exp(-L*.03)+(a.g-.5)*.12;n.z+=(b.g-.5)*.22*exp(-L*.03);
 if(rock>0.){vec4 k=texture(uNoise,vec2(vW.x+vW.y,vR.y+uCam.y)/32.);n+=(k.rgr-.5)*1.3*rock;}
 // 轍
 float tr=0.;vec2 td=abs(vP-uTc.xy);if(max(td.x,td.y)<uTc.z*.5-2.){vec2 tu=vW/uTc.z;tu=vP/uTc.z;float e=1./2048.;tr=texture(uTrk,tu).r;float tx=texture(uTrk,tu+vec2(e,0)).r-texture(uTrk,tu-vec2(e,0)).r,ty=texture(uTrk,tu+vec2(0,e)).r-texture(uTrk,tu-vec2(0,e)).r;
  float ed=smoothstep(uTc.z*.5-2.,uTc.z*.5-14.,max(td.x,td.y))*exp(-L*.016);tr*=ed;n.xz+=vec2(tx,ty)*1.1*ed;}
 n=normalize(n);float ndl=max(dot(n,uSun),0.);float sh=g.z*mix(1.,shd(vR),step(L,110.));
 vec3 alb=mix(vec3(.62,.305,.13),vec3(.77,.425,.215),c.r*.6+a.r*.5);alb*=1.+.10*r1+.06*r2;
 alb=mix(alb,vec3(.40,.235,.13)*(.72+.56*a.a),firm*.85);
 // 道: 踏み固めた帯・わだち・路肩の盛り砂
 float rz=clamp((vP.y+400.)/4.,0.,2399.),rf=floor(rz),r0=texelFetch(uRd,ivec2(int(rf),0),0).r,r1b=texelFetch(uRd,ivec2(int(rf)+1,0),0).r,sl=(r1b-r0)/4.;float of=(vP.x-mix(r0,r1b,rz-rf))/sqrt(1.+sl*sl)+(a.g-.5)*3.,ao2=abs(of);
 float rd=(1.-smoothstep(${ROAD-3}.,${ROAD}.,ao2))*step(0.,vP.y+60.)*step(vP.y,${FIN+60}.);float w1=fwidth(of);
 float ru=(.5+.5*sin(of*2.1+a.a*1.5))*(1.-smoothstep(.5,2.,w1))*(.45+.55*b.r);alb=mix(alb,vec3(.345,.180,.092)*(.80+.45*a.a),rd*.80);alb*=1.-rd*ru*.30;
 float eg=smoothstep(${ROAD-2}.,${ROAD}.5,ao2)*(1.-smoothstep(${ROAD}.5,${ROAD+4}.,ao2))*step(0.,vP.y+60.);alb=mix(alb,vec3(.93,.60,.33),eg*.55);
 float st=sin((vR.y+uCam.y)*.55+a.r*4.+c.r*8.);alb=mix(alb,mix(vec3(.36,.155,.075),vec3(.55,.29,.15),.5+.5*st)*(.6+.8*b.a),rock);
 alb*=1.+(texture(uNoise,vW).b-.5)*.34*exp(-L*.07);alb*=1.-.38*tr;
 vec3 V=-vR/L;float gz=pow(1.-max(dot(N,V),0.),4.);
 vec3 col=alb*(vec3(3.7,2.62,1.62)*ndl*sh+vec3(.36,.46,.68)*(.55+.45*n.y)*1.02+vec3(.42,.22,.10)*(1.-.4*n.y));
 col+=vec3(1.,.66,.36)*sh*pow(max(dot(reflect(-uSun,n),V),0.),10.)*.35*(1.-rock);col+=gz*vec3(.30,.18,.09)*sh*max(dot(-V,uSun),0.);
 float gl2=texture(uNoise,vW*2.).b;col+=step(.985,gl2)*sh*ndl*exp(-L*.09)*vec3(1.6,1.3,.9);
 // 地を這う飛砂
 vec2 wv=vec2(vW.x/64.,vW.y/256.-uT*.0)+vec2(0.,-uT*.22);float sn=texture(uNoise,wv+a.rg*.05).r*texture(uNoise,wv*vec2(2.,1.)+vec2(.3,-uT*.13)).g;
 float sw=smoothstep(.27,.46,sn)*uStreak*(1.-exp(-L*.02))*(1.-.65*rd);col=mix(col,vec3(1.18,.80,.47)*(.45+.55*sh)*mix(vec3(1.),DUST*1.5,uDust),sw);
 o=vec4(tone(fogit(col,vR)),1.);}`);
const meshVS=(inst)=>`in vec3 a0,a1,a2;in vec2 a3;${inst?'in vec4 a4;in vec4 a5;':'uniform mat4 uM;'}uniform mat4 uVP;out vec3 vR,vN,vC,vL;out vec2 vM;
${inst?'uniform vec3 uCam;':''}void main(){vL=a0;vM=a3;vC=a2;${inst?`float c=cos(a5.x),s=sin(a5.x);mat3 r=mat3(c,0,-s,0,1,0,s,0,c);vec3 p=r*(a0*a4.w*vec3(1.,a5.y,1.))+(a4.xyz-uCam);vN=r*a1;vC*=a5.z;`:'vec3 p=(uM*vec4(a0,1.)).xyz;vN=mat3(uM)*a1;'}vR=p;gl_Position=uVP*vec4(p,1.);}`;
const meshFS=COM+SHD+`in vec3 vR,vN,vC,vL;in vec2 vM;uniform vec3 uPaint;uniform float uLit,uGlow,uDirt,uRock;out vec4 o;
void main(){vec3 N=normalize(vN),V=-normalize(vR);if(dot(N,V)<0.)N=-N;float m=vM.y,gs=vM.x;vec3 al=vC;if(uRock>.5&&gs>.1){vec4 k=texture(uNoise,vL.xy*.55+vL.z*.31),q=texture(uNoise,vL.zy*vec2(1.6,2.4)+vL.x*.5);N=normalize(N+(k.rga-.5)*1.1+(q.rga-.5)*.7);al*=(.75+.9*q.r)*mix(1.,.72,smoothstep(.4,.6,fract(vL.y*2.3+k.r*1.5)))*1.25;}if(m>.5&&m<1.5)al*=uPaint;
 float dn=texture(uNoise,vL.zy*.35+vL.x*.2).r;float di=uDirt*clamp(smoothstep(1.5,.2,vL.y)*1.1*dn+.25*dn*max(N.y,0.),0.,.85);al=mix(al,vec3(.60,.38,.19),di);gs*=1.-di;
 float ndl=max(dot(N,uSun),0.),sh=uLit*shd(vR+N*.03);vec3 Hv=normalize(uSun+V),R=reflect(-V,N);float pw=mix(8.,260.,gs*gs),F0=mix(.04,.45,step(1.5,m)*step(m,2.5));
 float fr=F0+(1.-F0)*pow(1.-max(dot(N,V),0.),5.);vec3 env=R.y>0.?skyB(R):mix(horizon(R)*.6,vec3(.50,.29,.13),min(-R.y*4.,1.));
 vec3 c=al*(vec3(3.6,2.6,1.65)*ndl*sh+vec3(.36,.46,.68)*(.6+.4*N.y)+vec3(.50,.28,.13)*(.5-.5*N.y));c+=env*fr*gs*1.1;c+=vec3(3.4,2.5,1.6)*sh*pow(max(dot(N,Hv),0.),pw)*(pw+8.)/40.*fr*1.6*gs;
 if(m>2.5)c=vC*(m>3.5?2.6:1.2+uGlow*3.);
 o=vec4(tone(fogit(c,vR)),1.);}`;
const pMesh=prog(meshVS(0),meshFS),pInst=prog(meshVS(1),meshFS);
const CARV=`in vec3 a0;in vec2 a1;in vec3 a2;uniform mat4 uM,uVP;uniform float uCk,uSt;
const vec3 WC=vec3(.29,1.16,.50),WA=vec3(0.,-.377,.926);vec3 ro(vec3 p,float a){float c=cos(a),s=sin(a);return p*c+cross(WA,p)*s+WA*dot(WA,p)*(1.-c);}out vec3 vR,vN,vL,vO;flat out int vM;out float vA;void main(){vL=a0/8192.;vO=a2;vM=int(a1.x+.5);vec3 P=vL,Nn=a2;
 if(uCk>.5){float w=0.;if(vM==2&&P.x>.09&&P.x<.49&&P.y>1.&&P.y<1.32&&P.z>.42&&P.z<.578)w=1.;else if(vM==13&&P.x>-.02&&P.x<.6&&P.y>1.03&&P.z>-.1)w=smoothstep(0.,.44,P.z);
  if(w>0.){P=WC+ro(P-WC,uSt*w);Nn=ro(a2,uSt*w);}
  if(P.x>.1&&P.x<.5&&P.z>-.45&&P.z<.02&&(P.y>1.3&&(vM==12||vM==18)||P.y>1.22&&vM==13))P=vec3(.29,.9,-.3);}vA=a1.y/255.;vec3 p=(uM*vec4(P,1.)).xyz;vN=mat3(uM)*Nn;vR=p;gl_Position=uVP*vec4(p,1.);}`;
const CARF=COM+SHD+`in vec3 vR,vN,vL,vO;flat in int vM;in float vA;uniform vec3 uPaint,uRim,uUp,uHub;uniform float uLit,uGlow,uDirt,uNo,uWheel;uniform sampler2D uLiv,uDig;out vec4 o;
// 0-23: 塗装上面/カーボン/樹脂/ゴム/鋼/ケージ/アルミ/ホイール/布/レンズ/尾灯/LED/ヘルメット/スーツ/バネ/排気管/ディスク/赤部品/シールド/排気口/画面/塗装側面/塗装後面/網
const vec3 C[24]=vec3[24](vec3(1),vec3(.018,.019,.022),vec3(.022,.022,.024),vec3(.021,.020,.019),vec3(.40,.39,.38),vec3(.030,.031,.034),vec3(.74,.74,.75),vec3(1),vec3(.045,.045,.052),vec3(.72,.76,.80),vec3(.5,.01,.006),vec3(1.,.92,.75),vec3(.85,.83,.78),vec3(.62,.60,.56),vec3(.95,.62,.02),vec3(.52,.40,.30),vec3(.46,.44,.43),vec3(.72,.045,.015),vec3(.012,.013,.016),vec3(1.,.22,.03),vec3(.05,.35,.45),vec3(1),vec3(1),vec3(.008));
const vec3 K[24]=vec3[24](vec3(.42,0.,1.),vec3(.40,0.,1.),vec3(.58,0.,0.),vec3(.86,0.,0.),vec3(.36,1.,0.),vec3(.42,0.,.25),vec3(.27,1.,0.),vec3(.30,.85,.5),vec3(.95,0.,0.),vec3(.06,0.,1.),vec3(.12,0.,1.),vec3(.2,0.,0.),vec3(.30,0.,1.),vec3(.92,0.,0.),vec3(.38,0.,.6),vec3(.34,1.,0.),vec3(.30,1.,0.),vec3(.42,.2,.4),vec3(.05,0.,1.),vec3(.6,0.,0.),vec3(.15,0.,1.),vec3(.42,0.,1.),vec3(.42,0.,1.),vec3(.8,0.,0.));
float dig(vec2 u){if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return 0.;float d=u.x<.5?floor(uNo/10.):mod(uNo,10.);return textureLod(uDig,vec2((d+fract(u.x*2.)*.92+.04)/10.,u.y),clamp(log2(fwidth(vR.y+vR.x)*300.),0.,3.)).r;}
vec3 envm(vec3 R,float ro){float y=R.y;vec3 g=vec3(.62,.35,.155)*(1.05-.35*smoothstep(0.,-1.,y));vec3 s=skyB(normalize(vec3(R.x,max(y,.015+ro*.25),R.z)));if(ro>.5)s=mix(s,vec3(.62,.60,.62),ro-.4);float w=.03+ro*.55;
 float hz=.5+.5*sin(atan(R.x,R.z)*5.+sin(atan(R.x,R.z)*11.))*.5;s=mix(vec3(.40,.24,.15),s,smoothstep(.05*hz,.05*hz+.03+ro*.3,y));return mix(g,s,smoothstep(-w,w,y));}
float D(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(3.1416*d*d);}
void main(){vec3 N=normalize(vN),V=-normalize(vR);int m=vM;vec3 al=C[m],k=K[m];float ro=k.x,me=k.y,co=k.z,ao=vA;vec3 em=vec3(0);vec3 ab=abs(vO);
 vec4 n1=texture(uNoise,vL.zy*1.7+vL.x*.6),n2=texture(uNoise,vL.xz*2.3+vL.y*.7);
 if(m==0||m==21){vec2 u;if(m==21){float s=vL.x<0.?1.:-1.;u=vec2(.5+vL.z*s/5.,(1.70-vL.y)/1.25*.25+(s>0.?0.:.25));}else u=vec2(.5+vL.z/5.,.5+(1.25-vL.x)/2.5*.5);vec3 q=texture(uLiv,u).rgb;q/=max(q.r+q.g+q.b,.01);
  float nm=0.;if(m==21){float s=vL.x<0.?1.:-1.;nm=dig(vec2((vL.z*s+.24*s)/.40+.5,(1.02-vL.y)/.32));}else if(vL.z>.95)nm=dig(vec2(.5-vL.x/.26*-1.*-1.,.5+(vL.z-1.32)/.20));
  al=uPaint*q.r+vec3(.80,.76,.67)*q.g+vec3(.022,.023,.027)*q.b;al=mix(al,vec3(.02),nm);float fl=texture(uNoise,vL.zy*9.+vL.x*7.).b;if(q.r>.5&&nm<.5){al*=.82+.36*fl;N=normalize(N+(vec3(fl,n1.b,n2.b)-.5)*.03);me=.25;}}
 else if(m==22){al=uPaint;}
 else if(m==7)al=uRim;
 else if(m==1){vec2 w=(ab.y>.6?vL.xz:ab.x>.6?vL.zy:vL.xy)*110.;float f=1.-smoothstep(.3,1.2,fwidth(w.x)+fwidth(w.y)),c=step(.5,fract((floor(w.x)+floor(w.y))*.25));al*=1.+(c*2.6-.6)*f;N=normalize(N+vec3((c-.5)*.10*f,0.,0.));}
 else if(m==3){N=normalize(N+(n1.rga-.5)*.22);al*=.8+.5*n1.a;}
 else if(m==8){vec2 w=vL.xy*260.;al*=.8+.4*n2.b;}
 else if(m==5||m==2)N=normalize(N+(vec3(n1.b,n2.b,n1.a)-.5)*.05);
 else if(m==15){al=mix(al,vec3(.32,.26,.42),smoothstep(.4,.7,n1.r)*.7);}
 else if(m==16){ro=.22+.12*sin(length(vL.yz)*900.)*(1.-smoothstep(.1,.6,fwidth(length(vL.yz)*900.)));}
 else if(m==18&&vL.z<-2.0&&abs(vL.x)<.15){float d=dig(vec2(.5-vL.x/.24,.5+(.875-vL.y)/.135));al=mix(vec3(.80,.76,.67),vec3(.02),d);ro=.4;}
 if(m==10){em=vec3(1.,.035,.01)*(.5+uGlow*3.4);}if(m==11)em=vec3(1.,.86,.58)*3.2;if(m==19)em=vec3(1.,.30,.05)*(.15+uGlow*2.6);if(m==20)em=vec3(.10,.55,.70)*(.35+.65*step(.45,fract(vL.x*60.))*step(.35,fract(vL.y*70.)));
 float up=uWheel>.5?dot(N,uUp):vO.y;if(uWheel>.5){float hy=dot(vR-uHub,uUp)/.52;ao*=mix(1.,.42,smoothstep(-.1,.8,hy));}
 // 砂の堆積: 低い所・上向き面・すき間
 float hgt=uWheel>.5?.4:vL.y;float di=smoothstep(1.25,.35,hgt)*(.35+.9*n1.r)+max(up,0.)*.45*n2.r+(1.-vA)*.55*n1.g;di=smoothstep(.42,1.05,di*(.55+uDirt*.75))*(m==9||m==10||m==11||m==20?.25:.88);if(m==3)di=max(di,uDirt*.55*n1.r+.12);
 vec3 dc=vec3(.54,.325,.155);al=mix(al,dc,di);ro=mix(ro,.95,di);me*=1.-di;co*=1.-di;
 float a=max(ro*ro,.012),nv=max(dot(N,V),.04);vec3 hv=normalize(uSun+V);float nl=max(dot(N,uSun),0.),nh=max(dot(N,hv),0.),vh=max(dot(V,hv),0.);float sh=uLit*shd(vR+N*.012);
 vec3 F0=mix(vec3(.04),al,me),F=F0+(1.-F0)*pow(1.-vh,5.);vec3 Lc=vec3(3.7,2.62,1.62);
 float vis=.25/((nv*(1.-a*.5)+a*.5)*(nl*(1.-a*.5)+a*.5)+.02);vec3 dif=al*(1.-me);
 vec3 amb=mix(vec3(.62,.36,.18),vec3(.40,.50,.72),.5+.5*N.y)*1.75;vec3 c=dif*(Lc*nl*sh+amb*ao*(.35+.65*ao));c+=Lc*nl*sh*min(D(nh,a)*vis,30.)*F*3.1416*.5;
 vec3 R=reflect(-V,N);float so=clamp(pow(nv+ao,2.)-1.+ao,0.,1.)*ao;vec3 Fe=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);c+=envm(R,ro)*Fe*so*(1.2-.35*ro);
 if(co>.01){vec3 G=normalize(vN);float g2=max(dot(G,V),.04),fc=(.04+.96*pow(1.-g2,5.))*co;c=c*(1.-fc)+envm(reflect(-V,G),.02)*fc*so*1.15+Lc*sh*min(D(max(dot(G,hv),0.),.012),260.)*.25*(.04+.96*pow(1.-vh,5.))*co*max(dot(G,uSun),0.)*3.;}
 c+=em;o=vec4(tone(fogit(c,vR)),1.);}`;
const pCar=prog(CARV,CARF),pCarD=prog(CARV,'void main(){}');
const depFS='void main(){}',pMeshD=prog(meshVS(0),depFS),pInstD=prog(meshVS(1),depFS);
const FSQ='out vec2 v;void main(){v=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(v*2.-1.,Z,1.);}';
const pSky=prog('#define Z .99999\n'+FSQ,COM+`in vec2 v;uniform mat4 uIV;uniform vec2 uTan;out vec4 o;void main(){vec2 q=v*2.-1.;vec3 d=normalize(mat3(uIV)*vec3(q*uTan,-1.));vec3 c=skyB(d);float s=dot(d,uSun);
 c+=vec3(26.,18.,9.)*smoothstep(.9994,.9998,s)*(1.-uDust);
 if(d.y>.0){vec2 u=d.xz/(d.y+.09);float k=texture(uNoise,u*vec2(.055,.02)+vec2(uT*.0006,0)).r*.65+texture(uNoise,u*vec2(.21,.07)).g*.35;k=smoothstep(.5,.82,k)*smoothstep(.02,.22,d.y);c=mix(c,mix(vec3(1.05,.85,.72),vec3(1.6,1.1,.65),pow(max(s,0.),6.)),k*.62*(1.-uDust));}
 // 地平線の山並み
 float an=atan(d.x,d.z)/6.2832;for(int i=0;i<2;i++){float f=float(i);float r=.010+.052*(1.-f*.45)*pow(texture(uNoise,vec2(an*2.+f*.37,.13+f*.31)).r,1.6)+.004*texture(uNoise,vec2(an*14.,.7)).g;
  float m=smoothstep(r+.0012,r-.0012,d.y);c=mix(c,mix(horizon(d),vec3(.42,.36,.42),.42-.0*f+.12*f)*(1.-uDust)+DUST*uDust,m);}
 o=vec4(tone(c),1.);}`);
const pPar=prog(COM+`in vec4 a0;in vec4 a1;uniform mat4 uVP;uniform vec3 uRt,uUp;out vec2 v;out vec4 k;out vec3 vR;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;v=q;float c=cos(a1.y),s=sin(a1.y);vec2 r=vec2(q.x*c-q.y*s,q.x*s+q.y*c)*a0.w;
 vR=a0.xyz-uCam+uRt*r.x+uUp*r.y;k=vec4(a1.x,a1.z,a1.w,fract(a1.y*7.));gl_Position=uVP*vec4(vR,1.);}`,
COM+`in vec2 v;in vec4 k;in vec3 vR;out vec4 o;void main(){float r=length(v);if(r>1.)discard;float n=texture(uNoise,v*.16+k.w*vec2(1.7,3.1)).r,n3=texture(uNoise,v*.4+k.w).a;float a=smoothstep(1.,.15,r+(n-.5)*1.3+(n3-.5)*.4)*smoothstep(1.,.75,r);
 if(k.y>.5)a=smoothstep(1.,.3,r);a*=k.x*smoothstep(0.,.9,vR.y+uCam.y-k.z)*smoothstep(k.y>.5?5.:2.,k.y>.5?8.:7.6,length(vR));vec3 d=normalize(vR);float s=max(dot(d,uSun),0.);
 float li=.62+.55*(v.y*.5+(n-.5)*1.4);vec3 c=mix(vec3(.95,.56,.27),vec3(2.1,1.42,.80),clamp(li,0.,1.))*(.75+li*.35)+vec3(1.,.55,.2)*pow(s,5.)*.45;c=mix(c,DUST*1.25,uDust*.7);
 o=vec4(tone(fogit(c,vR)),a);}`);
const pStorm=prog(COM+`in vec2 a0;uniform mat4 uVP;uniform float uF,uLay,uCx;out vec3 vR;out vec2 vU;void main(){float x=a0.x*1500.,z=uF+.0021*x*x-uLay*55.;float n=textureLod(uNoise,vec2(x/900.+uLay*.3,uT*.006),0.).r;
 float h=a0.y*(210.+260.*n+uLay*60.);z+=sin(a0.y*2.6)*46.+(n-.5)*150.;vU=vec2(x/620.+uLay*.41,h/420.);vR=vec3(uCx+x,h-26.,z)-uCam;vR.y=h-30.-uCam.y+uCam.y*.0;gl_Position=uVP*vec4(vR,1.);}`,
COM+`in vec3 vR;in vec2 vU;uniform float uA,uLay;out vec4 o;void main(){vec2 t=vec2(uT*.012,-uT*.028);vec2 u=vU+vec2(uT*.006*(uLay-1.),0.);float a=texture(uNoise,u+t).r,b=texture(uNoise,u*2.3+t*1.8+a*.14).g,c=texture(uNoise,u*5.5+t*3.+b*.1).r;float n=a*.52+b*.31+c*.17;
 float top=vU.y*420.;float al=smoothstep(0.,.10,n*.75+.42-top/430.+uLay*.04)*uA;float e=texture(uNoise,u+t+vec2(.012,.02)).r-a+(texture(uNoise,u*2.3+t*1.8+vec2(.02,.03)).g-b)*.7;
 vec3 co=mix(vec3(.20,.085,.03),vec3(1.05,.58,.26),clamp(.30-e*3.0+(n-.5)*1.5+top/620.,0.,1.));o=vec4(tone(mix(co,DUST,uDust*.8)),al);}`);
const pBan=prog(`in vec3 a0;in vec2 a1;uniform mat4 uVP;uniform vec3 uO;uniform float uT;out vec2 v;out vec3 vR;void main(){v=a1;vec3 p=a0;p.z+=sin(a0.x*.5+uT*4.)*.12;vR=p+uO;gl_Position=uVP*vec4(vR,1.);}`,COM+`in vec2 v;in vec3 vR;uniform sampler2D uTx;out vec4 o;void main(){vec3 c=texture(uTx,vec2(gl_FrontFacing?v.x:v.x,v.y)).rgb;o=vec4(tone(fogit(c*c*1.7,vR)),1.);}`);
const pTrk=prog('in vec3 a0;out float s;void main(){s=a0.z;gl_Position=vec4(a0.xy*2.-1.,0.,1.);}','in float s;out vec4 o;void main(){o=vec4(smoothstep(1.,.55,abs(s))*(.86+.14*cos(s*9.)));}');
const VSQ='#define Z 0.\n'+FSQ;
const pDown=prog(VSQ,'in vec2 v;uniform sampler2D uA;out vec4 o;void main(){vec3 c=texture(uA,v).rgb;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.93,1.,l),1.);}');
const pBlur=prog(VSQ,'in vec2 v;uniform sampler2D uA;uniform vec2 uD;out vec4 o;void main(){vec3 c=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float k=exp(-float(i*i)/14.);c+=texture(uA,v+uD*float(i)).rgb*k;w+=k;}o=vec4(c/w,1.);}');
const pPost=prog(VSQ,`in vec2 v;uniform sampler2D uA,uB,uMir,uNoise;uniform float uT,uSp,uDustIn,uAs,uFl;uniform vec2 uFoc;uniform vec4 uMR;out vec4 o;
void main(){vec2 u=v;if(uMR.z>0.){vec2 q=(v-uMR.xy)/uMR.zw;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec3 m=texture(uMir,vec2(1.-q.x,q.y)).rgb;o=vec4(m*1.05,1.);return;}}
 vec2 d=v-uFoc;float r=length(d*vec2(min(uAs,1.6),1.));
 u+=(texture(uNoise,v*vec2(3.,9.)+vec2(0.,-uT*.35)).rg-.5)*.0035*smoothstep(.16,.0,abs(v.y-uFoc.y));
 float k=uSp*smoothstep(.22,.85,r);vec3 c=vec3(0);if(k>.002){float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);for(int i=0;i<8;i++)c+=texture(uA,u-d*k*.17*(float(i)+j)/8.).rgb;c*=.125;}else c=texture(uA,u).rgb;
 c+=texture(uB,v).rgb*.32;
 if(uDustIn>.01){vec2 p=vec2(atan(d.y,d.x)*1.6,length(d)*.35-uT*.9);float s=texture(uNoise,p).r*texture(uNoise,p*vec2(2.,.6)+.3).g;c=mix(c,vec3(.80,.53,.30),smoothstep(.2,.5,s)*uDustIn*(.25+r));}
 c=mix(c,c*c*(3.-2.*c),.28);float g=dot(c,vec3(.3,.6,.1));c=mix(vec3(g),c,1.12);c*=1.-.34*smoothstep(.45,1.15,r);c+=uFl*vec3(1.,.8,.5);o=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(39.3,11.1))+uT)*9471.3)-.5)*.018,1.);}`);
/* ───────── 4. メッシュ生成 ───────── */
class MB{constructor(){this.d=[];this.x=null}
 v(p,n,c,m){if(this.x){const M=this.x,r=(a,w)=>[0,1,2].map(i=>M[i]*a[0]+M[4+i]*a[1]+M[8+i]*a[2]+M[12+i]*w);p=r(p,1);n=r(n,0)}this.d.push(...p,...n,...c,...m)}
 quad(a,b,c,d,col,m,ns){const n=ns||(()=>{const k=nrm(crs(b.map((v,i)=>v-a[i]),d.map((v,i)=>v-a[i])));return[k,k,k,k]})(),P=[a,b,c,d];for(const i of[0,1,2,0,2,3])this.v(P[i],n[i],Array.isArray(col[0])?col[i]:col,m)}
 hex(p,c,m){for(const f of[[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]])this.quad(...f.map(i=>p[i]),c,m)}
 box(x,y,z,a,b,l,c,m=[.3,0],tx=1,sh=0){this.hex([[x-a,y-b,z-l],[x+a,y-b,z-l],[x+a,y-b,z+l],[x-a,y-b,z+l],[x-a*tx,y+b,z-l+sh],[x+a*tx,y+b,z-l+sh],[x+a*tx,y+b,z+l+sh],[x-a*tx,y+b,z+l+sh]],c,m)}
 tube(a,b,r,c,m=[.5,0],s=7,r2=r){const f=nrm(b.map((v,i)=>v-a[i])),u=nrm(crs(f,Math.abs(f[1])>.9?[1,0,0]:[0,1,0])),w=crs(f,u);const at=(i,o,R)=>{const t=i/s*6.2832,n=u.map((v,k)=>v*Math.cos(t)+w[k]*Math.sin(t));return[n.map((v,k)=>o[k]+v*R),n]};
  for(let i=0;i<s;i++){const[p,n]=at(i,a,r),[q,k]=at(i+1,a,r),[p2]=at(i,b,r2),[q2]=at(i+1,b,r2);this.quad(p,q,q2,p2,c,m,[n,k,k,n])}}
 lathe(o,ax,pr,c,m,s=24,flat){const f=nrm(ax),u=nrm(crs(f,Math.abs(f[1])>.9?[1,0,0]:[0,1,0])),w=crs(f,u);const N=pr.map((p,i)=>{const a=pr[Math.max(i-1,0)],b=pr[Math.min(i+1,pr.length-1)];const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[-(b[1]-a[1])/l,(b[0]-a[0])/l]});
  const P=(i,k)=>{const t=k/s*6.2832,c1=Math.cos(t),s1=Math.sin(t);const e=u.map((v,j)=>v*c1+w[j]*s1);return[e.map((v,j)=>o[j]+f[j]*pr[i][0]+v*pr[i][1]),nrm(e.map((v,j)=>f[j]*N[i][0]+v*N[i][1]))]};
  for(let i=0;i<pr.length-1;i++)for(let k=0;k<s;k++){const a=P(i,k),b=P(i,k+1),d=P(i+1,k+1),e=P(i+1,k);this.quad(a[0],b[0],d[0],e[0],c,m,[a[1],b[1],d[1],e[1]])}}
 loft(S,colf,m,n=24){const pt=(s,k)=>{const t=k/n*6.2832,e=2/(s[5]||3),c=Math.cos(t),q=Math.sin(t);return[Math.sign(c)*Math.pow(Math.abs(c),e)*s[2],s[1]+Math.sign(q)*Math.pow(Math.abs(q),e)*s[3],s[0]]};
  const g=S.map(s=>Array.from({length:n+1},(_,k)=>pt(s,k)));const nm=(i,k)=>{const a=g[Math.max(i-1,0)][k],b=g[Math.min(i+1,S.length-1)][k],c=g[i][(k-1+n)%n],d=g[i][(k+1)%n];return nrm(crs(d.map((v,j)=>v-c[j]),b.map((v,j)=>v-a[j])).map(v=>-v))};
  for(let i=0;i<S.length-1;i++)for(let k=0;k<n;k++){const p=[[i,k],[i,k+1],[i+1,k+1],[i+1,k]];const P=p.map(q=>g[q[0]][q[1]]);this.quad(...P,P.map(colf),m,p.map(q=>{let v=nm(q[0],q[1]%n);const P2=g[q[0]][q[1]];if(v[0]*P2[0]+v[1]*(P2[1]-S[q[0]][1])<0)v=v.map(x=>-x);return v}))}
  for(const e of[0,S.length-1])for(let k=0;k<n;k++){const c=[0,S[e][1],S[e][0]],z=[0,0,e?-1:1];this.quad(c,g[e][k],g[e][k+1],c,colf(c),m,[z,z,z,z])}}
 arc(cx,y,z,r,a0,a1,w,th,c,m){const n=8,P=(a,R,s)=>[cx+s*w,y+Math.sin(a)*R,z+Math.cos(a)*R];for(let i=0;i<n;i++){const a=lerp(a0,a1,i/n),b=lerp(a0,a1,(i+1)/n),na=[0,Math.sin(a),Math.cos(a)],nb=[0,Math.sin(b),Math.cos(b)];
  this.quad(P(a,r,-1),P(a,r,1),P(b,r,1),P(b,r,-1),c,m,[na,na,nb,nb]);const R=r-th;this.quad(P(a,R,-1),P(a,R,1),P(b,R,1),P(b,R,-1),[.03,.03,.03],[.1,0],[na,na,nb,nb].map(v=>v.map(x=>-x)));for(const s of[-1,1])this.quad(P(a,r,s),P(b,r,s),P(b,R,s),P(a,R,s),c,m)}}
 ball(o,r,c,m,s=12){const p=[];for(let i=0;i<=s/2;i++){const t=i/(s/2)*Math.PI;p.push([-Math.cos(t)*r,Math.max(Math.sin(t)*r,1e-4)])}this.lathe(o,[0,1,0],p,c,m,s)}
 make(inst){const o={n:this.d.length/11,vao:gl.createVertexArray()};gl.bindVertexArray(o.vao);vbuf(new Float32Array(this.d));[[0,3,0],[1,3,12],[2,3,24],[3,2,36]].forEach(([l,s,f])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,44,f)});
  if(inst){o.ib=vbuf(inst);o.ic=inst.length/8;for(const l of[4,5]){gl.enableVertexAttribArray(l);gl.vertexAttribDivisor(l,1)}}gl.bindVertexArray(null);return o}}
const BLK=[.022,.022,.024],DK=[.07,.07,.075],MET=[.42,.41,.40],WH=[.82,.80,.76],W1=[1,1,1],TIRE=[.028,.026,.025];
function wheelGeo(b,w){const R=.52,s=w/2;b.lathe([0,0,0],[1,0,0],[[-s*.8,.30],[-s,.36],[-s,.44],[-s*.82,.50],[-s*.4,R],[s*.4,R],[s*.82,.50],[s,.44],[s,.36],[s*.8,.30]],TIRE,[.12,0],26);
 for(let i=0;i<22;i++)for(let j=-1;j<2;j++){const a=(i+(j?0:.5))/22*6.2832,c=Math.cos(a),q=Math.sin(a),o=b.x;const M=basis([1,0,0],[0,c,q],[0,-q,c],[j*w*.34,c*(R-(j?.02:0)),q*(R-(j?.02:0))]);b.x=o?mul(o,M):M;b.box(0,.012,0,w*(j?.15:.12),.028,.045,[.036,.033,.031],[.1,0]);b.x=o}
 for(const e of[-1,1]){b.lathe([0,0,0],[e,0,0],[[s*.45,.02],[s*.5,.11],[s*.42,.26],[s*.86,.30],[s*.92,.33],[s*.8,.355]],MET,[.75,2],20);b.lathe([0,0,0],[e,0,0],[[s*.90,.29],[s*.99,.32],[s*.90,.35]],W1,[.6,1],20);
  for(let i=0;i<6;i++){const a=i/6*6.2832;b.tube([e*s*.52,Math.cos(a)*.08,Math.sin(a)*.08],[e*s*.80,Math.cos(a)*.29,Math.sin(a)*.29],.032,DK,[.5,2],5)}b.lathe([0,0,0],[e,0,0],[[s*.7,.001],[s*.7,.06],[s*.4,.07]],W1,[.6,1],10)}}
const mirrorX=(f)=>{f(1);f(-1)};
function carGeo(type){const b=new MB(),P=[.75,1],K=[.35,0],T=.036;
 const stripe=p=>Math.abs(p[0])<.17&&p[1]>.9?WH:W1;
 b.loft([[2.28,.74,.24,.07,2.4],[2.05,.78,.42,.13,2.6],[1.6,.86,.52,.19,3],[1.05,.95,.62,.25,3.4],[.75,.93,.74,.27,3.6],[.2,.82,.86,.27,4],[-.7,.84,.86,.29,4],[-1.05,.92,.74,.27,3.4],[-1.5,1.0,.52,.2,3]],stripe,P);
 b.box(0,.50,.1,.78,.05,1.5,DK,K);b.box(0,.56,1.95,.4,.03,.35,MET,[.6,2],.8,.12); // スキッドプレート
 // 前後フェンダー
 mirrorX(s=>{b.arc(s*1.0,.52,1.58,.80,.35,2.45,.24,.03,W1,P);b.arc(s*1.02,.52,-1.48,.84,.55,2.7,.27,.03,W1,P);
  b.box(s*.92,.80,-.2,.10,.20,.55,W1,P,.7);b.box(s*.94,.80,.38,.085,.13,.05,BLK,K);
  b.hex([[s*.90,.72,-.62],[s*1.035,.72,-.62],[s*1.035,.72,.22],[s*.90,.72,.22],[s*.90,.98,-.6],[s*1.02,.98,-.6],[s*1.02,.98,.2],[s*.90,.98,.2]],WH,[.4,0]);
  b.lathe([s*.30,.90,2.06],[0,.1,1],[[0,.085],[.1,.085],[.1,.001]],[1,.93,.75],[1,4],12)});
 b.tube([-.46,.62,2.36],[.46,.62,2.36],.045,DK,K);b.tube([-.36,.92,2.24],[.36,.92,2.24],.03,DK,K);mirrorX(s=>{b.tube([s*.46,.62,2.36],[s*.36,.92,2.24],.035,DK,K);b.tube([s*.36,.92,2.24],[s*.48,.95,1.6],.03,DK,K)});
 if(type==0){ // デザートバギー: むき出しのロールケージ
  b.box(0,1.03,-.1,.60,.14,.72,BLK,[.1,0],.9);mirrorX(s=>{b.box(s*.29,1.28,-.42,.20,.26,.07,DK,K);b.ball([s*.29,1.50,-.20],.155,s>0?WH:W1,[.85,s>0?0:1]);b.box(s*.29,1.50,-.07,.11,.05,.05,BLK,[.95,0]);b.box(s*.29,1.18,-.18,.19,.17,.13,[.10,.10,.12],K)});
  mirrorX(s=>{b.tube([s*.64,1.06,.92],[s*.52,1.78,.22],T,DK,K);b.tube([s*.52,1.78,.22],[s*.52,1.80,-.62],T,DK,K);b.tube([s*.52,1.80,-.62],[s*.74,.98,-.78],T,DK,K);b.tube([s*.52,1.80,-.62],[s*.50,1.08,-1.92],T,DK,K);b.tube([s*.74,1.05,-.72],[s*.58,1.42,.55],T*.8,DK,K);b.tube([s*.51,1.44,-1.26],[s*.70,1.02,-.82],T*.8,DK,K)});
  for(const[y,z,w]of[[1.78,.22,.52],[1.80,-.62,.52],[1.44,-1.26,.51],[1.08,-1.92,.50],[1.06,.92,.64]])b.tube([-w,y,z],[w,y,z],T,DK,K);
  b.box(0,1.835,-.2,.54,.018,.46,W1,P,.96);b.tube([-.5,1.44,-1.26],[.5,1.80,-.62],T*.7,DK,K);b.tube([.5,1.44,-1.26],[-.5,1.80,-.62],T*.7,DK,K);
 }else{ // トロフィートラック: クローズドキャビン
  b.loft([[1.0,1.12,.60,.04,4],[.55,1.32,.60,.24,4],[.25,1.42,.58,.35,4],[-.55,1.44,.57,.36,4],[-.8,1.36,.58,.30,4],[-.95,1.16,.60,.1,4]],p=>p[1]>1.66||p[1]<1.2?W1:[.015,.02,.028],P);
  mirrorX(s=>{b.tube([s*.55,1.74,-.62],[s*.62,1.15,-1.95],T,DK,K);b.box(s*.68,1.12,-1.3,.05,.12,.66,W1,P)});b.box(0,1.80,-.1,.50,.02,.34,BLK,K);b.tube([-.62,1.15,-1.95],[.62,1.15,-1.95],T,DK,K)}
 // ルーフライト
 for(let i=0;i<5;i++)b.lathe([(i-2)*.21,1.93,.24],[0,0,1],[[-.07,.02],[-.05,.08],[.04,.085],[.04,.001]],[1,.92,.7],[.8,4],10);b.box(0,1.90,.17,.54,.02,.03,DK,K);
 // エンジン・排気・スペアタイヤ
 b.box(0,1.12,-1.52,.30,.20,.32,[.16,.155,.15],[.6,2]);for(let i=0;i<4;i++)mirrorX(s=>b.tube([s*.30,1.26,-1.3-i*.13],[s*.42,1.08,-1.36-i*.13],.026,[.5,.36,.22],[.7,2],5));
 mirrorX(s=>{b.tube([s*.40,1.0,-1.45],[s*.36,1.02,-2.02],.06,MET,[.8,2],9);b.tube([s*.36,1.02,-2.02],[s*.36,1.13,-2.20],.065,MET,[.8,2],9,.075);b.lathe([s*.36,1.12,-2.185],[0,.5,-1],[[0,.06],[0,.001]],[1,.32,.06],[1,3],9)});
 {const c=Math.cos(.62),q=Math.sin(.62);b.x=basis([0,c,-q],[1,0,0],[0,-q,-c],[0,1.50,-1.62]);wheelGeo(b,.30);b.x=null}
 // テール
 b.box(0,.86,-1.86,.50,.17,.05,W1,P);b.box(0,.86,-1.915,.24,.105,.008,WH,[.3,0]);mirrorX(s=>{b.box(s*.40,.90,-1.92,.09,.035,.015,[1,.05,.02],[1,3]);b.box(s*.98,.40,-2.05,.22,.20,.012,BLK,K)});
 b.tube([-.62,.62,-2.08],[.62,.62,-2.08],.045,DK,K);mirrorX(s=>{b.tube([s*.62,.62,-2.08],[s*.50,1.08,-1.92],.035,DK,K);b.tube([s*.62,.62,-2.08],[s*.6,.6,-1.3],.035,DK,K)});
 b.tube([.48,1.80,-.62],[.60,3.35,-1.05],.012,DK,K,4);b.quad([.60,3.35,-1.05],[.585,3.08,-.98],[.60,3.02,-1.55],[.63,3.28,-1.62],[1,.30,.03],[.1,0]);
 return b.make()}
const mCar=[carGeo(0),carGeo(1)],mWh=[.34,.42].map(w=>{const b=new MB();wheelGeo(b,w);return b.make()});
const mTube=(()=>{const b=new MB();b.tube([0,0,0],[0,0,1],1,MET,[.5,2],6);return b.make()})(),mSpr=(()=>{const b=new MB();for(let i=0;i<8;i++)b.lathe([0,0,.12+i*.095],[0,0,1],[[-.03,.6],[0,1],[.03,.6]],[1,.75,.1],[.5,0],8);b.tube([0,0,0],[0,0,1],.45,MET,[.8,2],6);return b.make()})();
const mFlag=(()=>{const b=new MB();b.tube([0,-1,0],[0,7.4,0],.05,WH,[.4,0],6);for(let i=0;i<9;i++){const f=t=>1.25*Math.sin(Math.min(1,t*1.15+.12)*2.9),a=i/9,c=(i+1)/9,y=t=>2+t*5.3;b.quad([.05,y(a),0],[.05+f(a),y(a),.12],[.05+f(c),y(c),.12],[.05,y(c),0],i%4==1?WH:W1,[.1,1])}return b.make()})();
const mPole=(()=>{const b=new MB();b.lathe([0,-3,0],[0,1,0],[[0,1.7],[15,1.3],[15.2,.01]],W1,[.3,1],16);return b.make()})();
/* 岩・枯れ草の配置 */
const rocks=[],bucket={};let mRock,mBush;
function rockGeo(sd){const b=new MB(),n=14,m=20,P=(i,k)=>{const t=i/n*Math.PI,a=(k%m)/m*6.2832,v=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)];const q=.62+.55*n2(v[0]*1.7+sd*9+20,v[2]*1.7+v[1]*2+20)+.22*n2(v[0]*4+30+sd,v[1]*4+v[2]*4+30);return v.map(x=>x*q)};
 for(let i=0;i<n;i++)for(let k=0;k<m;k++){const p=[P(i,k),P(i,k+1),P(i+1,k+1),P(i+1,k)];const c=.7+.5*n2(i*.9+sd*5,k*1.2);let N=nrm(crs(p[1].map((v,j)=>v-p[0][j]+1e-5),p[3].map((v,j)=>v-p[0][j]+1e-6)));if(dot(N,p[2])<0)N=N.map(x=>-x);const s=p.map(q=>nrm(q.map((v,j)=>v*1.3+N[j])));b.quad(...p,[.36*c,.18*c,.095*c],[.15,0],s)}return b}
function placeProps(){seed=99;const R=[[],[],[]],B=[];const add=(x,z,s,sq)=>{const r={x,z,s,r:s*.80,sq,a:rnd()*6.28,k:rnd()*3|0};ground(x,z);r.y=hH+s*sq*.18;rocks.push(r)};
 for(let z=3780;z<4920;z+=17){const c=cx(z);for(let k=0;k<2;k++){const x=c+(rnd()-.5)*300,s=rnd()<.24?4+rnd()*4.5:1.6+rnd()*1.8;if(Math.abs(x-c)<ROAD+3+s&&rnd()<.8)continue;add(x,z+rnd()*15,s,.8+rnd()*.6)}}
 for(let z=700;z<8500;z+=60){if(z>2200&&z<3700)continue;const s=rnd()<.8?-1:1;const x=cx(z)+(rnd()-.5)*900;if(Math.abs(x-cx(z))<ROAD+6)continue;add(x,z,1.2+rnd()*2.4,.6+rnd()*.5)}
 for(let z=60;z<8900;z+=11){const x=cx(z)+(rnd()-.5)*520;ground(x,z);if(Math.abs(x-cx(z))>ROAD+3&&hF>.1&&hF<1.2&&Math.abs(hZ)<.2)B.push([x,hH,z,.7+rnd()*.9,rnd()*6,1,.8+rnd()*.4,0])}
 rocks.sort((a,b)=>a.z-b.z);for(const r of rocks){(bucket[Math.floor(r.z/40)]??=[]).push(r);R[r.k].push([r.x,r.y,r.z,r.s,r.a,r.sq,.8+n2(r.x,r.z)*.5,0])}
 mRock=[0,1,2].map(i=>{const m=rockGeo(i).make(new Float32Array(R[i].flat()));m.z=R[i].map(q=>q[2]);return m});
 const b=new MB();for(let i=0;i<26;i++){const a=i*2.4,l=.5+rnd()*.7,t=.35+rnd()*.8,e=[Math.cos(a)*l*Math.sin(t),l*Math.cos(t),Math.sin(a)*l*Math.sin(t)],w=[-Math.sin(a)*.03,0,Math.cos(a)*.03];b.quad(w,w.map(v=>-v),e,e,[.30,.24,.11],[0,0])}
 mBush=b.make(new Float32Array(B.flat()));mBush.z=B.map(q=>q[2])}
/* カーブの矢印看板と路肩の旗 */
const mSign=(()=>{const b=new MB(),R=[.86,.10,.02],W=[.95,.92,.85],D=[.05,.05,.05];for(const x of[-2.1,2.1])b.box(x,.6,.06,.07,1.9,.07,D);b.box(0,2.5,.05,3,1.15,.05,R);
 for(const x of[-1.7,0,1.7]){const q=(a,c)=>b.quad([x+a[0],2.5+a[1],-.03],[x+a[2],2.5+a[3],-.03],[x+c[0],2.5+c[1],-.03],[x+c[2],2.5+c[3],-.03],W,[.2,0]);q([-.75,.85,-.15,.85],[.6,0,0,0]);q([-.75,-.85,-.15,-.85],[.6,0,0,0])}return b.make()})();
const signs=[];for(const c of CURVES)for(let i=-2;i<=2;i++){const z=c.z+i*34,x=cx(z)-c.dir*(ROAD+13);signs.push({z,x,d:c.dir,a:Math.atan(slope(z-50))})}
const pegs=[];for(let z=250;z<8900;z+=50)for(const s of[-1,1])pegs.push({z,x:cx(z)+s*(ROAD+3),s});
/* ゲート（旗門） */
const gates=[[520,0],[980,40],[1420,-50],[1850,30],[2360,0],[2790,0],[3560,20],[4180,0],[4700,0],[5200,-30],[5900,40],[6500,-20],[7000,10],[7330,0],[7640,0],[8200,0]].map(([z,o])=>({z,x:cx(z)+o*.14,w:11}));
/* ───────── 5. バッファ類 ───────── */
const GN=80,LV=7;let terFull,terRing;{const mk=ring=>{const v=[],ix=[],h=GN/2;for(let j=-h;j<=h;j++)for(let i=-h;i<=h;i++)v.push(i,j);for(let j=-h;j<h;j++)for(let i=-h;i<h;i++){if(ring&&i>=-GN/4+1&&i<GN/4&&j>=-GN/4+1&&j<GN/4)continue;const a=(j+h)*(GN+1)+i+h;ix.push(a,a+GN+1,a+1,a+1,a+GN+1,a+GN+2)}
 const o={n:ix.length,vao:gl.createVertexArray()};gl.bindVertexArray(o.vao);vbuf(new Float32Array(v));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);vbuf(new Uint16Array(ix),gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);return o};terFull=mk(0);terRing=mk(1)}
const vNone=gl.createVertexArray();
const vStorm=(()=>{const v=[],ix=[],n=60,m=10;for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)v.push(i/n*2-1,j/m);for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}const o={n:ix.length,vao:gl.createVertexArray()};gl.bindVertexArray(o.vao);vbuf(new Float32Array(v));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);vbuf(new Uint16Array(ix),gl.ELEMENT_ARRAY_BUFFER);return o})();
const SMR=1024,shT=tex(SMR,SMR,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
const shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);
const hsT=tex(SMR,SMR,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);const hsF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,hsF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,hsT,0);gl.drawBuffers([gl.NONE]);
const TS=2048,TW=160,trT=tex(TS,TS,gl.R8,gl.RED,gl.UNSIGNED_BYTE,null,gl.LINEAR,gl.LINEAR,gl.REPEAT),trF=fbo(trT);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
const trVB=vbuf(new Float32Array(9000),gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW),trA=gl.createVertexArray();gl.bindVertexArray(trA);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
const PMAX=1500,pDat=new Float32Array(PMAX*8),pVB=vbuf(pDat,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW),pA=gl.createVertexArray();gl.bindVertexArray(pA);for(const l of[0,1]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,4,gl.FLOAT,false,32,l*16);gl.vertexAttribDivisor(l,1)}gl.bindVertexArray(null);
function banner(txt,w,h){const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.fillStyle='#f0441c';g.fillRect(0,0,1024,128);g.fillStyle='#fff6e6';for(let i=0;i<8;i++)for(let j=0;j<8;j++)if((i+j)%2)for(const x of[0,896]){g.fillRect(x+i*16,j*16,16,16)}g.font='italic 900 98px "Saira Extra Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,512,70,740);
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 const v=[],n=16;for(let i=0;i<n;i++){const q=[[i/n,0],[(i+1)/n,0],[(i+1)/n,1],[i/n,0],[(i+1)/n,1],[i/n,1]];for(const[a,b]of q)v.push((a-.5)*w,b*h,0,1-a,b)}const o={n:v.length/5,t,vao:gl.createVertexArray()};gl.bindVertexArray(o.vao);vbuf(new Float32Array(v));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12);gl.bindVertexArray(null);return o}
let arches=[];
const MW=512,MH=170,miT=tex(MW,MH,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null),miF=fbo(miT);{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,MW,MH);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r)}
let W=0,Ht=0,RT=null,resS=Math.min(devicePixelRatio||1,1.6),resMax=resS;
function resize(){const w=Math.max(2,Math.round(innerWidth*resS)),h=Math.max(2,Math.round(innerHeight*resS));if(w==W&&h==Ht)return;W=cv.width=w;Ht=cv.height=h;
 if(RT){RT.r.forEach(r=>gl.deleteRenderbuffer(r));RT.t.forEach(t=>gl.deleteTexture(t));RT.f.forEach(f=>gl.deleteFramebuffer(f))}
 const ms=Math.min(4,gl.getParameter(gl.MAX_SAMPLES)),mf=gl.createFramebuffer(),r1=gl.createRenderbuffer(),r2=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,mf);
 gl.bindRenderbuffer(gl.RENDERBUFFER,r1);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,r1);
 gl.bindRenderbuffer(gl.RENDERBUFFER,r2);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,ms,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r2);
 const t=tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null),bw=w>>2||1,bh=h>>2||1,a=tex(bw,bh,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null),b=tex(bw,bh,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null);RT={r:[r1,r2],t:[t,a,b],f:[mf,fbo(t),fbo(a),fbo(b)],bw,bh}}
/* ───────── 6. 車両物理 ───────── */
const GR=13.5,VMAX=300/3.6;
const COL=[[.95,.16,.03],[.05,.20,.62],[.93,.62,.03],[.05,.42,.24],[.72,.72,.70],[.32,.06,.42],[.03,.42,.55],[.10,.10,.11],[.70,.26,.42],[.45,.52,.08]];
const NAME=['YOU','FALCON','SCORPION','COBRA','JACKAL','DJINN','VULTURE','MIRAGE','SIROCCO','NOMAD'];
const cars=[];let P;
const ev=[];// 物理→演出のイベント
function newCar(i){const slot=[4,5,3,6,2,7,1,8,0,9][i];return{i,x:(slot-4.5)*-6.6,z:0,y:0,s:0,b:0,yaw:0,pitch:0,roll:0,wr:0,vy:0,air:0,at:0,alt:0,maxAlt:0,x0:0,z0:0,st:0,steer:0,brake:0,boost:0,g:i?.5:.6,bo:0,dr:0,dc:0,kick:0,crash:0,inv:0,sy:0,sv:0,sr:0,sp:0,
 rot:0,wy:[0,0,0,0],wp:null,skill:i?1.03-.0135*i:1,lane:(slot-4.5)*-3,lt:0,tx:0,fin:0,firm:1,lit:1,type:i%2,inSt:0,mul:1,rank:0}}
function stepCar(c,dt){
 ground(c.x,c.z);let gh=hH,gx=hX,gz=hZ;const firm=clamp(hF,0,1),rock=hF>1.35;c.firm=firm;c.lit=lerp(hS,1,sst(3,30,c.y-gh));
 const sY=Math.sin(c.yaw),cY=Math.cos(c.yaw);let pG=Math.atan(gx*sY+gz*cY),rG=Math.atan(gx*cY-gz*sY);
 c.inv=Math.max(0,c.inv-dt);c.kick=Math.max(0,c.kick-dt);
 if(c.crash>0){c.crash-=dt;c.s*=Math.exp(-1.0*dt);c.roll+=c.wr*dt;c.wr*=Math.exp(-.7*dt);c.vy-=GR*1.6*dt;if(c.y<=gh+.3&&c.vy<0){c.vy=Math.abs(c.vy)*.35+(c.crash>.6?3:0);if(c.crash>.5)ev.push(['dust',c,14])}
  if(c.crash<=0){c.roll=rG;c.wr=0;c.pitch=pG;c.inv=2;c.air=0;c.s=Math.max(c.s,16);c.b=c.yaw*=.5}}
 else{
 c.st=damp(c.st,c.steer,c.i?7:9,dt);const st=c.st;
 const contact=c.y<=gh+.03;const airborne=c.y-gh>(c.air?.05:.7);
 if(airborne&&!c.air){c.air=1;c.at=0;c.maxAlt=0;c.x0=c.x;c.z0=c.z;c.dr=0;c.r0=c.rank;c.wr=c.i?0:clamp((rG-c.roll)*.8+st*.5+Math.sign(rnd()-.5)*(.35+rnd()*.75),-1.25,1.25)}
 if(c.air){c.at+=dt;c.alt=c.y-gh;c.maxAlt=Math.max(c.maxAlt,c.alt);
  const vp=Math.atan2(c.vy,Math.max(c.s,10)),near=1-sst(2,26,c.alt);let tp=clamp(vp*.55,-.42,.5);tp=lerp(tp,pG,near*.75);tp+=(c.i?0:(c.brake*.35-c.boost*.12));c.pitch=damp(c.pitch,tp,1.9,dt);
  if(c.i){c.roll=damp(c.roll,rG,1.5,dt)}else{c.wr+=st*2.8*dt;c.wr*=Math.exp(-1.5*dt);c.roll+=c.wr*dt;if(Math.abs(st)<.12)c.roll=damp(c.roll,rG,.22,dt)}
  c.b-=st*.10*dt;c.yaw=damp(c.yaw,c.b,1.2,dt);
  if(contact){ // 着地判定
   const e=Math.hypot(c.roll-rG,(c.pitch-pG)*.55),big=c.at>.75;c.air=0;const imp=Math.max(0,gx*c.s*Math.sin(c.b)+gz*c.s*Math.cos(c.b)-c.vy);c.sv-=Math.min(imp*.32,5.5);
   const D=Math.hypot(c.x-c.x0,c.z-c.z0);
   if(e>.82&&!c.inv&&!c.i){c.crash=1.7;c.wr=Math.sign(c.roll-rG||1)*7.5;c.vy=5;c.s*=.6;ev.push(['crash',c]);ev.push(['jump',c,D,c.maxAlt,'x'])}
   else if(big){const q=e<.17?'p':e<.42?'g':'r';if(q=='p'){c.kick=1.1;c.g=Math.min(1,c.g+.22);c.s=Math.min(VMAX,c.s+7)}else if(q=='r')c.s*=.76;ev.push(['jump',c,D,c.maxAlt,q]);ev.push(['dust',c,q=='r'?26:18])}}
 }else{
  // 路面追従
  c.pitch=damp(c.pitch,pG,13,dt);c.roll=damp(c.roll,rG,13,dt);
  const wantDr=c.brake&&Math.abs(st)>.2&&c.s>20;c.dr=damp(c.dr,wantDr?Math.sign(st):0,wantDr?6:4,dt);
  if(Math.abs(c.dr)>.4&&wantDr){c.dc=Math.min(c.dc+dt,2.5);c.g=Math.min(1,c.g+.36*dt)}else if(c.dc>.45&&!c.brake){c.kick=.35+c.dc*.35;ev.push(['drift',c,c.dc]);c.dc=0}else if(!c.brake)c.dc=0;
  const ad=Math.abs(c.dr);let yr=st*(1.02-.42*c.s/VMAX)*clamp(c.s/14,0,1)*lerp(1,1.55,ad);c.yaw-=yr*dt;
  if(!c.i&&Math.abs(c.steer)<.08)c.yaw=damp(c.yaw,Math.atan(slope(c.z+30))*.6+clamp((cx(c.z+30)-c.x)/500,-.12,.12),.8,dt);
  if(Math.abs(c.yaw)>1)c.yaw=damp(c.yaw,Math.sign(c.yaw),3,dt);
  const grip=lerp(lerp(3.6,6,firm),1.5,ad);c.b=damp(c.b,c.yaw,grip,dt);
  const slip=Math.abs(c.yaw-c.b);let mx=lerp(53,60.5,firm)*c.mul,ac=17;
  const bo=c.boost&&c.g>0;c.bo=damp(c.bo,bo?1:0,6,dt);if(bo){mx=VMAX*(c.i?c.mul*.97:1);ac=34;c.g=Math.max(0,c.g-.25*dt)}
  if(c.kick>0){mx=Math.max(mx,VMAX*.93);ac=Math.max(ac,36)}
  if(c.wind){mx=Math.min(VMAX,mx+7);ac+=6}if(c.inSt)mx*=.80;c.offR=sst(ROAD+5,ROAD+32,Math.abs(c.x-cx(c.z)));if(!rock)mx*=1-.52*c.offR;if(rock)mx=18;if(Math.abs(c.x)>560)mx=Math.min(mx,36);
  if(c.brake&&!wantDr&&ad<.3){c.s-=30*dt*clamp(c.s/20,0,1)}else if(c.s<mx)c.s+=ac*(1-Math.pow(c.s/mx,3))*dt+.5*dt;else c.s-=(c.s-mx)*(rock?3:.75+1.1*c.offR)*dt;
  c.s-=(slip*.10*c.s*(ad>.4?.55:1)+GR*.42*Math.sin(pG))*dt;c.s=clamp(c.s,0,VMAX)}
 if(c.fin)c.s=damp(c.s,0,.55,dt)}
 // 積分と接地
 const sb=Math.sin(c.b),cb=Math.cos(c.b),cp=c.air||c.crash>0?1:Math.cos(pG);
 c.x+=sb*c.s*cp*dt;c.z+=cb*c.s*cp*dt;c.vy-=(c.air?GR:GR*1.9)*dt;c.y+=c.vy*dt;ground(c.x,c.z);
 if(c.y<=hH){c.y=hH;const gv=(hX*sb+hZ*cb)*c.s*cp;if(c.vy<gv){if(!c.air&&c.crash<=0)c.sv-=clamp((gv-c.vy-.3)*.5,0,2);if(c.crash<=0||c.vy<-1)c.vy=c.crash>0?c.vy:gv}}
 // サスペンション（車体の上下・ロール・ピッチ）
 c.sv+=(-150*c.sy-13*c.sv)*dt;c.sy=clamp(c.sy+c.sv*dt,-.34,.16);if(c.air)c.sy=damp(c.sy,.12,4,dt);
 c.sr=damp(c.sr,c.air?0:c.st*-.05*c.s/50-c.dr*.05,7,dt);c.sp=damp(c.sp,c.air?0:(c.boost&&c.g>0?.05:0)-(c.brake?.045:0),6,dt);c.rot+=c.s/.52*dt*(c.air?1.25:1)}
function collide(){for(let a=0;a<10;a++){const A=cars[a];
  if(A.y-ground(A.x,A.z)<4&&A.crash<=0&&!A.fin)for(let k=-1;k<2;k++)for(const r of bucket[Math.floor(A.z/40)+k]||[]){const dx=A.x-r.x,dz=A.z-r.z,R=r.r+1.05,d=Math.hypot(dx,dz);if(d<R){const nx=dx/d,nz=dz/d,vx=Math.sin(A.b)*A.s,vz=Math.cos(A.b)*A.s,vn=vx*nx+vz*nz;A.x=r.x+nx*(R+.05);A.z=r.z+nz*(R+.05);
   if(vn<-A.s*.62&&A.s>24&&!A.inv&&r.s>1.4&&!A.i){A.crash=1.7;A.wr=(nx>0?-1:1)*8;A.vy=8;A.s*=.45;A.b=A.yaw=Math.atan2(nx*.6,1);ev.push(['crash',A])}
   else if(vn<0){const tx=vx-1.15*vn*nx,tz=Math.max(vz-1.15*vn*nz,4);A.s=Math.hypot(tx,tz)*.86;A.b=Math.atan2(tx,tz);A.yaw=lerp(A.yaw,A.b,.5);ev.push(['hit',A])}}}
  for(let b=a+1;b<10;b++){const B=cars[b],dx=A.x-B.x,dz=A.z-B.z;if(Math.abs(dz)<4.4&&Math.abs(dx)<2.35&&Math.abs(A.y-B.y)<1.8){const o=(2.35-Math.abs(dx))*(Math.abs(dz)<3.6?.5:.2),s=Math.sign(dx)||1;A.x+=s*o;B.x-=s*o;if(Math.abs(dx)<1.3&&Math.abs(dz)>3){const f=dz>0?A:B,k=dz>0?B:A;const v=(f.s+k.s)/2;f.s=Math.max(f.s,Math.min(v+1,VMAX));k.s=Math.min(k.s,v)}else{A.b+=s*.02;B.b-=s*.02}if(!a)ev.push(['hit',A])}}}}
function ai(c,dt){c.lt-=dt;if(c.lt<0){c.lt=2+rnd()*4;c.lane=clamp(c.lane+(rnd()-.5)*20,-14,14);c.useB=rnd()<.42}
 const look=clamp(c.s*.95,26,80);let tx=cx(c.z+look)+c.lane;
 const ddx=tx-c.x;let aim=Math.atan2(ddx,look*1.05);const tight=Math.abs(bend(c.z+70))>.0035;
 for(let k=0;k<=3;k++)for(const r of bucket[Math.floor(c.z/40)+k]||[]){const dz=r.z-c.z;if(dz<2||dz>115)continue;const px=c.x+Math.tan(clamp(c.b,-1,1))*dz,g=px-r.x,m=r.r+3.4;if(Math.abs(g)<m)aim+=Math.sign(g||1)*(1-Math.abs(g)/m*.6)*clamp(24/dz,.1,.8)}
 for(const o of cars)if(o!=c){const dz=o.z-c.z,dx=o.x-c.x;if(dz>0&&dz<26&&Math.abs(dx)<3.4&&o.s<c.s+2)aim-=Math.sign(dx||1)*.14}
 c.steer=clamp((c.yaw-aim)*4,-1,1);c.brake=0;
 const gap=c.z-P.z,rb=P.z>7900?.05:.105;c.mul=c.skill+clamp(-gap/1100,-rb,rb)+(P.z<900?-.01:0);c.boost=c.useB&&!tight&&c.g>.05&&gap<260&&c.z>300?1:0;c.g=Math.min(1,c.g+.055*dt);
 if(c.z>FIN&&!c.fin)c.fin=G_.t;if(gap<-420&&!c.fin){c.z=P.z-240;c.x=cx(c.z)+c.lane;c.y=ground(c.x,c.z);c.vy=0;c.s=62;c.yaw=c.b=0;c.air=0;c.wp=null}}
/* ───────── 7. 進行・砂嵐・動く砂丘 ───────── */
const G_={mode:'load',t:0,cd:0,ts:1,rt:0,storm:0,sz:-9e3,sa:0,mor:0,mr:0,jumps:0,best:0,bestAlt:0,top:0,drift:0,perf:0,apass:0,slow:0,jc:0,sig:0,shake:0,flash:0,over:0};
const inp={steer:0,brake:0,boost:0};
function reset(){cars.length=0;for(let i=0;i<10;i++)cars.push(newCar(i));P=cars[0];for(const c of cars){c.z=0;c.y=ground(c.x,0);c.vy=0}ev.length=0;
 Object.assign(G_,{t:0,ts:1,storm:0,sz:-9e3,sa:0,best:0,bestAlt:0,top:0,drift:0,perf:0,apass:0,slow:0,jc:0,sig:0,shake:0,flash:0,over:0,last:10});for(const g of gates)g.hit=0;parts.forEach(p=>p.l=0);
 if(G_.mor>0){H.set(HA,MZ0*NX);for(let j=MZ0-52;j<MZ1+2;j++)lightRow(j);upRows(MZ0-52,MZ1+2)}G_.mor=0;G_.mr=0;clrTrk();rankAll()}
let hT,nT;const rdT=(()=>{const d=new Float32Array(2402);for(let i=0;i<2402;i++)d[i]=cx(i*4-400);return tex(2402,1,gl.R32F,gl.RED,gl.FLOAT,d,gl.NEAREST,gl.NEAREST)})();
function upRows(a,b){bindT(0,hT);gl.texSubImage2D(gl.TEXTURE_2D,0,0,a,NX,b-a,gl.RED,gl.FLOAT,H.subarray(a*NX,b*NX));bindT(0,nT);gl.texSubImage2D(gl.TEXTURE_2D,0,0,a,NX,b-a,gl.RGBA,gl.FLOAT,G.subarray(a*NX*4,b*NX*4))}
function morph(){ // 風で砂丘が移動: 1フレーム数行ずつ
 const n=MZ1-MZ0,S=12;if(G_.mor<=0||G_.mor>S)return;const a=G_.mr,b=Math.min(a+9,n),w=sst(0,1,G_.mor/S);
 for(let j=a;j<b;j++){const e=sst(0,18,j)*sst(0,18,n-1-j)*w;for(let i=0;i<NX;i++){const k=j*NX+i;H[(MZ0+j)*NX+i]=lerp(HA[k],HB[k],e)}}
 for(let j=Math.max(a-1,0);j<b;j++)lightRow(MZ0+j);upRows(MZ0+Math.max(a-1,0),MZ0+b);G_.mr=b;if(b>=n){G_.mr=0;G_.mor++}}
function rankAll(){const o=[...cars].sort((a,b)=>(a.fin?a.fin-1e6:-a.z)-(b.fin?b.fin-1e6:-b.z));o.forEach((c,i)=>c.rank=i+1)}
function stormStep(dt){if(!G_.storm&&P.z>4900){G_.storm=1;G_.sz=P.z-430;G_.mor=1;say('SANDSTORM','巨大砂嵐が接近！ 後方に注意');snd('horn')}
 if(!G_.storm)return;let gap=P.z-G_.sz;if(G_.storm==1){let v=53+clamp((gap-50)*.19,-9,40);if(P.inSt>2.5)v=30;G_.sz+=v*dt;G_.sa=Math.min(1,G_.sa+dt*.7);if(P.z>7350){G_.storm=2;say('ESCAPED!','砂嵐を振り切った')}}else{G_.sz+=22*dt;if(gap>1500)G_.sa=0}
 for(const c of cars){const g=c.z-G_.sz-.0021*(c.x-P.x)**2;c.inSt=g<0?c.inSt+dt:0;c.wind=g>0&&g<135&&G_.storm==1;if(c.wind&&!c.i)c.g=Math.min(1,c.g+.13*dt)}}
function sim(dt){if(G_.mode=='race'){G_.t+=dt;P.steer=inp.steer;P.brake=inp.brake;P.boost=inp.boost;if(P.fin){P.boost=0;P.steer=clamp(P.yaw*2,-1,1);P.brake=0}
  for(const c of cars){if(c.i)ai(c,dt);stepCar(c,dt)}collide();stormStep(dt);rankAll();
  if(!P.fin){G_.top=Math.max(G_.top,P.s*3.6);if(Math.abs(P.dr)>.5)G_.drift+=P.s*dt;
   for(const g of gates)if(!g.hit&&P.z>g.z){g.hit=1;if(Math.abs(P.x-g.x)<g.w){P.g=Math.min(1,P.g+.32);say('GATE','ブースト回復');snd('gate')}}
   if(P.air&&P.r0>P.rank&&P.at>.5){P.g=Math.min(1,P.g+.1);G_.apass+=P.r0-P.rank;P.r0=P.rank;say('AIR PASS','空中で追い越し！');snd('gate')}else if(P.air&&P.rank>P.r0)P.r0=P.rank;
   if(P.z>FIN){P.fin=G_.t;G_.over=.01;say(P.rank==1?'WINNER!':'FINISH',P.rank+'位でゴール');snd('horn')}}}}
/* ───────── 8. 砂煙・轍 ───────── */
const parts=Array.from({length:PMAX},()=>({l:0}));let pi=0;
function puff(x,y,z,vx,vy,vz,s,gr,l,a,k=0,gy=0){const p=parts[pi=(pi+1)%PMAX];p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.s=s;p.gr=gr;p.l=p.L=l;p.a=a;p.k=k;p.r=Math.random()*6.28;p.rv=(Math.random()-.5)*1.2;p.gy=gy}
const R=()=>Math.random()-.5;
function emit(c,dt){const d=c.z-P.z;if(d<-70||d>420||c.crash>0&&Math.random()<.5)return;const near=Math.abs(d)<90,gs=c.y-ground(c.x,c.z)<.35;if(!gs||c.s<4)return;
 const sb=Math.sin(c.b),cb=Math.cos(c.b),L=[Math.cos(c.yaw),-Math.sin(c.yaw)],F2=[Math.sin(c.yaw),Math.cos(c.yaw)],dr=Math.abs(c.dr),soft=1.25-.55*c.firm;
 c.em=(c.em||0)+dt*(near?30+46*dr+c.bo*14:9)*clamp(c.s/45,.25,1.3);
 while(c.em>1){c.em--;const s=Math.random()<.5?1:-1,ox=c.x+L[0]*s*1.05-F2[0]*1.7,oz=c.z+L[1]*s*1.05-F2[1]*1.7,q=.52+dr*.22;
  puff(ox+R()*.5,c.y+.35,oz+R()*.5,sb*c.s*q+L[0]*s*(1.8+dr*2)+R()*3,1.6+Math.random()*2.2+dr*1.8,cb*c.s*q+L[1]*s*2+R()*3,near?.7+dr*.7:1.4,near?3.2+dr*2.4:5,near?.8+Math.random()*.7:1.6+Math.random(),(near?.7+dr*.2:.5)*soft);
  if(near)for(let k=0;k<2+dr*7;k++){const v=.25+Math.random()*.4;puff(ox+R()*.3,c.y+.2,oz,sb*c.s*v+L[0]*(s*1.5-c.dr*-7*Math.random())+R()*2,3+Math.random()*(4+dr*4),cb*c.s*v+R()*2+L[1]*c.dr*7*Math.random(),.05+Math.random()*.07,.05,.5+Math.random()*.4,.75,1,13)}}}
function burst(c,n){for(let i=0;i<n;i++){const a=Math.random()*6.28,v=3+Math.random()*7;puff(c.x+Math.cos(a)*1.4,c.y+.3,c.z+Math.sin(a)*1.4,Math.cos(a)*v+Math.sin(c.b)*c.s*.55,1+Math.random()*4,Math.sin(a)*v+Math.cos(c.b)*c.s*.55,.9,4,.9+Math.random()*.8,.5);
  for(let k=0;k<3;k++)puff(c.x+R()*2,c.y+.2,c.z+R()*2,Math.cos(a)*v+Math.sin(c.b)*c.s*.6,4+Math.random()*7,Math.sin(a)*v+Math.cos(c.b)*c.s*.6,.08+Math.random()*.08,.05,.9,.8,1,14)}}
function parStep(dt){let n=0;const fd=cam.f;for(const p of parts){if(p.l<=0)continue;p.l-=dt;if(p.l<=0)continue;const q=Math.exp(-(p.k?.4:1.5)*dt);p.vx*=q;p.vz*=q;p.vy=p.vy*q-p.gy*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=(p.vz+(p.k?0:3))*dt;p.r+=p.rv*dt;p.s+=p.gr*dt*(p.l/p.L);
  const o=n*8,t=1-p.l/p.L;if(!(p.gt>0))p.gt=0;if(Math.random()<.2||p.l>p.L-.03)p.gh=ground(p.x,p.z);
  pDat[o]=p.x;pDat[o+1]=p.y;pDat[o+2]=p.z;pDat[o+3]=p.s;pDat[o+4]=p.a*(p.k?1:Math.min(t*9,1)*(1-t)**1.3);pDat[o+5]=p.r;pDat[o+6]=p.k;pDat[o+7]=p.k?p.gh-1:p.gh-.1;n++}pCount=n}
let pCount=0,tc=[0,0,0];const seg=[];
function clrTrk(){gl.bindFramebuffer(gl.FRAMEBUFFER,trF);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);seg.length=0;for(const c of cars)c.wp=null}
function track(){const nx=P.x,nz=P.z+48;gl.bindFramebuffer(gl.FRAMEBUFFER,trF);gl.viewport(0,0,TS,TS);
 if(Math.abs(nx-tc[0])>50||Math.abs(nz-tc[1])>50)gl.clear(gl.COLOR_BUFFER_BIT);else{gl.enable(gl.SCISSOR_TEST);const px=TS/TW,h=TW/2;for(const ax of[0,1]){const o=tc[ax],n=ax?nz:nx,a=n>o?o+h:n-h,b=n>o?n+h:o-h;let i=Math.floor(a*px)-1,c=Math.ceil((b-a)*px)+2;i=((i%TS)+TS)%TS;const m=Math.min(c,TS-i);
   const sc=(s,l)=>{if(l>0){ax?gl.scissor(0,s,TS,l):gl.scissor(s,0,l,TS);gl.clear(gl.COLOR_BUFFER_BIT)}};sc(i,m);sc(0,c-m)}gl.disable(gl.SCISSOR_TEST)}
 tc=[nx,nz,TW];if(seg.length){const n=Math.min(seg.length,8991);gl.bindVertexArray(trA);gl.bindBuffer(gl.ARRAY_BUFFER,trVB);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(seg),0,n);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendEquation(gl.MAX);gl.blendFunc(gl.ONE,gl.ONE);pTrk.use({});gl.drawArrays(gl.TRIANGLES,0,n/3);gl.blendEquation(gl.FUNC_ADD);gl.disable(gl.BLEND);seg.length=0}}
function stamp(ax,az,bx,bz,w){const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);if(l<.02||l>9)return;const nx=-dz/l*w,nz=dx/l*w,ex=dx/l*.06,ez=dz/l*.06;ax-=ex;az-=ez;bx+=ex;bz+=ez;const ox=Math.floor(ax/TW),oz=Math.floor(az/TW),q=(x,z,s,a,b)=>[x/TW-ox+a,z/TW-oz+b,s];
 const u=ax/TW-ox,v=az/TW-oz;for(const a of u<.07?[0,1]:u>.93?[0,-1]:[0])for(const b of v<.07?[0,1]:v>.93?[0,-1]:[0]){const A=q(ax+nx,az+nz,1,a,b),B=q(ax-nx,az-nz,-1,a,b),C=q(bx-nx,bz-nz,-1,a,b),D=q(bx+nx,bz+nz,1,a,b);seg.push(...A,...B,...C,...A,...C,...D)}}
/* ───────── 9. カメラ ───────── */
const cam={p:[0,5,-10],f:[0,0,1],fov:1,roll:0,h:0,d:0,yaw:0,lx:0,ly:0,ty:0};
/* 視点: 0=うしろ 1=運転席。横転中とゴール後は、うしろに切り替える */
let view=0,wheelA=0;try{view=+localStorage.getItem('drk_view')?1:0}catch(e){}
const inCk=()=>view==1&&G_.mode=='race'&&!P.fin&&P.crash<=0;
function setView(v){view=v;try{localStorage.setItem('drk_view',v)}catch(e){}if(G_.mode=='race')say(v?'COCKPIT':'CHASE',v?'運転席の視点':'うしろからの視点')}
function camera(dt){const A=innerWidth/innerHeight;let tan;
 if(G_.mode=='garage'){const g=gar;if(!g.drag&&G_.rt-g.t>3)g.a+=dt*.25;g.r=damp(g.r,g.tr,8,dt);const c=P,cy=Math.cos(g.e),k=A<1?1.35:1;cam.p=[c.x+Math.sin(g.a)*cy*g.r*k,c.y+.85+Math.sin(g.e)*g.r*k,c.z+Math.cos(g.a)*cy*g.r*k];cam.p[1]=Math.max(cam.p[1],ground(cam.p[0],cam.p[2])+.25);cam.f=nrm([c.x-cam.p[0],c.y+.85-cam.p[1],c.z-cam.p[2]]);tan=.42;cam.roll=0}
 else if(G_.mode=='title'||G_.mode=='load'){const t=G_.rt*.09+2.55,r=A<1?7.6:6.2;const c=P;cam.p=[c.x+Math.sin(t)*r,0,c.z+Math.cos(t)*r];cam.p[1]=Math.max(ground(cam.p[0],cam.p[2])+1.1,c.y+1.3);cam.f=nrm([c.x-cam.p[0],c.y+(A<1?1.5:1.3)-cam.p[1],c.z-cam.p[2]]);if(A>1){const s=[cam.f[2],0,-cam.f[0]];cam.f=nrm(cam.f.map((v,i)=>v+s[i]*.33))}tan=.55;cam.roll=0}
 else if(inCk()){const c=P,sp=c.s/VMAX,pi=c.pitch+c.sp,rl=c.roll+c.sr,sP=Math.sin(pi),cP=Math.cos(pi),sY=Math.sin(c.yaw),cY=Math.cos(c.yaw),Fw=[sY*cP,sP,cY*cP],Xo=[cY,0,-sY],Uo=crs(Fw,Xo),X=Xo.map((v,i)=>v*Math.cos(rl)+Uo[i]*Math.sin(rl)),U=Uo.map((v,i)=>v*Math.cos(rl)-Xo[i]*Math.sin(rl));
  wheelA=damp(wheelA,c.st*1.15-c.dr*.5,14,dt);
  const k=G_.shake*.03+sp*sp*.007*(c.air?.2:1)+c.bo*.006+(c.inSt?.012:0),q=G_.rt*27,nx=(n2(q,1)-.5)*k*2,ny=(n2(q,40)-.5)*k*2;
  cam.p=[c.x,c.y+c.sy,c.z].map((v,i)=>v+X[i]*(.29+nx)+U[i]*(1.50+ny)-Fw[i]*.12);
  const wy=lerp(c.yaw,c.b,.25)-c.st*.10;cam.cy=damp(cam.cy??wy,wy,10,dt);cam.cp=damp(cam.cp??pi,pi,c.air?5:9,dt);const p2=cam.cp*.86-.075-ny*.4;cam.f=[Math.sin(cam.cy)*Math.cos(p2),Math.sin(p2),Math.cos(cam.cy)*Math.cos(p2)];
  cam.cr=damp(cam.cr??rl,rl,c.air?14:9,dt);cam.roll=-cam.cr*.82;cam.sf=damp(cam.sf||0,sp*sp*.12+c.bo*.07,4,dt);tan=(A>1?.60:.56)+cam.sf;
  cam.yaw=c.yaw;cam.h=cam.ty=c.y;cam.gy=0;cam.pt=undefined}
 else{cam.cy=cam.cp=cam.cr=undefined;const c=P,sp=c.s/VMAX;G_.jc=damp(G_.jc,c.air&&c.at>.3&&(c.alt>7||G_.sig)?1:0,c.air?2.2:3.5,dt);const j=G_.jc,S=G_.sig*j;
  cam.yaw=damp(cam.yaw,lerp(c.yaw,c.b,.55),c.dr?4:6,dt);let cd=G_.cd>0?sst(0,1.6,G_.cd-.4):0;const ya=cam.yaw+cd*1.9;
  const D=6.6+cd*2.5+sp*1.5-c.bo*.8+j*3.2+S*2.6+(P.fin?3:0),Hh=2.55+j*2.0+S*3.4+cd*1.7;const bx=-Math.sin(ya)*D,bz=-Math.cos(ya)*D;
  cam.ty=c.air||c.crash>0?c.y:damp(cam.ty,c.y,16,dt);cam.h=damp(cam.h,cam.ty,c.air?18:22,dt);
  let py=cam.h+Hh;const gy=ground(c.x+bx,c.z+bz)+1.25;cam.gy=damp(cam.gy??gy,Math.max(gy-py,0),10,dt);py=Math.max(py+cam.gy,gy-.4);
  const k=G_.shake*.16+sp*sp*.022*(c.air?.25:1)+c.bo*.02+(c.inSt?.05:0),q=G_.rt*31;const sx=(n2(q,1)-.5)*k*2,sy=(n2(q,40)-.5)*k*2;
  cam.p=[c.x+bx+sx,py+sy,c.z+bz];const ahead=9+sp*7;const pg=c.air?0:Math.tan(clamp(c.pitch,-.6,.6))*ahead*.72;
  const T=[c.x+Math.sin(ya)*ahead,cam.h+1.35+pg-j*3.2-S*7.5,c.z+Math.cos(ya)*ahead];cam.pt=damp(cam.pt??(T[1]-cam.h),T[1]-cam.h,7,dt);T[1]=cam.h+cam.pt;cam.f=nrm(T.map((v,i)=>v-cam.p[i]));
  cam.sf=damp(cam.sf||0,sp*sp*.24+c.bo*.13+j*.10,4,dt);tan=.56+cam.sf;cam.roll=damp(cam.roll,-c.st*.035*sp*2-c.dr*.03,5,dt)}
 cam.asp=A;cam.tan=Math.max(tan,Math.min(tan*.80/A,1.2))}
/* ───────── 10. 描画 ───────── */
function carDraw(p,c,far){const sP=Math.sin(c.pitch+c.sp),cP=Math.cos(c.pitch+c.sp),sY=Math.sin(c.yaw),cY=Math.cos(c.yaw),r=c.roll+c.sr;
 const Fw=[sY*cP,sP,cY*cP],Xo=[cY,0,-sY],Uo=crs(Fw,Xo),X=Xo.map((v,i)=>v*Math.cos(r)+Uo[i]*Math.sin(r)),U=Uo.map((v,i)=>v*Math.cos(r)-Xo[i]*Math.sin(r));
 const lift=c.crash>0?.9*(1-Math.cos(c.roll))*.5:0,o=[c.x-cam.p[0],c.y+c.sy+lift-cam.p[1],c.z-cam.p[2]];
 if(p){p.set({uM:basis(X,U,Fw,o),uPaint:COL[c.i],uLit:c.lit,uGlow:c.brake?1:c.bo,uDirt:clamp(.35+c.z/9000,0,1)});gl.bindVertexArray(mCar[c.type].vao);gl.drawArrays(gl.TRIANGLES,0,mCar[c.type].n)}
 const W4=[];for(let w=0;w<4;w++){const f=w<2,s=w&1?-1:1,lx=s*(f?.99:1.02),lz=f?1.58:-1.48;const at=y=>o.map((v,i)=>v+X[i]*lx+U[i]*y+Fw[i]*lz);let q=at(.52);let ly=.52;if(!far&&c.crash<=0){const g=ground(q[0]+cam.p[0],q[2]+cam.p[2])+.50-cam.p[1]+.03*Math.sin(c.rot*1.7+w*2)*clamp(c.s/50,0,1);ly=clamp(.52+(g-q[1])/Math.max(U[1],.5),.22,.86);if(c.air)ly=.24;c.wy[w]=lerp(c.wy[w]||ly,ly,.5);ly=c.wy[w]}
  q=at(ly);const a=f?-c.st*.38+c.dr*.35:0,ca=Math.cos(a),sa=Math.sin(a),fx=Fw.map((v,i)=>v*ca+X[i]*sa),xx=X.map((v,i)=>v*ca-Fw[i]*sa),cr=Math.cos(c.rot),sr=Math.sin(c.rot),u2=U.map((v,i)=>v*cr+fx[i]*sr),f2=fx.map((v,i)=>v*cr-U[i]*sr);
  if(p){const m=mWh[f?0:1];p.set({uM:basis(xx,u2,f2,q)});gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n);
   if(!far){const L=(m,A,B,r)=>{const d=B.map((v,i)=>v-A[i]),n=nrm(d),u=nrm(crs(n,Fw)),z=crs(u,n);p.set({uM:basis(u.map(v=>v*r),z.map(v=>v*r),d,A)});gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n)};
    const lp=(x,y,z)=>o.map((v,i)=>v+X[i]*x+U[i]*y+Fw[i]*z),hub=lp(s*.80,ly,lz);L(mTube,lp(s*.42,.62,lz+.32),hub,.035);L(mTube,lp(s*.42,.62,lz-.32),hub,.035);L(mSpr,lp(s*.70,ly+.05,lz-.05),lp(s*.50,1.22,lz-.1),.075)}}
  W4.push([q[0]+cam.p[0],q[2]+cam.p[2]])}
 return W4}
let HD=null,livT,digT,hqOff=0;
const RIMC=[[.50,.30,.12],[.70,.70,.72],[.08,.08,.09],[.55,.34,.13],[.06,.06,.07],[.72,.70,.68],[.10,.10,.11],[.60,.08,.03],[.72,.72,.72],[.06,.06,.06]];
async function loadHD(){const [b,im]=await Promise.all([new Promise((y,n)=>{const e=document.createElement('script');e.src='car.js';e.onerror=n;e.onload=()=>{const t=atob(window.CAR_B64.replace(/\n/g,'')),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);window.CAR_B64=null;y(u.buffer)};document.head.append(e)}),new Promise((y,n)=>{const i=new Image();i.onload=()=>y(i);i.onerror=n;i.src='livery.png'})]);
 const hl=new DataView(b).getUint32(0,true),hd=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,hl))),o=4+hl,M={};
 for(const k in hd){const[n,ic,vo,io]=hd[k],vao=gl.createVertexArray();gl.bindVertexArray(vao);vbuf(new Uint8Array(b,o+vo,n*12));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,12,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_BYTE,false,12,6);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.BYTE,true,12,8);vbuf(new Uint8Array(b,o+io,ic*4),gl.ELEMENT_ARRAY_BUFFER);gl.bindVertexArray(null);M[k]={vao,n:ic}}
 const ani=gl.getExtension('EXT_texture_filter_anisotropic');livT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,livT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(ani)gl.texParameterf(gl.TEXTURE_2D,ani.TEXTURE_MAX_ANISOTROPY_EXT,8);
 const c=document.createElement('canvas');c.width=1280;c.height=160;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1280,160);g.fillStyle='#fff';g.font='italic 900 170px "Saira Extra Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<10;i++){g.save();g.beginPath();g.rect(i*128,0,128,160);g.clip();g.fillText(i,i*128+62,88,112);g.restore()}
 digT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,digT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);HD=M}
const NUM=[1,7,12,23,34,45,56,68,79,88];
function carHD(p,c,l){const dr=(m,M,w=0)=>{p.set({uM:M,uWheel:w});gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_INT,0)};
 const sP=Math.sin(c.pitch+c.sp),cP=Math.cos(c.pitch+c.sp),sY=Math.sin(c.yaw),cY=Math.cos(c.yaw),r=c.roll+c.sr,Fw=[sY*cP,sP,cY*cP],Xo=[cY,0,-sY],Uo=crs(Fw,Xo),X=Xo.map((v,i)=>v*Math.cos(r)+Uo[i]*Math.sin(r)),U=Uo.map((v,i)=>v*Math.cos(r)-Xo[i]*Math.sin(r));
 const lift=c.crash>0?.9*(1-Math.cos(c.roll))*.5:0,o=[c.x-cam.p[0],c.y+c.sy+lift-cam.p[1],c.z-cam.p[2]],lp=(x,y,z)=>o.map((v,i)=>v+X[i]*x+U[i]*y+Fw[i]*z);
 p.set({uPaint:COL[c.i],uRim:RIMC[c.i],uLit:c.lit,uGlow:c.brake?1:c.bo*.8,uDirt:clamp(.22+c.z/7000,0,1),uNo:NUM[c.i],uUp:U});const ck=p===pCar&&c===P&&inCk();p.set({uCk:ck?1:0,uSt:ck?wheelA:0});dr(HD['body'+(ck?0:l)],basis(X,U,Fw,o));p.set({uCk:0});
 const rod=(m,A,B,rr)=>{const d=B.map((v,i)=>v-A[i]),n=nrm(d),u=nrm(crs(n,Fw)),z=crs(u,n);dr(m,basis(u.map(v=>v*rr),z.map(v=>v*rr),d,A))};
 for(let w=0;w<4;w++){const f=w<2,s=w&1?-1:1,lx=s*(f?.99:1.02),lz=f?1.58:-1.48,q0=lp(lx,.52,lz);let ly=.52;if(c.crash<=0){const g=ground(q0[0]+cam.p[0],q0[2]+cam.p[2])+.50-cam.p[1]+.03*Math.sin(c.rot*1.7+w*2)*clamp(c.s/50,0,1);ly=clamp(.52+(g-q0[1])/Math.max(U[1],.5),.30,.70);if(c.air)ly=.30;c.wy[w]=lerp(c.wy[w]||ly,ly,.4);ly=c.wy[w]}
  const q=lp(lx,ly,lz),a=f?-c.st*.38+c.dr*.35:0,ca=Math.cos(a),sa=Math.sin(a),fx=Fw.map((v,i)=>v*ca+X[i]*sa),xx=X.map((v,i)=>v*ca-Fw[i]*sa),cr=Math.cos(c.rot),sr=Math.sin(c.rot),u2=U.map((v,i)=>v*cr+fx[i]*sr),f2=fx.map((v,i)=>v*cr-U[i]*sr),wd=f?.9:1.05;
  p.set({uHub:q});dr(HD['wheel'+l],basis(xx.map(v=>v*s*wd),u2,f2.map(v=>v*s),q),1);dr(HD['upright'+l],basis(xx.map(v=>v*s),U,fx.map(v=>v*s),q));
  const ix=s*.44;for(const e of[-1,1]){rod(HD.rod,lp(ix,.56,lz+e*.27),lp(lx-s*.11,ly-.115,lz),.021);rod(HD.rod,lp(s*(f?.46:.60),f?.84:.90,lz+e*.20),lp(lx-s*.11,ly+.125,lz),.017)}
  if(f){rod(HD.rod,lp(ix,.66,lz+.14),lp(lx-s*.10,ly+.02,lz+.12),.012)}else rod(HD.rod,lp(s*.17,.66,-1.82+.1),lp(lx-s*.12,ly,lz),.030);
  for(const e of f?[0]:[-.075,.095])rod(HD['spring'+l],lp(s*.74,ly-.09,lz+e),lp(s*(f?.56:.585),f?1.03:1.27,lz+e-(f?.02:.04)),.056)}}
let HMm=null;
function heroShadow(){const f=SUN.map(v=>-v),c=[P.x-cam.p[0],P.y+.9-cam.p[1],P.z-cam.p[2]],E=3.0,Dn=8,Df=70,V=viewRot(f),T=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,-c[0],-c[1],-c[2],1]);
 HMm=mul(mul(new Float32Array([1/E,0,0,0,0,1/E,0,0,0,0,-2/(Dn+Df),0,0,0,(Dn-Df)/(Dn+Df),1]),V),T);gl.bindFramebuffer(gl.FRAMEBUFFER,hsF);gl.viewport(0,0,SMR,SMR);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.2,2);pCarD.use({uVP:HMm});carHD(pCarD,P,hqOff);gl.disable(gl.POLYGON_OFFSET_FILL)}
const lodOf=(c)=>!HD?2:c===P?hqOff:Math.hypot(c.z-cam.p[2],c.x-cam.p[0])<(hqOff?32:60)?1:2;
function inst(p,m,z0,z1){let a=0,b=m.z.length;while(a<b&&m.z[a]<z0)a++;let e=a;while(e<b&&m.z[e]<z1)e++;if(e<=a)return;gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.vertexAttribPointer(4,4,gl.FLOAT,false,32,a*32);gl.vertexAttribPointer(5,4,gl.FLOAT,false,32,a*32+16);gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,e-a)}
let SMm;const OUTM=new Float32Array([0,0,0,0,0,0,0,0,0,0,0,0,9,9,9,1]);
function shadowPass(){const f=SUN.map(v=>-v),c=[P.x-cam.p[0]+Math.sin(P.yaw)*14,(P.y+ground(P.x,P.z))/2-cam.p[1],P.z-cam.p[2]+Math.cos(P.yaw)*14],E=34,D=90;const V=viewRot(f);const T=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,-c[0],-c[1],-c[2],1]);SMm=mul(mul(new Float32Array([1/E,0,0,0,0,1/E,0,0,0,0,-1/D,0,0,0,0,1]),V),T);
 gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SMR,SMR);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);pMeshD.use({uVP:SMm});const nr=cars.filter(k=>Math.abs(k.z-P.z)<60&&Math.abs(k.x-P.x)<60&&(k===P||!G_.solo));for(const k of nr)if(lodOf(k)==2)carDraw(pMeshD,k,Math.abs(k.z-P.z)>25);if(HD){pCarD.use({uVP:SMm});for(const k of nr)if(k!==P&&lodOf(k)<2)carHD(pCarD,k,1)}
 pInstD.use({uVP:SMm,uCam:cam.p});for(const m of mRock)inst(pInstD,m,P.z-60,P.z+80);inst(pInstD,mBush,P.z-40,P.z+60);gl.disable(gl.POLYGON_OFFSET_FILL);if(HD)heroShadow();else HMm=OUTM}
function scene(fw,roll,tan,as,mir){const V=viewRot(fw,roll),VP=mul(persp(tan,as,!mir&&inCk()?.1:.35,7000),V),IV=new Float32Array([V[0],V[4],V[8],0,V[1],V[5],V[9],0,V[2],V[6],V[10],0,0,0,0,1]);
 const inS=G_.dustS,U={uVP:VP,uCam:cam.p,uSun:SUN,uT:G_.rt%512,uDens:lerp(1/3300,1/75,inS),uDust:clamp(G_.sa*.28*(mir?0:1)+inS,0,1),uNoise:3,uSM:SMm,uShad:4,uHM:HMm,uHS:7,uStreak:mir?.4:.38+G_.sa*.4};
 bindT(1,hT);bindT(2,nT);bindT(3,noiseT);bindT(4,shT);bindT(5,trT);bindT(7,hsT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);
 // 車
 const hdl=[];pMesh.use({...U,uRock:0});for(const c of cars){const dz=c.z-cam.p[2];if((mir?dz<14&&dz>-600:G_.mode!='race'||dz>-8&&dz<1100)&&!(mir&&!c.i)&&!(G_.solo&&c!==P)){if(c===P&&!HD&&inCk())continue;if(mir||lodOf(c)==2)carDraw(pMesh,c,Math.hypot(dz,c.x-cam.p[0])>42);else hdl.push(c)}}
 if(hdl.length){bindT(8,livT);bindT(9,digT);pCar.use({...U,uLiv:8,uDig:9});for(const c of hdl)carHD(pCar,c,lodOf(c));pMesh.use({})}
 pMesh.set({uDirt:.2,uLit:1,uGlow:0});if(!mir)for(const g of gates){if(g.z<cam.p[2]-5||g.z>cam.p[2]+900)continue;for(const s of[-1,1]){ground(g.x+s*g.w,g.z);pMesh.set({uPaint:s>0?[.95,.16,.03]:[.95,.5,.03],uM:basis([1,0,0],[0,1,0],[0,0,1],[g.x+s*g.w-cam.p[0],hH-cam.p[1],g.z-cam.p[2]])});gl.bindVertexArray(mFlag.vao);gl.drawArrays(gl.TRIANGLES,0,mFlag.n)}}
 if(!mir){gl.bindVertexArray(mSign.vao);pMesh.set({uDirt:.1,uPaint:[1,1,1]});for(const g of signs){if(g.z<cam.p[2]-4||g.z>cam.p[2]+520)continue;g.y??=ground(g.x,g.z);const C=Math.cos(g.a),S2=Math.sin(g.a);pMesh.set({uM:basis([C*g.d,0,-S2*g.d],[0,1,0],[S2,0,C],[g.x-cam.p[0],g.y-cam.p[1],g.z-cam.p[2]])});gl.drawArrays(gl.TRIANGLES,0,mSign.n)}
  gl.bindVertexArray(mFlag.vao);for(const g of pegs){if(g.z<cam.p[2]-4)continue;if(g.z>cam.p[2]+420)break;const y=ground(g.x,g.z);pMesh.set({uPaint:g.s>0?[.95,.16,.03]:[.92,.90,.84],uM:basis([.42,0,0],[0,.42,0],[0,0,.42],[g.x-cam.p[0],y-cam.p[1],g.z-cam.p[2]])});gl.drawArrays(gl.TRIANGLES,0,mFlag.n)}}
 for(const a of arches){if(Math.abs(a.z-cam.p[2])>1500)continue;for(const s of[-1,1]){pMesh.set({uPaint:[.95,.16,.03],uM:basis([1,0,0],[0,1,0],[0,0,1],[s*a.w-cam.p[0],a.y-cam.p[1],a.z-cam.p[2]])});gl.bindVertexArray(mPole.vao);gl.drawArrays(gl.TRIANGLES,0,mPole.n)}}
 pBan.use({...U,uTx:6});for(const a of arches){if(Math.abs(a.z-cam.p[2])>1500)continue;bindT(6,a.m.t);pBan.set({uO:[-cam.p[0],a.y+8.6-cam.p[1],a.z-cam.p[2]]});gl.bindVertexArray(a.m.vao);gl.drawArrays(gl.TRIANGLES,0,a.m.n)}
 pInst.use({...U,uRock:1,uDirt:0,uLit:1,uGlow:0,uPaint:[1,1,1]});const z0=mir?cam.p[2]-300:cam.p[2]-10,z1=mir?cam.p[2]:cam.p[2]+900;for(const m of mRock)inst(pInst,m,z0,z1);if(!mir)inst(pInst,mBush,z0,cam.p[2]+260);
 // 地形クリップマップ
 bindT(6,rdT);pTer.use({...U,uH:1,uNrm:2,uTrk:5,uRd:6,uTc:tc,uOrg:[Math.floor(cam.p[0]/512)*512,Math.floor(cam.p[2]/512)*512]});let pv=[0,0,0,0];for(let l=0;l<LV;l++){const s=2**l,C=[Math.floor(cam.p[0]/(2*s))*2*s,Math.floor(cam.p[2]/(2*s))*2*s],h=GN/2*s;pTer.set({uC:C,uS:s,uExt:h,uIn:pv});pv=[C[0]-h+.02,C[1]-h+.02,C[0]+h-.02,C[1]+h-.02];const m=l?terRing:terFull;gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,gl.UNSIGNED_SHORT,0)}
 // 空
 gl.bindVertexArray(vNone);pSky.use({...U,uIV:IV,uTan:[tan*as,tan]});gl.drawArrays(gl.TRIANGLES,0,3);
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE);gl.depthMask(false);
 if(G_.sa>0){gl.bindVertexArray(vStorm.vao);for(let i=2;i>=0;i--){pStorm.use({...U,uF:G_.sz,uLay:i,uCx:P.x,uA:G_.sa*clamp(1-G_.dustS*1.5,0,1)});gl.drawElements(gl.TRIANGLES,vStorm.n,gl.UNSIGNED_SHORT,0)}}
 if(pCount){pPar.use({...U,uRt:[V[0],V[4],V[8]],uUp:[V[1],V[5],V[9]]});gl.bindVertexArray(pA);gl.bindBuffer(gl.ARRAY_BUFFER,pVB);if(!mir)gl.bufferSubData(gl.ARRAY_BUFFER,0,pDat,0,pCount*8);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,pCount)}
 gl.depthMask(true);gl.disable(gl.BLEND)}
let mr=[0,0,0,0];
function render(){resize();gl.disable(gl.CULL_FACE);
 track();shadowPass();const mirOn=G_.mode=='race'&&G_.storm==1&&!P.fin;
 if(mirOn){gl.bindFramebuffer(gl.FRAMEBUFFER,miF);gl.viewport(0,0,MW,MH);const p=cam.p;cam.p=[P.x-Math.sin(P.b)*.5,Math.max(P.y+2.6,ground(P.x,P.z)+2.6),P.z];const s2=SMm,h2=HMm;shadowPassSkip();scene([-Math.sin(P.b),.10,-Math.cos(P.b)],0,.36,MW/MH,1);cam.p=p;SMm=s2;HMm=h2;
  const u=window.UIK||1,nw=innerWidth<=600&&innerHeight>innerWidth,w=Math.min(300,nw?innerWidth-156*u:innerWidth*.6),h=w*MH/MW,x=nw?innerWidth-w-14:(innerWidth-w)/2,y=nw?Math.round($('rank').getBoundingClientRect().bottom+12):innerWidth>innerHeight?16:84;mr=[x/innerWidth,1-(y+h)/innerHeight,w/innerWidth,h/innerHeight];if(G_.mx!=x+'_'+w+'_'+y){G_.mx=x+'_'+w+'_'+y;$('mir').style.cssText=`left:${x/u-3}px;top:${y/u-3}px;width:${w/u+6}px;height:${h/u+6}px`}}else mr=[0,0,0,0];
 gl.bindFramebuffer(gl.FRAMEBUFFER,RT.f[0]);gl.viewport(0,0,W,Ht);scene(cam.f,cam.roll,cam.tan,W/Ht,0);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,RT.f[0]);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,RT.f[1]);gl.blitFramebuffer(0,0,W,Ht,0,0,W,Ht,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(vNone);const q=(f,w,h,t)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h);bindT(0,t);gl.drawArrays(gl.TRIANGLES,0,3)};
 pDown.use({uA:0});q(RT.f[2],RT.bw,RT.bh,RT.t[0]);pBlur.use({uA:0,uD:[1.6/RT.bw,0]});q(RT.f[3],RT.bw,RT.bh,RT.t[1]);pBlur.set({uD:[0,1.6/RT.bh]});q(RT.f[2],RT.bw,RT.bh,RT.t[2]);
 bindT(1,RT.t[1]);bindT(2,miT);bindT(3,noiseT);const race=G_.mode=='race';const sp=(race?sst(.5,1,P.s/VMAX)*.75+P.bo*.35:0)*(inCk()?.4:1);
 const hy=.5+.5*(-cam.f[1]/Math.hypot(cam.f[0],cam.f[2]))/cam.tan;pPost.use({uA:0,uB:1,uMir:2,uNoise:3,uT:G_.rt%64,uSp:sp,uDustIn:race?clamp(G_.dustS*.9+(P.wind?.12:0),0,.9):0,uAs:W/Ht,uFoc:[.5,clamp(hy,.3,.8)],uMR:mr,uFl:G_.flash*.35});q(null,W,Ht,RT.t[0])}
const shadowPassSkip=()=>{SMm=HMm=OUTM};
/* ───────── 11. 音 ───────── */
let ac,mast,eng,muted=false,mt=0,ms_=0;
function audioInit(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){return}
 mast=ac.createGain();const cp=ac.createDynamicsCompressor();mast.connect(cp).connect(ac.destination);mast.gain.value=muted?0:.8;
 const nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const osc=(t,g,f)=>{const o=ac.createOscillator(),a=ac.createGain();o.type=t;a.gain.value=g;o.connect(a).connect(f);o.start();return o};
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=2;const ws=ac.createWaveShaper(),cu=new Float32Array(257);for(let i=0;i<257;i++)cu[i]=Math.tanh((i/128-1)*2.6);ws.curve=cu;const eg=ac.createGain();eg.gain.value=0;ws.connect(lp).connect(eg).connect(mast);
 const o1=osc('sawtooth',.5,ws),o2=osc('square',.28,ws),o3=osc('sine',.7,ws);
 const nz=(ty,f,q)=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=true;const b=ac.createBiquadFilter();b.type=ty;b.frequency.value=f;b.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(b).connect(g).connect(mast);s.start();return{b,g}};
 eng={o1,o2,o3,lp,eg,wind:nz('bandpass',700,.6),sand:nz('lowpass',900,.4),st:nz('lowpass',170,.8),bo:nz('bandpass',1700,1.2),nb}}
function hit(f0,f1,l,g,ty='sine',t=ac.currentTime){const o=ac.createOscillator(),a=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+l);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+l);o.connect(a).connect(mast);o.start(t);o.stop(t+l)}
function ns(f,l,g,ty='bandpass',t=ac.currentTime){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=eng.nb;b.type=ty;b.frequency.value=f;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+l);s.connect(b).connect(a).connect(mast);s.start(t,Math.random());s.stop(t+l)}
function snd(k){if(!ac||!eng)return;const t=ac.currentTime;if(k=='land'){hit(110,34,.45,.9);ns(500,.35,.5,'lowpass')}else if(k=='crash'){hit(150,28,.7,1);ns(1400,.6,.7);ns(300,.9,.7,'lowpass')}else if(k=='hit'){ns(900,.14,.35);hit(170,70,.13,.35)}else if(k=='gate'){hit(700,705,.12,.18,'triangle');hit(1050,1055,.25,.18,'triangle',t+.08)}else if(k=='perf'){[523,784,1046].forEach((f,i)=>hit(f,f*1.01,.3,.16,'triangle',t+i*.06))}else if(k=='beep')hit(440,438,.22,.3,'square');else if(k=='go'){hit(880,870,.6,.3,'square')}else if(k=='horn'){hit(98,96,1.6,.34,'sawtooth');hit(147,144,1.6,.26,'sawtooth')}}
const BASS=[0,0,12,0,1,0,0,7,0,0,12,0,4,1,0,-2];
function audio(){if(!ac||!eng)return;const t=ac.currentTime,on=G_.mode=='race'&&!G_.pause,c=P,A=(p,v,k=.06)=>p.setTargetAtTime(v,t,k);const k=c.s*3.6,gr=[0,45,85,130,180,240,400],gi=gr.findIndex((v,i)=>k<gr[i+1]);const rp=c.air?1.05:.42+.58*(k-gr[gi])/(gr[gi+1]-gr[gi]),f=lerp(38,128,rp)*(G_.cd>0?.8+.3*Math.sin(t*7):1)*lerp(.55,1,G_.ts);
 A(eng.o1.frequency,f);A(eng.o2.frequency,f*.5);A(eng.o3.frequency,f*.5);A(eng.lp.frequency,350+rp*1100+c.bo*900);A(eng.eg.gain,on?.26+c.bo*.08:0);A(eng.wind.g.gain,on?(c.s/VMAX)**2*.30+(c.air?.14:0):0);A(eng.wind.b.frequency,500+c.s*13);A(eng.sand.g.gain,on&&!c.air?clamp(c.s/90,0,1)*.24+Math.abs(c.dr)*.35:0);
 A(eng.st.g.gain,on?G_.sa*clamp(1.3-(P.z-G_.sz)/420,0,1.2)*1.1:0);A(eng.bo.g.gain,on?c.bo*.22:0);
 const bp=60/140/4;if(!on){mt=0;return}if(mt<t)mt=t+.02;while(mt<t+.14){const s=ms_++%16,B=ms_>>4&3;if(s%8==0||s==6||s==11)hit(120,42,.2,.42,'sine',mt);if(s%4==2||s==7)hit(210,120,.13,.20,'triangle',mt);if(s==4||s==12)ns(1900,.12,.17,'bandpass',mt);ns(7000,.035,s%2?.045:.09,'highpass',mt);const n=55*2**((BASS[s]+[0,0,1,-2][B])/12);if(s%2==0||s==7||s==13)hit(n,n*.995,.15,.15,'sawtooth',mt);mt+=bp}}
/* ───────── 12. HUD・入力 ───────── */
function say(a,b=''){const m=$('msg');m.innerHTML=a+(b?`<em>${b}</em>`:'');m.classList.remove('on');void m.offsetWidth;m.classList.add('on')}
const fmt=t=>`${t/60|0}:${(t%60).toFixed(1).padStart(4,'0')}`;
const pg=$('prog');pg.innerHTML='<i class="st"></i>'+NAME.map((_,i)=>`<i class="${i?'':'me'}"></i>`).join('');const dots=[...pg.children],spdN=$('spd').firstChild,rkN=$('rank').firstChild,gb=$('gauge').firstChild,mb=$('mir').firstChild;const show=(e,v)=>e.classList.toggle('hide',!v);
/* 地図: 左の細い帯=コース全体、右=自車のまわり(上が進む方向)。+x が左なので左右を反転して描く */
const mc=$('map'),mg=mc.getContext('2d'),MWd=112,MHt=138,SW=24,BZ=110,AZ=560,MS=MHt/(BZ+AZ),MX=SW+(MWd-SW)/2;let relief=null,mTick=0;
function mapInit(){const c=document.createElement('canvas');c.width=NX/2;c.height=NZ/2;const g=c.getContext('2d'),im=g.createImageData(c.width,c.height),d=im.data;
 for(let j=0;j<c.height;j++)for(let i=0;i<c.width;i++){const a=(j*2)*NX+i*2,b=a+Math.min(2,NX-1-i*2),e=Math.min(j*2+3,NZ-1)*NX+i*2,sl=clamp((H[b]-H[a])*.10-(H[e]-H[a])*.13,-.42,.42),rk=clamp((F[a]-1)*2,0,1),k=((c.height-1-j)*c.width+(c.width-1-i))*4,l=.80+sl;
  d[k]=lerp(232,150,rk)*l;d[k+1]=lerp(176,92,rk)*l;d[k+2]=lerp(104,58,rk)*l;d[k+3]=255}
 g.putImageData(im,0,0);relief=c}
function mapDraw(){const r=Math.min(devicePixelRatio||1,2);if(mc.width!=MWd*r){mc.width=MWd*r;mc.height=MHt*r}const g=mg;g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,MWd,MHt);
 // 周辺図
 g.save();g.beginPath();g.rect(SW,0,MWd-SW,MHt);g.clip();const sx=x=>MX-(x-P.x)*MS,sy=z=>MHt-BZ*MS-(z-P.z)*MS;
 g.fillStyle='#c9924f';g.fillRect(SW,0,MWd-SW,MHt);if(relief)g.drawImage(relief,sx(X0+NX*CS),sy(Z0+NZ*CS),NX*CS*MS,NZ*CS*MS);
 const ln=(w,c)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();for(let z=Math.max(0,P.z-BZ-30);z<=Math.min(FIN,P.z+AZ+30);z+=30)g.lineTo(sx(cx(z)),sy(z));g.stroke()};g.lineJoin='round';ln(2*ROAD*MS+2,'#5b341acc');ln(1.6,'#fff6e6');
 g.fillStyle='#5b3016';for(let b=Math.floor((P.z-BZ)/40);b<=(P.z+AZ)/40;b++)for(const q of bucket[b]||[]){g.beginPath();g.arc(sx(q.x),sy(q.z),Math.max(1.2,q.r*MS*1.6),0,7);g.fill()}
 for(const q of gates)if(!q.hit&&q.z>P.z-BZ&&q.z<P.z+AZ){g.fillStyle='#fff';g.fillRect(sx(q.x+q.w)-1.5,sy(q.z)-2.5,3,5);g.fillRect(sx(q.x-q.w)-1.5,sy(q.z)-2.5,3,5);g.fillStyle='#f0441c';g.fillRect(sx(q.x+q.w)+1,sy(q.z)-.8,2*q.w*MS-2,1.6)}
 if(FIN<P.z+AZ){const y=sy(FIN);for(let i=0;i<12;i++){g.fillStyle=i&1?'#1d120b':'#fff';g.fillRect(SW+i*8,y-2,8,4)}}
 if(G_.storm&&G_.sz>P.z-BZ-200){g.fillStyle='#6b3110cc';g.beginPath();g.moveTo(SW,MHt+4);for(let x=SW;x<=MWd;x+=8){const wx=P.x-(x-MX)/MS;g.lineTo(x,Math.min(sy(G_.sz+.0021*(wx-P.x)**2),MHt+4))}g.lineTo(MWd,MHt+4);g.fill()}
 for(const c of cars)if(c.i&&c.z>P.z-BZ&&c.z<P.z+AZ){g.fillStyle='#1d120b';g.beginPath();g.arc(sx(c.x),sy(c.z),3.6,0,7);g.fill();g.fillStyle='#ffd75e';g.beginPath();g.arc(sx(c.x),sy(c.z),2.5,0,7);g.fill()}
 g.translate(MX,sy(P.z));g.rotate(-P.yaw);g.beginPath();g.moveTo(0,-8);g.lineTo(5.5,6);g.lineTo(0,3);g.lineTo(-5.5,6);g.closePath();g.fillStyle='#f0441c';g.strokeStyle='#fff';g.lineWidth=1.6;g.fill();g.stroke();g.restore();
 // コース全体
 g.fillStyle='#1d120bd9';g.fillRect(0,0,SW,MHt);const wy=z=>MHt-8-z/FIN*(MHt-16),wx=z=>SW/2-cx(z)/260*8;
 if(G_.storm&&G_.sz>0){g.fillStyle='#8a4a1e';g.fillRect(0,wy(Math.min(G_.sz,FIN)),SW,MHt)}
 const seg2=(a,b,w,c)=>{g.lineWidth=w;g.strokeStyle=c;g.beginPath();for(let z=a;z<b;z+=90)g.lineTo(wx(z),wy(z));g.lineTo(wx(b),wy(b));g.stroke()};seg2(0,FIN,2.4,'#fff6e688');if(P.z>0)seg2(0,Math.min(P.z,FIN),2.4,'#f0441c');
 for(let i=0;i<4;i++){g.fillStyle=i&1?'#1d120b':'#fff';g.fillRect(SW/2-8+i*4,2,4,4)}
 g.fillStyle='#ffd75e';for(const c of cars)if(c.i){const z=clamp(c.z,0,FIN);g.fillRect(wx(z)-1.2,wy(z)-1.2,2.4,2.4)}
 const mz=clamp(P.z,0,FIN);g.fillStyle='#f0441c';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(wx(mz),wy(mz),4,0,7);g.fill();g.stroke()}
function hud(){if(!(mTick++&1)){mapDraw();const q=Math.max(0,FIN-P.z);$('left').textContent=q>=1000?`ゴールまで ${(q/1000).toFixed(1)}km`:`ゴールまで ${Math.round(q)}m`}spdN.nodeValue=Math.round(P.s*3.6);rkN.nodeValue=P.fin?P.finRank??=P.rank:P.rank;$('clock').textContent=fmt(P.fin||G_.t);gb.style.width=P.g*100+'%';$('gauge').className=P.g>.98?'max':'';
 cars.forEach((c,i)=>dots[i+1].style.left=clamp(c.z/FIN*100,0,100)+'%');dots[0].style.width=G_.storm?clamp(G_.sz/FIN*100,0,100)+'%':0;
 const mo=G_.storm==1&&!P.fin;show($('mir'),mo);$('msg').classList.toggle('low',mo);if(mo){const g=Math.round(P.z-G_.sz);mb.textContent=g>0?`砂嵐まで ${g}m`:'砂嵐の中！ 前へ抜けろ'}
 const nc=P.fin?null:CURVES.find(c=>c.z>P.z-25&&c.z<P.z+330),pn=$('pace');show(pn,!!nc);if(nc){const h=nc.k>.0088;pn.className=(nc.dir>0?'l':'r')+(h?' hard':'');pn.lastChild.textContent=(nc.dir>0?'左':'右')+(h?' 急カーブ':' カーブ')}
 $('surf').textContent=P.inSt?'視界・速度低下':P.offR>.35&&!P.air?'コース外！ 砂で減速':P.wind?'追い風！ 加速＆ブースト回復':P.air?'':P.firm<.3?'軟らかい砂':P.firm>.8?'固い路面 速度アップ':'';
 const a=P.air&&P.at>.45&&P.crash<=0;show($('lvl'),a);show($('air'),a);if(a){ground(P.x,P.z);const rG=Math.atan(hX*Math.cos(P.yaw)-hZ*Math.sin(P.yaw))*57.3,r=P.roll*57.3,e=Math.abs(r-rG);const vr=inCk()?cam.roll*57.3:0;$('lg').setAttribute('transform',`rotate(${rG+vr})`);$('lc').setAttribute('transform',`rotate(${r+vr})`);$('lc').setAttribute('stroke',e<9?'#8dff9a':e<24?'#ffc93a':'#ff3b1a');$('air').textContent=`高度 ${Math.round(P.alt)}m\n飛距離 ${Math.round(Math.hypot(P.x-P.x0,P.z-P.z0))}m`}}
const key={};addEventListener('keydown',e=>{if(e.repeat)return;key[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault();if((e.code=='Escape'||e.code=='KeyP')&&G_.mode=='race')pause(!G_.pause);if((e.code=='KeyC'||e.code=='KeyV')&&G_.mode=='race'&&!G_.pause)setView(1-view);if(e.code=='Enter'&&document.activeElement.tagName!='BUTTON'){if(G_.mode=='title')begin();else if(G_.mode=='end')begin()}},{passive:false});addEventListener('keyup',e=>key[e.code]=0);
let sId=null,sx0=0,sv=0;const bt={bD:null,bB:null},knob=$('steer').firstChild;
/* 左半分=ハンドル(触れた所が中心)。右半分=近いほうのボタン。押したまま隣へ滑らせると切り替わり、2つの間は両方押し */
let pId=null;const stE=$('steer'),HX=62;
const pads=(x,y)=>{const o=['bB','bD'].map(k=>{const q=$(k).getBoundingClientRect();return{k,d:Math.hypot(x-q.left-q.width/2,y-q.top-q.height/2)-q.width/2}});const m=Math.min(o[0].d,o[1].d);for(const q of o){const v=q.d<=Math.max(12,m)&&(q.d<=12||q.d==m);bt[q.k]=v?pId:null;$(q.k).classList.toggle('on',v)}};
const padOff=()=>{pId=null;for(const k in bt){bt[k]=null;$(k).classList.remove('on')}},stOff=()=>{sId=null;sv=0;stE.style.cssText='';stE.classList.remove('on')};
addEventListener('pointerdown',e=>{if(G_.mode!='race'||G_.pause||e.target.closest('button')||e.pointerType=='mouse'&&!e.target.closest('.pad'))return;
 if(e.clientX>innerWidth*.48||e.target.closest('.pad')){if(pId===null&&(e.clientY>innerHeight*.35||e.target.closest('.pad'))){pId=e.pointerId;pads(e.clientX,e.clientY)}}
 else if(sId===null){sId=e.pointerId;sx0=e.clientX;sv=0;const w=stE.offsetWidth;const u=window.UIK||1;stE.style.cssText=`left:${clamp(e.clientX/u-w/2,4,innerWidth/u-w-4)}px;`;stE.classList.add('on')}});
addEventListener('pointermove',e=>{if(e.pointerId===sId){let d=(e.clientX-sx0)/HX;if(Math.abs(d)>1){sx0=e.clientX-Math.sign(d)*HX;d=Math.sign(d)}sv=d}else if(e.pointerId===pId)pads(e.clientX,e.clientY)});
const up=e=>{if(e.pointerId===sId)stOff();if(e.pointerId===pId)padOff()};addEventListener('pointerup',up);addEventListener('pointercancel',up);
addEventListener('blur',()=>{for(const k in key)key[k]=0;stOff();padOff()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&G_.mode=='race'&&!P.fin)pause(true)});addEventListener('contextmenu',e=>e.preventDefault());
function readInput(){const k=(key.ArrowRight||key.KeyD?1:0)-(key.ArrowLeft||key.KeyA?1:0);inp.steer=k||Math.sign(sv)*Math.abs(sv)**1.25;inp.brake=key.Space||key.KeyS||key.ArrowDown||bt.bD!==null?1:0;inp.boost=key.ShiftLeft||key.ShiftRight||key.KeyW||key.ArrowUp||bt.bB!==null?1:0;knob.style.transform=`translateX(${inp.steer*48}px)`}
function pause(v){G_.pause=v;stOff();padOff();document.body.classList.toggle('paused',v);show($('pau'),v);if(ac)v?ac.suspend():ac.resume()}
function begin(){G_.solo=0;document.body.classList.remove('paused');audioInit();document.activeElement?.blur?.();reset();G_.mode='race';G_.cd=3.9;G_.pause=false;cam.yaw=0;cam.h=cam.ty=P.y;cam.gy=0;cam.pt=undefined;for(const i of['title','res'])show($(i),0);show($('hud'),1);show($('pause'),1);show($('cam'),1);document.body.classList.add('race')}
function finish(){G_.mode='end';show($('hud'),0);show($('cam'),0);document.body.classList.remove('race');stOff();padOff();show($('pause'),0);const r=P.finRank??P.rank;let b=0;try{b=+localStorage.getItem('drk2')||0;if(!b||P.fin<b)localStorage.setItem('drk2',P.fin)}catch(e){}
 const sc=(11-r)*8+Math.min(G_.perf,10)+Math.min(G_.best/50,8)+Math.min(G_.apass,5);$('rk').innerHTML=`${r}位<span>RANK ${r==1&&sc>95?'S':sc>70?'A':sc>45?'B':'C'}</span>`;
 $('rt').innerHTML=[['タイム',fmt(P.fin)+(!b||P.fin<b?' 自己ベスト':'')],['最高速度',Math.round(G_.top)+' km/h'],['最長ジャンプ',Math.round(G_.best)+' m'],['最高高度',Math.round(G_.bestAlt)+' m'],['パーフェクト着地',G_.perf+' 回'],['空中追い越し',G_.apass+' 台'],['ドリフト距離',Math.round(G_.drift)+' m']].map(q=>`<tr><td>${q[0]}</td><td>${q[1]}</td></tr>`).join('');show($('res'),1)}
const gar={a:2.5,e:.22,r:6,tr:5.6,drag:0,t:0},gp=new Map();
$('garage').onclick=()=>{G_.mode='garage';G_.solo=1;show($('title'),0);show($('gar'),1)};$('gback').onclick=()=>{G_.mode='title';G_.solo=0;show($('gar'),0);show($('title'),1)};
[[.95,.16,.03],[.02,.12,.50],[.80,.50,.02],[.02,.28,.15],[.62,.62,.60],[.025,.026,.03]].forEach((c,i)=>{const b=document.createElement('button');b.setAttribute('aria-label',['レッド','ブルー','イエロー','グリーン','ホワイト','ブラック'][i]);b.style.background=`rgb(${c.map(v=>Math.round(255*v**(1/2.2)))})`;b.onclick=()=>{COL[0]=c;[...$('sw').children].forEach(x=>x.classList.toggle('on',x==b));try{localStorage.setItem('drk_col',i)}catch(e){}};$('sw').append(b)});
{let k=0;try{k=+localStorage.getItem('drk_col')||0}catch(e){}($('sw').children[k]||$('sw').children[0]).click()}
{const g=$('gar');g.onpointerdown=e=>{if(e.target.closest('button'))return;gp.set(e.pointerId,[e.clientX,e.clientY]);gar.drag=1};g.onpointermove=e=>{const o=gp.get(e.pointerId);if(!o)return;const n=[e.clientX,e.clientY];if(gp.size==2){const q=[...gp].find(([i])=>i!=e.pointerId)[1],d=(a)=>Math.hypot(a[0]-q[0],a[1]-q[1]);gar.tr=clamp(gar.tr*d(o)/Math.max(d(n),1),2.6,9)}else{gar.a-=(n[0]-o[0])*.008;gar.e=clamp(gar.e+(n[1]-o[1])*.006,-.08,1.2)}gp.set(e.pointerId,n)};
 g.onpointerup=g.onpointercancel=e=>{gp.delete(e.pointerId);gar.drag=gp.size;gar.t=G_.rt};g.onwheel=e=>{gar.tr=clamp(gar.tr*(1+e.deltaY*.001),2.6,9);gar.t=G_.rt}}
$('start').onclick=begin;$('again').onclick=begin;$('resume').onclick=()=>pause(false);$('pause').onclick=()=>pause(true);$('cam').onclick=()=>{if(!G_.pause)setView(1-view)};$('mute').onclick=()=>{muted=!muted;if(mast)mast.gain.value=muted?0:.8;$('mw').setAttribute('d',muted?'M17 9l5 6M22 9l-5 6':'M17 8a6 6 0 010 8')};
/* ───────── 13. メインループ ───────── */
function events(){for(const e of ev.splice(0)){const[k,c]=e;if(k=='dust'){if(Math.abs(c.z-P.z)<120)burst(c,c.i?e[2]>>1:e[2]);continue}if(c.i)continue;
  if(k=='jump'){const[,,D,A,q]=e;G_.best=Math.max(G_.best,D);G_.bestAlt=Math.max(G_.bestAlt,A);G_.shake=Math.min(1.6,.5+c.at*.35);snd('land');if(q=='p'){G_.perf++;G_.flash=.5;say('PERFECT',`${Math.round(D)}m 完璧な着地！`);snd('perf')}else if(q=='g'&&D>90)say('NICE JUMP',`${Math.round(D)}m`);else if(q=='r')say('ROUGH','着地が傾いて減速')}
  else if(k=='crash'){G_.shake=2;snd('crash');say('CRASH','横転！')}else if(k=='hit'){if(G_.rt-(G_.lh||0)>.25){G_.lh=G_.rt;G_.shake=Math.max(G_.shake,.7);snd('hit')}}else if(k=='drift')say('DRIFT BOOST')}}
function tick(dt){G_.rt+=dt;readInput();
 if(G_.mode=='race'){if(G_.cd>0){const o=Math.ceil(G_.cd-.6);G_.cd-=dt;const n=Math.ceil(G_.cd-.6);if(n<o&&n>0){say(n);snd('beep')}if(G_.cd<=0){G_.cd=0;say('GO!');snd('go');for(const c of cars)c.s=5}for(const c of cars){c.sv+=(Math.random()-.5)*1.2;c.sv+=(-150*c.sy-13*c.sv)*dt;c.sy=clamp(c.sy+c.sv*dt,-.1,.1)}}
  else{ // 大ジャンプの頂点でスローモーション
   const big=P.air&&P.vy>-9&&P.at>.28&&P.at<3&&P.alt>9;if(P.air&&(P.alt>32||P.z>2790&&P.z<3000||P.z>7630&&P.z<7800)&&P.at>.2){if(!G_.sig){G_.sig=1;if(P.vy>-6)say('GIANT JUMP','眼下に広がる黄金の砂漠')}}else if(!P.air)G_.sig=0;
   const tg=G_.sig&&P.vy>-13?.36:big&&!G_.sig?.66:1;G_.ts=damp(G_.ts,P.fin?1:tg,tg<1?5:3.2,dt);let r=dt*G_.ts;const n=Math.max(1,Math.ceil(r/.0085));for(let i=0;i<n;i++)sim(r/n);morph();
   if(P.fin){G_.over+=dt;if(G_.over>4)finish()}}}
 else if(G_.mode=='end'){for(const c of cars){if(c.i&&c.z<FIN+250){ai(c,dt);stepCar(c,dt)}}}
 const d=dt*G_.ts;for(const c of cars){emit(c,d);const g=c.y-ground(c.x,c.z)<.3&&Math.abs(c.z-P.z)<120;if(g){const L=[Math.cos(c.yaw),-Math.sin(c.yaw)],F2=[Math.sin(c.yaw),Math.cos(c.yaw)];const n=[1,-1].map(s=>[c.x+L[0]*s*1.02-F2[0]*1.48,c.z+L[1]*s*1.02-F2[1]*1.48]);if(c.wp)for(let i=0;i<2;i++)stamp(...c.wp[i],...n[i],.27+.12*Math.abs(c.dr));c.wp=n}else c.wp=null}
 if(G_.storm==1&&P.z-G_.sz<190)for(let i=0;i<2;i++)puff(P.x+R()*70,P.y+Math.random()*5,P.z-12,R()*8,1,P.s+20+Math.random()*30,2,4,1.1,.22);
 G_.shake=damp(G_.shake,0,4,dt);G_.flash=damp(G_.flash,0,6,dt);G_.dustS=damp(G_.dustS||0,G_.storm&&P.inSt?clamp(.35+P.inSt*.4,0,.85):0,2.2,dt);
 events();camera(dt);parStep(d);if(G_.mode=='race')hud();audio()}
let last=0,acc=0,cnt=0,lowN=0;
function loop(t){requestAnimationFrame(loop);const raw=(t-last)/1000;last=t;if(G_.pause||window.__hold)return;const dt=clamp(raw,.001,.05);tick(dt);render();
 if(raw<.25){acc+=raw;if(++cnt==45){const a=acc/45;if(a>1/42&&resS>.55){resS=Math.max(.55,resS*.84);lowN++;if(lowN>=2)hqOff=1}else if(a<1/57&&resS<resMax&&lowN<4)resS=Math.min(resMax,resS*1.08);acc=cnt=0}}else acc=cnt=0}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();$('title').classList.remove('hide');$('start').textContent='再読み込みしてください'});
/* 起動 */
(async()=>{const bar=$('bar').firstChild,nap=()=>new Promise(r=>setTimeout(r));let t=performance.now();const br=async f=>{if(performance.now()-t>40){bar.style.width=f*100+'%';await nap();t=performance.now()}};
 for(let j=0;j<NZ;j++){for(let i=0;i<NX;i++){const k=j*NX+i;H[k]=hgt(X0+i*CS,Z0+j*CS,0);F[k]=firmOut}await br(j/NZ*.72)}
 HA=H.slice(MZ0*NX,MZ1*NX);HB=new Float32Array(HA.length);for(let j=0;j<MZ1-MZ0;j++){for(let i=0;i<NX;i++)HB[j*NX+i]=hgt(X0+i*CS,Z0+(j+MZ0)*CS,1);await br(.72+j/190*.05)}
 for(let j=0;j<NZ;j++){lightRow(j);await br(.77+j/NZ*.22)}
 hT=tex(NX,NZ,gl.R32F,gl.RED,gl.FLOAT,H,gl.NEAREST,gl.NEAREST);nT=tex(NX,NZ,gl.RGBA16F,gl.RGBA,gl.FLOAT,G,gl.LINEAR,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
 placeProps();mapInit();try{await loadHD()}catch(e){console.warn('HD car unavailable',e)}try{await Promise.race([document.fonts.load('italic 900 98px "Saira Extra Condensed"'),new Promise(r=>setTimeout(r,1500))])}catch(e){}
 arches=[{z:26,w:42,m:banner('DESERT RALLY KING',84,6)},{z:FIN,w:42,m:banner('FINISH',84,6)}];for(const a of arches)a.y=ground(0,a.z);
 reset();G_.mode='title';const s=$('start');s.disabled=false;s.textContent='START';show($('garage'),1);show($('bar'),0);last=performance.now();requestAnimationFrame(loop);
 window.DRK={slope,bend,CURVES,bt,setView,get view(){return view},get wheelA(){return wheelA},gar,rocks,get hd(){return HD},G_,cars,key,tick,render,begin,sim,ground:(x,z)=>[ground(x,z),hX,hZ,hF],cx,cam,set res(v){resS=resMax=v}};
})().catch(e=>{$('start').textContent='起動エラー: '+e.message;console.error(e)});
}
