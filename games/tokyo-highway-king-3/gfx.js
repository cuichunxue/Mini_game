/* 描画の部品: 車両と粒子 (TOKYO HIGHWAY KING 2 と同じ仕組み) */
const T3 = THREE, V3 = (x, y, z) => new T3.Vector3(x, y, z);
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;

function canvasTex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); if (srgb) t.encoding = T3.sRGBEncoding; t.anisotropy = 4; return t; }
const blobTex = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.45, 'rgba(0,0,0,.85)'); r.addColorStop(.75, 'rgba(0,0,0,.28)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
const glowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.2, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

/* ---------- 車両 ---------- */
const carGeo = {};
function parseCar(buf) {
  const dv = new DataView(buf); let i = 0; const parts = [];
  for (let n = 0; n < 5; n++) {
    const c = new Float32Array(buf, i, 3), a = dv.getUint32(i + 12, true), o = dv.getUint32(i + 16, true); i += 20;
    const s = new Int16Array(buf, i, a * 8); i += 16 * a; const P = new Float32Array(a * 3), N = new Float32Array(a * 3), M = new Float32Array(a * 2);
    for (let p = 0; p < a; p++) { for (let g = 0; g < 3; g++) { P[p * 3 + g] = s[p * 8 + g] / 1e4; N[p * 3 + g] = s[p * 8 + 3 + g] / 3e4; } M[p * 2] = s[p * 8 + 6]; M[p * 2 + 1] = s[p * 8 + 7] / 3e4; }
    const idx = new Uint16Array(buf, i, o); i += o * 2 + o % 2 * 2; parts.push({ c: V3(c[0], c[1], c[2]), P, N, M, idx });
  }
  return parts;
}
const mkGeo = (P, N, M, I) => { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(N, 3)); g.setAttribute('mid', new T3.BufferAttribute(M, 2)); g.setIndex(new T3.BufferAttribute(I, 1)); return g; };
/* 頂点クラスタリングによるLOD（遠景・影・反射用） */
function simplify(parts, cell) {
  const map = new Map(), P = [], N = [], M = [], C = [], I = [];
  for (const q of parts) {
    const rm = new Int32Array(q.P.length / 3);
    for (let v = 0; v < rm.length; v++) {
      const x = q.P[v * 3] + q.c.x, y = q.P[v * 3 + 1] + q.c.y, z = q.P[v * 3 + 2] + q.c.z, nx = q.N[v * 3], ny = q.N[v * 3 + 1], nz = q.N[v * 3 + 2], m = q.M[v * 2];
      const ax = Math.abs(nx) > Math.abs(ny) ? (Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 1 : 2) : (nz > 0 ? 3 : 4)) : (Math.abs(ny) > Math.abs(nz) ? (ny > 0 ? 5 : 6) : (nz > 0 ? 3 : 4));
      const k = Math.round(x / cell) + 64 + 128 * (Math.round(y / cell) + 8) + 128 * 64 * (Math.round(z / cell) + 80) + 128 * 64 * 256 * (m * 8 + ax); let j = map.get(k);
      if (j === undefined) { j = C.length; map.set(k, j); C.push(0); P.push(0, 0, 0); N.push(0, 0, 0); M.push(m, 0); }
      C[j]++; P[j * 3] += x; P[j * 3 + 1] += y; P[j * 3 + 2] += z; N[j * 3] += nx; N[j * 3 + 1] += ny; N[j * 3 + 2] += nz; M[j * 2 + 1] += q.M[v * 2 + 1]; rm[v] = j;
    }
    for (let t = 0; t < q.idx.length; t += 3) { const a = rm[q.idx[t]], b = rm[q.idx[t + 1]], c = rm[q.idx[t + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c); }
  }
  C.forEach((n, j) => { for (let g = 0; g < 3; g++) P[j * 3 + g] /= n; M[j * 2 + 1] /= n; const l = Math.hypot(N[j * 3], N[j * 3 + 1], N[j * 3 + 2]) || 1; for (let g = 0; g < 3; g++) N[j * 3 + g] /= l; });
  return mkGeo(new Float32Array(P), new Float32Array(N), new Float32Array(M), C.length > 65535 ? new Uint32Array(I) : new Uint16Array(I));
}

/* 筒の内側の光の帯と輪が、車体と路面に映りこむ: 反射方向を円筒の面まで延ばして求める */
const TUBE = `uniform vec3 uC1,uC2;const float LA=.44879895,RR=8.;
float lite(float d,float w,float b){float q=w+b;return w/q*exp(-d*d/(q*q));}
vec3 tubeRef(vec2 p,vec3 d,float s,float a0,float ro){float A=max(dot(d.xy,d.xy),1e-4),B=dot(p,d.xy),C=dot(p,p)-RR*RR;float t=min((-B+sqrt(max(B*B-A*C,0.)))/A,260.);vec2 h=p+d.xy*t;float an=atan(h.x,-h.y)+a0,S=s+d.z*t,b=.05+ro*t*.16;
float u=an/(2.*LA),x=abs(fract(u+.5)-.5)*2.*LA*RR;float y=abs(mod(S+24.,48.)-24.);return (uC1*lite(x,.16,b)*2.2+uC2*lite(y,.5,b/max(.12,length(d.xy))*.5)*3.)*exp(-t*.014);}`;
const ORG = { x: 0, y: 0, z: 0 }; /* 浮動原点: 描画座標は常に自車のまわり */
const SH = { uC1: { value: new T3.Color() }, uC2: { value: new T3.Color() } };

async function loadCar(buf) { const parts = parseCar(buf); carGeo.apex = { tex: new T3.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1), body: mkGeo(parts[0].P, parts[0].N, parts[0].M, parts[0].idx), wheels: parts.slice(1).map(q => ({ c: q.c, g: mkGeo(q.P, q.N, q.M, q.idx) })), lod: simplify(parts, .06) }; carGeo.apex.tex.needsUpdate = true; }
/* 追加の車4台。形は SNOW DRIFT KING と共用し、塗装はこのゲーム用 (車名なし)。あとから読み込み、間に合わない間は APEX 37 で走る */
async function loadExtra(type, file, livery) {
  const [buf, tex] = await Promise.all([fetch(file).then(r => { if (!r.ok) throw Error(file); return r.arrayBuffer(); }), new T3.TextureLoader().loadAsync(livery)]); const parts = parseCar(buf); await new Promise(r => setTimeout(r, 30)); tex.anisotropy = 4;
  carGeo[type] = { tex, body: mkGeo(parts[0].P, parts[0].N, parts[0].M, parts[0].idx), wheels: parts.slice(1).map(q => ({ c: q.c, g: mkGeo(q.P, q.N, q.M, q.idx) })), lod: simplify(parts, .06) };
}
function carMat(type, paint, accent, livery) {
  const u = { uPaint: { value: new T3.Color(...paint) }, uAcc: { value: new T3.Color(...accent) }, uLiv: { value: carGeo[type].tex }, uLs: { value: 0 }, uTa: { value: 0 }, uInv: { value: new T3.Matrix3() }, uHot: { value: 0 }, uC1: SH.uC1, uC2: SH.uC2, uOn: { value: livery ? 1 : 0 }, uBrake: { value: 0 }, uLamp: { value: 0 }, uDent: { value: [0, 1, 2, 3].map(() => new T3.Vector4()) } };
  const m = new T3.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .035, side: T3.DoubleSide, envMapIntensity: 1 }); m.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', '#include <envmap_physical_pars_fragment>\nuniform float uLs,uTa,uHot;uniform mat3 uInv;' + TUBE);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 mid;varying vec2 vMid;varying vec3 vP;uniform vec4 uDent[4];float hs(vec3 p){return fract(sin(dot(floor(p),vec3(12.98,78.23,37.71)))*43758.5);}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vMid=mid;vec3 wp=(IS_WHEEL?(vec4(0.)).xyz:position);float dmg=0.;vec3 push=vec3(0.);
if(!IS_WHEEL)for(int i=0;i<4;i++){vec2 q=uDent[i].xy;float dd=distance(position.xz,q);float f=uDent[i].z*exp(-dd*dd*1.7);dmg+=f;push+=vec3(-normalize(q+1e-3)*f,0.).xzy*(.65+.7*hs(position*7.));}
push.y+=dmg*(hs(position*5.+9.)-.45)*.5;objectNormal=normalize(objectNormal+(vec3(hs(position*9.),hs(position*9.+3.),hs(position*9.+7.))-.5)*min(dmg*4.5,1.3));vP=position;`)
      .replace('#include <begin_vertex>', 'vec3 transformed=position+push;').replace(/IS_WHEEL/g, m.wheel ? 'true' : 'false');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vMid;varying vec3 vP;uniform vec3 uPaint,uAcc;uniform sampler2D uLiv;uniform float uOn,uBrake,uLamp;float cR,cM,cC,cAO;vec3 cG;
vec2 atl(int m){vec3 pos=vP;float u=(pos.z+2.44)/4.88;if(m==20)return vec2(u,1.-((1.3925-pos.y)/1.3725*576.+(pos.x<0.?576.:0.))/2048.);if(m==21)return vec2(u,1.-(1152.+abs(pos.x)/1.0675*447.)/2048.);return vec2(abs(pos.x)/1.0675*.499+(m==23?.5:0.),1.-(1600.+(1.1175-pos.y)/1.0675*447.)/2048.);}`)
      .replace('#include <color_fragment>', `{int k=int(vMid.x+.5);vec3 c=uPaint;cM=.35;cR=.38;cC=1.;cG=vec3(0.);cAO=vMid.y>0.?clamp(vMid.y*1.22+.02,0.,1.):clamp(.6+vP.y*.34,.4,1.);
if(k>=20){vec3 L=texture2D(uLiv,atl(k)).rgb;float gl=smoothstep(.72,.95,L.b),bk=smoothstep(.0,.5,L.b)*(1.-gl);bk*=mix(step(.35,L.b)*step(L.r,.4),1.,uOn);L.rg*=uOn;c=mix(c,uAcc,L.r);c=mix(c,vec3(.8,.83,.87),L.g*(1.-gl));cM*=1.-L.g;c=mix(c,vec3(.011,.012,.015),bk);cR=mix(cR,.5,bk);cM*=1.-bk;cC=1.-.7*bk;c=mix(c,vec3(.006,.009,.012),gl);cR=mix(cR,.12,gl);cM*=1.-gl;}
else if(k==1)c=mix(vec3(.02),uAcc,uOn);else if(k==2)c=vec3(.8,.85,.9);else if(k==3){c=vec3(.013,.014,.016);cR=.85;cM=0.;cC=0.;}else if(k==4){c=vec3(.12,.13,.15);cM=.9;cR=.3;cC=.3;}else if(k==5){c=vec3(.6,.62,.66);cM=1.;cR=.2;cC=0.;}else if(k==6){c=vec3(.004);cR=.9;cM=0.;cC=0.;}else if(k==7||k==13){c=vec3(.006,.01,.014);cR=.1;cM=0.;}else if(k==8){c=vec3(.55,.012,.006);cM=0.;}else if(k==10){vec2 w=mod(floor(vP.zx*95.+vP.y*95.),2.);c=vec3(.014)*(1.+.7*abs(w.x-w.y));cR=.42;cM=0.;cC=.8;}else if(k==12)c=vec3(.9);
if(k==11){c=vec3(.2,.004,.002);cG=vec3(3.4,.05,.02)*(.12+uLamp*.5+2.6*uBrake);}if(k==9){c=vec3(.8);cG=vec3(3.2,3.8,4.6)*uLamp;}diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=cR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=cM;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=cG;').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=cC;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=cAO;reflectedLight.indirectSpecular*=cAO;clearcoatSpecular*=smoothstep(0.,.75,cAO);{vec3 rw=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);vec3 lv=uInv*rw;vec3 lr=tubeRef(vec2(vP.x,vP.y-RR),vec3(lv.xy,-lv.z),uLs-vP.z,uTa,.16);totalEmissiveRadiance+=min(lr,vec3(5.))*(.05+.95*pow(1.-nv,4.))*cC*smoothstep(0.,.6,cAO)*.9+vec3(1.6,.36,.05)*uHot*smoothstep(.4,2.6,vP.z)*(.02+.3*pow(1.-nv,2.))*cAO;}');
  };
  m.customProgramCacheKey = () => 'car' + (m.wheel ? 1 : 0); return m;
}
function makeCar(type, paint, accent, livery, player) {
  if (!carGeo[type]) type = 'apex'; if (type !== 'apex') { const m = Math.max(...paint); if (m > .42) paint = paint.map(v => v * (.42 + (m - .42) * .12) / m); } /* 塗装面が広いので、街灯の下で白飛びしない明るさにおさえる */
  const G = carGeo[type], root = new T3.Group(), tilt = new T3.Group(), full = new T3.Group(); root.add(tilt); tilt.add(full);
  const mat = carMat(type, paint, accent, livery), wm = carMat(type, paint, accent, livery); wm.wheel = true; wm.u.uBrake = mat.u.uBrake;
  const body = new T3.Mesh(G.body, mat); full.add(body); 
  const wheels = G.wheels.map(w => { const p = new T3.Group(), k = new T3.Mesh(w.g, wm); p.position.copy(w.c); p.add(k); full.add(p); return p; });
  const lod = new T3.Mesh(G.lod, mat);  tilt.add(lod); 
  const sh = new T3.Mesh(new T3.PlaneGeometry(3.5, 6.3), new T3.MeshBasicMaterial({ map: blobTex, color: 0, transparent: true, depthWrite: false, opacity: .9, polygonOffset: true, polygonOffsetFactor: -2 })); sh.rotation.x = -PI / 2; sh.position.y = .015; sh.renderOrder = 2; root.add(sh);
  const lamps = []; for (const s of [-1, 1]) for (const [z, col, sz] of [[-2.25, 0xcfe4ff, .8], [2.33, 0xff2412, .55]]) { const l = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex, color: col, blending: T3.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); l.position.set(s * .72, .66, z); l.scale.set(sz * 1.5, sz * .6, 1); l.back = z > 0; tilt.add(l); lamps.push(l); }
  return { type, root, tilt, full, lod, body, wheels, mat, wm, sh, lamps, player, roll: 0,
    dents(d) { for (let i = 0; i < 4; i++) d[i] ? mat.u.uDent.value[i].set(d[i][1], -d[i][0], d[i][2] * 1.5, 0) : mat.u.uDent.value[i].set(0, 0, 0, 0); },
    light(on, brake) { mat.u.uLamp.value = on; mat.u.uBrake.value = brake; for (const l of lamps) l.material.opacity = l.back ? on * .2 + brake * .7 : on * .34; },
    dispose() { mat.dispose(); wm.dispose(); sh.material.dispose(); } };
}

/* ---------- パーティクル ---------- */
class Particles {
  constructor(n) {
    this.n = n; this.p = []; this.i = 0; const g = this.g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new T3.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T3.DynamicDrawUsage); this.b = new T3.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(T3.DynamicDrawUsage); g.setAttribute('A', this.a); g.setAttribute('B', this.b);
    this.m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, uniforms: { col: { value: new T3.Color(.7, .72, .76) }, lit: { value: new T3.Color(1, .9, .8) }, sun: { value: V3(0, 1, 0) }, fy: { value: 0 } },
      vertexShader: `attribute vec4 A,B;varying vec2 uv2;varying vec4 vB;varying float wy;void main(){uv2=position.xy;vB=B;vec4 c=viewMatrix*vec4(A.xyz,1.);float s=sin(B.y*6.28),k=cos(B.y*6.28);vec2 q=mat2(k,s,-s,k)*position.xy;if(B.z>.5){q=position.xy*vec2(.35,1.);}c.xy+=q*A.w;wy=(inverse(viewMatrix)*c).y;gl_Position=projectionMatrix*c;}`,
      fragmentShader: NOISE + `varying vec2 uv2;varying vec4 vB;varying float wy;uniform vec3 col,lit;uniform float fy;void main(){float r=length(uv2);if(r>1.)discard;if(vB.z>1.5){float a=vB.x*smoothstep(1.,.2,r);gl_FragColor=vec4(vec3(.05)*a,a);return;}if(vB.z>.5){float a=vB.x*pow(1.-r,1.5);gl_FragColor=vec4(vec3(6.,2.6,.7)*a,0.);return;}
float n=fbm(uv2*1.9+vB.w*37.);float a=smoothstep(1.,.15,r+(n-.5)*1.1)*vB.x*smoothstep(0.,.35,wy-fy);vec3 c=mix(col*.55,col+lit*.35,clamp(.5+uv2.y*.35+(n-.5)*1.3,0.,1.));gl_FragColor=vec4(c*a,a);}` });
    this.mesh = new T3.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 10;
  }
  add(x, y, z, vx, vy, vz, size, grow, life, alpha, kind = 0) { this.p[this.i] = { x, y, z, f: y - .6, vx, vy, vz, s: size, g: grow, l: life, t: 0, a: alpha, k: kind, r: Math.random(), w: (Math.random() - .5) * .25, q: Math.random() }; this.i = (this.i + 1) % this.n; }
  clear() { this.p.length = 0; this.i = 0; }
  update(dt, cam) {
    const L = []; for (const p of this.p) { if (!p || p.t >= p.l) continue; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.k) { p.vy -= 9.8 * dt; if (p.y < p.f && p.vy < 0) { p.vy *= -.4; p.vx *= .7; p.vz *= .7; } } else { const d = Math.exp(-1.5 * dt); p.vx *= d; p.vz *= d; p.vy += (.35 - p.vy) * dt; p.r += p.w * dt; } p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; L.push(p); }
    L.sort((a, b) => b.d - a.d); const A = this.a.array, B = this.b.array;
    L.forEach((p, i) => { const k = Math.min(1, p.t / p.l); A[i * 4] = p.x - ORG.x; A[i * 4 + 1] = p.y - ORG.y; A[i * 4 + 2] = p.z - ORG.z; A[i * 4 + 3] = p.s + p.g * Math.sqrt(k); B[i * 4] = p.a * (p.k ? 1 - k : Math.min(1, k * 9) * (1 - k) ** 1.4) * (p.k ? 1 : smooth(2.5, 8, Math.sqrt(p.d))); B[i * 4 + 1] = p.r; B[i * 4 + 2] = p.k; B[i * 4 + 3] = p.q; });
    this.g.instanceCount = L.length; this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
const smooth = ss;
