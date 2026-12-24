/* 描画エンジン: 車両PBR・平面反射・ブルーム・煙・タイヤ痕・天候 */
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
const CARDIR = '../snow-drift-king/';
async function loadCars(onp) {
  let done = 0; const step = () => onp(++done / 8); const tl = new T3.TextureLoader();
  await Promise.all(TYPES.map(async n => {
    /* 車両データは SNOW DRIFT KING と共用 */ const rs = await fetch(CARDIR + n + '.car'); if (!rs.ok) throw new Error(n); const buf = await rs.arrayBuffer(); const parts = parseCar(buf); step();
    const tex = await tl.loadAsync(CARDIR + n + '-livery.png'); tex.anisotropy = 8; step();
    carGeo[n] = { tex, body: mkGeo(parts[0].P, parts[0].N, parts[0].M, parts[0].idx), wheels: parts.slice(1).map(q => ({ c: q.c, g: mkGeo(q.P, q.N, q.M, q.idx) })), lod: simplify(parts, .072), far: simplify(parts, .15) };
  }));
}
function carMat(type, paint, accent, livery) {
  const u = { uPaint: { value: new T3.Color(...paint) }, uAcc: { value: new T3.Color(...accent) }, uLiv: { value: carGeo[type].tex }, uOn: { value: livery ? 1 : 0 }, uBrake: { value: 0 }, uLamp: { value: 0 }, uDent: { value: [0, 1, 2, 3].map(() => new T3.Vector4()) } };
  const m = new T3.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .035, side: T3.DoubleSide, envMapIntensity: 1 }); m.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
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
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=cAO;reflectedLight.indirectSpecular*=cAO;clearcoatSpecular*=smoothstep(0.,.75,cAO);');
  };
  m.customProgramCacheKey = () => 'car' + (m.wheel ? 1 : 0); return m;
}
function makeCar(type, paint, accent, livery, player) {
  const G = carGeo[type], root = new T3.Group(), tilt = new T3.Group(), full = new T3.Group(); root.add(tilt); tilt.add(full);
  const mat = carMat(type, paint, accent, livery), wm = carMat(type, paint, accent, livery); wm.wheel = true; wm.u.uBrake = mat.u.uBrake;
  const body = new T3.Mesh(G.body, mat); full.add(body); body.castShadow = false;
  const wheels = G.wheels.map(w => { const p = new T3.Group(), k = new T3.Mesh(w.g, wm); p.position.copy(w.c); p.add(k); full.add(p); return p; });
  const lod = new T3.Mesh(G.lod, mat); lod.castShadow = true; tilt.add(lod); body.receiveShadow = lod.receiveShadow = true;
  const sh = new T3.Mesh(new T3.PlaneGeometry(3.5, 6.3), new T3.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .9, polygonOffset: true, polygonOffsetFactor: -2 })); sh.rotation.x = -PI / 2; sh.position.y = .015; sh.renderOrder = 2; root.add(sh);
  const lamps = []; for (const s of [-1, 1]) for (const [z, col, sz] of [[-2.25, 0xcfe4ff, 1.1], [2.33, 0xff2412, .9]]) { const l = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex, color: col, blending: T3.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); l.position.set(s * .72, .66, z); l.scale.set(sz * 1.5, sz * .6, 1); l.back = z > 0; tilt.add(l); lamps.push(l); }
  return { root, tilt, full, lod, body, wheels, mat, wm, sh, lamps, player, roll: 0,
    place(b, y0 = 0) { root.position.set(b.x, b.y, b.z); root.rotation.set(0, -b.h - PI / 2, 0); tilt.rotation.set(b.pitch || 0, 0, b.roll || 0, 'YXZ'); sh.visible = b.y > -1; sh.position.y = -(b.y - y0) + .015; sh.material.opacity = clamp(.92 - (b.y - y0) * .3, 0, .92); },
    dents(d) { for (let i = 0; i < 4; i++) d[i] ? mat.u.uDent.value[i].set(d[i][1], -d[i][0], d[i][2] * 1.5, 0) : mat.u.uDent.value[i].set(0, 0, 0, 0); },
    light(on, brake) { mat.u.uLamp.value = on; mat.u.uBrake.value = brake; for (const l of lamps) l.material.opacity = l.back ? on * .2 + brake * .7 : on * .34; },
    dispose() { mat.dispose(); wm.dispose(); sh.material.dispose(); } };
}

/* ---------- 空 ---------- */
const skyMat = new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T3.Color() }, hor: { value: new T3.Color() }, low: { value: new T3.Color() }, sun: { value: V3(0, 1, 0) }, sunC: { value: new T3.Color() }, cl: { value: 0 }, st: { value: 0 }, au: { value: 0 }, t: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: NOISE + `varying vec3 d;uniform vec3 top,hor,low,sun,sunC;uniform float cl,st,au,t;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(hor,top,pow(clamp(y,0.,1.),.52));c=mix(c,low,smoothstep(0.,-.12,y));
float s=max(dot(n,sun),0.);c+=sunC*(pow(s,900.)*14.+pow(s,60.)*.5+pow(s,6.)*.16)*smoothstep(-.08,.02,y);
if(y>.0&&cl>0.){vec2 p=n.xz/(y+.13)*1.25;float f=fbm(p+t*.004),g=fbm(p*2.7+7.-t*.006);float k=smoothstep(.45,.8,f*.72+g*.34)*cl*smoothstep(.0,.16,y);c=mix(c,mix(hor*.75,sunC*.42+hor*.7,pow(s,2.)*.8+.2+.25*(g-f)),k*.85);}
if(st>0.&&y>0.){vec2 q=n.xz/(y+.35)*90.;float h=h21(floor(q));c+=st*step(.985,h)*smoothstep(.5,.1,length(fract(q)-.5))*vec3(.8,.9,1.)*(h-.98)*50.;}
gl_FragColor=vec4(c,1.);}` });
const skyGeo = new T3.SphereGeometry(1, 40, 24);

/* ---------- 床 ---------- */
function floorMat(o) {
  const u = { uRef: { value: null }, uTM: { value: new T3.Matrix4() }, uAmt: { value: o.refl || 0 }, uT: { value: 0 }, uA: { value: new T3.Color(...o.a) }, uB: { value: new T3.Color(...o.b) } };
  const m = new T3.MeshStandardMaterial({ roughness: .9, metalness: 0 }); m.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <project_vertex>', '#include <project_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + `varying vec3 wP;uniform sampler2D uRef;uniform mat4 uTM;uniform float uAmt,uT;uniform vec3 uA,uB;float fW,fR;vec2 fN;`)
      .replace('#include <color_fragment>', `{vec2 p=wP.xz;float far=1./(1.+length(vViewPosition)*.03);float n=fbm(p*.35),g=vn(p*22.),g2=vn(p*61.);vec3 c=mix(uA,uB,n);fW=0.;fR=.9;fN=vec2(0.);
#if KIND==0
c*=.72+.4*mix(.5,g*.6+g2*.5,far);float cr=abs(fbm(p*.6+3.)-.47);c*=mix(.55,1.,smoothstep(.0,.006,cr));float pd=smoothstep(uWET,uWET+.09,fbm(p*.16+11.)+.08*n);fW=pd;c*=1.-.55*pd;fR=mix(.86,.05,pd);fN=(vec2(vn(p*24.),vn(p*24.+9.))-.5)*.12*(1.-pd);
#elif KIND==1
c*=.9+.14*fbm(p*3.);vec2 j=abs(fract(p/6.)-.5);c*=mix(.6,1.,smoothstep(.0,.004,min(.5-j.x,.5-j.y)));float w=fbm(p*.5+4.);fW=.55+.45*w;fR=.12+.2*w;c*=.9+.1*g;
#elif KIND==2
float v=abs(fbm(p*.28+2.)-.5);float v2=abs(fbm(p*.9+8.)-.5);c=mix(vec3(.75,.88,.95),c,smoothstep(.0,.012,v)*(.5+.5*smoothstep(.0,.02,v2)));float sn=smoothstep(.52,.68,fbm(p*.13+5.));c=mix(c,vec3(.8,.86,.92),sn);fW=.8*(1.-sn);fR=mix(.07,.9,sn);fN=(vec2(vn(p*5.),vn(p*5.+9.))-.5)*.05;
#elif KIND==3
vec2 q=p/2.4;vec2 id=floor(q);float v=fbm(p*1.1+h21(id)*30.);v=abs(v-.5);c=mix(uB,uA,smoothstep(.0,.09,v));c*=.93+.1*h21(id);vec2 j=abs(fract(q)-.5);c*=mix(.55,1.,smoothstep(.0,.004,min(.5-j.x,.5-j.y)));fW=.75;fR=.09;
#else
c*=.8+.3*g2*far;fW=.95;fR=.06;
#endif
diffuseColor.rgb=c;}`.replace(/uWET/g, (o.wet ?? .9).toFixed(2))).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fR;')
      .replace('#include <normal_fragment_maps>', `normal=normalize(normal+(viewMatrix*vec4(fN.x,0.,fN.y,0.)).xyz);`)
      .replace('#include <output_fragment>', `if(uAmt>0.){vec4 q=uTM*vec4(wP,1.);vec2 uv=q.xy/q.w;float rip=0.;
#if KIND==0
vec2 r1=wP.xz*2.2;vec2 ci=floor(r1);float hh=h21(ci);float ph=fract(uT*1.4+hh);float dd=length(fract(r1)-.5);rip=sin((dd-ph*.5)*50.)*exp(-abs(dd-ph*.5)*22.)*(1.-ph)*uRAIN;
#endif
uv+=(vec2(vn(wP.xz*1.7+uT*.2),vn(wP.xz*1.7+31.))-.5)*.012+fN*.25+rip*.03;vec3 R=vec3(0.);for(int i=-2;i<=2;i++)R+=min(texture2D(uRef,uv+vec2(float(i)*.0016,float(i)*.0045)*(1.+fR*14.)).rgb,vec3(9.));R/=5.;
float nv=clamp(dot(normalize(vViewPosition),normal),0.,1.);float F=.05+.95*pow(1.-nv,4.);outgoingLight=mix(outgoingLight,R,clamp(F*fW*uAmt,0.,.92));}
#include <output_fragment>`.replace(/uRAIN/g, o.rain ? '1.' : '0.'));
    s.fragmentShader = '#define KIND ' + o.kind + '\n' + s.fragmentShader;
  };
  m.customProgramCacheKey = () => 'fl' + o.kind + (o.wet ?? .9) + (o.rain ? 1 : 0); return m;
}
/* 窓付きビル（インスタンス対応） */
function buildingMat(night, tint = [.09, .1, .12]) {
  const m = new T3.MeshStandardMaterial({ color: new T3.Color(...tint), roughness: .45, metalness: .3 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP,wN;varying float wS;').replace('#include <project_vertex>', `#include <project_vertex>
mat4 im=modelMatrix;
#ifdef USE_INSTANCING
im=modelMatrix*instanceMatrix;
#endif
wP=(im*vec4(transformed,1.)).xyz;wN=normalize(mat3(im)*objectNormal);wS=fract(im[3].x*.37+im[3].z*.73);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + 'varying vec3 wP,wN;varying float wS;')
      .replace('#include <emissivemap_fragment>', `if(abs(wN.y)<.5){float wq=floor(wS*255.+.5)/255.;float u=abs(wN.x)>.5?wP.z:wP.x;vec2 g=vec2(u/(1.6+wq*1.6),wP.y/3.4);vec2 id=floor(g),f=fract(g);float w=step(.12,f.x)*step(f.x,.88)*step(.22,f.y)*step(f.y,.84);float h=h21(id+wq*91.);float fade=smoothstep(420.,60.,length(vViewPosition));vec3 wc=mix(vec3(1.,.68,.36),vec3(.7,.86,1.),step(.62,h21(id.yy+wq*7.)));
totalEmissiveRadiance+=wc*w*step(${night ? '.58' : '.93'},h)*(.35+h*1.1)*${night ? '1.' : '.5'};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.03,.045),w*.8);}`);
  };
  m.customProgramCacheKey = () => 'bld' + (night ? 1 : 0); return m;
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
  add(x, y, z, vx, vy, vz, size, grow, life, alpha, kind = 0) { this.p[this.i] = { x, y, z, vx, vy, vz, s: size, g: grow, l: life, t: 0, a: alpha, k: kind, r: Math.random(), w: (Math.random() - .5) * .25, q: Math.random() }; this.i = (this.i + 1) % this.n; }
  clear() { this.p.length = 0; this.i = 0; }
  update(dt, cam) {
    const L = []; for (const p of this.p) { if (!p || p.t >= p.l) continue; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.k) { p.vy -= 9.8 * dt; if (p.y < .03 && p.vy < 0) { p.vy *= -.4; p.vx *= .7; p.vz *= .7; } } else { const d = Math.exp(-1.5 * dt); p.vx *= d; p.vz *= d; p.vy += (.35 - p.vy) * dt; p.r += p.w * dt; } p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; L.push(p); }
    L.sort((a, b) => b.d - a.d); const A = this.a.array, B = this.b.array;
    L.forEach((p, i) => { const k = Math.min(1, p.t / p.l); A[i * 4] = p.x; A[i * 4 + 1] = p.y; A[i * 4 + 2] = p.z; A[i * 4 + 3] = p.s + p.g * Math.sqrt(k); B[i * 4] = p.a * (p.k ? 1 - k : Math.min(1, k * 9) * (1 - k) ** 1.4) * (p.k ? 1 : smooth(2.5, 8, Math.sqrt(p.d))); B[i * 4 + 1] = p.r; B[i * 4 + 2] = p.k; B[i * 4 + 3] = p.q; });
    this.g.instanceCount = L.length; this.a.needsUpdate = this.b.needsUpdate = true;
  }
}
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
class Skid {
  constructor() { this.n = 1400; this.i = 0; const g = this.g = new T3.BufferGeometry(); this.P = new T3.BufferAttribute(new Float32Array(this.n * 12), 3).setUsage(T3.DynamicDrawUsage); this.C = new T3.BufferAttribute(new Float32Array(this.n * 16), 4).setUsage(T3.DynamicDrawUsage); g.setAttribute('position', this.P); g.setAttribute('color', this.C); const I = new Uint16Array(this.n * 6); for (let i = 0; i < this.n; i++) I.set([0, 1, 2, 2, 1, 3].map(k => k + i * 4), i * 6); g.setIndex(new T3.BufferAttribute(I, 1));
    this.mesh = new T3.Mesh(g, new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3 })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.last = [null, null, null, null]; this.col = [.008, .008, .01]; }
  clear() { this.C.array.fill(0); this.C.needsUpdate = true; this.last.fill(null); }
  put(k, x, y, z, nx, nz, a) {
    const L = this.last[k], w = .15, c = [x + nx * w, y + .02, z + nz * w, x - nx * w, y + .02, z - nz * w]; if (a < .05) { this.last[k] = null; return; } if (!L) { this.last[k] = { c, x, z, a }; return; }
    const d = Math.hypot(x - L.x, z - L.z); if (d < .16) return; if (d > 2) { this.last[k] = { c, x, z, a }; return; }
    this.P.array.set([...L.c, ...c], this.i * 12); const q = this.col; this.C.array.set([...q, L.a, ...q, L.a, ...q, a, ...q, a], this.i * 16); this.i = (this.i + 1) % this.n; this.last[k] = { c, x, z, a }; this.P.needsUpdate = this.C.needsUpdate = true;
  }
}
function makeWeather(kind) {
  const n = kind === 'rain' ? 1500 : 500, g = new T3.InstancedBufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('S', new T3.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const rain = kind === 'rain', m = new T3.ShaderMaterial({ transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: V3(0, 0, 0) } },
    vertexShader: `attribute vec4 S;uniform float t;uniform vec3 c;varying float a;varying vec2 q;void main(){vec3 b=vec3(26.,14.,26.);float sp=${rain ? '19.+S.w*6.' : '1.2+S.w'};vec3 p=S.xyz*b;p.y-=t*sp;p.x+=${rain ? 't*2.' : 'sin(t*.6+S.w*20.)*.8+t*.8'};p=mod(p-c+b*.5,b)-b*.5+c;vec4 v=viewMatrix*vec4(p,1.);q=position.xy;${rain ? 'vec4 v2=viewMatrix*vec4(p+vec3(-.07,.62,0.),1.);v=mix(v,v2,position.y);v.x+=position.x*.006;' : 'v.xy+=(position.xy-vec2(0.,.5))*vec2(.022,.044);'}a=smoothstep(.6,2.5,-v.z)*smoothstep(15.,5.,-v.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying float a;varying vec2 q;void main(){gl_FragColor=vec4(${rain ? 'vec3(.5,.62,.75)*a*.42' : 'vec3(1.)*a*.6*smoothstep(1.,.2,length(vec2(q.x,q.y*2.-1.)))'},1.);}` });
  const k = new T3.Mesh(g, m); k.frustumCulled = false; k.renderOrder = 12; return k;
}

/* ---------- レンダラー ---------- */
class Gfx {
  constructor(cv) {
    const r = this.r = new T3.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T3.PCFSoftShadowMap; r.info.autoReset = false; this.cv = cv;
    this.scene = new T3.Scene(); this.cam = new T3.PerspectiveCamera(55, 1, .12, 1400); this.vcam = this.cam.clone(); this.pm = new T3.PMREMGenerator(r); this.scale = 1; this.tier = 2; this.ft = [];
    this.fs = new T3.Mesh(new T3.PlaneGeometry(2, 2)); this.fs.frustumCulled = false; this.fsScene = new T3.Scene(); this.fsScene.add(this.fs); this.fc = new T3.Camera();
    const q = (f, u) => new T3.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;' + f });
    this.dn = q('uniform vec2 p;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);c+=clamp(texture2D(t,u+o*p).rgb,vec3(0.),vec3(16.));}c*=.25;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th*2.2,l);}gl_FragColor=vec4(c,1.);}', { t: { value: null }, p: { value: new T3.Vector2() }, th: { value: 0 } });
    this.up = q('uniform sampler2D b;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;c+=texture2D(t,u+vec2(cos(a),sin(a))*p).rgb*2.;c+=texture2D(t,u+vec2(cos(a+.785),sin(a+.785))*p*1.4).rgb;}gl_FragColor=vec4(c/16.*.9+texture2D(b,u).rgb,1.);}', { t: { value: null }, b: { value: null }, p: { value: new T3.Vector2() } });
    this.fin = q(NOISE + `uniform sampler2D b;uniform float ex,bl,rad,ca,tm,fl;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 d=u-.5;vec3 c;if(rad+ca>.001){c=vec3(0.);for(int i=0;i<7;i++){float k=1.-float(i)/6.*rad*dot(d,d)*1.6;c+=vec3(texture2D(t,.5+d*(k+ca*.02)).r,texture2D(t,.5+d*k).g,texture2D(t,.5+d*(k-ca*.02)).b);}c/=7.;}else c=texture2D(t,u).rgb;
c=clamp(c,0.,40.)+min(texture2D(b,u).rgb,vec3(40.))*bl;c*=ex;c*=1.-dot(d,d)*.62;c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,1.09);c+=(h21(u*917.+fract(tm))-.5)*.022;c=mix(c,vec3(1.),fl);gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, ex: { value: 1 }, bl: { value: .5 }, rad: { value: 0 }, ca: { value: 0 }, tm: { value: 0 }, fl: { value: 0 } });
    this.smoke = new Particles(260); this.skid = new Skid(); this.scene.add(this.smoke.mesh, this.skid.mesh);
    this.sun = new T3.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.set(2048, 2048); const c = s.camera; c.left = c.bottom = -19; c.right = c.top = 19; c.near = 1; c.far = 120; s.bias = -.0004; s.normalBias = .035; this.hemi = new T3.HemisphereLight(0xffffff, 0x222222, .3); this.scene.add(this.sun, this.sun.target, this.hemi);
    this.head = new T3.SpotLight(0xdcebff, 0, 38, .5, .75, 1.2); this.scene.add(this.head, this.head.target);
    this.sky = new T3.Mesh(skyGeo, skyMat); this.sky.frustumCulled = false; this.sky.renderOrder = -1; this.scene.add(this.sky); this.targets = [];
  }
  size(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5), cap = [6e5, 13e5, 26e5][this.tier], k = Math.min(dpr, Math.sqrt(cap / (w * h))) * this.scale, W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (W === this.W && H === this.H && this.tierSet === this.tier) return; this.W = W; this.H = H; this.tierSet = this.tier;
    this.r.setPixelRatio(1); this.r.setSize(W, H, false); this.targets.forEach(t => t.dispose());
    const o = { type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, generateMipmaps: false, depthBuffer: false }, rt = (a, b, x) => new T3.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { ...o, ...x });
    this.main = rt(W, H, { depthBuffer: true, samples: this.tier ? 4 : 0 }); this.refl = rt(W * [.3, .4, .5][this.tier], H * [.3, .4, .5][this.tier], { depthBuffer: true }); this.B = [2, 4, 8, 16, 32].map(d => rt(W / d, H / d)); this.U = [2, 4, 8, 16].map(d => rt(W / d, H / d)); this.targets = [this.main, this.refl, ...this.B, ...this.U];
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
  pass(m, t) { this.fs.material = m; this.r.setRenderTarget(t); this.r.render(this.fsScene, this.fc); }
  env(theme) {
    const s = new T3.Scene(), sk = new T3.Mesh(skyGeo, skyMat); sk.scale.setScalar(50); s.add(sk); const k = theme.sky, u = skyMat.uniforms; u.top.value.setRGB(...k.top); u.hor.value.setRGB(...k.hor); u.low.value.setRGB(...k.low); u.sun.value.set(...k.sun).normalize(); u.sunC.value.setRGB(...k.sunC); u.cl.value = k.cl || 0; u.st.value = k.st || 0;
    for (const p of theme.panels || []) { const m = new T3.Mesh(new T3.BoxGeometry(p[3], p[4], p[5]), new T3.MeshBasicMaterial({ color: new T3.Color(...(p[6] || [6, 6, 6])) })); m.position.set(p[0], p[1], p[2]); s.add(m); }
    if (this.envRT) this.envRT.dispose(); this.envRT = this.pm.fromScene(s, .012, .1, 200); this.scene.environment = this.envRT.texture;
  }
  render(o) {
    const { r, scene, cam } = this; r.info.reset(); this.sky.position.copy(cam.position); if (o.floor && o.floor.u.uAmt.value > 0) {
      const v = this.vcam; v.copy(cam); v.position.y = -cam.position.y; const d = V3(0, 0, -1).applyQuaternion(cam.quaternion); v.up.set(0, 1, 0).applyQuaternion(cam.quaternion); v.up.y *= -1; v.lookAt(v.position.x + d.x, v.position.y - d.y, v.position.z + d.z); v.projectionMatrix.copy(cam.projectionMatrix); v.updateMatrixWorld(); v.matrixWorldInverse.copy(v.matrixWorld).invert();
      const u = o.floor.u; u.uTM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse); const hid = o.hide.filter(h => h.visible); hid.forEach(h => h.visible = false); const am = u.uAmt.value; u.uAmt.value = 0; this.sky.position.copy(v.position); o.pre && o.pre(); r.setRenderTarget(this.refl); r.clear(); r.render(scene, v); o.post && o.post(); u.uRef.value = this.refl.texture; u.uAmt.value = am; hid.forEach(h => h.visible = true); this.sky.position.copy(cam.position); r.shadowMap.autoUpdate = false;
    }
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam); r.shadowMap.autoUpdate = true;
    let src = this.main; this.B.forEach((b, i) => { this.dn.uniforms.t.value = src.texture; this.dn.uniforms.p.value.set(1 / src.width, 1 / src.height); this.dn.uniforms.th.value = i ? 0 : .95; this.pass(this.dn, b); src = b; });
    for (let i = 3; i >= 0; i--) { this.up.uniforms.t.value = src.texture; this.up.uniforms.b.value = this.B[i].texture; this.up.uniforms.p.value.set(1 / src.width, 1 / src.height); this.pass(this.up, this.U[i]); src = this.U[i]; }
    const f = this.fin.uniforms; f.t.value = this.main.texture; f.b.value = src.texture; f.ex.value = o.ex; f.bl.value = .32; f.rad.value = o.rad || 0; f.ca.value = o.ca || 0; f.tm.value = o.t; f.fl.value = o.fl || 0; this.pass(this.fin, null);
  }
}
