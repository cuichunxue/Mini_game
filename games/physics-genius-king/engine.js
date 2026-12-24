// ===== 3D描画エンジン（WebGL2・即時描画＋インスタンシング） =====
const G = {};
{
  const cv = document.getElementById('cv');
  const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  G.ok = !!gl; G.cv = cv;

  // --- 行列 ---
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const look = (e, t, up) => { const z = norm(sub(e, t)), x = norm(cross(up, z)), y = cross(z, x); return { x, y, z, m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]) }; };
  const persp = (f, a, n, r) => { const t = 1 / Math.tan(f / 2); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]); };
  const ortho = (s, n, f) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);

  // --- 形 ---
  const meshes = {};
  const mk = (name, P, N, I, round) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const put = (loc, arr) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0); };
    put(0, P); put(1, N);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), gl.STATIC_DRAW);
    const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    for (let i = 0; i < 5; i++) { const loc = 2 + i; gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, i < 4 ? 4 : 2, gl.FLOAT, false, 72, i * 16); gl.vertexAttribDivisor(loc, 1); }
    gl.bindVertexArray(null);
    meshes[name] = { vao, inst, n: I.length, round: round ? 1 : 0, o: [], a: [] };
  };
  // 回転体
  const lathe = (name, prof, seg) => { // prof: [r,y,nr,ny]
    const P = [], N = [], I = [];
    prof.forEach(p => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(p[0] * c, p[1], p[0] * s); N.push(p[2] * c, p[3], p[2] * s); } });
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    mk(name, P, N, I);
  };
  if (gl) {
    { // 角の丸い箱
      const P = [], N = [], I = [], F = [[0, 1, 2], [1, 2, 0], [2, 0, 1]], am = [1, .45, 0, 0, .45, 1];
      for (const [f, u, w] of F) for (const s of [-1, 1]) {
        const b = P.length / 3;
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const su = i < 3 ? -1 : 1, sw = j < 3 ? -1 : 1, p = [0, 0, 0], n = [0, 0, 0]; p[f] = s * .5; p[u] = su * .5; p[w] = sw * .5; n[f] = s; n[u] = su * am[i]; n[w] = sw * am[j]; P.push(...p); N.push(...norm(n)); }
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const a = b + i * 6 + j; s > 0 ? I.push(a, a + 6, a + 1, a + 1, a + 6, a + 7) : I.push(a, a + 1, a + 6, a + 1, a + 7, a + 6); }
      }
      mk('box', P, N, I, true);
    }
    { const p = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; p.push([Math.sin(a), Math.cos(a), Math.sin(a), Math.cos(a)]); } lathe('sph', p, 22); }
    { const b = .06; lathe('cyl', [[0, .5, 0, 1], [1 - b, .5, 0, 1], [1 - b, .5, .5, .87], [1, .5 - b, .95, .3], [1, .5 - b, 1, 0], [1, -.5 + b, 1, 0], [1, -.5 + b, .95, -.3], [1 - b, -.5, .5, -.87], [1 - b, -.5, 0, -1], [0, -.5, 0, -1]], 28); }
    lathe('cone', [[0, .5, .7, .7], [1, -.5, .7, .7], [1, -.5, 0, -1], [0, -.5, 0, -1]], 22);
    { // 輪
      const P = [], N = [], I = [], A = 30, B = 10; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const a = i / A * 6.28318, b = j / B * 6.28318, c = Math.cos(b), s = Math.sin(b); P.push(Math.cos(a) * (1 + .14 * c), Math.sin(a) * (1 + .14 * c), .14 * s); N.push(Math.cos(a) * c, Math.sin(a) * c, s); }
      for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } mk('ring', P, N, I);
    }
    { // くさび（坂）：左が高い。x,y,z それぞれ幅1
      const v = [[-.5, -.5], [.5, -.5], [-.5, .5]], P = [], N = [], I = []; const q = (a, b, c, d, n) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) N.push(...n); I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
      for (const s of [.5, -.5]) q([...v[0], s], [...v[1], s], [...v[2], s], [...v[2], s], [0, 0, Math.sign(s)]);
      q([...v[1], .5], [...v[1], -.5], [...v[2], -.5], [...v[2], .5], [.707, .707, 0]); q([...v[2], .5], [...v[2], -.5], [...v[0], -.5], [...v[0], .5], [-1, 0, 0]); q([...v[0], .5], [...v[0], -.5], [...v[1], -.5], [...v[1], .5], [0, -1, 0]);
      mk('wedge', P, N, I);
    }
  }

  // --- シェーダー ---
  const VS = `#version 300 es
  layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 a;layout(location=3) in vec4 b;layout(location=4) in vec4 c;layout(location=5) in vec4 col;layout(location=6) in vec2 mt;
  uniform mat4 vp,lp;uniform float rnd;out vec3 W,N,L;out vec4 C,S;flat out vec2 M;
  void main(){vec3 X=vec3(a.x,b.x,c.x),Y=vec3(a.y,b.y,c.y),Z=vec3(a.z,b.z,c.z);vec3 s=vec3(length(X),length(Y),length(Z));vec3 q=p;
  if(rnd>.5){float r=min(.07,.22*min(s.x,min(s.y,s.z)));q=p*(1.-2.*r/s)+n*r/s;}
  vec4 l=vec4(q,1.);W=vec3(dot(a,l),dot(b,l),dot(c,l));L=q*s;N=X*n.x/(s.x*s.x)+Y*n.y/(s.y*s.y)+Z*n.z/(s.z*s.z);C=col;M=mt;S=lp*vec4(W,1.);gl_Position=vp*vec4(W,1.);}`;
  const FS = `#version 300 es
  precision highp float;precision highp sampler2DShadow;in vec3 W,N,L;in vec4 C,S;flat in vec2 M;uniform vec3 eye,sun,skyT,skyB,sunC;uniform float T,fog,amb;uniform sampler2DShadow sm;out vec4 O;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return ns(p)*.55+ns(p*2.3)*.3+ns(p*5.1)*.15;}
  void main(){vec3 n=normalize(N),v=normalize(eye-W);vec3 c=pow(C.rgb,vec3(2.2));int m=int(M.x+.5);float gl=M.y;
  if(m==5){O=vec4(pow(c,vec3(1./2.2)),C.a);return;}
  if(m==1){float g=fb(vec2(L.x*1.1+L.z,(L.y+L.z*.6)*9.));c*=.72+.45*g;}
  if(m==2){float g=fb(W.xz*.55),k=ns(W.xz*9.);c*=.8+.3*g+.14*k;}
  if(m==6){float g=fb(L.xy*2.2+L.z*1.7);c*=.6+.7*g;n=normalize(n+.5*vec3(ns(L.xy*4.)-.5,ns(L.yz*4.)-.5,ns(L.zx*4.)-.5));}
  if(m==7){vec2 q=floor(W.xz*.5);c*=mod(q.x+q.y,2.)<.5?1.:.86;vec2 e=abs(fract(W.xz*.5)-.5);c*=max(e.x,e.y)>.485?.8:1.;}
  if(m==3){float w=T*.9;n=normalize(n+vec3(ns(W.xz*1.7+w)-.5,0,ns(W.xz*1.5-w+9.)-.5)*.34);}
  vec3 r=reflect(-v,n);float nl=dot(n,sun);
  vec3 sp=S.xyz/S.w*.5+.5;float sh=1.;if(sp.x>0.&&sp.x<1.&&sp.y>0.&&sp.y<1.&&sp.z<1.){sh=0.;float b=.0012+.0028*(1.-clamp(nl,0.,1.));for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)sh+=texture(sm,vec3(sp.xy+vec2(i,j)*.0009,sp.z-b));sh/=9.;}
  float d=max(nl,0.)*sh+max(nl*.5+.5,0.)*.12;vec3 sky=pow(skyT,vec3(2.2)),gb=pow(skyB,vec3(2.2));
  vec3 hemi=mix(c*.35+vec3(.09),sky*.42+.36,n.y*.5+.5)*amb;
  vec3 o=c*(hemi+sunC*d*1.34);float f=pow(1.-max(dot(n,v),0.),4.);
  vec3 env=mix(gb,sky,clamp(r.y*1.4+.2,0.,1.));float s=pow(max(dot(r,sun),0.),mix(18.,160.,gl))*sh;
  float rf=m==4?.62:m==3?.12+.5*f:m==8?.28+.4*f:gl*.1+f*.16;o=mix(o,env*(m==4?mix(vec3(1.),c*1.6,.7):vec3(1.)),clamp(rf,0.,.9));o+=sunC*s*(gl*1.3+(m==3?.7:0.));
  if(m==3)o+=smoothstep(.72,.86,ns(W.xz*2.6+vec2(T*.5,-T*.3)))*.09;
  float ds=length(eye-W);o=mix(o,gb,clamp((ds-fog)/(fog*1.8),0.,1.)*.94);
  o=o*(1.+o*.18)/(1.+o*.62)*1.13;O=vec4(pow(clamp(o,0.,1.),vec3(1./2.2)),C.a);}`;
  const SFS = `#version 300 es
  precision mediump float;void main(){}`;
  const BVS = `#version 300 es
  out vec2 u;void main(){u=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(u*2.-1.,.9999,1.);u=u*2.-1.;}`;
  const BFS = `#version 300 es
  precision highp float;in vec2 u;out vec4 O;uniform vec3 X,Y,Z,skyT,skyB,sun;uniform vec2 k;uniform float st,T,sf;
  float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  void main(){vec3 d=normalize(X*u.x*k.x+Y*(u.y+sf)*k.y-Z);float a=clamp(d.y*1.9+.12,0.,1.);vec3 c=mix(skyB,skyT,pow(a,.7));float s=max(dot(d,sun),0.);
  c+=vec3(1.,.9,.6)*(pow(s,350.)*.9+pow(s,14.)*.16)*(1.-st*.6);if(st>.5){vec3 q=floor(d*85.);float r=h(q);if(r>.985)c+=(r-.985)*55.*(.6+.4*sin(T*2.+r*900.))*smoothstep(.5,.1,length(fract(d*85.)-.5));}O=vec4(c,1.);}`;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
  let main, shad, back, fbo, smT; const SM = 1536;
  if (gl) {
    main = prog(VS, FS); shad = prog(VS, SFS); back = prog(BVS, BFS);
    smT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, smT); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, smT, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  // --- 即時描画API ---
  const cc = {}; const rgb = c => cc[c] || (cc[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255));
  G.mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((x, i) => Math.round((x + (B[i] - x) * t) * 255).toString(16).padStart(2, '0')).join(''); };
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; let g = ID;
  const m34 = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) o.push(a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + (c == 3 ? a[r * 4 + 3] : 0)); return o; };
  const trs = (x, y, z, sx, sy, sz, rz, ry, rx) => { // R = Ry*Rz*Rx
    const cz = Math.cos(rz), Sz = Math.sin(rz), cy = Math.cos(ry), Sy = Math.sin(ry), cx = Math.cos(rx), Sx = Math.sin(rx);
    return [cy * cz * sx, (-cy * Sz * cx + Sy * Sx) * sy, (cy * Sz * Sx + Sy * cx) * sz, x, Sz * sx, cz * cx * sy, -cz * Sx * sz, y, -Sy * cz * sx, (Sy * Sz * cx + cy * Sx) * sy, (-Sy * Sz * Sx + cy * cx) * sz, z];
  };
  const push = (mesh, m, col, mat, gloss, al) => { const c = rgb(col), k = meshes[mesh]; (al < 1 ? k.a : k.o).push(...(g === ID ? m : m34(g, m)), c[0], c[1], c[2], al, mat, gloss); };
  // put(形, x,y,z, 幅,高さ,奥行, 色, {m:材質, gl:つや, a:透明度, rz,ry,rx})  材質 0:ふつう 1:木 2:地面 3:水 4:金属 5:発光 6:岩 7:タイル 8:氷
  G.put = (mesh, x, y, z, sx, sy, sz, col, o = {}) => push(mesh, trs(x, y, z, sx, sy, sz, o.rz || 0, o.ry || 0, o.rx || 0), col, o.m || 0, o.gl ?? .35, o.a ?? 1);
  G.grp = (x, y, z, ry, rz, s, fn) => { const p = g; g = m34(g, trs(x, y, z, s, s, s, rz, ry, 0)); fn(); g = p; };
  G.beam = (a, b, r, col, o = {}) => { const d = sub(b, a), l = Math.hypot(...d); if (l < 1e-4) return; const y = norm(d), x = norm(cross(y, Math.abs(y[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), z = cross(x, y); push('cyl', [x[0] * r, y[0] * l, z[0] * r, (a[0] + b[0]) / 2, x[1] * r, y[1] * l, z[1] * r, (a[1] + b[1]) / 2, x[2] * r, y[2] * l, z[2] * r, (a[2] + b[2]) / 2], col, o.m || 0, o.gl ?? .35, o.a ?? 1); };

  // --- 文字ラベル（3D位置に追従） ---
  const lb = document.getElementById('labels'); let pool = [], used = [];
  G.label = (x, y, z, text, cls = '') => used.push([x, y, z, text, cls]);

  // --- 1フレーム描画 ---
  let vp, eye, basis, kk, shift = 0;
  G.sky = { t: '#3aa7ea', b: '#d8f1f7', stars: 0, sun: [.45, .78, .5], sc: [1, .93, .8], amb: 1, fog: 40 };
  G.render = (cam, T, draw, W, H, dpr = 1, noLabels) => {
    if (cv.width != W * dpr | 0 || cv.height != H * dpr | 0) { cv.width = W * dpr | 0; cv.height = H * dpr | 0; }
    for (const k in meshes) { meshes[k].o.length = 0; meshes[k].a.length = 0; } used = []; g = ID;
    draw();
    const asp = W / H, fv = .62, th = Math.tan(fv / 2), top = (cam.top || 0) / H, dist = Math.max(cam.w / 2 / (th * asp), cam.h / 2 / th / (1 - top)) * (cam.zoom || 1);
    const cp = Math.cos(cam.pitch), tg = [cam.x, cam.y, cam.z || 0]; eye = [tg[0] + dist * Math.sin(cam.yaw) * cp, tg[1] + dist * Math.sin(cam.pitch), tg[2] + dist * Math.cos(cam.yaw) * cp]; if (eye[1] < .4) eye[1] = .4;
    basis = look(eye, tg, [0, 1, 0]); const pj = persp(fv, asp, .3, 260); pj[9] = shift = top; vp = mul(pj, basis.m); kk = [th * asp, th];
    const sun = norm(G.sky.sun), R = Math.max(cam.w, cam.h) * .85 + 2, le = [tg[0] + sun[0] * 40, tg[1] + sun[1] * 40, tg[2] + sun[2] * 40], lp = mul(ortho(R, 5, 85), look(le, tg, [0, 1, 0]).m);
    const fl = {}; for (const k in meshes) { const m = meshes[k]; fl[k] = [m.o.length / 18, m.a.length / 18]; if (m.o.length + m.a.length) { gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.o.concat(m.a)), gl.DYNAMIC_DRAW); } }
    const go = (pr, al) => { for (const k in meshes) { const m = meshes[k], n = fl[k][al]; if (!n) continue; gl.bindVertexArray(m.vao); if (al) { gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); } off(m, al ? fl[k][0] * 72 : 0); gl.uniform1f(pr.u.rnd, m.round); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n); } };
    const off = (m, o) => { gl.bindBuffer(gl.ARRAY_BUFFER, m.inst); for (let i = 0; i < 5; i++) gl.vertexAttribPointer(2 + i, i < 4 ? 4 : 2, gl.FLOAT, false, 72, o + i * 16); };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(shad.p); gl.uniformMatrix4fv(shad.u.vp, false, lp); go(shad, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    const st = rgb(G.sky.t), sb = rgb(G.sky.b), u = main.u; gl.useProgram(main.p); gl.uniformMatrix4fv(u.vp, false, vp); gl.uniformMatrix4fv(u.lp, false, lp); gl.uniform3fv(u.eye, eye); gl.uniform3fv(u.sun, sun); gl.uniform3fv(u.skyT, st); gl.uniform3fv(u.skyB, sb); gl.uniform3fv(u.sunC, G.sky.sc); gl.uniform1f(u.T, T); gl.uniform1f(u.fog, Math.max(G.sky.fog, dist * 1.5)); gl.uniform1f(u.amb, G.sky.amb); gl.bindTexture(gl.TEXTURE_2D, smT); go(main, 0);
    gl.useProgram(back.p); const b = back.u; gl.uniform3fv(b.X, basis.x); gl.uniform3fv(b.Y, basis.y); gl.uniform3fv(b.Z, basis.z); gl.uniform3fv(b.skyT, st); gl.uniform3fv(b.skyB, sb); gl.uniform3fv(b.sun, sun); gl.uniform2fv(b.k, kk); gl.uniform1f(b.st, G.sky.stars); gl.uniform1f(b.T, T); gl.uniform1f(b.sf, shift); gl.bindVertexArray(null); gl.depthFunc(gl.LEQUAL); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(main.p); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); go(main, 1); gl.depthMask(true); gl.disable(gl.BLEND);
    if (noLabels) return;
    used.forEach((l, i) => { let d = pool[i]; if (!d) { d = document.createElement('div'); lb.append(d); pool[i] = d; } const w = vp[3] * l[0] + vp[7] * l[1] + vp[11] * l[2] + vp[15], x = (vp[0] * l[0] + vp[4] * l[1] + vp[8] * l[2] + vp[12]) / w, y = (vp[1] * l[0] + vp[5] * l[1] + vp[9] * l[2] + vp[13]) / w; if (d._t !== l[3]) { d.textContent = d._t = l[3]; } if (d._c !== l[4]) { d.className = d._c = l[4]; } d.style.display = w > 0 ? '' : 'none'; const hw = d.offsetWidth / 2 + 4; d.style.transform = `translate(${Math.max(hw, Math.min(W - hw, (x * .5 + .5) * W)).toFixed(1)}px,${((.5 - y * .5) * H).toFixed(1)}px) translate(-50%,-50%)`; });
    for (let i = used.length; i < pool.length; i++) pool[i].style.display = 'none';
  };
  // 画面座標 → z=0 の面上の点
  G.pick = (nx, ny) => { const d = [0, 1, 2].map(i => basis.x[i] * nx * kk[0] + basis.y[i] * (ny + shift) * kk[1] - basis.z[i]); const t = -eye[2] / d[2]; return [eye[0] + d[0] * t, eye[1] + d[1] * t]; };
}

// ===== 2D剛体物理（連鎖反応・発明用） =====
class World {
  constructor() { this.b = []; this.t = 0; this.hits = []; }
  ball(x, y, r, d = 1, o = {}) { const m = Math.PI * r * r * d; return this.add({ x, y, r, im: 1 / m, ii: 2 / (m * r * r), ...o }); }
  box(x, y, w, h, a = 0, d = 0, o = {}) { const m = w * h * d; return this.add({ x, y, hx: w / 2, hy: h / 2, a, im: d ? 1 / m : 0, ii: d ? 12 / (m * (w * w + h * h)) : 0, ...o }); }
  add(b) { b = { a: 0, vx: 0, vy: 0, w: 0, fr: .5, re: .15, ...b }; b.R = b.r || Math.hypot(b.hx, b.hy); this.b.push(b); return b; }
  step(dt) {
    const B = this.b, C = [];
    for (const b of B) { if (b.im) { b.vy -= 9.8 * dt; if (this.force) this.force(b, dt); } }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; if (!(a.im + a.ii) && !(b.im + b.ii)) continue; if (a.no === b || b.no === a) continue; const dx = a.x - b.x, dy = a.y - b.y, R = a.R + b.R; if (dx * dx + dy * dy > R * R) continue;
      const n = C.length; if (a.r && b.r) this.cc(a, b, C); else if (a.r) this.cb(b, a, C); else if (b.r) this.cb(a, b, C); else this.bb(a, b, C);
      if (C.length > n) this.hits.push([a, b, C[n]]);
    }
    for (const c of C) {
      const { a, b, n } = c; c.ra = [c.x - a.x, c.y - a.y]; c.rb = [c.x - b.x, c.y - b.y]; const ca = c.ra[0] * n[1] - c.ra[1] * n[0], cb = c.rb[0] * n[1] - c.rb[1] * n[0], ta = c.ra[0] * n[0] + c.ra[1] * n[1], tb = c.rb[0] * n[0] + c.rb[1] * n[1];
      c.mn = 1 / (a.im + b.im + ca * ca * a.ii + cb * cb * b.ii); c.mt = 1 / (a.im + b.im + ta * ta * a.ii + tb * tb * b.ii); const v = this.rv(c), vn = v[0] * n[0] + v[1] * n[1]; const e = Math.max(a.re, b.re);
      c.bias = Math.max(.15 / dt * Math.max(0, c.d - .004), vn < -1 ? -e * vn : 0); if (c.d > .2) c.bias = Math.min(c.bias, 4); c.jn = c.jt = 0; c.f = Math.sqrt(a.fr * b.fr);
    }
    for (let k = 0; k < 12; k++) for (const c of C) {
      const n = c.n; let v = this.rv(c), l = c.mn * (c.bias - v[0] * n[0] - v[1] * n[1]), o = c.jn; c.jn = Math.max(0, o + l); l = c.jn - o; this.im(c, n[0] * l, n[1] * l);
      v = this.rv(c); const tx = n[1], ty = -n[0]; l = -c.mt * (v[0] * tx + v[1] * ty); o = c.jt; const mx = c.f * c.jn; c.jt = Math.max(-mx, Math.min(mx, o + l)); l = c.jt - o; this.im(c, tx * l, ty * l);
    }
    for (const b of B) { if (b.im) { b.x += b.vx * dt; b.y += b.vy * dt; } if (b.ii) { b.w *= 1 - .15 * dt; b.a += b.w * dt; if (b.lim) { if (Math.abs(b.a) > b.lim) { b.a = Math.sign(b.a) * b.lim; if (b.w * b.a > 0) b.w = 0; } } } }
    this.t += dt;
  }
  rv(c) { const { a, b, ra, rb } = c; return [b.vx - b.w * rb[1] - a.vx + a.w * ra[1], b.vy + b.w * rb[0] - a.vy - a.w * ra[0]]; }
  im(c, x, y) { const { a, b, ra, rb } = c; a.vx -= x * a.im; a.vy -= y * a.im; a.w -= (ra[0] * y - ra[1] * x) * a.ii; b.vx += x * b.im; b.vy += y * b.im; b.w += (rb[0] * y - rb[1] * x) * b.ii; }
  cc(a, b, C) { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1e-6; const n = [dx / l, dy / l]; if (l < a.r + b.r) C.push({ a, b, n, x: a.x + n[0] * a.r, y: a.y + n[1] * a.r, d: a.r + b.r - l }); }
  cb(a, b, C) { // a=箱 b=円
    const c = Math.cos(a.a), s = Math.sin(a.a), dx = b.x - a.x, dy = b.y - a.y, lx = c * dx + s * dy, ly = -s * dx + c * dy; let qx = Math.max(-a.hx, Math.min(a.hx, lx)), qy = Math.max(-a.hy, Math.min(a.hy, ly)), nx, ny, d;
    if (qx === lx && qy === ly) { const px = a.hx - Math.abs(lx), py = a.hy - Math.abs(ly); if (px < py) { nx = Math.sign(lx) || 1; ny = 0; qx = nx * a.hx; d = px + b.r; } else { nx = 0; ny = Math.sign(ly) || 1; qy = ny * a.hy; d = py + b.r; } }
    else { nx = lx - qx; ny = ly - qy; const l = Math.hypot(nx, ny); if (l > b.r) return; nx /= l; ny /= l; d = b.r - l; }
    C.push({ a, b, n: [c * nx - s * ny, s * nx + c * ny], x: a.x + c * qx - s * qy, y: a.y + s * qx + c * qy, d });
  }
  bb(A, B, C) {
    const ax = b => { const c = Math.cos(b.a), s = Math.sin(b.a); return [[c, s], [-s, c]]; }, XA = ax(A), XB = ax(B), d = [B.x - A.x, B.y - A.y], dt = (p, q) => p[0] * q[0] + p[1] * q[1]; let best = -1e9, ref, inc, XR, XI, n, ri;
    const test = (R, I, Xr, Xi, sg) => { for (let i = 0; i < 2; i++) { const u = Xr[i], h = i ? R.hy : R.hx, p = I.hx * Math.abs(dt(u, Xi[0])) + I.hy * Math.abs(dt(u, Xi[1])), D = dt(d, u) * sg, s = Math.abs(D) - h - p; if (s > 0) return false; if (s > best + .002) { best = s; ref = R; inc = I; XR = Xr; XI = Xi; ri = i; const k = D < 0 ? -1 : 1; n = [u[0] * k, u[1] * k]; } } return true; };
    if (!test(A, B, XA, XB, 1) || !test(B, A, XB, XA, -1)) return;
    const d0 = dt(n, XI[0]), d1 = dt(n, XI[1]); let k = Math.abs(d0) > Math.abs(d1) ? 0 : 1, s = (k ? d1 : d0) > 0 ? -1 : 1; const hn = k ? inc.hy : inc.hx, ht = k ? inc.hx : inc.hy, N = XI[k], Tn = XI[1 - k];
    let p = [-1, 1].map(q => [inc.x + N[0] * s * hn + Tn[0] * q * ht, inc.y + N[1] * s * hn + Tn[1] * q * ht]); const t = XR[1 - ri], lim = ri ? ref.hx : ref.hy, hr = ri ? ref.hy : ref.hx, rc = [ref.x, ref.y];
    for (const q of [-1, 1]) { const f = v => q * ((v[0] - rc[0]) * t[0] + (v[1] - rc[1]) * t[1]) - lim, a = f(p[0]), b = f(p[1]); if (a > 0 && b > 0) return; if (a > 0 || b > 0) { const u = a / (a - b), m = [p[0][0] + (p[1][0] - p[0][0]) * u, p[0][1] + (p[1][1] - p[0][1]) * u]; p = a > 0 ? [m, p[1]] : [p[0], m]; } }
    const fl = ref === A ? 1 : -1; for (const v of p) { const D = (v[0] - rc[0]) * n[0] + (v[1] - rc[1]) * n[1] - hr; if (D < 0) C.push({ a: A, b: B, n: [n[0] * fl, n[1] * fl], x: v[0], y: v[1], d: -D }); }
  }
}
