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
uniform vec3 uCam,uSun,uSunC,uZen,uHor;uniform float uFog,uNight,uT,uFlash,uFar;
float h11(float n){return fract(sin(n)*43758.5453);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 sky(vec3 d){float h=max(d.y,0.),s=max(dot(d,uSun),0.);
  vec3 c=mix(uHor,uZen,1.-exp(-h*3.6));
  return c+uSunC*(pow(s,5.)*.14+pow(s,40.)*.22)*(1.-h*.6)+uFlash*vec3(.5,.55,.8);}
vec4 fin(vec3 c,float g){c=1.-exp(-c*1.22);return vec4(pow(c,vec3(.4545)),g);}
vec3 fogged(vec3 c,vec3 r,inout float g){float d=length(r);float f=1.-exp(-pow(d*uFog,1.7)*mix(1.,.45,smoothstep(0.,300.,r.y+uCam.y)));f=max(f,smoothstep(uFar*.82,uFar*.97,length(r.xz)));g*=1.-f;return mix(c,sky(r/max(d,.01)),f);}
`;
const G_SHADOW=`uniform sampler2DShadow uSh;uniform mat4 uShM;uniform float uShOn;
float shadow(vec3 r,vec3 n){if(uShOn<.5)return 1.;vec4 q=uShM*vec4(r+n*.9,1.);vec3 s=q.xyz*.5+.5;
  float e=max(abs(q.x),abs(q.y));if(e>.98)return 1.;float t=1./2048.,v=0.;
  v+=texture(uSh,vec3(s.xy+vec2(t,t),s.z));v+=texture(uSh,vec3(s.xy+vec2(-t,t),s.z));v+=texture(uSh,vec3(s.xy+vec2(t,-t),s.z));v+=texture(uSh,vec3(s.xy-vec2(t,t),s.z));
  return mix(v*.25,1.,smoothstep(.8,.98,e));}
`;
const BOX_VS=`
layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 iA;layout(location=3)in vec4 iB;layout(location=4)in vec4 iQ;
uniform mat4 uVP;uniform vec3 uCam;
out vec3 vR,vN,vL;out vec2 vU;out float vY,vWy;flat out vec4 vI;flat out vec3 vD;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){vec3 p=aP,n=aN,s=iB.xyz;float st=iA.w;
  if(st==8.){if(p.y>.5)p.x*=.04;if(abs(n.x)>.5)n=normalize(vec3(n.x*s.y*2.,s.x,0.));}
  vec3 w=iA.xyz+qr(iQ,p*s),q=w-uCam;vR=q;vL=n;vN=qr(iQ,n);vY=p.y*s.y;vWy=w.y;vD=s;vI=vec4(st,iB.w,iA.y,0.);
  vU=abs(aN.x)>.5?vec2((p.z*sign(aN.x)+.5)*s.z,p.y*s.y):abs(aN.z)>.5?vec2((p.x*-sign(aN.z)+.5)*s.x,p.y*s.y):p.xz*s.xz;
  gl_Position=uVP*vec4(q,1.);}`;
const BOX_FS=G_COMMON+G_SHADOW+`
in vec3 vR,vN,vL;in vec2 vU;in float vY,vWy;flat in vec4 vI;flat in vec3 vD;out vec4 o;
uniform vec3 uCutD;uniform float uCut;
float pul(float x,float w){float f=max(fwidth(x),1e-4),a=x-f*.5,b=x+f*.5;return((floor(b)*w+min(fract(b),w))-(floor(a)*w+min(fract(a),w)))/f;}
vec3 refl(vec3 d,float sd){ // 空＋向かいのビル群の映り込み
  vec3 c=sky(vec3(d.x,abs(d.y),d.z));float az=atan(d.z,d.x)*9.+sd*7.;float hh=.10+.42*h11(floor(az))*h11(floor(az)*1.7+3.);
  float k=smoothstep(hh+.02,hh-.02,abs(d.y));vec3 b=mix(uHor*.22,uZen*.5,.5)+uNight*vec3(1.,.7,.35)*.16*step(.78,h21(floor(vec2(az*7.,d.y*60.))));return mix(c,b,k*.8);}
void main(){
  float st=vI.x,sd=vI.y,wy=vWy;vec3 N=normalize(vN),V=normalize(vR);float D=length(vR);
  if(uCut>0.){float a=dot(vR,uCutD);if(a<uCut*.86&&length(vR-uCutD*a)<uCut*(.12+.3*a/uCut)&&h21(gl_FragCoord.xy)<.9)discard;}
  if(D<.5)discard;
  float sh=shadow(vR,N*.25),nl=max(dot(N,uSun),0.)*sh;
  vec3 amb=mix(uHor,uZen,.45+.4*N.y)*(.62+.38*N.y)+.012;float ao=mix(.42,1.,smoothstep(0.,45.,wy));
  vec3 alb=vec3(.4),em=vec3(0);float glow=0.,rf=0.;vec3 Ln=vL;bool top=abs(Ln.y)>.5&&st!=8.;
  float h=h11(sd*91.7),h2=h11(sd*37.1+2.);
  vec3 lampC=mix(vec3(1.,.66,.32),vec3(.75,.88,1.),step(.55,h2));
  if(st<4.5&&top){ // 屋上
    alb=mix(vec3(.23,.24,.25),vec3(.36,.35,.33),h);alb*=.8+.35*vn(vU*.6);
    vec2 e=vD.xz*.5-abs(vU);float b=min(e.x,e.y);alb=mix(alb,vec3(.5),smoothstep(.9,.6,b));
    if(st==0.&&vD.x>40.&&vD.z>40.){float r=length(vU);float g=smoothstep(.5,.2,abs(r-13.));vec2 q=abs(vU);g=max(g,step(q.x,5.)*step(3.4,q.x)*step(q.y,6.));g=max(g,step(q.y,.8)*step(q.x,5.));alb=mix(alb,vec3(.9,.75,.2),g*.9);}
  }else if(st<.5){ // ガラスのカーテンウォール
    vec2 g=vec2(vU.x/3.2,vU.y/3.9);vec2 fw=fwidth(g);float k=smoothstep(.35,1.1,max(fw.x,fw.y));
    float w=pul(g.x+.04,.93)*pul(g.y,.86);vec2 id=floor(g);float r=h21(id+sd*200.);
    float fl=h21(vec2(id.y,sd*77.));float fr=mix(.10,.42,uNight)*mix(.3,1.6,fl);float lit=mix(step(r,fr),fr,k);
    vec3 tint=h<.33?vec3(.10,.20,.27):h<.66?vec3(.07,.13,.20):vec3(.22,.16,.11);
    alb=mix(vec3(.34,.36,.38),tint*.5,w);float fz=.28+.62*pow(1.-abs(dot(N,V)),3.);
    vec3 n2=normalize(N+(vec3(h21(id),h21(id+9.),h21(id+5.))-.5)*.035*(1.-k));
    em=refl(reflect(V,n2),sd)*fz*w*(.55+tint*2.)*mix(.75,1.,ao)+lampC*lit*w*mix(.12,.55,uNight)*(.4+.6*r)*(.45+.75*fract(g.y));glow=lit*w*uNight*.28;
    float cr=smoothstep(vD.y-6.,vD.y-5.,vY)*step(150.,vD.y);em+=cr*lampC*uNight*.5;glow+=cr*uNight*.3;
  }else if(st<1.5||(st>3.5&&st<4.5)){ // コンクリート／雑居ビル
    vec2 g=vec2(vU.x/(st<2.?3.6:2.7),vU.y/3.4);vec2 fw=fwidth(g);float k=smoothstep(.35,1.1,max(fw.x,fw.y));
    float w=pul(g.x+.1,h2<.4?.96:.62)*pul(g.y+.18,.5);vec2 id=floor(g+vec2(.1,.18));float r=h21(id+sd*90.);float fr=mix(.12,.6,uNight);float lit=mix(step(r,fr),fr,k);
    vec3 b=h<.25?vec3(.62,.58,.52):h<.5?vec3(.42,.42,.43):h<.75?vec3(.50,.36,.28):vec3(.66,.66,.64);
    b*=.82+.25*vn(vec2(vU.x*.35,vU.y*.05))+.08*vn(vU*2.);b*=1.-.25*pul(g.y+.02,.06);
    alb=mix(b,vec3(.05,.07,.09),w);em=refl(reflect(V,N),sd)*w*.35+lampC*lit*w*mix(.1,.75,uNight)*(.4+.8*r);glow=lit*w*uNight*.3;
    if(st>3.){float ln=smoothstep(4.6,4.3,abs(vY-4.6)+3.9)*step(vI.z,1.);vec3 nc=.5+.5*cos(6.28*(sd*3.+vec3(0.,.33,.6)));float shop=step(vY,3.8)*step(vI.z,1.)*pul(vU.x/6.,.86);
      em+=shop*mix(lampC,nc,.35)*(.35+uNight*1.1)*(.6+.6*h21(floor(vU/vec2(1.2,1.9))));glow+=shop*uNight*.5;em+=ln*nc*1.6;glow+=ln*.8;}
  }else if(st<2.5){ // 金属パネル
    vec2 g=vec2(vU.x/4.6,vU.y/4.2);vec2 fw=fwidth(g);float k=smoothstep(.35,1.1,max(fw.x,fw.y));float w=pul(g.x+.2,.58)*pul(g.y+.1,.66);vec2 id=floor(g+vec2(.2,.1));float r=h21(id+sd*50.);float fr=mix(.1,.55,uNight),lit=mix(step(r,fr),fr,k);
    vec3 b=mix(vec3(.55,.58,.62),vec3(.24,.26,.30),step(.5,h));b*=.9+.1*pul(g.x*2.,.94);alb=mix(b,vec3(.04,.06,.08),w);
    em=refl(reflect(V,N),sd)*mix(.18,.45,w)+lampC*lit*w*mix(.1,.7,uNight);glow=lit*w*uNight*.3;
  }else if(st<3.5){ // 住宅
    vec3 b=h<.3?vec3(.72,.68,.60):h<.6?vec3(.58,.56,.55):h<.8?vec3(.52,.40,.30):vec3(.74,.74,.72);vec2 g=vec2(vU.x/3.3,vU.y/3.);vec2 q=fract(g);float w=step(.28,q.x)*step(q.x,.75)*step(.35,q.y)*step(q.y,.8);
    float k=smoothstep(.3,.9,max(fwidth(g).x,fwidth(g).y));float r=h21(floor(g)+sd*70.),fr=mix(.15,.6,uNight);w=mix(w,.2,k);float lit=mix(step(r,fr),fr,k);alb=mix(b,vec3(.07,.08,.1),w);em=vec3(1.,.7,.38)*lit*w*mix(.12,.85,uNight);glow=lit*w*uNight*.3;
  }else if(st<5.5){alb=vec3(.40,.40,.39)*(.75+.35*vn(vU*.4+sd*9.));if(top)alb*=.8;
  }else if(st<6.5){ // 看板：架空の文字
    vec3 nc=.5+.5*cos(6.28*(sd*5.+vec3(0.,.33,.67)));vec3 n3=.5+.5*cos(6.28*(sd*9.+.3+vec3(0.,.33,.67)));
    if(abs(Ln.y)>.5)alb=vec3(.1);else{float cw=min(max(vD.x,vD.z),vD.y);vec2 q=vU/cw;vec2 ci=floor(q),cf=(fract(q)-.5)*1.35+.5;vec2 px=floor(cf*7.);
      float ins=step(0.,cf.x)*step(cf.x,1.)*step(0.,cf.y)*step(cf.y,1.);float gs=h21(ci*13.+sd*70.);
      float s=step(.45,h21(vec2(px.y,ci.y*3.+ci.x*7.)+gs*40.))*step(1.5,mod(px.x+px.y*floor(gs*3.),3.))+step(.55,h21(vec2(px.x,ci.y*5.+ci.x*3.)+gs*90.))*step(1.5,mod(px.y+1.,3.));s=clamp(s,0.,1.)*ins;
      float inv=step(.5,h);float k=smoothstep(.2,.6,fwidth(q.x)*7.);s=mix(s,.4,k);em=mix(mix(n3*.06,nc*1.1,inv),mix(nc*1.9+.15,vec3(1.),inv*.85),s)*mix(.8,1.35,uNight);glow=mix(.35,.8,uNight)*mix(s,1.,inv*.6);
      float bx=min(min(vU.x,max(vD.x,vD.z)-vU.x),min(vU.y,vD.y-vU.y));em+=n3*smoothstep(.35,.1,bx)*1.5;alb=vec3(.03);}
  }else if(st<7.5){ // 車体
    vec3 b=h<.3?vec3(.8):h<.5?vec3(.05,.05,.06):h<.7?vec3(.6,.05,.04):h<.85?vec3(.08,.16,.42):vec3(.95,.62,.05);alb=b;rf=.22;
    if(abs(Ln.y)<.5){bool side=abs(Ln.x)>.5;float x=side?vU.x-vD.z*.5:vU.x-vD.x*.5;
      if(side){float wd=min(length(vec2(x-vD.z*.31,vY-.05)),length(vec2(x+vD.z*.31,vY-.05)));alb=mix(vec3(.02),alb,smoothstep(.40,.44,wd));alb=mix(vec3(.45),alb,smoothstep(.17,.2,wd));rf*=smoothstep(.40,.44,wd);}
      else if(vY>.42&&vY<.66&&abs(x)>vD.x*.27){em=Ln.z>0.?vec3(2.2,2.,1.6):vec3(2.,.08,.04);glow=.7;}
      alb*=.55+.45*step(.12,vY);}
  }else if(st>12.5&&st<13.5){ // 車のガラス部分
    alb=vec3(.03,.04,.05);rf=.5;if(top){alb=h<.3?vec3(.8):h<.5?vec3(.05,.05,.06):h<.7?vec3(.6,.05,.04):h<.85?vec3(.08,.16,.42):vec3(.95,.62,.05);rf=.22;}
  }else if(st>13.5){em=vec3(2.2,1.5,.8)*(.3+uNight);glow=.8;alb=vec3(.2); // 街灯
  }else if(st>11.5&&st<12.5){ // 解体予定ビル：足場と養生シート、オレンジの警告帯
    vec2 g=vec2(vU.x/3.6,vU.y/3.8);float px=min(abs(fract(g.x)-.5)*3.6,abs(fract(g.y)-.5)*3.8);
    alb=vec3(.42,.47,.50)*(.75+.3*vn(vU*.5));alb=mix(vec3(.75,.72,.66),alb,smoothstep(.07,.13,px));if(top)alb=vec3(.3);
    float bd=step(.62,fract(vU.y/15.2+.05));float sr=step(.5,fract((vU.x+vU.y)/3.2));if(!top){vec3 k=mix(vec3(.04),vec3(1.,.42,.03),sr);alb=mix(alb,k,bd);em=k*bd*.75*(.75+.25*sin(uT*3.));glow=bd*sr*.45;}
  }else if(st<8.5){alb=(h<.4?vec3(.16,.18,.22):h<.7?vec3(.30,.16,.12):vec3(.25,.25,.24))*(.75+.3*pul(vU.y*1.4,.7));
  }else if(st<9.5){alb=vec3(.20,.20,.215)*(.9+.2*vn(vU*.8));if(!top){alb=vec3(.46);float l=step(vD.y-1.,vY);alb=mix(alb,vec3(.6),l);}
  }else if(st<10.5){alb=vec3(.18,.2,.22);float b=step(.5,fract(uT*1.5+sd));vec2 q=fract(vU/3.);em=vec3(1.,.25,.05)*step(q.x,.18)*(.4+b);glow=step(q.x,.18)*.9;rf=.3;
  }else{float b=.25+.75*smoothstep(.2,1.,sin(uT*2.6+sd*6.28));em=vec3(2.,.10,.05)*b;glow=b;alb=vec3(0.);}
  vec3 c=alb*(uSunC*nl*.95+amb*ao)+em+alb*vec3(1.,.62,.3)*uNight*.55*exp(-wy/11.)*step(N.y,.5);
  if(rf>0.)c+=refl(reflect(V,N),sd)*rf;
  c=fogged(c,vR,glow);o=fin(c,glow);}`;
const GROUND_FS=G_COMMON+G_SHADOW+`
in vec3 vR;out vec4 o;uniform vec4 uCr[10],uTl[6],uTk[6];
void main(){vec2 w=vR.xz+uCam.xz;vec3 V=normalize(vR);float D=length(vR),gl=0.;vec3 em=vec3(0),alb;
  vec2 id=floor((w+36.)/72.),l=w-id*72.,a=abs(l),dl=36.-a;bool plaza=id==vec2(0.)||max(abs(w.x),abs(w.y))<46.;
  bool xr=dl.y<dl.x;float rd=min(dl.x,dl.y),oth=max(dl.x,dl.y),al=xr?w.x:w.y,ac=xr?dl.y:dl.x,fw=fwidth(w.x)+fwidth(w.y)+.02;
  float n=vn(w*.35)*.5+vn(w*2.3)*.5,fine=vn(w*9.),ln=0.,wet=smoothstep(.45,.75,vn(w*.07+3.));vec3 N=normalize(vec3((n-.5)*.10,1.,(fine-.5)*.08*smoothstep(60.,5.,D)));
  if(plaza){alb=vec3(.085,.088,.096)*(.75+.4*n+.15*fine);
    for(int k=0;k<2;k++){float s=k==0?1.:-1.;vec2 q=vec2(w.x+s*w.y,w.x-s*w.y)*.7071;if(abs(q.x)<5.5&&abs(q.y)<46.)ln=max(ln,mix(smoothstep(.27,.23,abs(fract(q.y/1.9)-.5)),.45,smoothstep(.4,1.4,fw)));}
    float bx=max(abs(w.x),abs(w.y));if(bx>33.&&bx<41.&&abs(min(abs(w.x),abs(w.y)))<33.)ln=max(ln,mix(smoothstep(.27,.23,abs(fract((abs(w.x)>abs(w.y)?w.y:w.x)/1.9)-.5)),.45,smoothstep(.4,1.4,fw)));
    alb=mix(alb,vec3(.66),ln*.85);
  }else if(rd<10.){alb=vec3(.075,.078,.085)*(.75+.4*n+.15*fine);
    if(oth>15.){ln=smoothstep(.14+fw,.14,abs(ac-.2));ln=max(ln,smoothstep(.1+fw,.1,abs(ac-5.))*step(fract(al/9.),.5));ln=max(ln,smoothstep(.1+fw,.1,abs(ac-9.5)));}
    if(oth>10.5&&oth<14.)ln=max(ln,mix(smoothstep(.3,.2,abs(fract(ac/1.4)-.5)),.45,smoothstep(.4,1.4,fw)));
    alb=mix(alb,vec3(.7),ln*.8*smoothstep(3.,.3,fw));
  }else if(rd<13.){vec2 t=fract(w/.9);alb=vec3(.30,.29,.28)*(.8+.3*n)*mix(1.,.8,step(.93,max(t.x,t.y))*smoothstep(40.,10.,D));if(abs(rd-11.)<.2)alb=vec3(.55,.42,.07);if(rd<10.25)alb=vec3(.42);wet*=.4;
  }else{alb=mix(vec3(.24,.23,.23),vec3(.33,.31,.30),step(.5,fract((floor(w.x/2.)+floor(w.y/2.))*.5)))*(.75+.35*n);wet*=.3;}
  for(int i=0;i<10;i++){vec4 c=uCr[i];if(c.z<=0.)continue;vec2 q=w-c.xy;float d=length(q);if(d>c.z)continue;float k=1.-d/c.z,an=atan(q.y,q.x)/6.2832;
    float f=abs(fract(an*11.+vn(vec2(d*.35,c.w*9.))*1.3)-.5),rr=abs(fract(d*.16+vn(vec2(an*14.,c.w*5.))*1.1)-.5);
    float cr=max(smoothstep(.09,.03,f*min(d*.35,1.6)),smoothstep(.04,.015,rr)*.45)*smoothstep(0.,.25,k);alb*=1.-.62*cr;alb*=1.-.35*k*(.6+n);wet*=1.-k;}
  float sh=shadow(vR,vec3(0,.15,0));vec3 amb=mix(uHor,uZen,.55)*.68;vec3 c=alb*(uSunC*max(uSun.y,0.)*sh+amb);
  float lp=smoothstep(13.,0.,length(vec2((fract(al/24.)-.5)*24.,ac-11.)));c+=alb*vec3(1.6,.95,.45)*lp*uNight*2.6*step(rd,20.);
  c+=alb*(.5+.5*cos(6.28*(vn(w*.03)*2.+vec3(0.,.33,.67))))*uNight*.22;
  float fr=.03+.97*pow(1.-max(dot(-V,N),0.),5.);vec3 R=reflect(V,N);R.y=abs(R.y);
  float az=floor(atan(R.z,R.x)*22.);vec3 rc=mix(sky(R),mix(uHor*.15,uZen*.4,.5)+(.5+.5*cos(6.28*(h11(az)+vec3(0.,.33,.67))))*uNight*.2*step(.6,h11(az*1.7)),smoothstep(.5,.2,R.y));
  c+=(rc*.9+uSunC*pow(max(dot(R,uSun),0.),70.)*sh)*fr*mix(.35,1.35,wet);
  for(int i=0;i<6;i++){vec4 t=uTl[i],k=uTk[i];if(k.x<.5)continue;vec2 q=w-t.xy;float d=length(q),e=0.,f=0.;
    if(k.x<1.5){e=smoothstep(.5,.0,abs(d-t.z));f=step(d,t.z)*(.12+.3*step(d,t.z*k.y));}
    else if(k.x<2.5){float u=dot(q,k.zw),v=abs(dot(q,vec2(-k.w,k.z)));float in1=step(0.,u)*step(u,t.z)*step(v,t.w);e=in1*smoothstep(.5,.0,t.w-v);f=in1*(.10+.3*step(.62,fract(u/9.+v/9.-uT*2.5))+.15*step(u,t.z*k.y));}
    else if(k.x<3.5){f=smoothstep(t.w,0.,abs(d-t.z))*1.4;}
    else{float an=acos(clamp(dot(q/max(d,.01),k.zw),-1.,1.));float in1=step(d,t.z)*step(an,t.w);e=in1*max(smoothstep(.5,.0,t.z-d),smoothstep(.04,.0,t.w-an));f=in1*(.12+.3*step(d,t.z*k.y));}
    vec3 tc=k.x>2.5&&k.x<3.5?vec3(1.6,.75,.25):vec3(1.7,.12,.05);em+=tc*(e*1.3+f);gl=max(gl,min(e*.7+f*.35,.8));}
  c=fogged(c+em,vR,gl);o=fin(c,gl);}`;
const GROUND_VS=`layout(location=0)in vec2 aP;uniform mat4 uVP;uniform vec3 uCam;out vec3 vR;void main(){vR=vec3(aP.x*1500.,-uCam.y,aP.y*1500.);gl_Position=uVP*vec4(vR,1.);}`;
const SKY_VS=`layout(location=0)in vec2 aP;uniform vec3 uRt,uUp,uFw;uniform vec2 uTan;out vec3 vD;void main(){vD=uFw+uRt*aP.x*uTan.x+uUp*aP.y*uTan.y;gl_Position=vec4(aP,.99999,1.);}`;
const SKY_FS=G_COMMON+`in vec3 vD;out vec4 o;uniform float uStorm;
void main(){vec3 d=normalize(vD);vec3 c=sky(d);float g=0.;float s=dot(d,uSun);
  if(d.y>0.){float st=step(.9975,h21(floor(d.xz/(d.y+.4)*260.)))*uNight*smoothstep(.1,.5,d.y);c+=st*.7*(1.-uStorm);
    vec2 q=d.xz/(d.y+.09);float n=fbm(q*1.1+uT*.012),n2=fbm(q*2.3+n*1.6-uT*.02);float cl=smoothstep(mix(.56,.25,uStorm),mix(.90,.7,uStorm),n*.55+n2*.55)*smoothstep(.0,.16,d.y);
    float rim=pow(max(s,0.),3.);vec3 cc=mix(uZen*.9+uHor*.28,uHor*1.1+uSunC*.30*rim,clamp(1.25-n2*1.3,0.,1.))+uFlash*n2*2.;c=mix(c,cc,cl*.82);
    float disk=smoothstep(.9988,.9993,s)*(1.-cl)*(1.-uStorm);c+=uSunC*disk*4.;g=disk*.9;}
  float az=atan(d.z,d.x);float da=abs(mod(az-2.55+3.1416,6.2832)-3.1416);float fj=.115*exp(-da*4.6)+.004*vn(vec2(az*60.,1.));fj=min(fj,.092+.004*vn(vec2(az*90.,3.)));
  if(uStorm<.5){float k=smoothstep(fj+.0015,fj-.0015,d.y)*step(-.05,d.y)*smoothstep(.75,.45,da);vec3 mc=mix(uZen*.55+uHor*.22,vec3(.75,.75,.85)*(uHor+uZen)*.9,smoothstep(.062,.07,d.y+.012*vn(vec2(az*70.,2.))));c=mix(c,mix(mc,sky(d),.35),k*.85);g*=1.-k;}
  o=fin(c,g);}`;
const MESH_VS=`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aU;layout(location=3)in float aM;
uniform mat4 uVP,uM;out vec3 vR,vN;out vec2 vU;flat out float vM;void main(){vec4 q=uM*vec4(aP,1.);vR=q.xyz;vN=mat3(uM)*aN;vU=aU;vM=aM;gl_Position=uVP*q;}`;
const MESH_FS=G_COMMON+G_SHADOW+`in vec3 vR,vN;in vec2 vU;flat in float vM;out vec4 o;uniform float uGold,uRage,uHurt,uX;
void main(){vec3 N=normalize(vN),V=normalize(vR);if(!gl_FrontFacing)N=-N;if(uX>.5){float f=1.-abs(dot(N,V));o=vec4(mix(vec3(.10,.42,.62),vec3(.95,.62,.15),uGold)*(.55+f*.9),.35);return;}float m=floor(vM+.5);float sh=shadow(vR,N*.12);
  vec3 alb=vec3(.3),em=vec3(0);float sp=.2,gs=20.,g=0.,rim=.16,tr=0.;
  if(m<.5){ // 恐竜の皮膚
    vec2 q=vec2(vU.x*44.,vU.y*1.9);float row=floor(q.y);q.x+=mod(row,2.)*.5;vec2 f=fract(q)-vec2(.5,.5);float e=length(f*vec2(1.,.9));float k=1.-smoothstep(.3,1.,fwidth(q.x)+fwidth(q.y));
    float r=h21(floor(q)),big=vn(vec2(vU.x*9.,vU.y*.55)),str=smoothstep(.42,.62,vn(vec2(vU.x*3.,vU.y*.62)));float bel=smoothstep(.20,.10,abs(vU.x-.75)+big*.05-.02);
    vec3 b=mix(vec3(.115,.085,.052),vec3(.235,.165,.095),big);b=mix(b,vec3(.036,.030,.026),str*.8);b*=.75+.5*r*k;b*=mix(1.,.35+.85*smoothstep(.62,.25,e),k);
    alb=mix(b,vec3(.36,.29,.20)*(.75+.25*step(.25,fract(vU.y*1.1)))*(.8+.3*big),bel);
    vec3 T=normalize(cross(N,vec3(.13,.99,.05)));float w=vn(vec2(vU.x*30.,vU.y*4.))-.5,w2=vn(vec2(vU.x*18.+9.,vU.y*7.))-.5;
    N=normalize(N+(T*f.x*.7+cross(N,T)*f.y*.7)*k+(T*w+cross(N,T)*w2)*.75);sp=.55;gs=30.;rim=.34;
    if(uRage>0.){float cr=abs(vn(vec2(vU.x*13.,vU.y*.9))-.5),v=smoothstep(.055,.0,cr)*(1.-bel);em=vec3(2.6,.55,.10)*v*uRage*(.7+.3*sin(uT*7.+vU.y));g=v*uRage;alb*=1.-.5*uRage*smoothstep(.15,.0,cr);}
  }else if(m<1.5){alb=vec3(.07,.06,.055)*(.7+.5*vn(vU*vec2(9.,2.)));sp=1.;gs=40.; // 爪
  }else if(m<2.5){alb=vec3(.72,.66,.50)*(.6+.4*vn(vU*vec2(6.,3.)));sp=.9;gs=50.; // 歯
  }else if(m<3.5){alb=vec3(.42,.07,.06)*(.7+.5*vn(vU*6.));sp=1.3;gs=40.;em=vec3(.05,.004,.003); // 口内
  }else if(m<4.5){em=mix(vec3(2.4,1.3,.10),vec3(3.,.25,.05),uRage);g=1.;alb=vec3(0);
  }else if(m<5.5){alb=vec3(.02);sp=.8;
  }else if(m<8.5){alb=vec3(.80,.13,.05);em=alb*uNight*.55*(.7+.3*sin(vU.y));g=uNight*.18;
  }else if(m<9.5){alb=vec3(.82,.80,.76);em=alb*vec3(1.,.8,.55)*uNight*.5;g=uNight*.18;
  }else if(m<10.5){alb=vec3(.80,.52,.40);sp=.25;gs=18.;tr=.25;rim=.28; // 肌
  }else if(m<11.5){alb=vec3(.82,.54,.42);sp=.25;gs=18.;tr=.25;rim=.25; // 顔
    vec2 p=vU;float s=abs(p.x);vec2 q=(vec2(s,p.y)-vec2(.43,.02));
    float lid=.155-q.x*q.x*1.9+q.x*.12;float al=smoothstep(.02,-.02,abs(q.x)-.235)*smoothstep(.0,.035,lid-q.y)*smoothstep(.0,.03,q.y+.10-q.x*q.x*.4);
    alb=mix(alb,vec3(.93),al);float ir=length((q-vec2(-.01,.015))*vec2(1.,.82));alb=mix(alb,mix(vec3(.10,.38,.80),vec3(.9,.6,.1),uGold),al*smoothstep(.125,.105,ir));em+=al*smoothstep(.125,.03,ir)*mix(vec3(.08,.30,.55),vec3(1.,.6,.1),uGold)*.6;
    alb=mix(alb,vec3(.01),al*smoothstep(.055,.045,ir));em+=al*smoothstep(.034,.022,length(q-vec2(.035,.06)))*1.1;
    float lash=smoothstep(.035,.012,abs(lid-q.y-.004))*smoothstep(.30,.2,abs(q.x-.02));alb=mix(alb,vec3(.03,.015,.02),lash);
    float br=smoothstep(.030,.012,abs(q.y-.29-q.x*.16+q.x*q.x*.9))*smoothstep(.27,.2,abs(q.x));alb=mix(alb,vec3(.22,.17,.20),br*.85);
    float lp=smoothstep(.055,.03,abs(p.y+.57+.03*cos(p.x*16.)))*smoothstep(.22,.12,s);alb=mix(alb,vec3(.68,.13,.15),lp);alb*=1.-.45*smoothstep(.012,.0,abs(p.y+.57))*smoothstep(.2,.12,s);
    alb*=1.-.22*smoothstep(.05,.0,length((p-vec2(.03,-.30))*vec2(.8,1.)));alb=mix(alb,vec3(.92,.42,.36),.28*smoothstep(.22,.0,length(vec2(s-.52,p.y+.28))));
  }else if(m<12.5){float st=vn(vec2(vU.x*38.,vU.y*2.));alb=mix(mix(vec3(.50,.46,.60),vec3(.86,.82,.92),st),mix(vec3(.8,.42,.06),vec3(1.,.82,.36),st),uGold);sp=.75;gs=24.;rim=.4;tr=.35;em=uGold*vec3(.5,.28,.05);g=uGold*.25; // 髪
  }else if(m<13.5){alb=vec3(.030,.036,.065);sp=.9;gs=36.;rim=.4;float ln=smoothstep(.03,.0,abs(fract(vU.x*2.+.25)-.5));em=ln*mix(vec3(.05,.65,1.1),vec3(1.6,.9,.15),uGold);g=ln*.5; // スーツ
  }else if(m<14.5){alb=mix(vec3(.80,.80,.84),vec3(1.,.74,.28),uGold);sp=1.3;gs=60.;rim=.45; // 白銀の鎧
  }else if(m<15.5){em=mix(vec3(.35,1.7,2.6),vec3(3.2,1.9,.45),uGold);g=1.;alb=vec3(0); // 光剣
  }else if(m<16.5){alb=mix(vec3(.62,.03,.05),vec3(.95,.55,.12),uGold*.7);tr=.5;rim=.3; // 深紅の布
  }else{alb=vec3(.5);}
  float nl=max(dot(N,uSun),0.);if(m>9.5)nl=mix(nl,.5+.5*dot(N,uSun),.35);vec3 h=normalize(uSun-V);vec3 amb=mix(uHor*.8,uZen*1.3+.05,.5+.5*N.y)+.035;
  vec3 c=alb*(uSunC*nl*sh+amb*(m>9.5?1.7:1.35))+em;c+=uSunC*sp*pow(max(dot(N,h),0.),gs)*sh;
  if(tr>0.)c+=alb*uSunC*(max(dot(-N,uSun),0.)*.6+pow(max(dot(V,uSun),0.),4.)*.6)*tr;
  float fr=pow(1.-max(dot(N,-V),0.),3.);c+=(sky(reflect(V,N))+uSunC*.12)*fr*rim;c+=uHurt*vec3(1.6,.9,.6)*(.25+fr);
  if(uGold>0.&&m>9.5)c+=vec3(1.3,.8,.2)*fr*uGold*.9;
  c=fogged(c,vR,g);o=fin(c,g);}`;
const BALL_VS=`layout(location=0)in vec3 aP;layout(location=2)in vec4 iA;uniform mat4 uVP;uniform vec3 uCam;uniform float uDet;out vec3 vR,vN;flat out float vS;
void main(){vec3 r=iA.xyz-uCam;float s=iA.w*(1.-smoothstep(uDet*.7,uDet,length(r.xz)));vec3 q=aP*(1.+.22*sin(aP.zxy*7.+iA.xzx));vR=r+q*s*vec3(1.,.95,1.);vN=aP;vS=iA.w;gl_Position=uVP*vec4(vR,1.);}`;
const BALL_FS=G_COMMON+G_SHADOW+`in vec3 vR,vN;flat in float vS;out vec4 o;void main(){vec3 w=vR+uCam;float n=vn(w.xz*1.8+w.y*2.1);vec3 N=normalize(vN+(n-.5)*.9);vec3 a=mix(vec3(.05,.12,.03),vec3(.14,.22,.05),n)*(.45+.55*smoothstep(-1.,.6,vN.y));
  if(fract(vS*7.)>.72)a=mix(vec3(.4,.16,.03),vec3(.55,.32,.05),n);
  vec3 c=a*(uSunC*max(dot(N,uSun)*.7+.3,0.)*shadow(vR,N)+mix(uHor,uZen,.5+.4*N.y));float g=0.;c=fogged(c,vR,g);o=fin(c,0.);}`;
const STREAK_VS=`layout(location=0)in vec2 aP;layout(location=2)in vec4 iA;layout(location=3)in vec4 iB;layout(location=4)in vec4 iC;uniform mat4 uVP;out vec2 vU;out vec4 vC;flat out float vE;
void main(){vec3 a=iA.xyz,b=iB.xyz;vec3 p=mix(a,b,aP.y*.5+.5);vec3 s=normalize(cross(b-a,p)+1e-6);float w=max(abs(iA.w),length(p)*.0009);w=min(w,length(p)*.022);p+=s*w*aP.x;vU=aP;vC=iC;vE=iA.w<0.?0.:1.;gl_Position=uVP*vec4(p,1.);}`;
const STREAK_FS=`in vec2 vU;in vec4 vC;flat in float vE;out vec4 o;void main(){float a=1.-vU.x*vU.x;a*=a;if(vE>.5){float y=1.-vU.y*vU.y;a*=y;}o=vec4(vC.rgb*a*vC.a,a*vC.a*.8);}`;
const FS_VS=`layout(location=0)in vec2 aP;out vec2 v;void main(){v=aP*.5+.5;gl_Position=vec4(aP,0.,1.);}`;
const DOWN_FS=`in vec2 v;out vec4 o;uniform sampler2D uTx;uniform vec2 uPx;void main(){vec4 s=vec4(0);for(int i=0;i<4;i++){vec2 q=vec2(i&1,i>>1)*2.-1.;vec4 c=texture(uTx,v+q*uPx);s+=vec4(c.rgb*c.a,1.);}o=s*.25;}`;
const BLUR_FS=`in vec2 v;out vec4 o;uniform sampler2D uTx;uniform vec2 uPx;void main(){vec3 s=texture(uTx,v).rgb*.2;float w[4]=float[](.165,.12,.075,.04);for(int i=1;i<5;i++){vec2 q=uPx*float(i)*1.6;s+=(texture(uTx,v+q).rgb+texture(uTx,v-q).rgb)*w[i-1];}o=vec4(s,1.);}`;
const POST_FS=`in vec2 v;out vec4 o;uniform sampler2D uTx,uB1,uB2;uniform float uBlur,uAsp,uBloom,uGoldF,uSlow,uHit,uSeed;uniform vec4 uRing;
void main(){vec2 u=v,c=v-.5;
  if(uRing.w>0.){vec2 q=(v-uRing.xy)*vec2(uAsp,1.);float d=length(q);float k=exp(-pow((d-uRing.z)*13.,2.))*uRing.w;u-=normalize(q+1e-5)*k*.055;}
  vec3 s;if(uBlur>.01){s=vec3(0);float r=smoothstep(.12,.75,length(c));float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2))+uSeed)*43758.5);for(int i=0;i<8;i++){float t=(float(i)+j)/8.;s+=texture(uTx,u-c*t*uBlur*r).rgb;}s*=.125;}else s=texture(uTx,u).rgb;
  s+=(texture(uB1,u).rgb*.75+texture(uB2,u).rgb*.95)*uBloom;
  float vg=dot(c,c);s*=1.-vg*.75;s=mix(s,s*vec3(1.06,1.,.84)+vec3(.05,.03,0.)*vg*2.,uGoldF);
  float gy=dot(s,vec3(.3,.6,.1));s=mix(s,vec3(gy)*vec3(.72,.95,1.2),uSlow*.55);s=mix(s,vec3(.95,.12,.05),uHit*vg*1.6);
  s=mix(s,.72+.28*(1.-exp(-(s-.72)/.28)),step(.72,s));s=mix(s,s*s*(3.-2.*s),.6);s=max(mix(vec3(dot(s,vec3(.3,.6,.1))),s,1.22),0.);o=vec4(s,1.);}`;
const PUFF_VS=`layout(location=0)in vec2 aP;layout(location=2)in vec4 iA;layout(location=3)in vec4 iB;uniform mat4 uVP;uniform vec3 uRt,uUp;out vec2 vU;flat out vec4 vB;out vec3 vR;
void main(){float s=sin(iB.w*6.28),c=cos(iB.w*6.28);vec2 q=mat2(c,s,-s,c)*aP;vec3 p=iA.xyz+(uRt*q.x+uUp*q.y)*iA.w;vU=aP;vB=iB;vR=p;gl_Position=uVP*vec4(p,1.);}`;
const PUFF_FS=G_COMMON+`in vec2 vU;flat in vec4 vB;in vec3 vR;out vec4 o;void main(){float r=length(vU);if(r>1.)discard;float n=vn(vU*2.2+vB.w*50.)*.6+vn(vU*5.3+vB.w*90.)*.4;float a=smoothstep(1.,.25,r+(n-.5)*.9)*vB.x;a*=smoothstep(1.,7.,length(vR));
  vec3 c;float g=0.;if(vB.y<.5){c=vec3(.33,.295,.26)*(uSunC*.17+mix(uHor,uZen,.4))*(.6+.8*n)*(1.-.25*vU.y*-1.);}else{float h=clamp(n*1.5*vB.x+.1,0.,1.);c=mix(vec3(.9,.10,.01),vec3(3.,1.6,.4),h*h);g=.8;}
  float gg=0.;c=fogged(c,vR,gg);vec4 f=fin(c,g);o=vec4(f.rgb*a,a);}`;
const RIB_VS=`layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;uniform mat4 uVP;out vec4 vC;void main(){vC=aC;gl_Position=uVP*vec4(aP,1.);}`;
const RIB_FS=`in vec4 vC;out vec4 o;void main(){o=vec4(vC.rgb*vC.a,vC.a*.8);}`;
