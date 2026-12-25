"use strict";
// ===== 数学・WebGL2ヘルパー =====
const clamp=(x,a,b)=>x<a?a:x>b?b:x, mix=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const mod=(x,m)=>((x%m)+m)%m;
const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len=a=>Math.hypot(a[0],a[1],a[2]), norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
const lerp3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mmul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
function persp(fy,asp,n,f){const t=1/Math.tan(fy/2);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
function viewM(r,u,f){return new Float32Array([r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,0,0,0,1])}  // カメラ原点

const cv=document.getElementById('gl');
const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.__TEST});
function prog(vs,fs){
  const p=gl.createProgram();
  for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n'+s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o)+s.slice(0,80));gl.attachShader(p,o)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=[gl.getUniformLocation(p,a.name),a.type]}
  return{p,u}}
function use(pr,...sets){gl.useProgram(pr.p);for(const s of sets)for(const k in s){const e=pr.u[k];if(!e)continue;const v=s[k];
  switch(e[1]){case gl.FLOAT:gl.uniform1f(e[0],v);break;case gl.FLOAT_VEC2:gl.uniform2fv(e[0],v);break;case gl.FLOAT_VEC3:gl.uniform3fv(e[0],v);break;case gl.FLOAT_VEC4:gl.uniform4fv(e[0],v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(e[0],false,v);break;default:gl.uniform1i(e[0],v)}}}
function buf(d,usage=gl.STATIC_DRAW,t=gl.ARRAY_BUFFER){const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,usage);return b}
function attr(l,n,st,off,div=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st*4,off*4);gl.vertexAttribDivisor(l,div)}

// ===== シェーダー =====
const G_COMMON=`
uniform vec3 uCam,uSun,uSunC,uZen,uHor;uniform float uFog,uT,uFlash,uStorm;
float h11(float n){return fract(sin(n)*43758.5453);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 sky(vec3 d){float h=max(d.y,0.),s=max(dot(d,uSun),0.);vec3 c=mix(uHor,uZen,1.-exp(-h*3.));return c+uSunC*(pow(s,6.)*.07+pow(s,60.)*.16)+uFlash*vec3(.5,.55,.8);}
vec4 fin(vec3 c,float g){c=1.-exp(-c*1.25);return vec4(pow(c,vec3(.4545)),g);}
vec3 fogged(vec3 c,vec3 r,inout float g){float d=length(r);float f=1.-exp(-pow(d*uFog,1.6));g*=1.-f;return mix(c,sky(vec3(r.x,abs(r.y)*.3,r.z)/max(d,.01)),f);}
`;
const G_SHADOW=`uniform sampler2DShadow uSh;uniform mat4 uShM;uniform float uShOn;
float shadow(vec3 r,vec3 n){if(uShOn<.5)return 1.;vec4 q=uShM*vec4(r+n*.05,1.);vec3 s=q.xyz*.5+.5;
  float e=max(abs(q.x),abs(q.y));if(e>.98)return 1.;float t=1./2048.,v=0.;
  v+=texture(uSh,vec3(s.xy+vec2(t,t),s.z));v+=texture(uSh,vec3(s.xy+vec2(-t,t),s.z));v+=texture(uSh,vec3(s.xy+vec2(t,-t),s.z));v+=texture(uSh,vec3(s.xy-vec2(t,t),s.z));
  return mix(v*.25,1.,smoothstep(.8,.98,e));}
`;
// 質感 0布 1木 2石積み 3金属 5瓦 6葉 7発光 8毛並み 9黒 11らせん縞 12紋章布 13縞の旗 14わら 15観客 16漆喰と梁
const G_MAT=`
vec3 bump(vec3 N,vec3 P,float h){vec3 a=dFdx(P),b=dFdy(P);float x=dFdx(h),y=dFdy(h);vec3 r=cross(b,N),q=cross(N,a);float d=dot(a,r);return normalize(abs(d)*N-sign(d)*(x*r+y*q)+N*1e-9);}
vec3 shade(vec3 col,float ty,vec2 uv,vec3 lp,vec3 N,vec3 vR,float sd,float sh,inout float g){
  float hb=0.;vec3 V=normalize(vR),alb=col,em=vec3(0);float sp=.06,gs=12.,rf=0.,wrap=.0;
  if(ty<.5){alb*=.86+.2*vn(uv*6.);wrap=.25;hb=vn(uv*vec2(9.,3.))*.018;}
  else if(ty<1.5){float r=vn(vec2(uv.x*9.+sd*7.,uv.y*1.3));float pl=fract(uv.x*2.6+sd);alb*=.62+.5*r;float jn=smoothstep(.07,.02,min(pl,1.-pl));alb*=1.-.5*jn;hb=r*.007-jn*.02;sp=.12;gs=20.;}
  else if(ty<2.5){vec2 q=uv/vec2(1.1,.55);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q);float k=1.-smoothstep(.2,.7,fwidth(q.y));float e=min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y));alb*=mix(1.,(.8+.32*h21(floor(q)+sd))*mix(.62,1.,smoothstep(.02,.1,e)),k);float a1=vn(uv*1.7+sd*9.),a2=vn(uv*7.+sd*5.);alb*=.70+.38*a1+.18*a2;hb=smoothstep(.0,.09,e)*.030*k+a2*.016+a1*.02;}
  else if(ty<3.5){sp=2.2;gs=46.;rf=.80;alb*=.26;float dn=vn(uv*vec2(11.,6.)+sd*3.),sc=vn(uv*vec2(70.,9.));alb*=.8+.3*dn;hb=dn*.006+sc*.0009;rf*=.82+.3*sc;}
  else if(ty<5.5){vec2 q=uv/vec2(.5,.42);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q);float k=1.-smoothstep(.2,.7,fwidth(q.y));alb*=mix(1.,(.65+.55*h21(floor(q)))*(.6+.5*f.y),k);hb=(1.-f.y)*.05*k;}
  else if(ty<6.5){float lf=vn(lp.xz*3.4+lp.y*2.7+sd*20.),l2=vn(lp.xy*7.+lp.z*5.);alb*=.35+.75*lf+.45*l2;hb=(lf+l2*.6)*.30;wrap=.35;}
  else if(ty<7.5){em=col*2.;g=.8;}
  else if(ty<8.5){alb*=.78+.35*vn(vec2(uv.x*26.,uv.y*5.));sp=.42;gs=22.;wrap=.12;hb=vn(vec2(uv.x*40.,uv.y*7.))*.004;}
  else if(ty<9.5){alb=vec3(.008);}
  else if(ty<11.5){float w=step(.5,fract(uv.x+uv.y*.55));alb=mix(col,vec3(.86,.83,.76),w);sp=.5;gs=34.;rf=.1;}
  else if(ty<12.5){vec2 q=uv*vec2(3.2,3.2);vec2 c=abs(fract(q)-.5);float dm=step(c.x+c.y,.27);float ck=mod(floor(q.x*.5)+floor(q.y*.5),2.);vec3 b=mix(col,col*.34,ck);alb=mix(b,vec3(.95,.66,.14),dm);float wv=sin(uv.x*420.)*sin(uv.y*420.);alb*=.93+.1*vn(uv*30.)+.05*wv*smoothstep(9.,2.,length(vR));hb=vn(vec2(uv.x*7.,uv.y*1.6))*.040+vn(uv*vec2(19.,6.))*.010;sp=mix(.10,.9,dm);gs=mix(10.,34.,dm);wrap=.1;}
  else if(ty<13.5){alb=mix(col,vec3(.9,.87,.8),step(.5,fract(uv.x*.62+sd)));alb*=.9+.14*vn(uv*5.);hb=vn(uv*vec2(5.,1.3))*.05;wrap=.4;}
  else if(ty<14.5){float sw=vn(vec2(uv.x*24.,uv.y*3.+uv.x*4.)),s2=vn(vec2(uv.x*5.+uv.y*17.,uv.y*22.));alb*=.42+.6*sw+.4*s2;hb=(sw+s2)*.035;}
  else if(ty>16.5){alb=col*mix(.45,1.35,clamp(uv.y,0.,1.));wrap=.6;N=normalize(N*.35+vec3(0.,1.,0.));sp=.25;gs=9.;}
  else if(ty<15.5){alb*=.9;wrap=.3;}
  else{vec2 q=abs(fract(uv/vec2(1.7,1.5))-.5);float b=max(step(.44,q.x),step(.43,q.y));alb=mix(col*(.80+.3*vn(uv*3.)),vec3(.16,.09,.05)*(.7+.6*vn(uv*vec2(3.,20.))),b);hb=b*.03+vn(uv*9.)*.008;}
  if(hb!=0.)N=normalize(mix(N,bump(N,vR,hb),smoothstep(70.,14.,length(vR))));
  float nl=max((dot(N,uSun)+wrap)/(1.+wrap),0.)*mix(sh,1.,wrap*.3);
  vec3 amb=mix(vec3(.34,.27,.19)*(uSunC.r*.16+uHor.r*.5),mix(uHor,uZen,.45),.5+.5*N.y)*.78+.015;
  vec3 c=alb*(uSunC*nl+amb)+em;vec3 H=normalize(uSun-V);c+=uSunC*mix(vec3(1.),col,rf)*sp*pow(max(dot(N,H),0.),gs)*sh;
  if(rf>0.){vec3 R=reflect(V,N);vec3 e=R.y>0.?sky(R):mix(uHor*.5,vec3(.42,.32,.2)*uSunC.r*.34,min(-R.y*3.,1.));e*=mix(.30,1.25,smoothstep(.02,.38,abs(R.y)));float fr=pow(1.-max(dot(N,-V),0.),4.);e=mix(vec3(dot(e,vec3(.35,.5,.15)))*1.12,e,.38);c+=e*mix(col,vec3(1.),fr*.6)*(rf+fr*.4);}
  c+=mix(uHor,uZen,.3)*pow(1.-max(dot(N,-V),0.),4.)*.10;return c;}
`;
const INST_VS=`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 iA;layout(location=3)in vec4 iB;layout(location=4)in vec4 iQ;layout(location=5)in vec4 iC;
uniform mat4 uVP;uniform vec3 uCam;uniform float uT,uCheer;
out vec3 vR,vN,vL;out vec2 vU;flat out vec4 vC;flat out float vS;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 p=aP,n=aN,s=iB.xyz;float ty=iA.w;vec3 l=p*s;
  if(ty==15.){float a=uT*(5.+iB.w*3.)+iB.w*40.;l.y+=max(sin(a),0.)*.28*uCheer;if(abs(p.x)>.3&&p.y>.45)l.y+=(uCheer-.6)*.35;}
  if(ty==6.)l*=1.+.16*sin(p.zxy*9.+iB.w*30.).x+.10*sin(p.y*17.+p.x*13.+iB.w*9.);if(ty==17.){float w=uT*2.1+iA.x*.35+iA.z*.22;l.x+=(sin(w)+.4*sin(w*2.7))*.10*p.y*s.y;l.z+=cos(w*1.3)*.05*p.y;}
  if(ty==13.&&s.z<.2)l.z+=sin(l.x*2.+uT*4.+iB.w*9.)*.16*(p.x+.5);
  vec3 w=iA.xyz+qr(iQ,l);vR=w-uCam;vL=l;vN=qr(iQ,n);vS=iB.w;vC=vec4(iC.rgb,ty);if(ty==15.&&p.y>.66&&abs(p.x)<.2)vC=p.y>.86?vec4(mix(vec3(.16,.08,.04),iC.gbr*.8,step(.6,iB.w)),0.):vec4(.72,.47,.35,0.);if(ty==15.&&p.y>.93)vC.a=0.;
  vec3 a=abs(n);vU=ty==17.?vec2(p.x,p.y):ty==11.?vec2(atan(p.z,p.x)/6.2832,l.y*.4):(a.y>.7?l.xz:a.x>a.z?l.zy:l.xy);
  gl_Position=uVP*vec4(vR,1.);}`;
const INST_FS=G_COMMON+G_SHADOW+G_MAT+`in vec3 vR,vN,vL;in vec2 vU;flat in vec4 vC;flat in float vS;out vec4 o;uniform float uNear;
void main(){if(uNear>0.&&h21(gl_FragCoord.xy)>smoothstep(uNear*.35,uNear,length(vR)))discard;vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float g=0.;vec3 c=shade(vC.rgb,vC.w,vU,vL,N,vR,vS,shadow(vR,N),g);c=fogged(c,vR,g);o=fin(c,g);}`;
const MESH_VS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in float aM;
uniform mat4 uVP;uniform vec3 uOff;uniform vec4 uPal[16];out vec3 vR,vN,vL;out vec2 vU;flat out vec4 vC;void main(){vR=aP+uOff;vL=aP;vN=aN;vU=aU;vC=uPal[int(aM+.5)];gl_Position=uVP*vec4(vR,1.);}`;
const MESH_FS=G_COMMON+G_SHADOW+G_MAT+`in vec3 vR,vN,vL;in vec2 vU;flat in vec4 vC;out vec4 o;uniform float uHot;
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float g=0.;vec3 c=shade(vC.rgb,vC.w,vU,vL,N,vR,.3,shadow(vR,N),g);c+=uHot*vec3(1.6,1.,.45)*(.25+pow(1.-max(dot(N,-normalize(vR)),0.),2.));c=fogged(c,vR,g);o=fin(c,g+uHot*.3);}`;
const GROUND_VS=`layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uCam;out vec3 vR;void main(){vR=vec3(aP.x,-uCam.y,aP.y);gl_Position=uVP*vec4(vR,1.);}`;
const GROUND_FS=G_COMMON+G_SHADOW+`in vec3 vR;out vec4 o;
void main(){vec2 w=vR.xz+uCam.xz;vec3 V=normalize(vR);float az=abs(w.y),ax=abs(w.x),D=length(vR),g=0.;
  float n=vn(w*.13),m=vn(w*1.1),f=mix(.5,vn(w*7.),smoothstep(45.,8.,D));
  vec3 grass=mix(vec3(.12,.185,.05),vec3(.235,.285,.09),n)*(.62+.45*m+.25*f);grass=mix(grass,vec3(.42,.38,.13),smoothstep(.55,.8,vn(w*.035+7.))*.6);
  vec3 sand=mix(vec3(.55,.40,.23),vec3(.70,.54,.33),n)*(.72+.3*m+.22*f);
  float tr=smoothstep(.75,.0,abs(ax-1.25));sand*=1.-.24*tr*(.4+vn(vec2(w.x*7.,w.y*2.2)));
  float road=smoothstep(5.5,3.,ax+(m-.5)*2.);vec3 c=mix(grass,sand*.86,road);
  float ar=smoothstep(.6,-.6,max(ax-13.2,az-99.));c=mix(c,sand,ar);
  float yd=smoothstep(1.,-1.,max(max(abs(az-252.)-49.,ax-56.),0.)-.0);if(yd>0.){vec2 q=w/vec2(1.1,.8);q.x+=mod(floor(q.y),2.)*.5;vec2 e=abs(fract(q)-.5);float k=1.-smoothstep(.2,.6,fwidth(q.y));vec3 st=vec3(.38,.36,.33)*(.75+.4*n)*mix(1.,(.8+.35*h21(floor(q)))*(1.-.4*smoothstep(.4,.5,max(e.x,e.y))),k);c=mix(c,st,yd);}
  float sh=shadow(vR,vec3(0,1,0));vec3 amb=mix(uHor,uZen,.5)*.72;
  c=c*(uSunC*max(uSun.y,0.)*sh+amb);
  float lk=max(abs(az-411.)-20.,ax-70.)+(vn(w*.12)-.5)*6.;if(lk<1.5){vec2 q=w*.5;float a=vn(q+uT*.7),b=vn(q*1.9-uT*.9);vec3 N=normalize(vec3((a-.5)*.28,1.,(b-.5)*.28));vec3 R=reflect(V,N);R.y=abs(R.y);vec3 wc=mix(vec3(.02,.10,.12),sky(R),.12+.8*pow(1.-max(dot(-V,N),0.),4.))+uSunC*pow(max(dot(R,uSun),0.),120.);c=mix(c,c*.55,smoothstep(1.5,.2,lk));c=mix(c,wc,smoothstep(.2,-.3,lk));}
  c=fogged(c,vR,g);o=fin(c,g);}`;
const SKY_VS=`layout(location=0)in vec2 aP;uniform vec3 uRt,uUp,uFw;uniform vec2 uTan;out vec3 vD;void main(){vD=uFw+uRt*aP.x*uTan.x+uUp*aP.y*uTan.y;gl_Position=vec4(aP,.99999,1.);}`;
const SKY_FS=G_COMMON+`in vec3 vD;out vec4 o;
void main(){vec3 d=normalize(vD);vec3 c=sky(d);float g=0.,s=dot(d,uSun);
  if(d.y>0.){vec2 q=d.xz/(d.y+.12);float n=fbm(q*.9+uT*.008),n2=fbm(q*2.1+n*1.4);float cl=smoothstep(mix(.50,.2,uStorm),mix(.82,.62,uStorm),n*.55+n2*.5)*smoothstep(.01,.16,d.y);
    vec3 cc=mix(mix(uHor,uZen,.4)*.8,uHor*.75+uSunC*.24,clamp(1.45-n2*1.35,0.,1.))*mix(1.,.55,uStorm);c=mix(c,cc,cl*.9);float k=smoothstep(.9988,.9993,s)*(1.-cl);c+=uSunC*k*3.;g=k*.8;}
  float a=atan(d.z,d.x);float h1=.05+.06*vn(vec2(a*5.+40.,1.))+.022*vn(vec2(a*17.,2.)),h2=.018+.035*vn(vec2(a*8.+9.,5.))+.006*vn(vec2(a*60.,7.));
  c=mix(c,mix(uZen*.6+uHor*.34,vec3(.9)*uHor,smoothstep(.075,.1,d.y+.02*vn(vec2(a*40.,3.)))),smoothstep(h1+.002,h1-.002,d.y)*.86);
  c=mix(c,mix(vec3(.10,.17,.07)*(uSunC*.35+uHor),uHor,.42),smoothstep(h2+.002,h2-.002,d.y));o=fin(c,g);}`;
const PUFF_VS=`layout(location=0)in vec2 aP;layout(location=2)in vec4 iA;layout(location=3)in vec4 iB;uniform mat4 uVP;uniform vec3 uRt,uUp;out vec2 vU;flat out vec4 vB;out vec3 vR;
void main(){float s=sin(iB.w*6.28),c=cos(iB.w*6.28);vec2 q=mat2(c,s,-s,c)*aP;vec3 p=iA.xyz+(uRt*q.x+uUp*q.y)*iA.w;vU=aP;vB=iB;vR=p;gl_Position=uVP*vec4(p,1.);}`;
const PUFF_FS=G_COMMON+`in vec2 vU;flat in vec4 vB;in vec3 vR;out vec4 o;void main(){float r=length(vU);if(r>1.)discard;float n=vn(vU*2.2+vB.w*50.)*.6+vn(vU*5.3+vB.w*90.)*.4;float a=smoothstep(1.,.25,r+(n-.5)*.9)*vB.x;a*=smoothstep(2.,8.5,length(vR));
  vec3 c;float g=0.;if(vB.y<.5)c=vec3(.56,.43,.29)*(uSunC*.24+uHor*.4)*(.65+.6*n);else if(vB.y<1.5){float h=clamp(n*1.5*vB.x+.1,0.,1.);c=mix(vec3(.9,.10,.01),vec3(3.,1.6,.4),h*h);g=.8;}else if(vB.y<2.5)c=vec3(.75,.88,.95)*(uSunC*.22+uHor*.5)*(.7+.5*n);else c=vec3(.36,.34,.32)*(uSunC*.22+uHor*.4)*(.65+.6*n);
  float gg=0.;c=fogged(c,vR,gg);vec4 f=fin(c,g);o=vec4(f.rgb*a,a);}`;
const STREAK_VS=`layout(location=0)in vec2 aP;layout(location=2)in vec4 iA;layout(location=3)in vec4 iB;layout(location=4)in vec4 iC;uniform mat4 uVP;out vec2 vU;out vec4 vC;flat out float vE;
void main(){vec3 a=iA.xyz,b=iB.xyz;vec3 p=mix(a,b,aP.y*.5+.5);vec3 s=normalize(cross(b-a,p)+1e-6);float w=max(abs(iA.w),length(p)*.0009);w=min(w,length(p)*.022);p+=s*w*aP.x;vU=aP;vC=iC;vE=iA.w<0.?0.:1.;gl_Position=uVP*vec4(p,1.);}`;
const STREAK_FS=`in vec2 vU;in vec4 vC;flat in float vE;out vec4 o;void main(){float a=1.-vU.x*vU.x;a*=a;if(vE>.5){float y=1.-vU.y*vU.y;a*=y;}o=vec4(vC.rgb*a*vC.a,a*vC.a*.8);}`;
const FS_VS=`layout(location=0)in vec2 aP;out vec2 v;void main(){v=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;
const DOWN_FS=`in vec2 v;out vec4 o;uniform sampler2D uTx;uniform vec2 uPx;void main(){vec4 s=vec4(0);for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;vec4 c=texture(uTx,v+q*uPx);s+=vec4(c.rgb*c.a,1.);}o=s*.25;}`;
const BLUR_FS=`in vec2 v;out vec4 o;uniform sampler2D uTx;uniform vec2 uPx;void main(){vec3 s=texture(uTx,v).rgb*.2;float w[4]=float[](.165,.12,.075,.04);for(int i=1;i<5;i++){vec2 q=uPx*float(i)*1.6;s+=(texture(uTx,v+q).rgb+texture(uTx,v-q).rgb)*w[i-1];}o=vec4(s,1.);}`;

// 環境遮蔽(r)と太陽の光芒(g)
const AO_FS=`in vec2 v;out vec4 o;uniform sampler2D uD;uniform vec2 uTan,uPx,uSunP;uniform float uShaft;
float lz(float d){return .57576/(2400.12-(2.*d-1.)*2399.88);}
vec3 pos(vec2 u){u=(floor(u/uPx+.001)+.5)*uPx;float z=lz(texture(uD,u).r)*1000.4166;return vec3((u*2.-1.)*uTan*z,z);}
void main(){vec3 P=pos(v);float ao=1.,sh=0.;float r1=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  if(P.z<90.){vec3 a=dFdx(P),b=dFdy(P);vec3 N=normalize(cross(a,b));if(N.z>0.)N=-N;float s=0.;float R=mix(.55,1.5,smoothstep(6.,40.,P.z));vec2 k=R/(P.z*uTan)*.5;k=min(k,vec2(.12));
    for(int i=0;i<10;i++){float t=(float(i)+r1)/10.,g=float(i)*2.4+r1*6.283;vec2 su=v+vec2(cos(g),sin(g))*t*k;if(su.x<0.||su.y<0.||su.x>1.||su.y>1.)continue;vec3 d=pos(su)-P;float l=dot(d,d);s+=max(dot(d,N)-.012-.0035*P.z,0.)/(l+.02)*step(l,R*R*2.5);}
    ao=clamp(1.-s*.095*R*1.6,.18,1.);ao=mix(ao,1.,smoothstep(45.,90.,P.z));}
  if(uShaft>0.){vec2 q=(uSunP-v)/12.,u=v+q*r1;float w=1.;for(int i=0;i<12;i++){vec2 c=clamp(u,0.,1.);sh+=step(.99995,texture(uD,c).r)*w;w*=.93;u+=q;}sh=sh/8.6*uShaft*exp(-length((uSunP-v)*vec2(uTan.x/uTan.y,1.))*1.7);}
  o=vec4(ao,sh,0.,1.);}`;
const POST_FS=`in vec2 v;out vec4 o;uniform sampler2D uTx,uB1,uB2,uD,uAO;uniform float uBlur,uAsp,uBloom,uGoldF,uSlow,uHit,uSeed,uAoOn,uDof,uFoc;uniform vec4 uRing;uniform vec3 uSunC,uTint;uniform vec2 uPx;
float lz(float d){return .57576/(2400.12-(2.*d-1.)*2399.88)*1000.4166;}
float coc(vec2 u){float z=lz(texture(uD,u).r);return clamp(abs(z-uFoc)/max(z,.1)-.10,0.,1.)*uDof;}
void main(){vec2 u=v,c=v-.5;float ca=0.;float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2))+uSeed)*43758.5);
  if(uRing.w>0.){vec2 q=(v-uRing.xy)*vec2(uAsp,1.);float d=length(q);float k=exp(-pow((d-uRing.z)*13.,2.))*uRing.w;u-=normalize(q+1e-5)*k*.055;ca=k*.005;}
  ca+=uBlur*dot(c,c)*.012;vec3 s=vec3(0);
  if(uBlur>.01){float r=smoothstep(.12,.75,length(c));for(int i=0;i<8;i++){float t=(float(i)+j)/8.;s+=texture(uTx,u-c*t*uBlur*r).rgb;}s*=.125;}
  else if(uDof>0.){float k=coc(u);if(k>.03){float w=0.;for(int i=0;i<14;i++){float a=float(i)*2.4+j*6.28,t=sqrt((float(i)+.5)/14.);vec2 q=u+vec2(cos(a)/uAsp,sin(a))*t*k*.018;float m=clamp(coc(q)*3.,.04,1.);s+=texture(uTx,q).rgb*m;w+=m;}s/=w;}else s=texture(uTx,u).rgb;}
  else{s=texture(uTx,u).rgb;vec3 n=texture(uTx,u+vec2(uPx.x,0.)).rgb+texture(uTx,u-vec2(uPx.x,0.)).rgb+texture(uTx,u+vec2(0.,uPx.y)).rgb+texture(uTx,u-vec2(0.,uPx.y)).rgb;s=max(s+(s*4.-n)*.13,0.);}
  if(ca>.0004){s.r=texture(uTx,u+c*ca).r;s.b=texture(uTx,u-c*ca).b;}
  if(uAoOn>.5){vec2 h=uPx*2.;vec4 a=(texture(uAO,u+vec2(h.x,h.y)*.75)+texture(uAO,u+vec2(-h.x,h.y)*.75)+texture(uAO,u+vec2(h.x,-h.y)*.75)+texture(uAO,u-h*.75)+texture(uAO,u+vec2(h.x*1.8,0.))+texture(uAO,u-vec2(h.x*1.8,0.))+texture(uAO,u+vec2(0.,h.y*1.8))+texture(uAO,u-vec2(0.,h.y*1.8)))*.125;s*=mix(vec3(a.r)*vec3(1.,.97,.95)+vec3(0.,.01,.03)*(1.-a.r),vec3(1.),a.r*a.r);s+=uSunC*a.g*.12;}
  s+=(texture(uB1,u).rgb*.75+texture(uB2,u).rgb*.95)*uBloom;
  float vg=dot(c,c);s*=1.-vg*.62;s=mix(s,s*vec3(1.06,1.,.84)+vec3(.05,.03,0.)*vg*2.,uGoldF);
  float gy=dot(s,vec3(.3,.6,.1));s=mix(s,vec3(gy)*vec3(.80,.96,1.16),uSlow*.5);s=mix(s,vec3(.95,.12,.05),uHit*vg*1.6);
  s=mix(s,.74+.26*(1.-exp(-(s-.74)/.26)),step(.74,s));s=mix(s,s*s*(3.-2.*s),.78);gy=dot(s,vec3(.3,.6,.1));s=mix(vec3(gy),s,1.24);
  s=mix(s*mix(vec3(.93,.98,1.09),vec3(1.),smoothstep(0.,.5,gy)),s*uTint,smoothstep(.35,.95,gy));s+=(j-.5)*.018*(1.-gy);o=vec4(max(s,0.),1.);}`;
