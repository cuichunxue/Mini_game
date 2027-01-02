/* 水中の光と、魚の形。魚は Blender で作り、うろこ・えら・ひれ条の凹凸と陰を焼きこんだ自作モデル */
const T3 = THREE, V3 = T3.Vector3;
/* ---------- 水の光 ---------- */
const U = { uT: { value: 0 }, uCam: { value: new V3() }, uUp: { value: new V3() }, uMid: { value: new V3() }, uDn: { value: new V3() }, uSun: { value: new V3() }, uS: { value: new V3(.28, .92, -.26).normalize() }, uFog: { value: .02 }, uExt: { value: new V3() }, uCa: { value: null }, uDet: { value: null }, uCS: { value: new T3.Vector2(1, .05) }, uLP: { value: new V3() }, uLC: { value: new V3() }, uEx: { value: 1 }, uFl: { value: 0 } };
const GL_U = `
uniform float uT,uFog,uEx,uFl; uniform vec3 uCam,uUp,uMid,uDn,uSun,uS,uExt,uLP,uLC; uniform sampler2D uCa,uDet; uniform vec2 uCS;
vec3 water(vec3 d){ float u=d.y; vec3 c=u>0.?mix(uMid,uUp,pow(u,.75)):mix(uMid,uDn,pow(-u,.55)); float s=max(dot(d,uS),0.); return c+uSun*(pow(s,6.)*.10+pow(s,40.)*.35); }
float caust(vec3 p){ vec2 q=(p.xz-uS.xz/uS.y*p.y)*uCS.y; float a=texture2D(uCa,q+uT*vec2(.010,.014)).r,b=texture2D(uCa,q*1.17+.37-uT*vec2(.013,.008)).r; return min(a,b); }
vec3 tone(vec3 c){ c*=uEx; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(.4545)); }
vec3 fogIt(vec3 c,vec3 P){ vec3 v=P-uCam; float d=length(v); return mix(water(v/d),c*exp(-uExt*d),exp(-pow(d*uFog,1.35))); }
vec3 uw(vec3 alb,vec3 N,vec3 P,float sp,float gl,float wrap){
  vec3 V=normalize(uCam-P); float dep=exp(P.y*.0115),nl=dot(N,uS),di=max((nl+wrap)/(1.+wrap),0.),ca=caust(P)*smoothstep(-.35,.5,N.y)*uCS.x;
  vec3 L=uSun*dep*(di*(.55+ca*3.4))+mix(uDn*1.3,uUp*1.25+uMid*.3,N.y*.5+.5)*1.05;
  vec3 l=uLP-P; float ld=length(l); l/=ld; float at=1./(1.+ld*ld*.035); L+=uLC*at*max((dot(N,l)+.35)/1.35,0.);
  vec3 H=normalize(uS+V); float s=pow(max(dot(N,H),0.),gl)*sp; vec3 Hl=normalize(l+V); vec3 c=alb*L+uSun*dep*s*(.35+ca*3.)+uLC*at*pow(max(dot(N,Hl),0.),gl)*sp*.7;
  float fr=pow(1.-max(dot(N,V),0.),4.); return c+water(reflect(-V,N))*fr*sp*.5; }
`;
const mat = (o) => new T3.ShaderMaterial({ uniforms: { ...U, ...(o.u || {}) }, vertexShader: o.v, fragmentShader: GL_U + o.f, side: o.two ? T3.DoubleSide : o.back ? T3.BackSide : T3.FrontSide, transparent: !!o.tr, depthWrite: !o.tr, blending: o.add ? T3.AdditiveBlending : T3.NormalBlending, extensions: { derivatives: true } });
/* ---------- 魚のシェーダー: 背骨の波で泳ぎ、あごを開き、体をひねる ---------- */
const FISH_V = `
attribute vec4 aP,iA,iB; attribute vec2 uv2; uniform vec4 uW,uJ; uniform vec2 uB; varying vec3 vP,vO,vX,vY,vN; varying vec4 vF,vB,vD; varying vec2 vU;
void main(){ vec3 p=position; float t=p.z+.5,jw=aP.z; vF=vec4(aP.x*8.226,aP.y*8.226,aP.z,aP.w); vB=iB; vO=position; vU=uv2; vN=normal; float ja=0.; if(uB.y>.001){ float b=(p.z-uB.x)/.085; p.xy*=1.+uB.y*exp(-b*b); }
  if(vF.y>3.5&&vF.y<4.5){ float w=jw; p.xy*=1.+w*(iA.w*1.9+.18*sin(iA.x*.6)); p.x+=w*.07*sin(iA.x*.8+vF.x*9.-w*5.); p.y+=w*.07*cos(iA.x*.7+vF.x*7.-w*5.); }
  else { ja=jw*iA.w*uJ.z; float c=cos(ja),s=sin(ja); vec2 r=vec2(p.y-uJ.x,p.z-uJ.y); p.y=uJ.x+r.x*c+r.y*s; p.z=uJ.y+r.y*c-r.x*s; if(jw<.01){ float h=smoothstep(uJ.y+.02,-.5,p.z)*iA.w*uJ.z*.16; p.y+=h*(uJ.y-p.z); } }
  float e=uW.x*(.18+t*t*1.35)*iA.y,ph=iA.x-t*uW.y,o=e*sin(ph),d=-e*uW.y*cos(ph)+uW.x*2.7*t*iA.y*sin(ph),b=iA.z*.42,q=t-.34; o+=b*q*abs(q)*1.6; d+=b*abs(q)*3.2;
  if(uW.z>.5){ p.y+=o*.9; p.x+=b*q*abs(q)*1.2; } else p.x+=o; vD=vec4(d,ja,uW.z,0.);
  if(vF.y>.5&&vF.y<1.5){ float f=abs(p.x)*aP.w; p.y+=f*.35*sin(iA.x*.55+1.); p.x+=.012*(1.-aP.w)*vF.x*sin(iA.x*1.3-t*9.); }
  vec4 w=instanceMatrix*vec4(p,1.); vP=w.xyz; vX=instanceMatrix[0].xyz; vY=instanceMatrix[1].xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FISH_F = `
varying vec3 vP,vO,vX,vY,vN; varying vec4 vF,vB,vD; varying vec2 vU; uniform vec4 uK; uniform vec3 uGlow; uniform sampler2D uCol,uNor;
void main(){ vec4 T=texture2D(uCol,vU); if(T.a<.5)discard; vec3 c=pow(T.rgb,vec3(2.2)); bool eye=vF.y>1.5&&vF.y<2.5,sm=vF.y>1.5&&vF.y<5.5&&(vF.y<2.5||vF.y>4.5);
  vec3 n=texture2D(uNor,vU).xyz*2.-1.; if(vF.y<.5||vF.y>.5&&vF.y<1.5||vF.y>3.5&&vF.y<4.5){ if(vO.x<-.0004&&vF.y<3.5)n.x=-n.x; } else n=vN; float wr=.3,sp=uK.x,gl=uK.y;
  float cj=cos(vD.y),sj=sin(vD.y); n=vec3(n.x,n.y*cj+n.z*sj,n.z*cj-n.y*sj); if(vD.z>.5)n.z-=n.y*vD.x*.9; else n.z-=n.x*vD.x;
  vec3 X=normalize(vX),Y=normalize(vY),Z=cross(X,Y),N=normalize(X*n.x+Y*n.y+Z*n.z),V=normalize(uCam-vP); if(dot(N,V)<0.&&vF.y>.5)N=-N;
  if(vF.y<.5){ float l=dot(c,vec3(.33)); sp*=.55+l*1.1; } else if(vF.y<1.5){ wr=.9; sp*=.3; } else if(eye){ sp=3.2; gl=130.; } else if(vF.y<3.5){ sp=.55; gl=34.; }
  c*=.92+.16*fract(vB.y*7.3); vec3 o=uw(c,N,vP,sp,gl,wr);
  if(vF.y>.5&&vF.y<1.5)o+=c*uSun*exp(vP.y*.0115)*pow(max(dot(-V,uS),0.),2.)*.55; /* ひれは光を通す */
  if(vF.y<.5){ float f0=pow(1.-max(dot(N,V),0.),3.); o+=(.5+.5*cos(6.283*(f0*1.2+vec3(0.,.33,.67))))*f0*sp*.10*(uUp+uSun*.2); } /* 虹色のつや */
  if(vF.y>4.5)o+=(uGlow+c*.3)*(1.5+.5*sin(uT*3.+vB.y*9.));
  float fr=pow(1.-max(dot(N,V),0.),2.2); o+=max(vB.x,0.)*(fr*.75+.05)*vec3(1.,.78,.34)*.62; o+=max(-vB.x,0.)*(fr*.8+.06)*vec3(1.,.07,.03)*.9; o+=step(2.,vB.x)*vec3(.55,.34,.06)*(.7+.3*sin(uT*9.)); o=mix(o,vec3(1.6,.5,.35),vB.z*.55); o+=mix(vec3(.5,.85,1.),uGlow,step(.01,uGlow.x))*vB.w*fr;
  gl_FragColor=vec4(tone(fogIt(o,vP)),1.); }`;
/* ---------- 小道具 ---------- */
const hx = h => { const f = v => Math.pow(v / 255, 2.2); return [f(h >> 16 & 255), f(h >> 8 & 255), f(h & 255)]; }, mix3 = (a, b, t) => { t = clamp(t, 0, 1); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; };
/* ---------- 魚のモデルを読む ---------- */
const ALIAS = { me1: 'aji', me2: 'maguro', me3: 'shark', onikamasu: 'barra', orcaB: 'orca' }, GLOW = { hadaka: [.05, .75, 1.1], anko: [.35, 1.3, 1.1], daiou: [.5, .08, .05] }, MOD = {};
const texL = new T3.TextureLoader(), texOf = async (u, a = 4) => { const t = await texL.loadAsync(u); t.flipY = false; t.anisotropy = a; return t; };
function loadFish(k) { k = ALIAS[k] || k; return MOD[k] ||= (async () => { const [b, col, nor] = await Promise.all([fetch(`fish/${k}.bin`).then(r => { if (!r.ok) throw Error(k); return r.arrayBuffer(); }), texOf(`fish/${k}.webp`), texOf(`fish/${k}_n.webp`)]), L = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, L))); let o = 4 + L; const n = h.n, P = new Int16Array(b, o, n * 4); o += n * 8; const u = new Uint16Array(b, o, n * 2); o += n * 4; const N = new Int8Array(b, o, n * 4); o += n * 4; const A = new Uint8Array(b, o, n * 4); o += n * 4; const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = P[i * 4 + j] / 32767 * h.s; const g = new T3.BufferGeometry(), a = (q, r, s, z = true) => g.setAttribute(q, new T3.BufferAttribute(r, s, z)); a('position', p, 3, false); a('uv2', u, 2); a('normal', N, 4); a('aP', A, 4); g.setIndex(new T3.BufferAttribute(new Uint16Array(b, o, h.i), 1)); return MOD[k] = { h, g, col, nor }; })().catch(e => { delete MOD[k]; throw e; }); }
const seaFish = k => { const G = STAGE[k]; return [...new Set([G.me, G.boss[0], ...G.fish.map(f => f[0]), ...G.hunt.map(f => f[0]), ...(k < 4 ? [STAGE[k + 1].me] : [])])]; }, loadSea = k => Promise.all(seaFish(k).map(loadFish)), hasSea = k => seaFish(k).every(q => MOD[ALIAS[q] || q]?.g);
class Shoal { /* 同じ種をまとめて描く */
  constructor(key, max) { key = ALIAS[key] || key; const M = MOD[key], h = M.h, g = new T3.BufferGeometry(); for (const k in M.g.attributes) g.setAttribute(k, M.g.attributes[k]); g.setIndex(M.g.index); this.a = new T3.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T3.DynamicDrawUsage); this.b = new T3.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(T3.DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); this.m = new T3.InstancedMesh(g, mat({ v: FISH_V, f: FISH_F, two: 1, u: { uCol: { value: M.col }, uNor: { value: M.nor }, uJ: { value: new T3.Vector4(...h.j, 0) }, uW: { value: new T3.Vector4(...h.w) }, uK: { value: new T3.Vector4(...h.k) }, uB: { value: new T3.Vector2(0, 0) }, uGlow: { value: new V3(...(GLOW[key] || [0, 0, 0])) } } }), max); this.m.frustumCulled = false; this.m.instanceMatrix.setUsage(T3.DynamicDrawUsage); this.max = max; this.n = 0; }
  add(f, L, hit = 0, glow = 0, roll = 0) { if (this.n >= this.max) return; const i = this.n++; basis(f.d, roll); M4.makeBasis(vx, vy, vz); M4.scale(v1.set(L, L, L)); M4.setPosition(f.p[0], f.p[1], f.p[2]); this.m.setMatrixAt(i, M4); this.a.setXYZW(i, f.ph, f.amp, f.bend, f.jaw); this.b.setXYZW(i, f.rim || 0, f.id * .137 % 1, hit, glow); }
  end() { this.m.count = this.n; this.m.visible = this.n > 0; this.m.instanceMatrix.needsUpdate = this.a.needsUpdate = this.b.needsUpdate = true; this.n = 0; }
}
const M4 = new T3.Matrix4(), v1 = new V3(), vx = new V3(), vy = new V3(), vz = new V3(), UPV = new V3(0, 1, 0);
function basis(d, roll) { vz.set(-d[0], -d[1], -d[2]); vx.crossVectors(UPV, vz).normalize(); vy.crossVectors(vz, vx); if (roll) { const c = Math.cos(roll), s = Math.sin(roll), x = vx.clone(); vx.multiplyScalar(c).addScaledVector(vy, s); vy.multiplyScalar(c).addScaledVector(x, -s); } }
