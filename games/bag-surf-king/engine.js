'use strict';
/* ===== 数学とWebGL2描画（SLIDE KINGシリーズ共通エンジンの改造版） ===== */
const {sin,cos,abs,min,max,sqrt,PI,floor,ceil,exp,hypot}=Math;
const $=i=>document.getElementById(i),clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sat=v=>clamp(v,0,1),smooth=(a,b,v)=>{v=sat((v-a)/(b-a));return v*v*(3-2*v)};
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296},rr=(a,b)=>a+(b-a)*rnd(),fx=(a,b)=>a+(b-a)*Math.random();
const V={add:(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>hypot(a[0],a[1],a[2]),norm:a=>{const l=hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},mix:(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]};
const M={id:()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
 mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o},
 all:(...m)=>m.reduce((a,b)=>M.mul(a,b)),
 basis:(x,y,z,p)=>[x[0],x[1],x[2],0,y[0],y[1],y[2],0,z[0],z[1],z[2],0,p[0],p[1],p[2],1],
 tr:(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],sc:(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1],
 rx:a=>[1,0,0,0,0,cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1],ry:a=>[cos(a),0,-sin(a),0,0,1,0,0,sin(a),0,cos(a),0,0,0,0,1],rz:a=>[cos(a),sin(a),0,0,-sin(a),cos(a),0,0,0,0,1,0,0,0,0,1],
 persp(f,as,n,fa){const t=1/Math.tan(f/2);return[t/as,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0]},
 ortho:(s,n,f)=>[1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1],
 look(e,t,u){const z=V.norm(V.sub(e,t)),x=V.norm(V.cross(u,z)),y=V.cross(z,x);return[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1]},
 pt:(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]};
const cv=$('gl'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
if(!gl){$('title').hidden=true;$('err').hidden=false;throw new Error('WebGL2 unavailable')}
const SUN=V.norm([.62,.36,-.70]);
/* 材質: 0つや消し 1雪 2氷の道路 3窓つきビル 4発光 5塗装・革 6川の氷 8看板 */
const SKY=`const vec3 SUN=vec3(${SUN.map(v=>v.toFixed(5))});uniform float uK;
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec3 sky(vec3 d){float h=max(d.y,0.);float s=max(dot(d,SUN),0.),w=dot(normalize(d.xz+1e-4),normalize(SUN.xz))*.5+.5;
vec3 c=mix(mix(vec3(.80,.66,.76),vec3(1.,.70,.50),w*w),mix(vec3(.50,.60,.78),vec3(.66,.72,.82),w),smoothstep(0.,.22,h));c=mix(c,vec3(.10,.27,.50),smoothstep(.12,.8,h));
c+=vec3(1.,.62,.32)*(pow(s,6.)*.28+pow(s,420.)*1.8);return mix(c,vec3(.004,.008,.025)+vec3(1.,.9,.75)*pow(s,700.)*2.,uK);}`;
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in float m;layout(location=4)in vec2 uv;
uniform mat4 uM,uVP,uS;out vec3 vP,vN,vC,vS;out vec2 vU;flat out float vM;
void main(){vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*n;vC=c;vU=uv;vM=m;vec4 s=uS*w;vS=s.xyz*.5+.5;gl_Position=uVP*w;}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 vP,vN,vC,vS;in vec2 vU;flat in float vM;uniform vec3 uE,uT;uniform vec4 uG;uniform float uSh;uniform sampler2DShadow uD;uniform sampler2D uA;out vec4 o;
${SKY}
float shade(float nl){if(uSh<.5||vS.x<.01||vS.x>.99||vS.y<.01||vS.y>.99||vS.z>1.)return 1.;float b=.0012+.002*(1.-nl),r=0.;vec2 t=vec2(1./2048.);
for(int i=0;i<4;i++)r+=texture(uD,vec3(vS.xy+t*(vec2(float(i&1),float(i>>1))*1.6-.8),vS.z-b));vec2 e=abs(vS.xy-.5)*2.;return mix(1.,r*.25,1.-smoothstep(.8,1.,max(e.x,e.y)));}
void main(){int m=int(vM+.5);vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 V=uE-vP;float dist=length(V);V/=dist;vec3 col=vC*uT;float spec=0.,refl=0.,em=0.,gl=40.;vec3 rc=vec3(0);
float lod=1.-smoothstep(60.,260.,dist);
if(m==1){float g=noise(vP.xz*.55)*.6+noise(vP.xz*3.1)*.4;N=normalize(N+vec3(noise(vP.xz*1.7)-.5,0.,noise(vP.zx*1.7)-.5)*.28*lod);col*=.93+.1*g;float k=hash(floor(vP.xz*26.));spec=step(.992,k)*lod*1.6;gl=12.;}
else if(m==2||m==6){float x=vU.x,s=vU.y;float n1=noise(vec2(x*.9,s*.12)),n2=noise(vec2(x*5.,s*.35)),n3=noise(vec2(x*.35,s*.05)+7.);
 float a=abs(noise(vec2(x*.5,s*.21))-.5),b=abs(noise(vec2(x*.33+9.,s*.3))-.5);float cr=(1.-smoothstep(.0,.018,a))+(1.-smoothstep(.0,.014,b));
 if(m==2){float dash=step(fract(s/12.),.5);float ln=(1.-smoothstep(.1,.17,abs(x)))*dash+(1.-smoothstep(.09,.15,abs(abs(x)-4.4)))*step(fract(s/8.),.42)*.8+(1.-smoothstep(.1,.16,abs(abs(x)-8.4)));col=mix(col,vec3(.95,.93,.86),ln*.75);}
 else col=mix(col,vec3(.05,.30,.40),smoothstep(.4,.75,n3)*.7);
 col=mix(col,vec3(.86,.94,.98),cr*(m==6?.75:.3)*lod);
 float drift=smoothstep(.60,.78,n1*.65+n2*.35+smoothstep(5.,10.,abs(x))*.17);col=mix(col,vec3(.90,.95,1.),drift*.85);
 N=normalize(N+vec3(n2-.5,0.,noise(vec2(x*4.+3.,s*1.6))-.5)*.09);refl=mix(.62,.05,drift);spec=1.5*(1.-drift);gl=130.;}
else if(m==3){vec2 q=vU/vec2(2.7,3.4),f=fract(q),id=floor(q);float w=step(.14,f.x)*step(f.x,.86)*step(.24,f.y)*step(f.y,.84)*step(1.,vU.y/3.4);
 w=mix(w,.42,smoothstep(150.,420.,dist));float r=hash(id+floor(vC.xy*91.));float lit=step(.50,r);vec3 gc=mix(vec3(.10,.18,.27),vec3(.22,.34,.46),hash(id*1.7));
 col=mix(col*(.92+.08*step(.06,f.y)),gc,w);refl=w*.5*(1.-lit);em=w*lit*.95;rc=mix(vec3(1.,.78,.44),vec3(.95,.95,.85),step(.8,hash(id*3.1)));}
else if(m==4)em=1.,rc=col*1.15;
else if(m==5){refl=.2;spec=.9;gl=70.;}
else if(m==8){vec4 t=texture(uA,vU);col=t.rgb;em=.6;rc=t.rgb;}
float nl=dot(N,SUN),sh=shade(max(nl,0.)),d=max(nl,0.)*sh;if(m==1)d=max(d,(nl*.5+.5)*.35*sh);
vec3 amb=mix(vec3(.42,.42,.54),vec3(.50,.64,.86),N.y*.5+.5)*(1.-uK*.6);amb+=uG.x*vec3(1.,.93,.85)*(.35+.65*max(dot(N,V),0.));vec3 L=amb*.80+vec3(1.22,.86,.58)*d*1.15;vec3 c=col*L;
vec3 H=normalize(SUN+V);c+=vec3(1.,.80,.52)*spec*pow(max(dot(N,H),0.),gl)*sh;
if(refl>0.){vec3 R=reflect(-V,N);R.y=abs(R.y);float fr=.12+.88*pow(1.-max(dot(N,V),0.),4.);vec3 e=min(sky(R),vec3(1.25));if(m==2||m==6){float l=dot(e,vec3(.33));e=mix(e,l*vec3(.86,.96,1.12),.6);}if(m==2)e=mix(e,vec3(.30,.36,.47)+vec3(.24,.17,.08)*step(.6,noise(vec2(vU.x*3.,vU.y*.4))),uG.w*smoothstep(.05,.5,abs(vU.x)/14.+abs(R.x)*.4));c=mix(c,e,refl*fr);}
c+=rc*em*.62*(m==4||m==8?.55:1.);
float rim=pow(1.-max(dot(N,V),0.),3.);if(m==0||m==5)c+=vec3(.80,.85,1.)*rim*.18;
float fg=(1.-exp(-pow(dist*.0015,1.5)))*(1.-uK);vec3 fd=-V;fd.y=max(fd.y,.015);c=mix(c,min(sky(normalize(fd)),vec3(1.1)),clamp(fg,0.,1.));o=vec4(c,1.);}`;
const VSQ=`#version 300 es
out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(q,.99999,1.);}`;
const FSKY=`#version 300 es
precision highp float;in vec2 q;uniform vec3 uR,uU,uF;uniform float uTime;out vec4 o;${SKY}
float ridge(float a,float f,float s){return noise(vec2(a*f+s,s))*.6+noise(vec2(a*f*2.7+s,s+3.))*.28+noise(vec2(a*f*7.+s,9.))*.12;}
void main(){vec3 d=normalize(uF+uR*q.x+uU*q.y);vec3 c=sky(d);if(uK>.5){vec2 g=vec2((atan(d.z,d.x)+1.5708)*70.,d.y*80.);float s=hash(floor(g));c+=vec3(.8,.9,1.)*step(.975,s)*(1.-smoothstep(.05,.3,length(fract(g)-.5)));o=vec4(c,1.);return;}
float a=atan(d.z,d.x)+1.5708,y=d.y+.10;
float cl=noise(vec2(a*3.+uTime*.004,d.y*14.))*.6+noise(vec2(a*9.,d.y*40.))*.4;c=mix(c,vec3(1.,.80,.70),smoothstep(.50,.8,cl)*smoothstep(.03,.12,d.y)*(1.-smoothstep(.3,.6,d.y))*.7);
float m1=ridge(a,3.,1.)*.30-.02;if(y<m1){float g=noise(vec2(a*38.+y*60.,y*30.))*.6+noise(vec2(a*110.-y*150.,y*60.))*.4;float sn=smoothstep(.28,.62,g+(y-m1+.12)*1.2);c=mix(mix(vec3(.46,.52,.70),vec3(.95,.84,.84),sn),sky(vec3(d.x,.03,d.z)),.38);}
float b=hash(vec2(floor(a*46.),2.)),b2=hash(vec2(floor(a*90.),5.));float sk=.055+.075*b*b+.02*b2;if(y<sk){c=mix(vec3(.36,.44,.60)+.05*b,vec3(.86,.70,.68),.45+smoothstep(.09,.0,y)*.3);c+=vec3(.5,.35,.15)*step(.86,hash(floor(vec2(a*260.,y*170.))));}
if(d.y<-.06)c=mix(c,vec3(.78,.76,.84),smoothstep(-.06,-.14,d.y));o=vec4(c,1.);}`;
const VSP=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec4 v;layout(location=2)in vec4 c;uniform mat4 uVP;uniform float uAs;out vec2 q;out vec4 vC;
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 a=uVP*vec4(p,1.),b=uVP*vec4(p-v.xyz,1.);q=k;vC=c;if(a.w<.2||b.w<.2){gl_Position=vec4(2.);return;}
vec2 A=a.xy/a.w,B=b.xy/b.w,d=(A-B)*vec2(uAs,1.);float l=length(d);d=l>1e-5?d/l:vec2(0,1);vec2 n=vec2(-d.y,d.x);float s=v.w*uVP[1][1]*1.2/a.w;
vec2 o=k.y>0.?A+d*s/vec2(uAs,1.):B-d*s/vec2(uAs,1.);o+=n*k.x*s/vec2(uAs,1.);gl_Position=vec4(o,a.z/a.w,1.);}`;
const FSP=`#version 300 es
precision mediump float;in vec2 q;in vec4 vC;out vec4 o;void main(){float a=1.-smoothstep(.25,1.,length(q));o=vec4(vC.rgb,vC.a*a);}`;
const FSO=`#version 300 es
precision highp float;in vec2 q;uniform sampler2D uX;uniform vec4 uB;out vec4 o;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec2 u=q*.5+.5,d=q-uB.xy;float r=length(d*vec2(.8,1.));float k=uB.z*smoothstep(.28,1.3,r);vec3 c=vec3(0);float j=h(gl_FragCoord.xy);
if(k>.002){for(int i=0;i<8;i++)c+=texture(uX,u-d*.5*k*(float(i)+j)/8.).rgb;c/=8.;}else c=texture(uX,u).rgb;
c=c*(1.-.22*smoothstep(.7,1.7,length(q)));c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.15+uB.w*.2);c=c*c*(3.-2.*c)*.34+c*.66;o=vec4(c,1.);}`;
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i).name;u[a]=gl.getUniformLocation(p,a)}return{p,u}}
const FSD=`#version 300 es
precision mediump float;out vec4 o;void main(){o=vec4(1);}`,VSI=VS.replace('uniform mat4 uM,uVP,uS;','layout(location=5)in mat4 uM;layout(location=9)in vec3 iT;uniform mat4 uVP,uS;').replace('vC=c;','vC=c*iT;');
const PM=prog(VS,FS),PMI=prog(VSI,FS),PD=prog(VS,FSD),PDI=prog(VSI,FSD),PK=prog(VSQ,FSKY),PP=prog(VSP,FSP),PO=prog(VSQ,FSO);
/* 形状ビルダー: 頂点 = 位置3 法線3 色3 材質1 UV2 */
class MB{constructor(){this.a=[]}
 tri(p,n,c,m,uv){const e=V.cross(V.sub(p[1],p[0]),V.sub(p[2],p[0]));const ord=V.dot(e,n[0])<0?[0,2,1]:[0,1,2];for(const i of ord)this.a.push(...p[i],...n[i],...c,m,...(uv?uv[i]:[0,0]))}
 quad(a,b,c,d,col,m=0,uv){const n=V.norm(V.cross(V.sub(b,a),V.sub(d,a)));uv=uv||[[0,0],[1,0],[1,1],[0,1]];this.tri([a,b,c],[n,n,n],col,m,[uv[0],uv[1],uv[2]]);this.tri([a,c,d],[n,n,n],col,m,[uv[0],uv[2],uv[3]])}
 box(c,x,y,z,col,m=0,top){const P=(i,j,k)=>V.add(V.add(V.add(c,x,i),y,j),z,k),w=V.len(x)*2,h=V.len(y)*2,d=V.len(z)*2,o=floor(c[0]*3+c[2]);const q=(a,b,e,f,u,v,cc=col,mm=m)=>this.quad(a,b,e,f,cc,mm,[[o,0],[o+u,0],[o+u,v],[o,v]]);
  q(P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),w,h);q(P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),w,h);q(P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),d,h);q(P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),d,h);
  q(P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1),w,d,top||col,top?1:m===3?0:m);q(P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1),w,d,col,m===3?0:m)}
 b(x,y,z,w,h,d,col,m,top){this.box([x,y,z],[w/2,0,0],[0,h/2,0],[0,0,d/2],col,m,top)}
 lathe(prof,seg,col,m=0,o=[0,0,0]){for(let i=0;i<prof.length-1;i++){const[r0,y0,c0]=prof[i],[r1,y1]=prof[i+1],nx=y1-y0,ny=r0-r1;for(let k=0;k<seg;k++){const a=k/seg*2*PI,b=(k+1)/seg*2*PI;const P=(r,y,t)=>[o[0]+cos(t)*r,o[1]+y,o[2]+sin(t)*r],n=t=>V.norm([cos(t)*nx,ny,sin(t)*nx]);const cc=c0||col;
  if(r0>1e-4)this.tri([P(r0,y0,a),P(r0,y0,b),P(r1,y1,b)],[n(a),n(b),n(b)],cc,m);if(r1>1e-4)this.tri([P(r0,y0,a),P(r1,y1,b),P(r1,y1,a)],[n(a),n(b),n(a)],cc,m)}}}
 sphere(r,o,col,m=0,seg=14,sy=1){const N=ceil(seg*.6);for(let i=0;i<N;i++)for(let k=0;k<seg;k++){const P=(i,k)=>{const f=i/N*PI,a=k/seg*2*PI;return[sin(f)*cos(a),cos(f),sin(f)*sin(a)]};const a=P(i,k),b=P(i,k+1),c=P(i+1,k+1),d=P(i+1,k),w=n=>[o[0]+n[0]*r,o[1]+n[1]*r*sy,o[2]+n[2]*r];if(i)this.tri([a,b,c].map(w),[a,b,c],col,m);if(i<N-1)this.tri([a,c,d].map(w),[a,c,d],col,m)}}
 /* 側面の輪郭[z,y]を左右(x)に押し出す */
 extrude(pf,w,col,m,cap){const n=pf.length;let cz=0,cy=0;for(const q of pf){cz+=q[0]/n;cy+=q[1]/n}for(let i=0;i<n;i++){const[a,b]=pf[i],[c,d]=pf[(i+1)%n];let nn=V.norm([0,c-a,-(d-b)]);if(nn[1]*((b+d)/2-cy)+nn[2]*((a+c)/2-cz)<0)nn=V.mul(nn,-1);const A=[-w,b,a],B=[w,b,a],C=[w,d,c],D=[-w,d,c];this.tri([A,B,C],[nn,nn,nn],col,m);this.tri([A,C,D],[nn,nn,nn],col,m);for(const s of[-1,1]){const k=[s,0,0];this.tri([[s*w,cy,cz],[s*w,b,a],[s*w,d,c]],[k,k,k],cap||col,m)}}}
 /* 直前までの形を縦軸で90度回す */
 turn(){const a=this.a;for(let i=0;i<a.length;i+=12)for(const j of[0,3]){const x=a[i+j],z=a[i+j+2];a[i+j]=z;a[i+j+2]=-x}return this}
 mesh(){return mkMesh(new Float32Array(this.a))}}
function mkMesh(f){const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);[[3,0],[3,12],[3,24],[1,36],[2,40]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,48,o)});gl.bindVertexArray(null);return{v,b,n:f.length/12}}
/* 小部品はまとめて描く（描画命令を減らす） */
const iB=gl.createBuffer(),INST=[];function instance(m){m.inst=true;m.q=[];INST.push(m);gl.bindVertexArray(m.v);gl.bindBuffer(gl.ARRAY_BUFFER,iB);for(let i=0;i<5;i++){gl.enableVertexAttribArray(5+i);gl.vertexAttribPointer(5+i,i<4?4:3,gl.FLOAT,false,76,i*16);gl.vertexAttribDivisor(5+i,1)}gl.bindVertexArray(null);return m}
function drawInst(){for(const m of INST){if(!m.q.length)continue;gl.bindVertexArray(m.v);gl.bindBuffer(gl.ARRAY_BUFFER,iB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.q),gl.DYNAMIC_DRAW);gl.drawArraysInstanced(gl.TRIANGLES,0,m.n,m.q.length/19)}}
/* 影 */
const SM=2048,shT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,shT);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SM,SM,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
const shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,shT,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
/* 画面用バッファ */
const Q={scale:1,shadow:true,part:1};let W=0,H=0,msF=gl.createFramebuffer(),msC=gl.createRenderbuffer(),msD=gl.createRenderbuffer(),ppF=gl.createFramebuffer(),ppT=gl.createTexture();
function resize(){const d=min(devicePixelRatio||1,innerWidth<900?2:1.5)*Q.scale,w=max(2,floor(innerWidth*d)),h=max(2,floor(innerHeight*d));if(w===W&&h===H)return;W=cv.width=w;H=cv.height=h;const s=min(4,gl.getParameter(gl.MAX_SAMPLES));
 gl.bindRenderbuffer(gl.RENDERBUFFER,msC);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.RGBA8,w,h);gl.bindRenderbuffer(gl.RENDERBUFFER,msD);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,w,h);
 gl.bindFramebuffer(gl.FRAMEBUFFER,msF);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,msC);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,msD);
 gl.bindTexture(gl.TEXTURE_2D,ppT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 gl.bindFramebuffer(gl.FRAMEBUFFER,ppF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,ppT,0)}
/* 粒子 */
const PMAX=1500,pt=[],pBuf=new Float32Array(PMAX*11),pV=gl.createVertexArray(),pB=gl.createBuffer();gl.bindVertexArray(pV);gl.bindBuffer(gl.ARRAY_BUFFER,pB);gl.bufferData(gl.ARRAY_BUFFER,pBuf.byteLength,gl.DYNAMIC_DRAW);[[3,0],[4,12],[4,28]].forEach(([n,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,o);gl.vertexAttribDivisor(i,1)});gl.bindVertexArray(null);const emptyV=gl.createVertexArray();
function puff(p,v,life,size,col,al=.8,grow=0,grav=0){if(pt.length<PMAX*.72*Q.part)pt.push({p,v,t:life,l:life,s:size,c:col,a:al,g:grow,w:grav})}
function partStep(dt){for(let i=pt.length;i--;){const q=pt[i];q.t-=dt;if(q.t<=0){pt[i]=pt[pt.length-1];pt.pop();continue}q.v[1]-=q.w*dt;q.p=V.add(q.p,q.v,dt);q.s+=q.g*dt}}
const flakes=Array.from({length:420},()=>[Math.random()*60,Math.random()*34,Math.random()*60]);
let atlas=null;const list=[];const draw=(m,M_,t=[1,1,1],shadow=true)=>m.inst?m.q.push(...M_,...t):list.push([m,M_,t,shadow]);
function render(cam,time,o){
 resize();const P=M.persp(cam.fov,W/H,.12,1500),VW=M.look(cam.e,cam.t,cam.u),VP=M.mul(P,VW),sp=o.space||0;let S=M.id();
 if(Q.shadow){const f=o.focus,ex=o.ext||46,le=V.add(f,SUN,160),lv=M.look(le,f,[0,1,0]);S=M.mul(M.ortho(ex,10,330),lv);gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.viewport(0,0,SM,SM);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.useProgram(PD.p);gl.uniformMatrix4fv(PD.u.uVP,false,S);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);for(const[m,mm,,s]of list)if(s){gl.uniformMatrix4fv(PD.u.uM,false,mm);gl.bindVertexArray(m.v);gl.drawArrays(gl.TRIANGLES,0,m.n)}gl.useProgram(PDI.p);gl.uniformMatrix4fv(PDI.u.uVP,false,S);drawInst();gl.disable(gl.POLYGON_OFFSET_FILL)}
 gl.bindFramebuffer(gl.FRAMEBUFFER,msF);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 for(const Z of[PMI,PM]){const u=Z.u;gl.useProgram(Z.p);gl.uniform3f(u.uT,1,1,1);gl.uniform1f(u.uK,sp);gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniformMatrix4fv(u.uS,false,S);gl.uniform3fv(u.uE,cam.e);gl.uniform1f(u.uSh,Q.shadow?1:0);gl.uniform4f(u.uG,o.fill||0,0,0,o.town||0);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,shT);gl.uniform1i(u.uD,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas);gl.uniform1i(u.uA,1);if(Z===PMI)drawInst()}
 const u=PM.u;for(const[m,mm,t]of list){gl.uniformMatrix4fv(u.uM,false,mm);gl.uniform3fv(u.uT,t);gl.bindVertexArray(m.v);gl.drawArrays(gl.TRIANGLES,0,m.n)}
 const th=Math.tan(cam.fov/2),R=[VW[0],VW[4],VW[8]],U=[VW[1],VW[5],VW[9]],F=[-VW[2],-VW[6],-VW[10]];gl.useProgram(PK.p);gl.bindVertexArray(emptyV);gl.uniform1f(PK.u.uK,sp);gl.uniform3fv(PK.u.uR,V.mul(R,th*W/H));gl.uniform3fv(PK.u.uU,V.mul(U,th));gl.uniform3fv(PK.u.uF,F);gl.uniform1f(PK.u.uTime,time);gl.drawArrays(gl.TRIANGLES,0,3);
 let n=0;const put=(p,v,s,c,a)=>{if(n<PMAX)pBuf.set([p[0],p[1],p[2],v[0],v[1],v[2],s,c[0],c[1],c[2],a],n++*11)};
 const vel=o.vel||[0,0,0],str=V.mul(vel,-o.streak||0),nf=sp?0:floor(420*Q.part);for(let i=0;i<nf;i++){const f=flakes[i],c=[];for(let k=0;k<3;k++){const sz=k===1?34:60,off=k===1?-time*2.2:k===0?time*1.4:0;c[k]=cam.e[k]+((((f[k]+off-cam.e[k])%sz)+sz)%sz)-sz/2}put(c,str,.028,[1,1,1],.85)}
 for(const q of pt){const k=q.t/q.l;put(q.p,V.mul(V.sub(q.v,V.mul(vel,.35)),.012),q.s,q.c,q.a*min(1,k*2))}
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.useProgram(PP.p);gl.uniformMatrix4fv(PP.u.uVP,false,VP);gl.uniform1f(PP.u.uAs,W/H);gl.bindVertexArray(pV);gl.bindBuffer(gl.ARRAY_BUFFER,pB);gl.bufferSubData(gl.ARRAY_BUFFER,0,pBuf.subarray(0,n*11));gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.disable(gl.BLEND);gl.depthMask(true);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msF);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,ppF);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(PO.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ppT);gl.uniform1i(PO.u.uX,0);gl.uniform4f(PO.u.uB,0,0,o.blur||0,o.sat||0);gl.bindVertexArray(emptyV);gl.drawArrays(gl.TRIANGLES,0,3);list.length=0;for(const m of INST)m.q.length=0}
