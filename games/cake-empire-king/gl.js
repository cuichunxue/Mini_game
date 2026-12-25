// 前作 CAKE SHOP KING の描画エンジンに、一括描画(bake/put)と2D用の代替を足したもの。
// Tiny WebGL2 renderer: meshes, a draw list, one soft shadow map.
const GL = (() => {
  const cv = document.getElementById('gl');
  const gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) { // WebGL2が使えない端末：絵は出さず、2Dの経営画面だけで遊べるようにする
    const no = () => { }, pic = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect x="14" y="36" width="52" height="28" rx="6" fill="#f6d48f"/><path d="M12 38c0-12 56-12 56 0 0 8-8 3-12 8-5 5-9-4-14 1-5 6-9-5-14-1-6 4-16 1-16-8z" fill="#fff" stroke="#f3b6bf"/><circle cx="40" cy="24" r="9" fill="#e8283f"/></svg>');
    return { ok: false, cv, D: no, at: () => 0, cam: { e: [0, 4, 9], t: [0, 1, 0], f: .7, sh: 5 }, lite: {}, flush: no, project: () => [.5, .5, false], ray: () => [0, -1, 0], icon: () => pic, bake: () => [], put: no, mesh: () => ({}), q: 0 };
  }
  // ---- matrices (column major)
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  // at(parent, x,y,z, scale|[sx,sy,sz], ry, rx, rz)
  const at = (p, x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => {
    const [a, b, c] = Array.isArray(s) ? s : [s, s, s];
    const sy = Math.sin(ry), cy = Math.cos(ry), sx = Math.sin(rx), cx = Math.cos(rx), sz = Math.sin(rz), cz = Math.cos(rz);
    const m = new Float32Array([
      (cy * cz + sy * sx * sz) * a, cx * sz * a, (-sy * cz + cy * sx * sz) * a, 0,
      (-cy * sz + sy * sx * cz) * b, cx * cz * b, (sy * sz + cy * sx * cz) * b, 0,
      sy * cx * c, -sx * c, cy * cx * c, 0, x, y, z, 1]);
    return p ? mul(p, m) : m;
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const look = (e, t, u = [0, 1, 0]) => { const z = norm(sub(e, t)), x = norm(cross(u, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
  const persp = (f, a, n, r) => { const k = 1 / Math.tan(f / 2); return new Float32Array([k / a, 0, 0, 0, 0, k, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); };
  const ortho = (s, n, f) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);

  // ---- meshes
  const mesh = (P, N, X) => {
    const va = gl.createVertexArray(); gl.bindVertexArray(va);
    [[0, P], [1, N]].forEach(([i, d]) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0); });
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(X), gl.STATIC_DRAW);
    gl.bindVertexArray(null); return { va, n: X.length, P, N, X };
  };
  const grid = (nu, nv, f) => { // f(u,v)->[pos], normals from finite differences
    const P = [], N = [], X = [], e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = f(u, v); P.push(...p);
      const vv = Math.min(1 - 2 * e, Math.max(2 * e, v));
      const a = sub(f(u + e, vv), f(u - e, vv)), b = sub(f(u, vv + e), f(u, vv - e)); N.push(...norm(cross(b, a)));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; X.push(a, b, a + 1, a + 1, b, b + 1); }
    return mesh(P, N, X);
  };
  const lathe = (pts, nu = 28, wob = 0, k = 0) => { // pts: [r,y] bottom to top
    const n = pts.length - 1;
    const f = (u, v) => { const q = v * n, i = Math.min(n - 1, Math.floor(q)), t = q - i, a = -u * Math.PI * 2, r0 = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t; const y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t; const r = r0 * (1 + wob * Math.cos(a * k + y * 3)); return [Math.cos(a) * r, y, Math.sin(a) * r]; };
    const P = [], N = [], X = [], e = 1e-3;
    for (let i = 0; i < n; i++) for (const s of [0, 1]) for (let j = 0; j <= nu; j++) { const u = j / nu, v = (i + s) / n, vm = (i + .5) / n; P.push(...f(u, v)); const a = sub(f(u + e, vm), f(u - e, vm)), b = sub(f(u, vm + .2 / n), f(u, vm - .2 / n)); N.push(...norm(cross(b, a))); }
    for (let i = 0; i < n; i++) for (let j = 0; j < nu; j++) { const a = i * 2 * (nu + 1) + j, b = a + nu + 1; X.push(a, b, a + 1, a + 1, b, b + 1); }
    return mesh(P, N, X);
  };
  const fine = (p, k = 3) => { const o = [], G = i => p[Math.max(0, Math.min(p.length - 1, i))]; for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < k; j++) { const t = j / k, [a, b, c, d] = [G(i - 1), G(i), G(i + 1), G(i + 2)]; o.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); } o.push(p.at(-1)); return o.map(([r, y]) => [Math.max(0, r), y]); };
  const smooth = (prof, nu = 28, wob = 0, k = 0, tw = 3) => { const q = fine(prof), n = q.length - 1; const P = [], N = [], X = [];
    const f = (u, i) => { const a = -u * Math.PI * 2, r = q[i][0] * (1 + wob * Math.cos(a * k + q[i][1] * tw)); return [Math.cos(a) * r, q[i][1], Math.sin(a) * r]; };
    for (let i = 0; i <= n; i++) for (let j = 0; j <= nu; j++) { const u = j / nu; P.push(...f(u, i)); const ii = Math.max(1, Math.min(n - 1, i)), a = sub(f(u + .004, ii), f(u - .004, ii)), b = sub(f(u, Math.min(n, i + 1)), f(u, Math.max(0, i - 1))); N.push(...(q[i][0] < .001 ? [0, i ? 1 : -1, 0] : norm(cross(b, a)))); }
    for (let i = 0; i < n; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; X.push(a, b, a + 1, a + 1, b, b + 1); } return mesh(P, N, X); };
  const rbox = r => { // unit box with rounded edges
    const P = [], N = [], X = [], s = [-.5, -.5 + r * .3, -.5 + r, .5 - r, .5 - r * .3, .5], L = s.length;
    for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
      const o = P.length / 3;
      for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
        const p = [0, 0, 0]; p[ax] = .5 * sg; p[(ax + 1) % 3] = s[i]; p[(ax + 2) % 3] = s[j];
        const c = p.map(v => Math.max(-.5 + r, Math.min(.5 - r, v))), n = norm(sub(p, c)); P.push(...c.map((v, k) => v + n[k] * r)); N.push(...n);
      }
      for (let j = 0; j < L - 1; j++) for (let i = 0; i < L - 1; i++) { const a = o + j * L + i, b = a + L; sg > 0 ? X.push(a, a + 1, b, a + 1, b + 1, b) : X.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    return mesh(P, N, X);
  };
  const star = () => { const P = [], N = [], X = [], q = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .24 : .5; q.push([Math.cos(a) * r, Math.sin(a) * r]); }
    for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const a = q[i], b = q[(i + 1) % 10], t = [[0, 0, .16 * s], [a[0], a[1], .04 * s], [b[0], b[1], .04 * s]], n = norm(cross(sub(t[1], t[0]), sub(t[2], t[0]))).map(v => v * s), o = P.length / 3; t.forEach(p => { P.push(...p); N.push(...n); }); s > 0 ? X.push(o, o + 1, o + 2) : X.push(o, o + 2, o + 1); }
    q.forEach((a, i) => { const b = q[(i + 1) % 10], n = norm([b[1] - a[1], a[0] - b[0], 0]), o = P.length / 3; [[...a, .04], [...a, -.04], [...b, .04], [...b, -.04]].forEach(p => { P.push(...p); N.push(...n); }); X.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); });
    return mesh(P, N, X); };
  const arc = (r, y0, y1, n = 5) => Array.from({ length: n + 1 }, (_, i) => { const a = y0 + (y1 - y0) * i / n; return [Math.cos(a) * r, Math.sin(a) * r]; });
  const H = Math.PI / 2;
  const cylP = b => [[0, -.5], [1 - b, -.5], ...arc(b, -H, 0, 4).map(([x, y]) => [1 - b + x, -.5 + b + y]), ...arc(b, 0, H, 4).map(([x, y]) => [1 - b + x, .5 - b + y]), [0, .5]];
  const swirl = [[0, 0], [.95, 0], [1.05, .14], [1, .3], [.82, .42], [.8, .5], [.76, .62], [.55, .74], [.53, .82], [.46, .95], [.24, 1.1], [.06, 1.32], [0, 1.35]];
  const M = {
    sph: grid(26, 16, (u, v) => { const a = -u * 2 * Math.PI, b = (v - .5) * Math.PI; return [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)]; }),
    cyl: lathe(cylP(.02), 32), disc: lathe(cylP(.12), 40), cake: lathe(cylP(.05), 48),
    cone: lathe([[0, 0], [1, 0], [0, 1]], 20), box: rbox(.06), soft: rbox(.22),
    whip: smooth(swirl, 42, .1, 7, 5), berry: smooth([[0, 0], [.3, .05], [.62, .3], [.86, .7], [.92, 1], [.78, 1.24], [.4, 1.36], [0, 1.36]], 24),
    crust: lathe([[0, -.5], [.86, -.5], [1.02, .42], [1.04, .52], [.98, .54], [.92, .4], [0, .4]], 72, .025, 24),
    body: smooth([[0, 0], [.72, 0], [.92, .12], [1, .4], [.9, .8], [.66, 1.15], [.42, 1.35], [0, 1.42]], 24),
    hat: smooth([[0, 0], [.7, 0], [.72, .5], [.95, .62], [1.05, .85], [.9, 1.1], [.5, 1.22], [0, 1.24]], 24, .05, 6),
    cup: lathe([[0, -.5], [.8, -.5], [1, .5], [.96, .5], [.77, -.46], [0, -.46]], 36),
    bowl: smooth([[0, 0], [.45, 0], [.8, .25], [1, .7], [.95, .7], [.75, .28], [.4, .06], [0, .06]], 36),
    tor: grid(28, 10, (u, v) => { const a = -u * 2 * Math.PI, b = v * 2 * Math.PI; const r = 1 + .16 * Math.cos(b); return [Math.cos(a) * r, .16 * Math.sin(b), Math.sin(a) * r]; }), star: star()
  };
  for (const k in M) M[k].r = { berry: .75, cup: .8, tor: .6, star: .7, bowl: .8, whip: .3, sph: .3, soft: .4, box: .25, disc: .4, cyl: .4, body: .06, hat: .04, crust: .25, cake: .08, cone: .15 }[k];
  // ---- shaders
  const V = `#version 300 es
layout(location=0)in vec3 P;layout(location=1)in vec3 N;uniform mat4 uM,uVP,uS;out vec3 w,n,o;out vec4 sh;
void main(){vec4 q=uM*vec4(P,1.);w=q.xyz;o=P;mat3 m=mat3(uM);n=m*(N/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));sh=uS*q;gl_Position=uVP*q;}`;
  const F = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 w,n,o;in vec4 sh;out vec4 O;
uniform vec3 uC,uD,uL,uE,uK,uH;uniform vec2 uW;uniform float uA,uG,uR,uF,uB;uniform int uP;uniform sampler2DShadow uT;uniform sampler2D uX;
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 env(vec3 r){float y=r.y*.5+.5;vec3 e=mix(vec3(.55,.40,.36),vec3(.86,.88,.96),smoothstep(.25,.8,y));vec2 q=r.xz/max(r.y,.05);e+=uK*1.6*step(0.,r.y)*smoothstep(.62,.5,abs(q.x+.75))*smoothstep(.95,.8,abs(q.y-.75));e+=vec3(.8)*step(0.,r.y)*smoothstep(.3,.22,abs(q.x-1.1))*smoothstep(1.4,1.2,abs(q.y));return e;}
float sq(float a,float b,float x){return smoothstep(a-.012,a+.012,x)*(1.-smoothstep(b-.012,b+.012,x));}
void main(){vec3 N=normalize(n),c=uC;vec3 V=normalize(uE-w);if(dot(N,V)<0.)N=-N;
if(uP==1){float y=o.y;float ps=ns(o*vec3(26.,18.,26.)),big=ns(o*7.);c*=.94+.09*big-.1*smoothstep(.6,.85,ps);c=mix(c,vec3(.78,.47,.2),.55*(smoothstep(.36,.49,abs(y))+sq(-.17,-.09,y)*.6));N=normalize(N+.14*(vec3(ps,ns(o*24.+9.),big)-.5));float k=sq(-.09,.03,y);c=mix(c,uD,k);float a=atan(o.z,o.x)*11.;float b=smoothstep(.62,.72,sin(a))*sq(-.075,.015,y);c=mix(c,vec3(.92,.2,.26),b*step(abs(o.y),.45));}
else if(uP==2){float a=atan(o.z,o.x)*1.43;float r=floor(o.y*5.);vec2 g=vec2(fract(a+mod(r,2.)*.5)-.5,fract(o.y*5.)-.5);c=mix(c,vec3(1.,.86,.45),1.-smoothstep(.1,.17,length(g*vec2(1.3,.75))));}
else if(uP==3){vec2 g=floor(w.xz*1.15);c=mix(c,uD,mod(g.x+g.y,2.));vec2 k=abs(fract(w.xz*1.15)-.5);c*=1.-.1*smoothstep(.48,.496,max(k.x,k.y));}
else if(uP==4){float y=(o.y+.5)*6.;float i=floor(y);vec3 r=i<1.?vec3(.72,.55,.95):i<2.?vec3(.42,.68,.98):i<3.?vec3(.45,.86,.6):i<4.?vec3(1.,.88,.36):i<5.?vec3(1.,.65,.33):vec3(.98,.42,.5);c=r;}
else if(uP==5){c=mix(c,uD,step(.5,fract(o.x*4.)));}
else if(uP==6){float r=length(o.xz);float s=abs(sin(atan(o.z,o.x)*4.));c=mix(uD,c,smoothstep(.12,.3,r)*(1.-(1.-smoothstep(.08,.2,s))*.55*step(r,.82)));}
else if(uP==7){float r=length(o.xz);c=mix(uD,c,smoothstep(.2,.34,r));float a=atan(o.z,o.x)*3.;float d=length(vec2(fract(a)-.5,(r-.46)*5.));c=mix(c,vec3(.12,.14,.06),(1.-smoothstep(.2,.32,d)));}
else if(uP==8){float g=ns(o*vec3(2.,22.,14.)+3.);c=mix(c,uD,g*.7);}
else if(uP==10){c*=.9+.14*ns(o*9.);N=normalize(N+.1*(vec3(ns(o*8.),ns(o*8.+4.),ns(o*8.+8.))-.5));}
else if(uP==11){c=mix(c,uD,step(.62,fract((o.x+.5)*9.))*.5);}
else if(uP==9){float s=step(.5,fract(o.y*3.+atan(o.z,o.x)/6.283));c=mix(c,uD,s);}
c=pow(c,vec3(2.2));
float d=dot(N,uL);vec3 p=sh.xyz/sh.w*.5+.5;float s=0.;float b=.0016+.003*(1.-max(d,0.));
if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.&&p.z<1.){for(int i=0;i<9;i++){vec2 k=vec2(float(i%3)-1.,float(i/3)-1.)/2048.*2.2;s+=texture(uT,vec3(p.xy+k,p.z-b));}s/=9.;}else s=1.;
float l=smoothstep(-.25,1.,d)*mix(.32,1.,s);vec3 hem=mix(vec3(.50,.36,.36),uH,N.y*.5+.5);
vec3 q=c*(hem*.92+uK*l*1.02);
vec3 h=normalize(uL+V);float fr=pow(1.-max(dot(N,V),0.),4.);float sp=pow(max(dot(N,h),0.),mix(18.,190.,uR))*mix(.12,1.6,uR*uR+.05)*s;q+=uK*sp;q=mix(q,env(reflect(-V,N)),uR*(.05+.55*fr));q+=c*pow(1.-max(dot(N,V),0.),3.)*.38;
q=mix(q,c*1.35,uG);q=q/(1.+max(q-.75,0.)*.55);q=pow(q,vec3(1./2.2));if(uF>0.)q=mix(q,texture(uX,gl_FragCoord.xy/uW).rgb,uF*(.16+.6*fr));O=vec4(q*uA,uB>0.?clamp(uG*.9+min(sp,.8)*.5,0.,1.):uA);}`;
  const VS = `#version 300 es
layout(location=0)in vec3 P;uniform mat4 uM,uS;void main(){gl_Position=uS*uM*vec4(P,1.);}`, FS = `#version 300 es
precision mediump float;void main(){}`;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const QV = `#version 300 es
out vec2 t;void main(){t=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(t*2.-1.,0.,1.);}`, QH = `#version 300 es
precision highp float;in vec2 t;out vec4 O;uniform sampler2D a,b,c,d;uniform vec2 k;uniform vec4 z;float iz(vec2 p){float e=texture(d,p).r*2.-1.;return (80.1-e*79.9)/16.;}
`;
  const pAO = prog(QV, QH + `void main(){float c0=iz(t),s=0.;float an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*3.14;for(int i=0;i<8;i++){float g=an+float(i)*.785;float R=(.25+float(i)*.11)*.34*c0;vec2 f=vec2(cos(g),sin(g))*R*k;float m=.09*c0,x=clamp(iz(t+f)-c0,-m,m),y=clamp(iz(t-f)-c0,-m,m);float bad=step(m*.98,max(x,y));s+=(1.-bad)*clamp((x+y)/c0*13.-.02,0.,1.);}O=vec4(1.-s/8.);}`),
    pBL = prog(QV, QH + `void main(){vec4 s=texture(a,t)*.227;s+=(texture(a,t+k*1.385)+texture(a,t-k*1.385))*.316;s+=(texture(a,t+k*3.23)+texture(a,t-k*3.23))*.0703;O=s;}`),
    pBR = prog(QV, QH + `void main(){vec4 s=texture(a,t);O=vec4(s.rgb*s.a,1.);}`),
    pFX = prog(QV, QH + `uniform sampler2D e;void main(){vec3 q=texture(a,t).rgb;float D=1./iz(t);float co=smoothstep(z.x*1.12,z.x*2.1,D)*.9+smoothstep(z.x*.62,z.x*.35,D)*.7;q=mix(q,texture(b,t).rgb,clamp(co,0.,1.)*z.z);vec2 h=k*1.5;float ao=(texture(e,t+h).r+texture(e,t-h).r+texture(e,t+vec2(h.x,-h.y)).r+texture(e,t+vec2(-h.x,h.y)).r)*.25;q*=mix(vec3(.6,.42,.44),vec3(1.),mix(1.,ao,z.y));q+=texture(c,t).rgb*.85;float l=dot(q,vec3(.3,.59,.11));q=mix(vec3(l),q,1.1);q=q*q*(3.-2.*q)*.22+q*.78;vec2 v=t-.5;q*=1.-dot(v,v)*.26;q+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.2)))*43758.5)-.5)/255.;O=vec4(q,1.);}`);
  let T4 = null, QL = 2; const emp = gl.createVertexArray();
  const mkT = (w, h, f = gl.RGBA8, a = gl.RGBA, b = gl.UNSIGNED_BYTE, lin = 1) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, a, b, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, lin ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_MAG_FILTER, lin ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const fb = gl.createFramebuffer(); return { t, fb, w, h }; };
  const tgt = (w, h) => { const o = mkT(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); return o; };
  const setup = (W, H2) => { if (T4 && T4.W === W && T4.H === H2) return; if (T4) { for (const o of T4.all) { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.fb); } T4.rb.forEach(x => gl.deleteRenderbuffer(x)); gl.deleteFramebuffer(T4.ms); }
    gl.activeTexture(gl.TEXTURE0); const h2 = [Math.max(1, W >> 1), Math.max(1, H2 >> 1)], h4 = [Math.max(1, W >> 2), Math.max(1, H2 >> 2)]; const c = tgt(W, H2), d = mkT(W, H2, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, c.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d.t, 0);
    const x = tgt(...h2), rb = [0, 1, 2].map(() => gl.createRenderbuffer()), n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.bindRenderbuffer(gl.RENDERBUFFER, rb[2]); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, ...h2); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb[2]);
    const ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.bindRenderbuffer(gl.RENDERBUFFER, rb[0]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, W, H2); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb[0]); gl.bindRenderbuffer(gl.RENDERBUFFER, rb[1]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, W, H2); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb[1]);
    const o = { W, H: H2, ms, rb, c, d, x, ao: tgt(...h2), s1: tgt(...h2), s2: tgt(...h2), b1: tgt(...h4), b2: tgt(...h4) }; o.all = [c, d, x, o.ao, o.s1, o.s2, o.b1, o.b2]; if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) QL = 0; T4 = o; };
  const quad = (p, out, tx, k, z) => { gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.fb : null); gl.viewport(0, 0, out ? out.w : T4.W, out ? out.h : T4.H); gl.useProgram(p.p); let i = 0; for (const n in tx) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx[n].t); if (p.u[n]) gl.uniform1i(p.u[n], i); i++; } if (k && p.u.k) gl.uniform2fv(p.u.k, k); if (z && p.u.z) gl.uniform4fv(p.u.z, z); gl.bindVertexArray(emp); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const main = prog(V, F), shp = prog(VS, FS), SZ = 2048;
  const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SZ, SZ, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const col = {}; const rgb = h => col[h] || (col[h] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255));
  let list = [];
  // D(meshName, matrix, '#color', {p:pattern, d:'#second', a:alpha, g:glow, ns:no shadow})
  const D = (m, mat, c, o) => list.push([typeof m === 'string' ? M[m] : m, mat || I, rgb(c), o || {}]);
  // 動かない物をまとめて1つの形に焼く（描く回数をへらす）。もようつき(p)の物はそのまま残す
  const bake = fn => {
    const keep = list; list = []; fn(); const L = list, G = new Map(), out = []; list = keep;
    for (const [m, x, c, o] of L) { if (o.p) { out.push([m, x, c, o]); continue; } const q = { ...o, r: o.r ?? m.r ?? 0 }, k = c.join() + JSON.stringify(q); if (!G.has(k)) G.set(k, { c, q, P: [], N: [], X: [] }); const g = G.get(k), b = g.P.length / 3, s = [0, 4, 8].map(i => x[i] ** 2 + x[i + 1] ** 2 + x[i + 2] ** 2);
      for (let i = 0; i < m.P.length; i += 3) { const p = [m.P[i], m.P[i + 1], m.P[i + 2]], n = [m.N[i] / s[0], m.N[i + 1] / s[1], m.N[i + 2] / s[2]]; for (let r = 0; r < 3; r++) g.P.push(x[r] * p[0] + x[4 + r] * p[1] + x[8 + r] * p[2] + x[12 + r]); g.N.push(...norm([0, 1, 2].map(r => x[r] * n[0] + x[4 + r] * n[1] + x[8 + r] * n[2]))); }
      for (const i of m.X) g.X.push(b + i); }
    for (const g of G.values()) out.push([mesh(g.P, g.N, g.X), I, g.c, g.q]); return out;
  };
  const put = (b, mat, ov) => { for (const [m, x, c, o] of b) list.push([m, mat ? mul(mat, x) : x, c, ov ? { ...o, ...ov } : o]); };
  const cam = { e: [0, 4, 9], t: [0, 1, 0], f: .7, sh: 5 }, lite = { k: [1.12, 1, .86], h: [.6, .64, .74], d: [-.55, 1, .62] };
  let VP = I;
  const DARK = [0, 0, 0];
  const flush = (W, Hh, bg, dof = 1) => {
    const post = bg && QL > 0; if (post) setup(W, Hh);
    const a = W / Hh, f = a < 1 ? 2 * Math.atan(Math.tan(cam.f / 2) / a) : cam.f, LD = norm(lite.d), us = main.u;
    VP = mul(persp(f, a, .1, 80), look(cam.e, cam.t));
    const S = mul(ortho(cam.sh, .1, 40), look([cam.t[0] + LD[0] * 18, cam.t[1] + LD[1] * 18, cam.t[2] + LD[2] * 18], cam.t));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shp.p); gl.uniformMatrix4fv(shp.u.uS, false, S);
    let vao = null; const use = m => { if (vao !== m) gl.bindVertexArray((vao = m).va); };
    for (const [m, x, , o] of list) if (!o.ns && !(o.a < 1)) { gl.uniformMatrix4fv(shp.u.uM, false, x); use(m); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); }
    const pass = (vp, mirror) => { const u = us; gl.useProgram(main.p); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uS, false, S); gl.uniform3fv(u.uL, LD); gl.uniform3fv(u.uE, cam.e); gl.uniform3fv(u.uK, lite.k); gl.uniform3fv(u.uH, lite.h); gl.uniform2f(u.uW, W, Hh); gl.uniform1f(u.uB, post ? 1 : 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, post && !mirror ? T4.x.t : null); gl.uniform1i(u.uX, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u.uT, 0); vao = null;
      const one = ([m, x, c, o]) => { gl.uniformMatrix4fv(u.uM, false, x); gl.uniform3fv(u.uC, c); gl.uniform3fv(u.uD, o.d ? rgb(o.d) : DARK); gl.uniform1f(u.uA, o.a ?? 1); gl.uniform1f(u.uG, o.g || 0); gl.uniform1i(u.uP, o.p || 0); gl.uniform1f(u.uR, o.r ?? m.r ?? 0); gl.uniform1f(u.uF, post && QL > 1 && !mirror && o.fl || 0); use(m); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); };
      for (const d of list) if (!(d[3].a < 1) && !(mirror && (d[3].fl || d[3].nr))) one(d);
      if (mirror) return; gl.enable(gl.BLEND); post ? gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE) : gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.uniform1f(u.uB, 0); for (const d of list) if (d[3].a < 1) one(d); gl.depthMask(true); gl.disable(gl.BLEND); };
    const clr = () => { bg ? gl.clearColor(...rgb(bg), post ? 0 : 1) : gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
    if (post && QL > 1 && list.some(d => d[3].fl)) { gl.bindFramebuffer(gl.FRAMEBUFFER, T4.x.fb); gl.viewport(0, 0, T4.x.w, T4.x.h); clr(); pass(mul(VP, new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])), 1); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, post ? T4.ms : null); gl.viewport(0, 0, W, Hh); clr(); pass(VP);
    if (post) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T4.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T4.c.fb); gl.blitFramebuffer(0, 0, W, Hh, 0, 0, W, Hh, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, W, Hh, 0, 0, W, Hh, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      gl.disable(gl.DEPTH_TEST); const o = T4, foc = Math.hypot(...sub(cam.e, cam.t)), pr = 1 / Math.tan(f / 2) / 2;
      quad(pAO, o.ao, { d: o.d }, [pr / a, pr]);
      quad(pBL, o.s1, { a: o.c }, [1.6 / o.s1.w, 0]); quad(pBL, o.s2, { a: o.s1 }, [0, 1.6 / o.s1.h]); quad(pBR, o.b1, { a: o.c }); for (let i = 0; i < 2; i++) { quad(pBL, o.b2, { a: o.b1 }, [(1.3 + i) / o.b1.w, 0]); quad(pBL, o.b1, { a: o.b2 }, [0, (1.3 + i) / o.b1.h]); }
      quad(pFX, null, { a: o.c, b: o.s2, c: o.b1, d: o.d, e: o.ao }, [1 / o.ao.w, 1 / o.ao.h], [foc, .85, dof, 0]); gl.activeTexture(gl.TEXTURE0); }
    list = [];
  };
  const project = p => { const v = [0, 1, 2, 3].map(r => VP[r] * p[0] + VP[4 + r] * p[1] + VP[8 + r] * p[2] + VP[12 + r]); return [(v[0] / v[3] + 1) / 2, (1 - v[1] / v[3]) / 2, v[3] > 0]; };
  const ray = (sx, sy) => { // screen 0..1 -> direction
    const a = cv.width / cv.height, f = a < 1 ? 2 * Math.atan(Math.tan(cam.f / 2) / a) : cam.f, k = Math.tan(f / 2), z = norm(sub(cam.e, cam.t)), x = norm(cross([0, 1, 0], z)), y = cross(z, x), px = (sx * 2 - 1) * k * a, py = (1 - sy * 2) * k;
    return norm([0, 1, 2].map(i => x[i] * px + y[i] * py - z[i]));
  };
  // icon(draw, eye, target) -> transparent PNG data URL
  const icon = (draw, e = [0, 2.6, 4.2], t = [0, .4, 0], f = .55, S = 176) => { const keep = { ...cam }, w = cv.width, h = cv.height; list = []; cv.width = cv.height = S; Object.assign(cam, { e, t, f, sh: 2.4 }); draw(); flush(S, S, null); const u = cv.toDataURL(); Object.assign(cam, keep); cv.width = w; cv.height = h; return u; };
  return { ok: true, cv, D, at, cam, lite, flush, project, ray, icon, bake, put, mesh, get q() { return QL; }, set q(v) { QL = v; } };
})();
