'use strict';
/* 肉の切断と切断肉の物理。単位は cm・g・秒。重量はすべて「実際に減った体積 × 密度」 */
const DENS = 1.05, NT = 320, NH = 224, Y0 = 15, HM = 50, DY = HM/(NH-1), DA = Math.PI*2/NT;
const RAW = .32, CK = .55; // 焼き色が内側へ届く深さ：適正に焼けた面で約6mm
const cookedDepth = c => c > .43 ? CK*Math.log((c-RAW)/.11) : 0;

class Meat {
  constructor() { this.R = new Float32Array(NT*NH); this.C = new Float32Array(NT*NH); this.F = new Float32Array(NT*NH); this.L = new Float32Array(NT*NH); this.j0 = 0; this.j1 = NH-1; this.tex = new Float32Array(NT*NH*4); this.dirty = true; }
  gen(seed, wild = 1, fat = 1) {
    const r = rng(seed), mk = (a, b) => ({ a, b, t: Float32Array.from({ length: a*b }, r) });
    const N = (g, i, j) => { const x = i/NT*g.a, y = j/NH*(g.b-1.001), x0 = x|0, y0 = y|0, s = t => t*t*(3-2*t), u = s(x-x0), v = s(y-y0), q = (a, b) => g.t[b*g.a+a%g.a]; return lerp(lerp(q(x0,y0), q(x0+1,y0), u), lerp(q(x0,y0+1), q(x0+1,y0+1), u), v) - .5; };
    const A = mk(5, 6), B = mk(13, 14), D = mk(70, 56), E = mk(6, 7), G = mk(18, 14), W = mk(7, 6), X = mk(26, 22), nl = 80, na = 15, P = Float32Array.from({ length: nl*na }, r), O = Float32Array.from({ length: nl }, r), Y = Float32Array.from({ length: 40 }, r), s2 = t => t*t*(3-2*t);
    // 薄切り肉を積み重ねた層。層ごとに張り出し方が違い、張り出した所ほどよく焼ける
    for (let j = 0; j < NH; j++) for (let i = 0; i < NT; i++) { const t = j/(NH-1), k = j*NT+i, y = t*HM, cap = Math.sqrt(clamp(1-Math.pow(1-smooth(0, .07, t), 2)));
      const v1 = y/1.9, vi = v1|0, lc = 6+y/1.15+lerp(Y[vi], Y[vi+1], s2(v1-vi))*1.5+N(W, i, j)*2.6+N(X, i, j)*1.35, li = Math.floor(lc), f = lc-li, e = 1-Math.pow(Math.abs(2*f-1), 3.2), ph = i/NT*na+O[li%nl]*na, a0 = Math.floor(ph), pr = lerp(P[(li%nl)*na+a0%na], P[(li%nl)*na+(a0+1)%na], s2(ph-a0));
      this.L[k] = lc; this.R[k] = (11.7+3.6*Math.pow(t, .9))*fat*(.72+.28*cap) + N(A, i, j)*1.4*wild + N(B, i, j)*.7*wild + e*(.12+.80*pr*pr) - .30 + N(D, i, j)*.16;
      this.C[k] = .70 + N(E, i, j)*.44 + N(G, i, j)*.26 + e*(pr-.35)*.72; this.F[k] = 0; }
    this.j0 = 0; this.j1 = NH-1;
    this.dirty = true;
  }
  volume() { let v = 0; for (let k = 0; k < this.R.length; k++) v += this.R[k]*this.R[k]; return v*.5*DA*DY; }
  snap() { return { R: this.R.slice(), C: this.C.slice(), F: this.F.slice() }; }
  load(s) { this.R.set(s.R); this.C.set(s.C); this.F.set(s.F); this.dirty = true; this.j0 = 0; this.j1 = NH-1; }
  rad(y, a, R = this.R, sm = 5) { // なめらかな半径
    const j = clamp(Math.round((y-Y0)/DY), 0, NH-1), i = Math.round(a/DA); let s = 0, n = 0;
    for (let b = -3; b <= 3; b += 3) { const jj = clamp(j+b, 0, NH-1); for (let c = -sm; c <= sm; c++) { s += R[jj*NT + ((i+c)%NT+NT)%NT]; n++; } } return s/n;
  }
  heat(dt) { for (let k = 0; k < this.C.length; k++) { this.C[k] = Math.min(2, this.C[k] + dt*(.0125*(1.25-.35*Math.min(this.C[k], 1.6))+.035*Math.max(0, .72-this.C[k]))); this.F[k] = Math.max(0, this.F[k]-dt*.035); } this.dirty = true; this.j0 = 0; this.j1 = NH-1; }
  upload(f) { if (!this.dirty) return; const t = this.tex, a = this.j0, b = this.j1; for (let k = a*NT, q = k*4; k < (b+1)*NT; k++, q += 4) { t[q] = this.R[k]; t[q+1] = this.C[k]; t[q+2] = this.F[k]; t[q+3] = this.L[k]; } f.set(t, a, b); this.dirty = false; this.j0 = NH; this.j1 = -1; }
}

const depthAt = (u, ks) => ks*(.15 + 1.25*Math.pow(1-clamp(u), 1.3)); // 中心ほど深い

class Stroke {
  constructor(meat, ks, rib) { this.m = meat; this.ks = ks; this.before = meat.snap(); this.R0 = this.before.R; this.rib = rib; this.d = 0; this.len = 0; this.vol = 0; this.ck = 0; this.rec = []; this.t = 0; this.last = null; this.rotA = 0; this.seg = []; this.pieces = [{ len: 0 }]; this.acc = { l: 0, v: 0, c: 0, w: 0 }; this.dir = null; this.turn = 0; }
  get grams() { return this.vol*DENS; }
  /* 包丁の位置(y, 世界角al, 肉の回転rot)まで切り進める */
  to(y, al, u, rot, t) {
    const n = { y, al, u, rot, t }; const p = this.last; this.last = n; if (!p) return 0;
    const r = 13, ds = Math.hypot(n.y-p.y, r*((n.al-n.rot)-(p.al-p.rot))), k = Math.min(200, Math.ceil(ds/.25)); let dv = 0;
    for (let i = 1; i <= k; i++) { const f = i/k; dv += this.step([lerp(p.y, n.y, f), lerp(p.al, n.al, f), lerp(p.u, n.u, f), lerp(p.rot, n.rot, f), lerp(p.t, n.t, f), ds/k]); }
    return dv;
  }
  gap() { this.last = null; }
  step(s) {
    this.rec.push(s); const [y, al, u, rot, t, ds] = s, m = this.m, ks = this.ks;
    this.d += (depthAt(u, ks)-this.d)*(1-Math.exp(-ds/1.3));
    const am = al-rot, d = this.d*(1+(this.blunt || 0)*.55*Math.sin(this.len*2.1)*Math.sin(this.len*.9+1)), Rr = m.rad(y, am, this.R0), D = Math.max(3, Rr-d), bh = 1.7*Math.sqrt(ks), half = Math.min(8.5*Math.sqrt(ks), 2*Math.sqrt(2*Rr*d)+1.5);
    const jc = (y-Y0)/DY, dj = Math.ceil(bh/DY), da = Math.min(1.05, Math.atan(half/D)), ic = am/DA, di = Math.ceil(da/DA); let dv = 0, ck = 0, q0 = 9, q1 = -9; this.D = D; this.y = y;
    m.j0 = Math.min(m.j0, Math.max(0, Math.floor(jc-dj))); m.j1 = Math.max(m.j1, Math.min(NH-1, Math.ceil(jc+dj)));
    for (let j = Math.max(0, Math.ceil(jc-dj)); j <= Math.min(NH-1, jc+dj); j++) { const e = (j-jc)*DY/bh; if (e*e > 1) continue; const lift = e*e*d;
      for (let i = Math.ceil(ic-di); i <= ic+di; i++) { const q = (i-ic)*DA; if (Math.abs(q) > da) continue; const lim = D/Math.cos(q)+lift, k = j*NT+((i%NT)+NT)%NT, R = m.R[k];
        if (R > lim) { const z = R-lim, v = .5*(R*R-lim*lim)*DA*DY, x = m.C[k]-RAW, ex = Math.exp(-z/CK); m.R[k] = lim; dv += v; if (z > .04 && e*e < .35) { if (q < q0) q0 = q; if (q > q1) q1 = q; } ck += v*(RAW + x*(1-ex)*CK/Math.max(z, 1e-4)); m.C[k] = RAW + x*ex; m.F[k] = Math.max(m.F[k], smooth(0, .25, z)); } } }
    m.dirty = true; this.vol += dv; this.ck += ck; this.len += ds; this.t = t;
    // 進行方向（肉表面上）
    const pr = this.prev; this.prev = { y, am }; if (pr) { if (y > pr.y) this.upL = (this.upL || 0)+y-pr.y; this.rotA += am-pr.am; const v = [(am-pr.am)*Rr, y-pr.y], l = Math.hypot(...v); if (l > 1e-4) { v[0] /= l; v[1] /= l; if (this.dir) { const c = v[0]*this.dir[0]+v[1]*this.dir[1]; this.bad = c < -.2 ? (this.bad||0)+ds : 0; const x = this.dir[0]*.86+v[0]*.14, z = this.dir[1]*.86+v[1]*.14, L = Math.hypot(x, z); if (L > .05) this.dir = [x/L, z/L]; } else this.dir = v; } }
    const a = this.acc; a.l += ds; a.v += dv; a.c += ck; const pc = this.pieces[this.pieces.length-1]; pc.len += ds;
    const dir = this.dir || [0,-1]; if (q1 > q0) { const m2 = Math.tan(q1)*D-Math.tan(q0)*D; this.wd = this.wd ? this.wd+(m2-this.wd)*(1-Math.exp(-ds/.8)) : m2; } const chord = this.wd || 1.2, w = Math.max(1.2, Math.abs(dir[1])*chord + Math.abs(dir[0])*2*bh*.85);
    if (this.rib) this.rib.lead(y, al, rot, Rr-d*.4, dir, w, a, this);
    if (a.l >= SEG) { const th = a.v/a.l/w; this.seg.push({ w, th, l: a.l, v: a.v }); pc.v = (pc.v||0)+a.v;
      let brk = 0; if (this.bad > .9 && pc.len > 3) { brk = 1; this.bad = 0; this.dir = null; } else if (pc.len > 45+220*th) brk = 2;
      if (this.rib) this.rib.push(th, a.v > 0 ? a.c/a.v : .5, w, brk); if (brk) this.pieces.push({ len: 0 }); this.acc = { l: 0, v: 0, c: 0, w: 0 }; if (brk) this.onTear && this.onTear(); }
    return dv;
  }
  result() {
    const S = this.seg.length > 5 ? this.seg.slice(2) : this.seg; let l = 0, m = 0; for (const s of S) { l += s.l; m += s.th*s.l; } m /= l || 1; let v = 0; for (const s of S) v += (s.th-m)**2*s.l;
    return { g: this.grams, len: this.len, long: Math.max(...this.pieces.map(p => p.len)), pieces: this.pieces.filter(p => p.len > 1).length || 1, th: m || this.d, cv: Math.sqrt(v/(l||1))/(m||1), cook: this.vol ? this.ck/this.vol : .5, rot: Math.abs(this.rotA), up: (this.upL || 0)/(this.len || 1), blunt: this.blunt || 0, t: this.t, rec: this.rec, before: this.before, ks: this.ks };
  }
}

/* 帯状の切断肉：3列×N行の位置ベース・ソフトボディ */
const SEG = 1.05, MAXR = 230, TRAY = { y: 5.6, x: 13.2, z: 8.2, cz: 21 };
class Ribbon {
  constructor(meat) { this.meat = meat; this.n = 0; const N = MAXR*9; this.p = new Float32Array(N); this.q = new Float32Array(N); this.s = new Float32Array(N); this.sn = 0; this.k = new Uint8Array(MAXR*3); this.f0 = new Float32Array(N); this.cx = 0; this.cz = TRAY.cz; this.w = []; this.th = []; this.c = []; this.L = []; this.brk = []; this.my = []; this.held = false; this.age = 0; this.still = 0; this.rot = 0; this.jit = rng(11); this.landed = 0; this.hit = 0; }
  frame(y, al, rot, R, dir) { const n = [Math.sin(al), 0, Math.cos(al)], tx = [Math.cos(al), 0, -Math.sin(al)], m = [tx[0]*dir[0], dir[1], tx[2]*dir[0]]; return { o: [n[0]*R, y, n[2]*R], n, m, e: V.cross(m, n) }; }
  lead(y, al, rot, R, dir, w, acc, st) { // 刃に付いている行
    this.rot = rot; const f = this.fr = this.frame(y, al, rot, R, dir); this.held = true;
    if (!this.n) this.row(w, f, 0); const i = this.n-1; this.w[i] = w*(.9+.2*this.j0); this.L[i] = Math.max(.05, acc.l); this.th[i] = acc.l > .2 ? acc.v/acc.l/w : (this.th[i-1] || .2); this.pin(); }
  row(w, f, brk) { if (this.n >= MAXR) return; const i = this.n++; this.j0 = this.jit(); this.w[i] = w; this.th[i] = this.th[i-1] || .2; this.c[i] = this.c[i-1] ?? .7; this.L[i] = .05; this.brk[i] = brk; this.my[i] = f.o[1]; for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) { const v = f.o[k]+f.e[k]*(c-1)*w*.5; this.p[(i*3+c)*3+k] = v; this.q[(i*3+c)*3+k] = v; } }
  pin() { const f = this.fr, i = this.n-1, w = this.w[i]; for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) { const e = (i*3+c)*3+k, v = f.o[k]+f.n[k]*(.55-(c!==1)*w*w*.012)+f.e[k]*(c-1)*w*.5; this.p[e] = v; this.q[e] = v; } }
  push(th, c, w, brk) { const i = this.n-1; if (i < 0) return; this.th[i] = th; this.c[i] = c; this.my[i] = this.fr.o[1]; // 刃から外へ剥がれる初速
    const f = this.fr; for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) this.q[(i*3+e)*3+k] -= f.n[k]*.16*(1-Math.min(.6, th)); this.row(w, f, brk ? 1 : 0); }
  release() { this.held = false; this.rel = 0; }
  step(dt) {
    if (this.frozen || !this.n) return; this.age += dt; if (!this.held) this.rel = (this.rel || 0)+dt; const calm = this.held ? 0 : smooth(.2, 1.1, this.rel); const p = this.p, q = this.q, N = this.n*3, sub = 2, h = dt/sub, base = this.meat, T = TRAY; let mv = 0, land = 0; this.f0.set(p.subarray(0, N*3));
    { let x = 0, z = 0, n = 0; for (let i = 0; i < N*3; i += 3) if (p[i+1] < 14) { x += p[i]; z += p[i+2]; n++; } if (n) { this.cx = x/n; this.cz = z/n; } }
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < N; i++) { const e = i*3, row = (i/3)|0; if (this.held && row === this.n-1) continue; const dmp = this.k[i] ? (this.k[i]--, .90-calm*.35) : .994;
        const vx = (p[e]-q[e])*dmp, vy = (p[e+1]-q[e+1])*dmp, vz = (p[e+2]-q[e+2])*dmp; q[e] = p[e]; q[e+1] = p[e+1]; q[e+2] = p[e+2];
        let ax = 0, az = 0; if (p[e+1] < 34) { const k = p[e+1] < 14 ? 60 : 22; ax = (clamp(p[e], -T.x+2, T.x-2)-p[e])*k; az = (clamp(p[e+2], T.cz-T.z+2, T.cz+T.z-1)-p[e+2])*k; }
        if (this.k[i] && p[e+1] > 7.2) { const u = Math.min(3.5, p[e+1]-7.2)*(90+130*calm), dx = p[e]-this.cx+(this.cx > 0 ? -1 : 1)*.8, dz = p[e+2]-this.cz, l = Math.hypot(dx, dz) || 1; ax += dx/l*u; az += dz/l*u*.8; } // 山が高いほど外へ崩れる
        p[e] += vx+ax*h*h; p[e+1] += vy-560*h*h; p[e+2] += vz+az*h*h; }
      const con = (a, b, L, st, mode) => { const x = a*3, y = b*3, dx = p[y]-p[x], dy = p[y+1]-p[x+1], dz = p[y+2]-p[x+2], d = Math.sqrt(dx*dx+dy*dy+dz*dz) || 1e-5; if (mode === 1 && d > L) return; const pa = this.held && ((a/3)|0) === this.n-1, pb = this.held && ((b/3)|0) === this.n-1; if (pa && pb) return; const k = (d-L)/d*st, wa = pa ? 0 : pb ? 1 : .5, wb = pb ? 0 : pa ? 1 : .5; p[x] += dx*k*wa; p[x+1] += dy*k*wa; p[x+2] += dz*k*wa; p[y] -= dx*k*wb; p[y+1] -= dy*k*wb; p[y+2] -= dz*k*wb; };
      for (let it = 0; it < 7; it++) for (let r = 0; r < this.n; r++) { const a = r*3, w = this.w[r], t = Math.min(1, this.th[r]/.9);
        con(a, a+1, w*.5, .9); con(a+1, a+2, w*.5, .9); con(a, a+2, w*(.82+.16*t), .7, 1);
        if (r+1 < this.n && !this.brk[r+1]) { const L = this.L[r+1]; for (let c = 0; c < 3; c++) con(a+c, a+3+c, L, .95); const g = Math.hypot(w*.5, L); con(a, a+4, g, .4); con(a+1, a+3, g, .4); con(a+1, a+5, g, .4); con(a+2, a+4, g, .4);
          if (r+2 < this.n && !this.brk[r+2]) { const B = (L+this.L[r+2])*(.42+.53*t); con(a+1, a+7, B*(1-.55*calm), (.25+.5*t)*(1-.6*calm), 1); } } }
      for (let i = 0; i < N; i++) { const e = i*3, row = (i/3)|0; if (this.held && row === this.n-1) continue; const t = this.th[row]*.5; let y = p[e+1];
        if (y > Y0-3) { const x = p[e], z = p[e+2], r = Math.hypot(x, z) || 1; let R = 12.6; if (y > Y0) { const j = clamp(((y-Y0)/DY)|0, 0, NH-1), a = Math.atan2(x, z)-this.rot; R = Math.max(12.6*(y < Y0+1), base.R[j*NT+((Math.round(a/DA)%NT)+NT)%NT]); } R += .15+t; if (r < R) { p[e] = x/r*R; p[e+2] = z/r*R; q[e] += (p[e]-q[e])*.12; q[e+1] += (p[e+1]-q[e+1])*.05; } }
        const f = T.y+t; if (y < f) { this.k[i] = 5; if (q[e+1]-y > .25) land = Math.max(land, q[e+1]-y); p[e+1] = f; q[e+1] = f; q[e] += (p[e]-q[e])*.35; q[e+2] += (p[e+2]-q[e+2])*.35; }
        if (y < T.y+3.4) { const x = clamp(p[e], -T.x, T.x), z = clamp(p[e+2], T.cz-T.z, T.cz+T.z); if (x !== p[e]) { p[e] = x; q[e] = x; } if (z !== p[e+2]) { p[e+2] = z; q[e+2] = z; } } else if (!this.held && y < 20) { const x = clamp(p[e], -T.x, T.x)-p[e], z = clamp(p[e+2], T.cz-T.z, T.cz+T.z)-p[e+2]; p[e] += x*.22; q[e] += x*.22; p[e+2] += z*.22; q[e+2] += z*.22; } }
      if (s === 1) this.stack();
    }
    // 表示用の位置：皿の上では細かい震えをならす
    const S = this.s; for (let i = 0; i < N*3; i += 3) { if (i >= this.sn) { S[i] = p[i]; S[i+1] = p[i+1]; S[i+2] = p[i+2]; continue; } const k = clamp((p[i+1]-7)/7, .16, 1); for (let e = 0; e < 3; e++) S[i+e] += (p[i+e]-S[i+e])*k; } this.sn = N*3;
    if (!this.held && this.rel > .9) { const cap = 1.1*Math.pow(1-clamp((this.rel-.9)/1.6), 2); for (let i = 0; i < N*3; i += 3) { const dx = p[i]-this.f0[i], dy = p[i+1]-this.f0[i+1], dz = p[i+2]-this.f0[i+2], d = Math.hypot(dx, dy, dz); if (d > cap) { const c = cap/d; p[i] = this.f0[i]+dx*c; p[i+1] = this.f0[i+1]+dy*c; p[i+2] = this.f0[i+2]+dz*c; } } }
    this.top = 0; for (let i = 1; i < N*3; i += 3) if (p[i] > this.top) this.top = p[i];
    for (let i = 0; i < N*3; i += 3) mv += Math.abs(p[i]-q[i])+Math.abs(p[i+1]-q[i+1]); mv /= N;
    if (land) { this.hit = Math.max(this.hit, land); this.landed++; } this.still = !this.held && mv < .035 ? this.still+dt : 0; if (this.still > .25 || (!this.held && this.rel > 2.5)) this.frozen = true;
  }
  stack() { // 折り重なり：上にある方を厚みぶん持ち上げる
    const p = this.p, q = this.q, all = [...(this.others || []), this]; const N = this.n*3;
    for (const o of all) { const M = o.n*3, P = o.p, self = o === this; for (let i = 0; i < N; i++) { const a = i*3; if (p[a+1] > 16) continue; const ri = (i/3)|0;
      for (let j = self ? i+9 : 0; j < M; j++) { const b = j*3, dx = p[a]-P[b]; if (dx > 1.15 || dx < -1.15) continue; const dz = p[a+2]-P[b+2]; if (dz > 1.15 || dz < -1.15) continue; const dy = p[a+1]-P[b+1], g = (this.th[ri]+o.th[(j/3)|0])*.5+.16;
        if (dy < g && dy > -g) { const c = (g-Math.abs(dy))*.42; this.k[i] = 5; if (self) this.k[j] = 5; if (dy >= 0 || !self) { p[a+1] += c; q[a+1] += c*.92; q[a] += (p[a]-q[a])*.1; } else { P[b+1] += c; o.q[b+1] += c*.92; } } } } }
  }
  fill(mesh) { const g = stripGeo(this.n, this.sn >= this.n*9 ? this.s : this.p, this.w, this.th, this.c, this.brk, this.my); if (g) mesh.set(g.v, g.i, g.ni); else mesh.n = 0; }
}

/* 帯の行データ → 表は焼き面、裏は断面の厚みのあるメッシュ */
const K7 = 9, SV = new Float32Array(MAXR*2*K7*12+999), SI = new Uint32Array(MAXR*K7*2*6+999);
function stripGeo(n, p, w, th, c, brk, my, V0 = SV, I0 = SI) {
  if (n < 2) return null; let v = 0, ni = 0; const jag = i => .5+.5*Math.sin(i*12.9898+Math.sin(i*4.1)*7);
  for (let r = 0; r < n; r++) {
    const pr = r > 0 && !brk[r] ? r-1 : r, nx = r+1 < n && !brk[r+1] ? r+1 : r, end = pr === r || nx === r;
    const e = [0,0,0], t = [0,0,0]; for (let k = 0; k < 3; k++) { e[k] = p[(r*3+2)*3+k]-p[r*9+k]; t[k] = p[(nx*3+1)*3+k]-p[(pr*3+1)*3+k]; } const N = V.norm(V.cross(e, t)); const hw = .5+.0;
    for (let side = 0; side < 2; side++) for (let a = 0; a < K7; a++) { const s = a/(K7-1)*2-1, f = s*.5+.5, wj = (end ? .55 : 1)*(1+(jag(r*2+(s>0))-.5)*.22*Math.abs(s)); const x = clamp(.5+(f-.5)*wj, -.2, 1.2);
      const b0 = 2*(x-.5)*(x-1), b1 = 4*x*(1-x), b2 = 2*x*(x-.5), T = Math.max(.07, th[r])*(1-s*s*.92)*1.44*(end ? .35 : 1)*(.85+.3*jag(r*3+a));
      const pp = [0,0,0]; for (let k = 0; k < 3; k++) pp[k] = p[r*9+k]*b0+p[r*9+3+k]*b1+p[r*9+6+k]*b2+N[k]*(side ? T*.62 : -T*.38);
      const nn = V.norm(V.add(V.mul(N, side ? 1 : -1), V.mul(e, s*(side ? .06 : .02)))); V0.set(pp, v); V0.set(nn, v+3); V0[v+6] = c[r]+side*.26; V0[v+7] = side; V0[v+8] = side ? .12 : .34; V0[v+9] = s*w[r]*.5; V0[v+10] = my[r]+r*.03; V0[v+11] = 14+r*.35; v += 12; }
    if (r && !brk[r]) { const A = (r-1)*K7*2, B = r*K7*2; for (let sd = 0; sd < 2; sd++) for (let a = 0; a < K7-1; a++) { const x = A+sd*K7+a, y = B+sd*K7+a; I0.set([x, x+1, y, x+1, y+1, y], ni); ni += 6; }
      for (const a of [0, K7-1]) { I0.set([A+a, B+a, A+K7+a, B+a, B+K7+a, A+K7+a], ni); ni += 6; } }
  }
  return { v: V0.subarray(0, v), i: I0.subarray(0, ni), ni };
}

/* ガイド計算：同じ切断処理を複製した肉で試し切りする */
function guideFor(meat, target, ks, omega) {
  const t = new Meat(), s = meat.snap(); let a = .02, b = .97;
  for (let k = 0; k < 10; k++) { const u = (a+b)/2; t.load(s); const st = new Stroke(t, ks, null), al = Math.asin(u); st.to(54, al, u, 0, 0); for (let i = 1; i <= 24; i++) st.to(54-36*i/24, al, u, omega*1.2*i/24, i/20); if (st.grams > target) a = u; else b = u; }
  return (a+b)/2;
}
if (typeof module !== 'undefined') module.exports = { Meat, Stroke, Ribbon, guideFor, DENS };
