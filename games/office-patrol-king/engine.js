'use strict';
// ===== 数学 =====
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
 mad:(a,b,s)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.hypot(a[0],a[1],a[2]),
 norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],
 dist:(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])};
const clamp=(x,a,b)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),sst=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const rdir=()=>{const z=rnd(-1,1),a=rnd(6.283),r=Math.sqrt(1-z*z);return[r*Math.cos(a),z,r*Math.sin(a)]};
const m4={mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 basis(x,y,z,p,s=1){return new Float32Array([x[0]*s,x[1]*s,x[2]*s,0,y[0]*s,y[1]*s,y[2]*s,0,z[0]*s,z[1]*s,z[2]*s,0,p[0],p[1],p[2],1])},
 id:()=>m4.basis([1,0,0],[0,1,0],[0,0,1],[0,0,0]),
 look(e,t,u=[0,1,0]){const z=V.norm(V.sub(e,t)),x=V.norm(V.cross(u,z)),y=V.cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1])},
 persp(f,a,n,r){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0])},
 ortho(w,h,n,f){return new Float32Array([1/w,0,0,0,0,1/h,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])},
 // 前方ベクトルと傾きから姿勢行列（+z前, +y上）
 face(p,f,roll=0,s=1){let x=V.norm(V.cross([0,1,0],f)),y=V.cross(f,x);if(roll){const c=Math.cos(roll),n=Math.sin(roll);const x2=V.add(V.mul(x,c),V.mul(y,n));y=V.sub(V.mul(y,c),V.mul(x,n));x=x2}return m4.basis(x,y,f,p,s)},
 pt(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]},
 dir(m,p){return[m[0]*p[0]+m[4]*p[1]+m[8]*p[2],m[1]*p[0]+m[5]*p[1]+m[9]*p[2],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]]},
 rot(ax,a,p=[0,0,0]){const c=Math.cos(a),s=Math.sin(a);return ax=='x'?m4.basis([1,0,0],[0,c,s],[0,-s,c],p):ax=='y'?m4.basis([c,0,-s],[0,1,0],[s,0,c],p):m4.basis([c,s,0],[-s,c,0],[0,0,1],p)}};

// ===== メッシュ生成 =====  頂点: 位置3 法線3 色3 材質1
// 材質: 0塗り 1木目 3カーペット 4壁 5発光 6光沢 8天井 10窓 12色替え 13発光色替え 14光沢色替え 20顔 21画面 22カード
const hex=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255].map(v=>Math.pow(v/255,2.2))};
class Mesh{
 constructor(){this.v=[];this.x=null;this.boxes=[];this.solid=true}
 vt(p,n,c,m){if(this.x){p=m4.pt(this.x,p);n=V.norm(m4.dir(this.x,n))}this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],m)}
 quad(a,b,c,d,n,col,m){for(const p of[a,b,c,a,c,d])this.vt(p,n,col,m)}
 cb(a,b){if(this.solid)this.boxes.push([...a,...b])}
 box(x0,y0,z0,x1,y1,z1,c,m=0,bev){ // 角を丸めた箱
  c=typeof c=='string'?hex(c):c;const h=[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],o=[x0+h[0],y0+h[1],z0+h[2]];bev=Math.min(bev??.012,h[0]*.9,h[1]*.9,h[2]*.9);this.cb([x0,y0,z0],[x1,y1,z1]);
  const F=(ax,s)=>{const u=(ax+1)%3,w=(ax+2)%3,P=(i,j)=>{const p=[0,0,0];p[ax]=s*h[ax];p[u]=[-h[u],-h[u]+bev,h[u]-bev,h[u]][i];p[w]=[-h[w],-h[w]+bev,h[w]-bev,h[w]][j];const q=p.map((v,k)=>clamp(v,-h[k]+bev,h[k]-bev)),d=V.norm(V.sub(p,q));return[V.add(o,V.mad(q,d,bev)),d]};
   for(let i=0;i<3;i++)for(let j=0;j<3;j++){const a=P(i,j),b=P(i+1,j),e=P(i+1,j+1),f=P(i,j+1);for(const k of[a,b,e,a,e,f])this.vt(k[0],k[1],c,m)}};
  for(let a=0;a<3;a++){F(a,1);F(a,-1)}return this}
 ell(cx,cy,cz,rx,ry,rz,c,m=0,n=14,cut=1){ // 楕円体
  c=typeof c=='string'?hex(c):c;this.cb([cx-rx*.8,cy-ry*.8,cz-rz*.8],[cx+rx*.8,cy+ry*.8,cz+rz*.8]);const k=Math.max(4,n>>1),P=(i,j)=>{const a=i/n*6.28318,b=j/k*Math.PI*cut,d=[Math.sin(b)*Math.cos(a),Math.cos(b),Math.sin(b)*Math.sin(a)];return[[cx+d[0]*rx,cy+d[1]*ry,cz+d[2]*rz],V.norm([d[0]/rx,d[1]/ry,d[2]/rz])]};
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=P(i,j),b=P(i+1,j),e=P(i+1,j+1),f=P(i,j+1);for(const q of[a,b,e,a,e,f])this.vt(q[0],q[1],c,m)}return this}
 lathe(cx,cy,cz,pr,c,m=0,n=20,cap=true){ // 回転体 pr=[[半径,高さ],...] 
  c=typeof c=='string'?hex(c):c;let R=0,lo=1e9,hi=-1e9;for(const[r,y]of pr){R=Math.max(R,r);lo=Math.min(lo,y);hi=Math.max(hi,y)}this.cb([cx-R*.8,cy+lo,cz-R*.8],[cx+R*.8,cy+hi,cz+R*.8]);
  for(let j=0;j<pr.length-1;j++){const[r0,y0]=pr[j],[r1,y1]=pr[j+1],l=Math.hypot(r1-r0,y1-y0)||1,nr=(y1-y0)/l,ny=-(r1-r0)/l;
   for(let i=0;i<n;i++){const a=i/n*6.28318,b=(i+1)/n*6.28318,q=(r,y,t)=>[[cx+r*Math.cos(t),cy+y,cz+r*Math.sin(t)],[nr*Math.cos(t),ny,nr*Math.sin(t)]];const A=q(r0,y0,a),B=q(r0,y0,b),C=q(r1,y1,b),D=q(r1,y1,a);for(const k of[A,B,C,A,C,D])this.vt(k[0],k[1],c,m)}}
  if(cap)for(const[e,s]of[[pr[0],-1],[pr[pr.length-1],1]])if(e[0]>.01)for(let i=0;i<n;i++){const a=i/n*6.28318,b=(i+1)/n*6.28318;for(const p of[[cx,cy+e[1],cz],[cx+e[0]*Math.cos(a),cy+e[1],cz+e[0]*Math.sin(a)],[cx+e[0]*Math.cos(b),cy+e[1],cz+e[0]*Math.sin(b)]])this.vt(p,[0,s,0],c,m)}return this}
 limb(a,b,r,c,m=0,r2=r,n=6){ // 棒
  c=typeof c=='string'?hex(c):c;const d=V.norm(V.sub(b,a)),x=V.norm(V.cross(Math.abs(d[1])>.9?[1,0,0]:[0,1,0],d)),y=V.cross(d,x);
  for(let i=0;i<n;i++){const q=(p,R,t)=>{const k=V.add(V.mul(x,Math.cos(t)),V.mul(y,Math.sin(t)));return[V.mad(p,k,R),k]};const s=i/n*6.28318,t=(i+1)/n*6.28318,A=q(a,r,s),B=q(a,r,t),C=q(b,r2,t),D=q(b,r2,s);for(const k of[A,B,C,A,C,D])this.vt(k[0],k[1],c,m)}return this}
 torus(cx,cy,cz,R,r,c,m=0,n=28,k=6){c=hex(c);const P=(i,j)=>{const a=i/n*6.28318,b=j/k*6.28318,e=[Math.cos(a),Math.sin(a),0],d=[e[0]*Math.cos(b),e[1]*Math.cos(b),Math.sin(b)];return[[cx+e[0]*R+d[0]*r,cy+e[1]*R+d[1]*r,cz+d[2]*r],d]};
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){const a=P(i,j),b=P(i+1,j),e=P(i+1,j+1),f=P(i,j+1);for(const q of[a,b,e,a,e,f])this.vt(q[0],q[1],c,m)}return this}
 plate(pts,ax,o,t,c,m=0){ // 多角形の板 ax=厚み方向の軸
  c=hex(c);const u=(ax+1)%3,w=(ax+2)%3,P=(p,s)=>{const q=[0,0,0];q[u]=p[0];q[w]=p[1];q[ax]=o+s*t;return q};for(const s of[1,-1]){const n=[0,0,0];n[ax]=s;for(let i=1;i<pts.length-1;i++)for(const p of[pts[0],pts[i],pts[i+1]])this.vt(P(p,s),n,c,m)}
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],n=[0,0,0];n[u]=b[1]-a[1];n[w]=a[0]-b[0];this.quad(P(a,-1),P(b,-1),P(b,1),P(a,1),V.norm(n),c,m)}return this}
 loft(sec,colf,m=6,n=14){ // 断面をつなぐ胴体 sec=[z,幅,高,y]
  const P=(j,i)=>{const s=sec[j],a=i/n*6.28318,p=sec[Math.max(0,j-1)],q=sec[Math.min(sec.length-1,j+1)],sl=-(q[1]-p[1])/((q[0]-p[0])||1);return[[Math.cos(a)*s[1],s[3]+Math.sin(a)*s[2],s[0]],V.norm([Math.cos(a)/Math.max(s[1],.05)*s[2],Math.sin(a),sl])]};
  for(let j=0;j<sec.length-1;j++)for(let i=0;i<n;i++){const c=hex(colf(j,i)),a=P(j,i),b=P(j,i+1),e=P(j+1,i+1),f=P(j+1,i);for(const q of[a,b,e,a,e,f])this.vt(q[0],q[1],c,m)}return this}
}

// ===== 描画（すべてインスタンス描画） =====
const R={G:[]};
R.init=function(cv){
 const gl=R.gl=cv.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)return false;
 const vs=sh=>`#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aC;layout(location=3)in float aM;
layout(location=4)in vec4 r0;layout(location=5)in vec4 r1;layout(location=6)in vec4 r2;layout(location=7)in vec4 iC;layout(location=8)in float iX;
uniform mat4 uVP;out vec3 vP,vN,vC,vL,vT;flat out float vM,vX,vF;
void main(){vec4 p=vec4(aP,1);vP=vec3(dot(r0,p),dot(r1,p),dot(r2,p));vN=normalize(vec3(dot(r0.xyz,aN),dot(r1.xyz,aN),dot(r2.xyz,aN))+1e-6);vL=aP;vC=aC;vT=iC.rgb;vF=iC.a;vM=aM;vX=iX;gl_Position=uVP*vec4(vP,1);}`;
 const fs=`#version 300 es
precision highp float;in vec3 vP,vN,vC,vL,vT;flat in float vM,vX,vF;out vec4 o;
uniform vec3 uCam,uSun,uKey,uUp,uDn,uPL,uPC,uRoom;uniform float uT,uWin,uPan;uniform mat4 uSM;uniform highp sampler2DShadow uSh;uniform sampler2D uA;
float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 tone(vec3 c){c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec4 at(vec2 q){q=clamp(q,.012,.988);float x=mod(vX,8.),y=floor(vX/8.);vec4 t=texture(uA,(vec2(x,y)+vec2(q.x,1.-q.y))/8.);if(t.a>.01)t.rgb/=t.a;t.rgb=pow(t.rgb,vec3(2.2));return t;}
vec3 city(vec3 p){vec3 d=normalize(p-uCam);vec2 q=vec2(d.x/max(abs(d.z),.05),d.y/max(abs(d.z),.05));bool nt=uWin>1.5;vec3 c=nt?mix(vec3(.05,.06,.16),vec3(.01,.015,.05),clamp(q.y,0.,1.)):mix(vec3(.75,.9,1.05),vec3(.2,.45,.95),clamp(q.y*1.3+.1,0.,1.));
 if(!nt)c=mix(c,vec3(1.1),smoothstep(.55,.8,ns(vec3(q*vec2(2.,5.)+uT*.01,2.))));
 for(int i=0;i<3;i++){float f=float(i),w=.17-.04*f;float id=floor((q.x+f*.37)/w),r=h1(vec3(id,f,4.));float tp=-.07+r*r*.3-f*.09;if(q.y<tp){vec2 g=vec2(fract((q.x+f*.37)/w)*8.,q.y*70.);float win=step(.3,fract(g.x))*step(.35,fract(g.y));float on=step(.55,h1(vec3(floor(g),id+f)));c=nt?mix(vec3(.02,.025,.05),vec3(1.5,1.1,.55),win*on*.8):mix(mix(vec3(.5,.6,.72),vec3(.26,.33,.44),f*.5)*(.75+.5*r),vec3(.72,.85,.95),win*.35);}}return c;}
void main(){int m=int(vM+.5);vec3 n=normalize(vN),v=normalize(uCam-vP),c=vC;if(dot(n,v)<0.)n=-n;float sp=0.,gs=30.,em=0.;
if(m==5){o=vec4(tone(c*1.7),1);return;}if(m==13){o=vec4(tone(vT*1.7),1);return;}
if(m==10){o=vec4(tone(city(vP)*1.1),1);return;}
if(m==12)c=vT;if(m==14){c=vT;sp=.6;}if(m==6)sp=.6;
if(m==1){float g=ns(vec3(vL.x*3.,vL.y*30.,vL.z*30.)+ns(vL*4.)*2.);c*=.8+.32*g;sp=.18;}
if(m==3){vec2 q=vP.xz/.6,i=floor(q),e=fract(q);float k=mod(i.x+i.y,2.);float s=k<.5?vP.x:vP.z;c*=.88+.12*k+.09*(h1(vec3(i,1.))-.5);c*=.94+.1*sin(s*190.)*exp(-length(uCam-vP)*.7);c*=.92+.16*ns(vP*40.)*exp(-length(uCam-vP)*.25)+.02;if(min(min(e.x,1.-e.x),min(e.y,1.-e.y))<.008)c*=.8;}
if(m==4){c*=.97+.05*ns(vP*3.);if(vP.y<.1&&abs(n.y)<.5)c=vec3(.12,.11,.11);}
if(m==8){vec2 q=vP.xz/.6,e=fract(q),i=floor(q);c*=min(min(e.x,1.-e.x),min(e.y,1.-e.y))<.02?.6:1.;if(mod(i.x,4.)<1.&&mod(i.y,3.)<2.){vec2 z=vec2(e.x,(mod(i.y,3.)+e.y)*.5);if(min(z.x,1.-z.x)>.06&&min(z.y,1.-z.y)>.03){o=vec4(tone(vec3(2.6,2.6,2.4)*uPan*(h1(vec3(i.x,floor(i.y/3.),3.))<uPan*.75+.3?1.:.12)),1);return;}}}
if(m==20){c=vT*(vC.r);float bl=smoothstep(.055,.02,length((abs(vL.xy-vec2(0,-.045))-vec2(.075,0.))));if(vL.z>.0){c=mix(c,c*vec3(1.12,.72,.66),bl*.55);vec4 t=at(vec2(vL.x/.25+.5,vL.y/.30+.5));c=mix(c,t.rgb,t.a);}sp=.1;gs=14.;}
if(m==21){vec4 t=at(vL.xy+.5);o=vec4(tone(t.rgb*1.25*(.96+.04*sin(vL.y*400.))),1);return;}
if(m==22){vec4 t=at(vL.xy+.5);if(t.a<.4)discard;c=t.rgb;}
vec4 s=uSM*vec4(vP+n*.02,1);vec3 q=s.xyz*.5+.5;float sh=0.;for(int i=0;i<4;i++)sh+=texture(uSh,q+vec3(vec2(float(i&1)-.5,float(i>>1)-.5)/1100.,-.0009));sh*=.25;if(q.z>1.)sh=1.;
float ao=mix(.55,1.,smoothstep(-.05,.75,vP.y+abs(n.y)*.25));ao*=.8+.2*sh;vec3 wd=min(vP+uRoom*vec3(.5,0,.5),uRoom*vec3(.5,1,.5)-vP);ao*=.75+.25*smoothstep(0.,.5,min(min(wd.x,wd.z)+abs(n.y)*.0,1.)+.12);
vec3 col=c*mix(uDn,uUp,n.y*.5+.5)*ao;col+=c*uKey*max(dot(n,uSun),0.)*sh;col+=c*uKey*.22*max(dot(n,normalize(vec3(uCam-vP)+vec3(0,.6,0))),0.);
vec3 pl=uPL-vP;float pd=dot(pl,pl);col+=c*uPC*(max(dot(n,normalize(pl)),0.)*.8+.2)*(.35/(pd+.12));
vec3 h=normalize(v+uSun);col+=uKey*sp*pow(max(dot(n,h),0.),gs)*sh*.7;float fr=pow(1.-max(dot(n,v),0.),3.);col+=uUp*fr*(.1+sp*.3);
col=mix(col,vec3(2.2),vF);o=vec4(tone(col),1);}`;
 const sf=`#version 300 es
precision mediump float;void main(){}`;
 const pv=`#version 300 es
precision highp float;layout(location=0)in vec2 q;layout(location=1)in vec4 a;layout(location=2)in vec4 c;layout(location=3)in vec4 e;uniform mat4 uVP;uniform vec3 uX,uY;out vec2 uv;out vec4 vc;flat out float ad,cl;
void main(){float s=sin(e.y),k=cos(e.y);vec2 r=vec2(q.x*k-q.y*s,q.x*s+q.y*k)*a.w*vec2(1.,e.w);uv=q*.5+.5;vc=c;cl=e.x;ad=e.z;gl_Position=uVP*vec4(a.xyz+uX*r.x+uY*r.y,1);}`,
 pf=`#version 300 es
precision highp float;in vec2 uv;in vec4 vc;flat in float ad,cl;uniform sampler2D uA;out vec4 o;void main(){vec4 t=texture(uA,(vec2(mod(cl,8.),floor(cl/8.))+clamp(vec2(uv.x,1.-uv.y),.012,.988))/8.);float a=t.a*vc.a;if(a<.01)discard;o=vec4(t.rgb*vc.rgb*vc.a,ad>.5?0.:a);}`;
 const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k)}return{p,u}};
 R.main=prog(vs(),fs);R.shad=prog(vs(),sf);R.part=prog(pv,pf);
 R.SS=2048;R.sTex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,R.sTex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,R.SS,R.SS);for(const[k,v]of[[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 R.sFb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,R.sFb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,R.sTex,0);gl.drawBuffers([gl.NONE]);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
 R.sun=V.norm([.34,1,.26]);R.aT=gl.createTexture();
 R.pMax=1500;R.pD=new Float32Array(R.pMax*12);R.pN=0;R.pV=gl.createVertexArray();gl.bindVertexArray(R.pV);const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 R.pB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,R.pB);gl.bufferData(gl.ARRAY_BUFFER,R.pD.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i+1);gl.vertexAttribPointer(i+1,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(i+1,1)}gl.bindVertexArray(null);gl.enable(gl.DEPTH_TEST);return true};
R.atlas=function(cv){const gl=R.gl;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,R.aT);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LOD,4)};
const STR=17;
R.geo=function(mesh,max,noShadow){const gl=R.gl,g={a:gl.createVertexArray(),n:mesh.v.length/10,d:new Float32Array(max*STR),c:0,s:0,max,noShadow};gl.bindVertexArray(g.a);const b=g.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.v),gl.STATIC_DRAW);[3,3,3,1].reduce((o,n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o*4);return o+n},0);
 g.b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,g.b);gl.bufferData(gl.ARRAY_BUFFER,g.d.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<5;i++){gl.enableVertexAttribArray(i+4);gl.vertexAttribPointer(i+4,i<4?4:1,gl.FLOAT,false,STR*4,i*16);gl.vertexAttribDivisor(i+4,1)}gl.bindVertexArray(null);R.G.push(g);return g};
R.remesh=(g,mesh)=>{const gl=R.gl;gl.bindBuffer(gl.ARRAY_BUFFER,g.vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh.v),gl.STATIC_DRAW);g.n=mesh.v.length/10};
const WHT=[1,1,1];
R.put=(g,m,c=WHT,x=0,fl=0)=>{if(g.c>=g.max)return;const d=g.d,o=g.c++*STR;d[o]=m[0];d[o+1]=m[4];d[o+2]=m[8];d[o+3]=m[12];d[o+4]=m[1];d[o+5]=m[5];d[o+6]=m[9];d[o+7]=m[13];d[o+8]=m[2];d[o+9]=m[6];d[o+10]=m[10];d[o+11]=m[14];d[o+12]=c[0];d[o+13]=c[1];d[o+14]=c[2];d[o+15]=fl;d[o+16]=x};
R.spr=(p,s,c,a,cell,rot=0,add=0,asp=1)=>{if(R.pN>=R.pMax)return;const d=R.pD,o=R.pN++*12;d[o]=p[0];d[o+1]=p[1];d[o+2]=p[2];d[o+3]=s;d[o+4]=c[0];d[o+5]=c[1];d[o+6]=c[2];d[o+7]=a;d[o+8]=cell;d[o+9]=rot;d[o+10]=add;d[o+11]=asp};
R.freeze=()=>{const gl=R.gl;for(const g of R.G){g.s=g.c;gl.bindBuffer(gl.ARRAY_BUFFER,g.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,g.d,0,g.c*STR)}};
R.begin=()=>{for(const g of R.G)g.c=g.s;R.pN=0};
R.upload=()=>{const gl=R.gl;for(const g of R.G)if(g.c>g.s){gl.bindBuffer(gl.ARRAY_BUFFER,g.b);gl.bufferSubData(gl.ARRAY_BUFFER,g.s*STR*4,g.d,g.s*STR,(g.c-g.s)*STR)}gl.bindBuffer(gl.ARRAY_BUFFER,R.pB);if(R.pN)gl.bufferSubData(gl.ARRAY_BUFFER,0,R.pD,0,R.pN*12)};
R.shadow=()=>{const gl=R.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,R.sFb);gl.viewport(0,0,R.SS,R.SS);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(R.shad.p);gl.uniformMatrix4fv(R.shad.u.uVP,false,R.SM);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2);for(const g of R.G)if(g.c&&!g.noShadow){gl.bindVertexArray(g.a);gl.drawArraysInstanced(gl.TRIANGLES,0,g.n,g.c)}gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null)};
R.draw=function(rect,VP,cam,cx,cy,E){const gl=R.gl;gl.viewport(...rect);gl.scissor(...rect);gl.enable(gl.SCISSOR_TEST);gl.clearColor(.1,.1,.12,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,R.sTex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,R.aT);
 const u=R.main.u;gl.useProgram(R.main.p);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uSM,false,R.SM);gl.uniform3fv(u.uCam,cam);gl.uniform3fv(u.uSun,R.sun);for(const k of['uKey','uUp','uDn','uPL','uPC','uRoom'])gl.uniform3fv(u[k],E[k]);gl.uniform1f(u.uT,E.t%1000);gl.uniform1f(u.uWin,E.uWin);gl.uniform1f(u.uPan,E.uPan);gl.uniform1i(u.uSh,0);gl.uniform1i(u.uA,1);
 for(const g of R.G)if(g.c){gl.bindVertexArray(g.a);gl.drawArraysInstanced(gl.TRIANGLES,0,g.n,g.c)}
 if(R.pN){const w=R.part.u;gl.useProgram(R.part.p);gl.uniformMatrix4fv(w.uVP,false,VP);gl.uniform3fv(w.uX,cx);gl.uniform3fv(w.uY,cy);gl.uniform1i(w.uA,1);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.bindVertexArray(R.pV);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,R.pN);gl.depthMask(true);gl.disable(gl.BLEND)}
 gl.bindVertexArray(null);gl.disable(gl.SCISSOR_TEST)};
