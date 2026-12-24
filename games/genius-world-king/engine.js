// 小さな WebGL2 エンジン：行列・図形づくり・かげ・海・空
'use strict';
const M4 = {
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  persp(f, as, n, fr) { const t = 1 / Math.tan(f / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0]); },
  ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); },
  look(e, t) {
    let z = V.nor([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = V.nor(V.cross([0, 1, 0], z)), y = V.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]);
  },
  // 位置・y回転・x回転・z回転・大きさ
  trs(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) {
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
    const S = Array.isArray(s) ? s : [s, s, s];
    return new Float32Array([
      (cy * cz + sy * sx * sz) * S[0], cx * sz * S[0], (-sy * cz + cy * sx * sz) * S[0], 0,
      (-cy * sz + sy * sx * cz) * S[1], cx * cz * S[1], (sy * sz + cy * sx * cz) * S[1], 0,
      sy * cx * S[2], -sx * S[2], cy * cx * S[2], 0, x, y, z, 1]);
  },
  pt(m, p) { return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]; }
};
const V = {
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  nor(a) { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const sst = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// 図形を組み立てる。1頂点 = 位置3 法線3 色3 ゆれ1
class Shape {
  constructor() { this.d = []; this.m = null; this.sway = 0; }
  at(...a) { this.m = M4.trs(...a); return this; }
  tri(a, b, c, col, na, nb, nc) {
    if (this.m) { a = M4.pt(this.m, a); b = M4.pt(this.m, b); c = M4.pt(this.m, c); }
    const n = V.nor(V.cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
    const sw = this.sway; this.d.push(...a, ...(na || n), ...col, sw, ...b, ...(nb || n), ...col, sw, ...c, ...(nc || n), ...col, sw);
    return this;
  }
  quad(a, b, c, d, col) { return this.tri(a, b, c, col).tri(a, c, d, col); }
  box(x, y, z, w, h, d, col) {
    if (typeof col === 'number') col = hex(col); w /= 2; h /= 2; d /= 2;
    const p = (i, j, k) => [x + i * w, y + j * h, z + k * d];
    this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), col).quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), col)
      .quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), col).quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), col)
      .quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), col).quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), col);
    return this;
  }
  cyl(x, y, z, r0, r1, h, n, col, dx = 0, dz = 0) {
    if (typeof col === 'number') col = hex(col);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, A = [Math.cos(a), Math.sin(a)], B = [Math.cos(b), Math.sin(b)];
      const p0 = [x + A[0] * r0, y, z + A[1] * r0], p1 = [x + B[0] * r0, y, z + B[1] * r0], q0 = [x + dx + A[0] * r1, y + h, z + dz + A[1] * r1], q1 = [x + dx + B[0] * r1, y + h, z + dz + B[1] * r1];
      this.quad(p1, p0, q0, q1, col);
      if (r1 > .001) this.tri([x + dx, y + h, z + dz], q1, q0, col);
    }
    return this;
  }
  sph(x, y, z, rx, ry, rz, col, n = 7, m = 5) {
    if (typeof col === 'number') col = hex(col);
    const p = (i, j) => { const a = i / n * 6.2832, b = j / m * 3.1416; return [x + Math.sin(b) * Math.cos(a) * rx, y + Math.cos(b) * ry, z + Math.sin(b) * Math.sin(a) * rz]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      if (j) this.tri(p(i, j), p(i + 1, j), p(i + 1, j + 1), col);
      if (j < m - 1) this.tri(p(i, j), p(i + 1, j + 1), p(i, j + 1), col);
    }
    return this;
  }
}

class Engine {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('webgl2');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    const H = '#version 300 es\nprecision highp float;';
    const V0 = H + `layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 c;layout(location=3) in float s;
      uniform mat4 M,VP,L;uniform float T,W;out vec3 vN,vC,vP;out vec4 vL;
      void main(){vec4 w=M*vec4(p,1.);float k=s*W*(sin(T*1.7+w.x*.5+w.z*.3)*.5+.35+.3*sin(T*4.3+w.z));w.x+=k*.35;w.y-=abs(k)*.05;
      vP=w.xyz;vN=mat3(M)*n;vC=c;vL=L*vec4(w.xyz+normalize(vN)*.05,1.);gl_Position=VP*w;}`;
    this.P = this.prog(V0, H + `in vec3 vN,vC,vP;in vec4 vL;uniform highp sampler2DShadow SH;uniform vec3 sun,sunC,amb,gnd,fog,eye,glow;uniform vec4 fire;uniform float sea,fogD;out vec4 o;
      float sh(){vec3 q=vL.xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;float r=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)r+=texture(SH,vec3(q.xy+vec2(i,j)*.0007,q.z-.0016));return r/9.;}
      void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float d=max(dot(n,sun),0.);vec3 c=vC*vC;
      c*=mix(1.,.62,smoothstep(.28,.02,vP.y-sea));
      vec3 l=mix(gnd,amb,n.y*.5+.5)+sunC*d*sh();float f=length(vP-fire.xyz);l+=vec3(1.5,.62,.18)*fire.w/(1.+f*f*.16);
      c=c*l+glow*vC;c=mix(c,fog*fog,1.-exp(-pow(length(vP-eye)*fogD,2.)));o=vec4(sqrt(c),1.);}`);
    this.D = this.prog(V0, H + 'in vec3 vP;out vec4 o;void main(){o=vec4(1.);}');
    this.S = this.prog(H + 'layout(location=0) in vec3 p;out vec2 u;void main(){u=p.xy;gl_Position=vec4(p.xy,.9999,1.);}',
      H + 'in vec2 u;uniform vec3 top,fog,sunC;uniform float pit;out vec4 o;void main(){float y=u.y*.5+pit;vec3 c=mix(fog,top,smoothstep(0.,.55,y));o=vec4(c,1.);}');
    this.W = this.prog(H + 'layout(location=0) in vec3 p;uniform mat4 VP;uniform float sea,T,W;out vec3 vP;void main(){vec3 q=p;q.y=sea+sin(T*1.1+p.x*.35)*.03*W+sin(T*.8+p.z*.4)*.03*W;vP=q;gl_Position=VP*vec4(q,1.);}',
      H + `in vec3 vP;uniform sampler2D HT;uniform vec3 fog,eye,sun,sunC,amb,deep,shal;uniform float T,sea,W,fogD;out vec4 o;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec2 uv=vP.xz/vec2(128.)+.5;float g=(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)?-3.:texture(HT,uv).r*15.-3.2;float d=vP.y-g;
      float a=ns(vP.xz*.7+vec2(T*.5,T*.3)),b=ns(vP.xz*1.6-vec2(T*.4,-T*.6));
      vec3 n=normalize(vec3((a-.5)*.5+(b-.5)*.35,1.,(b-.5)*.5));vec3 v=normalize(eye-vP);
      vec3 c=mix(shal,deep,smoothstep(.1,2.4,d));float fr=pow(1.-max(dot(n,v),0.),3.);
      vec3 l=amb*.8+sunC*.55;c=c*c*l;c=mix(c,fog*fog,fr*.55);c+=sunC*pow(max(dot(reflect(-sun,n),v),0.),90.)*.8;
      float fm=smoothstep(.55,.0,d+(a-.5)*.35+sin(T*1.2+d*9.)*.07);float cap=smoothstep(.72,.8,a*.55+b*.5)*.35*W*smoothstep(.8,2.,d);
      c=mix(c,vec3(.95)*l,max(fm*.75,cap));c=mix(c,fog*fog,1.-exp(-pow(length(vP-eye)*fogD,2.)));
      o=vec4(sqrt(c),clamp(smoothstep(-.02,.12,d)*mix(.62,.94,smoothstep(0.,1.8,d))+fr*.2,0.,1.));}`);
    this.R = this.prog(H + 'layout(location=0) in vec3 p;uniform mat4 VP;uniform vec3 eye;uniform float T,W;void main(){vec3 q=p;q.y=mod(p.y-T*22.,16.);float e=mod(gl_VertexID==0?0.:float(gl_VertexID),2.);q.x+=W*.12*q.y;vec3 w=vec3(mod(q.x-eye.x+15.,30.)-15.+eye.x,q.y+eye.y-13.,mod(q.z-eye.z+15.,30.)-15.+eye.z-8.);w.y+=e*.55;w.x+=e*.066*W;gl_Position=VP*vec4(w,1.);}',
      H + 'uniform float al;out vec4 o;void main(){o=vec4(.8,.9,1.,al);}');
    // かげ用テクスチャ
    this.SZ = 2048; this.st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.st);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.SZ, this.SZ);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.st, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.full = this.raw([-1, -1, 0, 3, -1, 0, -1, 3, 0]);
    const w = []; const g = (x, z, s) => w.push(x, 0, z, x, 0, z + s, x + s, 0, z + s, x, 0, z, x + s, 0, z + s, x + s, 0, z);
    for (let x = -160; x < 160; x += 10) for (let z = -160; z < 160; z += 10) g(x, z, 10); this.wm = this.raw(w);
    const r = []; for (let i = 0; i < 700; i++) { const p = [Math.random() * 30, Math.random() * 16, Math.random() * 30]; r.push(...p, ...p); } this.rm = this.raw(r);
    this.ht = gl.createTexture(); this.id = M4.trs(0, 0, 0);
  }
  prog(v, f) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u };
  }
  set(P, o) {
    const gl = this.gl; for (const k in o) {
      const u = P.u[k]; if (!u) continue; const v = o[k];
      u[1] === gl.FLOAT_MAT4 ? gl.uniformMatrix4fv(u[0], false, v) : u[1] === gl.FLOAT_VEC3 ? gl.uniform3fv(u[0], v) : u[1] === gl.FLOAT_VEC4 ? gl.uniform4fv(u[0], v) : u[1] === gl.FLOAT ? gl.uniform1f(u[0], v) : gl.uniform1i(u[0], v);
    }
  }
  raw(a) { const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); return { v, n: a.length / 3 }; }
  mesh(s) {
    const gl = this.gl, d = s.d instanceof Float32Array ? s.d : new Float32Array(s.d), v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); }); return { v, b, n: d.length / 10 };
  }
  free(m) { if (m) { this.gl.deleteVertexArray(m.v); this.gl.deleteBuffer(m.b); } }
  heights(fn) {
    const N = 256, a = new Uint8Array(N * N), gl = this.gl; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) a[j * N + i] = clamp((fn((i + .5) / N * 128 - 64, (j + .5) / N * 128 - 64) + 3.2) / 15 * 255, 0, 255);
    gl.bindTexture(gl.TEXTURE_2D, this.ht); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, N, N, 0, gl.RED, gl.UNSIGNED_BYTE, a);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  // list: [mesh, matrix, x, z, glow, noShadow]
  render(F, list) {
    const gl = this.gl, cv = this.cv, w = Math.max(1, cv.clientWidth * this.dpr | 0), h = Math.max(1, cv.clientHeight * this.dpr | 0);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const pr = M4.persp(F.fov, w / h, .5, 230), vw = M4.look(F.eye, F.tgt), VP = this.VP = M4.mul(pr, vw), s = F.sun, c = F.focus;
    const R = 24, tx = R * 2 / this.SZ, cx = Math.round(c[0] / tx) * tx, cz = Math.round(c[2] / tx) * tx;
    const L = M4.mul(M4.ortho(R, 1, 90), M4.look([cx + s[0] * 45, c[1] + s[1] * 45, cz + s[2] * 45], [cx, c[1], cz]));
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.SZ, this.SZ); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.D.p); this.set(this.D, { VP: L, L, T: F.T, W: F.W });
    for (const o of list) if (!o[5] && (o[2] === undefined || Math.abs(o[2] - c[0]) < 30 && Math.abs(o[3] - c[2]) < 32)) { this.set(this.D, { M: o[1] || this.id }); gl.bindVertexArray(o[0].v); gl.drawArrays(gl.TRIANGLES, 0, o[0].n); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.ht); gl.activeTexture(gl.TEXTURE0);
    const U = { VP, L, T: F.T, W: F.W, sun: s, sunC: F.sunC, amb: F.amb, gnd: F.gnd, fog: F.fog, eye: F.eye, sea: F.sea, fire: F.fire, fogD: F.fogD, SH: 0, HT: 1, top: F.top, deep: F.deep, shal: F.shal, pit: F.pit, al: F.rain };
    gl.useProgram(this.S.p); this.set(this.S, U); gl.depthMask(false); gl.bindVertexArray(this.full.v); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true);
    gl.useProgram(this.P.p); this.set(this.P, U);
    for (const o of list) { if (o[2] !== undefined && Math.hypot(o[2] - F.eye[0], o[3] - F.eye[2]) > 95) continue; const g = o[4] || 0; this.set(this.P, { M: o[1] || this.id, glow: [g, g, g] }); gl.bindVertexArray(o[0].v); gl.drawArrays(gl.TRIANGLES, 0, o[0].n); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.useProgram(this.W.p); this.set(this.W, U); gl.bindVertexArray(this.wm.v); gl.drawArrays(gl.TRIANGLES, 0, this.wm.n);
    if (F.rain > .01) { gl.useProgram(this.R.p); this.set(this.R, U); gl.bindVertexArray(this.rm.v); gl.drawArrays(gl.LINES, 0, this.rm.n); }
    gl.depthMask(true);
  }
  project(p) { const m = this.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; if (w <= 0) return null; const q = M4.pt(m, p); return [(q[0] / w * .5 + .5) * this.cv.clientWidth, (.5 - q[1] / w * .5) * this.cv.clientHeight]; }
}
