/* 白バイとライダー: Blenderで作ったモデルを読み込み、車体・操舵・サスペンション・ライダーの体重移動を動かす */
const BK = {};
function loadBike() { const p = unpack(window.BIKE); for (const k in p) { const q = p[k], g = mkGeo(q.P, q.N, q.M, q.idx); if (q.morph) q.morph.forEach(([D, E], i) => { g.setAttribute('d' + i, new T3.BufferAttribute(D, 3)); g.setAttribute('e' + i, new T3.BufferAttribute(E, 3)); }); BK[k] = { g, c: q.c }; } BK.lod = simplify([p.body, p.steer, p.fw, p.rw, p.rider].map(q => ({ ...q })), .045); }
/* 材質番号: 0白 1黒 2樹脂 3ゴム 4アルミ 5マグネ 6クロム 7チタン 8金 9ディスク 11/12赤色灯 13前照灯 14尾灯 15上着 16ズボン 17革 18ヘルメット 19シールド 20反射材 21肌 22文字 23橙 24座面 25計器 26手袋 */
function bikeMat(morph, S) {
  const u = { uLs: { value: 0 }, uLc: { value: new T3.Color(1, .8, .5) }, uTh: { value: 0 }, uTun: { value: 0 }, uRa: S.uRa, uRb: S.uRb, uRp: S.uRp, uBrake: S.uBrake, uHd: S.uHd, uWetB: S.uWetB, uMo: S.uMo, uCut: S.uCut };
  const m = new T3.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .04, side: T3.DoubleSide }); m.u = u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 mid;varying vec2 vMid;varying vec3 vP,vNl;uniform vec3 uMo;${morph ? 'attribute vec3 d0,d1,d2,e0,e1,e2;' : ''}`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=normal;vMid=mid;vec3 mp=position;${morph ? 'mp+=d0*uMo.x+d1*uMo.y+d2*uMo.z;objectNormal=normalize(objectNormal+e0*uMo.x+e1*uMo.y+e2*uMo.z);' : ''}vP=position;vNl=objectNormal;`)
      .replace('#include <begin_vertex>', 'vec3 transformed=mp;');
    s.fragmentShader = s.fragmentShader.replace('#include <envmap_physical_pars_fragment>', '#include <envmap_physical_pars_fragment>\nuniform float uLs,uTh,uTun;uniform vec3 uLc;' + LAMPREF)
      .replace('#include <common>', `#include <common>
varying vec2 vMid;varying vec3 vP,vNl;uniform float uRa,uRb,uRp,uBrake,uHd,uWetB,uCut;float cR,cM,cC,cAO,cF;vec3 cG;` + NOISE)
      .replace('#include <color_fragment>', `{int k=int(vMid.x+.5);if(uCut>.5&&(k==18||k==19||k==21||length(vViewPosition)<.3||vP.z>.1||(vP.y>1.02&&abs(vP.x)<.2)))discard;vec3 c=vec3(.46,.48,.5);cM=0.;cR=.28;cC=1.;cG=vec3(0.);cF=0.;cAO=clamp(vMid.y,0.,1.);
if(k==1)c=vec3(.01,.011,.013);else if(k==2){c=vec3(.022,.023,.026);cR=.55;cC=.15;}else if(k==3){c=vec3(.012);cR=.82;cC=.25*uWetB;}else if(k==4){c=vec3(.52,.53,.55);cM=1.;cR=.32;cC=0.;}else if(k==5){c=vec3(.1,.095,.09);cM=.9;cR=.42;cC=.2;}else if(k==6){c=vec3(.75,.77,.8);cM=1.;cR=.12;cC=0.;}
else if(k==7){c=mix(vec3(.5,.42,.34),vec3(.3,.24,.42),smoothstep(.2,-.6,vP.z)*.6);cM=1.;cR=.3;cC=0.;}else if(k==8){c=vec3(.75,.5,.12);cM=1.;cR=.25;cC=0.;}else if(k==9){c=vec3(.07);cM=.9;cR=.4;cC=0.;}
else if(k==11){c=vec3(.5,.006,.004);cG=vec3(9.,.16,.08)*(uRa+.05);}else if(k==12){c=vec3(.5,.006,.004);cG=vec3(9.,.16,.08)*(uRb+.05);}else if(k==13){c=vec3(.7);cG=vec3(5.,5.6,6.6)*uHd;}else if(k==14){c=vec3(.3,.006,.004);cG=vec3(3.4,.05,.03)*(.25+2.4*uBrake);}
else if(k==15){c=vec3(.012,.026,.085);cR=.78;cC=.35*uWetB;cF=1.;}else if(k==16){c=vec3(.014,.017,.034);cR=.8;cC=.3*uWetB;cF=1.;}else if(k==17){c=vec3(.012);cR=.38;cC=.4;cF=.4;}else if(k==18){c=vec3(.55,.56,.58);cR=.2;}else if(k==19){c=vec3(.006,.008,.012);cR=.05;cM=.4;}
else if(k==20){c=vec3(.75,.77,.78);cR=.5;cC=0.;cG=vec3(.16,.17,.18);}else if(k==21){c=vec3(.5,.3,.2);cR=.6;cC=0.;}else if(k==22){c=vec3(.008,.012,.045);cR=.4;}else if(k==23){c=vec3(.6,.25,.02);cG=vec3(.8,.3,.02);}else if(k==24){c=vec3(.014);cR=.8;cC=0.;}else if(k==25){c=vec3(.01);cG=vec3(.12,.9,1.2)*(.5+.5*step(.3,fract(vP.x*60.)));}else if(k==26){c=vec3(.62,.63,.64);cR=.7;cC=0.;cF=.5;}
if(cF>0.){float n=fbm(vP.xy*vec2(26.,17.)+vP.z*21.);float w=fbm(vP.zy*9.+vP.x*7.);c*=.72+.5*n*w+.25*n;cR=mix(cR,.42,uWetB*.6);}else if(k<2||k==18){c*=.94+.08*vn(vP.xy*9.);cR+=uWetB*.12*step(.62,vn(vP.zy*70.+vP.x*40.));}
diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=cR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=cM;')
      .replace('#include <normal_fragment_maps>', `if(cF>0.){float e=.004;vec3 q=vP;float a=fbm(q.xy*24.+q.z*31.),b=fbm((q.xy+vec2(e,0.))*24.+q.z*31.),d=fbm((q.xy+vec2(0.,e))*24.+q.z*31.);normal=normalize(normal+vec3(a-b,a-d,0.)*cF*1.5);}`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=cG;{vec3 L=vec3(-.185,1.45,.72)-vP;float q=dot(L,L);float li=uRp*max(0.,dot(normalize(vNl),L/sqrt(q)))/(.22+q);vec3 L2=vec3(0.,.92,-.85)-vP;q=dot(L2,L2);li+=(uRa+uRb)*.35*max(0.,dot(normalize(vNl),L2/sqrt(q)))/(.12+q);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.03,.02)*li*.26*cAO;}`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=cC;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=cAO;reflectedLight.indirectSpecular*=cAO;clearcoatSpecular*=smoothstep(0.,.75,cAO);{vec3 rw=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);vec3 lr=lampRef(rw,uLs-vP.z,vec2(sin(uTh),-cos(uTh)),uTun,uLc);totalEmissiveRadiance+=lr*(.05+.95*pow(1.-nv,4.))*max(cC,cM*.7)*smoothstep(0.,.6,cAO)*1.4;}');
  };
  m.customProgramCacheKey = () => 'bike' + (morph ? 1 : 0); return m;
}
const RAKE = -.419;
function makeBike() {
  const U = { uRa: { value: 0 }, uRb: { value: 0 }, uRp: { value: 0 }, uBrake: { value: 0 }, uHd: { value: 1 }, uWetB: { value: 0 }, uMo: { value: V3(0, 0, 0) }, uCut: { value: 0 } }, mat = bikeMat(false, { ...U, uCut: { value: 0 } }), rm = bikeMat(true, U);
  const root = new T3.Group(), lean = new T3.Group(), pit = new T3.Group(); root.add(lean); lean.add(pit); const body = new T3.Mesh(BK.body.g, mat), rider = new T3.Mesh(BK.rider.g, rm); rider.frustumCulled = false; pit.add(body, rider);
  const glass = new T3.Mesh(BK.glass.g, new T3.MeshPhysicalMaterial({ color: 0x0b1016, metalness: 0, roughness: .06, transparent: true, opacity: .42, clearcoat: 1, side: T3.DoubleSide, depthWrite: false })); glass.renderOrder = 3; pit.add(glass);
  const st = new T3.Group(), ax = new T3.Group(); st.position.copy(BK.steer.c); st.rotation.x = -RAKE; st.add(ax); const inv = new T3.Group(); inv.rotation.x = RAKE; ax.add(inv); inv.add(new T3.Mesh(BK.steer.g, mat)); const fw = new T3.Group(); fw.position.copy(BK.fw.c).sub(BK.steer.c); const fwm = new T3.Mesh(BK.fw.g, mat); fw.add(fwm); inv.add(fw); pit.add(st);
  const rw = new T3.Group(), rwm = new T3.Mesh(BK.rw.g, mat); rw.position.copy(BK.rw.c); rw.add(rwm); pit.add(rw);
  const lod = new T3.Mesh(BK.lod, mat); lod.visible = false; pit.add(lod);
  const sh = new T3.Mesh(new T3.PlaneGeometry(1.5, 3.1), new T3.MeshBasicMaterial({ map: blobTex, color: 0, transparent: true, depthWrite: false, opacity: .92, polygonOffset: true, polygonOffsetFactor: -2 })); sh.rotation.x = -PI / 2; sh.position.y = .016; sh.renderOrder = 2; root.add(sh);
  const fwY = fw.position.y, rwY = rw.position.y, full = [body, rider, glass, st, rw], q = V3(0, 0, 0);
  const o = { root, lean, pit, body, rider, U, mat, rm, spin: 0, sh,
    /* p: {lean, pitch, steer, zf, zr, up, hang, brake, slide} */
    pose(p, dt) { lean.rotation.z = -p.lean; lean.position.x = Math.sin(p.lean) * -.05; const a = p.pitch, z0 = a > 0 ? .73 : -.73; pit.rotation.x = a; pit.position.set(0, Math.sin(a) * z0 - (p.zf + p.zr) * .5, z0 * (1 - Math.cos(a))); pit.rotation.x += (p.zr - p.zf) * .69; fw.position.y = fwY + p.zf; rw.position.y = rwY + p.zr; ax.rotation.y = -p.steer; o.spin -= p.v * dt / .315; fwm.rotation.x = o.spin; rwm.rotation.x = o.spin * .96; U.uMo.value.set(p.up, Math.max(0, -p.hang), Math.max(0, p.hang)); U.uBrake.value = p.brake; },
    lamp(t, on) { const a = (t * 2.3) % 1; U.uRa.value = on * (a < .12 || a > .2 && a < .32 ? 1 : 0); U.uRb.value = on * (a > .5 && a < .62 || a > .7 && a < .82 ? 1 : 0); U.uRp.value = on * (.12 + .88 * Math.pow(.5 + .5 * Math.sin(t * 15.5), 3)); return Math.max(U.uRa.value, U.uRb.value) * .55 + U.uRp.value * .65; },
    head(v) { rider.visible = v; }, far(v) { lod.visible = v; for (const m of full) m.visible = !v; },
    at(x, y, z) { q.set(x, y, z); return pit.localToWorld(q); } }; return o;
}
