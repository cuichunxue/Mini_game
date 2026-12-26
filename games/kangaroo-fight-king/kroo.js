/* (c) 2026 Sai. All rights reserved. https://cuichunxue.github.io/Mini_game/terms.html */
/* ===== カンガルー: 形・毛並み・骨の動き ===== */
'use strict';
const T3 = THREE, V3 = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z), QT = () => new T3.Quaternion(), lin = h => new T3.Color(h).convertSRGBToLinear();
const PALS = [ // 地色・腹・濃色・トランクス・帯・グローブ・はちまき・縁の光
  { b: 0xb06a34, l: 0xf0cf9c, d: 0x4a2812, t: 0xf2b418, s: 0xb3121c, g: 0xd01424, h: 0xd01424 },
  { b: 0x7d8494, l: 0xdfe4ec, d: 0x343a48, t: 0x1d4fb8, s: 0xffffff, g: 0x1c55d8 },
  { b: 0x86803f, l: 0xe6dcae, d: 0x39381c, t: 0x1f7a48, s: 0xf0c020, g: 0x12934e },
  { b: 0xa8584c, l: 0xf6d6cc, d: 0x4c1f22, t: 0x7a24a8, s: 0xff8ac8, g: 0x9a2fd0 },
  { b: 0x3a3632, l: 0x9a9088, d: 0x0e0c0c, t: 0xb01818, s: 0x111111, g: 0xe2e2e2 },
  { b: 0xd09a40, l: 0xfdeabf, d: 0x6a3c10, t: 0x141418, s: 0xf5c33a, g: 0x1a1a1e },
  { b: 0xc8b494, l: 0xe6d8bc, d: 0x7a6248, t: 0x8c8c90, s: 0xd84a28, g: 0x9a7a4a }];
const KM = {}; { const K = window.KROO, un = q => { const s = atob(q.d), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); const n = q.n, B = u.buffer; const p = new Int16Array(B, 0, n * 4), P = new Float32Array(n * 3), M = new Float32Array(n); for (let i = 0; i < n; i++) { P[i * 3] = p[i * 4] / 16000; P[i * 3 + 1] = p[i * 4 + 1] / 16000; P[i * 3 + 2] = p[i * 4 + 2] / 16000; M[i] = p[i * 4 + 3] / 100; } const si = new Uint8Array(B, n * 16, n * 4), sw = new Uint8Array(B, n * 20, n * 4), gl = K.bones.indexOf('glL'), gr = K.bones.indexOf('glR'); for (let i = 0; i < n; i++) if (M[i] >= 2.9 && M[i] < 4.9) { si[i * 4] = P[i * 3] > 0 ? gl : gr; sw[i * 4] = 255; sw[i * 4 + 1] = sw[i * 4 + 2] = sw[i * 4 + 3] = 0; }
  const g = new T3.BufferGeometry(), at = (k, a, c, nm) => g.setAttribute(k, new T3.BufferAttribute(a, c, nm)); at('position', P, 3); at('normal', new Int8Array(B, n * 8, n * 4), 4, true); at('aF', new Int8Array(B, n * 12, n * 4), 4, true); at('skinIndex', new Uint8Array(B, n * 16, n * 4), 4); at('skinWeight', new Uint8Array(B, n * 20, n * 4), 4, true); at('aA', new Uint8Array(B, n * 24, n * 4), 4, true); at('mid', M, 1); g.setIndex(new T3.BufferAttribute(new Uint16Array(B.slice(n * 28, n * 28 + q.nt * 6)), 1)); g.nb = q.nb; return g; };
  KM.hi = un(K.hi); KM.lo = un(K.lo); KM.names = K.bones; KM.par = K.par; KM.rest = K.head.map(h => V3(...h)); KM.ix = {}; K.bones.forEach((b, i) => KM.ix[b] = i); KM.tip = K.tip; K.hi.d = K.lo.d = ''; }
const FURV = `attribute float mid;attribute vec4 aA;attribute vec4 aF;varying vec3 vP;varying vec4 vA;varying float vM;uniform float uHurt,uFl;
#ifdef SHELL
attribute float aS;varying float vS;
#endif`, FURB = `vec3 transformed=position;vP=position;vA=aA;vM=mid;{vec3 q=position-vec3(.078,1.625,.155);float k=exp(-dot(q,q)*420.)*uHurt;if(mid<1.)transformed+=normal*k*.022;}
#ifdef SHELL
vS=aS;float fl=aA.w*uFl;transformed+=normal*aS*fl+aF.xyz*aS*aS*fl*1.15;
#endif`;
const FURF = `varying vec3 vP;varying vec4 vA;varying float vM;uniform vec3 uB,uL,uD,uT,uS,uG,uH,uRim;uniform float uHurt,uFlash,uLid,uHb,uGlow;uniform vec2 uGaze;
#ifdef SHELL
varying float vS;
#endif
float h31(vec3 p){p=fract(p*vec3(.1031,.1130,.1373));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gR,gM,gA;vec3 gE;`;
const FURC = `{float m=floor(vM+.01);float inner=(vM-m)*2.;vec3 c;gR=.85;gM=0.;gE=vec3(0.);gA=mix(.35,1.,vA.z);
if(m<.5){float n=vn3(vP*9.)*.6+vn3(vP*31.)*.4;c=mix(uB,uL,smoothstep(.25,.75,vA.x+(n-.5)*.45));c=mix(c,uD,smoothstep(.15,.95,vA.y+(n-.5)*.35)*.85);c*=.78+.44*n;c=mix(c,vec3(.55,.24,.2),clamp(inner,0.,1.)*.75);
 vec3 q=vP-vec3(.078,1.625,.155);c=mix(c,vec3(.42,.05,.09),exp(-dot(q,q)*520.)*uHurt*.7);
#ifdef SHELL
 vec3 g=vP*DENS;vec3 id=floor(g);float r=h31(id+7.);float d=length(fract(g)-.5);if(vA.w<.02||r<vS*.92||d>.78-.52*vS)discard;c*=(.34+.86*vS)*(.8+.4*h31(id));c+=uL*.10*vS*r;gA=mix(gA,1.,.35*vS);
#else
 c*=mix(1.,.42,clamp(vA.w*1.6,0.,1.));
#endif
}else if(m<1.5){float w=vn3(vP*vec3(60.,8.,60.))*.5+vn3(vP*vec3(14.,3.,14.))*.5;c=uT*(.72+.45*w);float s=abs(vP.z+.02);c=mix(c,uS,smoothstep(.052,.048,s)*step(.1,abs(vP.x)));c=mix(c,vec3(.9),smoothstep(.066,.063,s)*smoothstep(.056,.059,s)*step(.1,abs(vP.x)));gR=.42;}
else if(m<2.5){c=uS*(.8+.25*sin(vP.y*900.));gR=.6;}
else if(m<3.5){float n=vn3(vP*70.);c=uG*(.86+.2*n);gR=.24+.12*n;}
else if(m<4.5){c=vec3(.78)*(.86+.14*sin(vP.y*620.));gR=.7;}
else if(m<5.5){vec3 cc=vec3(vP.x>0.?.0585:-.0585,1.678,.158);vec3 p=normalize(vP-cc);vec3 L=normalize(vec3((vP.x>0.?.52:-.52)+uGaze.x,.02+uGaze.y,.84));float a=dot(p,L);c=mix(vec3(.72,.66,.6),vec3(.16,.055,.018),smoothstep(.55,.60,a));c=mix(c,vec3(.36,.15,.04),smoothstep(.62,.8,a)*(1.-smoothstep(.8,.9,a)));c=mix(c,vec3(.004),smoothstep(.86,.89,a));gR=.06;float lid=p.y+abs(p.x-L.x)*.12-(1.02-uLid*1.75)-.25*(.5-p.z*.5);float l=smoothstep(-.02,.02,lid);c=mix(c,uD*.8,l);gR=mix(gR,.8,l);gA=1.;gE=vec3(1.)*smoothstep(.985,.992,dot(p,normalize(L+vec3(-.25,.42,.1))))*(1.-l)*1.6;}
else if(m<6.5){c=vec3(.018,.013,.013)*(1.+vn3(vP*260.));gR=.28;}
else if(m<7.5){c=vec3(.05,.04,.035);gR=.35;}
else{if(uHb<.5)discard;c=uH*(.75+.4*vn3(vP*vec3(30.,160.,30.)));c=mix(c,vec3(.9),smoothstep(.026,.024,length(vP.xy-vec2(0.,1.742))));gR=.75;}
c*=mix(.55,1.,gA);diffuseColor.rgb=c;}`;
function kMat(pal, shell) {
  const p = PALS[pal], u = { uB: { value: lin(p.b) }, uL: { value: lin(p.l) }, uD: { value: lin(p.d) }, uT: { value: lin(p.t) }, uS: { value: lin(p.s) }, uG: { value: lin(p.g) }, uH: { value: lin(p.h || 0xffffff) }, uHb: { value: p.h ? 1 : 0 }, uRim: { value: new T3.Color(.2, .2, .25) }, uHurt: { value: 0 }, uFlash: { value: 0 }, uLid: { value: .2 }, uGlow: { value: 0 }, uGaze: { value: new T3.Vector2() }, uFl: { value: .024 } };
  const m = new T3.MeshStandardMaterial({ roughness: 1, metalness: 0 }); if (shell) m.defines = { ...m.defines, SHELL: 1, DENS: shell.toFixed(1) }; m.u = u; m.customProgramCacheKey = () => 'kr' + (shell || 0);
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + FURV).replace('#include <begin_vertex>', FURB); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FURF).replace('#include <color_fragment>', FURC).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;').replace('#include <emissivemap_fragment>', '{float fr=pow(1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),3.);totalEmissiveRadiance+=gE+uRim*fr*(.25+diffuseColor.rgb*1.5)*gA+vec3(1.,.95,.85)*uFlash*.9+vec3(1.,.28,.06)*uGlow*(fr*2.+.08);}'); }; return m;
}
/* ---------- 姿勢 ---------- */
const PK = ['px', 'py', 'pz', 'pr', 'pw', 'pl', 'sp', 'sy', 'sr', 'ch', 'cy', 'cr', 'nk', 'hd', 'hy', 'hr', 'ha', 'jw', 'lx', 'ly', 'lz', 'lw', 'rx', 'ry', 'rz', 'rw', 'ax', 'ay', 'az', 'af', 'bx', 'by', 'bz', 'bf', 'tp', 'tc', 'ts', 'er', 'lid', 'hop', 'eo'];
const BASE = { px: 0, py: .70, pz: -.05, pr: .12, pw: -.32, pl: 0, sp: .06, sy: .1, sr: 0, ch: .04, cy: .05, cr: 0, nk: .0, hd: .06, hy: 0, hr: 0, ha: .85, jw: .04, lx: .10, ly: .20, lz: .40, lw: .5, rx: -.09, ry: .16, rz: .30, rw: .5, ax: .16, ay: .15, az: .13, af: 0, bx: -.18, by: .15, bz: -.22, bf: 0, tp: 0, tc: 0, ts: 0, er: 0, lid: .28, hop: 0, eo: .3 };
const ez = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, eo3 = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3), mixP = (p, q, k) => { for (const i in q) p[i] += (q[i] - p[i]) * k; };
const PUNCH = h => h ? { cy: -.62, sy: -.25, pw: -.75, lx: -.03, ly: .17, lz: .80, lw: 1, rx: -.12, ry: .20, rz: .22, sp: .22, pz: .10, ly2: 0, hd: .02, hr: -.12, jw: .22, bf: .5, by: .19 } : { cy: .66, sy: .28, pw: .25, rx: .02, ry: .18, rz: .82, rw: 1, lx: .12, ly: .24, lz: .22, sp: .26, pz: .12, hr: .12, jw: .25, bf: .8, by: .22, bz: -.12 };
const COCK = h => h ? { cy: .30, pw: .05, lz: .12, ly: .10, lx: .24, sp: .0, pz: -.08 } : { cy: -.45, pw: -.6, rz: .05, ry: .10, rx: -.27, sp: .0, pz: -.10 };
const KWIND = { py: .60, pz: -.18, pr: -.55, pw: 0, sp: .5, ch: .25, cy: 0, sy: 0, ax: .13, ay: .50, az: .34, af: -.6, bx: -.13, by: .50, bz: .34, bf: -.6, lx: .34, ly: .02, lz: .18, lw: 0, rx: -.34, ry: .02, rz: .18, rw: 0, tp: -.32, tc: .10, er: -.6, jw: .02, lid: .45 };
const KICK = { py: .93, pz: -.22, pr: -1.12, pw: 0, sp: .30, ch: .15, cy: 0, sy: 0, ax: .09, ay: 1.04, az: 1.06, af: -1.4, bx: -.09, by: 1.04, bz: 1.06, bf: -1.4, lx: .50, ly: .22, lz: -.02, lw: 0, rx: -.50, ry: .22, rz: -.02, rw: 0, tp: -.62, tc: -.05, er: -.9, jw: .5, hd: .1, nk: .4 };
const LIMP = { px: 0, py: .80, pz: 0, pr: 0, pw: 0, pl: 0, sp: -.10, sy: 0, ch: -.06, cy: 0, nk: -.1, hd: -.25, ha: 0, hy: .25, hr: .2, jw: .35, lx: .50, ly: .24, lz: .02, lw: 0, rx: -.50, ry: .16, rz: .05, rw: 0, ax: .23, ay: .02, az: .05, af: .9, bx: -.21, by: .02, bz: .12, bf: .9, tp: -1.0, tc: -.05, er: -.4, lid: 1 };
const HITP = { pr: -.12, sp: -.38, ch: -.30, nk: -.35, hd: -.55, ha: .2, jw: .5, lx: .34, ly: .02, lz: .30, lw: 0, rx: -.30, ry: -.04, rz: .24, rw: 0, pz: -.14, py: .66, lid: .8, er: -1, tp: .1 };
const TMPQ = Array.from({ length: 12 }, QT), EUL = new T3.Euler(), X_ = V3(1, 0, 0), eq = (q, x, y, z) => q.setFromEuler(EUL.set(x, y, z, 'YXZ'));
const basis = (d, p) => { const z = d.clone().normalize(), x = p.clone().cross(z); if (x.lengthSq() < 1e-6) x.set(1, 0, 0); x.normalize(); return QT().setFromRotationMatrix(new T3.Matrix4().makeBasis(x, z.clone().cross(x), z)); };
const I = KM.ix, R = KM.rest, off = KM.par.map((p, i) => p < 0 ? R[i].clone() : R[i].clone().sub(R[p]));
const LIMB = (a, b, c, pole) => { const d1 = R[b].clone().sub(R[a]), d2 = R[c].clone().sub(R[b]); return { a, b, c, l1: d1.length(), l2: d2.length(), i1: basis(d1, pole).invert(), i2: basis(d2, pole).invert() }; };
const LEG = [LIMB(I.thL, I.shL, I.ftL, V3(0, .2, 1)), LIMB(I.thR, I.shR, I.ftR, V3(0, .2, 1))], ARM = [LIMB(I.uaL, I.faL, I.glL, V3(.5, -.2, -1)), LIMB(I.uaR, I.faR, I.glR, V3(-.5, -.2, -1))];
const TL = [I.t1, I.t2, I.t3, I.t4, I.t5], TD = TL.map((b, i) => (i < 4 ? R[TL[i + 1]].clone() : V3(...KM.tip.t5)).sub(R[b])), TR_ = [.13, .10, .075, .054, .036, .02];
class Kroo {
  constructor(scene, pal, q) {
    this.scene = scene; this.bones = KM.names.map(() => new T3.Bone()); KM.par.forEach((p, i) => { this.bones[i].position.copy(off[i]); if (p >= 0) this.bones[p].add(this.bones[i]); }); this.root = new T3.Group(); this.root.add(this.bones[0]); this.root.updateMatrixWorld(true);
    this.sk = new T3.Skeleton(this.bones); this.mat = kMat(pal); this.mesh = new T3.SkinnedMesh(KM.hi, this.mat); this.root.add(this.mesh); this.mesh.bind(this.sk, new T3.Matrix4()); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
    const n = [6, 11, 16][q]; const g = new T3.InstancedBufferGeometry(); for (const k in KM.hi.attributes) g.setAttribute(k, KM.hi.attributes[k]); g.setIndex(new T3.BufferAttribute(KM.hi.index.array.subarray(0, KM.hi.nb * 3), 1)); g.setAttribute('aS', new T3.InstancedBufferAttribute(new Float32Array(n).map((_, i) => (i + 1) / n), 1)); g.instanceCount = n;
    this.fm = kMat(pal, [190, 230, 255][q]); for (const k in this.fm.u) this.fm.u[k] = this.mat.u[k]; this.fur = new T3.SkinnedMesh(g, this.fm); this.root.add(this.fur); this.fur.bind(this.sk, new T3.Matrix4()); this.fur.frustumCulled = false; this.fur.receiveShadow = true;
    this.p = { ...BASE }; this.wq = KM.names.map(QT); this.wp = KM.names.map(() => V3()); this.ph = 0; this.lie = 0; this.tilt = 0; this.tail = TL.map(() => ({ y: 0, x: 0, vy: 0, vx: 0 })); this.ear = 0; this.earV = 0; this.ly = 0; this.lyaw = 0; this.bl = 2; this.wrob = 0; this.pop = 0; scene.add(this.root); if (pal === 5) this.crown();
  }
  crown() { const g = new T3.Group(), m = new T3.MeshStandardMaterial({ color: lin(0xffc23a), metalness: 1, roughness: .22 }), pts = []; const s = new T3.CylinderGeometry(.082, .070, .055, 20, 1, true); m.side = T3.DoubleSide; g.add(new T3.Mesh(s, m)); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = new T3.Mesh(new T3.ConeGeometry(.02, .06, 5), m); c.position.set(Math.cos(a) * .08, .052, Math.sin(a) * .08); g.add(c); const r = new T3.Mesh(new T3.SphereGeometry(.0105, 8, 6), new T3.MeshStandardMaterial({ color: lin(i % 2 ? 0xd01030 : 0x1040d0), roughness: .1 })); r.position.set(Math.cos(a) * .08, .085, Math.sin(a) * .08); g.add(r); } g.position.set(0, .172, .035); g.rotation.x = .12; g.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.bones[I.head].add(g); this.crownG = g; }
  dispose() { this.scene.remove(this.root); this.mat.dispose(); this.fm.dispose(); this.fur.geometry.dispose(); this.sk.dispose(); }
  /* 試合の状態 → 目標の姿勢 */
  target(f, dt, o) {
    const p = { ...BASE }, s = f.state, t = f.t, T = f.time; let r = 15, tilt = 0; const b = Math.sin(T * 7.4), sp = Math.hypot(f.mf || 0, f.ms || 0);
    p.py += .018 * b; p.ly += .015 * Math.sin(T * 7.4 - .6); p.ry += .015 * Math.sin(T * 7.4 - 1); p.ts = Math.sin(T * 2.1) * .22; p.hr = Math.sin(T * 1.7) * .04; const tired = f.hp < f.maxhp * .3 || f.st < 25; if (tired) { p.jw = .22 + .08 * Math.sin(T * 9); p.ly -= .05; p.ry -= .04; p.sp += .10; p.lid = .5; p.ch += .05 * Math.sin(T * 9); }
    if (s === 'idle' || s === 'guard') {
      if (sp > .1) { this.ph += dt * (s === 'guard' ? 2.4 : 3.1); const h = Math.abs(Math.sin(this.ph * Math.PI)), k = sp; p.hop = h * .13 * k; p.pr += .16 * f.mf; p.pl = -.13 * f.ms; p.az += .10 * h; p.bz += .16 * h; p.af = p.bf = .55 * h * k; p.ay += .04 * h; p.by += .05 * h; p.py -= .05 * (1 - h); p.tp = -.10 * h; } else this.ph = 0;
      if (s === 'guard') { mixP(p, { py: .63, pr: .22, sp: .22, ch: .14, pw: 0, cy: 0, sy: 0, lx: .085, ly: .37, lz: .235, lw: .15, rx: -.085, ry: .37, rz: .235, rw: .15, hd: .28, lid: .55, er: -.7 }, 1); r = 34; if (f.guardT < .2) p.lid = .1; }
      if (f.win) { const w = Math.abs(Math.sin(T * 6)); Object.assign(p, { lx: .30, ly: .72, lz: .10, lw: 1, rx: -.30, ry: .72, rz: .10, rw: 1, hop: w * .22, py: .74 + .06 * w, hd: -.25, jw: .55, lid: .0, sp: -.06, af: w * .8, bf: w * .8, ax: .16, az: 0, bz: 0, bx: -.16, pw: 0, cy: 0, sy: 0 }); r = 12; }
      if (f.pose === 'thump') { const w = .5 + .5 * Math.sin(T * 13); Object.assign(p, { lx: .07 + .16 * w, ly: .12, lz: .34, rx: -.07 - .16 * w, ry: .12, rz: .34, lw: 0, rw: 0, hd: .2, lid: .5, pw: 0, cy: 0 }); }
      if (f.pose === 'roar') { Object.assign(p, { lx: .52, ly: .20, lz: .10, rx: -.52, ry: .20, rz: .10, lw: 0, rw: 0, sp: -.22, ch: -.2, hd: -.2, jw: .85 + .1 * Math.sin(T * 40), lid: .4, py: .74, pw: 0, cy: 0 }); }
    } else if (s === 'punch') { const h = f.hand; r = 46;
      if (f.fin === 'upper') { if (!f.act) mixP(p, { py: .52, sp: .4, cy: -.5, rx: -.16, ry: -.18, rz: .22, rw: 0, pw: -.5 }, ez(t / f.su)); else { const k = f.recDur ? 1 - ez((t - f.recAt) / f.recDur) : 1; mixP(p, { py: .90, hop: .10, sp: -.16, ch: -.12, cy: .55, pw: .3, rx: .0, ry: .66, rz: .42, rw: 1, hd: -.35, jw: .5, af: .7, bf: .9, ay: .22, by: .22 }, k); } }
      else if (!f.act) mixP(p, COCK(h), 1); else mixP(p, PUNCH(h), f.recDur ? 1 - ez((t - f.recAt) / f.recDur * 1.15) : 1); if (f.recDur) r = 22; }
    else if (s === 'kick') { r = 40; const fin = f.fin;
      if (fin === 'flip') { const k = clamp((t - f.su) / .52, 0, 1); if (f.act) { tilt = -TAU * (k < 1 && !f.recDur ? k : 0); mixP(p, { py: .85, pr: -.5, ax: .1, ay: .55, az: .95, af: -.9, bx: -.1, by: .35, bz: .75, bf: -.5, lx: .45, rx: -.45, lw: 0, rw: 0, tp: -.4, jw: .5 }, f.recDur ? 1 - ez((t - f.recAt) / f.recDur) : 1); } else mixP(p, { py: .5, sp: .4 }, 1); }
      else if (!f.act) { const k = ez(t / Math.max(.05, f.su)); mixP(p, { py: .56, sp: .35, pr: .3, lx: .3, rx: -.3, ly: 0, ry: 0 }, ez(k * 2.2) * (1 - ez(k * 2.2 - .8))); mixP(p, KWIND, ez(k * 1.7 - .7)); if (f.charge > 0) { p.px += Math.sin(T * 70) * .008 * f.charge; p.py -= .05 * Math.min(1, f.charge); p.lid = .7; } r = 26; }
      else { const k = f.recDur ? 1 - ez((t - f.recAt) / f.recDur * 1.1) : 1; mixP(p, KICK, k); if (fin === 'drop' && !f.recDur) { mixP(p, { pr: -1.42, py: .80, ay: .86, by: .86, az: 1.12, bz: 1.12, tp: -.9 }, 1); p.pl = Math.sin(t * 9) * .1; } r = f.recDur ? 16 : 60; } }
    else if (s === 'rush') { const n = f.rn;
      if (f.t < RUSH.T0) { const k = ez(f.t / .2); mixP(p, { py: .52, pr: .3, sp: .1, ch: -.18, lx: .46, ly: .02, lz: -.06, lw: 0, rx: -.46, ry: .02, rz: -.06, rw: 0, jw: .9, hd: -.12, lid: .55, pw: 0, cy: 0 }, k); p.px += Math.sin(T * 80) * .008; r = 30; }
      else if (f.rHit && !f.rFin && n < RUSH.N) { const u = ((f.t - RUSH.T0) / RUSH.STEP) % 1; mixP(p, PUNCH(f.hand), 1); p.sp += .1; p.jw = .7; p.pr += .12; r = 70; } else if (f.rHit && !f.rFin) { mixP(p, KWIND, 1); r = 44; } else if (f.rFin) { mixP(p, KICK, 1 - ez((f.t - RUSH.TK - .18) / .4)); r = f.t < RUSH.TK + .15 ? 70 : 16; } else mixP(p, { sp: .5, pr: .3, lz: .5, rz: .5, ly: -.05, ry: -.05 }, 1); }
    else if (s === 'dodge') { const k = Math.sin(clamp(t / .34, 0, 1) * Math.PI); p.hop = k * .16; p.pr += .42 * f.df * k; p.pl = -.55 * f.ds * k; p.sp += .25 * k; p.py = .58; p.lid = .1; p.er = -.8; p.ts = -f.ds * .6; p.af = p.bf = .6 * k; p.az = .05; p.bz = -.05; r = 32; }
    else if (s === 'hit') { const k = 1 - .55 * ez(t / Math.max(.2, f.stun)); mixP(p, HITP, k); p.hy = f.hs * .6 * k; p.cy = f.hs * .3 * k; if (f.y > .06) { mixP(p, { pr: -.55, ay: .35, az: .42, af: .3, by: .25, bz: .34, bf: .4, lx: .42, ly: .30, lz: .28, rx: -.42, ry: .30, rz: .28, tp: -.5, hd: .1, nk: .2, sp: .1 }, .85); } r = 48; }
    else if (s === 'stunned' || s === 'exhaust') { mixP(p, { py: .62, sp: .30, ch: .16, lx: .30, ly: -.28, lz: .20, lw: 0, rx: -.30, ry: -.30, rz: .16, rw: 0, jw: .5, lid: .82, er: -1.1, ha: .4 }, 1); p.pl = Math.sin(T * 4.5) * .14; p.hr = Math.sin(T * 4.5 + .8) * .35; p.hd = .15 + Math.sin(T * 9) * .1; r = 12; }
    else if (s === 'ko' || s === 'down') { Object.assign(p, LIMP); const fl = clamp(f.y * 1.5, 0, 1); p.ay += fl * (.22 + .12 * Math.sin(T * 13)); p.az += fl * .35; p.by += fl * (.12 + .12 * Math.cos(T * 11)); p.bz += fl * .1; p.lz += fl * Math.sin(T * 12) * .2; p.ly += fl * .2; p.rz += fl * Math.cos(T * 12) * .2; p.ry += fl * .22; tilt = -f.rot; if (s === 'down' && f.rest) { const k = f.rise; p.sp += .75 * k + (this.pop *= Math.exp(-9 * dt)) * .3; p.nk += .5 * k; p.lid = 1 - .6 * k; p.lx -= .1 * k; p.jw = .3 + .2 * k; p.az += .22 * k; } r = f.y > .02 ? 20 : 11; if (this.out) p.lid = 1; }
    else if (s === 'rise') { const k = ez(t / .8); tilt = -(1 - ez(k * 1.25)) * Math.PI / 2; mixP(p, { py: .50, sp: .55, pr: .3, lx: .25, ly: -.3, lz: .3, rx: -.25, ry: -.3, rz: .3, ha: .3, lid: .6 }, 1 - ez(k * 1.6 - .6)); r = 14; }
    return [p, r, tilt];
  }
  update(f, dt, o, cam) {
    const [tg, r, tilt] = this.target(f, dt, o), k = 1 - Math.exp(-r * dt), p = this.p; for (const i of PK) p[i] += (tg[i] - p[i]) * k; this.pose = tg;
    if (f.state === 'ko' || f.state === 'down' || f.state === 'rise' || f.fin === 'flip') this.tilt = tilt; else this.tilt *= Math.exp(-14 * dt);
    const lay = (f.state === 'ko' || f.state === 'down') && f.y <= (f.out ? -.9 : .03) ? 1 : 0, lying = lay || f.state === 'rise'; this.lie += ((lying ? Math.pow(Math.abs(Math.sin(this.tilt)), 2) : 0) - this.lie) * Math.min(1, dt * 14);
    const c = f.fin === 'flip' ? .85 : .80, cy = lerp(c, .205, this.lie), rt = this.root, vy = (f.y - this.ly) / Math.max(dt, .004), dy = angd(this.lyaw, f.yaw) / Math.max(dt, .004); this.ly = f.y; this.lyaw = f.yaw;
    const tq = eq(TMPQ[0], this.tilt, f.yaw, 0), off0 = V3(0, -c, 0).applyQuaternion(tq); rt.quaternion.copy(tq); rt.position.set(f.x, f.y + p.hop + cy, f.z).add(off0); this.solve(f, dt, vy, dy);
    const u = this.mat.u; this.bl -= dt; if (this.bl < -.12) this.bl = rnd(1.5, 4); u.uLid.value = this.bl < 0 ? 1.1 : p.lid; u.uHurt.value += (f.hurt - u.uHurt.value) * Math.min(1, dt * 4); u.uFlash.value = Math.max(0, f.flash > 0 ? f.flash * 1.9 : 0); u.uGlow.value += ((f.state === 'rush' ? 1.6 : f.sp >= 100 ? .55 + .3 * Math.sin(f.time * 8) : f.counterT > 0 ? .3 : 0) - u.uGlow.value) * Math.min(1, dt * 10);
  }
  solve(f, dt, vy, dyaw) {
    const p = this.p, W = this.wq, P = this.wp, B = this.bones, set = (i, q) => { W[i].copy(q); }, pos = (i, s = 1) => { const a = KM.par[i]; return P[i].copy(off[i]).multiplyScalar(s).applyQuaternion(W[a]).add(P[a]); }, q = TMPQ[1];
    P[0].set(p.px, p.py, p.pz); set(0, eq(q, p.pr, p.pw, p.pl)); pos(I.spine); W[I.spine].copy(W[0]).multiply(eq(q, p.sp, p.sy, p.sr)); pos(I.chest); W[I.chest].copy(W[I.spine]).multiply(eq(q, p.ch, p.cy, p.cr)); pos(I.neck);
    const hq = eq(TMPQ[2], p.hd, p.hy, p.hr); W[I.neck].copy(W[I.chest]).multiply(eq(q, p.nk, 0, 0)); TMPQ[3].copy(W[I.neck]).slerp(eq(q, .0, 0, 0), p.ha * .55); W[I.neck].copy(TMPQ[3]); pos(I.head); TMPQ[4].copy(W[I.neck]).multiply(hq); W[I.head].copy(TMPQ[4]).slerp(hq, p.ha); pos(I.jaw); W[I.jaw].copy(W[I.head]).multiply(eq(q, p.jw * .55, 0, 0));
    this.earV += (-(this.ear) * 130 - this.earV * 11 + clamp(-vy, -9, 9) * 16 + (p.er * 60)) * dt; this.ear = clamp(this.ear + this.earV * dt, -1.1, .6); for (const [e, s] of [[I.earL, 1], [I.earR, -1]]) { pos(e); W[e].copy(W[I.head]).multiply(eq(q, this.ear * .8 + Math.sin(f.time * 3 + s) * .03, s * .25, s * (-.05 - Math.abs(this.ear) * .3))); }
    // 腕と脚
    const limb = (L, tgt, pole, smax) => { const a = P[L.a], d = tgt.clone().sub(a), D = Math.max(.08, d.length()), full = (L.l1 + L.l2) * .995, s = D > full ? Math.min(smax, D / full) : 1, l1 = L.l1 * s, l2 = L.l2 * s, dd = Math.min(D, (l1 + l2) * .999); d.normalize(); const ca = clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1), sa = Math.sqrt(1 - ca * ca), pn = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), u1 = d.clone().multiplyScalar(ca).addScaledVector(pn, sa), kn = u1.clone().multiplyScalar(l1), u2 = d.clone().multiplyScalar(dd).sub(kn).normalize(); W[L.a].copy(basis(u1, pn)).multiply(L.i1); pos(L.b, s); W[L.b].copy(basis(u2, pn)).multiply(L.i2); pos(L.c, s); this.str = this.str || {}; this.str[L.b] = this.str[L.c] = s; };
    for (const n of [0, 1]) { const A = ARM[n], w = n ? p.rw : p.lw, v = V3(n ? p.rx : p.lx, n ? p.ry : p.ly, n ? p.rz : p.lz), r1 = v.clone().applyQuaternion(W[I.chest]); v.lerp(r1, 1 - w).add(P[I.chest]); pos(A.a); W[A.a].copy(W[I.chest]); limb(A, v, V3(n ? -.55 : .55, -.75, -.25).applyQuaternion(W[I.chest]), 1.42); W[A.c].copy(W[A.b]);
      const L = LEG[n]; pos(L.a); limb(L, V3(n ? p.bx : p.ax, n ? p.by : p.ay, n ? p.bz : p.az), V3(n ? -.12 : .12, .25, 1).applyQuaternion(eq(q, p.pr * .6, p.pw * .4, 0)), 1.12); const ft = n ? I.ftR : I.ftL, to = n ? I.toR : I.toL, pf = n ? p.bf : p.af; W[ft].copy(eq(q, pf, n ? -.10 : .10, 0)); pos(to); W[to].copy(eq(q, pf > 0 ? pf * .25 : pf * .95, n ? -.10 : .10, 0)); }
    // しっぽ: 揺れの遅れ + 地面で止める
    const up = Math.abs(this.tilt) < .3 && f.y < .5, gy = -(f.y + p.hop); TL.forEach((b, i) => { const s = this.tail[i], kk = 90 - i * 12; s.vy += ((p.ts * (.4 + i * .25) - s.y) * kk - s.vy * 9 - dyaw * (6 + i * 3)) * dt; s.vx += ((0 - s.x) * kk - s.vx * 9 + clamp(vy, -9, 9) * (3 + i * 2)) * dt; s.y = clamp(s.y + s.vy * dt, -1.1, 1.1); s.x = clamp(s.x + s.vx * dt, -.9, .9); pos(b); const d = TD[i].clone(), L = d.length(); d.normalize(); const a = p.tp + p.pr * .55 * (1 - i * .15) + p.tc * i + s.x * .5; d.applyQuaternion(eq(q, a, p.pw * .5 + s.y * .6, 0)); if (up) { const y1 = P[b].y + d.y * L, mn = gy * 0 + TR_[i + 1]; if (y1 < mn) { const ny = clamp((mn - P[b].y) / L, -1, .9), hl = Math.hypot(d.x, d.z) || 1, h = Math.sqrt(1 - ny * ny); d.set(d.x / hl * h, ny, d.z / hl * h); } } W[b].setFromUnitVectors(TD[i].clone().normalize(), d); });
    B[0].position.copy(P[0]); B[0].quaternion.copy(W[0]); for (let i = 1; i < B.length; i++) { const a = KM.par[i]; B[i].quaternion.copy(W[a]).invert().multiply(W[i]); const s = this.str && this.str[i]; B[i].position.copy(off[i]); if (s && s !== 1) B[i].position.multiplyScalar(s); }
  }
  wpos(name, v = V3()) { return v.setFromMatrixPosition(this.bones[I[name]].matrixWorld); }
}
