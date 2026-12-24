'use strict';
/* 小さな3Dエンジン（WebGL2・ライブラリなし）。形は G.add(...) を毎フレーム呼んで積む。 */
const G = (() => {
  const cv = document.getElementById('gl');
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return { ok: false };
  const M = {
    mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o },
    persp(f, a, n, z) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0]) },
    ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]) },
    look(e, t, u = [0, 1, 0]) {
      const n = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l) }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const z = n([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), X = n(x(u, z)), y = x(z, X);
      return new Float32Array([X[0], y[0], z[0], 0, X[1], y[1], z[1], 0, X[2], y[2], z[2], 0, -d(X, e), -d(y, e), -d(z, e), 1]);
    }
  };
  /* ---- 形 ---- */
  const lathe = (pr, seg = 44, inv = 1) => { // pr: [[r,y],...] 下から上へ
    const v = [], ix = [];
    for (let i = 0; i < pr.length - 1; i++) {
      const [r0, y0] = pr[i], [r1, y1] = pr[i + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1, nr = (y1 - y0) / l * inv, ny = -(r1 - r0) / l * inv, b = v.length / 6;
      for (let s = 0; s <= seg; s++) { const a = s / seg * 6.28318, c = Math.cos(a), q = Math.sin(a); v.push(r0 * c, y0, r0 * q, nr * c, ny, nr * q, r1 * c, y1, r1 * q, nr * c, ny, nr * q) }
      for (let s = 0; s < seg; s++) { const k = b + s * 2; ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3) }
    }
    return [v, ix];
  };
  const smooth = (f, U, V) => { const v = [], ix = []; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) v.push(...f(i / U, j / V)); for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i; ix.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1) } return [v, ix] };
  const rbox = () => {
    const v = [], ix = [], g = [-.5, -.44, .44, .5], R = .06;
    for (let f = 0; f < 6; f++) {
      const ax = f >> 1, sg = f & 1 ? 1 : -1, b = v.length / 6;
      for (const p of g) for (const q of g) { const o = [0, 0, 0]; o[ax] = sg * .5; o[(ax + 1) % 3] = p; o[(ax + 2) % 3] = q; const c = o.map(k => Math.max(-.44, Math.min(.44, k))), d = o.map((k, i) => k - c[i]), l = Math.hypot(...d); v.push(...c.map((k, i) => k + d[i] / l * R), ...d.map(k => k / l)) }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = b + i * 4 + j; ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4) }
    }
    return [v, ix];
  };
  const sph = (u, w) => smooth((a, b) => { const t = a * 6.28318, p = b * 3.14159, x = Math.sin(p) * Math.cos(t), y = Math.cos(p), z = Math.sin(p) * Math.sin(t); return [x * .5, y * .5, z * .5, x, y, z] }, u, w);
  const defs = {
    box: rbox(), sph: sph(26, 16),
    cyl: lathe([[0, -.5], [.47, -.5], [.5, -.47], [.5, .47], [.47, .5], [0, .5]]),
    cone: lathe([[0, -.5], [.48, -.5], [.5, -.47], [0, .5]]),
    tor: smooth((a, b) => { const t = a * 6.28318, p = b * 6.28318, r = .5 + .1 * Math.cos(p); return [r * Math.cos(t), .1 * Math.sin(p), r * Math.sin(t), Math.cos(p) * Math.cos(t), Math.sin(p), Math.cos(p) * Math.sin(t)] }, 30, 10),
    /* 赤血球：まん中がへこんだ円ばん */
    rbc: smooth((a, b) => { const t = a * 6.28318, p = b * 3.14159, r = Math.sin(p) * .5, h = Math.cos(p) * (.09 + .55 * r * r), n = [Math.sin(p) * Math.cos(t), Math.cos(p) * 1.6, Math.sin(p) * Math.sin(t)], l = Math.hypot(...n); return [r * Math.cos(t), h, r * Math.sin(t), ...n.map(q => q / l)] }, 26, 16),
    /* 葉・羽 */
    leaf: smooth((a, b) => { const y = b, w = Math.sin(Math.pow(b, .75) * 3.14159) * .5; return [(a - .5) * w * 1.1, y, Math.abs(a - .5) * w * .35 - .12 * b * b, (a - .5) * -.5, .1, 1] }, 6, 10),
    /* 血管の内がわ（z方向） */
    tube: smooth((a, b) => { const t = a * 6.28318, r = 1 + .035 * Math.sin(t * 5 + b * 40) + .03 * Math.sin(b * 6.28318 * 6); return [r * Math.cos(t), r * Math.sin(t), -b, -Math.cos(t), -Math.sin(t), 0] }, 36, 60)
  };
  const FL = 24, MAX = 2600, geo = {};
  const mk = ([v, ix]) => {
    const va = gl.createVertexArray(); gl.bindVertexArray(va);
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12) }
    const eb = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, eb); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, FL * 4, i * 16); gl.vertexAttribDivisor(2 + i, 1) }
    gl.bindVertexArray(null);
    return { va, ib, vb, eb, n: ix.length, a: [], t: [] };
  };
  for (const k in defs) geo[k] = mk(defs[k]);
  const lcache = new Map();
  const sh = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o) } gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const q = gl.getActiveUniform(p, i).name; u[q] = gl.getUniformLocation(p, q) } return { p, u } };
  const VH = `layout(location=0)in vec3 P;layout(location=1)in vec3 N;layout(location=2)in vec4 a;layout(location=3)in vec4 b;layout(location=4)in vec4 c;layout(location=5)in vec4 d;layout(location=6)in vec4 C;layout(location=7)in vec4 E;
uniform mat4 VP,LP;uniform vec3 eye;uniform vec2 bend;
vec3 W(){vec3 w=(mat4(a,b,c,d)*vec4(P,1)).xyz;float z=eye.z-w.z;w.xy+=bend*z*z;return w;}`;
  const main = sh(VH + `out vec3 w,n;out vec4 col,ex,lp;void main(){w=W();mat3 m=mat3(a.xyz,b.xyz,c.xyz);n=m*(N/vec3(dot(a.xyz,a.xyz),dot(b.xyz,b.xyz),dot(c.xyz,c.xyz)));col=C;ex=E;lp=LP*vec4(w+normalize(n)*.03,1);gl_Position=VP*vec4(w,1);}`,
    `in vec3 w,n;in vec4 col,ex,lp;out vec4 o;uniform vec3 eye,sun,sunC,amb,gnd,fogC;uniform vec2 fog;uniform highp sampler2DShadow sm;uniform float shOn;
void main(){vec3 N=normalize(n),V=normalize(eye-w);if(!gl_FrontFacing&&dot(N,V)<0.)N=-N;if(dot(N,V)<0.)N=normalize(N-V*dot(N,V)*1.2);
float s=1.;if(shOn>.5){vec3 q=lp.xyz/lp.w*.5+.5;if(all(greaterThan(q,vec3(0)))&&all(lessThan(q,vec3(1)))){s=0.;for(int i=0;i<4;i++)s+=texture(sm,vec3(q.xy+vec2(i&1,i>>1)*.0011-.00055,q.z-.0016))*.25;}}
float d=max(dot(N,sun),0.)*s;vec3 h=mix(gnd,amb,N.y*.5+.5);vec3 c=col.rgb*(h+sunC*d);
float sp=pow(max(dot(N,normalize(sun+V)),0.),mix(12.,90.,ex.y))*ex.y*s;float rim=pow(1.-max(dot(N,V),0.),3.);
c+=sunC*sp*.8+amb*rim*.28*(1.-ex.x);c=mix(c,col.rgb*1.05,ex.x);
float f=smoothstep(fog.x,fog.y,length(eye-w));c=mix(c,fogC,f*(1.-ex.z));
float al=col.a;if(al<.99)al=clamp(al+rim*.45*ex.y,0.,1.);o=vec4(c,al);}`);
  const dep = sh(VH + `void main(){gl_Position=VP*vec4(W(),1);}`, `out vec4 o;void main(){o=vec4(1);}`);
  const sky = sh(`out vec2 v;void main(){v=vec2((gl_VertexID&1)*4-1,(gl_VertexID>>1)*4-1);gl_Position=vec4(v,.9999,1);}`, `in vec2 v;out vec4 o;uniform vec3 A,B;uniform float st,T;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){float y=v.y*.5+.5;vec3 c=mix(B,A,smoothstep(0.,1.,y));if(st>0.){vec2 g=gl_FragCoord.xy/14.;vec2 i=floor(g);float r=h(i);vec2 q=fract(g)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.6;c+=st*step(.93,r)*smoothstep(.16,.0,length(q))*(.6+.4*sin(T*2.+r*400.));}o=vec4(c,1);}`);
  const SZ = 1024, tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SZ, SZ, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const hex = {}, rgb = c => hex[c] || (hex[c] = c.length === 4 ? [1, 2, 3].map(i => parseInt(c[i] + c[i], 16) / 255) : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255));
  const mix = (a, b, t) => { a = rgb(a); b = rgb(b); t = Math.max(0, Math.min(1, t)); return '#' + a.map((v, i) => Math.round((v + (b[i] - v) * t) * 255).toString(16).padStart(2, '0')).join('') };
  const st = []; let cur = null;
  const loc = (x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { // T*Ry*Rx*Rz*S
    const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
    return new Float32Array([(a * e + b * d * f) * sx, c * f * sx, (-b * e + a * d * f) * sx, 0, (-a * f + b * d * e) * sy, c * e * sy, (b * f + a * d * e) * sy, 0, b * c * sz, -d * sz, a * c * sz, 0, x, y, z, 1]);
  };
  const env = {}, api = {
    ok: true, gl, cv, mix, rgb, labels: [], cam: { yaw: .5, pitch: .45, dist: 13, tx: 0, ty: 1, tz: 0 }, env,
    begin(o = {}) {
      Object.assign(env, { top: '#5fb8e8', bot: '#d7f0fa', sun: [.45, .8, .4], sunC: [.72, .68, .6], amb: [.62, .68, .76], gnd: [.42, .4, .4], fog: [40, 90], st: 0, size: 8, bend: [0, 0], shadow: 1, eye: null, fov: .75 }, o);
      for (const k in geo) { geo[k].a.length = 0; geo[k].t.length = 0 } for (const g of lcache.values()) { g.a.length = 0; g.t.length = 0; g.age++ }
      api.labels.length = 0; st.length = 0; cur = null;
    },
    push(x = 0, y = 0, z = 0, o = {}) { st.push(cur); const s = o.s ?? 1, m = loc(x, y, z, o.sx ?? s, o.sy ?? s, o.sz ?? s, o.rx, o.ry, o.rz); cur = cur ? M.mul(cur, m) : m },
    pop() { cur = st.pop() },
    add(k, x, y, z, sx, sy, sz, c, o = {}) {
      let g = typeof k === 'string' ? geo[k] : k; let m = loc(x, y, z, sx, sy, sz, o.rx, o.ry, o.rz); if (cur) m = M.mul(cur, m);
      const q = rgb(c), al = o.a ?? 1; if (al <= .01) return; const L = al < .99 ? g.t : g.a; if (L.length < MAX * FL) L.push(...m, q[0], q[1], q[2], al, o.e ?? 0, o.g ?? .25, o.nf ?? 0, 0);
    },
    lathe(pr, inv = 1) { const key = pr.map(p => p.map(q => q.toFixed(2))).join() + inv; let g = lcache.get(key); if (!g) { if (lcache.size > 40) for (const [k, q] of lcache) if (q.age > 3) { gl.deleteVertexArray(q.va); gl.deleteBuffer(q.vb); gl.deleteBuffer(q.eb); gl.deleteBuffer(q.ib); lcache.delete(k) } g = mk(lathe(pr, 40, inv)); g.age = 0; lcache.set(key, g) } g.age = 0; return g },
    label(x, y, z, t, c) { if (cur) { const m = cur;[x, y, z] = [0, 1, 2].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]) } api.labels.push([x, y, z, t, c]) },
    /* 太さのある線 */
    rod(p, q, r, c, o = {}) { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || .001; api.add('cyl', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, r * 2, l, r * 2, c, { ...o, ry: Math.atan2(d[0], d[2]), rx: Math.acos(Math.max(-1, Math.min(1, d[1] / l))) }) },
    proj(x, y, z) { const m = api.vp, e = api.eye, dz = e[2] - z; x += env.bend[0] * dz * dz; y += env.bend[1] * dz * dz; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return w <= 0 ? null : [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5, .5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5, w] },
    render(T = 0, W = cv.width, H = cv.height) {
      const c = api.cam, asp = W / H, k = asp < 1.15 ? Math.min(1.75, 1.15 / asp) : 1, D = c.dist * k;
      const tg = env.eye ? env.tgt : [c.tx, c.ty, c.tz], eye = env.eye || [tg[0] + D * Math.sin(c.yaw) * Math.cos(c.pitch), tg[1] + D * Math.sin(c.pitch), tg[2] + D * Math.cos(c.yaw) * Math.cos(c.pitch)];
      const vp = M.mul(M.persp(env.fov, asp, .1, 200), M.look(eye, tg)), sl = Math.hypot(...env.sun), S = env.sun.map(v => v / sl), S0 = env.size, le = [tg[0] + S[0] * 30, tg[1] + S[1] * 30, tg[2] + S[2] * 30], lp = M.mul(M.ortho(S0, 1, 60), M.look(le, tg));
      api.vp = vp; api.eye = eye;
      const all = [...Object.values(geo), ...lcache.values()];
      for (const g of all) { g.na = g.a.length / FL; g.nt = g.t.length / FL; if (g.na + g.nt) { gl.bindBuffer(gl.ARRAY_BUFFER, g.ib); const f = new Float32Array(g.a.length + g.t.length); f.set(g.a); f.set(g.t, g.a.length); gl.bufferData(gl.ARRAY_BUFFER, f, gl.DYNAMIC_DRAW) } }
      const draw = (g, off, n) => { gl.bindVertexArray(g.va); if (off || g.off) { gl.bindBuffer(gl.ARRAY_BUFFER, g.ib); for (let i = 0; i < 6; i++) gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, FL * 4, off * FL * 4 + i * 16); g.off = off } gl.drawElementsInstanced(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0, n) };
      if (env.shadow) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(dep.p); gl.uniformMatrix4fv(dep.u.VP, false, lp); gl.uniform3fv(dep.u.eye, eye); gl.uniform2fv(dep.u.bend, env.bend); for (const g of all) if (g.na && g !== geo.tube) draw(g, 0, g.na); gl.bindFramebuffer(gl.FRAMEBUFFER, null) }
      gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
      gl.useProgram(sky.p); gl.bindVertexArray(null); gl.depthMask(false); gl.uniform3fv(sky.u.A, rgb(env.top)); gl.uniform3fv(sky.u.B, rgb(env.bot)); gl.uniform1f(sky.u.st, env.st); gl.uniform1f(sky.u.T, T); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
      const u = main.u; gl.useProgram(main.p); gl.uniformMatrix4fv(u.VP, false, vp); gl.uniformMatrix4fv(u.LP, false, lp); gl.uniform3fv(u.eye, eye); gl.uniform2fv(u.bend, env.bend); gl.uniform3fv(u.sun, S); gl.uniform3fv(u.sunC, env.sunC); gl.uniform3fv(u.amb, env.amb); gl.uniform3fv(u.gnd, env.gnd); gl.uniform3fv(u.fogC, rgb(env.fogC || env.bot)); gl.uniform2fv(u.fog, env.fog); gl.uniform1i(u.sm, 0); gl.uniform1f(u.shOn, env.shadow); gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const g of all) if (g.na) draw(g, 0, g.na);
      gl.enable(gl.BLEND); gl.depthMask(false); for (const g of all) if (g.nt) draw(g, g.na, g.nt); gl.depthMask(true); gl.disable(gl.BLEND);
    }
  };
  return api;
})();
