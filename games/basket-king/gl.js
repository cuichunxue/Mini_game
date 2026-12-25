/* gl.js ─ 1 ON 1 BASKET KING 用の小さな3Dエンジン(WebGL2・外部ライブラリなし) */
'use strict';
const M4 = {
  mul(a, b, o = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
      o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
    return o;
  },
  persp(fov, asp, n, f) { const t = 1/Math.tan(fov/2); return new Float32Array([t/asp,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]); },
  ortho(s, n, f) { return new Float32Array([1/s,0,0,0, 0,1/s,0,0, 0,0,2/(n-f),0, 0,0,(f+n)/(n-f),1]); },
  look(e, c, u = [0,1,0]) {
    const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(u, z)), y = V.cross(z, x);
    return new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1]);
  },
  basis(x, y, z, p) { return new Float32Array([x[0],x[1],x[2],0, y[0],y[1],y[2],0, z[0],z[1],z[2],0, p[0],p[1],p[2],1]); },
  trs(p, yaw = 0, s = 1) { const c = Math.cos(yaw)*s, n = Math.sin(yaw)*s; return new Float32Array([c,0,-n,0, 0,s,0,0, n,0,c,0, p[0],p[1],p[2],1]); },
  scale(m, x, y, z) { const o = new Float32Array(m); for (let i = 0; i < 3; i++) { o[i]*=x; o[4+i]*=y; o[8+i]*=z; } return o; },
  pt(m, p) { return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]]; },
  rot(ax, a) { const c = Math.cos(a), s = Math.sin(a), t = 1-c, [x,y,z] = ax;
    return new Float32Array([t*x*x+c,t*x*y+s*z,t*x*z-s*y,0, t*x*y-s*z,t*y*y+c,t*y*z+s*x,0, t*x*z+s*y,t*y*z-s*x,t*z*z+c,0, 0,0,0,1]); },
  move(x, y, z) { return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]); }
};
const V = {
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  len:a=>Math.hypot(a[0],a[1],a[2]), norm:a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]},
  lerp:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
};
const hex = h => [1,3,5].map(i => Math.pow(parseInt(h.slice(i,i+2),16)/255, 2.2));

/* ── 形状づくり:頂点 = 位置3 法線3 UV2 色3+発光1 ── */
class Geo {
  constructor() { this.v = []; this.i = []; }
  get n() { return this.v.length/12; }
  vert(p, n, u=0, v=0, c=[1,1,1], e=0) { this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],u,v,c[0],c[1],c[2],e); return this.n-1; }
  // 楕円断面をつないだ形 rows:[y, rx, rz, zずれ]
  loft(rows, seg = 16, c, e = 0, m = null, pow = 1) {
    const b = this.n, R = rows.length;
    for (let r = 0; r < R; r++) for (let s = 0; s <= seg; s++) {
      const a = s/seg*Math.PI*2, [y,rx,rz=rx,oz=0] = rows[r];
      const sg = t => Math.sign(t)*Math.pow(Math.abs(t), pow), sx = -sg(Math.sin(a)), cz = -sg(Math.cos(a));
      const p0 = rows[Math.max(0,r-1)], p1 = rows[Math.min(R-1,r+1)], dy = p1[0]-p0[0], dr = ((p1[1]+(p1[2]??p1[1]))-(p0[1]+(p0[2]??p0[1])))/2;
      const ady = Math.max(Math.abs(dy), .012);
      let n = [sx*ady/Math.max(rx,.02)*(rx+rz)/2, -dr, cz*ady/Math.max(rz,.02)*(rx+rz)/2];
      
      if (rx < 1e-4 && rz < 1e-4) n = [0, r ? 1 : -1, 0];
      let p = [sx*rx, y, cz*rz+oz]; n = V.norm(n);
      if (m) { p = M4.pt(m, p); n = V.norm(V.sub(M4.pt(m, n), [m[12],m[13],m[14]])); }
      this.vert(p, n, s/seg, r/(R-1), c, e);
    }
    const w = seg+1;
    for (let r = 0; r < R-1; r++) for (let s = 0; s < seg; s++) { const a = b+r*w+s; this.i.push(a,a+w,a+1, a+1,a+w,a+w+1); }
    return this;
  }
  sphere(r, c, e=0, m=null, seg=16) { const rows=[]; for (let k=0;k<=seg/2;k++){const a=-Math.PI/2+k/(seg/2)*Math.PI; rows.push([Math.sin(a)*r, Math.cos(a)*r]);} return this.loft(rows, seg, c, e, m); }
  box(x0,y0,z0,x1,y1,z1,c,e=0,us=0) {
    const F=[[[1,0,0],[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],z1-z0,y1-y0],[[-1,0,0],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],z1-z0,y1-y0],
      [[0,1,0],[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],0,0],[[0,-1,0],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],0,0],
      [[0,0,1],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],x1-x0,y1-y0],[[0,0,-1],[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],x1-x0,y1-y0]];
    for (const [n,q,w,h] of F) { const uw=us?w*us:1, vh=us?h*us:1, b=this.n; q.forEach((p,k)=>this.vert(p,n,(k==1||k==2)?uw:0,k>1?vh:0,c,e)); this.i.push(b,b+1,b+2,b,b+2,b+3); }
    return this;
  }
  tube(a, b, r, c, e=0, seg=8, r2=r) {
    const y=V.sub(b,a), L=V.len(y), d=V.norm(y), x=V.norm(V.cross(Math.abs(d[1])>.9?[1,0,0]:[0,1,0],d)), z=V.cross(x,d);
    return this.loft([[0,r],[L,r2]], seg, c, e, M4.basis(x,d,z,a));
  }
  torus(R, r, c, e=0, y=0, S=32, T=8) {
    const b=this.n;
    for (let i=0;i<=S;i++) for (let j=0;j<=T;j++) { const a=i/S*Math.PI*2, t=j/T*Math.PI*2, n=[Math.cos(a)*Math.cos(t),Math.sin(t),Math.sin(a)*Math.cos(t)];
      this.vert([Math.cos(a)*R+n[0]*r, y+n[1]*r, Math.sin(a)*R+n[2]*r], n, 0,0,c,e); }
    for (let i=0;i<S;i++) for (let j=0;j<T;j++) { const a=b+i*(T+1)+j; this.i.push(a,a+1,a+T+1,a+1,a+T+2,a+T+1); }
    return this;
  }
  quad(p, n, c, e=0, uw=1, vh=1) { const b=this.n; p.forEach((q,k)=>this.vert(q,n,(k==1||k==2)?uw:0,k>1?vh:0,c,e)); this.i.push(b,b+1,b+2,b,b+2,b+3); return this; }
}

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec4 aC;
uniform mat4 uVP,uM,uLM; uniform float uTime,uBob;
out vec3 vP,vN; out vec2 vU; out vec4 vC; out vec4 vL;
void main(){ vec3 p=aP;
 if(uBob>0.){ float k=max(0.,sin(uTime*(5.+fract(aU.x*7.3)*3.)+aU.x*40.)); p.y+=k*uBob*.32; }
 vec4 w=uM*vec4(p,1.); vP=w.xyz; mat3 m=mat3(uM); vN=m*(aN/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))); vU=aU; vC=aC; vL=uLM*w; gl_Position=uVP*w; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP,vN; in vec2 vU; in vec4 vC; in vec4 vL; out vec4 o;
uniform vec4 uCol; uniform sampler2D uTex; uniform sampler2DShadow uSh; uniform sampler2D uRf; uniform vec2 uRes; uniform float uRefl,uClip,uCloth; uniform float uTexOn,uGloss,uRim,uTime,uFogD,uPool,uWin; uniform int uMode;
uniform vec3 uEye,uL,uKey,uSky,uGnd,uFog,uRimC;
float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
void main(){
 if(uClip>0.&&vP.y<.02) discard;
 vec3 N=normalize(vN), N0=N, E=normalize(uEye-vP);
 if(uCloth>0.){ float a=vU.x*6.2832; vec2 q=vec2(cos(a),sin(a)); float h=(vn(q*3.+vec2(vU.y*2.,vU.y*5.))+.5*vn(q*7.+vU.y*9.))*uCloth; vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,N),r2=cross(N,dx); float det=dot(dx,r1); N=normalize(abs(det)*N-sign(det)*(dFdx(h)*r1+dFdy(h)*r2)+N*1e-9); }
 if(uMode==4){ float f=pow(1.-abs(dot(N,E)),1.6); o=vec4(uCol.rgb,uCol.a*(.18+f)); return; }
 vec3 b=vC.rgb*uCol.rgb; float em=vC.a+uCol.a, al=1.;
 if(uTexOn>0.){ vec4 t=texture(uTex,vU); vec3 tc=pow(t.rgb,vec3(2.2)); if(uMode==2){ b=tc; al=t.a; } else b=mix(b,tc,t.a); }
 if(uMode==3 && abs(N.y)<.5){ vec2 c=floor(vU), f=fract(vU); float r=h2(c+floor(vC.r*917.)); float w=step(.18,f.x)*step(f.x,.8)*step(.25,f.y)*step(f.y,.8);
   if(r<uWin){ em=w*(.45+.55*h2(c+3.)); b=mix(b,mix(vec3(1.,.62,.28),vec3(.62,.82,1.),step(.72,h2(c+9.))),w);} else b*=1.-.35*w; }
 vec3 p=vL.xyz*.5+.5; p.z-=.0016; float sh=0.;
 if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.&&p.z<1.){ float s=1./2048.; for(int i=0;i<4;i++){ vec2 d=(vec2(i&1,i>>1)-.5)*1.5*s; sh+=texture(uSh,vec3(p.xy+d,p.z)); } sh*=.25; } else sh=1.;
 float nl=dot(N,uL), k=mix(max(nl,0.),max(nl*.7+.3,0.),step(.01,uRim)*.55)*mix(1.,sh,step(0.,nl));
 float pool=mix(1.,smoothstep(17.,3.,length(vP.xz-vec2(0.,4.5))),uPool);
 vec3 c=b*(mix(uGnd,uSky,N.y*.5+.5)+uKey*k*pool);
 if(uCloth<0.){ float q=nl*3.2-.35; c+=b*vec3(.42,.09,.04)*exp(-q*q)*(.35+.65*sh); }
 float pud=0.; if(uRefl>0.){ pud=smoothstep(.42,.62,vn(vP.xz*.42)*.7+vn(vP.xz*1.3)*.3); c*=1.-.45*pud*uRefl; }
 vec3 H=normalize(uL+E); float sp=pow(max(dot(N,H),0.),mix(12.,90.,uGloss))*uGloss*sh*pool; c+=uKey*sp*.55;
 float fr=pow(1.-max(dot(N0,E),0.),3.); c+=uRimC*fr*uRim;
 c+=fr*uSky*uGloss*.35;
 if(uRefl>0.){ vec2 w=(vec2(vn(vP.xz*9.+uTime*.6),vn(vP.zx*9.-uTime*.5))-.5)*mix(.03,.006,pud); vec3 rf=pow(texture(uRf,gl_FragCoord.xy/uRes+w).rgb,vec3(2.2)); c+=rf*uRefl*mix(.22,1.,pud)*(.22+.78*pow(1.-max(E.y,0.),2.5))*1.5; }
 c=mix(c,b*1.55,clamp(em,0.,1.));
 float d=length(vP-uEye); c=mix(c,uFog,(1.-exp(-pow(d*uFogD,1.6)))*(1.-clamp(em,0.,1.)*.6));
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.2));
 o=uMode==2?vec4(c,al):vec4(c,clamp(em*.9+sp*.25,0.,1.)); }`;
const SVS = `#version 300 es
layout(location=0) in vec3 aP; uniform mat4 uVP,uM; void main(){ gl_Position=uVP*uM*vec4(aP,1.); }`;
const SFS = `#version 300 es
precision mediump float; void main(){}`;
const QVS = `#version 300 es
out vec2 u; void main(){ u=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(u*2.-1.,.9999,1.); }`;
const SKY = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform vec3 uR,uU,uF,uT,uH,uB,uSun,uSunC; uniform float uStar,uTime;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
void main(){ vec2 q=u*2.-1.; vec3 d=normalize(uF+uR*q.x+uU*q.y); float y=d.y;
 vec3 c=mix(uH,uT,smoothstep(0.,.55,y)); c=mix(c,uB,smoothstep(.02,-.12,y));
 vec2 cp=d.xz/max(y+.12,.05)*1.4; float cl=n(cp+uTime*.01)*.6+n(cp*2.3)*.3+n(cp*5.)*.15; cl=smoothstep(.52,.9,cl)*smoothstep(.02,.25,y);
 c=mix(c,mix(uH,uSunC,.45),cl*.55);
 float s=max(dot(d,uSun),0.); c+=uSunC*(pow(s,8.)*.25+pow(s,300.)*1.5);
 vec2 g=vec2(atan(d.x,d.z)*60.,y*90.); float st=step(.985,h(floor(g)))*smoothstep(.5,.0,length(fract(g)-.5)); c+=st*uStar*smoothstep(.1,.4,y);
 o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),pow(s,300.)*.6); }`;
const FXV = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aU; layout(location=2) in vec4 aC; uniform mat4 uVP; out vec3 vU; out vec4 vC;
void main(){ vU=aU; vC=aC; gl_Position=uVP*vec4(aP,1.); }`;
const FXF = `#version 300 es
precision highp float; in vec3 vU; in vec4 vC; out vec4 o;
void main(){ float r=length(vU.xy),a=1.; int s=int(vU.z+.5);
 if(s==0) a=pow(max(0.,1.-r),1.8); else if(s==1) a=smoothstep(1.,.95,r)*smoothstep(.78,.86,r); else if(s==2) a=pow(max(0.,1.-abs(vU.y)),1.5)*(1.-vU.x*vU.x);
 else if(s==4){ float t=abs(vU.y)-vU.x; a=smoothstep(-.12,-.02,t)*smoothstep(.62,.5,t)*step(abs(vU.y),.95); }
 else if(s==5) a=pow(max(0.,1.-abs(vU.y)),.8); else if(s==6) a=smoothstep(1.,.2,r)*smoothstep(.0,.9,r)*1.3;
 o=vec4(vC.rgb,vC.a*a); if(o.a<.004) discard; }`;
const BLUR = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uT; uniform vec2 uD; uniform float uFirst;
vec3 g(vec2 p){ vec4 t=texture(uT,p); return uFirst>0.?t.rgb*t.a:t.rgb; }
void main(){ vec3 c=g(u)*.227; c+=(g(u+uD*1.38)+g(u-uD*1.38))*.316; c+=(g(u+uD*3.23)+g(u-uD*3.23))*.0703; o=vec4(c,1.); }`;
const COMP = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uT,uB,uD,uA,uS; uniform float uDof,uFoc,uAO; uniform float uZone,uFlash,uTime,uSpd,uDim,uSlow; uniform vec2 uAsp; uniform vec3 uTint;
float h(float p){ return fract(sin(p*127.1)*43758.5); }
void main(){ vec2 q=(u-.5); float r=length(q*uAsp); vec2 off=q*(.004*uSlow+.006*uZone)*r*2.;
 vec3 c=vec3(texture(uT,u+off).r,texture(uT,u).g,texture(uT,u-off).b); vec3 b=texture(uB,u).rgb;
 float z=.25*240./(240.-texture(uD,u).r*239.75);
 if(uAO>0.){ vec2 s=1./vec2(textureSize(uA,0)); float a=0.; for(int i=0;i<4;i++) a+=texture(uA,u+(vec2(i&1,i>>1)*2.-1.)*s).r; c*=mix(1.,a*.25,(1.-texture(uT,u).a)*uAO); }
 if(uDof>0.) c=mix(c,texture(uS,u).rgb,uDof*smoothstep(.12,.9,abs(z-uFoc)/(uFoc*1.1)));
 c+=b*(1.1+uZone*.25);
 float g=dot(c,vec3(.3,.59,.11)); c=mix(c,mix(vec3(g),c,.55)*vec3(.52,.72,1.04)+vec3(0.,.012,.045),uZone*.8); c=mix(c,vec3(g)*vec3(1.05,1.,.95),uSlow*.35);
 float a=atan(q.y*uAsp.y,q.x*uAsp.x); float k=floor((a+3.1416)*24.); float t=h(k+floor(uTime*18.)); float ln=smoothstep(.93,1.,t)*smoothstep(.28,.75,r+h(k)*.1)*smoothstep(.5,.0,abs(fract((a+3.1416)*24.)-.5)); c+=ln*uSpd*mix(vec3(1.),vec3(.5,.85,1.),uZone)*.55;
 c*=1.-smoothstep(.35,1.05,r)*(.42+.2*uZone); c=mix(c,uTint,uFlash); c*=1.-uDim; o=vec4(c,1.); }`;

const AOF = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uD; uniform vec2 uTf;
vec3 P(vec2 q){ vec2 S=vec2(textureSize(uD,0)); q=(floor(clamp(q,vec2(0.),vec2(.9999))*S)+.5)/S; float z=.25*240./(240.-texture(uD,q).r*239.75); return vec3((q*2.-1.)*uTf*z,-z); }
void main(){ vec2 S0=vec2(textureSize(uD,0)), c=(floor(u*S0-.25)+.5)/S0; vec3 p=P(c); if(-p.z>45.){ o=vec4(1.); return; } vec2 e=1./vec2(textureSize(uD,0)); vec3 xr=P(c+vec2(e.x,0.))-p,xl=p-P(c-vec2(e.x,0.)),yu=P(c+vec2(0.,e.y))-p,yd=p-P(c-vec2(0.,e.y)); vec3 n=normalize(cross(abs(xr.z)<abs(xl.z)?xr:xl,abs(yu.z)<abs(yd.z)?yu:yd)); vec2 ip=mod(gl_FragCoord.xy,4.); float r0=fract(52.98*fract(dot(floor(ip),vec2(.0671,.00584))*37.)), s=0.;
 for(int i=0;i<11;i++){ float k=(float(i)+.5)/11., a=(k*3.+r0)*6.2832; vec2 d=vec2(cos(a),sin(a))*k*.42/(-p.z)/uTf*.5; vec3 v=P(c+d)-p; float l=dot(v,v); s+=max(0.,dot(v,n)-.02-.005*-p.z)/(l+.012)*step(l,.36); }
 o=vec4(vec3(clamp(1.-s*.052,.25,1.)),1.); }`;
class Engine {
  constructor(cv) {
    this.cv = cv; const g = this.g = cv.getContext('webgl2', { antialias:false, alpha:false, powerPreference:'high-performance' });
    if (!g) throw new Error('webgl2');
    this.main = this.prog(VS, FS); this.shp = this.prog(SVS, SFS); this.sky = this.prog(QVS, SKY); this.fxp = this.prog(FXV, FXF); this.blur = this.prog(QVS, BLUR); this.comp = this.prog(QVS, COMP); this.aop = this.prog(QVS, AOF); this.hq = true;
    this.vao0 = g.createVertexArray();
    // 影
    this.sht = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.sht); g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, 2048, 2048);
    for (const [k,v] of [[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_COMPARE_MODE,g.COMPARE_REF_TO_TEXTURE],[g.TEXTURE_COMPARE_FUNC,g.LEQUAL],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D,k,v);
    this.shf = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.shf); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, this.sht, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE);
    // エフェクト用の動的バッファ
    this.fxN = 0; this.fxMax = 9000; this.fxd = new Float32Array(this.fxMax*10); this.fxa = []; this.fxb = [];
    this.fxv = g.createVertexArray(); g.bindVertexArray(this.fxv); this.fxbuf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.fxbuf); g.bufferData(g.ARRAY_BUFFER, this.fxd.byteLength, g.DYNAMIC_DRAW);
    [[0,3,0],[1,3,12],[2,4,24]].forEach(([l,n,o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l,n,g.FLOAT,false,40,o); });
    g.bindVertexArray(null); this.white = this.tex(null); this.scale = 1; this.list = []; this.ghosts = []; this.w = 0;
  }
  prog(v, f) { const g=this.g, p=g.createProgram(); for (const [t,s] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]) { const sh=g.createShader(t); g.shaderSource(sh,s); g.compileShader(sh); if(!g.getShaderParameter(sh,g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(sh)+s.slice(0,120)); g.attachShader(p,sh); }
    g.linkProgram(p); if(!g.getProgramParameter(p,g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    const u={}, n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS); for(let i=0;i<n;i++){const a=g.getActiveUniform(p,i); u[a.name]=g.getUniformLocation(p,a.name);} return {p,u}; }
  mesh(geo) { const g=this.g, m={n:geo.i.length, a:g.createVertexArray()}; g.bindVertexArray(m.a); const b=g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER,b); g.bufferData(g.ARRAY_BUFFER,new Float32Array(geo.v),g.STATIC_DRAW);
    [[0,3,0],[1,3,12],[2,2,24],[3,4,32]].forEach(([l,n,o])=>{g.enableVertexAttribArray(l);g.vertexAttribPointer(l,n,g.FLOAT,false,48,o);});
    const e=g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,e); g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint32Array(geo.i),g.STATIC_DRAW); g.bindVertexArray(null); m.free=()=>{g.deleteBuffer(b);g.deleteBuffer(e);g.deleteVertexArray(m.a);}; return m; }
  tex(cv, rep=false) { const g=this.g, t=g.createTexture(); g.bindTexture(g.TEXTURE_2D,t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,true);
    if(cv){ g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,cv); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR); const x=g.getExtension('EXT_texture_filter_anisotropic'); if(x) g.texParameterf(g.TEXTURE_2D,x.TEXTURE_MAX_ANISOTROPY_EXT,8); }
    else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,rep?g.REPEAT:g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,rep?g.REPEAT:g.CLAMP_TO_EDGE); return t; }
  resize(w, h) {
    if (this.w===w && this.h===h) return; const g=this.g; this.w=w; this.h=h; this.cv.width=w; this.cv.height=h;
    if (this.res) this.res.forEach(f=>f()); this.res=[];
    const smp=Math.min(4,g.getParameter(g.MAX_SAMPLES)), rb=(f)=>{const r=g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER,r); g.renderbufferStorageMultisample(g.RENDERBUFFER,smp,f,w,h); this.res.push(()=>g.deleteRenderbuffer(r)); return r;};
    this.msf=g.createFramebuffer(); const c=rb(g.RGBA8), d=rb(g.DEPTH_COMPONENT24); g.bindFramebuffer(g.FRAMEBUFFER,this.msf); g.framebufferRenderbuffer(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.RENDERBUFFER,c); g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,d); const ms=this.msf; this.res.push(()=>g.deleteFramebuffer(ms));
    const rt=(w,h)=>{const t=g.createTexture(); g.bindTexture(g.TEXTURE_2D,t); g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,w,h); for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D,k,g.LINEAR); for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE); const f=g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER,f); g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0); this.res.push(()=>{g.deleteTexture(t);g.deleteFramebuffer(f);}); return {t,f,w,h};};
    this.rt=rt(w,h); const dt=g.createTexture(); g.bindTexture(g.TEXTURE_2D,dt); g.texStorage2D(g.TEXTURE_2D,1,g.DEPTH_COMPONENT24,w,h); for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D,k,g.NEAREST); for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE); g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,dt,0); this.dt=dt; this.res.push(()=>g.deleteTexture(dt));
    this.ao=rt(w>>1||1,h>>1||1); this.s1=rt(w>>2||1,h>>2||1); this.s2=rt(w>>2||1,h>>2||1); this.rf=rt(w>>1||1,h>>1||1); const rd=g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER,rd); g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,w>>1||1,h>>1||1); g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,rd); this.res.push(()=>g.deleteRenderbuffer(rd));
    const q=5; this.b1=rt(Math.max(2,w/q|0),Math.max(2,h/q|0)); this.b2=rt(this.b1.w,this.b1.h);
  }
  draw(mesh, m, o = {}) { this.list.push({mesh, m, o}); }
  /* エフェクト四角形。add=true で加算 */
  q(add, a, b, c, d, shape, col, al) { (add?this.fxb:this.fxa).push([a,b,c,d,shape,col,al]); }
  bill(add, p, sx, sy, shape, col, al, rot=0) { const c=Math.cos(rot),s=Math.sin(rot),R=this.R,U=this.U, x=V.add(V.mul(R,c*sx),V.mul(U,s*sx)), y=V.add(V.mul(R,-s*sy),V.mul(U,c*sy)); this.q(add,V.sub(V.sub(p,x),y),V.sub(V.add(p,x),y),V.add(V.add(p,x),y),V.add(V.sub(p,x),y),shape,col,al); }
  floor(add, x, z, rx, rz, shape, col, al, rot=0, y=.015) { const c=Math.cos(rot),s=Math.sin(rot), f=(u,v)=>[x+u*rx*c+v*rz*s,y,z-u*rx*s+v*rz*c]; this.q(add,f(-1,-1),f(1,-1),f(1,1),f(-1,1),shape,col,al); }
  line(add, a, b, w, col, al, shape=5) { const d=V.sub(b,a), n=V.norm(V.cross(d,V.sub(this.eye,a))), o=V.mul(n,w); this.q(add,V.sub(a,o),V.sub(b,o),V.add(b,o),V.add(a,o),shape,col,al); }
  camera(eye, at, fov, roll=0) { this.eye=eye; const up=[Math.sin(roll),Math.cos(roll),0]; this.view=M4.look(eye,at,up); const v=this.view; this.R=[v[0],v[4],v[8]]; this.U=[v[1],v[5],v[9]]; this.F=[-v[2],-v[6],-v[10]]; this.fov=fov; this.VP=M4.mul(M4.persp(fov,this.w/this.h,.25,240),v); }
  project(p) { const m=this.VP, x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]; return [(x/w*.5+.5),(.5-y/w*.5),w]; }
  render(env, post) {
    const g=this.g, L=V.norm(env.sun), fc=env.focus||[0,0,4];
    for (const i of [1,2,0]) { g.activeTexture(g.TEXTURE0+i); g.bindTexture(g.TEXTURE_2D,null); }
    const LM=M4.mul(M4.ortho(9.5,.1,60),M4.look(V.add(fc,V.mul(L,28)),fc,[0,1,.01]));
    g.enable(g.DEPTH_TEST); g.disable(g.BLEND); g.depthMask(true);
    g.bindFramebuffer(g.FRAMEBUFFER,this.shf); g.viewport(0,0,2048,2048); g.clear(g.DEPTH_BUFFER_BIT); g.useProgram(this.shp.p); g.uniformMatrix4fv(this.shp.u.uVP,false,LM); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5,3);
    for (const {mesh,m,o} of this.list) if(!o.noShadow){ g.uniformMatrix4fv(this.shp.u.uM,false,m); g.bindVertexArray(mesh.a); g.drawElements(g.TRIANGLES,mesh.n,g.UNSIGNED_INT,0); }
    g.disable(g.POLYGON_OFFSET_FILL);
    const refl=this.hq?env.refl||0:0, tf=Math.tan(this.fov/2), s=this.sky.u, u=this.main.u; let mir=false;
    const begin=()=>{ const y=mir?-1:1, fl=v=>[v[0],v[1]*y,v[2]], VP=mir?M4.scale(this.VP,1,-1,1):this.VP;
      g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT); g.useProgram(this.sky.p); g.depthMask(false); g.bindVertexArray(this.vao0);
      g.uniform3fv(s.uF,fl(this.F)); g.uniform3fv(s.uR,fl(V.mul(this.R,tf*this.w/this.h))); g.uniform3fv(s.uU,fl(V.mul(this.U,tf))); g.uniform3fv(s.uT,env.top); g.uniform3fv(s.uH,env.hor); g.uniform3fv(s.uB,env.fog); g.uniform3fv(s.uSun,V.norm(env.disc)); g.uniform3fv(s.uSunC,env.discC); g.uniform1f(s.uStar,env.star); g.uniform1f(s.uTime,env.time);
      g.drawArrays(g.TRIANGLES,0,3); g.depthMask(true);
      g.useProgram(this.main.p); g.uniformMatrix4fv(u.uVP,false,VP); g.uniformMatrix4fv(u.uLM,false,LM); g.uniform1f(u.uTime,env.time); g.uniform1f(u.uClip,mir?1:0); g.uniform2f(u.uRes,this.w,this.h);
      g.uniform3fv(u.uEye,fl(this.eye)); g.uniform3fv(u.uL,L); g.uniform3fv(u.uKey,env.key); g.uniform3fv(u.uSky,env.amb); g.uniform3fv(u.uGnd,env.gnd); g.uniform3fv(u.uFog,env.fog); g.uniform1f(u.uFogD,env.fogD); g.uniform1f(u.uPool,env.pool); g.uniform1f(u.uWin,env.win);
      g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D,refl&&!mir?this.rf.t:this.white); g.uniform1i(u.uRf,2); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D,this.sht); g.uniform1i(u.uSh,1); g.activeTexture(g.TEXTURE0); g.uniform1i(u.uTex,0); };
    const one=({mesh,m,o})=>{ g.uniformMatrix4fv(u.uM,false,m); const c=o.col||[1,1,1]; g.uniform4f(u.uCol,c[0],c[1],c[2],o.em||0); g.uniform1f(u.uGloss,o.gloss||0); g.uniform1f(u.uRim,o.rim||0); g.uniform3fv(u.uRimC,o.rimC||env.rimC); g.uniform1f(u.uBob,o.bob||0); g.uniform1f(u.uCloth,o.cloth||0); g.uniform1f(u.uRefl,!mir&&refl&&o.floor?refl:0); g.uniform1i(u.uMode,o.mode||0); g.uniform1f(u.uTexOn,o.tex?1:0); g.bindTexture(g.TEXTURE_2D,o.tex||this.white); g.bindVertexArray(mesh.a); g.drawElements(g.TRIANGLES,mesh.n,g.UNSIGNED_INT,0); };
    if (refl) { mir=true; g.bindFramebuffer(g.FRAMEBUFFER,this.rf.f); g.viewport(0,0,this.rf.w,this.rf.h); begin(); for (const d of this.list) if(d.o.mode!==2&&!d.o.floor) one(d); mir=false; }
    g.bindFramebuffer(g.FRAMEBUFFER,this.msf); g.viewport(0,0,this.w,this.h); begin();
    for (const d of this.list) if(d.o.mode!==2) one(d);
    g.enable(g.BLEND); g.depthMask(false); g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE); for (const d of this.list) if(d.o.mode===2) one(d);
    g.blendColor(0,0,0,.16); g.blendFuncSeparate(g.SRC_ALPHA,g.ONE,g.CONSTANT_ALPHA,g.ONE);
    if (this.ghosts.length) { g.uniform1i(u.uMode,4); g.uniform1f(u.uBob,0); for(const {mesh,m,col,a} of this.ghosts){ g.uniformMatrix4fv(u.uM,false,m); g.uniform4f(u.uCol,col[0],col[1],col[2],a); g.bindVertexArray(mesh.a); g.drawElements(g.TRIANGLES,mesh.n,g.UNSIGNED_INT,0);} }
    // エフェクト
    const all=this.fxa.concat(this.fxb).slice(0,this.fxMax/6|0), D=this.fxd; let k=0; const UV=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]], ix=[0,1,2,0,2,3];
    for(const f of all) for(let i=0;i<6;i++){ const p=f[ix[i]]; D[k++]=p[0];D[k++]=p[1];D[k++]=p[2];D[k++]=UV[i][0];D[k++]=UV[i][1];D[k++]=f[4];D[k++]=f[5][0];D[k++]=f[5][1];D[k++]=f[5][2];D[k++]=f[6]; }
    if(k){ g.useProgram(this.fxp.p); g.uniformMatrix4fv(this.fxp.u.uVP,false,this.VP); g.bindVertexArray(this.fxv); g.bindBuffer(g.ARRAY_BUFFER,this.fxbuf); g.bufferSubData(g.ARRAY_BUFFER,0,D.subarray(0,k));
      const na=Math.min(this.fxa.length,all.length), nb=all.length-na; g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE); if(na) g.drawArrays(g.TRIANGLES,0,na*6); g.blendColor(0,0,0,.16); g.blendFuncSeparate(g.SRC_ALPHA,g.ONE,g.CONSTANT_ALPHA,g.ONE); if(nb) g.drawArrays(g.TRIANGLES,na*6,nb*6); }
    g.disable(g.BLEND); g.depthMask(true); this.list.length=0; this.fxa.length=0; this.fxb.length=0; this.ghosts.length=0;
    // 仕上げ
    g.bindFramebuffer(g.READ_FRAMEBUFFER,this.msf); g.bindFramebuffer(g.DRAW_FRAMEBUFFER,this.rt.f); g.blitFramebuffer(0,0,this.w,this.h,0,0,this.w,this.h,g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT,g.NEAREST);
    g.disable(g.DEPTH_TEST); g.bindVertexArray(this.vao0);
    if (this.hq) { g.useProgram(this.aop.p); g.bindFramebuffer(g.FRAMEBUFFER,this.ao.f); g.viewport(0,0,this.ao.w,this.ao.h); g.bindTexture(g.TEXTURE_2D,this.dt); g.uniform1i(this.aop.u.uD,0); g.uniform2f(this.aop.u.uTf,tf*this.w/this.h,tf); g.drawArrays(g.TRIANGLES,0,3); }
    g.useProgram(this.blur.p); const b=this.blur.u; g.uniform1i(b.uT,0); g.viewport(0,0,this.b1.w,this.b1.h);
    const pass=(src,dst,x,y,f)=>{ g.bindFramebuffer(g.FRAMEBUFFER,dst.f); g.viewport(0,0,dst.w,dst.h); g.bindTexture(g.TEXTURE_2D,src.t); g.uniform2f(b.uD,x/dst.w,y/dst.h); g.uniform1f(b.uFirst,f); g.drawArrays(g.TRIANGLES,0,3); };
    pass(this.rt,this.b1,1,0,1); pass(this.b1,this.b2,0,1,0); pass(this.b2,this.b1,2,0,0); pass(this.b1,this.b2,0,2,0);
    if (post.dof) { pass(this.rt,this.s1,1,0,0); pass(this.s1,this.s2,0,1,0); pass(this.s2,this.s1,1.3,0,0); pass(this.s1,this.s2,0,1.3,0); }
    g.bindFramebuffer(g.FRAMEBUFFER,null); g.viewport(0,0,this.w,this.h); const c=this.comp.u; g.useProgram(this.comp.p); for (const [i,n,t] of [[1,'uB',this.b2.t],[2,'uD',this.dt],[3,'uA',this.ao.t],[4,'uS',this.s2.t]]) { g.activeTexture(g.TEXTURE0+i); g.bindTexture(g.TEXTURE_2D,t); g.uniform1i(c[n],i); } g.uniform1f(c.uAO,this.hq?.9:0); g.uniform1f(c.uDof,post.dof||0); g.uniform1f(c.uFoc,post.foc||5); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D,this.rt.t); g.uniform1i(c.uT,0);
    g.uniform1f(c.uZone,post.zone||0); g.uniform1f(c.uFlash,post.flash||0); g.uniform1f(c.uTime,env.time); g.uniform1f(c.uSpd,post.spd||0); g.uniform1f(c.uDim,post.dim||0); g.uniform1f(c.uSlow,post.slow||0); g.uniform3fv(c.uTint,post.tint||[1,1,1]);
    const a=this.w/this.h; g.uniform2f(c.uAsp,a>1?1.15:.8*a+.35,a>1?1.15/a*1.2:1); g.drawArrays(g.TRIANGLES,0,3); for (let i=4;i>=0;i--) { g.activeTexture(g.TEXTURE0+i); g.bindTexture(g.TEXTURE_2D,null); }
  }
}
