/* LONG CURVE KING - WebGL stage: pitch, stadium, crowd, players, ball, net, obstacles.
   Game space is left handed (+x = screen right when looking to +z), three.js is right handed: X is negated at the border. */
window.LCKGfx = function (glcv, K) {
  'use strict';
  const { P, RNG, clamp, lerp } = K, T3 = THREE, TAU = Math.PI * 2;
  const R = new T3.WebGLRenderer({ canvas: glcv, antialias: true, powerPreference: 'high-performance' });
  R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap; R.autoClear = false;
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(40, 1, 0.08, 5000), pcam = new T3.PerspectiveCamera(20, 2, 0.5, 5000);
  const hemi = new T3.HemisphereLight(0xffffff, 0x4a6a3a, 0.6), sun = new T3.DirectionalLight(0xffffff, 1.2), rim = new T3.DirectionalLight(0xffffff, 0.3);
  scene.add(hemi, sun, sun.target, rim, rim.target);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; sun.shadow.radius = 2.5;
  { const c = sun.shadow.camera; c.left = -6; c.right = 6; c.top = 6; c.bottom = -6; c.near = 1; c.far = 80; }
  const U = { t: { value: 0 }, cheer: { value: 0 }, flash: { value: 0 } };
  const v3 = p => new T3.Vector3(-p.x, p.y, p.z);
  const col = c => new T3.Color(c).convertSRGBToLinear();
  const maxAni = Math.min(8, R.capabilities.getMaxAnisotropy());
  let quality = 'HIGH', W = 1, H = 1;

  /* ---------- texture helpers ---------- */
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (w, h, f, o) => { const t = new T3.CanvasTexture(canvas(w, h, f)); t.encoding = T3.sRGBEncoding; t.anisotropy = maxAni; if (o && o.rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; } if (o && o.linear) t.encoding = T3.LinearEncoding; return t; };
  const phong = (c, o) => new T3.MeshPhongMaterial(Object.assign({ color: col(c), shininess: 12, specular: 0x111111 }, o));
  const DISP = "'Dela Gothic One','Hiragino Sans','Noto Sans JP',sans-serif", ANT = "'Anton','Dela Gothic One',Impact,sans-serif";

  const noiseTex = tex(256, 256, (x, w, h) => {
    const im = x.createImageData(w, h), r = RNG(5), big = [];
    const lay = n => { const a = []; for (let i = 0; i < n * n; i++) a.push(r()); return (u, v) => { u *= n; v *= n; const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), q = (a1, b1) => a[((b1 % n) + n) % n * n + ((a1 % n) + n) % n]; return lerp(lerp(q(i, j), q(i + 1, j), s), lerp(q(i, j + 1), q(i + 1, j + 1), s), t); }; };
    const A = lay(4), B = lay(9), C = lay(20), D = lay(64);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w, v = j / h, k = (j * w + i) * 4; im.data[k] = 255 * (0.5 * D(u, v) + 0.5 * r()); im.data[k + 1] = 255 * (0.5 * A(u, v) + 0.3 * B(u, v) + 0.2 * C(u, v)); im.data[k + 2] = 255 * (0.6 * C(u, v) + 0.4 * D(u, v)); im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0);
  }, { rep: 1, linear: 1 });
  const glowTex = tex(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,255,255,.75)'); g.addColorStop(0.35, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const blobTex = tex(64, 64, x => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(0.5, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });

  /* ---------- sky dome ---------- */
  const skyU = { a: { value: col('#2f7fd8') }, b: { value: col('#7db7ee') }, c: { value: col('#d7ecff') }, hill: { value: col('#4a6a5a') }, sunD: { value: new T3.Vector3(0, 0.3, 1) }, sunC: { value: col('#fff') }, sunK: { value: 0 }, star: { value: 0 }, cloud: { value: 0.5 }, city: { value: 0 }, hillH: { value: 0.03 }, t: U.t };
  const sky = new T3.Mesh(new T3.SphereGeometry(3000, 40, 24), new T3.ShaderMaterial({
    uniforms: skyU, side: T3.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 a,b,c,hill,sunD,sunC;uniform float sunK,star,cloud,city,hillH,t;
    float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=k*n2(p);p=p*2.03+vec2(17.,9.);k*=.5;}return s;}
    void main(){vec3 n=normalize(d);float y=n.y;
      vec3 q=mix(c,b,smoothstep(0.,.22,y));q=mix(q,a,smoothstep(.15,.75,y));
      float sd=max(dot(n,normalize(sunD)),0.);
      q+=sunC*sunK*(pow(sd,900.)*6.+pow(sd,60.)*.5+pow(sd,7.)*.28);
      if(y>.01&&cloud>0.){vec2 p=n.xz/(y+.12)*1.1+vec2(t*.004,0.);float f=fbm(p*1.6),e=fbm(p*1.6+vec2(.12,.1));
        float m=smoothstep(1.-cloud,1.35-cloud,f)*smoothstep(.01,.12,y);vec3 cc=mix(c*1.05,vec3(1.),clamp((f-e)*5.+.45,0.,1.))*(sunK>0.?1.:.55)+sunC*sunK*pow(sd,6.)*.5;q=mix(q,cc,m*.85);}
      if(star>0.){vec2 g=vec2(atan(n.x,n.z)*60.,y*80.);vec2 i=floor(g);float r=h1(i);vec2 o=fract(g)-.5-(vec2(h1(i+3.),h1(i+7.))-.5)*.6;q+=star*step(.93,r)*smoothstep(.09,.0,length(o))*(.6+.4*sin(t*2.+r*90.))*smoothstep(.0,.2,y);}
      float az=atan(n.x,n.z);
      float hh=hillH*(.35+n2(vec2(az*5.,1.))*.9+n2(vec2(az*17.,4.))*.35);
      if(city>.5){float u=az*46.;float b0=h1(vec2(floor(u),2.));float b2=h1(vec2(floor(u*.43),8.));float top=.03+.07*b0*b0+.05*b2*b2;
        if(y<top&&y>-.05){vec2 w=vec2(fract(u)*7.,y*420.);vec2 iw=floor(w);float on=step(.62,h1(iw+floor(u)*13.));vec2 fw=fract(w);float win=on*step(.25,fw.x)*step(.3,fw.y);q=mix(hill,vec3(1.,.72,.38)*.75,win*.75)+c*.12;}
      } else if(y<hh){float k=smoothstep(-.01,hh,y);q=mix(mix(hill,c,.45),hill,k*.8);}
      gl_FragColor=vec4(q,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  /* ---------- pitch ---------- */
  const pitchU = { uD: { value: 30 }, g1: { value: col('#3c9638') }, g2: { value: col('#46a742') }, lineC: { value: col('#f2f7ee') }, nT: { value: noiseTex }, wet: { value: 0 }, hfl: { value: 1 } };
  const PITCH_COL = `
    vec3 pitchCol(vec2 w){float D=uD;float n1=texture2D(nT,w*.55).r,n2=texture2D(nT,w*.021).g,n3=texture2D(nT,w*.13).b;
      float s=smoothstep(-.12,.12,sin((w.y-D)*3.14159/5.5));
      vec3 c=mix(g1,g2*1.12,s)*vec3(.86,.68,.62);c*=.5+.62*n1;c*=.78+.42*n2;c=mix(c,c*vec3(1.16,1.06,.7),smoothstep(.45,.8,n3)*.35);
      vec2 m=vec2(w.x/3.4,(w.y-(D-.9))/1.7);float worn=smoothstep(1.,.2,length(m))*smoothstep(.3,.75,n3+n1*.3);
      c=mix(c,vec3(.23,.15,.075)*(.6+.6*n1),worn*.6);return c;}`;
  const pitchMat = new T3.MeshPhongMaterial({ shininess: 6, specular: 0x050805 });
  pitchMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, pitchU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 wP;').replace('#include <fog_vertex>', '#include <fog_vertex>\nwP=(modelMatrix*vec4(position,1.)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 wP;uniform float uD,wet,hfl;uniform vec3 g1,g2,lineC;uniform sampler2D nT;${PITCH_COL}
      float bx(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return abs(length(max(q,0.))+min(max(q.x,q.y),0.));}
      float sg(vec2 p,vec2 a,vec2 b){vec2 e=b-a,q=p-a;return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.));}`)
      .replace('#include <map_fragment>', `
      vec2 w=wP;float D=uD;vec3 pc=pitchCol(w);
      float d=bx(w,vec2(0.,D-8.25),vec2(20.16,8.25));d=min(d,bx(w,vec2(0.,D-2.75),vec2(9.16,2.75)));
      d=min(d,bx(w,vec2(0.,D-52.5),vec2(34.,52.5)));
      if(w.y<D-16.5)d=min(d,abs(length(w-vec2(0.,D-11.))-9.15));
      d=min(d,max(length(w-vec2(0.,D-11.))-.11,0.));
      if(hfl>.5){d=min(d,sg(w,vec2(-34.,D-52.5),vec2(34.,D-52.5)));d=min(d,abs(length(w-vec2(0.,D-52.5))-9.15));}
      vec2 cn=vec2(abs(w.x)-34.,w.y-D);if(cn.x<0.&&cn.y<0.)d=min(d,abs(length(cn)-1.));
      float px=max(length(vec2(dFdx(w.x),dFdy(w.x))),length(vec2(dFdx(w.y),dFdy(w.y))));px=clamp(px,.004,.5);
      float ln=1.-smoothstep(.06-px*.5,.06+px,d);ln*=.72+.4*texture2D(nT,w*.8).r;
      diffuseColor.rgb=mix(pc,lineC,clamp(ln,0.,1.)*.92);
      float pud=wet*smoothstep(.56,.62,texture2D(nT,w*.03).g);diffuseColor.rgb*=1.-.3*wet;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.10,.10),pud*.6);`)
      .replace('#include <specularmap_fragment>', 'float specularStrength=1.+wet*3.+pud*1.5;');
  };
  const pitch = new T3.Mesh(new T3.PlaneGeometry(1, 1, 8, 40), pitchMat); pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);

  /* grass blades around the camera focus */
  const bladeMat = new T3.ShaderMaterial({
    uniforms: Object.assign({ off: { value: new T3.Vector2() }, z0: { value: -99 }, sunK: { value: 1 }, t: U.t, fogC: { value: col('#fff') } }, pitchU), side: T3.DoubleSide,
    vertexShader: `attribute vec4 a;uniform vec2 off;uniform float t,z0;varying float h;varying vec2 wp;varying float br;
      void main(){float S=5.6;vec2 c=mod(a.xy-off,S)-S*.5+off;float cs=cos(a.z),sn=sin(a.z);float f=(1.-smoothstep(1.7,2.8,length(c-off)))*step(z0,c.y);
      vec3 p=position;p.y*=a.w*f;p.xz=mat2(cs,sn,-sn,cs)*p.xz*step(.02,f);h=position.y/.05;p.x+=h*h*(.012*sin(t*1.7+c.x*2.+c.y)+.012*sn);p.z+=h*h*.014*cs;
      wp=c;br=.8+.4*fract(a.z*7.);gl_Position=projectionMatrix*viewMatrix*vec4(c.x+p.x,p.y,c.y+p.z,1.);}`,
    fragmentShader: `uniform float uD,sunK;uniform vec3 g1,g2;uniform sampler2D nT;varying float h;varying vec2 wp;varying float br;${PITCH_COL}
      void main(){vec3 c=pitchCol(wp)*(.55+.75*h)*br*sunK;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }`,
  });
  const blades = (() => {
    const g = new T3.InstancedBufferGeometry(), pos = [];
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.022, z = ((i * 7) % 5 - 2) * 0.016, w = 0.0032, l = ((i * 5) % 3 - 1) * 0.012, hh = 0.022 + (i % 3) * 0.007; pos.push(x - w, 0, z, x + w, 0, z, x + l, hh, z + l * 0.6); }
    g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3));
    const r = RNG(3), n = 15000, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = r() * 5.6; a[i * 4 + 1] = r() * 5.6; a[i * 4 + 2] = r() * TAU; a[i * 4 + 3] = 0.7 + r() * 0.7; }
    g.setAttribute('a', new T3.InstancedBufferAttribute(a, 4)); const m = new T3.Mesh(g, bladeMat); m.frustumCulled = false; return m;
  })(); scene.add(blades);

  /* ---------- people built from joints ---------- */
  const lathe = (pr, seg) => new T3.LatheGeometry(pr.map(([y, r]) => new T3.Vector2(Math.max(r, 0.0001), y)), seg || 14);
  const GEO = {
    thigh: lathe([[0, 0.082], [0.2, 0.088], [0.55, 0.074], [0.85, 0.058], [1, 0.0555]]),
    short: lathe([[-0.2, 0.001], [-0.17, 0.05], [-0.09, 0.085], [0.06, 0.102], [0.5, 0.114], [0.6, 0.117], [0.605, 0.112], [0.6, 0.085], [0.56, 0.07]], 20),
    sock: lathe([[0.17, 0.05], [0.175, 0.066], [0.22, 0.067], [0.23, 0.0635], [0.32, 0.066], [0.45, 0.06], [0.75, 0.043], [1, 0.04]], 16),
    calf: lathe([[0, 0.0555], [0.12, 0.056], [0.3, 0.063], [0.45, 0.057], [0.75, 0.04], [1, 0.037]]),
    uarm: lathe([[0, 0.05], [0.3, 0.05], [0.7, 0.042], [1, 0.037]], 12),
    sleeve: lathe([[-0.22, 0.001], [-0.2, 0.026], [-0.14, 0.047], [-0.06, 0.06], [0.04, 0.066], [0.35, 0.064], [0.68, 0.07], [0.67, 0.06]], 14),
    farm: lathe([[0, 0.037], [0.2, 0.041], [0.6, 0.033], [1, 0.024]], 12),
    torso: lathe([[-0.06, 0.158], [0.02, 0.16], [0.2, 0.15], [0.42, 0.17], [0.62, 0.196], [0.76, 0.208], [0.85, 0.192], [0.92, 0.135], [0.97, 0.075], [1, 0.062]], 26),
    neck: lathe([[0, 0.056], [0.5, 0.05], [1, 0.054]], 12),
    ball: new T3.SphereGeometry(1, 20, 14),
    head: (() => { const g = new T3.SphereGeometry(1, 28, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const j = clamp(-y, 0, 1); x *= 0.82 - 0.2 * j; z = z * (0.98 - 0.12 * j) + 0.1 * j; y *= 1.16; if (z > 0.55) z = 0.55 + (z - 0.55) * 0.72; p.setXYZ(i, x, y, z); } g.computeVertexNormals(); return g; })(),
    hair: (() => { const g = new T3.SphereGeometry(1.07, 26, 16, 0, TAU, 0, Math.PI * 0.56), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = 1 + 0.035 * Math.sin(x * 19 + z * 7) * Math.sin(z * 23 + y * 11); p.setXYZ(i, x * 0.84 * f, y * 1.16 * f, z * 0.98 * f); } g.computeVertexNormals(); return g; })(),
    boot: (() => { const g = new T3.SphereGeometry(1, 18, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < -0.45) y = -0.45; x *= 0.046 * (1 + 0.18 * Math.max(0, z)); y = y * (z > 0 ? 0.05 - 0.018 * z : 0.055); z *= 0.135; p.setXYZ(i, x, y, z + 0.05); } g.computeVertexNormals(); return g; })(),
  };
  const faceTex = (skin, o) => tex(512, 256, (x, w, h) => {
    x.fillStyle = skin; x.fillRect(0, 0, w, h); const cx = w * 0.25, cy = h * 0.47;
    const g = x.createRadialGradient(cx, cy + 34, 4, cx, cy + 34, 60); g.addColorStop(0, 'rgba(120,50,30,.28)'); g.addColorStop(1, 'rgba(120,50,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(40,24,18,.22)'; x.beginPath(); x.ellipse(cx, cy + 58, 46, 26, 0, 0, TAU); x.fill();
    for (const s of [-1, 1]) {
      x.fillStyle = 'rgba(70,30,20,.35)'; x.beginPath(); x.ellipse(cx + s * 21, cy + 1, 15, 9, 0, 0, TAU); x.fill();
      x.fillStyle = '#f6f2ec'; x.beginPath(); x.ellipse(cx + s * 21, cy + 2, 10, 5.2, 0, 0, TAU); x.fill();
      x.fillStyle = '#2b1a10'; x.beginPath(); x.arc(cx + s * 20, cy + 2, 4.6, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.fillRect(cx + s * 20 + 1, cy - 1, 2, 2);
      x.strokeStyle = o.hair; x.lineWidth = 5; x.beginPath(); x.moveTo(cx + s * 9, cy - 9); x.quadraticCurveTo(cx + s * 22, cy - 16, cx + s * 35, cy - 8); x.stroke();
    }
    x.strokeStyle = 'rgba(110,40,30,.9)'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 13, cy + 42); x.quadraticCurveTo(cx, cy + 45, cx + 13, cy + 42); x.stroke();
  });
  const shirtTex = (o) => tex(1024, 512, (x, w, h) => {
    x.fillStyle = o.shirt; x.fillRect(0, 0, w, h);
    if (o.stripe) { x.fillStyle = o.stripe; for (let i = 0; i < 16; i++) x.fillRect(i * 64 + 20, 0, 24, h); }
    const r = RNG(8); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; x.lineWidth = 2 + r() * 9; const a = r() * w, b = r() * h; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 30 * (r() - 0.5), b + 40, a + 60 * (r() - 0.5), b + 60 + r() * 90); x.stroke(); }
    x.fillStyle = o.trim; x.fillRect(0, h * 0.05 - 12, w, 26); x.fillRect(0, h - 26, w, 14);
    x.textAlign = 'center'; x.fillStyle = o.num; x.font = `210px ${ANT}`; x.fillText(o.no, w * 0.5, h * 0.72); x.font = `52px ${ANT}`; x.fillText(o.name, w * 0.5, h * 0.29);
    x.font = `92px ${ANT}`; x.fillText(o.no, w * 0.045, h * 0.48); x.fillText(o.no, w * 1.045, h * 0.48);
  });
  const Q0 = new T3.Quaternion(), Y1 = new T3.Vector3(0, 1, 0), mB = new T3.Matrix4(), va = new T3.Vector3(), vb = new T3.Vector3(), vc = new T3.Vector3();
  class Body {
    constructor(o) {
      this.g = new T3.Group(); this.s = o.scale || 1; this.o = o; const s = this.s;
      const skin = phong(o.skin, { shininess: o.metal ? 90 : 18, specular: o.metal ? 0x99aacc : 0x221510 }), shirt = new T3.MeshPhongMaterial({ map: shirtTex(o), shininess: o.metal ? 70 : 5, specular: o.metal ? 0x8899aa : 0x050505 });
      const plain = phong(o.shirt, { shininess: o.metal ? 70 : 5 }), shorts = phong(o.shorts, { side: T3.DoubleSide, shininess: 5 }), sock = phong(o.sock, { shininess: 5 }), boot = phong(o.boot, { shininess: 70, specular: 0x666666 }), hair = phong(o.hair, { shininess: 25 }), glove = phong(o.glove || o.skin, { shininess: 10 });
      const slv = phong(o.shirt, { side: T3.DoubleSide, shininess: o.metal ? 70 : 5 });
      const add = (g, m) => { const k = new T3.Mesh(g, m); k.castShadow = true; k.receiveShadow = true; this.g.add(k); return k; };
      this.leg = [0, 1].map(() => ({ th: add(GEO.thigh, skin), sh: add(GEO.short, shorts), kn: add(GEO.ball, skin), ca: add(GEO.calf, skin), so: add(GEO.sock, sock), bo: add(GEO.boot, boot) }));
      this.arm = [0, 1].map(() => ({ ua: add(GEO.uarm, o.longSleeve ? plain : skin), sl: add(GEO.sleeve, slv), el: add(GEO.ball, o.longSleeve ? plain : skin), fa: add(GEO.farm, o.longSleeve ? plain : skin), ha: this.hand(add, glove, o.glove) }));
      this.extra = o.four ? [0, 1].map(() => ({ ua: add(GEO.farm, skin), ha: this.hand(add, glove, true) })) : [];
      this.to = add(GEO.torso, shirt); this.pe = add(GEO.ball, shorts); this.nk = add(GEO.neck, skin); this.shl = [add(GEO.ball, plain), add(GEO.ball, plain)];
      this.hd = new T3.Group(); this.g.add(this.hd); const hr = 0.112 * s;
      const hm = (g, m, f) => { const k = new T3.Mesh(g, m); k.castShadow = true; f(k); this.hd.add(k); return k; };
      hm(GEO.head, o.metal ? skin : new T3.MeshPhongMaterial({ map: faceTex(o.skin, o), shininess: 18, specular: 0x221510 }), k => k.scale.setScalar(hr));
      if (!o.metal) {
        hm(GEO.hair, hair, k => { k.scale.setScalar(hr); k.rotation.x = -0.42; k.position.y = 0.012 * s; });
        hm(new T3.ConeGeometry(0.016 * s, 0.045 * s, 8), skin, k => { k.position.set(0, -0.012 * s, 0.098 * s); k.rotation.x = -0.35; });
        for (const e of [-1, 1]) hm(GEO.ball, skin, k => { k.scale.set(0.012 * s, 0.026 * s, 0.018 * s); k.position.set(e * 0.092 * s, -0.004 * s, 0); });
      } else {
        const eye = new T3.MeshBasicMaterial({ color: 0xff3015 }); for (const e of [-1, 1]) hm(GEO.ball, eye, k => { k.scale.set(0.022 * s, 0.011 * s, 0.012 * s); k.position.set(e * 0.036 * s, 0.018 * s, 0.088 * s); k.rotation.z = e * 0.35; });
        hm(new T3.BoxGeometry(0.03 * s, 0.09 * s, 0.2 * s), glove, k => { k.position.y = 0.13 * s; });
      }
    }
    hand(add, m, big) {
      const g = new T3.Group(); this.g.add(g); const s = this.s * (big ? 1.45 : 1); const p = (x, y, z, a, b, c) => { const k = new T3.Mesh(GEO.ball, m); k.castShadow = true; k.scale.set(a * s, b * s, c * s); k.position.set(x * s, y * s, z * s); g.add(k); };
      p(0, 0.035, 0, 0.034, 0.042, 0.016); for (let i = 0; i < 4; i++) p(-0.026 + i * 0.0172, 0.088 - Math.abs(i - 1.4) * 0.006, 0.002, 0.0095, 0.034, 0.0095); p(0.04, 0.04, 0.006, 0.01, 0.028, 0.01); return g;
    }
    bone(m, a, b, r) { va.subVectors(b, a); const l = va.length() || 1e-4; m.position.copy(a); m.quaternion.setFromUnitVectors(Y1, va.multiplyScalar(1 / l)); m.scale.set(r, l, r); }
    /* q: hip neck head shL shR eL eR hL hR kL kR fL fR + optional tL tR (toes), fwd (direction) */
    pose(q, fwd) {
      const s = this.s, o = {}; for (const k in q) if (q[k] && q[k].x !== undefined) o[k] = v3(q[k]);
      const f = new T3.Vector3(-fwd.x, fwd.y, fwd.z).normalize();
      const up = vc.subVectors(o.neck, o.hip).normalize().clone(), rt = new T3.Vector3().subVectors(o.shL, o.shR).normalize(); // three-space +x of the body = game left
      const fz = new T3.Vector3().crossVectors(rt, up).normalize(); rt.crossVectors(up, fz).normalize();
      mB.makeBasis(rt, up, fz); const tq = new T3.Quaternion().setFromRotationMatrix(mB);
      const tl = o.neck.distanceTo(o.hip) * 1.06; this.to.position.copy(o.hip).addScaledVector(up, -0.02 * s); this.to.quaternion.copy(tq); this.to.scale.set(1.02 * s, tl, 0.66 * s);
      this.pe.position.copy(o.hip).addScaledVector(up, -0.045 * s); this.pe.quaternion.copy(tq); this.pe.scale.set(0.158 * s, 0.11 * s, 0.115 * s);
      this.bone(this.nk, o.neck.clone().addScaledVector(up, -0.03 * s), o.head, s);
      const legs = [['L', o.kL, o.fL, 1], ['R', o.kR, o.fR, -1]];
      legs.forEach(([n, k, ft, sd], i) => {
        const L = this.leg[i], hip = o['h' + 'p' + n] || o.hip.clone().addScaledVector(rt, sd * 0.088 * s).addScaledVector(up, -0.04 * s);
        const an = ft.clone(); if (!q['t' + n]) an.y += 0.07 * s;
        this.bone(L.th, hip, k, s); this.bone(L.sh, hip, k, s); L.kn.position.copy(k); L.kn.scale.setScalar(0.0555 * s); this.bone(L.ca, k, an, s); this.bone(L.so, k, an, s);
        L.bo.position.copy(an).addScaledVector(Y1, -0.025 * s); L.bo.scale.setScalar(s);
        const td = q['t' + n] ? va.subVectors(o['t' + n], an).normalize().clone() : (Math.abs(up.y) > 0.6 ? f.clone() : va.subVectors(an, k).normalize().multiplyScalar(0.7).add(f).normalize().clone());
        const side = new T3.Vector3().crossVectors(Y1, td); if (side.lengthSq() < 1e-4) side.copy(rt); side.normalize(); mB.makeBasis(side, new T3.Vector3().crossVectors(td, side), td); L.bo.quaternion.setFromRotationMatrix(mB);
      });
      [['L', 1], ['R', -1]].forEach(([n, sd], i) => {
        const A = this.arm[i], sh = o['sh' + n], e = o['e' + n], h = o['h' + n];
        this.bone(A.ua, sh, e, s); this.bone(A.sl, sh, e, s); A.el.position.copy(e); A.el.scale.setScalar(0.038 * s); this.bone(A.fa, e, h, s);
        A.ha.position.copy(h); A.ha.quaternion.setFromUnitVectors(Y1, va.subVectors(h, e).normalize());
        this.shl[i].position.copy(sh); this.shl[i].scale.setScalar(0.054 * s);
      });
      if (this.extra.length && o.mL) [['mL', 'h2L'], ['mR', 'h2R']].forEach(([a, b], i) => { const A = this.extra[i]; this.bone(A.ua, o[a], o[b], s * 1.4); A.ha.position.copy(o[b]); A.ha.quaternion.setFromUnitVectors(Y1, va.subVectors(o[b], o[a]).normalize()); });
      this.hd.position.copy(o.head).addScaledVector(up, 0.02 * s);
      const hf = fz.clone().multiplyScalar(0.35).add(f).normalize(), hu = up.clone().multiplyScalar(0.7).addScaledVector(Y1, 0.3).normalize(), hx = new T3.Vector3().crossVectors(hu, hf).normalize(); mB.makeBasis(hx, new T3.Vector3().crossVectors(hf, hx), hf); this.hd.quaternion.setFromRotationMatrix(mB);
    }
  }
  /* ---------- people modelled in Blender (skinned glTF); the jointed Body above stands in until they arrive ---------- */
  const readGLB = ab => {
    const dv = new DataView(ab), jl = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jl))), off = 28 + jl, T = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    const view = i => { const v = J.bufferViews[i]; return new Uint8Array(ab, off + (v.byteOffset || 0), v.byteLength); };
    const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], C = T[a.componentType], n = N[a.type], b = off + (v.byteOffset || 0) + (a.byteOffset || 0), bs = C.BYTES_PER_ELEMENT, st = v.byteStride || n * bs; if (st === n * bs) return new T3.BufferAttribute(new C(ab, b, a.count * n), n, !!a.normalized); return new T3.InterleavedBufferAttribute(new T3.InterleavedBuffer(new C(ab, b, a.count * st / bs), st / bs), n, 0, !!a.normalized); };
    return { J, view, acc };
  };
  const strip = o => tex(1024, 512, (x, w, h) => { // left half: back, right half: front, bottom strip: sleeves
    x.fillStyle = o.shirt; x.fillRect(0, 0, w, h); if (o.stripe) { x.fillStyle = o.stripe; for (let i = 0; i < 16; i++) x.fillRect(i * 64 + 20, 0, 24, h * 0.92); }
    x.textAlign = 'center'; x.fillStyle = o.num; x.font = `212px ${ANT}`; x.fillText(o.no, w * 0.25, h * 0.66); x.font = `50px ${ANT}`; x.fillText(o.name, w * 0.25, h * 0.235);
    x.font = `84px ${ANT}`; x.fillText(o.no, w * 0.75, h * 0.46);
  });
  class Human {
    constructor(ab, o) {
      const { J, view, acc } = readGLB(ab), sk = J.skins[0], ib = acc(sk.inverseBindMatrices).array; this.g = new T3.Group(); this.o = o; this.names = sk.joints.map(i => J.nodes[i].name); this.palm = {}; for (const s of 'LR') this.palm[s] = new T3.Vector3(...J.extras.palm[s]);
      this.b = {}; this.rest = {}; const abs = {}; const walk = (i, p) => { const n = J.nodes[i], t = n.translation, a = [p[0] + t[0], p[1] + t[1], p[2] + t[2]]; abs[n.name] = new T3.Vector3(...a); for (const c of n.children || []) walk(c, a); }; walk(sk.joints[0], [0, 0, 0]); this.rest = abs;
      const bones = this.names.map(n => { const b = new T3.Bone(); b.name = n; b.matrixAutoUpdate = false; this.g.add(b); this.b[n] = b; return b; }), inv = this.names.map((n, i) => new T3.Matrix4().fromArray(ib, i * 16));
      this.skel = new T3.Skeleton(bones, inv); const im = J.images[0], url = URL.createObjectURL(new Blob([view(im.bufferView)], { type: im.mimeType })), map = new T3.TextureLoader().load(url, () => URL.revokeObjectURL(url)); map.encoding = T3.sRGBEncoding; map.flipY = false; map.anisotropy = maxAni;
      const colr = { jersey: '#ffffff', trim: o.trim, shorts: o.shorts, shortsTrim: o.shirt, sock: o.sock, sockTrim: o.trim, boot: o.boot, sole: o.sole || '#f4f4f2', hair: o.hair, lash: '#0c0806', glove: o.glove || o.skin, gloveTrim: o.trim, skin: '#ffffff', eye: '#ffffff' };
      const jt = strip(o); jt.flipY = false;
      for (const p of J.meshes[0].primitives) {
        const m = J.materials[p.material], n = m.name, g = new T3.BufferGeometry(), A = p.attributes; g.setIndex(acc(p.indices)); g.setAttribute('position', acc(A.POSITION)); g.setAttribute('normal', acc(A.NORMAL)); g.setAttribute('color', acc(A.COLOR_0)); g.setAttribute('skinIndex', acc(A.JOINTS_0)); g.setAttribute('skinWeight', acc(A.WEIGHTS_0)); if (A.TEXCOORD_0) g.setAttribute('uv', acc(A.TEXCOORD_0));
        const gloss = { skin: [22, 0x1c1410], eye: [140, 0x999999], boot: [80, 0x555555], hair: [14, 0x0b0908], sole: [30, 0x222222] }[n] || [6, 0x070707];
        const mt = new T3.MeshPhongMaterial({ color: col(colr[n] || '#888').multiplyScalar(J.extras.colorScale), vertexColors: true, skinning: true, side: m.doubleSided ? T3.DoubleSide : T3.FrontSide, shininess: gloss[0], specular: gloss[1], map: n === 'skin' || n === 'eye' ? map : n === 'jersey' ? jt : null });
        const k = new T3.SkinnedMesh(g, mt); k.frustumCulled = false; k.castShadow = n !== 'eye' && n !== 'lash'; k.receiveShadow = n !== 'lash' && n !== 'eye'; k.bind(this.skel, new T3.Matrix4()); this.g.add(k);
      }
      this.q = {}; this.p = {}; for (const n of this.names) { this.q[n] = new T3.Quaternion(); this.p[n] = new T3.Vector3(); }
    }
    /* place a bone: p = world position of its joint, q = turn from the rest pose, k = stretch along rest direction d */
    set(n, p, q, k, d) { const m = this.b[n].matrix; m.compose(p, q, ONE); if (k && Math.abs(k - 1) > 1e-3) { const e = k - 1; mB.set(1 + e * d.x * d.x, e * d.x * d.y, e * d.x * d.z, 0, e * d.x * d.y, 1 + e * d.y * d.y, e * d.y * d.z, 0, e * d.x * d.z, e * d.y * d.z, 1 + e * d.z * d.z, 0, 0, 0, 0, 1); m.multiply(mB); } this.q[n].copy(q); this.p[n].copy(p); }
    at(par, n) { return new T3.Vector3().subVectors(this.rest[n], this.rest[par]).applyQuaternion(this.q[par]).add(this.p[par]); }
    /* two-segment limb aimed at the joint targets, twisted so that it bends the way the body does */
    limb(par, a, b, c, tb, tc, bend, mn, mx) {
      const R0 = this.rest, dU = new T3.Vector3().subVectors(R0[b], R0[a]), lU = dU.length(), dL = new T3.Vector3().subVectors(R0[c], R0[b]), lL = dL.length(); dU.divideScalar(lU); dL.divideScalar(lL);
      const pa = this.at(par, a), wU = new T3.Vector3().subVectors(tb, pa), kU = clamp(wU.length() / lU, mn, mx); wU.normalize();
      const q = new T3.Quaternion().setFromUnitVectors(dU.clone().applyQuaternion(this.q[par]), wU).multiply(this.q[par]);
      const pb = pa.clone().addScaledVector(wU, lU * kU), wL = new T3.Vector3().subVectors(tc, pb), kL = clamp(wL.length() / lL, mn, mx); wL.normalize();
      const r = bend.clone().applyQuaternion(q); r.addScaledVector(wU, -r.dot(wU)).normalize(); const d = wL.clone().addScaledVector(wU, -wL.dot(wU)), s = d.length();
      if (s > 0.02) { d.divideScalar(s); const an = Math.atan2(new T3.Vector3().crossVectors(r, d).dot(wU), r.dot(d)), w = clamp((s - 0.08) / 0.35, 0, 1); q.premultiply(Q0.setFromAxisAngle(wU, clamp(an, -1.5, 1.5) * w * w * (3 - 2 * w))); }
      this.set(a, pa, q, kU, dU); const ql = new T3.Quaternion().setFromUnitVectors(dL.clone().applyQuaternion(q), wL).multiply(q); this.set(b, pb, ql, kL, dL); return pb.clone().addScaledVector(wL, lL * kL);
    }
    pose(q, fwd) {
      const o = {}; for (const k in q) if (q[k] && q[k].x !== undefined) o[k] = v3(q[k]);
      const f = new T3.Vector3(-fwd.x, fwd.y, fwd.z).normalize(), up = new T3.Vector3().subVectors(o.neck, o.hip).normalize(), rt = new T3.Vector3().subVectors(o.shL, o.shR);
      if (new T3.Vector3().crossVectors(rt, up).dot(f) < 0) { for (const k in o) if (k.endsWith('L')) { const r = k.slice(0, -1) + 'R', t = o[k]; o[k] = o[r]; o[r] = t; } rt.negate(); }
      const basis = (r, u) => { const z = new T3.Vector3().crossVectors(r, u).normalize(), x = new T3.Vector3().crossVectors(u, z).normalize(); return new T3.Quaternion().setFromRotationMatrix(mB.makeBasis(x, u, z)); };
      const R0 = this.rest, qc = basis(rt, up), pu = up.clone().multiplyScalar(0.55).addScaledVector(Y1, Math.abs(up.y) > 0.5 ? 0.45 : 0).normalize(), pr = o.hpL ? new T3.Vector3().subVectors(o.hpL, o.hpR) : rt, qp = basis(pr, pu);
      const anc = new T3.Vector3(0, (R0.thL.y + R0.thR.y) / 2 + 0.035, R0.thL.z).sub(R0.pelvis).applyQuaternion(qp); this.set('pelvis', o.hip.clone().sub(anc), qp);
      this.set('spine', this.at('pelvis', 'spine'), qp.clone().slerp(qc, 0.5)); this.set('chest', this.at('spine', 'chest'), qc);
      const hf = new T3.Vector3(0, 0, 1).applyQuaternion(qc).multiplyScalar(0.35).add(f).normalize(), hu = up.clone().multiplyScalar(0.7).addScaledVector(Y1, 0.3).normalize(), hx = new T3.Vector3().crossVectors(hu, hf).normalize(), qh = new T3.Quaternion().setFromRotationMatrix(mB.makeBasis(hx, new T3.Vector3().crossVectors(hf, hx), hf));
      this.set('neck', this.at('chest', 'neck'), qc.clone().slerp(qh, 0.45)); this.set('head', this.at('neck', 'head'), qh);
      for (const s of 'LR') {
        const ad = new T3.Vector3().subVectors(o['e' + s], o['sh' + s]).normalize(), rd = new T3.Vector3().subVectors(R0['fa' + s], R0['ua' + s]).normalize().applyQuaternion(qc);
        this.set('cl' + s, this.at('chest', 'cl' + s), new T3.Quaternion().setFromUnitVectors(rd, ad).multiply(qc).slerp(qc, 0.8));
        // keep the game's arm directions, whatever the modelled shoulder width is
        const sh = this.at('cl' + s, 'ua' + s), sd = sh.clone().sub(o['sh' + s]).multiplyScalar(0.6); const e = o['e' + s].clone().add(sd), h = o['h' + s].clone().addScaledVector(sd, 0.4);
        const w = this.limb('cl' + s, 'ua' + s, 'fa' + s, 'ha' + s, e, h, new T3.Vector3(0, 0, 1), 0.93, 1.22); let qa = this.q['fa' + s].clone();
        { const ax = new T3.Vector3().subVectors(R0['ha' + s], R0['fa' + s]).normalize().applyQuaternion(qa), p = this.palm[s].clone().applyQuaternion(qa), aim = this.o.glove ? f : this.p.chest.clone().addScaledVector(up, -0.1).sub(w), t = aim.clone().addScaledVector(ax, -aim.dot(ax)); if (t.length() > 0.05) { t.normalize(); p.addScaledVector(ax, -p.dot(ax)).normalize(); const a = clamp(Math.atan2(new T3.Vector3().crossVectors(p, t).dot(ax), p.dot(t)), -1.6, 1.6); qa.premultiply(Q0.setFromAxisAngle(ax, a)); this.set('fa' + s, this.p['fa' + s].clone(), new T3.Quaternion().setFromAxisAngle(ax, a * 0.45).multiply(this.q['fa' + s])); } }
        this.set('ha' + s, w, qa);
        const k = o['k' + s], an = o['f' + s].clone(); if (!o['t' + s]) an.y += 0.065; an.y -= 0.008;
        const wa = this.limb('pelvis', 'th' + s, 'ca' + s, 'fo' + s, k, an, new T3.Vector3(0, 0, -1), 0.94, 1.08);
        const td = o['t' + s] ? new T3.Vector3().subVectors(o['t' + s], o['f' + s]).normalize() : Math.abs(up.y) > 0.6 ? f.clone() : new T3.Vector3().subVectors(an, k).normalize().multiplyScalar(0.7).add(f).normalize();
        const side = new T3.Vector3().crossVectors(Y1, td); if (side.lengthSq() < 0.02) side.set(1, 0, 0).applyQuaternion(qp); side.normalize(); const y = new T3.Vector3().crossVectors(td, side).normalize();
        this.set('fo' + s, wa, new T3.Quaternion().setFromRotationMatrix(mB.makeBasis(side, y, td)));
      }
      this.g.updateMatrixWorld(true);
    }
  }
  const ONE = new T3.Vector3(1, 1, 1);
  const bodies = {}, LOOK = {
    kicker: { skin: '#c68a62', hair: '#1c120c', shirt: '#d9281a', trim: '#ffd23f', num: '#ffffff', no: '10', name: 'KING', shorts: '#f1f1ef', sock: '#d9281a', boot: '#ff7a1a' },
    keeper: { skin: '#d09a74', hair: '#3a2415', shirt: '#b8e01e', trim: '#1b2a12', num: '#16210a', no: '1', name: 'KEEPER', shorts: '#16181d', sock: '#b8e01e', boot: '#f2f2f2', sole: '#ff7a1a', glove: '#ffffff', longSleeve: true },
    boss: { skin: '#8792a5', hair: '#222', shirt: '#59657a', trim: '#ff4b3a', num: '#ffcf3a', no: '1', name: 'TITAN', shorts: '#2a303b', sock: '#454e5e', boot: '#c43a2c', glove: '#ff4b3a', longSleeve: true, metal: true, four: true, scale: 1.5 },
  };
  const body = k => bodies[k] || (scene.add((bodies[k] = new Body(LOOK[k])).g), bodies[k]);
  for (const k of ['kicker', 'keeper']) fetch(k + '.glb?v=1').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(async ab => { if (document.fonts) await document.fonts.ready; const h = new Human(ab, LOOK[k]), old = bodies[k]; if (old) { h.g.visible = old.g.visible; scene.remove(old.g); } bodies[k] = h; scene.add(h.g); }).catch(e => console.warn('model', k, e));

  /* ---------- ball ---------- */
  const ballTex = tex(1024, 512, (x, w, h) => {
    const g = (1 + Math.sqrt(5)) / 2, pv = [], hv = [], nz = (a) => { const l = Math.hypot(...a); return a.map(c => c / l); };
    for (const a of [-1, 1]) for (const b of [-g, g]) { pv.push(nz([0, a, b]), nz([a, b, 0]), nz([b, 0, a])); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) { for (const c of [-1, 1]) hv.push(nz([a, b, c])); hv.push(nz([0, a / g, b * g]), nz([a / g, b * g, 0]), nz([b * g, 0, a / g])); }
    const F = pv.map(n => [n, 0.9392, 1]).concat(hv.map(n => [n, 0.9149, 0])), im = x.createImageData(w, h);
    for (let j = 0; j < h; j++) { const th = (j + 0.5) / h * Math.PI, st = Math.sin(th), y = Math.cos(th); for (let i = 0; i < w; i++) { const ph = (i + 0.5) / w * TAU, X = -Math.cos(ph) * st, Z = Math.sin(ph) * st; let a = -1, b = -1, k = 0; for (const f of F) { const d = (f[0][0] * X + f[0][1] * y + f[0][2] * Z) / f[1]; if (d > a) { b = a; a = d; k = f[2]; } else if (d > b) b = d; } const e = clamp((a - b) / 0.012, 0, 1), q = (j * w + i) * 4, c = k ? 26 + 10 * e : lerp(120, 246, e); im.data[q] = c; im.data[q + 1] = c; im.data[q + 2] = c + (k ? 6 : 2); im.data[q + 3] = 255; } }
    x.putImageData(im, 0, 0);
  });
  const ball = new T3.Mesh(new T3.SphereGeometry(P.R, 36, 24), new T3.MeshPhongMaterial({ map: ballTex, shininess: 55, specular: 0x555555 })); ball.castShadow = true; scene.add(ball);
  let lastSpin = 0, lastBall = null;
  const blobM = new T3.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, toneMapped: false });
  const blob = [0, 1, 2].map(() => { const m = new T3.Mesh(new T3.PlaneGeometry(1, 1), blobM.clone()); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 2; scene.add(m); return m; });

  /* ---------- goal ---------- */
  const goal = new T3.Group(); scene.add(goal);
  const netTex = tex(256, 256, (x, w) => { x.clearRect(0, 0, w, w); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 9; x.beginPath(); for (let i = -1; i < 3; i++) { x.moveTo(i * 128, 0); x.lineTo(i * 128 + 256, 256); x.moveTo(i * 128 + 256, 0); x.lineTo(i * 128, 256); } x.stroke(); }, { rep: 1 });
  const netM = new T3.MeshBasicMaterial({ map: netTex, color: 0xdfe5ea, transparent: true, side: T3.DoubleSide, depthWrite: false, opacity: 0.85 });
  const NX = 17, NY = 8, HW = P.HW, GH = P.GH, ND = P.ND, cell = 0.24;
  let backNet, tornKey = 0;
  { const post = new T3.MeshPhongMaterial({ color: 0xf6f8fa, shininess: 80, specular: 0x555555 }), pole = phong('#aab2bc');
    const cyl = (a, b, r, m) => { const k = new T3.Mesh(new T3.CylinderGeometry(r, r, 1, 16), m); const A = v3(a), B = v3(b); k.position.copy(A).lerp(B, 0.5); k.scale.y = A.distanceTo(B); k.quaternion.setFromUnitVectors(Y1, B.clone().sub(A).normalize()); k.castShadow = true; goal.add(k); };
    const V = (x, y, z) => ({ x, y, z });
    cyl(V(-HW, 0, 0), V(-HW, GH + 0.06, 0), P.PR, post); cyl(V(HW, 0, 0), V(HW, GH + 0.06, 0), P.PR, post); cyl(V(-HW - 0.06, GH, 0), V(HW + 0.06, GH, 0), P.PR, post);
    for (const s of [-1, 1]) { cyl(V(s * HW, 0.03, 0), V(s * HW, 0.03, ND), 0.025, pole); cyl(V(s * (HW + 0.7), 0, ND + 0.9), V(s * (HW + 0.7), GH + 0.5, ND + 0.9), 0.035, pole); cyl(V(s * (HW + 0.7), GH + 0.5, ND + 0.9), V(s * HW, GH, ND), 0.008, pole); }
    cyl(V(-HW, 0.03, ND), V(HW, 0.03, ND), 0.025, pole);
    backNet = new T3.Mesh(new T3.PlaneGeometry(2 * HW, GH, NX - 1, NY - 1), netM); { const u = backNet.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2 * HW / cell, u.getY(i) * GH / cell); } backNet.frustumCulled = false; goal.add(backNet);
    const pl = (w, h, f) => { const g = new T3.PlaneGeometry(w, h, 6, 6), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) { const a = u.getX(i), b = u.getY(i); u.setXY(i, a * w / cell, b * h / cell); const q = f(a, b); p.setXYZ(i, -q[0], q[1], q[2]); } const m = new T3.Mesh(g, netM); goal.add(m); };
    for (const s of [-1, 1]) pl(ND, GH, (a, b) => [s * (HW - 0.1 * Math.sin(a * Math.PI) * Math.sin(b * Math.PI)), b * GH, a * ND]);
    pl(2 * HW, ND, (a, b) => [(a * 2 - 1) * HW, GH - 0.14 * Math.sin(b * Math.PI) * (0.6 + 0.4 * Math.sin(a * Math.PI)), b * ND]);
  }
  const fullIdx = Array.from(backNet.geometry.index.array);
  function updNet(net) {
    const p = backNet.geometry.attributes.position; let torn = 0;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, jj = NY - 1 - j; p.setXYZ(jj * NX + (NX - 1 - i), -net.nx(i), net.ny(j), ND + net.dz[k]); torn += net.torn[k]; }
    p.needsUpdate = true;
    if (torn !== tornKey) { tornKey = torn; const bad = v => { const j = NY - 1 - ((v / NX) | 0), i = NX - 1 - (v % NX); return net.torn[j * NX + i]; }; const ix = []; for (let i = 0; i < fullIdx.length; i += 3) { const [a, b, c] = [fullIdx[i], fullIdx[i + 1], fullIdx[i + 2]]; if (bad(a) + bad(b) + bad(c) >= 2) continue; ix.push(a, b, c); } backNet.geometry.setIndex(ix); }
  }

  /* ---------- stage pieces ---------- */
  let stage = null, stageKey = '', obst = [], spin = [];
  const crowdTex = tex(1024, 256, (x, w, h) => {
    const r = RNG(21), sk = ['#e8b893', '#c98d65', '#8d5a3b', '#f0c9a5'], sh = ['#e23a2a', '#f4f4f4', '#2c5fc4', '#ffc93c', '#e23a2a', '#1f8a57', '#f4f4f4', '#7a3fc0', '#ff7a1a', '#222833', '#e23a2a', '#9fd4ff', '#d9d9d9', '#c22', '#fff', '#334'];
    for (let i = 0; i < 16; i++) { const X = (i % 8) * 128 + 64, Y = ((i / 8) | 0) * 128, s = sk[(r() * 4) | 0], up = i % 3 === 0;
      x.fillStyle = sh[i]; x.beginPath(); x.moveTo(X - 34, Y + 128); x.quadraticCurveTo(X - 38, Y + 66, X - 14, Y + 60); x.lineTo(X + 14, Y + 60); x.quadraticCurveTo(X + 38, Y + 66, X + 34, Y + 128); x.fill();
      x.strokeStyle = sh[i]; x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); if (up) { x.moveTo(X - 28, Y + 74); x.lineTo(X - 46, Y + 34); x.moveTo(X + 28, Y + 74); x.lineTo(X + 44, Y + 30); } else { x.moveTo(X - 28, Y + 76); x.lineTo(X - 36, Y + 112); x.moveTo(X + 28, Y + 76); x.lineTo(X + 36, Y + 112); } x.stroke();
      x.fillStyle = s; if (up) { x.beginPath(); x.arc(X - 48, Y + 24, 8, 0, TAU); x.arc(X + 46, Y + 20, 8, 0, TAU); x.fill(); }
      x.beginPath(); x.ellipse(X, Y + 40, 17, 21, 0, 0, TAU); x.fill(); x.fillStyle = ['#1d1410', '#5a3a20', '#e23a2a', '#2b2b2b'][(r() * 4) | 0]; x.beginPath(); x.ellipse(X, Y + 30, 18, 14, 0, Math.PI, TAU); x.fill();
      x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(X - 40, Y + 104, 80, 24); }
  });
  const asphalt = tex(512, 512, (x, w, h) => { const q = RNG(31); x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const l = 150 + q() * 105 | 0; x.fillStyle = `rgba(${l},${l},${l},.55)`; x.fillRect(q() * w, q() * h, 1 + q() * 2, 1 + q() * 2); } for (let i = 0; i < 14; i++) { x.fillStyle = `rgba(60,60,60,${0.03 + q() * 0.05})`; x.beginPath(); x.ellipse(q() * w, q() * h, 20 + q() * 90, 10 + q() * 40, q() * 3, 0, TAU); x.fill(); } x.strokeStyle = 'rgba(40,40,40,.35)'; x.lineWidth = 2; x.strokeRect(0, 0, w, h); }, { rep: 1 }); asphalt.repeat.set(900, 900);
  const crowdMat = new T3.MeshLambertMaterial({ map: crowdTex, alphaTest: 0.5, side: T3.DoubleSide });
  crowdMat.onBeforeCompile = s => {
    s.uniforms.uT = U.t; s.uniforms.uC = U.cheer; s.uniforms.uF = U.flash;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aI;uniform float uT,uC,uF;varying float vF;')
      .replace('#include <uv_vertex>', 'vUv=vec2((uv.x+mod(aI.x,8.))/8.,(uv.y+floor(aI.x/8.))/2.);')
      .replace('#include <begin_vertex>', `vec3 transformed=position;float w=max(0.,sin(uT*(5.+aI.z*2.)+aI.y));transformed.y+=w*(.03+.34*uC)+uC*.12;transformed.x+=sin(uT*1.6+aI.y)*.03;
        vF=uF*step(.9975,fract(sin(aI.y*91.7+floor(uT*9.+aI.z*5.)*7.13)*4375.5));`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vF;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb+=vF*3.;');
  };
  const buildMat = (tint) => { // procedural windows from world position
    const m = new T3.MeshPhongMaterial({ color: col(tint || '#ffffff'), shininess: 30, specular: 0x222831 }); m.onBeforeCompile = s => {
      s.uniforms.lit = buildLit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 bP;varying vec3 bN;').replace('#include <fog_vertex>', `#include <fog_vertex>
        vec4 bw=vec4(position,1.);vec3 bn=normal;
        #ifdef USE_INSTANCING
        bw=instanceMatrix*bw;
        #endif
        bP=(modelMatrix*bw).xyz;bN=bn;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 bP;varying vec3 bN;uniform float lit;float bh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if(abs(bN.y)<.5){vec2 q=vec2(abs(bN.x)>.5?bP.z:bP.x,bP.y)/vec2(1.55,3.1);vec2 i=floor(q),f=fract(q);float w=step(.1,f.x)*step(f.x,.9)*step(.3,f.y)*step(f.y,.86);float h=bh(i+floor(bP.xz*.02));
        float room=bh(floor(vec2(i.x/3.,i.y))+floor(bP.xz*.02));float on=step(.58,room)*lit;vec3 wc=mix(vec3(1.,.72,.36),vec3(.62,.8,1.),step(.86,h));float fw=clamp(1.5-fwidth(q.y)*2.,0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.065,.10),w*.85*fw);totalEmissiveRadiance+=wc*w*on*(.25+.5*bh(i+7.))*(.55+.6*f.y)*fw;totalEmissiveRadiance+=vec3(.5,.36,.2)*lit*(1.-fw)*.18;}`);
    }; return m; };
  const buildLit = { value: 1 };
  const adTex = tex(4096, 96, (x, w, h) => { const seg = [['#0b0f16', '#ffc53d', 'LONG CURVE KING'], ['#d9281a', '#fff', '曲げて、決めろ。'], ['#0b2a6a', '#fff', '300m FREE KICK'], ['#ffc53d', '#1a1205', '魔球 ALLSTARS'], ['#0f6a43', '#fff', 'MINI GAME ARENA'], ['#141821', '#5cf2da', '弧を描け']]; const s = w / seg.length; seg.forEach(([a, b, t], i) => { x.fillStyle = a; x.fillRect(i * s, 0, s, h); x.fillStyle = b; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `64px ${DISP}`; x.fillText(t, (i + 0.5) * s, h * 0.54, s * 0.9); }); }, { rep: 1 });
  const treeTex = [0, 1].map(v => tex(256, 320, (x, w, h) => { const r = RNG(40 + v); x.fillStyle = '#3d2c1e'; x.fillRect(w / 2 - 7, h * 0.62, 14, h * 0.38); const cs = []; for (let i = 0; i < 15; i++) { const a = r() * TAU, q = Math.sqrt(r()); cs.push([w / 2 + Math.cos(a) * q * 74, h * 0.38 + Math.sin(a) * q * 82, 30 + r() * 26]); } for (const pass of [0, 1, 2]) for (const [cx, cy, cr] of cs) for (let i = 0; i < 90; i++) { const a = r() * TAU, q = Math.sqrt(r()) * cr * (1 - pass * 0.22), X = cx + Math.cos(a) * q - pass * 7, Y = cy + Math.sin(a) * q - pass * 9, l = [16, 26, 38][pass] + r() * 10; x.fillStyle = `hsl(${96 + r() * 28 - v * 12},${36 + r() * 16}%,${l}%)`; x.beginPath(); x.ellipse(X, Y, 5, 3.2, r() * 3, 0, TAU); x.fill(); } }));
  const treeMat = treeTex.map(t => new T3.MeshLambertMaterial({ map: t, alphaTest: 0.45, side: T3.DoubleSide, emissive: 0x0a120a }));
  const puffTex = tex(256, 160, (x, w, h) => { const r = RNG(12); for (let i = 0; i < 46; i++) { const a = r() * TAU, q = r(), X = w / 2 + Math.cos(a) * q * 82, Y = h * 0.6 + Math.sin(a) * q * 36, s = 24 + r() * 30; const g = x.createRadialGradient(X, Y - s * 0.2, 0, X, Y, s); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); } });

  const dummyI = new T3.Object3D();
  function inst(geo, mat, list, shadow) { const m = new T3.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => { dummyI.position.set(-q.x, q.y, q.z); dummyI.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0); dummyI.scale.set(q.sx || 1, q.sy || 1, q.sz || 1); dummyI.updateMatrix(); m.setMatrixAt(i, dummyI.matrix); if (q.c) m.setColorAt(i, col(q.c)); }); m.frustumCulled = false; if (shadow) { m.castShadow = true; m.receiveShadow = true; } stage.add(m); return m; }
  const glows = [];
  function glow(x, y, z, r, c, o) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: glowTex, color: col(c), blending: T3.AdditiveBlending, transparent: true, depthWrite: false, opacity: o == null ? 0.9 : o, fog: false })); s.position.set(-x, y, z); s.scale.setScalar(r); stage.add(s); return s; }
  function plane(t, w, h, x, y, z, ry, basic, o) { const m = new T3.Mesh(new T3.PlaneGeometry(w, h), basic ? new T3.MeshBasicMaterial(Object.assign({ map: t, side: T3.DoubleSide }, o)) : new T3.MeshLambertMaterial(Object.assign({ map: t, side: T3.DoubleSide }, o))); m.position.set(-x, y, z); m.rotation.y = ry; stage.add(m); return m; }

  /* stand: inner edge A->B at height y0, outer edge C->D at height y1 (game coords, [x,z]) */
  function stand(A, B, C, D, y0, y1, rows, th, people, roof) {
    const pos = [], q = (a, b, c, d) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); }, pt = (E, F, u, y) => [-lerp(E[0], F[0], u), y, lerp(E[1], F[1], u)];
    const row = i => { const f = i / rows; return [[lerp(A[0], C[0], f), lerp(A[1], C[1], f)], [lerp(B[0], D[0], f), lerp(B[1], D[1], f)]]; };
    for (let i = 0; i < rows; i++) { const [a, b] = row(i), [c, d] = row(i + 1), ya = lerp(y0, y1, i / rows), yb = lerp(y0, y1, (i + 1) / rows); q(pt(a, b, 0, ya), pt(a, b, 1, ya), pt(c, d, 1, ya), pt(c, d, 0, ya)); q(pt(c, d, 0, ya), pt(c, d, 1, ya), pt(c, d, 1, yb), pt(c, d, 0, yb)); }
    q(pt(A, B, 0, 0), pt(A, B, 1, 0), pt(A, B, 1, y0), pt(A, B, 0, y0)); q(pt(C, D, 0, 0), pt(C, D, 1, 0), pt(C, D, 1, y1 + 3), pt(C, D, 0, y1 + 3));
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new T3.Mesh(g, new T3.MeshLambertMaterial({ color: col(th.stand[0]), side: T3.DoubleSide })); stage.add(m);
    const nx = (A[1] - B[1]), nz = -(A[0] - B[0]), mx = (A[0] + B[0]) / 2 - (C[0] + D[0]) / 2, mz = (A[1] + B[1]) / 2 - (C[1] + D[1]) / 2, sg = nx * mx + nz * mz >= 0 ? 1 : -1, ry = Math.atan2(-nx * sg, nz * sg);
    const r = RNG((A[0] * 7 + A[1] * 13 + 999) | 0);
    for (let i = 0; i < rows; i++) { const [a, b] = row(i + 0.45), y = lerp(y0, y1, i / rows), L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 0.62); for (let k = 0; k < n; k++) { if (r() > 0.93 || (Math.abs((k * 0.62) % 16 - 8) < 0.7)) continue; const u = (k + 0.5 + (r() - 0.5) * 0.25) / n; people.push([lerp(a[0], b[0], u), y + 0.5, lerp(a[1], b[1], u), ry]); } }
    if (roof) { const c = row(rows + 1), f = row(rows * 0.3); const y = y1 + 9; const p2 = []; const qq = (a, b, c1, d) => p2.push(...a, ...b, ...c1, ...a, ...c1, ...d); const w = (E, u, yy) => [-lerp(E[0][0], E[1][0], u), yy, lerp(E[0][1], E[1][1], u)]; qq(w(c, 0, y), w(c, 1, y), w(f, 1, y + 3.4), w(f, 0, y + 3.4)); qq(w(f, 0, y + 3.4), w(f, 1, y + 3.4), w(f, 1, y + 1.9), w(f, 0, y + 1.9)); qq(w(c, 0, y1), w(c, 1, y1), w(c, 1, y), w(c, 0, y));
      const rg = new T3.BufferGeometry(); rg.setAttribute('position', new T3.Float32BufferAttribute(p2, 3)); rg.computeVertexNormals(); stage.add(new T3.Mesh(rg, new T3.MeshPhongMaterial({ color: col(th.lights ? '#39425a' : '#b9c3d0'), side: T3.DoubleSide, shininess: 40 })));
      if (th.lights || th.sun && th.sun.back) { const L = Math.hypot(f[1][0] - f[0][0], f[1][1] - f[0][1]), n = Math.max(2, Math.round(L / 9)), li = []; for (let k = 0; k < n; k++) { const e = w(f, (k + 0.5) / n, y + 1.8); li.push({ x: -e[0], y: e[1], z: e[2], sx: 2.4, sy: 0.35, sz: 0.5, ry }); } inst(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial({ color: 0xffffff, fog: false }), li); for (const l of li) glow(l.x, l.y - 0.2, l.z, 5.5, '#dfe9ff', 0.5); } }
  }
  function crowd(people) {
    const q = quality === 'LOW' ? 0.4 : quality === 'MEDIUM' ? 0.7 : 1, r = RNG(77); const list = people.filter(() => r() < q); if (!list.length) return;
    const g = new T3.PlaneGeometry(0.62, 1.05); const a = new Float32Array(list.length * 3); list.forEach((_, i) => { a[i * 3] = (r() * 16) | 0; a[i * 3 + 1] = r() * TAU; a[i * 3 + 2] = r(); }); g.setAttribute('aI', new T3.InstancedBufferAttribute(a, 3));
    inst(g, crowdMat, list.map(p => ({ x: p[0], y: p[1], z: p[2], ry: p[3] })));
  }
  function ads(D, x1, z0) {
    const mk = (L, x, z, ry) => { const t = adTex.clone(); t.needsUpdate = true; t.wrapS = T3.RepeatWrapping; t.repeat.set(L / 42, 1); spin.push(dt => { t.offset.x += dt * 0.012; }); const m = plane(t, L, 0.95, x, 0.52, z, ry, true, { side: T3.DoubleSide }); m.userData.own = t; return m; };
    mk(62, 0, D + 11, Math.PI); const L = Math.min(100, D - z0); mk(L, -x1, D - L / 2, -Math.PI / 2); mk(L, x1, D - L / 2, Math.PI / 2);
  }
  function mast(x, z, h, on) { inst(new T3.CylinderGeometry(0.35, 0.8, 1, 10), phong('#55607a'), [{ x, y: h / 2, z, sy: h }]); const ry = Math.atan2(x, -(z - cur.D * 0.7) || 1); const l = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) l.push({ x: x + (i - 2) * 1.5 * Math.cos(ry), y: h + j * 1.4, z: z + (i - 2) * 1.5 * Math.sin(ry) * -1, sx: 1.2, sy: 1.1, sz: 0.4 }); inst(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial({ color: on ? 0xffffff : 0xc9d3de, fog: false }), l); if (on) { glow(x, h + 2, z, 46, '#dfe9ff', 0.55); glow(x, h + 2, z, 16, '#ffffff', 0.9); } }
  function trees(list) { [0, 1].forEach(v => { const l = list.filter((_, i) => i % 2 === v); if (!l.length) return; const g = new T3.PlaneGeometry(0.8, 1); g.translate(0, 0.5, 0); inst(g, treeMat[v], l.flatMap(t => [{ x: t[0], y: -0.05, z: t[1], sx: t[2], sy: t[2], ry: t[3] }, { x: t[0], y: -0.05, z: t[1], sx: t[2], sy: t[2], ry: t[3] + Math.PI / 2 }])); }); }
  function neon(t, c, x, y, z, w, h, ry) { const k = tex(256, Math.round(256 * h / w), (q, W2, H2) => { q.fillStyle = '#080a12'; q.fillRect(0, 0, W2, H2); q.strokeStyle = c; q.lineWidth = 9; q.strokeRect(12, 12, W2 - 24, H2 - 24); q.shadowColor = c; q.shadowBlur = 24; q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; const ch = [...t], n = h > w ? ch.length : 1, fs = h > w ? Math.min(W2 * 0.72, H2 * 0.86 / n) : Math.min(H2 * 0.6, W2 * 0.86 / ch.length); q.font = `${fs}px ${DISP}`; if (h > w) ch.forEach((a, i) => { q.fillText(a, W2 / 2, H2 * 0.07 + (i + 0.5) * H2 * 0.86 / n); q.fillText(a, W2 / 2, H2 * 0.07 + (i + 0.5) * H2 * 0.86 / n); }); else { q.fillText(t, W2 / 2, H2 / 2); q.fillText(t, W2 / 2, H2 / 2); } }); const m = plane(k, w, h, x, y, z, ry, true, { fog: false }); m.userData.own = k; return m; }

  let cur = { D: 30, set: 'practice' };
  function disposeStage() { if (!stage) return; scene.remove(stage); stage.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) o.userData.own.dispose(); if (o.dispose && o.isInstancedMesh) o.dispose(); }); stage = null; }
  function build(cfg, theme) {
    const key = [cfg.D, cfg.set, cfg.theme, quality === 'LOW', JSON.stringify(cfg.obs || [])].join('|'); if (key === stageKey) return; stageKey = key; cur = cfg;
    disposeStage(); stage = new T3.Group(); scene.add(stage); spin = []; obst = [];
    const D = cfg.D, set = cfg.set, th = theme, r = RNG(1234 + D), night = !!th.lights, name = cfg.theme;
    /* light & air */
    const s = th.sun, sd = s ? new T3.Vector3(-Math.sin(s.az) * Math.cos(s.el), Math.sin(s.el), Math.cos(s.az) * Math.cos(s.el)) : new T3.Vector3(0.4, 0.9, -0.3);
    skyU.a.value.copy(col(th.sky[0])); skyU.b.value.copy(col(th.sky[1])); skyU.c.value.copy(col(th.sky[2])); skyU.sunD.value.copy(sd); skyU.sunC.value.copy(col(s ? s.c : '#fff')); skyU.sunK.value = s ? (s.back ? 1 : 0.7) : 0; skyU.star.value = th.stars ? 1 : 0;
    skyU.cloud.value = name === 'rain' ? 0.95 : name === 'night' ? 0.35 : name === 'dusk' ? 0.62 : 0.56; skyU.city.value = set === 'city' ? 1 : 0; skyU.hillH.value = set === 'sky' ? -1 : 0.045; skyU.hill.value.copy(col({ day: '#4c7a5c', dusk: '#4a2c44', night: '#0a1020', rain: '#4a5560', sky: '#8a9ac0' }[name]));
    const ld = s ? (s.back ? new T3.Vector3(sd.x - 0.55, 0.52, sd.z * 0.45) : new T3.Vector3(0.55, 0.85, -0.55)) : new T3.Vector3(0.45, 0.95, -0.5); ld.normalize(); sun.userData.d = ld;
    sun.color.copy(col({ day: '#fff3dc', dusk: '#ffc795', night: '#e4edff', rain: '#dbe4ef', sky: '#ffe3b4' }[name])); sun.intensity = { day: 2.4, dusk: 2.3, night: 2.1, rain: 1.35, sky: 2.5 }[name];
    hemi.color.copy(col({ day: '#cfe4ff', dusk: '#d8a8b4', night: '#7d92c4', rain: '#b4c0cf', sky: '#dbe4ff' }[name])); hemi.groundColor.copy(col({ day: '#4d6b35', dusk: '#4a3a2a', night: '#24382a', rain: '#3a4a3c', sky: '#8a7a5a' }[name])); hemi.intensity = { day: 0.95, dusk: 1.15, night: 0.8, rain: 1.0, sky: 1.0 }[name];
    rim.color.copy(col({ day: '#bcd8ff', dusk: '#ff9a5a', night: '#9ab8ff', rain: '#cfe0f5', sky: '#ffd9a0' }[name])); rim.intensity = name === 'day' ? 0.5 : 1.0; rim.position.set(-0.5, 0.5, 1); rim.target.position.set(0, 0, 0);
    scene.fog = new T3.FogExp2(col(th.fog), { day: 0.0011, dusk: 0.0014, night: 0.0013, rain: 0.0042, sky: 0.0012 }[name]);
    buildLit.value = night ? 1 : name === 'dusk' ? 0.55 : 0; U.flash.value = night || name === 'dusk' ? 1 : 0; R.toneMappingExposure = name === 'night' ? 1.12 : name === 'rain' ? 1.1 : 1.0;
    bladeMat.uniforms.sunK.value = { day: 1.5, dusk: 1.15, night: 0.95, rain: 1.15, sky: 1.4 }[name];
    /* pitch */
    pitchU.uD.value = D; pitchU.g1.value.copy(col(th.g1)); pitchU.g2.value.copy(col(th.g2)); pitchU.lineC.value.copy(col(th.line)); pitchU.wet.value = th.rain ? 1 : 0; pitchU.hfl.value = D <= 110 && D >= 60 ? 1 : 0;
    const big = set === 'practice', z0 = set === 'outside' ? D - 108 : set === 'city' ? D - 70 : set === 'sky' ? -30 : -60, z1 = D + (set === 'sky' ? 40 : big ? 90 : 40), hw = set === 'sky' ? 44 : big ? 90 : set === 'city' ? 34.5 : 41;
    pitch.scale.set(hw * 2, z1 - z0, 1); pitch.position.set(0, 0, (z0 + z1) / 2);
    if (set !== 'sky') { const gm = set === 'city' ? '#2b2f39' : set === 'practice' || set === 'park' ? th.g1 : '#5d636c'; const g = new T3.Mesh(new T3.PlaneGeometry(5000, 5000, 60, 60), new T3.MeshPhongMaterial({ polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 60, map: asphalt, color: col(gm), shininess: night ? 50 : 8, specular: night ? 0x1a2030 : 0x050505 })); g.rotation.x = -Math.PI / 2; g.position.y = -0.06; g.receiveShadow = true; stage.add(g); }
    bladeMat.uniforms.z0.value = z0 + 0.1; goal.position.set(0, 0, D); const people = [];
    if (set === 'practice') {
      const ft = tex(64, 64, x => { x.clearRect(0, 0, 64, 64); x.strokeStyle = 'rgba(60,84,74,.95)'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(64, 64); x.moveTo(64, 0); x.lineTo(0, 64); x.stroke(); }, { rep: 1 });
      const fence = (L, x, z, ry) => { const t = ft.clone(); t.needsUpdate = true; t.repeat.set(L / 0.35, 8); const m = plane(t, L, 2.8, x, 1.4, z, ry, false, { transparent: true, depthWrite: false }); m.userData.own = t; const n = Math.round(L / 4), l = []; for (let i = 0; i <= n; i++) l.push({ x: x + (i / n - 0.5) * L * Math.abs(Math.cos(ry)), y: 1.4, z: z + (i / n - 0.5) * L * Math.abs(Math.sin(ry)), sy: 2.9 }); inst(new T3.CylinderGeometry(0.04, 0.04, 1, 8), phong('#48605a'), l, true); };
      fence(72, 0, D + 16, 0); fence(D + 40, -36, D / 2 - 4, Math.PI / 2); fence(D + 40, 36, D / 2 - 4, Math.PI / 2);
      const l = []; for (let i = 0; i < 80; i++) { const a = -1.9 + i / 79 * 3.8, q = 44 + r() * 26; l.push([Math.sin(a) * q * 1.15, Math.cos(a) * q + D * 0.5, 9 + r() * 7, r() * 3]); } trees(l);
      inst(new T3.BoxGeometry(1, 1, 1), buildMat('#d8d2c4'), [{ x: 27, y: 2.1, z: D + 27, sx: 22, sy: 4.2, sz: 8 }]); inst(new T3.BoxGeometry(1, 1, 1), phong('#8a3a2c'), [{ x: 27, y: 4.5, z: D + 27, sx: 23.5, sy: 0.6, sz: 9.4 }]);
      inst(new T3.ConeGeometry(0.16, 0.38, 14), phong('#ff6a1a'), [[-6, 6], [-6, 9], [-6, 12], [7, 8], [7, 12], [7, 16]].map(([x, z]) => ({ x, y: 0.19, z })), true);
      ads(D, 33, D - 40);
    } else if (set === 'park') {
      stand([-39, D - 48], [-39, D + 6], [-50, D - 48], [-50, D + 6], 0.8, 7, 11, th, people); stand([39, D - 48], [39, D + 6], [50, D - 48], [50, D + 6], 0.8, 7, 11, th, people); stand([-30, D + 15], [30, D + 15], [-30, D + 27], [30, D + 27], 0.8, 8.5, 13, th, people, true);
      for (const [x, z] of [[-44, D + 18], [44, D + 18], [-54, D - 52], [54, D - 52]]) mast(x, z, 24, false);
      const l = []; for (let i = 0; i < 70; i++) { const a = -2 + i / 69 * 4, q = 66 + r() * 30; l.push([Math.sin(a) * q * 1.05, Math.cos(a) * q + D * 0.5, 10 + r() * 8, r() * 3]); } trees(l); ads(D, 36.5, D - 50);
    } else if (set === 'stadium' || set === 'outside') {
      const zb = set === 'outside' ? D - 104 : Math.min(-14, D - 104), closed = set === 'stadium' && D <= 110;
      for (const e of [-1, 1]) { stand([e * 42, zb], [e * 42, D + 2], [e * 66, zb], [e * 66, D + 2], 1.2, 19, 24, th, people, true); stand([e * 42, D + 2], [e * 31, D + 13], [e * 66, D + 2], [e * 31, D + 37], 1.2, 19, 24, th, people, true); }
      stand([-31, D + 13], [31, D + 13], [-31, D + 37], [31, D + 37], 1.2, 19, 24, th, people, true); if (closed) stand([-42, zb], [42, zb], [-42, zb - 24], [42, zb - 24], 1.2, 19, 24, th, people, true);
      ads(D, 39.5, zb);
      { const t = tex(1024, 384, (x, w, h) => { x.fillStyle = '#05080f'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff5a1f'; x.fillRect(0, 0, w, 16); x.fillRect(0, h - 16, w, 16); x.textAlign = 'center'; x.fillStyle = '#ffc53d'; x.font = `120px ${ANT}`; x.fillText('LONG CURVE KING', w / 2, 170); x.fillStyle = '#fff'; x.font = `110px ${ANT}`; x.fillText(D + 'm FREE KICK', w / 2, 320); }); const m = plane(t, 26, 9.6, 0, 37, D + 38, Math.PI, true, { fog: false }); m.userData.own = t; }
      for (const e of [-1, 1]) { mast(e * 70, D + 36, 44, night || name === 'dusk'); mast(e * 70, zb - 4, 44, night || name === 'dusk'); }
      if (set === 'outside') {
        const bl = []; for (let i = 0; i < 26; i++) { const e = r() < 0.5 ? -1 : 1; bl.push({ x: e * (34 + r() * 60), z: -40 + r() * (D - 90), sx: 14 + r() * 16, sz: 14 + r() * 14, sy: 9 + r() * 26, y: 0, c: ['#8c94a0', '#77808d', '#a39a8e', '#6f7682'][(r() * 4) | 0] }); } bl.forEach(b => { b.y = b.sy / 2; b.x += Math.sign(b.x) * b.sx / 2; }); inst(new T3.BoxGeometry(1, 1, 1), buildMat(), bl);
        const lm = []; for (let z = -20; z < zb - 6; z += 24) for (const e of [-1, 1]) lm.push([e * 26, z]); inst(new T3.CylinderGeometry(0.1, 0.14, 1, 8), phong('#59616e'), lm.map(([x, z]) => ({ x, y: 4, z, sy: 8 }))); for (const [x, z] of lm) glow(x, 8, z, 7, '#ffd9a0', 0.85);
        const pk = []; for (let i = 0; i < 26; i++) pk.push({ x: (i % 2 ? 1 : -1) * (15 + (i % 3) * 3.2), z: -26 + ((i / 2) | 0) * (zb + 10) / 13, y: 0, c: ['#c9ced6', '#22262e', '#8c1f1a', '#1d3f7a', '#e9e9e4'][(r() * 5) | 0], ry: 0 }); cars(pk, false);
      }
    } else if (set === 'city') {
      const bl = [], cs = ['#6d7078', '#5b5560', '#59656a', '#75706a', '#6e5c52']; for (const e of [-1, 1]) for (let z = -60; z < D - 44; z += 15 + r() * 9) { const w = 16 + r() * 14, h = 22 + r() * 74; bl.push({ x: e * (25 + w / 2 + r() * 3), y: h / 2, z, sx: w, sy: h, sz: 13 + r() * 5, c: cs[(r() * 5) | 0] }); if (r() < 0.8) { const t = ['魔球', '夜蹴', '麺', '曲線', '王冠', '深夜食堂', '銭湯', '電脳', '蹴球酒場'][(r() * 9) | 0], c = ['#ff3d7f', '#3dd6ff', '#ffc53d', '#8affc1', '#ff7a1a'][(r() * 5) | 0], hh = 3 + t.length * 2.6; neon(t, c, e * 23.4, 8 + r() * 10 + hh / 2, z - 4, 3, hh, Math.PI); glow(e * 23, 9 + hh / 2, z - 4.4, 13, c, 0.28); } }
      for (let i = 0; i < 26; i++) { const w = 26 + r() * 20, h = 60 + r() * 130, a = -1.1 + i / 25 * 2.2; bl.push({ x: Math.sin(a) * (120 + r() * 60), y: h / 2, z: D + 30 + Math.cos(a) * (70 + r() * 80), sx: w, sy: h, sz: w, c: cs[(r() * 5) | 0] }); } inst(new T3.BoxGeometry(1, 1, 1), buildMat(), bl);
      stand([-37, D - 44], [-37, D + 4], [-48, D - 44], [-48, D + 4], 0.8, 8, 12, th, people); stand([37, D - 44], [37, D + 4], [48, D - 44], [48, D + 4], 0.8, 8, 12, th, people); stand([-30, D + 13], [30, D + 13], [-30, D + 26], [30, D + 26], 0.8, 10, 14, th, people, true); ads(D, 35.5, D - 46);
      const lm = []; for (let z = -20; z < D - 50; z += 22) for (const e of [-1, 1]) lm.push([e * 20.5, z]); inst(new T3.CylinderGeometry(0.09, 0.13, 1, 8), phong('#3a4356'), lm.map(([x, z]) => ({ x, y: 4.2, z, sy: 8.4 }))); for (const [x, z] of lm) { glow(x, 8.3, z, 8, '#ffcf8a', 0.8); }
      const ln = []; for (let z = -34; z < D - 72; z += 9) ln.push({ x: 0, y: 0.005, z, sx: 0.25, sz: 4, c: '#f0d060' }); for (const e of [-1, 1]) ln.push({ x: e * 12.5, y: 0.005, z: D / 2 - 55, sx: 0.2, sz: D - 40, c: '#e8ecf2' }); inst(new T3.BoxGeometry(1, 0.01, 1), new T3.MeshLambertMaterial({ color: 0xffffff }), ln);
      const cl = []; for (let i = 0; i < 18; i++) { const e = i % 2 ? 1 : -1; cl.push({ x: e * 16.5, y: 0, z: -40 + ((i / 2) | 0) * (D - 40) / 9 + r() * 6, ry: e > 0 ? 0 : Math.PI, c: ['#d9dde4', '#23272f', '#b32a20', '#2752a8', '#e8b11c'][(r() * 5) | 0], v: e * 13, lo: -50, hi: D - 76 }); } cars(cl, true);
    } else if (set === 'sky') {
      const g = new T3.CylinderGeometry(1, 0.35, 1, 40, 8, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); const a = Math.atan2(p.getZ(i), p.getX(i)), k = y > 0.49 ? 1 : 1 + 0.16 * Math.sin(a * 9 + y * 14) + 0.1 * Math.sin(a * 23 - y * 31); const sq = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 8) + Math.pow(Math.abs(Math.sin(a)), 8), 1 / 8); p.setX(i, p.getX(i) * k * sq); p.setZ(i, p.getZ(i) * k * sq); } g.computeVertexNormals();
      const rock = new T3.Mesh(g, new T3.MeshPhongMaterial({ color: col('#8b6d4e'), side: T3.DoubleSide, flatShading: true, shininess: 4 })); rock.scale.set(hw + 0.4, 46, (z1 - z0) / 2 + 0.4); rock.position.set(0, -23.1, (z0 + z1) / 2); stage.add(rock);
      const sea = new T3.Mesh(new T3.PlaneGeometry(6000, 6000), new T3.ShaderMaterial({ uniforms: { t: U.t, c: { value: col('#fff1dc') }, e: { value: col('#e8a878') }, f: { value: col(th.fog) } }, vertexShader: 'varying vec2 w;varying float z;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xz;vec4 m=viewMatrix*q;z=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 w;varying float z;uniform float t;uniform vec3 c,e,f;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}float b(vec2 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=k*n(p);p=p*2.1+7.;k*=.5;}return s;}
        void main(){vec2 p=w*.012+vec2(t*.01,0.);float a=b(p),d=b(p+vec2(.0,.14));vec3 q=mix(e,c,clamp(.5+(a-d)*4.+(a-.5)*.9,0.,1.));q=mix(q,f,1.-exp(-z*.0011));gl_FragColor=vec4(q,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
        }` })); sea.rotation.x = -Math.PI / 2; sea.position.y = -52; stage.add(sea);
      const pf = []; for (let i = 0; i < 60; i++) { const a = r() * TAU, q = 90 + r() * 700; pf.push([Math.cos(a) * q, -34 + r() * 22, D / 2 + Math.sin(a) * q, 60 + r() * 110]); } const pm = new T3.SpriteMaterial({ map: puffTex, color: col('#fff0dc'), transparent: true, depthWrite: false, opacity: 0.85, fog: true }); for (const [x, y, z, w] of pf) { const q = new T3.Sprite(pm); q.position.set(x, y, z); q.scale.set(w, w * 0.5, 1); stage.add(q); }
      const gold = phong('#e9c069', { shininess: 90, specular: 0x886633 }), marble = phong('#f3ead8', { shininess: 40 }), cc = []; for (let z = -20; z <= D + 24; z += 22) for (const e of [-1, 1]) cc.push({ x: e * 40.5, z }); const colG = lathe([[0, 1.5], [0.03, 1.5], [0.05, 1.1], [0.9, 0.92], [0.93, 1.4], [1, 1.5]], 14);
      inst(colG, marble, cc.map(c => ({ x: c.x, y: 0, z: c.z, sy: 17 })), false); inst(new T3.BoxGeometry(1, 1, 1), gold, [-1, 1].map(e => ({ x: e * 40.5, y: 17.7, z: D / 2 + 2, sx: 3.2, sy: 1.4, sz: D + 48 })));
      const arch = new T3.Mesh(new T3.TorusGeometry(27, 1.9, 14, 60, Math.PI), gold); arch.position.set(0, 0, D + 32); stage.add(arch); const arch2 = new T3.Mesh(new T3.TorusGeometry(22, 0.9, 12, 60, Math.PI), marble); arch2.position.set(0, 0, D + 31); stage.add(arch2); glow(0, 27, D + 31, 26, '#ffd98a', 0.7);
      stand([-33, D - 34], [-33, D + 6], [-39, D - 34], [-39, D + 6], 0.8, 5, 6, th, people); stand([33, D - 34], [33, D + 6], [39, D - 34], [39, D + 6], 0.8, 5, 6, th, people); ads(D, 31.5, D - 34);
    }
    crowd(people); obstacles(cfg, th);
    for (const e of [-1, 1]) { const f = new T3.Mesh(new T3.PlaneGeometry(0.5, 0.36, 5, 1), phong('#ffc53d', { side: T3.DoubleSide })); f.position.set(-e * 34 + 0.25, 1.4, D); stage.add(f); inst(new T3.CylinderGeometry(0.02, 0.02, 1, 6), phong('#fff'), [{ x: e * 34, y: 0.8, z: D, sy: 1.6 }], true); }
  }
  let carM = [];
  function cars(list, move) {
    const box = (w, h, d, y, z) => { const g = new T3.BoxGeometry(w, h, d); g.translate(0, y, z); return g; };
    const bodyG = lathe([[0, 0.98], [0.2, 1.02], [0.5, 1], [0.75, 0.92], [1, 0.02]], 4); bodyG.rotateY(Math.PI / 4);
    const b = inst(box(1.8, 0.62, 4.3, 0.62, 0), phong('#fff', { shininess: 90, specular: 0x667788 }), list), c = inst((() => { const g = new T3.CylinderGeometry(0.78, 1.18, 0.6, 4, 1); g.rotateY(Math.PI / 4); g.scale(0.98, 1, 1.25); g.translate(0, 1.2, -0.2); return g; })(), phong('#10151d', { shininess: 120, specular: 0x8899aa }), list.map(q => Object.assign({}, q, { c: null }))), h = inst(box(1.5, 0.14, 0.05, 0.68, 2.16), new T3.MeshBasicMaterial({ color: 0xfff2cf }), list.map(q => Object.assign({}, q, { c: null }))), t = inst(box(1.5, 0.12, 0.05, 0.72, -2.16), new T3.MeshBasicMaterial({ color: 0xff2a1a }), list.map(q => Object.assign({}, q, { c: null })));
    const wh = inst((() => { const g = new T3.CylinderGeometry(0.34, 0.34, 1.86, 14); g.rotateZ(Math.PI / 2); return g; })(), phong('#0c0d10'), list.flatMap(q => [-1.35, 1.35].map(o => ({ x: q.x, y: 0.34, z: q.z + o }))));
    if (move) spin.push(dt => { list.forEach((q, i) => { q.z += q.v * dt; if (q.z > q.hi) q.z = q.lo; if (q.z < q.lo) q.z = q.hi; dummyI.position.set(-q.x, 0, q.z); dummyI.rotation.set(0, q.ry, 0); dummyI.scale.set(1, 1, 1); dummyI.updateMatrix(); for (const m of [b, c, h, t]) m.setMatrixAt(i, dummyI.matrix); for (const k of [0, 1]) { dummyI.position.set(-q.x, 0.34, q.z + (k ? 1.35 : -1.35)); dummyI.updateMatrix(); wh.setMatrixAt(i * 2 + k, dummyI.matrix); } }); for (const m of [b, c, h, t, wh]) m.instanceMatrix.needsUpdate = true; });
  }
  function obstacles(cfg, th) {
    const V = (cfg.obs || []);
    V.forEach((b, i) => {
      const g = new T3.Group(); g.position.set(-b.x, 0, b.z); stage.add(g); const ob = { b, g, i, dolls: [], hit: 0 }; obst.push(ob);
      const mesh = (geo, m) => { const k = new T3.Mesh(geo, m); k.castShadow = true; k.receiveShadow = true; g.add(k); return k; };
      if (b.type === 'wall') {
        const n = Math.round(b.w / 0.52), c1 = phong('#1f5fd0', { shininess: 60, specular: 0x446688 }), c2 = phong('#ffc53d', { shininess: 50 }), bs = phong('#20242c'), tg = lathe([[0.18, 0.1], [0.5, 0.15], [0.95, 0.19], [1.32, 0.225], [1.46, 0.2], [1.53, 0.07], [1.6, 0.06]], 18);
        for (let k = 0; k < n; k++) { const d = new T3.Group(); d.position.x = (k - (n - 1) / 2) * 0.52; g.add(d); const a = (q, m, f) => { const z = new T3.Mesh(q, m); z.castShadow = true; z.receiveShadow = true; f && f(z); d.add(z); }; a(tg, k % 2 ? c2 : c1, z => { z.scale.z = 0.6; }); a(GEO.ball, k % 2 ? c2 : c1, z => { z.position.y = 1.74; z.scale.set(0.105, 0.135, 0.11); }); a(new T3.CylinderGeometry(0.2, 0.24, 0.07, 18), bs, z => { z.position.y = 0.035; }); a(new T3.CylinderGeometry(0.035, 0.035, 0.24, 10), bs, z => { z.position.y = 0.13; }); a(GEO.sleeve, k % 2 ? c2 : c1, z => { z.position.set(-0.2, 1.42, 0); z.rotation.z = Math.PI - 0.18; z.scale.set(0.9, 0.62, 0.9); }); a(GEO.sleeve, k % 2 ? c2 : c1, z => { z.position.set(0.2, 1.42, 0); z.rotation.z = Math.PI + 0.18; z.scale.set(0.9, 0.62, 0.9); }); ob.dolls.push(d); }
      } else if (b.type === 'board') {
        const t = tex(1024, 640, (x, w, h) => { x.fillStyle = '#120904'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff5a1f'; for (let i = -1; i < 12; i++) { x.beginPath(); x.moveTo(i * 100, 0); x.lineTo(i * 100 + 50, 0); x.lineTo(i * 100 - 10, 70); x.lineTo(i * 100 - 60, 70); x.fill(); x.beginPath(); x.moveTo(i * 100, h - 70); x.lineTo(i * 100 + 50, h - 70); x.lineTo(i * 100 - 10, h); x.lineTo(i * 100 - 60, h); x.fill(); } x.textAlign = 'center'; x.fillStyle = '#ffc53d'; x.font = `230px ${DISP}`; x.fillText('曲げろ', w / 2, 400); });
        const f = mesh(new T3.BoxGeometry(b.w, b.h - 0.6, b.d * 0.6), phong('#2a303c', { shininess: 40 })); f.position.y = b.h / 2 + 0.3; const s = new T3.Mesh(new T3.PlaneGeometry(b.w - 0.4, b.h - 1), new T3.MeshBasicMaterial({ map: t, fog: false })); s.rotation.y = Math.PI; s.position.set(0, b.h / 2 + 0.3, -b.d * 0.31); s.userData.own = t; g.add(s);
        for (const e of [-1, 1]) { const w = mesh(new T3.CylinderGeometry(0.32, 0.32, b.d, 16), phong('#15181e')); w.rotation.x = Math.PI / 2; w.position.set(e * (b.w / 2 - 0.8), 0.32, 0); ob.dolls.push(w); }
        const rail = new T3.Mesh(new T3.BoxGeometry(b.w + b.amp * 2 + 1, 0.05, 0.3), phong('#8c96a5')); rail.position.set(-b.x, 0.03, b.z); stage.add(rail);
      } else if (b.type === 'container') {
        const rib = tex(512, 128, (x, w, h) => { for (let i = 0; i < 32; i++) { const g2 = x.createLinearGradient(i * 16, 0, i * 16 + 16, 0); g2.addColorStop(0, '#fff'); g2.addColorStop(0.45, '#d8d8d8'); g2.addColorStop(0.55, '#8d8d8d'); g2.addColorStop(1, '#efefef'); x.fillStyle = g2; x.fillRect(i * 16, 0, 16, h); } x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 0, w, 6); x.fillRect(0, h - 6, w, 6); x.fillStyle = 'rgba(255,255,255,.92)'; x.font = `44px ${ANT}`; x.fillText('LCK CARGO', 40, 82); }); let k = 0;
        for (let j = 0; j < 3; j++) for (let e = 0; e < 2; e++) { const m = mesh(new T3.BoxGeometry(b.w / 2 - 0.06, b.h / 3 - 0.05, b.d), new T3.MeshPhongMaterial({ map: rib, color: col(['#c4392b', '#2166a8', '#e09a1c', '#2c8557', '#d8662a', '#6d4aa0'][k++]), shininess: 25 })); m.position.set((e - 0.5) * b.w / 2, (j + 0.5) * b.h / 3, 0); m.userData.own = rib; }
      } else if (b.type === 'tower') {
        const m = mesh(new T3.BoxGeometry(b.w, b.h, b.d), buildMat('#4a5674')); m.position.y = b.h / 2; const q = tex(256, 768, (x, w, h) => { x.fillStyle = '#0a0610'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ff3d7f'; x.lineWidth = 12; x.strokeRect(14, 14, w - 28, h - 28); x.shadowColor = '#ff3d7f'; x.shadowBlur = 30; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `190px ${DISP}`;[...'曲がれ'].forEach((c, k) => { x.fillText(c, w / 2, 150 + k * 232); x.fillText(c, w / 2, 150 + k * 232); }); });
        const s = new T3.Mesh(new T3.PlaneGeometry(8, 24), new T3.MeshBasicMaterial({ map: q, fog: false })); s.rotation.y = Math.PI; s.position.set(0, 24, -b.d / 2 - 0.2); s.userData.own = q; g.add(s); glow(b.x, 24, b.z - b.d / 2 - 1, 40, '#ff3d7f', 0.25); glow(b.x, b.h + 1, b.z, 10, '#ff2a1a', 0.9);
      } else if (b.type === 'pillar') {
        const pr = [[0, 0.5], [0.035, 0.5], [0.05, 0.44], [0.9, 0.38], [0.93, 0.47], [1, 0.5]]; const q = lathe(pr, 48), p = q.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); if (y > 0.049 && y < 0.91) { const a = Math.atan2(p.getZ(k), p.getX(k)), f = 1 - 0.05 * (0.5 + 0.5 * Math.cos(a * 24)); p.setX(k, p.getX(k) * f); p.setZ(k, p.getZ(k) * f); } } q.computeVertexNormals();
        const m = mesh(q, phong('#f1e6cf', { shininess: 35 })); m.scale.set(b.w, b.h, b.d); for (const y of [0.05, 0.3, 0.6, 0.9]) { const e = mesh(new T3.TorusGeometry(0.44 - y * 0.05, 0.02, 10, 48), phong('#e9b84e', { shininess: 100, specular: 0x997733 })); e.rotation.x = Math.PI / 2; e.scale.set(b.w, b.d, b.w * 1.5); e.position.y = b.h * y; }
      }
    });
  }

  /* ---------- kicker pose (game space joints) ---------- */
  const V = (x, y, z) => ({ x, y, z }), add = (a, b) => V(a.x + b.x, a.y + b.y, a.z + b.z), mul = (a, s) => V(a.x * s, a.y * s, a.z * s), mix = (a, b, t) => V(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t)), nrm = a => { const l = Math.hypot(a.x, a.y, a.z) || 1; return mul(a, 1 / l); }, crs = (a, b) => V(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function kickerPose(k, t, R0) {
    const up = V(0, 1, 0), run = ss(0, 0.72, k), R1 = V(-0.36, 0, -0.5), R2 = V(-0.27, 0, -0.16);
    let root = k < 0.72 ? mix(R0, R1, run) : mix(R1, R2, ss(0.72, 1.0, k)); if (k > 1) root = add(R2, V(0.05 * (k - 1), 0, 0.55 * (k - 1)));
    let f = nrm(mix(nrm(add(V(0, 0, 0.2), mul(R0, -1))), V(0.15, 0, 1), ss(0.5, 0.9, k))); f = nrm(V(f.x, 0, f.z)); const r = nrm(crs(up, f));
    const idle = 1 - ss(0, 0.1, k), ph = run * TAU * 2.6, ra = (1 - ss(0.66, 0.78, k)) * (1 - idle), sw = ss(0.72, 0.86, k), hit = ss(0.86, 1, k), fol = ss(1, 1.32, k);
    const lean = 0.26 * ra - 0.2 * sw * (1 - hit) + 0.24 * hit * (1 - fol) + 0.05 * idle, tilt = -0.2 * sw * (1 - 0.6 * fol), crouch = 0.05 * sw * (1 - fol) + 0.02 * idle;
    const pel = V(root.x, 0.93 + Math.abs(Math.sin(ph)) * 0.05 * ra - crouch + fol * 0.03 + idle * 0.006 * Math.sin(t * 1.7), root.z);
    const td = nrm(add(add(mul(up, Math.cos(lean)), mul(f, Math.sin(lean))), mul(r, tilt)));
    const twist = 0.5 * sw * (1 - hit) - 0.55 * hit * (1 - 0.5 * fol) + Math.sin(ph) * 0.18 * ra, sr = nrm(add(mul(r, Math.cos(twist)), mul(f, -Math.sin(twist))));
    const chest = add(pel, mul(td, 0.5)), q = { hip: pel, neck: add(pel, mul(td, 0.6)), head: add(add(pel, mul(td, 0.775)), mul(f, 0.025)) };
    const leg = (n, side, a, bend, out) => { const h = add(pel, add(mul(r, side * 0.095), V(0, -0.04, 0))), d1 = nrm(add(add(mul(f, Math.sin(a)), mul(up, -Math.cos(a))), mul(r, side * out))), kn = add(h, mul(d1, 0.45)), b = a - bend, d2 = nrm(add(add(mul(f, Math.sin(b)), mul(up, -Math.cos(b))), mul(r, side * out * 0.6))), an = add(kn, mul(d2, 0.4)); if (an.y < 0.085) an.y = 0.085; q['hp' + n] = h; q['k' + n] = kn; q['f' + n] = an; const fl = 1 - ss(0.1, 0.24, an.y), pf = side > 0 ? 0.3 + 0.6 * sw * (1 - 0.4 * fol) : 0.3, n2 = add(mul(f, Math.cos(b)), mul(up, Math.sin(b))), air = add(mul(n2, Math.cos(pf)), mul(d2, Math.sin(pf))); q['t' + n] = add(an, nrm(mix(air, add(f, mul(up, -0.1)), fl))); };
    let aL = Math.sin(ph) * 0.6 * ra, bL = Math.max(0, -Math.cos(ph)) * 1.05 * ra + 0.12, aR = -Math.sin(ph) * 0.6 * ra, bR = Math.max(0, Math.cos(ph)) * 1.05 * ra + 0.12;
    aL = lerp(aL, 0.2 - fol * 0.32, sw); bL = lerp(bL, 0.3 - 0.15 * hit, sw); aR = lerp(lerp(aR, -0.62, sw), 0.34, hit) + fol * 0.8; bR = lerp(lerp(bR, 1.3, sw), 0.14, hit) + fol * 0.12;
    leg('L', -1, aL + idle * 0.05, bL, idle * 0.2); leg('R', 1, aR - idle * 0.05, bR, idle * 0.2 + 0.18 * sw * (1 - hit));
    const arm = (n, side, a, out, bend) => { const s0 = add(chest, mul(sr, side * 0.178)), d = nrm(add(add(mul(f, Math.sin(a)), mul(up, -Math.cos(a))), mul(sr, side * out))), e = add(s0, mul(d, 0.29)), d2 = nrm(add(d, add(mul(f, bend), mul(up, bend * (0.5 + 0.35 * ra))))); q['sh' + n] = s0; q['e' + n] = e; q['h' + n] = add(e, mul(d2, 0.25)); };
    const ka = ss(0.72, 0.92, k); arm('L', -1, lerp((-Math.sin(ph) * 0.75 - 0.28) * ra, -0.5 + 1.3 * hit, ka), lerp(0.2 + idle * 0.25, 1.5 - 0.7 * fol, ka), lerp(0.4 + 0.9 * ra, 0.25, ka)); arm('R', 1, lerp((Math.sin(ph) * 0.75 - 0.28) * ra, 0.7 - 1.5 * hit, ka), lerp(0.2 + idle * 0.25, 0.55, ka), lerp(0.4 + 0.9 * ra, 0.3, ka));
    return { q, f, pel };
  }

  /* ---------- frame ---------- */
  function resize(w, h, dpr, ql) { W = w; H = h; const ch = quality !== ql; quality = ql; R.setPixelRatio(dpr); R.setSize(w, h, false); R.shadowMap.enabled = ql !== 'LOW'; sun.castShadow = ql !== 'LOW'; blades.geometry.instanceCount = ql === 'ULTRA' ? 15000 : ql === 'HIGH' ? 13000 : 7000; return ch; }
  const FW = V(0, 0, -1);
  function frame(o) {
    const { cam: c, ball: b, keeper: kp, net, kk, dt } = o; U.t.value += dt; U.cheer.value = o.cheer; for (const f of spin) f(dt);
    /* ball */
    ball.position.set(-b.p.x, b.p.y, b.p.z); if (lastBall !== b) { lastBall = b; lastSpin = b.spinAng; } { const da = clamp(b.spinAng - lastSpin, -1.2, 1.2); lastSpin = b.spinAng; if (da && b.shot) { va.set(0.5, -(b.shot.side1 || 0) * 1.4, 0.12).normalize(); ball.quaternion.premultiply(Q0.setFromAxisAngle(va, da)); } }
    /* people */
    const boss = kp.L.boss, K1 = body(boss ? 'boss' : 'keeper'); for (const k of ['keeper', 'boss']) if (bodies[k]) bodies[k].g.visible = bodies[k] === K1; K1.pose(kp.pose(), FW);
    const KB = body('kicker'); KB.g.visible = kk >= 0; let kp2 = null; if (kk >= 0) { kp2 = kickerPose(kk, U.t.value, o.R0); KB.pose(kp2.q, kp2.f); }
    const bl = (m, x, z, s, a) => { m.visible = a > 0.02; m.position.x = -x; m.position.z = z; m.scale.set(s, s, 1); m.material.opacity = a; };
    bl(blob[0], b.p.x, b.p.z, 0.36 + b.p.y * 0.12, 0.8 * clamp(1 - b.p.y / 9, 0, 1)); bl(blob[1], kp.com.x, kp.z, 1.3 * kp.s, 0.6); bl(blob[2], kp2 ? kp2.pel.x : 0, kp2 ? kp2.pel.z : 0, 1.1, kp2 ? 0.55 : 0);
    updNet(net); goal.position.x = o.shake ? Math.sin(U.t.value * 90) * o.shake * 0.03 : 0;
    /* obstacles */
    for (const ob of obst) { const x = K.obX(ob.b, o.obT); if (ob.b.amp) { for (const w of ob.dolls) w.rotation.y += (x + ob.g.position.x) * 3; ob.g.position.x = -x; } else if (ob.b.type === 'wall') { const h = o.w && o.w.wallHit === ob.i ? o.w.ev.find(e => e.type === 'block') : null, a = h ? o.w.t - h.t : -1; ob.dolls.forEach(d => { const near = h ? Math.exp(-Math.pow((-(d.position.x) + ob.b.x - h.x) / 0.45, 2)) : 0; d.rotation.x = h ? near * (Math.min(1, a * 5) * 0.75 * Math.exp(-a * 1.4) * Math.cos(a * 9 - 0.6)) : 0; }); } }
    /* camera & shadow focus */
    cam.fov = 2 * Math.atan(H / 2 / c.F) * 180 / Math.PI; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.position.set(-c.pos.x, c.pos.y, c.pos.z); cam.up.set(0, 1, 0); cam.lookAt(-c.tgt.x, c.tgt.y, c.tgt.z); cam.updateMatrixWorld(); sky.position.copy(cam.position);
    const D = cur.D, fo = b.p.z > D - 16 ? V(clamp(b.p.x, -4, 4), 0, D) : b.p.z < 3 ? V(-0.4, 0, 0) : V(b.p.x, 0, b.p.z); const d = sun.userData.d; sun.target.position.set(-fo.x, 0, fo.z); sun.position.set(-fo.x + d.x * 40, d.y * 40, fo.z + d.z * 40);
    { const n = b.p.z > D - 16 ? 8.5 : 4.2, sc = sun.shadow.camera; if (sc.right !== n) { sc.left = -n; sc.right = n; sc.top = n; sc.bottom = -n; sc.updateProjectionMatrix(); } }
    rim.position.set(-fo.x - 0.5 * 20, 12, fo.z + 20); rim.target.position.set(-fo.x, 0, fo.z);
    const near = c.pos.y < 2.6 && quality !== 'LOW'; blades.visible = near; if (near) { const fx = c.tgt.x - c.pos.x, fz = c.tgt.z - c.pos.z, l = Math.hypot(fx, fz) || 1, q = o.close ? 2.2 : 4.6; bladeMat.uniforms.off.value.set(-(c.pos.x + fx / l * q), c.pos.z + fz / l * q); }
    R.setViewport(0, 0, W, H); R.setScissorTest(false); R.clear(); R.render(scene, cam);
    /* goal camera window */
    if (o.pip) { const p = o.pip, sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; const kv = KB.g.visible, ov = obst.map(q => q.g.visible); KB.g.visible = false; obst.forEach(q => { q.g.visible = false; }); blades.visible = false; ball.visible = false; pcam.aspect = p.w / p.h; pcam.fov = 2 * Math.atan(11 / pcam.aspect / 2 / 26) * 180 / Math.PI; pcam.position.set(0, 1.5, D - 26); pcam.lookAt(0, 1.5, D); pcam.updateProjectionMatrix(); sky.position.copy(pcam.position); R.setScissorTest(true); R.setViewport(p.x, H - p.y - p.h, p.w, p.h); R.setScissor(p.x, H - p.y - p.h, p.w, p.h); R.clear(); R.render(scene, pcam); R.setScissorTest(false); R.shadowMap.autoUpdate = sh; KB.g.visible = kv; ball.visible = true; obst.forEach((q, i) => { q.g.visible = ov[i]; }); }
  }
  /* additive glow sprites, drawn in display colours exactly like canvas 'lighter' */
  const SN = 5000, sPos = new Float32Array(SN * 12), sUv = new Float32Array(SN * 8), sA = new Float32Array(SN * 4), sg = new T3.BufferGeometry(); let sn = 0, atlas = null;
  { const ix = new Uint16Array(SN * 6); for (let i = 0; i < SN; i++) ix.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6); sg.setIndex(new T3.BufferAttribute(ix, 1)); sg.setAttribute('position', new T3.BufferAttribute(sPos, 3).setUsage(T3.DynamicDrawUsage)); sg.setAttribute('uv', new T3.BufferAttribute(sUv, 2).setUsage(T3.DynamicDrawUsage)); sg.setAttribute('al', new T3.BufferAttribute(sA, 1).setUsage(T3.DynamicDrawUsage)); }
  const sm = new T3.ShaderMaterial({ uniforms: { m: { value: null } }, transparent: true, depthTest: false, depthWrite: false, blending: T3.CustomBlending, blendSrc: T3.OneMinusDstColorFactor, blendDst: T3.OneFactor, blendSrcAlpha: T3.ZeroFactor, blendDstAlpha: T3.OneFactor, vertexShader: 'attribute float al;varying vec2 u;varying float a;void main(){u=uv;a=al;gl_Position=vec4(position,1.);}', fragmentShader: 'uniform sampler2D m;varying vec2 u;varying float a;void main(){vec4 c=texture2D(m,u);gl_FragColor=vec4(c.rgb*c.a*a*.62,0.);}' });
  const sMesh = new T3.Mesh(sg, sm), sScene = new T3.Scene(); sMesh.frustumCulled = false; sScene.add(sMesh); const sCam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const tiles = [];
  function sprite(img, x, y, w, h, a) {
    if (sn >= SN || w > W * 3) return; if (img._tile == null) { img._tile = tiles.length; tiles.push(img); const c = atlas ? atlas.image : canvas(512, 512, () => { }); c.getContext('2d').drawImage(img, (img._tile % 8) * 64, (img._tile >> 3) * 64); if (!atlas) { atlas = new T3.CanvasTexture(c); atlas.premultiplyAlpha = false; atlas.generateMipmaps = false; atlas.minFilter = T3.LinearFilter; sm.uniforms.m.value = atlas; } atlas.needsUpdate = true; }
    const X0 = x / W * 2 - 1, X1 = (x + w) / W * 2 - 1, Y0 = 1 - y / H * 2, Y1b = 1 - (y + h) / H * 2, u = (img._tile % 8) / 8, v = 1 - (img._tile >> 3) / 8, e = 0.5 / 512, p = sn * 12, q = sn * 8;
    sPos.set([X0, Y0, 0, X0, Y1b, 0, X1, Y1b, 0, X1, Y0, 0], p); sUv.set([u + e, v - e, u + e, v - 0.125 + e, u + 0.125 - e, v - 0.125 + e, u + 0.125 - e, v - e], q); sA.fill(a, sn * 4, sn * 4 + 4); sn++;
  }
  function flushSprites() { if (!sn) return; sg.setDrawRange(0, sn * 6); for (const k of ['position', 'uv', 'al']) { const a = sg.attributes[k]; a.updateRange.count = sn * 4 * a.itemSize; a.needsUpdate = true; } R.setViewport(0, 0, W, H); R.render(sScene, sCam); sn = 0; }
  return { sprite, flushSprites, build, resize, frame, bodies, canvas: glcv, R, rebuild() { stageKey = ''; } };
};
