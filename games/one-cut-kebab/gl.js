'use strict';
/* 小さなWebGL2レンダラー：影つきPBR・手続き質感・動的メッシュ */
const M4 = {
  id: () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; },
  t: (x, y, z) => [1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1],
  s: (x, y = x, z = x) => [x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1],
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1,0,0,0, 0,c,s,0, 0,-s,c,0, 0,0,0,1]; },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]; },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]; },
  chain(...m) { return m.reduce((a, b) => M4.mul(a, b)); },
  basis: (x, y, z, p) => [x[0],x[1],x[2],0, y[0],y[1],y[2],0, z[0],z[1],z[2],0, p[0],p[1],p[2],1],
  persp(f, a, n, r) { const t = 1/Math.tan(f/2); return [t/a,0,0,0, 0,t,0,0, 0,0,(r+n)/(n-r),-1, 0,0,2*r*n/(n-r),0]; },
  ortho(s, n, f) { return [1/s,0,0,0, 0,1/s,0,0, 0,0,-2/(f-n),0, 0,0,-(f+n)/(f-n),1]; },
  look(e, c, u = [0,1,0]) { const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(u, z)), y = V.cross(z, x);
    return [x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -V.dot(x,e),-V.dot(y,e),-V.dot(z,e),1]; },
  pt: (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14], m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]],
};
const mlerp = (A, B, t) => { const c = (m, i) => [m[i], m[i+1], m[i+2]], Y = V.norm(V.mix(c(A, 4), c(B, 4), t)), x = V.norm(V.mix(c(A, 0), c(B, 0), t)), Z = V.norm(V.cross(x, Y)), X = V.cross(Y, Z); return M4.basis(X, Y, Z, V.mix(c(A, 12), c(B, 12), t)); };
const V = {
  sub: (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], add: (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]],
  mul: (a, s) => [a[0]*s, a[1]*s, a[2]*s], dot: (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross: (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm(a) { const l = V.len(a) || 1; return [a[0]/l, a[1]/l, a[2]/l]; },
  mix: (a, b, t) => a.map((x, i) => x + (b[i]-x)*t),
};
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b-a)*t;
const smooth = (a, b, x) => { x = clamp((x-a)/(b-a)); return x*x*(3-2*x); };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const VS_LIB = `#version 300 es
precision highp float; precision highp sampler2D;
uniform mat4 uVP,uM,uL; uniform vec4 uPl; uniform mat4 uGI; uniform vec3 uDr; out vec3 vP,vN,vC,vT; out vec4 vS; out vec2 vL;
float drp(vec2 q){ float r=length(vec2(q.x/10.4,(q.y<0.?q.y:q.y*.42)/8.3)); return pow(min(r,1.25),2.3); }
void fin(vec3 p,vec3 n){ vec4 w=uM*vec4(p,1.); if(uDr.x>0.) w.xyz-=normalize(mat3(uM)*vec3(0,1,0))*uDr.x*uDr.z*drp(p.xz); float e=dot(uPl.xyz,w.xyz)-uPl.w+(uDr.y>0.?uDr.y*uDr.z*drp((uGI*w).xz):0.); if(e>0.) w.xyz-=uPl.xyz*e*.97; vP=w.xyz; vN=mat3(uM)*n; vS=uL*vec4(w.xyz+normalize(vN)*.35,1.); gl_Position=uVP*w; }`;
const VS_MESH = VS_LIB + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in vec3 aT;
void main(){ vC=aC; vT=aT; vL=vec2(-1.,1.); fin(aP,aN); }`;
const VS_MEAT = VS_LIB + `
uniform sampler2D uF; uniform vec4 uG; /* Y0,H,NT,NH */
vec4 F(int i,int j){ int n=int(uG.z); return texelFetch(uF,ivec2((i+n)%n,clamp(j,0,int(uG.w)-1)),0); }
vec3 P(int i,int j){ float a=6.2831853*float(i)/uG.z; float r=F(i,j).x; return vec3(sin(a)*r,uG.x+uG.y*float(clamp(j,0,int(uG.w)-1))/(uG.w-1.),cos(a)*r); }
void main(){ int w=int(uG.z)+1; int i=gl_VertexID%w, j=gl_VertexID/w-1; int nh=int(uG.w);
 vec4 f=F(i,j); vec3 p=P(i,j); vec3 n;
 if(j<0){ p=vec3(0,uG.x,0); n=vec3(0,-1,0);} else if(j>=nh){ p=vec3(0,uG.x+uG.y,0); n=vec3(0,1,0);} 
 else n=normalize(cross(P(i,j+1)-P(i,j-1)+vec3(0,1e-4,0),P(i-1,j)-P(i+1,j)));
 if(dot(n.xz,p.xz)<0.) n=-n;
 float av=(F(i+7,j).x+F(i-7,j).x+F(i,j+4).x+F(i,j-4).x+F(i+3,j+2).x+F(i-3,j-2).x)/6.; vL=vec2(f.w,clamp(.80+(f.x-av)*1.5,.30,1.2));
 vC=vec3(f.y,1.,f.z); vT=p; fin(p,n); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler3D; precision highp sampler2DShadow;
in vec3 vP,vN,vC,vT; in vec4 vS; in vec2 vL; out vec4 o;
uniform int uK; uniform vec3 uCol,uEye,uH; uniform float uRo,uMe,uT,uGlow,uShOn; uniform vec4 uBite;
uniform sampler3D uN; uniform sampler2D uTex; uniform sampler2DShadow uSh;
vec4 nz(vec3 p){ return texture(uN,p); }
float hs(float x){ return fract(sin(x*127.1)*43758.5453); }
vec3 env(vec3 r,float ro){ vec3 c=mix(vec3(.10,.06,.045),vec3(.26,.22,.20),smoothstep(-.4,.9,r.y));
 float s=mix(.985,.45,ro); float e=mix(.012,.55,ro);
 c+=vec3(.80,.78,.76)*smoothstep(-.1,.8,r.z)*(.6+.4*sin(r.x*8.+r.y*3.+1.))*(1.-ro*.75); c+=vec3(2.0,1.7,1.35)*smoothstep(s-e,s+e,dot(r,normalize(vec3(-.45,.72,.55))))*mix(1.,.35,ro);
 c+=vec3(1.0,.9,.8)*smoothstep(s-e,s+e,dot(r,normalize(vec3(.7,.35,.62))))*mix(1.,.3,ro);
 c+=vec3(1.6,.42,.10)*smoothstep(.1,1.,-r.z)*(1.-ro*.6)*uGlow; return c; }
vec3 ggx(vec3 N,vec3 W,vec3 L,vec3 lc,vec3 al,vec3 f0,float ro,float wrap){
 float nl=dot(N,L); float d=max((nl+wrap)/(1.+wrap),0.); vec3 H=normalize(L+W); float nh=max(dot(N,H),0.),nv=max(dot(N,W),.05),vh=max(dot(W,H),0.);
 float a=ro*ro,a2=a*a; float q=nh*nh*(a2-1.)+1.; float D=a2/(3.1416*q*q); float k=(ro+1.);k=k*k*.125; float n1=max(nl,0.);
 float G=n1/(n1*(1.-k)+k+1e-4)/(nv*(1.-k)+k); vec3 Fr=f0+(1.-f0)*pow(1.-vh,5.);
 return lc*(al*d/3.1416*3.1416 + Fr*D*G*.25*3.1416*.35); }
float shadow(){ vec3 s=vS.xyz/vS.w*.5+.5; if(uShOn<.5||s.z>1.||any(lessThan(s.xy,vec2(0)))||any(greaterThan(s.xy,vec2(1)))) return 1.; float r=0.; const float e=1./1024.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) r+=texture(uSh,vec3(s.xy+vec2(x,y)*e*1.4,s.z-.0022)); return r/9.; }
void main(){
 if(uBite.w>0.){ vec3 q=vP-uBite.xyz; float n=nz(vP*.06).x; if(length(q*vec3(1.,1.,.8))<uBite.w*(.86+n*.35)) discard; }
 vec3 N=normalize(vN); vec3 W=normalize(uEye-vP); if(dot(N,W)<0.&&!gl_FrontFacing||uK==4&&dot(N,W)<0.) N=-N;
 vec3 al=uCol*vC; float ro=uRo,me=uMe,wrap=0.; vec3 em=vec3(0); float occ=1.;
 if(uK==5){ float f=nz(vec3(vT.xy*.04,uT*.35)).x; em=uCol*vC*(.75+.6*f); o=vec4(em,1.); }
 else {
 if(uK==4){ // 肉：vC=(焼き,表皮,切りたて) vT=肉座標
  vec3 q=vT; vec4 a=nz(q*.019),b=nz(q*.075),d=nz(q*.26),g=nz(q*.85); vec4 fb=nz(vec3(q.x*.05,q.y*.42,q.z*.05)),fs=nz(vec3(q.x*.16,q.y*1.15,q.z*.16));
  float fr=vC.z, side=vC.y, lay=(vL.x>=0.?vL.x:q.y/1.15+(a.x-.5)*2.6)+(b.y-.5)*.30+(d.y-.5)*.10, li=floor(lay),lf=fract(lay),id=hs(li),id2=hs(li+17.3);
  float dn=min(lf,1.-lf); float seam=smoothstep(.0,mix(.13,.055,fr),dn); float crust=side*(1.-fr*.85);
  float c=vC.x+((b.x-.5)*.95+(d.x-.5)*.75+(id-.5)*.22)*mix(.30,1.,crust)-(1.-seam)*.10*crust; c-=fr*step(.5,side)*.44; if(side<.5) c=.30+vC.x*.40+(b.x-.5)*.45+(d.x-.5)*.25;
  vec3 raw=mix(vec3(.50,.155,.095),vec3(.58,.26,.155),id2);
  al=mix(raw,mix(vec3(.31,.112,.042),vec3(.37,.155,.066),id),smoothstep(.10,.48,c)); al=mix(al,vec3(.185,.058,.017),smoothstep(.50,.88,c)); al=mix(al,vec3(.062,.020,.0085),smoothstep(.92,1.28,c)); al=mix(al,vec3(.010,.0065,.005),smoothstep(1.28,1.75,c));
  al*=mix(.55,.72,fr)+mix(.88,.56,fr)*fs.x; al*=.80+.40*fb.y; // 筋繊維
  float marb=smoothstep(.57,.70,fb.z*.55+d.z*.45+(id-.5)*.10)*(1.-smoothstep(.75,1.25,c)); al=mix(al,mix(vec3(.50,.27,.13),vec3(.66,.43,.29),fr),marb*mix(.45,.62,fr)); // 脂の差し
  float band=(1.-seam)*smoothstep(.42,.60,b.z)*fr; al=mix(al,vec3(.62,.40,.27),band*.75); al*=mix(1.,mix(.20,.62,fr),1.-seam); // 層の境目
  al=mix(al,vec3(.035,.012,.006),smoothstep(.69,.76,g.y)*.7*crust); al=mix(al,vec3(.36,.05,.012),smoothstep(.70,.76,g.z)*.6*(1.-smoothstep(1.,1.4,c))); // 香辛料
  float ds=(smoothstep(.76,1.,lf)-smoothstep(.24,0.,lf)); N=normalize(N+vec3(0,1,0)*ds*mix(.10,.55,crust)+(fb.xyz-.5)*mix(.12,.55,crust)+(b.xyz-.5)*mix(.08,1.0,crust)+(d.xyz-.5)*mix(.14,.80,crust)+(g.xyz-.5)*mix(.16,.42,crust)+(fs.xyz-.5)*vec3(.1,.45,.1));
  occ=mix(mix(.35,.75,fr),1.,seam)*(vL.x>=0.?vL.y:1.); float oil=smoothstep(.46,.62,b.w*.6+d.w*.4); ro=mix(.58,.20,oil); ro=mix(ro,.24+.18*fs.y,fr*.75); ro=mix(ro,.7,smoothstep(1.25,1.7,c)); wrap=.16; al*=mix(1.,occ,.45); em=vec3(.045,.008,.003)*(1.-smoothstep(.3,.9,c))*occ; }
 else if(uK==1){ vec4 a=nz(vT*vec3(.012,.09,.09)),b=nz(vT*vec3(.05,.7,.7)); float r=sin((a.x*9.+vT.z*.35)*3.); al*=.62+.35*b.x+.22*r*b.y+.1; N=normalize(N+(b.xyz-.5)*.10); ro=clamp(uRo+(b.y-.5)*.3,.15,1.); }
 else if(uK==2){ float tm=me; me=0.; vec4 a=nz(vT*.045),b=nz(vT*.17),d=nz(vT*.6); float t=smoothstep(.28,.86,a.x*.62+b.y*.44); al=mix(al,al*vec3(.60,.38,.22),t*.80); al=mix(al,al*vec3(.48,.28,.17),smoothstep(.52,.86,b.x*.7+d.x*.3)*.55); al=mix(al,vec3(.86,.72,.52),smoothstep(.60,.82,d.y)*.07);
  float gm=smoothstep(.70,.93,sin(vT.x*2.05+(b.z-.5)*.5)*.5+.5)*smoothstep(.30,.55,b.w*.6+d.z*.5)*tm; al=mix(al,al*vec3(.42,.24,.13),gm*.55); ro=mix(ro,.45,gm);
  N=normalize(N+(b.xyz-.5)*.30+(d.xyz-.5)*.22); wrap=.22; }
 else if(uK==3){ vec4 a=nz(vT*vec3(.02,1.1,.02)); ro=clamp(uRo+(a.x-.5)*.28,.08,1.); al*=.9+.2*a.y; N=normalize(N+(a.xyz-.5)*.035); }
 else if(uK==6){ vec4 t=texture(uTex,vT.xy); al=t.rgb*t.rgb*uCol; if(uGlow<0.){ o=vec4(t.rgb,1.); return; } wrap=.25; }
 else if(uK==7){ vec4 a=nz(vT*.12),b=nz(vT*.5); al*=.70+.55*a.x+.15*b.y; N=normalize(N+(a.xyz-.5)*.45+(b.xyz-.5)*.2); float dw=smoothstep(.665,.70,nz(vT*.95+3.1).y); ro=mix(ro,.05,dw); al*=1.+.22*dw; N=normalize(N+vec3(0,.7,0)*dw); wrap=.45; em=al*.10; }
 else if(uK==9){ vec4 a=nz(vT*vec3(.9,.22,.9)),b=nz(vT*.05); al*=.78+.26*a.x+.18*b.y; N=normalize(N+(a.xyz-.5)*.16+(b.xyz-.5)*.22); wrap=.35; }
 else if(uK==10){ vec4 a=nz(vec3(vT.x*.42,vT.y*.05+vT.z*.03,vT.z*.42)); al*=.5+1.0*a.x; N=normalize(N+(a.xyz-.5)*.5); ro=.42; wrap=.2; }
 else if(uK==8){ vec4 a=nz(vT*.2); N=normalize(N+(a.xyz-.5)*.12); float sk=smoothstep(.655,.70,nz(vT*1.35).y); al=mix(al,al.g>.3?vec3(.07,.20,.025):vec3(.20,.012,.005),sk*.75); wrap=.3; }
 vec3 f0=mix(vec3(.045),al,me),ad=al*(1.-me); float sh=shadow();
 vec3 c=ggx(N,W,normalize(vec3(-.42,.78,.66)),vec3(2.05,1.72,1.36)*sh,ad,f0,ro,wrap);
 c+=ggx(N,W,normalize(vec3(.75,.22,.62)),vec3(.50,.44,.42),ad,f0,ro,wrap);
 for(int i=0;i<2;i++){ vec3 l=vec3(i==0?-uH.x:uH.x,uH.y,uH.z)-vP; l.y*=.35; float d2=dot(l,l); c+=ggx(N,W,l/sqrt(d2),vec3(4.4,1.15,.24)*abs(uGlow)*(170./(d2+90.)),ad,f0,ro,.25); }
 c+=ad*mix(vec3(.15,.085,.055),vec3(.30,.27,.26),N.y*.5+.5)*mix(.75,1.,sh)*occ;
 float fr=pow(1.-max(dot(N,W),0.),5.); c+=env(reflect(-W,N),ro)*(f0+(max(vec3(1.-ro),f0)-f0)*fr)*occ*mix(.55,1.,sh);
 o=vec4(c+em,1.); }
 vec3 x=o.rgb*.92; x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); o=vec4(pow(clamp(x,0.,1.),vec3(1./2.2)),1.);
}`;
const FS_DEPTH = `#version 300 es
precision highp float; in vec3 vP; uniform vec4 uBite; out vec4 o; void main(){ if(uBite.w>0.&&length(vP-uBite.xyz)<uBite.w) discard; o=vec4(1); }`;
const VS_PT = `#version 300 es
precision highp float; layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform mat4 uVP; uniform float uS; out vec4 vC; void main(){ vC=aC; gl_Position=uVP*vec4(aP.xyz,1.); gl_PointSize=clamp(aP.w*uS/gl_Position.w,1.,900.); }`;
const FS_PT = `#version 300 es
precision mediump float; in vec4 vC; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; bool hard=vC.a<0.; float a=hard?smoothstep(1.,.75,d):pow(max(0.,1.-d),1.7); if(a<=0.) discard; float k=abs(vC.a); bool add=k>2.; if(add)k-=3.; o=vec4(vC.rgb*a*k,add?0.:a*k); }`;
const VS_BG = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); v=p*.5+.5; gl_Position=vec4(p,1.,1.); }`;
const FS_BG = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uTex; uniform vec4 uQ; void main(){ vec2 p=(v-.5)*uQ.xy+.5+uQ.zw; vec3 c=texture(uTex,vec2(p.x,1.-p.y)).rgb; o=vec4(c*(1.-.35*dot(v-.5,v-.5)*2.),1.); }`;

class GL {
  constructor(cv) {
    const g = this.g = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!g) throw Error('webgl2');
    this.cv = cv; g.enable(g.DEPTH_TEST);
    this.pMesh = this.prog(VS_MESH, FS); this.pMeat = this.prog(VS_MEAT, FS);
    this.sMesh = this.prog(VS_MESH, FS_DEPTH); this.sMeat = this.prog(VS_MEAT, FS_DEPTH);
    this.pPt = this.prog(VS_PT, FS_PT); this.pBg = this.prog(VS_BG, FS_BG);
    this.noise(); this.shadowMap();
    this.white = this.tex(null); this.list = []; this.pts = new Float32Array(8*4000); this.np = 0;
    this.vPt = g.createVertexArray(); g.bindVertexArray(this.vPt); this.bPt = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.bPt);
    g.bufferData(g.ARRAY_BUFFER, this.pts.byteLength, g.DYNAMIC_DRAW);
    for (let i = 0; i < 2; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i*16); }
    this.vBg = g.createVertexArray(); g.bindVertexArray(null); this.shadows = true;
  }
  prog(v, f) {
    const g = this.g, p = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(h)); }
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); }
    return { p, u };
  }
  noise() { // タイル可能な3Dノイズ
    const g = this.g, n = 48, r = rng(7), d = new Uint8Array(n*n*n*4), oct = [6, 12, 24], L = [];
    for (let c = 0; c < 4; c++) L.push(oct.map(o => Float32Array.from({ length: o*o*o }, r)));
    const s = t => t*t*(3-2*t);
    const pre = oct.map(o => Array.from({ length: n }, (_, i) => { const f = i/n*o, k = f|0; return [k, (k+1)%o, s(f-k)]; }));
    let q = 0;
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
      let v = 0;
      for (let k = 0; k < 3; k++) { const o = oct[k], T = L[c][k], X = pre[k][x], Y = pre[k][y], Z = pre[k][z];
        const f = (a, b) => { const e = (a*o+b)*o; return T[e+X[0]] + (T[e+X[1]]-T[e+X[0]])*X[2]; };
        const a = f(Z[0],Y[0]), b = f(Z[0],Y[1]), a2 = f(Z[1],Y[0]), b2 = f(Z[1],Y[1]); const m = a+(b-a)*Y[2], m2 = a2+(b2-a2)*Y[2];
        v += (m+(m2-m)*Z[2]) * [.55,.28,.17][k]; }
      d[q++] = clamp((v-.5)*1.5+.5)*255; }
    this.n3 = g.createTexture(); g.bindTexture(g.TEXTURE_3D, this.n3); g.texImage3D(g.TEXTURE_3D, 0, g.RGBA8, n, n, n, 0, g.RGBA, g.UNSIGNED_BYTE, d);
    g.generateMipmap(g.TEXTURE_3D); g.texParameteri(g.TEXTURE_3D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  }
  shadowMap() {
    const g = this.g, t = this.shT = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t);
    g.texStorage2D(g.TEXTURE_2D, 1, g.DEPTH_COMPONENT24, 1024, 1024);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    this.shF = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.shF); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0);
    g.drawBuffers([g.NONE]); g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  tex(cv) { const g = this.g, t = { t: g.createTexture() }; t.set = c => { g.bindTexture(g.TEXTURE_2D, t.t);
      if (c) { g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); }
      else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([255,255,255,255])); }; t.set(cv); return t; }
  field(nt, nh, y0, h) { // 肉の半径・焼き加減テクスチャ
    const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, nt, nh);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
    const ix = []; const w = nt+1; for (let j = 0; j < nh+1; j++) for (let i = 0; i < nt; i++) { const a = j*w+i; ix.push(a, a+1, a+w, a+1, a+w+1, a+w); }
    const v = g.createVertexArray(), b = g.createBuffer(); g.bindVertexArray(v); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, b); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), g.STATIC_DRAW); g.bindVertexArray(null);
    return { meat: true, v, n: ix.length, t, G: [y0, h, nt, nh], set(d, a = 0, b = nh-1) { g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, t); g.texSubImage2D(g.TEXTURE_2D, 0, 0, a, nt, b-a+1, g.RGBA, g.FLOAT, d.subarray(a*nt*4, (b+1)*nt*4)); } };
  }
  mesh(geo, maxV, maxI) {
    const g = this.g, m = { v: g.createVertexArray(), b: g.createBuffer(), e: g.createBuffer(), n: 0 };
    g.bindVertexArray(m.v); g.bindBuffer(g.ARRAY_BUFFER, m.b); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.e);
    if (geo) { g.bufferData(g.ARRAY_BUFFER, new Float32Array(geo.v), g.STATIC_DRAW); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint32Array(geo.i), g.STATIC_DRAW); m.n = geo.i.length; m.vp = geo.v; }
    else { g.bufferData(g.ARRAY_BUFFER, maxV*48, g.DYNAMIC_DRAW); g.bufferData(g.ELEMENT_ARRAY_BUFFER, maxI*4, g.DYNAMIC_DRAW); }
    for (let i = 0; i < 4; i++) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 3, g.FLOAT, false, 48, i*12); }
    g.bindVertexArray(null);
    m.set = (v, i, n) => { g.bindVertexArray(null); g.bindBuffer(g.ARRAY_BUFFER, m.b); g.bufferSubData(g.ARRAY_BUFFER, 0, v); if (i) { g.bindVertexArray(m.v); g.bufferSubData(g.ELEMENT_ARRAY_BUFFER, 0, i); g.bindVertexArray(null); } m.n = n; };
    m.free = () => { g.deleteVertexArray(m.v); g.deleteBuffer(m.b); g.deleteBuffer(m.e); };
    return m;
  }
  add(mesh, m, mat, x) { this.list.push({ mesh, m, ...mat, ...x }); }
  pt(x, y, z, s, r, g, b, a) { if (this.np >= 4000) return; this.pts.set([x, y, z, s, r, g, b, a], this.np++*8); }
  camera(c, w, h) { const a = w/h, f = .62, d = Math.max(c.w/a, c.h)/(2*Math.tan(f/2)), dir = V.norm(c.d); this.eye = V.add(c.t, V.mul(dir, d)); this.vp = M4.mul(M4.persp(f, a, Math.max(1, d*.05), d*6), M4.look(this.eye, c.t)); this.fs = h/(2*Math.tan(f/2))*2; this.fov = f; this.asp = a; this.ct = c.t; }
  proj(p, w, h) { const q = M4.pt(this.vp, p); return [(q[0]/q[3]*.5+.5)*w, (.5-q[1]/q[3]*.5)*h, q[3]]; }
  ray(nx, ny) { const z = V.norm(V.sub(this.eye, this.ct)), x = V.norm(V.cross([0,1,0], z)), y = V.cross(z, x), k = Math.tan(this.fov/2); return V.norm(V.add(V.add(V.mul(x, nx*k*this.asp), V.mul(y, ny*k)), V.mul(z, -1))); }
  draw(center, size, bg, time, glow, W = this.cv.width, H = this.cv.height, off = [0, 0]) {
    const g = this.g, ld = V.norm([-.42,.78,.66]), LV = M4.mul(M4.ortho(size, 1, 300), M4.look(V.add(center, V.mul(ld, 130)), center));
    const geom = (P, it) => { const u = P.u; g.uniformMatrix4fv(u.uM, false, it.m); g.uniform4fv(u.uBite, it.bite || [0,0,0,0]); g.uniform4fv(u.uPl, it.pl || [0,0,0,0]); g.uniform3fv(u.uDr, it.dr || [0,0,0]); if (it.gi) g.uniformMatrix4fv(u.uGI, false, it.gi);
      if (it.mesh.meat) { g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, it.mesh.t); g.uniform1i(u.uF, 3); g.uniform4fv(u.uG, it.mesh.G); }
      g.bindVertexArray(it.mesh.v); };
    const go = it => g.drawElements(g.TRIANGLES, it.n ?? it.mesh.n, g.UNSIGNED_INT, 0);
    if (this.shadows) {
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, null);
      g.bindFramebuffer(g.FRAMEBUFFER, this.shF); g.viewport(0, 0, 1024, 1024); g.clear(g.DEPTH_BUFFER_BIT);
      for (const P of [this.sMesh, this.sMeat]) { g.useProgram(P.p); g.uniformMatrix4fv(P.u.uVP, false, LV); if (P.u.uL) g.uniformMatrix4fv(P.u.uL, false, LV); for (const it of this.list) if (!!it.mesh.meat === (P === this.sMeat) && !it.ns) { geom(P, it); go(it); } }
      g.bindFramebuffer(g.FRAMEBUFFER, null);
    }
    g.viewport(0, 0, W, H); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.disable(g.DEPTH_TEST); g.useProgram(this.pBg.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, bg.t); g.uniform1i(this.pBg.u.uTex, 0); const a = W/H; g.uniform4f(this.pBg.u.uQ, a < 1 ? a*.92 : .92, a < 1 ? .92 : .92/a, off[0], off[1]); g.bindVertexArray(this.vBg); g.drawArrays(g.TRIANGLES, 0, 3); g.enable(g.DEPTH_TEST);
    for (const P of [this.pMesh, this.pMeat]) {
      const u = P.u; g.useProgram(P.p); g.uniformMatrix4fv(u.uVP, false, this.vp); g.uniformMatrix4fv(u.uL, false, LV); g.uniform3fv(u.uEye, this.eye); g.uniform1f(u.uT, time);
      g.uniform3f(u.uH, 24, 34, -10); g.uniform1f(u.uShOn, this.shadows ? 1 : 0);
      g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.shT); g.uniform1i(u.uSh, 1); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_3D, this.n3); g.uniform1i(u.uN, 2); g.uniform1i(u.uTex, 0);
      for (const it of this.list) if (!!it.mesh.meat === (P === this.pMeat)) { geom(P, it); g.uniform1i(u.uK, it.k || 0); g.uniform3fv(u.uCol, it.c || [1,1,1]); g.uniform1f(u.uRo, it.r ?? .5); g.uniform1f(u.uMe, it.me || 0); g.uniform1f(u.uGlow, it.flat ? -1 : glow);
        g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, (it.tex || this.white).t); go(it); }
    }
    if (this.np) { g.useProgram(this.pPt.p); g.uniformMatrix4fv(this.pPt.u.uVP, false, this.vp); g.uniform1f(this.pPt.u.uS, H/(2*Math.tan(this.fov/2))*2); g.bindVertexArray(this.vPt); g.bindBuffer(g.ARRAY_BUFFER, this.bPt); g.bufferSubData(g.ARRAY_BUFFER, 0, this.pts.subarray(0, this.np*8));
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthMask(false); g.drawArrays(g.POINTS, 0, this.np); g.depthMask(true); g.disable(g.BLEND); }
    this.list.length = 0; this.np = 0;
  }
}

/* ---- 形状づくり ---- */
const Geo = {
  new: () => ({ v: [], i: [] }),
  vert(o, p, n, c, t) { o.v.push(...p, ...n, ...c, ...(t || p)); return o.v.length/12 - 1; },
  lathe(prof, seg = 40, col = () => [1,1,1], sx = 1, sz = 1) { // prof:[r,y]
    const o = Geo.new(), n = prof.length;
    for (let j = 0; j < n; j++) { const a = prof[Math.max(0, j-1)], b = prof[Math.min(n-1, j+1)], t = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, nr = (b[1]-a[1])/t, ny = -(b[0]-a[0])/t;
      for (let i = 0; i <= seg; i++) { const w = i/seg*Math.PI*2, s = Math.sin(w), c = Math.cos(w), r = prof[j][0]; Geo.vert(o, [s*r*sx, prof[j][1], c*r*sz], V.norm([s*nr/sx, ny, c*nr/sz]), col(j/(n-1), w, r)); } }
    for (let j = 0; j < n-1; j++) for (let i = 0; i < seg; i++) { const a = j*(seg+1)+i, b = a+seg+1; o.i.push(a, a+1, b, a+1, b+1, b); }
    return o;
  },
  hard: p => p.flatMap((q, i) => i && i < p.length-1 ? [q, [q[0]+1e-4, q[1]+1e-4], ] : [q]),
  sphere(r = 1, a = 24, b = 16, from = 0, to = Math.PI, col) { const p = []; for (let i = 0; i <= b; i++) { const t = from+(to-from)*i/b; p.push([Math.sin(t)*r, -Math.cos(t)*r]); } return Geo.lathe(p, a, col); },
  box(w, h, d, r = .3, c = [1,1,1]) { // 角丸ボックス
    const o = Geo.new(), H = [w/2, h/2, d/2], K = 3; r = Math.min(r, ...H);
    const L = []; for (const s of [-1, 1]) for (let j = 0; j < K; j++) L.push([s, Math.tan((s < 0 ? K-1-j : j)/(K-1)*Math.PI/4)]);
    for (let n = 0; n < 3; n++) for (const sg of [-1, 1]) { const a = (n+1)%3, b = (n+2)%3, st = o.v.length/12, m = L.length;
      for (const x of L) for (const y of L) { const D = [0,0,0]; D[n] = sg; D[a] = x[0]*x[1]; D[b] = y[0]*y[1]; const q = V.norm(D), p = [0,0,0]; p[n] = sg*(H[n]-r); p[a] = x[0]*(H[a]-r); p[b] = y[0]*(H[b]-r); Geo.vert(o, V.add(p, V.mul(q, r)), q, c); }
      for (let i = 0; i < m-1; i++) for (let j = 0; j < m-1; j++) { const e = st+i*m+j; o.i.push(e, e+m, e+1, e+1, e+m, e+m+1); } }
    return o;
  },
  tube(path, rad, seg = 10, col = () => [1,1,1]) {
    const o = Geo.new(), n = path.length; let up = [0,1,.01];
    for (let j = 0; j < n; j++) { const t = V.norm(V.sub(path[Math.min(n-1, j+1)], path[Math.max(0, j-1)])); const x = V.norm(V.cross(up, t)), y = V.cross(t, x); up = y; const r = typeof rad === 'function' ? rad(j/(n-1)) : rad;
      for (let i = 0; i <= seg; i++) { const w = i/seg*Math.PI*2, d = V.add(V.mul(x, Math.cos(w)), V.mul(y, Math.sin(w))); Geo.vert(o, V.add(path[j], V.mul(d, r)), d, col(j/(n-1), w)); } }
    for (let j = 0; j < n-1; j++) for (let i = 0; i < seg; i++) { const a = j*(seg+1)+i, b = a+seg+1; o.i.push(a, b, a+1, a+1, b, b+1); }
    return o;
  },
  grid(nx, ny, f, col = () => [1,1,1]) { // f(u,v)->pos
    const o = Geo.new(), e = .004; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i/nx, v = j/ny, p = f(u, v); const n = V.norm(V.cross(V.sub(f(u, v+e), f(u, v-e)), V.sub(f(u+e, v), f(u-e, v)))); Geo.vert(o, p, n, col(u, v), [p[0], p[1], p[2]]); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j*(nx+1)+i, b = a+nx+1; o.i.push(a, a+1, b, a+1, b+1, b); } return o;
  },
  quadTex(w, h) { const o = Geo.new(); for (const [x, y] of [[0,0],[1,0],[0,1],[1,1]]) Geo.vert(o, [(x-.5)*w, (y-.5)*h, 0], [0,0,1], [1,1,1], [x, 1-y, 0]); o.i.push(0,1,2, 1,3,2); return o; },
  xf(o, m) { for (let k = 0; k < o.v.length; k += 12) { const p = M4.pt(m, o.v.slice(k, k+3)), n = o.v.slice(k+3, k+6), q = V.norm([m[0]*n[0]+m[4]*n[1]+m[8]*n[2], m[1]*n[0]+m[5]*n[1]+m[9]*n[2], m[2]*n[0]+m[6]*n[1]+m[10]*n[2]]); for (let i = 0; i < 3; i++) { o.v[k+i] = p[i]; o.v[k+3+i] = q[i]; } } return o; },
  join(...l) { const o = Geo.new(); for (const g of l) { const s = o.v.length/12; for (const x of g.v) o.v.push(x); for (const x of g.i) o.i.push(x+s); } return o; },
};
