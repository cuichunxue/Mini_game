/* DOLPHIN SURF KING — engine.js : 数学・WebGL2の土台・距離関数からのメッシュ生成 */
(function (D) {
'use strict';
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---- ベクトルと行列（列優先） ----
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
};
const M = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  chain: (...m) => m.reduce((a, b) => M.mul(a, b)),
  t: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  s: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  persp(f, as, n, r) { const t = 1 / Math.tan(f / 2); return [t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]; },
  look(e, c, up) { const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(up, z)), y = V.cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]; },
  pt: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  inv(m) { // 一般の4x4逆行列
    const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m, A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, E = b * g - c * f, F = b * h - d * f, G = c * h - d * g, H = i * o - j * n, I = i * p - k * n, J = i * q - l * n, K = j * p - k * o, L = j * q - l * o, N = k * q - l * p;
    const t = 1 / (A * N - B * L + C * K + E * J - F * I + G * H);
    return [(f * N - g * L + h * K) * t, (c * L - b * N - d * K) * t, (o * G - p * F + q * E) * t, (k * F - j * G - l * E) * t, (g * J - e * N - h * I) * t, (a * N - c * J + d * I) * t, (p * C - n * G - q * B) * t, (i * G - k * C + l * B) * t, (e * L - f * J + h * H) * t, (b * J - a * L - d * H) * t, (n * F - o * C + q * A) * t, (j * C - i * F - l * A) * t, (f * I - e * K - g * H) * t, (a * K - b * I + c * H) * t, (o * B - n * E - p * A) * t, (i * E - j * B + k * A) * t];
  },
  // 原点から -Z を d に向ける
  aim(p, d, up = [0, 1, 0]) { const z = V.norm(V.mul(d, -1)); let x = V.cross(up, z); x = V.len(x) < 1e-4 ? [1, 0, 0] : V.norm(x); const y = V.cross(z, x); return [...x, 0, ...y, 0, ...z, 0, ...p, 1]; }
};

// ---- WebGL2 ----
let gl;
function init(cv) {
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__keep });
  if (!gl) return null; D.gl = gl;
  D.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  return gl;
}
function prog(vs, fs, name) {
  const h = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n', p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t); gl.shaderSource(s, h + src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('shader ' + name + ': ' + gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  ['aP', 'aN', 'aC', 'iA', 'iB'].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link ' + name + ': ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); let unit = 0;
  gl.useProgram(p);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = { l: gl.getUniformLocation(p, a.name), t: a.type }; if (a.type === gl.SAMPLER_2D) { u[k].unit = unit; gl.uniform1i(u[k].l, unit++); } }
  return { p, u };
}
function set(P, o) {
  for (const k in o) {
    const q = P.u[k]; if (!q) continue; const v = o[k];
    switch (q.t) {
      case gl.FLOAT: v.length ? gl.uniform1fv(q.l, v) : gl.uniform1f(q.l, v); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(q.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(q.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(q.l, v); break;
      case gl.FLOAT_MAT4: gl.uniformMatrix4fv(q.l, false, v); break;
      case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + q.unit); gl.bindTexture(gl.TEXTURE_2D, v); break;
      default: gl.uniform1i(q.l, v);
    }
  }
}
function buf(data, target = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, use); return b; }
// メッシュ {p,n,c(rgba),i} をGPUへ
function upload(m) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const at = (l, d, n) => { buf(d instanceof Float32Array ? d : new Float32Array(d)); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); };
  at(0, m.p, m.dim || 3); if (m.n) at(1, m.n, 3); if (m.c) at(2, m.c, 4);
  buf(m.i instanceof Uint32Array ? m.i : new Uint32Array(m.i), gl.ELEMENT_ARRAY_BUFFER);
  gl.bindVertexArray(null); return { vao, n: m.i.length };
}
// インスタンス用の動的バッファを足す（iA:xyz+拡大, iB:向き・揺れ・色相・番号）
function instancer(m, max) {
  const g = upload(m); gl.bindVertexArray(g.vao); g.data = new Float32Array(max * 8); g.b = buf(g.data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
  for (const [l, o] of [[3, 0], [4, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); }
  gl.bindVertexArray(null); g.count = 0; g.max = max; return g;
}
function draw(g) { gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0); }
function drawInst(g) { if (!g.count) return; gl.bindBuffer(gl.ARRAY_BUFFER, g.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, g.data, 0, g.count * 8); gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.n, gl.UNSIGNED_INT, 0, g.count); }
function target(w, h, depth, ms) {
  const fmt = D.hdr ? gl.RGBA16F : gl.RGBA8, typ = D.hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, t = gl.createTexture(), f = gl.createFramebuffer(), o = { w, h, t, f };
  gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, gl.RGBA, typ, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  o.rb = [];
  const rb = (fm, at, s) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); s ? gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, fm, w, h) : gl.renderbufferStorage(gl.RENDERBUFFER, fm, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); o.rb.push(r); };
  if (depth && ms) {
    o.mf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, o.mf); rb(fmt, gl.COLOR_ATTACHMENT0, ms); rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT, ms);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.deleteFramebuffer(o.mf); o.mf = null; ms = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, f); }
  }
  if (depth && !o.mf) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); rb(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT, 0); }
  return o;
}
function freeTarget(o) { if (!o) return; gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); if (o.mf) gl.deleteFramebuffer(o.mf); o.rb.forEach(r => gl.deleteRenderbuffer(r)); }

// ---- 継ぎ目のないノイズ画像  R:雲 G,B:細かな波の傾き A:泡 ----
function noiseTex(N = 256) {
  const r = rng(9), grid = {}, val = (f, o) => { const k = f + '_' + o; return grid[k] || (grid[k] = Float32Array.from({ length: f * f }, () => r())); };
  const n2 = (x, y, f, o) => { const g = val(f, o), X = x * f, Y = y * f, xi = Math.floor(X), yi = Math.floor(Y); let a = X - xi, b = Y - yi; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (i, j) => g[((j % f + f) % f) * f + (i % f + f) % f]; return lerp(lerp(q(xi, yi), q(xi + 1, yi), a), lerp(q(xi, yi + 1), q(xi + 1, yi + 1), a), b); };
  const fb = (x, y, f, o) => { let s = 0, a = .5, t = 0; for (let i = 0; i < 6 && f <= N / 2; i++, f *= 2, a *= .5) { s += a * n2(x, y, f, o + i); t += a; } return s / t; };
  const pts = Array.from({ length: 14 * 14 }, () => [r(), r()]);
  const cell = (x, y) => { const X = x * 14, Y = y * 14, xi = Math.floor(X), yi = Math.floor(Y); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = pts[((yi + j + 14) % 14) * 14 + (xi + i + 14) % 14], d = Math.hypot(xi + i + p[0] - X, yi + j + p[1] - Y); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
  const h = new Float32Array(N * N), px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, w = fb(u, v, 8, 40); h[y * N + x] = 1 - Math.abs(w * 2 - 1); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, u = x / N, v = y / N, gx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], gy = h[(y + 1) % N * N + x] - h[(y + N - 1) % N * N + x], w = fb(u, v, 6, 60) * .1;
    px[i] = clamp((fb(u, v, 4, 0) - .5) * 1.7 + .5) * 255; px[i + 1] = clamp(gx * 2.6 + .5) * 255; px[i + 2] = clamp(gy * 2.6 + .5) * 255;
    px[i + 3] = clamp((1 - sm(0, .3, cell((u + w) % 1, (v + w) % 1))) * .62 + fb(u, v, 16, 80) * .5) * 255;
  }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return t;
}

// ---- 距離関数 → メッシュ（サーフェスネット法） ----
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function nets(f, col, lo, hi, c) {
  const nx = Math.ceil((hi[0] - lo[0]) / c) + 1, ny = Math.ceil((hi[1] - lo[1]) / c) + 1, nz = Math.ceil((hi[2] - lo[2]) / c) + 1, g = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1);
  let q = 0; for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[q++] = f(lo[0] + i * c, lo[1] + j * c, lo[2] + k * c);
  const p = [], n = [], C = [], I = [], X = 1, Y = nx, Z = nx * ny, off = [0, X, Y, X + Y, Z, X + Z, Y + Z, X + Y + Z], ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = c * .5;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const b = i + j * Y + k * Z; let m = 0; for (let w = 0; w < 8; w++) if (g[b + off[w]] < 0) m |= 1 << w; if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, t = 0;
    for (const [a, d] of ed) { const u = g[b + off[a]], v = g[b + off[d]]; if (u < 0 === v < 0) continue; const s = u / (u - v); x += lerp(a & 1, d & 1, s); y += lerp(a >> 1 & 1, d >> 1 & 1, s); z += lerp(a >> 2, d >> 2, s); t++; }
    x = lo[0] + (i + x / t) * c; y = lo[1] + (j + y / t) * c; z = lo[2] + (k + z / t) * c;
    const N = V.norm([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);
    id[b] = p.length / 3; p.push(x, y, z); n.push(...N); C.push(...col(x, y, z, N));
  }
  const quad = (a, b, c2, d, fl) => { a = id[a]; b = id[b]; c2 = id[c2]; d = id[d]; if (a < 0 || b < 0 || c2 < 0 || d < 0) return; fl ? I.push(a, b, c2, a, c2, d) : I.push(a, c2, b, a, d, c2); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const b = i + j * Y + k * Z, s = g[b] < 0;
    if (s !== g[b + X] < 0) quad(b, b - Y, b - Y - Z, b - Z, !s); if (s !== g[b + Y] < 0) quad(b, b - Z, b - Z - X, b - X, !s); if (s !== g[b + Z] < 0) quad(b, b - X, b - X - Y, b - Y, !s);
  }
  return { p, n, c: C, i: I };
}
function join(...ms) { const o = { p: [], n: [], c: [], i: [] }; for (const m of ms) { const b = o.p.length / 3; for (const v of m.p) o.p.push(v); for (const v of m.n) o.n.push(v); for (const v of m.c) o.c.push(v); for (const v of m.i) o.i.push(v + b); } return o; }
function xform(m, mat) { const p = [], n = [], it = M.inv(mat); for (let i = 0; i < m.p.length; i += 3) { p.push(...M.pt(mat, [m.p[i], m.p[i + 1], m.p[i + 2]])); const a = m.n[i], b = m.n[i + 1], c = m.n[i + 2]; n.push(...V.norm([it[0] * a + it[1] * b + it[2] * c, it[4] * a + it[5] * b + it[6] * c, it[8] * a + it[9] * b + it[10] * c])); } return { p, n, c: m.c, i: m.i }; }
function ball(at, r, col, k = 14) { // 楕円体
  const m = { p: [], n: [], c: [], i: [] }; r = r.length ? r : [r, r, r];
  for (let j = 0; j <= k; j++) for (let i = 0; i <= k * 2; i++) { const a = j / k * Math.PI, b = i / k * Math.PI, d = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; m.p.push(at[0] + d[0] * r[0], at[1] + d[1] * r[1], at[2] + d[2] * r[2]); m.n.push(...V.norm([d[0] / r[0], d[1] / r[1], d[2] / r[2]])); m.c.push(...col); if (j < k && i < k * 2) { const q = j * (k * 2 + 1) + i, w = q + k * 2 + 1; m.i.push(q, q + 1, w, w, q + 1, w + 1); } }
  return m;
}
function tube(pts, rad, col, k = 8) { // 点列に沿う管。rad は数値か関数(t)
  const m = { p: [], n: [], c: [], i: [] }, L = pts.length;
  for (let j = 0; j < L; j++) { const d = V.norm(V.sub(pts[Math.min(L - 1, j + 1)], pts[Math.max(0, j - 1)])); let x = V.cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d); x = V.norm(x); const y = V.cross(d, x), r = typeof rad === 'function' ? rad(j / (L - 1)) : rad, cc = typeof col === 'function' ? col(j / (L - 1)) : col;
    for (let i = 0; i <= k; i++) { const a = i / k * 6.2832, n = V.add(V.mul(x, Math.cos(a)), V.mul(y, Math.sin(a))); m.p.push(...V.add(pts[j], V.mul(n, r))); m.n.push(...n); m.c.push(...cc); if (j < L - 1 && i < k) { const q = j * (k + 1) + i, w = q + k + 1; m.i.push(q, q + 1, w, w, q + 1, w + 1); } } }
  return m;
}
Object.assign(D, { clamp, lerp, sm, damp, rng, V, M, init, prog, set, buf, upload, instancer, draw, drawInst, target, freeTarget, noiseTex, smin, nets, join, xform, ball, tube });
})(window.DSK = window.DSK || {});
