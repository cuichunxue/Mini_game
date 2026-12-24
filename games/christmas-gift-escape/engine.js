'use strict';
/* ===== WebGL2 instanced renderer: PBR-ish lighting, soft shadows, bloom, radial blur ===== */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- materials ---------- */
// l: layer (op = opaque+shadow, nc = opaque without shadow, gl = transparent, ad = additive)
function mat(hex, o = {}) {
  const c = parseInt(hex.slice(1), 16), f = v => Math.pow(v / 255, 2.2);
  return { r: f(c >> 16 & 255), g: f(c >> 8 & 255), b: f(c & 255), p: o.p || 0, bev: o.b ?? 0.012, ro: o.metal ? -(o.r ?? .3) : (o.r ?? .6), e: o.e || 0, q: o.q || 0, l: o.l || 'op' };
}
const PAT = { CARPET: 1, WOOD: 2, WRAP: 3, WINDOW: 4, SIGN: 5, CEIL: 6, WALL: 7, TILE: 8, TWINKLE: 9, TREE: 10, SNOW: 11, SOFT: 20, STAR: 21, RING: 22, CHEV: 23 };

/* ---------- instance batches ---------- */
const STRIDE = 20;
class Batch {
  constructor(cap = 64) { this.a = new Float32Array(cap * STRIDE); this.n = 0; }
  put(m, ax, ay, az, bx, by, bz, cx, cy, cz, tx, ty, tz) {
    let i = this.n * STRIDE;
    if (i + STRIDE > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
    const a = this.a; this.n++;
    a[i++] = ax; a[i++] = ay; a[i++] = az; a[i++] = tx;
    a[i++] = bx; a[i++] = by; a[i++] = bz; a[i++] = ty;
    a[i++] = cx; a[i++] = cy; a[i++] = cz; a[i++] = tz;
    a[i++] = m.r; a[i++] = m.g; a[i++] = m.b; a[i++] = m.p;
    a[i++] = m.bev; a[i++] = m.ro; a[i++] = m.e; a[i] = m.q;
  }
}
const GEOS = ['box', 'rbox', 'sph', 'cyl', 'cone', 'quad'], LAYERS = ['op', 'nc', 'gl', 'ad'];
class Sink {
  constructor() { this.b = {}; for (const l of LAYERS) { this.b[l] = {}; for (const g of GEOS) this.b[l][g] = new Batch(8); } }
  clear() { for (const l of LAYERS) for (const g of GEOS) this.b[l][g].n = 0; }
  // axis aligned (yaw only) primitive, centre + full size
  add(geo, m, x, y, z, sx, sy, sz, yaw = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.b[m.l][geo].put(m, c * sx, 0, -s * sx, 0, sy, 0, s * sz, 0, c * sz, x, y, z);
  }
  box(m, x, y, z, sx, sy, sz, yaw = 0) { this.add('box', m, x, y, z, sx, sy, sz, yaw); }
  // primitive inside a rotated frame R (3 column vectors, 9 floats) at p with local offset o
  fr(geo, m, R, px, py, pz, ox, oy, oz, sx, sy, sz) {
    this.b[m.l][geo].put(m, R[0] * sx, R[1] * sx, R[2] * sx, R[3] * sy, R[4] * sy, R[5] * sy, R[6] * sz, R[7] * sz, R[8] * sz,
      px + R[0] * ox + R[3] * oy + R[6] * oz, py + R[1] * ox + R[4] * oy + R[7] * oz, pz + R[2] * ox + R[5] * oy + R[8] * oz);
  }
  // capsule-like bone from a to b; hx,hy,hz = hint for the bone's width axis
  bone(m, ax, ay, az, bx, by, bz, w, d, hx = 1, hy = 0, hz = 0.01, geo = 'rbox', ext = w) {
    let ux = bx - ax, uy = by - ay, uz = bz - az, L = Math.hypot(ux, uy, uz) || 1e-4; ux /= L; uy /= L; uz /= L;
    const dt = hx * ux + hy * uy + hz * uz; let rx = hx - ux * dt, ry = hy - uy * dt, rz = hz - uz * dt, l = Math.hypot(rx, ry, rz);
    if (l < 1e-3) { rx = uy; ry = -ux; rz = 0; l = Math.hypot(rx, ry) || 1; if (l === 1 && !rx) rx = 1; }
    rx /= l; ry /= l; rz /= l;
    const fx = ry * uz - rz * uy, fy = rz * ux - rx * uz, fz = rx * uy - ry * ux; L += ext;
    this.b[m.l][geo].put(m, rx * w, ry * w, rz * w, ux * L, uy * L, uz * L, fx * d, fy * d, fz * d, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  }
}
function eulerR(yaw, pitch, roll, out) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const Xx = cy, Xz = -sy, Yx = sy * sp, Yy = cp, Yz = cy * sp, Zx = sy * cp, Zy = -sp, Zz = cy * cp;
  out[0] = Xx * cr + Yx * sr; out[1] = Yy * sr; out[2] = Xz * cr + Yz * sr;
  out[3] = -Xx * sr + Yx * cr; out[4] = Yy * cr; out[5] = -Xz * sr + Yz * cr;
  out[6] = Zx; out[7] = Zy; out[8] = Zz; return out;
}
function quatR(q, o) {
  const [x, y, z, w] = q;
  o[0] = 1 - 2 * (y * y + z * z); o[1] = 2 * (x * y + z * w); o[2] = 2 * (x * z - y * w);
  o[3] = 2 * (x * y - z * w); o[4] = 1 - 2 * (x * x + z * z); o[5] = 2 * (y * z + x * w);
  o[6] = 2 * (x * z + y * w); o[7] = 2 * (y * z - x * w); o[8] = 1 - 2 * (x * x + y * y); return o;
}

/* ---------- mat4 ---------- */
const M4 = {
  mul(a, b, o = new Float32Array(16)) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  ortho(w, h, n, f) { return new Float32Array([2 / w, 0, 0, 0, 0, 2 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); },
  look(e, t, up = [0, 1, 0]) {
    let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2], l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
  }
};

/* ---------- shaders ---------- */
const VS_COMMON = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aS;
layout(location=3) in vec4 i0; layout(location=4) in vec4 i1; layout(location=5) in vec4 i2; layout(location=6) in vec4 i3; layout(location=7) in vec4 i4;
uniform mat4 uVP; uniform float uBox;
void xf(out vec3 W,out vec3 N,out vec3 L,out vec3 S){
  vec3 c0=i0.xyz,c1=i1.xyz,c2=i2.xyz; S=vec3(length(c0),length(c1),length(c2))+1e-6; vec3 t=vec3(i0.w,i1.w,i2.w);
  if(uBox>.5){ float r=min(max(i4.x,0.),.5*min(S.x,min(S.y,S.z))); L=aS*(.5*S-r)+aN*r; N=c0/S.x*aN.x+c1/S.y*aN.y+c2/S.z*aN.z; }
  else { L=aP*S; N=normalize(c0/(S.x*S.x)*aN.x+c1/(S.y*S.y)*aN.y+c2/(S.z*S.z)*aN.z); }
  W=c0/S.x*L.x+c1/S.y*L.y+c2/S.z*L.z+t; }
`;
const VS_MAIN = VS_COMMON + `
uniform mat4 uSM; out vec3 vW,vN,vL,vLN; flat out vec3 vS; flat out vec4 vC,vM; out vec4 vSh;
void main(){ vec3 W,N,L,S; xf(W,N,L,S); vW=W;vN=N;vL=L;vS=S;vLN=aN;vC=i3;vM=i4; vSh=uSM*vec4(W+N*.02,1.); gl_Position=uVP*vec4(W,1.); }`;
const VS_SH = VS_COMMON + `void main(){ vec3 W,N,L,S; xf(W,N,L,S); gl_Position=uVP*vec4(W,1.); }`;
const FS_SH = `#version 300 es
precision mediump float; void main(){}`;
const FS_MAIN = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vW,vN,vL,vLN; flat in vec3 vS; flat in vec4 vC,vM; in vec4 vSh; out vec4 o;
uniform vec3 uEye,uSun,uSunC,uAmb,uGnd,uFog; uniform float uT,uH,uFogD; uniform sampler2D uAtlas; uniform sampler2DShadow uShadow;
uniform vec4 uPL[6]; uniform vec3 uPC[6]; uniform float uSTex;
float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15; }
float panel(vec2 q,float w){ vec2 c=abs(fract(q/vec2(3.,2.4))-.5)*vec2(3.,2.4); vec2 d=smoothstep(vec2(.62,.32)+w,vec2(.62,.32)-w,c); return d.x*d.y; }
vec3 env(vec3 p,vec3 r,float ro){
  vec3 wall=mix(vec3(.17,.14,.12),vec3(.42,.37,.32),smoothstep(-.4,.5,r.y));
  if(r.y<.03) return wall*.55;
  float t=(uH-p.y)/r.y; vec2 q=p.xz+r.xz*t; float w=.04+ro*.55*min(t,6.);
  float m=panel(q,w)*exp(-t*.055); return wall+vec3(1.,.93,.82)*m*mix(3.2,.9,ro); }
float shadow(){
  vec3 s=vSh.xyz/vSh.w*.5+.5; if(s.x<.01||s.x>.99||s.y<.01||s.y>.99||s.z>1.) return 1.;
  float a=0.; float k=1.4/uSTex; s.z-=.0012;
  a+=texture(uShadow,s); a+=texture(uShadow,s+vec3(k,k*.4,0)); a+=texture(uShadow,s+vec3(-k*.4,k,0)); a+=texture(uShadow,s+vec3(-k,-k*.4,0)); a+=texture(uShadow,s+vec3(k*.4,-k,0));
  float e=max(abs(s.x-.5),abs(s.y-.5)); return mix(a/5.,1.,smoothstep(.4,.49,e)); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
vec3 city(vec2 q){ // dusk skyline behind the windows
  float y=q.y/uH; vec3 c=mix(vec3(1.1,.52,.28),vec3(.12,.18,.42),smoothstep(.25,.95,y));
  for(int i=0;i<2;i++){ float f=float(i); float bw=1.1-f*.35; float bx=floor(q.x/bw+f*17.); float hh=.35+h1(vec2(bx,f+3.))*(.42-f*.1);
    if(y<hh){ vec3 b=mix(vec3(.13,.13,.24),vec3(.05,.06,.13),f); vec2 g=vec2(fract(q.x/bw+f*17.)*5.,y*26.); vec2 gi=floor(g),gf=fract(g);
      float on=step(.62,h1(gi+bx*13.))*step(.2,gf.x)*step(gf.x,.8)*step(.25,gf.y)*step(gf.y,.8); c=b+on*vec3(1.3,.95,.45)*(1.-f*.2);} }
  for(int i=0;i<3;i++){ float f=float(i)+1.; vec2 s=q*(2.5+f*1.4); s.y+=uT*(.7+f*.2); s.x+=sin(uT*.4+s.y)*.25; vec2 id=floor(s); vec2 d=fract(s)-.5-(vec2(h1(id+f),h1(id+f+9.))-.5)*.6; c+=smoothstep(.085,.02,length(d))*.85; }
  return c; }
void main(){
  vec3 N=normalize(vN),V=normalize(uEye-vW); vec3 A=vC.rgb; float pat=floor(vC.w+.5); float ro=abs(vM.y); float metal=vM.y<0.?1.:0.; float em=vM.z,al=1.; vec3 E=vec3(0.); float q=vM.w;
  if(pat>=20.){ // unlit sprites / glows
    vec2 u=vL.xy/vS.xy*2.; float r=length(u);
    if(pat<20.5) al=smoothstep(1.,0.,r);
    else if(pat<21.5){ float a=atan(u.x,u.y); float k=abs(fract(a/1.2566+.5)-.5)*2.; al=smoothstep(.06,-.06,r-mix(.95,.42,k)); al+=.35*smoothstep(1.,0.,r); }
    else if(pat<22.5) al=smoothstep(.12,.0,abs(r-.86))+.18*smoothstep(1.,.2,r);
    else { float w=abs(u.x)*.8+u.y; al=smoothstep(.0,.08,w+.1)*smoothstep(.55,.45,w)*smoothstep(1.,.8,abs(u.x)); al*=.55+.45*sin(uT*7.-q); }
    if(al<.004) discard; o=vec4(A*(1.+em),al*(pat==23.?1.:q)); return; }
  if(pat==1.){ vec2 p=vW.xz; vec2 t=floor(p/.6); vec2 f=fract(p/.6); float n=vn(p*90.)*.5+vn(p*38.)*.5; A*=.72+.42*n; A*=.94+.12*h1(t); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); A*=.86+.14*smoothstep(0.,.025,e); }
  else if(pat==2.){ vec2 p=vS.x>vS.z?vL.zx:vL.xz; if(abs(vLN.y)<.5) p=vec2(vL.y,vL.x+vL.z); p+=vW.xz*.0+floor(q*7.); float g=vn(vec2(p.x*42.+vn(p*vec2(3.,1.2))*7.,p.y*1.6)); float g2=vn(vec2(p.x*160.,p.y*5.)); A*=.68+.38*g+.12*g2; ro=.32+.2*g; }
  else if(pat==3.){ vec3 l=vL/max(vS.x,.001); vec2 u=abs(vLN.y)>.6?l.xz:(abs(vLN.x)>.6?l.zy:l.xy); vec2 g=u*6.; g.x+=.5*mod(floor(g.y),2.); vec2 f=fract(g)-.5; float an=atan(f.x,f.y); float st=.23+.1*cos(an*5.);
    A=mix(A,vec3(1.,.72,.26),smoothstep(.02,-.02,length(f)-st*.8)); A*=.9+.12*fb(u*9.); ro=.17;
    vec3 k3=vL*11./max(vS.x*4.,.2); float n=fb(k3.xy*2.+k3.z*1.7)*.62+fb(k3.zy*2.3+11.)*.38; n=smoothstep(.24,.74,n);
    if(n<q*1.02&&q>.01){ A=vec3(.42,.25,.12)*(.8+.35*vn(vec2(u.x*70.,u.y*3.))); ro=.85; } else if(n<q*1.02+.05&&q>.01){ A=vec3(.9,.87,.82); ro=.8; } }
  else if(pat==4.){ float a=abs(vLN.z)>.5?vW.x:vW.z; E=city(vec2(a,vW.y))*.85; A=vec3(.02); ro=.06; if(q>.5){ o=vec4(pow(aces(E*.92),vec3(1./2.2)),1.); return; } }
  else if(pat==5.){ if(vLN.z>.5){ vec2 u=vL.xy/vS.xy+.5; float c=floor(q+.5); vec2 cell=vec2(mod(c,4.),floor(c/4.)); vec3 t=texture(uAtlas,(cell+vec2(u.x,1.-u.y)*.985+.0075)*vec2(.25,.125)).rgb; t=pow(t,vec3(2.2)); A=t; E=t*em; em=0.; } }
  else if(pat==6.){ float m=panel(vW.xz,.015); vec2 f=abs(fract(vW.xz/.6)-.5); float gr=smoothstep(.488,.497,max(f.x,f.y)); A*=1.-.25*gr; A*=.95+.06*vn(vW.xz*60.); E=vec3(1.,.95,.86)*m*1.9; }
  else if(pat==7.){ A*=.95+.06*vn(vec2(vW.x+vW.z,vW.y)*46.); if(vW.y<.95){ A=mix(A,vec3(.2,.105,.055)*(.8+.3*vn(vec2((vW.x+vW.z)*34.,vW.y*2.))),step(vW.y,.9)); ro=.4; float s=fract((vW.x+vW.z)/.5); A*=.8+.2*smoothstep(0.,.03,min(s,1.-s)); } }
  else if(pat==8.){ vec2 t=vW.xz/1.2; vec2 f=fract(t); float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float v=fb(vW.xz*1.3+fb(vW.xz*2.7)*2.4); A*=.78+.3*v; A*=.75+.25*smoothstep(0.,.01,e); A*=.96+.07*h1(floor(t)); ro=.09+.05*v; }
  else if(pat==9.){ float k=.55+.45*sin(uT*3.+q*6.); E=A*(1.2+2.6*k); }
  else if(pat==10.){ float n=vn(vec2(atan(vL.x,vL.z)*9.,vL.y*22.)); A*=.45+.95*n; N=normalize(N+(vec3(vn(vW.xy*50.),vn(vW.yz*50.),vn(vW.zx*50.))-.5)*1.1); }
  else if(pat==11.){ A*=.93+.09*vn(vW.xz*9.); E=vec3(.7,.85,1.)*step(.985,h1(floor(vW.xz*60.)))*.7; }
  float NV=max(dot(N,V),0.); float sh=shadow(); float nl=max(dot(N,uSun),0.);
  float ao=mix(.62,1.,smoothstep(0.,.45,vW.y)); if(N.y>.7) ao=1.; ao*=.72+.28*smoothstep(-1.,.2,N.y);
  vec3 dif=mix(uGnd,uAmb,N.y*.5+.5)*ao*(.62+.38*sh)+uSunC*nl*sh;
  vec3 sp=vec3(0.); vec3 H=normalize(uSun+V); float gl=1.-ro; float pw=exp2(1.+gl*9.); float spk=pow(max(dot(N,H),0.),pw)*(.05+gl*gl*1.6)*nl*sh;
  for(int i=0;i<6;i++){ vec3 d=uPL[i].xyz-vW; float r2=dot(d,d); float R=uPL[i].w; float at=max(1.-r2/(R*R),0.); at*=at; if(at>0.){ vec3 l=d/sqrt(r2+.001); float n2=max(dot(N,l)*.8+.2,0.); dif+=uPC[i]*n2*at; sp+=uPC[i]*pow(max(dot(N,normalize(l+V)),0.),pw)*gl*at; } }
  vec3 F0=mix(vec3(.04),A,metal); vec3 F=F0+(max(vec3(gl),F0)-F0)*pow(1.-NV,5.);
  vec3 R=reflect(-V,N); vec3 spec=env(vW,R,ro)*F*(.35+.65*gl)*(.55+.45*sh)+(spk*uSunC+sp)*mix(vec3(1.),A,metal);
  vec3 c=A*(1.-metal*.85)*dif+spec+E+A*em;
  c+=A*pow(1.-NV,3.)*.16*uAmb; // soft rim

  float d=length(uEye-vW); c=mix(uFog,c,exp(-pow(d*uFogD,1.6)));
  float a=1.; if(vM.x<0.){ a=-vM.x; a=clamp(a+pow(1.-NV,3.)*.5,0.,1.); }
  o=vec4(pow(aces(c*.92),vec3(1./2.2)),a); }`;
const VS_Q = `#version 300 es
out vec2 u; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); u=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FS_DOWN = `#version 300 es
precision mediump float; in vec2 u; out vec4 o; uniform sampler2D t; uniform vec2 d; uniform float th;
void main(){ vec3 c=vec3(0.); if(th>0.){ for(int i=0;i<4;i++){ vec2 k=vec2(float(i&1)-.5,float(i>>1)-.5)*2.; vec3 s=texture(t,u+k*d).rgb; float l=max(s.r,max(s.g,s.b)); c+=s*smoothstep(th,1.,l);} c*=.25; }
 else { c=texture(t,u).rgb*.227; c+=(texture(t,u+d*1.385).rgb+texture(t,u-d*1.385).rgb)*.316; c+=(texture(t,u+d*3.231).rgb+texture(t,u-d*3.231).rgb)*.0703; } o=vec4(c,1.); }`;
const FS_COMP = `#version 300 es
precision mediump float; in vec2 u; out vec4 o; uniform sampler2D t,b; uniform float sp,hurt,asp,bl; uniform vec2 px;
void main(){ vec2 c=u-.5; float r=length(c*vec2(1.,.8)); vec3 k=texture(t,u).rgb;
 if(sp>.01){ float a=smoothstep(.16,.7,r)*sp; vec3 s=k; for(int i=1;i<7;i++) s+=texture(t,.5+c*(1.-a*.022*float(i))).rgb; k=s/7.; }
 k+=texture(b,u).rgb*bl; float v=smoothstep(.95,.32,r); k*=mix(.7,1.,v); k=mix(k,k*vec3(1.04,1.,.95)+vec3(.008,.0,.012),.8);
 k=mix(k,vec3(.75,.02,.05),hurt*smoothstep(.25,.75,r)); o=vec4(k,1.); }`;

/* ---------- geometry ---------- */
function geoRound(seg) {
  const P = [], N = [], S = [], I = [], ph = [], th = [];
  for (let q = 0; q < 4; q++) for (let k = 0; k <= seg; k++) ph.push([q * Math.PI / 2 + k / seg * Math.PI / 2, [1, -1, -1, 1][q], [1, 1, -1, -1][q]]);
  for (let h = 0; h < 2; h++) for (let k = 0; k <= seg; k++) th.push([h * Math.PI / 2 + k / seg * Math.PI / 2, h ? -1 : 1]);
  const W = ph.length;
  for (const [t, sy] of th) for (const [p, sx, sz] of ph) { const s = Math.sin(t); N.push(s * Math.cos(p), Math.cos(t), s * Math.sin(p)); S.push(sx, sy, sz); P.push(0, 0, 0); }
  for (let r = 0; r < th.length - 1; r++) for (let c = 0; c < W; c++) { const a = r * W + c, b = r * W + (c + 1) % W, d = a + W, e = b + W; I.push(a, b, d, b, e, d); }
  const cap = (r, f) => { const q = [0, 1, 2, 3].map(i => r * W + i * (seg + 1)); f ? I.push(q[0], q[2], q[1], q[0], q[3], q[2]) : I.push(q[0], q[1], q[2], q[0], q[2], q[3]); };
  cap(0, true); cap(th.length - 1, false);
  return { P, N, S, I };
}
function geoLathe(prof, seg) { // prof: [r,y,nr,ny]
  const P = [], N = [], S = [], I = [];
  for (const [r, y, nr, ny] of prof) for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a); P.push(r * c, y, r * s); N.push(nr * c, ny, nr * s); S.push(0, 0, 0); }
  const W = seg + 1; for (let r = 0; r < prof.length - 1; r++) { const [a0, , n0, m0] = prof[r], [a1, , n1, m1] = prof[r + 1]; if (prof[r].brk) continue; for (let i = 0; i < seg; i++) { const a = r * W + i; I.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); } }
  return { P, N, S, I };
}
function makeGeos() {
  const br = a => (a.brk = 1, a), sp = []; for (let i = 0; i <= 10; i++) { const t = i / 10 * Math.PI; sp.push([Math.sin(t) * .5, Math.cos(t) * .5, Math.sin(t), Math.cos(t)]); }
  const n = Math.SQRT1_2;
  return {
    box: geoRound(1), rbox: geoRound(4), sph: geoLathe(sp, 16),
    cyl: geoLathe([[0, .5, 0, 1], br([.47, .5, 0, 1]), [.47, .5, n, n], br([.5, .47, 1, 0]), [.5, .47, 1, 0], br([.5, -.47, 1, 0]), [.47, -.5, 0, -1], [0, -.5, 0, -1]], 20),
    cone: geoLathe([[.0, .5, .9, .43], br([.5, -.5, .9, .43]), [.5, -.5, 0, -1], [0, -.5, 0, -1]], 18),
    quad: { P: [-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], N: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], S: Array(12).fill(0), I: [0, 1, 2, 0, 2, 3] }
  };
}

/* ---------- renderer ---------- */
const R3 = {
  scale: 1, quality: 'auto', speed: 0, hurt: 0, chunks: [], dyn: null, stats: { calls: 0, inst: 0 },
  sun: [.36, .86, .36], sunC: [1.25, 1.12, .95], amb: [.62, .6, .62], gnd: [.27, .22, .19], fog: [.34, .27, .25], fogD: .017, H: 3.2, lights: [],
  init(cv) {
    const gl = this.gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) return false; this.cv = cv;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); } return { p, u }; };
    this.pm = prog(VS_MAIN, FS_MAIN); this.ps = prog(VS_SH, FS_SH); this.pd = prog(VS_Q, FS_DOWN); this.pc = prog(VS_Q, FS_COMP);
    this.geo = {}; const G = makeGeos();
    for (const k of GEOS) { const g = G[k], mk = (a, t, T) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, new T(a), gl.STATIC_DRAW); return b; }; this.geo[k] = { p: mk(g.P, gl.ARRAY_BUFFER, Float32Array), n: mk(g.N, gl.ARRAY_BUFFER, Float32Array), s: mk(g.S, gl.ARRAY_BUFFER, Float32Array), i: mk(g.I, gl.ELEMENT_ARRAY_BUFFER, Uint16Array), c: g.I.length }; }
    this.dv = {}; for (const l of LAYERS) { this.dv[l] = {}; for (const g of GEOS) { const b = gl.createBuffer(); this.dv[l][g] = { b, v: this.vao(g, b), cap: 0 }; } }
    this.shadow(2048); this.empty = gl.createVertexArray(); this.vp = new Float32Array(16); this.planes = []; return true;
  },
  shadow(n) {
    const gl = this.gl; if (this.st) { gl.deleteTexture(this.st); gl.deleteFramebuffer(this.sf); } this.sn = n;
    this.st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, n, n, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.st, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  },
  atlas(cv) { const gl = this.gl; this.at = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.at); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); },
  vao(g, inst) {
    const gl = this.gl, G = this.geo[g], v = gl.createVertexArray(); gl.bindVertexArray(v);
    [G.p, G.n, G.s].forEach((b, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); });
    gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (let i = 0; i < 5; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(3 + i, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, G.i); gl.bindVertexArray(null); return v;
  },
  // static chunks: [{sink, x0,z0,x1,z1}]
  setStatic(list) {
    const gl = this.gl; for (const c of this.chunks) for (const d of c.d) { gl.deleteBuffer(d.b); gl.deleteVertexArray(d.v); }
    this.chunks = list.map(c => { const d = []; for (const l of LAYERS) for (const g of GEOS) { const B = c.sink.b[l][g]; if (!B.n) continue; const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, B.a.subarray(0, B.n * STRIDE), gl.STATIC_DRAW); d.push({ l, g, b, n: B.n, v: this.vao(g, b) }); } return { ...c, sink: null, d }; });
  },
  resize() {
    const gl = this.gl, dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(2, Math.round(this.cv.clientWidth * dpr * this.scale)), h = Math.max(2, Math.round(this.cv.clientHeight * dpr * this.scale));
    if (w === this.w && h === this.h && this.fb) return; this.w = this.cv.width = w; this.h = this.cv.height = h;
    if (this.fb) { gl.deleteFramebuffer(this.fb); gl.deleteFramebuffer(this.fr); gl.deleteRenderbuffer(this.rc); gl.deleteRenderbuffer(this.rd); gl.deleteTexture(this.tx); for (const b of this.bl) { gl.deleteFramebuffer(b.f); gl.deleteTexture(b.t); } }
    const ms = Math.min(this.msaa ?? 4, gl.getParameter(gl.MAX_SAMPLES)), rb = (f, a) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, r); return r; };
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); this.rc = rb(gl.RGBA8, gl.COLOR_ATTACHMENT0); this.rd = rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
    const tg = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const m = tg(w, h); this.tx = m.t; this.fr = m.f; const bw = Math.max(1, w >> 2), bh = Math.max(1, h >> 2); this.bl = [tg(bw, bh), tg(bw, bh)];
  },
  camera(eye, at, fov, up) {
    this.eye = eye; const asp = this.w / this.h, V = M4.look(eye, at, up); this.V = V; M4.mul(M4.persp(fov, asp, .05, 90), V, this.vp); const m = this.vp, P = [];
    for (const [r, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1]]) { const p = [0, 1, 2, 3].map(c => m[c * 4 + 3] + s * m[c * 4 + r]); const l = Math.hypot(p[0], p[1], p[2]); P.push(p.map(v => v / l)); } this.planes = P;
  },
  vis(x, y, z, r) { for (const p of this.planes) if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; return true; },
  visBox(c) { for (const p of this.planes) { const x = p[0] > 0 ? c.x1 : c.x0, y = p[1] > 0 ? this.H + .2 : -.1, z = p[2] > 0 ? c.z1 : c.z0; if (p[0] * x + p[1] * y + p[2] * z + p[3] < 0) return false; } return true; },
  project(x, y, z) { const m = this.vp, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < .1) return null; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5, .5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5, w]; },
  render(dyn, focus, time) {
    const gl = this.gl; this.stats.calls = this.stats.inst = 0;
    for (const l of LAYERS) for (const g of GEOS) { const B = dyn.b[l][g], D = this.dv[l][g]; D.n = B.n; if (!B.n) continue; gl.bindBuffer(gl.ARRAY_BUFFER, D.b); const need = B.n * STRIDE * 4; if (D.cap < need) { D.cap = B.a.byteLength; gl.bufferData(gl.ARRAY_BUFFER, D.cap, gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, B.a.subarray(0, B.n * STRIDE)); }
    const draw = (pr, d) => { gl.uniform1f(pr.u.uBox, d.g === 'box' || d.g === 'rbox' ? 1 : 0); gl.bindVertexArray(d.v); gl.drawElementsInstanced(gl.TRIANGLES, this.geo[d.g].c, gl.UNSIGNED_SHORT, 0, d.n); this.stats.calls++; this.stats.inst += d.n; };
    const dl = l => GEOS.filter(g => this.dv[l][g].n).map(g => ({ g, v: this.dv[l][g].v, n: this.dv[l][g].n }));
    // shadow pass
    const S = 26, L = this.sun, u = S / this.sn, sx = Math.round(focus[0] / u / 8) * u * 8, sz = Math.round(focus[2] / u / 8) * u * 8;
    const sv = M4.look([sx + L[0] * 20, L[1] * 20, sz + L[2] * 20], [sx, 0, sz], [0, 0, 1]), SM = M4.mul(M4.ortho(S, S, 1, 45), sv);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(gl.CCW);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, this.sn, this.sn); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(this.ps.p); gl.uniformMatrix4fv(this.ps.u.uVP, false, SM); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    for (const c of this.chunks) if (c.x1 > sx - S / 2 && c.x0 < sx + S / 2 && c.z1 > sz - S / 2 && c.z0 < sz + S / 2) for (const d of c.d) if (d.l === 'op') draw(this.ps, d);
    for (const d of dl('op')) draw(this.ps, d); gl.disable(gl.POLYGON_OFFSET_FILL);
    // main pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.w, this.h); const f = this.fog; gl.clearColor(Math.pow(f[0], .45), Math.pow(f[1], .45), Math.pow(f[2], .45), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const P = this.pm, U = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(U.uVP, false, this.vp); gl.uniformMatrix4fv(U.uSM, false, SM); gl.uniform3fv(U.uEye, this.eye); gl.uniform3fv(U.uSun, L.map(v => v / Math.hypot(...L))); gl.uniform3fv(U.uSunC, this.sunC); gl.uniform3fv(U.uAmb, this.amb); gl.uniform3fv(U.uGnd, this.gnd); gl.uniform3fv(U.uFog, this.fog); gl.uniform1f(U.uFogD, this.fogD); gl.uniform1f(U.uT, time % 1000); gl.uniform1f(U.uH, this.H); gl.uniform1f(U.uSTex, this.sn);
    const pl = new Float32Array(24), pc = new Float32Array(18); this.lights.slice(0, 6).forEach((l, i) => { pl.set([l.x, l.y, l.z, l.R], i * 4); pc.set(l.c, i * 3); }); for (let i = this.lights.length; i < 6; i++) pl[i * 4 + 3] = .001; gl.uniform4fv(U.uPL, pl); gl.uniform3fv(U.uPC, pc);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.at); gl.uniform1i(U.uAtlas, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.uniform1i(U.uShadow, 1);
    const vis = this.chunks.filter(c => this.visBox(c));
    for (const d of dl('op')) draw(P, d); for (const d of dl('nc')) draw(P, d);
    for (const c of vis) for (const d of c.d) if (d.l === 'op' || d.l === 'nc') draw(P, d);
    gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const c of vis) for (const d of c.d) if (d.l === 'gl') draw(P, d); for (const d of dl('gl')) draw(P, d);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE); for (const c of vis) for (const d of c.d) if (d.l === 'ad') draw(P, d); for (const d of dl('ad')) draw(P, d);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // post
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fr); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindVertexArray(this.empty); gl.activeTexture(gl.TEXTURE0); const D = this.pd; gl.useProgram(D.p); gl.uniform1i(D.u.t, 0); const [A, B] = this.bl; gl.viewport(0, 0, A.w, A.h);
    const pass = (src, dst, dx, dy, th) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform2f(D.u.d, dx, dy); gl.uniform1f(D.u.th, th); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    pass(this.tx, A.f, 1 / this.w, 1 / this.h, .8); for (let i = 1; i < 3; i++) { pass(A.t, B.f, i / A.w, 0, 0); pass(B.t, A.f, 0, i / A.h, 0); }
    const C = this.pc; gl.useProgram(C.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.w, this.h); gl.uniform1i(C.u.t, 0); gl.uniform1i(C.u.b, 1); gl.uniform1f(C.u.sp, this.speed); gl.uniform1f(C.u.hurt, this.hurt); gl.uniform1f(C.u.bl, .42);
    gl.bindTexture(gl.TEXTURE_2D, this.tx); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
  }
};
