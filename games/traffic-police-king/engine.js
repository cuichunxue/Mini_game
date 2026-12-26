// WebGL2 描画エンジン：影・HDR・ブルーム・雨の路面反射
'use strict';
const M4={
 id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
 mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 persp(f,as,n,fa){const t=1/Math.tan(f/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(fa+n)/(n-fa);o[11]=-1;o[14]=2*fa*n/(n-fa);return o},
 ortho(s,n,f){const o=M4.id();o[0]=1/s;o[5]=1/s;o[10]=-2/(f-n);o[14]=-(f+n)/(f-n);return o},
 look(e,t,u=[0,1,0]){let z=V.norm(V.sub(e,t)),x=V.norm(V.cross(u,z)),y=V.cross(z,x);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])},
 tr(x,y,z){const o=M4.id();o[12]=x;o[13]=y;o[14]=z;return o},
 rx(a){const o=M4.id(),c=Math.cos(a),s=Math.sin(a);o[5]=c;o[6]=s;o[9]=-s;o[10]=c;return o},
 ry(a){const o=M4.id(),c=Math.cos(a),s=Math.sin(a);o[0]=c;o[2]=-s;o[8]=s;o[10]=c;return o},
 rz(a){const o=M4.id(),c=Math.cos(a),s=Math.sin(a);o[0]=c;o[1]=s;o[4]=-s;o[5]=c;return o},
 sc(s){const o=M4.id();o[0]=o[5]=o[10]=s;return o},
 inv(m){const r=new Float32Array(16),a=[];for(let i=0;i<4;i++){a.push([m[i],m[4+i],m[8+i],m[12+i],+(i==0),+(i==1),+(i==2),+(i==3)])}
  for(let i=0;i<4;i++){let p=i;for(let j=i;j<4;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;[a[i],a[p]]=[a[p],a[i]];const d=a[i][i];for(let k=0;k<8;k++)a[i][k]/=d;
   for(let j=0;j<4;j++)if(j!=i){const f=a[j][i];for(let k=0;k<8;k++)a[j][k]-=f*a[i][k]}}
  for(let i=0;i<4;i++)for(let c=0;c<4;c++)r[c*4+i]=a[i][4+c];return r}
};
const V={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
 dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 norm(a){const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)};

const LIGHT=`
uniform vec3 uSun,uSunC,uZen,uHor,uCam;uniform float uTime,uWet,uDark,uFog,uShOn;
uniform mat4 uLM;uniform highp sampler2DShadow uSh;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}
vec3 env(vec3 d){
 vec3 c=mix(uHor,uZen,pow(max(d.y,0.),.55));
 float a=atan(d.x,d.z);float h=.24+.09*sin(a*7.)+.07*sin(a*17.+1.);
 vec3 city=uHor*(.30+.12*sin(a*23.));
 c=mix(city,c,smoothstep(h-.05,h+.05,d.y));
 if(d.y<0.)c=mix(city,uHor*.16,min(1.,-d.y*5.));
 return c;}
float shadow(vec3 p,vec3 n){
 if(uShOn<.5)return 1.;
 vec4 q=uLM*vec4(p+n*.06,1.);vec3 s=q.xyz*.5+.5;
 if(s.x<.002||s.y<.002||s.x>.998||s.y>.998)return 1.;
 s.z-=.0007;float e=1./2048.,r=0.;
 r+=texture(uSh,s+vec3(-e,-e*.4,0));r+=texture(uSh,s+vec3(e*.4,-e,0));r+=texture(uSh,s+vec3(e,e*.4,0));r+=texture(uSh,s+vec3(-e*.4,e,0));
 return r*.25;}
vec3 fogC(vec3 c,vec3 p){float d=length(p-uCam);vec3 v=(p-uCam)/d;float f=1.-exp(-pow(d*uFog,1.4));
 vec3 g=uHor*.92+uSunC*.10*pow(max(dot(v,uSun),0.),6.);return mix(c,g,f*exp(-max(p.y,0.)*.006));}
vec3 amb(vec3 n){return mix(uHor*.34,mix(uHor,uZen,.55)*.95,n.y*.5+.5);}
float ggx(vec3 n,vec3 v,float r){vec3 h=normalize(v+uSun);float a=r*r,d=max(dot(n,h),0.);float k=d*d*(a*a-1.)+1.;return a*a/(3.14*k*k)*.25;}
`;
const VSH=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec2 aM;
layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;layout(location=6) in vec4 iC;layout(location=7) in vec4 iD;
uniform mat4 uVP;uniform float uTime2;uniform float uMir;
#ifdef BONES
uniform mat4 uBn[11];
#endif
out vec3 vP,vN,vC,vL;flat out float vM;flat out vec4 vI,vD;
mat3 RX(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}
mat3 RY(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}
mat3 RZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
void main(){
 vec3 p=aP,n=aN;float pt=aM.y;
#ifdef BONES
 mat4 b=uBn[int(pt+.5)];p=(b*vec4(p,1)).xyz;n=mat3(b)*n;
#else
 if(pt>.5&&pt<4.5){float sg=(pt<1.5||pt>3.5)?1.:-1.;float an=sin(iB.w)*iC.w*sg;vec3 pv=pt<2.5?vec3(0,1.38,0):vec3(0,.86,0);
  if(pt>2.5){float k=smoothstep(.55,.35,p.y);float kn=max(0.,-cos(iB.w)*sg)*iC.w*1.1*k;p.z+=kn*(.45-p.y)*.9;p.y+=kn*.08;}
  mat3 r=RX(an);p=r*(p-pv)+pv;n=r*n;}
 if(pt>19.5){p.xz+=vec2(sin(uTime2*1.3+p.x+p.z),cos(uTime2*1.1+p.z))*.05*max(0.,p.y-2.)*.4;}
#endif
 vL=p;mat3 R=RY(iA.w)*RX(iB.x)*RZ(iB.y);
 p=R*(p*iB.z)+iA.xyz;n=R*n;
 vP=p;vN=n;vC=aC;vM=aM.x;vI=iC;vD=iD;
 vec3 q=p;if(uMir>.5)q.y=-q.y;
 gl_Position=uVP*vec4(q,1);}`;
const FMAIN=`#version 300 es
precision highp float;
in vec3 vP,vN,vC,vL;flat in float vM;flat in vec4 vI,vD;out vec4 o;
uniform sampler2D uSign;uniform vec3 uSig;uniform float uMir2,uGame;
${LIGHT}
void main(){
 
#ifndef BONES
 if(uGame>.5&&uMir2<.5&&length(vP.xz)>2.3){float q=smoothstep(5.5,9.6,length(vP-uCam));if(q<.99&&q*.85+.12<fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))))discard;}
#endif
 vec3 n=normalize(vN),v=normalize(uCam-vP);if(uMir2>.5){v=normalize(vec3(uCam.x,-uCam.y,uCam.z)-vP);}
 if(dot(n,v)<0.&&vM>12.5)n=-n;
 vec3 c=vC,em=vec3(0);float ro=.8,sp=.04,rf=0.;int m=int(vM+.5);
 if(m==1){c=vI.rgb;ro=.22;sp=.05;rf=1.;}
 else if(m==2){c=vec3(.012,.018,.022);ro=.08;sp=.06;rf=1.25;}
 else if(m==3){ro=.3;sp=.6;rf=.8;}
 else if(m==4){c=vec3(.8);ro=.2;rf=.5;em=vec3(1.,.93,.8)*vD.y*7.;}
 else if(m==5){c=vec3(.35,.01,.01);ro=.3;rf=.4;em=vec3(1.,.03,.02)*(vD.x*6.+uDark*1.0);}
 else if(m==6){c=vec3(.6,.25,.03);em=vec3(1.,.38,.02)*vD.z*7.;}
 else if(m==7){c=vec3(.6,.25,.03);em=vec3(1.,.38,.02)*vD.w*7.;}
 else if(m==8){float k=step(.5,fract(uTime*2.2+(vL.x>0.?.5:0.)));c=vec3(.5,.02,.02);em=vec3(1.,.04,.03)*k*9.;}
 else if(m==9||m==10){ // 窓のある外壁
  vec2 u=abs(n.x)>.5?vec2(vP.z,vP.y):vec2(vP.x,vP.y);
  float sd=floor(vC.r*97.+vC.g*31.);vec2 cs=m==9?vec2(2.6+fract(sd*.37)*1.2,3.3):vec2(1.7,3.6);
  vec2 g=(u+vec2(sd,-4.6))/cs,id=floor(g),f=fract(g),w=fwidth(g)+.001;
  vec2 a=m==9?vec2(.16,.24):vec2(.035,.09);
  vec2 e=smoothstep(a-w,a+w,f)*smoothstep(a-w,a+w,1.-f);float win=e.x*e.y*step(abs(n.y),.5)*step(4.6,vP.y);
  float far=clamp(1.3-max(w.x,w.y)*1.6,0.,1.);win=mix((1.-2.*a.x)*(1.-2.*a.y)*step(abs(n.y),.5)*step(4.6,vP.y),win,far);
  float r=h21(id+sd);c*=.86+.2*fbm(vP.xz*.3+vP.y*.17);c*=1.-.25*smoothstep(.02,.0,f.y)*far;
  vec3 gl=env(reflect(-v,normalize(n+vec3(r-.5,(r-.5)*.4,.5-r)*.025)));
  float fr=.16+.84*pow(1.-max(dot(n,v),0.),4.);
  vec3 inn=mix(vec3(.02,.03,.035),vec3(.12,.11,.09),step(.6,r));
  float lit=step(.55-uDark*.25,r)*(.12+uDark*.9);inn+=vec3(1.,.74,.42)*lit*(.5+.5*h21(id*1.7))*(.7+.3*f.y);
  vec3 wc=mix(inn,gl*(m==10?1.05:.85),clamp(fr+(m==10?.32:.12),0.,.92));
  float ndl=max(dot(n,uSun),0.)*shadow(vP,n);
  vec3 wall=c*(amb(n)+uSunC*ndl);
  o=vec4(fogC(mix(wall,wc,win),vP),1.);return;}
 else if(m==11){c=vC*(.75+.5*vn(vP.xz*5.+vP.y*4.));float q=vn(vP.xz*7.+vP.y*3.)*.6+vn(vP.zy*9.)*.4;if(q<.36)discard;ro=.9;}
 else if(m==12){vec4 t=texture(uSign,vC.xy);c=t.rgb*.75;em=t.rgb*(.22+uDark*1.3);}
 else if(m==13){c=vI.rgb;ro=.85;}
 else if(m==14){vec2 q=vP.xz;vec2 g=abs(fract(q/.6)-.5);vec2 w=fwidth(q/.6);float l=smoothstep(.5-w.x-.02,.5,g.x)+smoothstep(.5-w.y-.02,.5,g.y);
  c=vec3(.36,.35,.335)*(.82+.3*h21(floor(q/.6)))*(1.-.3*min(l,1.)*clamp(1.-w.x*2.,0.,1.));c*=.8+.35*fbm(q*.4);
  vec2 aq=abs(q);float rn=min(aq.x,aq.y),fx=max(aq.x,aq.y);
  float tac=step(8.3,rn)*step(rn,8.9)*step(14.4,fx)*step(fx,18.6);float gd=step(11.6,rn)*step(rn,12.)*step(20.,fx);
  if(abs(n.y)>.5&&max(tac,gd)>.5){vec2 d=fract(q*6.)-.5;c=vec3(.72,.5,.05)*(.8+.35*smoothstep(.3,.15,length(d)));}
  if(rn<8.12&&n.y>.5)c=vec3(.5,.49,.47);ro=mix(.9,.3,uWet);sp=mix(.02,.05,uWet);rf=uWet*.55;c*=1.-.4*uWet;}
 else if(m==15){em=vC*(.6+uDark*3.);}
 else if(m>=16&&m<=18){int k=m-16;float on=k==0?uSig.x:k==1?uSig.y:uSig.z;c=vC*.12;em=vC*on*6.;ro=.25;rf=.3;}
 else if(m==19){c=vC;ro=.35;em=c*(.12+uDark*.5)*pow(max(dot(v,n),0.),2.);} // 反射材
 float nl=max(dot(n,uSun),0.),nv=max(dot(n,v),.02);float sh=nl>0.?shadow(vP,n):0.;
 vec3 F0=m==3?c:vec3(sp);float fr=pow(1.-nv,5.);
 if(m==11)nl=nl*.6+.25;
 vec3 col=c*(m==3?.35:1.)*(amb(n)+uSunC*nl*sh);
 col*=mix(.55,1.,smoothstep(0.,.9,vP.y+max(n.y,0.)*2.));
 col+=uSunC*nl*sh*ggx(n,v,ro)*(F0+.5*fr)*3.14*(uSh_()*1.);
 if(rf>0.){vec3 r=reflect(-v,n);vec3 e=env(r);e+=uSunC*sh*pow(max(dot(r,uSun),0.),900.)*18.*step(ro,.25);col+=e*(F0+(1.-F0)*fr*.85)*rf*(m==2?1.6:1.);}
 if(m<=13||m==19)col+=(c*.4+.05)*uSunC*pow(1.-nv,3.)*max(dot(-v,uSun),0.)*.35*sh;
 col+=em;o=vec4(fogC(col,vP),1.);}`.replace('*(uSh_()*1.)','');
const VGND=`#version 300 es
precision highp float;layout(location=0) in vec3 aP;uniform mat4 uVP;out vec3 vP;void main(){vP=aP;gl_Position=uVP*vec4(aP,1);}`;
const FGND=`#version 300 es
precision highp float;in vec3 vP;out vec4 o;${LIGHT}
uniform sampler2D uRef;uniform vec2 uRes;uniform vec4 uSt,uSel;uniform float uRain,uGame;
float bx(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x);}
void main(){
 vec2 p=vP.xz;float w=max(length(fwidth(p))*.6,.008);
 bool ns=abs(p.y)>abs(p.x);float d=ns?abs(p.y):abs(p.x);
 float i=ns?(p.y>0.?-p.x:p.x):(p.x>0.?p.y:-p.y);int arm=ns?(p.y>0.?2:0):(p.x>0.?1:3);
 float a=abs(i);
 float g=vn(p*38.),fb=fbm(p*.22);
 vec3 c=vec3(.070,.076,.085)*(.72+.42*fb)*(.75+.5*mix(.5,g,clamp(1.-w*12.,0.,1.)));
 float wt=bx(abs(a-4.5),.7,1.5,.35)*.16;c*=1.-wt; // タイヤ跡
 float pa=smoothstep(.62,.64,vn(floor(p/vec2(5.,7.))*3.1));c*=1.-.2*pa*step(20.,d);
 vec2 mh=p-vec2(4.4,-10.5);float mr=length(mh);c=mix(c,vec3(.13)*(0.6+.6*step(.5,fract(mh.x*6.))*step(.5,fract(mh.y*6.))),smoothstep(.36,.34,mr));
 mh=p-vec2(-26.,4.7);mr=length(mh);c=mix(c,vec3(.13)*(0.6+.6*step(.5,fract(mh.x*6.))),smoothstep(.36,.34,mr));
 float m=0.;
 if(d>14.){
  m=max(m,bx(d,14.6,18.4,w)*step(a,7.7)*smoothstep(-w,w,abs(fract(i/.95+.25)-.5)*.95-.235));
  if(d>20.){
   m=max(m,bx(a,1.14,1.28,w));m=max(m,bx(a,7.55,7.7,w));
   m=max(m,step(a,1.14)*smoothstep(-w,w,abs(fract((d+i)/1.6)-.5)*1.6-.55)*.9);
   float ds=(i>0.&&d<48.)?1.:smoothstep(-w,w,abs(fract(d/8.)-.5)*8.-2.2);
   m=max(m,bx(a,4.43,4.57,w)*ds);
   if(i>0.){m=max(m,bx(d,20.,20.45,w)*bx(i,1.3,7.6,w));
    float l=abs(abs(i-4.5)-1.6);m=max(m,bx(l,-1.,.09,w)*bx(d,28.,32.,w));m=max(m,bx(d,26.2,28.,w)*smoothstep(w,-w,l-(d-26.2)*.28));}
  }}
 float r=length(p);m=max(m,bx(r,1.55,1.75,w));
 float wear=smoothstep(.15,.6,vn(p*9.)*.6+vn(p*2.7)*.5);m*=.62+.38*wear;
 c=mix(c,vec3(.62,.62,.60),m*.92);
 if(d<14.&&r>1.75&&r<2.6){float z=step(.5,fract(atan(p.y,p.x)*3.183));c=mix(c,vec3(.6,.42,.04),z*.75*wear);}
 float pud=smoothstep(.50,.66,fbm(p*.13+3.))*uWet;
 c*=1.-.45*uWet;
 vec3 n=vec3(0,1,0);
 if(uRain>.01&&w<.12){vec2 q=p*2.2;vec2 id=floor(q);vec2 f=fract(q)-.5;float ph=fract(uTime*1.4+h21(id)*7.);float rr=length(f);float rg=sin((rr-ph*.5)*50.)*smoothstep(.09,.0,abs(rr-ph*.5))*(1.-ph);n.xz+=normalize(f+.001)*rg*.35*uRain*(.3+pud);}
 vec3 nn=normalize(n+vec3(g-.5,0,vn(p*31.+9.)-.5)*(.10*(1.-pud))*clamp(1.-w*9.,0.,1.));
 vec3 v=normalize(uCam-vP);float sh=shadow(vP,vec3(0,1,0));float nl=max(dot(nn,uSun),0.);
 vec3 col=c*(amb(nn)+uSunC*nl*sh);
 col+=uSunC*sh*nl*ggx(nn,v,mix(.75,.33,uWet))*mix(.08,.18,uWet);
 if(uWet>.02){vec2 uv=gl_FragCoord.xy/uRes;uv+=n.xz*.05+(vec2(g,vn(p*23.))-.5)*.012*(1.-pud*.7);
  float st=.012*(1.-pud*.8);vec3 rf=vec3(0);for(int k=0;k<6;k++){float t=(float(k)-1.)*st;rf+=texture(uRef,uv+vec2(0.,t*(1.+float(k)*.4))).rgb;}rf/=6.;
  float fr=.05+.95*pow(1.-max(v.y,0.),4.);col+=rf*clamp(fr*1.25+pud*.22+.10,0.,.95)*uWet*mix(.55,1.,pud);}
 // 誘導の光
 if(i>0.&&d>14.&&uGame>.01){float st=arm==0?uSt.x:arm==1?uSt.y:arm==2?uSt.z:uSt.w;float se=arm==0?uSel.x:arm==1?uSel.y:arm==2?uSel.z:uSel.w;
  vec3 gc=st>.5?vec3(.05,.95,.45):vec3(1.,.07,.05);float x=bx(i,1.3,7.6,.05);
  float line=exp(-abs(d-20.9)*(1.6))*x;col+=gc*line*(.35+se*.85)*uGame;
  if(st>.5){float ch=fract((d+abs(abs(i-4.5)-1.6)*1.2)/3.4+uTime*1.3);col+=gc*x*smoothstep(.34,.3,ch)*smoothstep(0.,.04,ch)*smoothstep(1.1,.9,abs(abs(i-4.5)-1.6))*exp(-(d-21.)*.05)*step(21.4,d)*(.12+.3*se)*uGame;}
 }
 o=vec4(fogC(col,vP),1.);}`;
const VQ=`#version 300 es
precision highp float;out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,.99999,1);}`;
const FSKY=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform mat4 uIVP;uniform float uCloud,uMir2;${LIGHT}
void main(){vec4 q=uIVP*vec4(u*2.-1.,1,1);vec3 d=normalize(q.xyz/q.w-(uMir2>.5?vec3(uCam.x,uCam.y,uCam.z):uCam));if(uMir2>.5)d.y=-d.y;
 vec3 c=mix(uHor,uZen,pow(max(d.y,0.),.5));float s=max(dot(d,uSun),0.);
 c+=uSunC*(pow(s,8.)*.10+pow(s,60.)*.3+smoothstep(.9994,.9997,s)*14.)*(1.-uCloud*.95);
 if(d.y>.01){vec2 p=d.xz/(d.y+.12)*1.4+uTime*.012;float f=fbm(p)+.25*fbm(p*3.);float k=smoothstep(.72-uCloud*.5,1.0-uCloud*.25,f);
  float l=fbm(p+uSun.xz*.25);vec3 cc=mix(uHor*1.05+uSunC*.16*(1.-uCloud),uZen*.55+uHor*.25,clamp((l-.3)*1.5+uCloud*.3,0.,1.));c=mix(c,cc,k*smoothstep(.01,.14,d.y)*.9);}
 o=vec4(c,1);}`;
const VPT=`#version 300 es
precision highp float;layout(location=0) in vec4 aP;layout(location=1) in vec4 aC;uniform mat4 uVP;uniform float uH;out vec4 c;void main(){gl_Position=uVP*vec4(aP.xyz,1);gl_PointSize=min(aP.w*uH/gl_Position.w,uH*.4);c=aC;}`;
const FPT=`#version 300 es
precision highp float;in vec4 c;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,r)*c.a;o=vec4(c.rgb*a,a*step(max(c.r,max(c.g,c.b)),1.5));}`;
const VRN=`#version 300 es
precision highp float;uniform mat4 uVP;uniform vec3 uCam;uniform float uTime;out float a;
float h(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float i=float(gl_VertexID/2);float e=float(gl_VertexID&1);vec3 b=vec3(h(i),h(i+.37),h(i+.71))*vec3(34.,18.,34.);
 b.y-=uTime*(20.+6.*h(i+.2));b.x-=uTime*2.;vec3 o=uCam-vec3(17.,9.,17.);vec3 p=o+mod(b-o,vec3(34.,18.,34.));p+=vec3(.06,.62,0.)*e;
 a=(1.-e*.8);gl_Position=uVP*vec4(p,1);}`;
const FRN=`#version 300 es
precision highp float;in float a;out vec4 o;uniform float uRain;uniform vec3 uHor;void main(){o=vec4(uHor*.8+.06,1.)*a*.30*uRain;}`;
const FBR=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform int md;
void main(){vec3 c=vec3(0);if(md==0){for(int x=0;x<2;x++)for(int y=0;y<2;y++)c+=min(texture(t,u+(vec2(x,y)*2.-1.)*px).rgb,vec3(12.));c*=.25;float l=max(c.r,max(c.g,c.b));c*=smoothstep(1.45,3.4,l);}
 else{vec2 d=md==1?vec2(px.x,0):vec2(0,px.y);c=texture(t,u).rgb*.2;for(int i=1;i<5;i++){float w=exp(-float(i*i)*.09)*.17;c+=(texture(t,u+d*float(i)*1.6).rgb+texture(t,u-d*float(i)*1.6).rgb)*w;}}
 o=vec4(c,1);}`;
const FCO=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D t,b,b2;uniform float uTime,uExp,uFlash,uRain;uniform vec3 uTint;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 q=u;vec3 c=texture(t,q).rgb+texture(b,u).rgb*.30+texture(b2,u).rgb*.24;
 c*=uExp*uTint;c=aces(c);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.35);
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);
 vec2 e=u-.5;c*=1.-dot(e,e)*.55;c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2))+uTime)*43758.5)-.5)*.018;
 c=mix(c,vec3(1.,.15,.1),uFlash*dot(e,e)*2.);o=vec4(c,1);}`;

class Mesh{ // 頂点バッファ
 constructor(){this.v=[];this.n=0}
 vert(p,n,c,m,t){this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m,t);this.n++}
 tri(a,b,c,na,nb,nc,col,m,t){this.vert(a,na,col,m,t);this.vert(b,nb,col,m,t);this.vert(c,nc,col,m,t)}
 quad(a,b,c,d,col,m=0,t=0,ns){const n=V.norm(V.cross(V.sub(b,a),V.sub(d,a)));ns=ns||[n,n,n,n];this.tri(a,b,c,ns[0],ns[1],ns[2],col,m,t);this.tri(a,c,d,ns[0],ns[2],ns[3],col,m,t)}
 box(x,y,z,w,h,d,col,m=0,t=0){const X=w/2,Y=h/2,Z=d/2,p=(a,b,c)=>[x+a*X,y+b*Y,z+c*Z];
  this.quad(p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1),col,m,t);this.quad(p(1,-1,-1),p(-1,-1,-1),p(-1,1,-1),p(1,1,-1),col,m,t);
  this.quad(p(1,-1,1),p(1,-1,-1),p(1,1,-1),p(1,1,1),col,m,t);this.quad(p(-1,-1,-1),p(-1,-1,1),p(-1,1,1),p(-1,1,-1),col,m,t);
  this.quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),col,m,t);this.quad(p(-1,-1,-1),p(1,-1,-1),p(1,-1,1),p(-1,-1,1),col,m,t);return this}
 // rings: 同じ点数の輪の列。f(i,j)で[色,材質]を返せる
 loft(R,f,t=0,cap=3){const N=R[0].length,H=R.length,g=typeof f=='function'?f:()=>f;
  const nn=R.map((r,i)=>r.map((p,j)=>{const a=R[Math.max(0,i-1)][j],b=R[Math.min(H-1,i+1)][j],c=r[(j+N-1)%N],d=r[(j+1)%N];return V.norm(V.cross(V.sub(d,c),V.sub(b,a)))}));
  let ce=[0,0,0];R.forEach(r=>r.forEach(p=>ce=V.add(ce,p)));ce=V.mul(ce,1/(N*H));let s=0;R.forEach((r,i)=>r.forEach((p,j)=>s+=V.dot(nn[i][j],V.sub(p,ce))));const fl=s<0;if(fl)nn.forEach(r=>r.forEach((n,j)=>r[j]=V.mul(n,-1)));
  for(let i=0;i<H-1;i++)for(let j=0;j<N;j++){const k=(j+1)%N,[c,m]=g(i,j);const q=[[i,j],[i,k],[i+1,k],[i+1,j]];if(fl)q.reverse();this.quad(...q.map(a=>R[a[0]][a[1]]),c,m,t,q.map(a=>nn[a[0]][a[1]]))}
  const cp=(i,dir)=>{let o=[0,0,0];R[i].forEach(p=>o=V.add(o,p));o=V.mul(o,1/N);const ref=R[i==0?Math.min(1,H-1):H-2];let q=[0,0,0];ref.forEach(p=>q=V.add(q,p));q=V.mul(q,1/N);const n=V.norm(V.sub(o,q)),[c,m]=g(i==0?-1:H-1,0);
   for(let j=0;j<N;j++)this.tri(o,R[i][j],R[i][(j+1)%N],n,n,n,c,m,t)};
  if(cap&1)cp(0);if(cap&2)cp(H-1);return this}
 cyl(a,b,r0,r1,n,col,m=0,t=0){const d=V.norm(V.sub(b,a)),u=V.norm(V.cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),w=V.cross(d,u);
  const ring=(c,r)=>Array.from({length:n},(_,i)=>{const k=i/n*6.28318;return V.add(c,V.add(V.mul(u,Math.cos(k)*r),V.mul(w,Math.sin(k)*r)))});return this.loft([ring(a,r0),ring(b,r1)],[col,m],t)}
 ball(c,r,col,m=0,t=0,nu=12,nv=8){r=typeof r=='number'?[r,r,r]:r;const R=[];for(let i=0;i<=nv;i++){const a=(i/nv)*Math.PI*.998+.003;R.push(Array.from({length:nu},(_,j)=>{const k=j/nu*6.28318;return[c[0]+Math.sin(a)*Math.cos(k)*r[0],c[1]-Math.cos(a)*r[1],c[2]+Math.sin(a)*Math.sin(k)*r[2]]}))}return this.loft(R,typeof col=='function'?col:[col,m],t,0)}
}
const supR=(n,a,b,e,f)=>Array.from({length:n},(_,i)=>{const k=(i+.5)/n*6.28318,c=Math.cos(k),s=Math.sin(k);return f(Math.sign(c)*Math.abs(c)**(2/e)*a,Math.sign(s)*Math.abs(s)**(2/e)*b)});

class Engine{
 constructor(cv){
  const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('no webgl2');this.cv=cv;
  this.hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');gl.getExtension('OES_texture_float_linear');
  const P=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
   gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw Error(gl.getProgramInfoLog(p));const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace('[0]','');u[k]=[gl.getUniformLocation(p,a.name),a.type]}return{p,u}};
  const B=s=>s.replace('300 es\n','300 es\n#define BONES\n'),FD='#version 300 es\nprecision mediump float;void main(){}';
  this.pm=P(VSH,FMAIN);this.pb=P(B(VSH),FMAIN);this.dm=P(VSH,FD);this.db=P(B(VSH),FD);this.pg=P(VGND,FGND);this.ps=P(VQ,FSKY);this.pp=P(VPT,FPT);this.pr=P(VRN,FRN);this.pbr=P(VQ,FBR);this.pc=P(VQ,FCO);
  this.ms=[];this.e0=gl.createVertexArray();
  const S=2048;this.sh=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.sh);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,S,S);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  this.shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.sh,0);gl.drawBuffers([gl.NONE]);
  const g=new Float32Array([-420,0,420, 420,0,420, 420,0,-420, -420,0,420, 420,0,-420, -420,0,-420]);this.gv=gl.createVertexArray();gl.bindVertexArray(this.gv);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,g,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  this.pv=gl.createVertexArray();gl.bindVertexArray(this.pv);this.pbuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.pbuf);gl.bufferData(gl.ARRAY_BUFFER,1500*32,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16);gl.bindVertexArray(null);
  this.pd=new Float32Array(1500*8);
 }
 add(mesh,max=1,o={}){const gl=this.gl,m={n:mesh.n,cnt:0,max,d:new Float32Array(max*16),noShadow:o.noShadow,bones:o.bones,still:o.still};m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.v),gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,3,24],[3,2,36]].forEach(([l,s,f])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,44,f)});
  m.ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferData(gl.ARRAY_BUFFER,m.d.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<4;i++){gl.enableVertexAttribArray(4+i);gl.vertexAttribPointer(4+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(4+i,1)}gl.bindVertexArray(null);mesh.v=null;this.ms.push(m);return m}
 put(m,x,y,z,yaw=0,pitch=0,roll=0,sc=1,ph=0,r=1,g=1,b=1,amp=0,d0=0,d1=0,d2=0,d3=0){if(m.cnt>=m.max)return;m.d.set([x,y,z,yaw,pitch,roll,sc,ph,r,g,b,amp,d0,d1,d2,d3],m.cnt++*16)}
 signTex(cv){const gl=this.gl;this.st=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.st);gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
 size(w,h){const gl=this.gl;if(this.w==w&&this.h==h)return;this.w=w;this.h=h;this.cv.width=w;this.cv.height=h;(this.tr||[]).forEach(f=>f());this.tr=[];
  const IF=this.hdr?gl.RGBA16F:gl.RGBA8,rt=(w,h,dep)=>{const t=gl.createTexture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,IF,w,h);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);let r;if(dep){r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,r)}this.tr.push(()=>{gl.deleteTexture(t);gl.deleteFramebuffer(f);r&&gl.deleteRenderbuffer(r)});return{t,f,w,h}};
  const F=(n,d)=>Math.max(4,Math.round(n/d));this.main=rt(w,h,true);this.ref=rt(F(w,2),F(h,2),true);this.b1=rt(F(w,4),F(h,4));this.b1b=rt(F(w,4),F(h,4));this.b2=rt(F(w,12),F(h,12));this.b2b=rt(F(w,12),F(h,12));
  this.ma=null;const sm=Math.min(4,gl.getInternalformatParameter(gl.RENDERBUFFER,IF,gl.SAMPLES)[0]||0);if(sm>1&&!this.noMS){const f=gl.createFramebuffer(),a=gl.createRenderbuffer(),d=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.bindRenderbuffer(gl.RENDERBUFFER,a);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,IF,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,a);gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,sm,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)==gl.FRAMEBUFFER_COMPLETE)this.ma=f;this.tr.push(()=>{gl.deleteFramebuffer(f);gl.deleteRenderbuffer(a);gl.deleteRenderbuffer(d)})}}
 use(p,U){const gl=this.gl;gl.useProgram(p.p);for(const k in p.u){let v=U[k];if(v===undefined)continue;const[l,t]=p.u[k];if(t==gl.FLOAT)gl.uniform1f(l,v);else if(t==gl.FLOAT_VEC2)gl.uniform2fv(l,v);else if(t==gl.FLOAT_VEC3)gl.uniform3fv(l,v);else if(t==gl.FLOAT_VEC4)gl.uniform4fv(l,v);else if(t==gl.FLOAT_MAT4)gl.uniformMatrix4fv(l,false,v);else gl.uniform1i(l,v)}}
 objs(U,dep,skip){const gl=this.gl;for(const bn of[0,1]){let any=0;for(const m of this.ms)if(!!m.bones==!!bn&&m.cnt&&!(dep&&m.noShadow)&&!(skip&&m.skipRef)){if(!any){this.use(dep?(bn?this.db:this.dm):(bn?this.pb:this.pm),U);any=1}gl.bindVertexArray(m.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,m.cnt)}}}
 frame(S){const gl=this.gl,W=this.w,H=this.h;for(const m of this.ms)if(m.cnt&&!(m.still&&m.up)){gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferSubData(gl.ARRAY_BUFFER,0,m.d,0,m.cnt*16);m.up=1}
  const pr=M4.persp(S.fov,W/H,.3,700),vw=M4.look(S.eye,S.at),vp=M4.mul(pr,vw);this.vp=vp;
  const lv=M4.look(V.mul(S.sun,130),[0,0,0]),lm=M4.mul(M4.ortho(48,1,260),lv);
  const U={uSun:S.sun,uSunC:S.sunC,uZen:S.zen,uHor:S.hor,uCam:S.eye,uTime:S.t,uTime2:S.t,uWet:S.wet,uDark:S.dark,uFog:S.fog,uLM:lm,uShOn:1,uSh:0,uRef:1,uSign:2,uSig:S.sig,uBn:S.bones,uRain:S.rain,uSt:S.st,uSel:S.sel,uGame:S.game,uRes:[W,H],uCloud:S.cloud,uMir:0,uMir2:0};
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);this.objs({...U,uVP:lm},true);gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.st);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.sh);
  const ivp=M4.inv(vp),sky=u=>{gl.bindVertexArray(this.e0);this.use(this.ps,{...u,uIVP:ivp});gl.drawArrays(gl.TRIANGLES,0,3)};
  if(S.wet>.02){gl.bindFramebuffer(gl.FRAMEBUFFER,this.ref.f);gl.viewport(0,0,this.ref.w,this.ref.h);gl.clear(gl.DEPTH_BUFFER_BIT);const R={...U,uVP:vp,uMir:1,uMir2:1};this.objs(R,false,1);sky(R)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,this.ma||this.main.f);gl.viewport(0,0,W,H);gl.clear(gl.DEPTH_BUFFER_BIT);U.uVP=vp;
  this.objs(U,false);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.ref.t);gl.bindVertexArray(this.gv);this.use(this.pg,U);gl.drawArrays(gl.TRIANGLES,0,6);sky(U);
  gl.enable(gl.BLEND);gl.depthMask(false);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  if(S.np){gl.bindBuffer(gl.ARRAY_BUFFER,this.pbuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.pd,0,S.np*8);gl.bindVertexArray(this.pv);this.use(this.pp,{uVP:vp,uH:H});gl.drawArrays(gl.POINTS,0,S.np)}
  if(S.rain>.01){gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(this.e0);this.use(this.pr,U);gl.drawArrays(gl.LINES,0,2*Math.round(2600*S.rain))}
  gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  if(this.ma){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.ma);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.main.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST)}
  gl.bindVertexArray(this.e0);gl.activeTexture(gl.TEXTURE0);
  const bl=(s,d,md)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,d.f);gl.viewport(0,0,d.w,d.h);gl.bindTexture(gl.TEXTURE_2D,s.t);this.use(this.pbr,{t:0,px:[1/s.w,1/s.h],md});gl.drawArrays(gl.TRIANGLES,0,3)};
  bl(this.main,this.b1,0);bl(this.b1,this.b1b,1);bl(this.b1b,this.b1,2);bl(this.b1,this.b2b,1);bl(this.b2b,this.b2,2);bl(this.b2,this.b2b,1);bl(this.b2b,this.b2,2);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.bindTexture(gl.TEXTURE_2D,this.main.t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.b1.t);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,this.b2.t);
  this.use(this.pc,{t:0,b:1,b2:2,uTime:S.t%9,uExp:S.exp,uFlash:S.flash,uTint:S.tint,uRain:S.rain});gl.drawArrays(gl.TRIANGLES,0,3);
 }
 proj(p){const m=this.vp;if(!m)return null;const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];if(w<.5)return null;return[(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w*.5+.5,.5-(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w*.5,w]}
}
