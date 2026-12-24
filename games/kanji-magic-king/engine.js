// 小さな WebGL2 エンジン: 影・水面・空・ブルーム・粒子・立体漢字
const TAU = Math.PI*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
const easeOut=t=>1-Math.pow(1-clamp(t),3), backOut=t=>{t=clamp(t);const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2);};
function RNG(s){s=(s*2654435761)>>>0||1;return ()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const hash2=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s);};
const vnoise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return lerp(lerp(hash2(i,j),hash2(i+1,j),u),lerp(hash2(i,j+1),hash2(i+1,j+1),u),v);};
const lin=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255].map(c=>Math.pow(c,2.2));

const M4={
  id:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
  mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;},
  // 位置・回転(YXZ)・拡大
  trs(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){const cx=Math.cos(rx),nx=Math.sin(rx),cy=Math.cos(ry),ny=Math.sin(ry),cz=Math.cos(rz),nz=Math.sin(rz);
    return new Float32Array([(cy*cz+ny*nx*nz)*sx,cx*nz*sx,(-ny*cz+cy*nx*nz)*sx,0,(-cy*nz+ny*nx*cz)*sy,cx*cz*sy,(ny*nz+cy*nx*cz)*sy,0,ny*cx*sz,-nx*sz,cy*cx*sz,0,x,y,z,1]);},
  persp(f,a,n,r){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]);},
  ortho(s,n,f){return new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);},
  look(e,c,u=[0,1,0]){let z=nrm(sub(e,c)),x=nrm(cross(u,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]);},
  inv(m){const o=new Float32Array(16),a=m;const b=[a[0]*a[5]-a[1]*a[4],a[0]*a[6]-a[2]*a[4],a[0]*a[7]-a[3]*a[4],a[1]*a[6]-a[2]*a[5],a[1]*a[7]-a[3]*a[5],a[2]*a[7]-a[3]*a[6],a[8]*a[13]-a[9]*a[12],a[8]*a[14]-a[10]*a[12],a[8]*a[15]-a[11]*a[12],a[9]*a[14]-a[10]*a[13],a[9]*a[15]-a[11]*a[13],a[10]*a[15]-a[11]*a[14]];
    let d=b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6];d=1/d;
    o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;
    o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;
    o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;
    o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o;},
  pt(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14],m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]];}
};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];};

/* ---------- 形をつくる ---------- */
class Geo{
  constructor(){this.d=[];this.m=null;this.em=0;this.sw=0;}
  at(x,y,z,ry=0,s=1,rx=0,rz=0){this.m=M4.trs(x,y,z,rx,ry,rz,...(Array.isArray(s)?s:[s]));this.nm=Array.isArray(s)?s:[s,s,s];return this;}
  base(){this.m=null;return this;}
  v(p,n,c){let sway=this.sw?this.sw*Math.max(0,p[1]):0;
    if(this.m){const m=this.m,q=this.nm;p=[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
      const a=[n[0]/(q[0]*q[0]),n[1]/(q[1]*q[1]),n[2]/(q[2]*q[2])];n=nrm([m[0]*a[0]+m[4]*a[1]+m[8]*a[2],m[1]*a[0]+m[5]*a[1]+m[9]*a[2],m[2]*a[0]+m[6]*a[1]+m[10]*a[2]]);}
    this.d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],this.em,sway);}
  tri(a,b,c,ca,cb=ca,cc=ca){const n=nrm(cross(sub(b,a),sub(c,a)));this.v(a,n,ca);this.v(b,n,cb);this.v(c,n,cc);}
  quad(a,b,c,d,ca,cb=ca,cc=cb,cd=ca){const n=nrm(cross(sub(c,a),sub(d,b)));for(const [p,q] of [[a,ca],[b,cb],[c,cc],[a,ca],[c,cc],[d,cd]])this.v(p,n,q);}
  box(x,y,z,w,h,d,c,top=1){c=typeof c=='number'?lin(c):c;const X=w/2,Z=d/2,x1=x-X,x2=x+X,z1=z-Z,z2=z+Z,t=top,y2=y+h;
    const a=[x1,y,z2],b=[x2,y,z2],e=[x2,y,z1],f=[x1,y,z1],A=[x-X*t,y2,z+Z*t],B=[x+X*t,y2,z+Z*t],E=[x+X*t,y2,z-Z*t],F=[x-X*t,y2,z-Z*t];
    this.quad(a,b,B,A,c);this.quad(b,e,E,B,c);this.quad(e,f,F,E,c);this.quad(f,a,A,F,c);this.quad(A,B,E,F,c);this.quad(f,e,b,a,c);return this;}
  // 面取りした箱(やわらかく見える)
  rbox(x,y,z,w,h,d,c,r=.08){c=typeof c=='number'?lin(c):c;r=Math.min(r,w/2.01,h/2.01,d/2.01);const Y=y+h/2,A=w/2-r,B=h/2-r,C=d/2-r,P=[];
    for(const [t,sy] of [[0,1],[.25,1],[.5,1],[.5,-1],[.75,-1],[1,-1]]){const row=[];for(let q=0;q<=4;q++){const kk=q&3,sx=kk==0||kk==3?1:-1,sz=kk<2?1:-1;for(let i=0;i<3;i++){if(q==4&&i)break;const ph=kk*Math.PI/2+i*Math.PI/4,T=t*Math.PI,n=[Math.sin(T)*Math.cos(ph),Math.cos(T),Math.sin(T)*Math.sin(ph)];row.push([[x+sx*A+n[0]*r,Y+sy*B+n[1]*r,z+sz*C+n[2]*r],n,c]);}}P.push(row);}
    for(let j=0;j<5;j++)for(let i=0;i<12;i++){const a=P[j][i],b=P[j+1][i],e=P[j+1][i+1],f=P[j][i+1];for(const q of [a,e,b,a,f,e])this.v(...q);}
    for(const [row,ny] of [[P[0],1],[P[5],-1]]){const p=[0,3,6,9].map(i=>row[i][0]),n=[0,ny,0];const o=ny>0?[0,2,1,0,3,2]:[0,1,2,0,2,3];for(const i of o)this.v(p[i],n,c);}return this;}
  sph(x,y,z,r,c,o={}){c=typeof c=='number'?lin(c):c;const n=o.n||14,k=o.k||9,sx=o.sx||1,sy=o.sy||1,sz=o.sz||1,c2=o.c2!=null?(typeof o.c2=='number'?lin(o.c2):o.c2):null,P=[];
    for(let j=0;j<=k;j++){const row=[],th=j/k*Math.PI;
      for(let i=0;i<=n;i++){const ph=i/n*TAU;let d=[Math.sin(th)*Math.cos(ph),Math.cos(th),Math.sin(th)*Math.sin(ph)];
        let q=[d[0]*r*sx,d[1]*r*sy,d[2]*r*sz];if(o.j){const J=1+(hash2(Math.round(d[0]*4)+x*7,Math.round(d[1]*4)+Math.round(d[2]*4)*9+z*3)-.5)*o.j;q=q.map(t=>t*J);}
        let nn=nrm([d[0]/sx,d[1]/sy,d[2]/sz]);const cc=c2?c.map((a,ii)=>lerp(c2[ii],a,ss(-.7,.7,d[1]))):c;row.push([[x+q[0],y+q[1],z+q[2]],nn,cc]);}P.push(row);}
    for(let j=0;j<k;j++)for(let i=0;i<n;i++){const a=P[j][i],b=P[j+1][i],e=P[j+1][i+1],f=P[j][i+1];
      if(o.flat){if(j<k-1)this.tri(a[0],e[0],b[0],a[2],e[2],b[2]);if(j)this.tri(a[0],f[0],e[0],a[2],f[2],e[2]);}
      else{if(j<k-1){this.v(...a);this.v(...e);this.v(...b);}if(j){this.v(...a);this.v(...f);this.v(...e);}}}
    return this;}
  cyl(x,y,z,r1,r2,h,c,o={}){c=typeof c=='number'?lin(c):c;const n=o.n||12,c2=o.c2!=null?lin(o.c2):c,s=(r1-r2)/h;
    for(let i=0;i<n;i++){const a=i/n*TAU,b=(i+1)/n*TAU,p=(t,r,yy)=>[x+Math.cos(t)*r,yy,z+Math.sin(t)*r],N=t=>nrm([Math.cos(t),s,Math.sin(t)]);
      const A=p(a,r1,y),B=p(b,r1,y),C=p(b,r2,y+h),D=p(a,r2,y+h);
      if(o.flat)this.quad(A,D,C,B,c,c2,c2,c);else{this.v(A,N(a),c);this.v(D,N(a),c2);this.v(C,N(b),c2);this.v(A,N(a),c);this.v(C,N(b),c2);this.v(B,N(b),c);}
      if(!o.open){if(r2>.001){this.v([x,y+h,z],[0,1,0],c2);this.v(C,[0,1,0],c2);this.v(D,[0,1,0],c2);}if(r1>.001){this.v([x,y,z],[0,-1,0],c);this.v(A,[0,-1,0],c);this.v(B,[0,-1,0],c);}}}
    return this;}
  tube(pts,r,c,n=7){c=typeof c=='number'?lin(c):c;const R=typeof r=='function'?r:()=>r,rings=pts.map((p,i)=>{const t=nrm(sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]));let u=Math.abs(t[1])>.9?[1,0,0]:[0,1,0];const a=nrm(cross(u,t)),b=cross(t,a),q=R(i/(pts.length-1));
      return [...Array(n+1)].map((_,k)=>{const h=k/n*TAU,d=[0,1,2].map(e=>a[e]*Math.cos(h)+b[e]*Math.sin(h));return [[p[0]+d[0]*q,p[1]+d[1]*q,p[2]+d[2]*q],d];});});
    for(let i=0;i<rings.length-1;i++)for(let k=0;k<n;k++){const A=rings[i][k],B=rings[i+1][k],C=rings[i+1][k+1],D=rings[i][k+1];for(const q of [A,C,B,A,D,C])this.v(q[0],q[1],c);}return this;}
  mesh(){return GX.mesh(this.d);}
}

/* ---------- シェーダー ---------- */
const COMMON=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
uniform mat4 uVP;uniform vec3 uEye,uSun,uSunC,uSkyA,uSkyB,uGnd,uFogC;uniform float uTime,uFog,uNight;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}
vec3 skyCol(vec3 d){float y=max(d.y,0.);vec3 c=mix(uSkyB,uSkyA,pow(smoothstep(0.,.75,y),.6));float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,7.)*.1+pow(s,60.)*.16);return c;}
`;
const VS_LIT=COMMON+`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in float aS;
uniform mat4 uM,uSVP;out vec3 vP,vN,vL;out vec4 vC;out vec4 vS;out float vG;
void main(){vG=aS;vec4 w=uM*vec4(aP,1.);if(aS>0.){float g=sin(uTime*1.7+w.x*.5+w.z*.35)+.5*sin(uTime*3.1+w.x*1.3);w.x+=g*aS*.06;w.z+=g*aS*.03;}
vP=w.xyz;vL=aP;vN=mat3(uM)*aN;vC=aC;vS=uSVP*w;gl_Position=uVP*w;}`;
const FS_LIT=COMMON+`in vec3 vP,vN,vL;in vec4 vC;in vec4 vS;in float vG;uniform sampler2DShadow uSh;uniform vec4 uTint;uniform float uEm,uGloss,uAlpha,uDis;uniform vec3 uDisC;out vec4 o;
float shadow(vec3 N){vec3 p=vS.xyz/vS.w*.5+.5;if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;float s=0.,b=.0012;const float t=1./1536.;
for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)s+=texture(uSh,vec3(p.xy+vec2(i,j)*t*1.2,p.z-b));s/=9.;float e=max(abs(p.x-.5),abs(p.y-.5));return mix(s,1.,smoothstep(.42,.5,e));}
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing&&vG<=0.)N=-N;vec3 V=normalize(uEye-vP),L=uSun;float edge=0.;
if(uDis>0.){float n=vn(vL.xy*4.+vL.z*3.)*.6+vn(vL.zy*9.)*.4;float k=uDis*1.25;if(n<k-.12)discard;edge=1.-smoothstep(k-.12,k,n);}
vec3 al=mix(vC.rgb,uTint.rgb,uTint.a);float nl=dot(N,L),d=clamp(nl*.8+.2,0.,1.);d*=mix(.0,1.,shadow(N));
vec3 hemi=mix(uGnd,mix(uSkyB,uSkyA,.45),N.y*.5+.5);vec3 c=al*(uSunC*d*.86+hemi*.62);
c+=al*uSunC*pow(clamp(dot(-V,L)*.5+.5,0.,1.),3.)*.12;
float f=pow(1.-max(dot(N,V),0.),3.);c+=skyCol(reflect(-V,N))*f*(.22+uGloss*.6);
if(uGloss>0.){vec3 H=normalize(L+V);c+=uSunC*pow(max(dot(N,H),0.),60.)*uGloss*1.6*d;c+=al*skyCol(reflect(-V,N))*uGloss*.5;}
c+=al*vC.a*2.6+al*uEm;c+=uDisC*edge*4.;
float D=length(uEye-vP);float fg=1.-exp(-pow(D*uFog*.72,1.8));c=mix(c,mix(uFogC,skyCol(normalize(vP-uEye)),.4),fg);o=vec4(c,uAlpha);}`;
const VS_SH=`#version 300 es
layout(location=0)in vec3 aP;uniform mat4 uM,uSVP;out vec3 vL;void main(){vL=aP;gl_Position=uSVP*uM*vec4(aP,1.);}`;
const FS_SH=`#version 300 es
precision mediump float;in vec3 vL;uniform float uDis;void main(){if(uDis>.45)discard;}`;
const VS_FULL=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,.99999,1.);}`;
const FS_SKY=COMMON+`in vec2 uv;uniform mat4 uIVP;out vec4 o;
void main(){vec4 f=uIVP*vec4(uv*2.-1.,1.,1.);vec3 d=normalize(f.xyz/f.w-uEye);vec3 c=skyCol(d);float s=dot(d,uSun);
c+=uSunC*smoothstep(.9985,.9992,s)*(uNight>.5?1.2:5.);
if(d.y>.01){vec2 p=d.xz/(d.y+.12)*1.5+uTime*.012;float n=fbm(p),n2=fbm(p+uSun.xz*.22);float a=smoothstep(.5,.78,n)*smoothstep(.01,.2,d.y);
vec3 cc=mix(uSkyB*.75+uSunC*.05,uSunC*.5+uSkyB*.55,clamp((n-n2)*3.+.55,0.,1.));c=mix(c,cc,a*(uNight>.5?.35:.88));
if(uNight>.5){vec2 g=d.xz/(d.y+.3)*42.;vec2 id=floor(g);float h=h21(id);vec2 q=fract(g)-.5-(vec2(h,h21(id+7.))-.5)*.6;float tw=.6+.4*sin(uTime*2.+h*40.);c+=vec3(.9,.95,1.)*smoothstep(.09,.0,length(q))*step(.86,h)*tw*2.2*(1.-a);
float b=fbm(vec2(d.x*3.+uTime*.05,uTime*.03));float y=d.y-.22-b*.22;float au=exp(-y*y*90.)+.4*exp(-max(y,0.)*7.)*step(0.,y);c+=mix(vec3(.08,.9,.55),vec3(.45,.25,.95),smoothstep(0.,.25,y))*au*.34*(.6+.4*vn(vec2(d.x*22.+uTime*.4,1.)));}}
o=vec4(c,1.);}`;
const VS_WAT=COMMON+`layout(location=0)in vec3 aP;uniform float uAmp;out vec3 vP;
float W(vec2 p){return sin(p.x*.35+uTime*1.1)*.10+sin(p.y*.5-uTime*.9+p.x*.2)*.08+sin((p.x+p.y)*.9+uTime*1.7)*.035;}
void main(){vec3 p=aP;p.xz+=floor(uEye.xz/2.)*2.;p.y=uAmp+W(p.xz);vP=p;gl_Position=uVP*vec4(p,1.);}`;
const FS_WAT=COMMON+`in vec3 vP;uniform sampler2D uShore;uniform vec4 uSR;uniform vec3 uWA,uWB;out vec4 o;
void main(){vec2 u=(vP.xz-uSR.xy)/uSR.zw;vec4 s=vec4(0.);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)s=texture(uShore,u);if(s.g>.5)discard;
vec2 p=vP.xz;float e=.12;vec2 q=p*.55+vec2(uTime*.12,uTime*.2),r=p*1.4-vec2(uTime*.25,-uTime*.1);
float a=vn(q)+.5*vn(r);vec2 g=vec2(vn(q+vec2(e,0))+.5*vn(r+vec2(e,0))-a,vn(q+vec2(0,e))+.5*vn(r+vec2(0,e))-a)/e;
float D=length(uEye-vP);vec3 N=normalize(vec3(-g.x*.32,1.,-g.y*.32));N=normalize(mix(N,vec3(0,1,0),smoothstep(20.,120.,D)*.8));vec3 V=normalize(uEye-vP);
float F=.03+.97*pow(1.-max(dot(N,V),0.),4.);vec3 R=reflect(-V,N);R.y=abs(R.y);
vec3 c=mix(uWA,uWB,smoothstep(.0,.62,s.r)+vn(p*.18)*.12);c*=.45+.6*dot(uSunC,vec3(.3));c=mix(c,skyCol(R),F*.8);
c+=uSunC*pow(max(dot(N,normalize(uSun+V)),0.),220.)*2.2;
float ca=vn(p*1.5+vec2(uTime*.3,-uTime*.2))-vn(p*1.5-vec2(uTime*.22,uTime*.3)+9.);c+=vec3(.7,.9,.8)*smoothstep(.09,.0,abs(ca))*.10*smoothstep(80.,10.,D);
float sh=s.r+.05*vn(p*2.2+uTime*.4);float fo=smoothstep(.60,.70,sh)+smoothstep(.05,.0,abs(sh-.46+.05*sin(uTime*.9)))*.55*smoothstep(.35,.6,vn(p*1.8-uTime*.2));
c=mix(c,vec3(.95)*(.45+.55*min(1.,dot(uSunC,vec3(.33)))),clamp(fo,0.,1.)*.85);
float fg=1.-exp(-pow(D*uFog*.72,1.8));c=mix(c,mix(uFogC,skyCol(-V),.4),fg);o=vec4(c,mix(.93,.8,smoothstep(.4,.7,s.r)));}`;
const VS_PT=COMMON+`layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;layout(location=2)in vec2 aK;uniform float uPx;out vec4 vC;flat out float vK;out float vR;
void main(){gl_Position=uVP*vec4(aP.xyz,1.);gl_PointSize=clamp(aP.w*uPx/gl_Position.w,1.,220.);vC=aC;vK=aK.x;vR=aK.y;}`;
const FS_PT=COMMON+`in vec4 vC;flat in float vK;in float vR;out vec4 o;
void main(){vec2 p=gl_PointCoord*2.-1.;float c=cos(vR),s=sin(vR);p=mat2(c,-s,s,c)*p;float a;
if(vK<.5){a=exp(-dot(p,p)*3.5)-.03;}else if(vK<1.5){float r=length(p),t=atan(p.y,p.x);a=smoothstep(.0,.12,.45+.4*cos(t*5.)*.6-r+.12);}
else if(vK<2.5){p.y*=1.7;float w=.8*(1.-p.x*p.x);a=smoothstep(0.,.15,w-abs(p.y));}else{float r=length(p);a=smoothstep(1.,.86,r)*(.16+.84*smoothstep(.68,.94,r))+smoothstep(.22,.1,length(p-vec2(-.35,-.4)))*.8;}
if(a<=.01)discard;o=vec4(vC.rgb*a*vC.a,vK<.5?a*vC.a*.0:a*vC.a);}`;
const FS_BL=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D uT;uniform vec2 uPx2;uniform float uTh;out vec4 o;
void main(){vec3 c=texture(uT,uv).rgb*4.;c+=texture(uT,uv+uPx2*vec2(1,1)).rgb*2.+texture(uT,uv+uPx2*vec2(-1,1)).rgb*2.+texture(uT,uv+uPx2*vec2(1,-1)).rgb*2.+texture(uT,uv+uPx2*vec2(-1,-1)).rgb*2.;
c+=texture(uT,uv+uPx2*vec2(2,0)).rgb+texture(uT,uv+uPx2*vec2(-2,0)).rgb+texture(uT,uv+uPx2*vec2(0,2)).rgb+texture(uT,uv+uPx2*vec2(0,-2)).rgb;c/=16.;
if(uTh>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(uTh,uTh+1.2,l);c=min(c,vec3(8.));}o=vec4(c,1.);}`;
const FS_OUT=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D uT,uB1,uB2,uB3;uniform float uFade,uFlash;uniform vec3 uFlashC;out vec4 o;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture(uT,uv).rgb;c+=texture(uB1,uv).rgb*.32+texture(uB2,uv).rgb*.3+texture(uB3,uv).rgb*.34;
c=aces(c*.68);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.2);c=pow(c,vec3(1./2.2));
vec2 q=uv-.5;c*=1.-dot(q,q)*.42;c=mix(c,uFlashC,uFlash);o=vec4(c*uFade,1.);}`;

/* ---------- 描画 ---------- */
const GX={
  q:1,ents:[],water:null,parts:[],
  init(cv){this.cv=cv;const gl=this.gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return false;
    this.hdr=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));gl.getExtension('OES_texture_float_linear');
    this.P={lit:this.prog(VS_LIT,FS_LIT),sh:this.prog(VS_SH,FS_SH),sky:this.prog(VS_FULL,FS_SKY),wat:this.prog(VS_WAT,FS_WAT),pt:this.prog(VS_PT,FS_PT),bl:this.prog(VS_FULL,FS_BL),out:this.prog(VS_FULL,FS_OUT)};
    this.vao0=gl.createVertexArray();
    // 影
    this.shT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.shT);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,1536,1536,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    this.shF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,this.shT,0);
    // 海の格子
    const g=[];const N=70,R=c=>Math.sign(c)*(Math.pow(Math.abs(c),2.2)*260+Math.abs(c)*20);for(let i=0;i<N;i++)for(let j=0;j<N;j++){const x0=R(i/N*2-1),x1=R((i+1)/N*2-1),z0=R(j/N*2-1),z1=R((j+1)/N*2-1);g.push(x0,0,z0,x0,0,z1,x1,0,z1,x0,0,z0,x1,0,z1,x1,0,z0);}
    this.wv=gl.createVertexArray();gl.bindVertexArray(this.wv);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(g),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);this.wn=g.length/3;
    this.shore=gl.createTexture();this.shoreRect=[0,0,1,1];this.setShore(null);
    // 粒子
    this.MAXP=1400;this.pd=new Float32Array(this.MAXP*10);this.pv=gl.createVertexArray();gl.bindVertexArray(this.pv);this.pb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,this.pb);gl.bufferData(gl.ARRAY_BUFFER,this.pd.byteLength,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,40,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,40,16);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,2,gl.FLOAT,false,40,32);gl.bindVertexArray(null);
    this.resize();return true;},
  prog(vs,fs){const gl=this.gl,p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const a=gl.getActiveUniform(p,i);u[a.name]=[gl.getUniformLocation(p,a.name),a.type];}
    return {p,u};},
  use(P){this.gl.useProgram(P.p);this.cur=P;},
  set(o){const gl=this.gl,u=this.cur.u;for(const k in o){const a=u[k];if(!a)continue;const v=o[k];switch(a[1]){case gl.FLOAT:gl.uniform1f(a[0],v);break;case gl.FLOAT_VEC2:gl.uniform2fv(a[0],v);break;case gl.FLOAT_VEC3:gl.uniform3fv(a[0],v);break;case gl.FLOAT_VEC4:gl.uniform4fv(a[0],v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(a[0],false,v);break;default:gl.uniform1i(a[0],v);}}},
  mesh(d){const gl=this.gl,v=gl.createVertexArray(),b=gl.createBuffer(),a=d instanceof Float32Array?d:new Float32Array(d);gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,4,24],[3,1,40]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,44,o);});gl.bindVertexArray(null);return {v,b,n:a.length/11};},
  free(m){if(!m||!m.b||m.keep)return;this.gl.deleteBuffer(m.b);this.gl.deleteVertexArray(m.v);m.n=0;m.b=null;},
  tex(w,h){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(this.hdr)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f,w,h};},
  resize(){const gl=this.gl,cv=this.cv,dpr=Math.min(window.devicePixelRatio||1,2)*this.q,w=Math.max(2,Math.round(cv.clientWidth*dpr)),h=Math.max(2,Math.round(cv.clientHeight*dpr));if(this.W===w&&this.H===h)return;
    this.W=cv.width=w;this.H=cv.height=h;if(this.T){for(const t of [this.T,...this.B]){gl.deleteTexture(t.t);gl.deleteFramebuffer(t.f);}gl.deleteFramebuffer(this.ms);gl.deleteRenderbuffer(this.rc);gl.deleteRenderbuffer(this.rd);}
    this.T=this.tex(w,h);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE&&this.hdr){this.hdr=false;this.T=this.tex(w,h);}
    this.B=[2,4,8,16,32].map(k=>this.tex(Math.max(1,w/k|0),Math.max(1,h/k|0)));
    const mk=s=>{this.ms=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.ms);this.rc=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,this.rc);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,this.hdr?gl.RGBA16F:gl.RGBA8,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,this.rc);
      this.rd=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,this.rd);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,this.rd);return gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;};
    const want=window.__noMSAA?0:4;if(!mk(want))mk(0);},
  setShore(cv,rect){const gl=this.gl;gl.bindTexture(gl.TEXTURE_2D,this.shore);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);if(cv)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);if(rect)this.shoreRect=rect;},
  render(S){ // S: {env,cam:{e,t,fov},ents,water,time,focus,flash}
    const gl=this.gl,E=S.env,W=this.W,H=this.H,asp=W/H;const V=M4.look(S.cam.e,S.cam.t),Pj=M4.persp(S.cam.fov||.9,asp,.2,420);Pj[8]=this.shift||0;const VP=this.VP=M4.mul(Pj,V);
    const sun=nrm(E.sun),R=E.shR||24,f=S.focus||S.cam.t,q=R*2/1536;const LV0=M4.look(sun,[0,0,0],Math.abs(sun[1])>.98?[0,0,1]:[0,1,0]);let lf=M4.pt(LV0,f);lf=[Math.round(lf[0]/q)*q,Math.round(lf[1]/q)*q,lf[2]];
    LV0[12]=-lf[0];LV0[13]=-lf[1];LV0[14]-=lf[2]+0;const SVP=M4.mul(M4.ortho(R,-70,70),LV0);
    const G={uVP:VP,uEye:S.cam.e,uSun:sun,uSunC:E.sunC,uSkyA:E.skyA,uSkyB:E.skyB,uGnd:E.gnd,uFogC:E.fogC,uTime:S.time,uFog:E.fog,uNight:E.night?1:0,uSVP:SVP,uSh:0};
    const ents=S.ents.filter(e=>e&&e.mesh&&e.mesh.n&&!e.hide);const sm=e=>e.m||(M4.trs(e.x||0,e.y||0,e.z||0,e.rx||0,e.ry||0,e.rz||0,e.sx!=null?e.sx:(e.s!=null?e.s:1),e.sy!=null?e.sy:(e.s!=null?e.s:1),e.sz!=null?e.sz:(e.s!=null?e.s:1)));
    ents.forEach(e=>e._m=sm(e));
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.shF);gl.viewport(0,0,1536,1536);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(2,4);this.use(this.P.sh);this.set({uSVP:SVP});
    for(const e of ents){if(e.noSh||(e.alpha!=null&&e.alpha<.5))continue;this.set({uM:e._m,uDis:e.dis||0});gl.bindVertexArray(e.mesh.v);gl.drawArrays(gl.TRIANGLES,0,e.mesh.n);}gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.ms);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.shT);this.use(this.P.lit);this.set(G);
    const draw=e=>{this.set({uM:e._m,uTint:e.tint||[0,0,0,0],uEm:e.em||0,uGloss:e.gloss||0,uAlpha:e.alpha!=null?e.alpha:1,uDis:e.dis||0,uDisC:e.disC||[1,.6,.2]});gl.bindVertexArray(e.mesh.v);gl.drawArrays(gl.TRIANGLES,0,e.mesh.n);};
    for(const e of ents)if(e.alpha==null||e.alpha>=1)draw(e);
    gl.depthFunc(gl.LEQUAL);this.use(this.P.sky);this.set(G);this.set({uIVP:M4.inv(VP)});gl.bindVertexArray(this.vao0);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    if(S.water!=null){this.use(this.P.wat);this.set(G);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,this.shore);const r=this.shoreRect;this.set({uShore:1,uSR:r,uAmp:S.water,uWA:E.wA,uWB:E.wB});gl.activeTexture(gl.TEXTURE0);gl.bindVertexArray(this.wv);gl.drawArrays(gl.TRIANGLES,0,this.wn);}
    this.use(this.P.lit);this.set(G);for(const e of ents)if(e.alpha!=null&&e.alpha<1)draw(e);
    // 粒子
    const D=this.pd;let n=0;for(const p of this.parts){if(n>=this.MAXP)break;const o=n*10,k=p.l/p.L,fade=p.fi?Math.min(1,(1-k)*p.fi):1,al=Math.min(1,k*2.5)*fade*(p.a==null?1:p.a);D[o]=p.x;D[o+1]=p.y;D[o+2]=p.z;D[o+3]=p.s*(p.g?lerp(p.g,1,k):1);D[o+4]=p.c[0];D[o+5]=p.c[1];D[o+6]=p.c[2];D[o+7]=al;D[o+8]=p.k||0;D[o+9]=p.r||0;n++;}
    if(n){gl.bindBuffer(gl.ARRAY_BUFFER,this.pb);gl.bufferSubData(gl.ARRAY_BUFFER,0,D,0,n*10);gl.depthMask(false);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);this.use(this.P.pt);this.set(G);this.set({uPx:H/(2*Math.tan((S.cam.fov||.9)/2))*2});gl.bindVertexArray(this.pv);gl.drawArrays(gl.POINTS,0,n);gl.depthMask(true);}
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,this.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,this.T.f);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST);
    this.use(this.P.bl);gl.bindVertexArray(this.vao0);let src=this.T;this.B.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,src.t);this.set({uT:0,uPx2:[1/src.w,1/src.h],uTh:i?0:1.25});gl.drawArrays(gl.TRIANGLES,0,3);src=b;});
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);this.use(this.P.out);[this.T,this.B[1],this.B[2],this.B[4]].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t.t);});gl.activeTexture(gl.TEXTURE0);
    this.set({uT:0,uB1:1,uB2:2,uB3:3,uFade:S.fade==null?1:S.fade,uFlash:S.flash||0,uFlashC:S.flashC||[1,1,1]});gl.drawArrays(gl.TRIANGLES,0,3);},
  project(p){const c=M4.pt(this.VP,p);return {x:(c[0]/c[3]*.5+.5)*this.cv.clientWidth,y:(.5-c[1]/c[3]*.5)*this.cv.clientHeight,ok:c[3]>0};},
  ray(px,py){const I=M4.inv(this.VP),x=px/this.cv.clientWidth*2-1,y=1-py/this.cv.clientHeight*2,a=M4.pt(I,[x,y,-1]),b=M4.pt(I,[x,y,1]);const A=a.slice(0,3).map(v=>v/a[3]),B=b.slice(0,3).map(v=>v/b[3]);return {o:A,d:nrm(sub(B,A))};},
  // 粒子 k:0光 1星 2花びら 3あわ
  emit(n,f){for(let i=0;i<n;i++){if(this.parts.length>=this.MAXP)this.parts.shift();const p=Object.assign({x:0,y:0,z:0,vx:0,vy:0,vz:0,s:.2,c:[1,1,1],l:1,L:1,gy:0,dr:.98,k:0,r:0,vr:0},f(i));p.L=p.l;this.parts.push(p);}},
  stepParts(dt){const a=this.parts;let j=0;for(let i=0;i<a.length;i++){const p=a[i];p.l-=dt;if(p.l<=0)continue;p.vy-=p.gy*dt;const d=Math.pow(p.dr,dt*60);p.vx*=d;p.vy*=d;p.vz*=d;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.r+=p.vr*dt;a[j++]=p;}a.length=j;}
};
const rnd=(a=1,b)=>b==null?Math.random()*a:a+Math.random()*(b-a);
function burst(x,y,z,c,n=40,o={}){const col=(Array.isArray(c)?c:[c]).map(lin);GX.emit(n,()=>{const a=rnd(TAU),b=rnd(-.4,1),v=rnd(.3,1)*(o.v||6),q=col[Math.random()*col.length|0],h=o.h==null?2.2:o.h;return {x:x+rnd(-.3,.3)*(o.w||1),y,z:z+rnd(-.3,.3)*(o.w||1),vx:Math.cos(a)*v*.7,vy:b*v+1,vz:Math.sin(a)*v*.7,s:rnd(.12,.34)*(o.s||1),c:q.map(t=>t*h),l:rnd(.5,1.3)*(o.l||1),gy:o.gy==null?5:o.gy,k:o.k==null?(Math.random()<.3?1:0):o.k,vr:rnd(-5,5),r:rnd(6),dr:.96};});}

/* ---------- 立体漢字 ---------- */
const KFONT='"Klee One","YuKyokasho","UD デジタル 教科書体 N-R","Hiragino Maru Gothic ProN","Noto Serif CJK JP",serif';
const kCache={};
function glyphField(ch,N=56,weight=600){const c=document.createElement('canvas');c.width=c.height=N*2;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#000';g.fillRect(0,0,N*2,N*2);g.fillStyle='#fff';g.strokeStyle='#fff';g.lineWidth=N*.035;g.lineJoin='round';g.font=`${weight} ${N*1.72/Math.max(1,ch.length*.98)}px ${KFONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(ch,N,N*1.05);g.strokeText(ch,N,N*1.05);
  const d=g.getImageData(0,0,N*2,N*2).data,f=new Float32Array((N+1)*(N+1));for(let y=0;y<=N;y++)for(let x=0;x<=N;x++){let s=0,n=0;for(let a=-1;a<1;a++)for(let b=-1;b<1;b++){const X=x*2+a,Y=y*2+b;if(X>=0&&Y>=0&&X<N*2&&Y<N*2)s+=d[(Y*N*2+X)*4];n++;}f[y*(N+1)+x]=s/n/255;}return f;}
function kanjiMesh(ch,col=0xffae22,side=0xa8480c){const key=ch+col;if(kCache[key])return kCache[key];const N=56,f=glyphField(ch,N),g=new Geo(),D=.11,F=lin(col),S=lin(side),T=.42;
  const P=(x,y,z)=>[(x/N-.5),(.5-y/N),z],at=(x,y)=>f[y*(N+1)+x];
  for(let y=0;y<N;y++){let run=-1;for(let x=0;x<=N;x++){const full=x<N&&at(x,y)>T&&at(x+1,y)>T&&at(x,y+1)>T&&at(x+1,y+1)>T;if(full){if(run<0)run=x;continue;}
    if(run>=0){g.quad(P(run,y+1,D),P(x,y+1,D),P(x,y,D),P(run,y,D),F);g.quad(P(run,y,-D),P(x,y,-D),P(x,y+1,-D),P(run,y+1,-D),F);run=-1;}
    if(x===N)break;const cs=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]],vs=cs.map(c=>at(c[0],c[1])),poly=[],iso=[];if(vs.every(v=>v<=T))continue;
    for(let i=0;i<4;i++){const j=(i+1)&3;if(vs[i]>T)poly.push(cs[i]);if((vs[i]>T)!==(vs[j]>T)){const t=(T-vs[i])/(vs[j]-vs[i]),q=[lerp(cs[i][0],cs[j][0],t),lerp(cs[i][1],cs[j][1],t)];q.out=vs[i]>T;poly.push(q);iso.push(q);}}
    for(let i=1;i<poly.length-1;i++){g.tri(P(...poly[0],D),P(...poly[i+1],D),P(...poly[i],D),F);g.tri(P(...poly[0],-D),P(...poly[i],-D),P(...poly[i+1],-D),F);}
    for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];if(a.out===true&&b.out===false){g.quad(P(...a,D),P(...b,D),P(...b,-D),P(...a,-D),F,F,S,S);}}}}
  const m=g.mesh();m.keep=true;return kCache[key]=m;}
