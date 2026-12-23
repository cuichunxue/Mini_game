/* FACTORY KING — ミニチュア工場。部品リスト（箱・円柱・円錐・球）を作り、Three.js か 2.5D Canvas のどちらかで描く */
(function (root) {
const C = { floor: "#d9dcd6", slab: "#a9b0ad", wall: "#e9ece8", trim: "#1f7480", line: "#f0c93a", steel: "#8f9ba0", dark: "#37474c", mint: "#8fc3b5", teal: "#2b8590", red: "#e2452f", white: "#fbfcfa", glass: "#a9dbe6", wood: "#c89a62", box: "#d9ab6d", sun: "#ffd35a", blue: "#2f62a8", purple: "#7a5bb0", tire: "#2a3134", skin: "#f1c8a0", grass: "#8dbb79", road: "#6d787b" };
const B = (x, y, z, w, h, d, c, o) => ({ g: "box", p: [x, y + h / 2, z], s: [w, h, d], c, ...o });
const Y = (x, y, z, r, h, c, o) => ({ g: "cyl", p: [x, y + h / 2, z], s: [r * 2, h, r * 2], c, ...o });
const K = (x, y, z, r, h, c, o) => ({ g: "cone", p: [x, y + h / 2, z], s: [r * 2, h, r * 2], c, ...o });
const S = (x, y, z, r, c, o) => ({ g: "sph", p: [x, y, z], s: [r * 2, r * 2, r * 2], c, ...o });
const lamp = (x, y, z, down) => S(x, y, z, .13, down ? C.red : "#4fd08a", { e: 1, a: down ? (t, q) => { q.hide = Math.sin(t * 9) > 0; } : null });
const bob = (h, sp, ph = 0) => (t, q, b) => { q.p[1] = b.p[1] + Math.abs(Math.sin(t * sp + ph)) * h; };
const spin = sp => (t, q) => { q.rot = [t * sp, 0]; };

// 設備ごとの模型
const M = {
  starter: d => [B(0, 0, 0, 1.9, .7, 1.2, C.teal), B(-.55, .7, 0, .7, .8, .9, C.mint), Y(.35, .7, 0, .28, .22, C.steel, { a: d ? null : spin(5) }), B(.35, .92, 0, .14, .14, .6, C.dark, { a: d ? null : spin(5) }), lamp(-.55, 1.62, 0, d)],
  basic: d => [B(0, 0, 0, 1.8, .55, 1.4, C.dark), B(0, .55, -.35, 1.5, 1, .55, C.mint), B(0, 1.15, .1, .4, .35, .5, C.steel), Y(0, .62, .15, .09, .5, C.sun, { a: d ? null : bob(.22, 4) }), B(0, .55, .2, 1, .08, .6, C.steel), lamp(.6, 1.68, -.35, d)],
  speed: d => [B(0, 0, 0, 2.3, 1.55, 1.6, C.white), B(-.35, .5, .81, 1.1, .75, .06, C.glass), B(.75, .55, .83, .4, .55, .06, C.dark), B(.75, .85, .87, .28, .18, .03, "#7ee0c0", { e: 1 }), B(0, 1.55, 0, 2.3, .14, 1.6, C.red), B(0, 0, .02, 2.36, .18, 1.62, C.dark), Y(-.35, .55, .78, .16, .1, C.sun, { a: d ? null : bob(.35, 7) }), lamp(-.9, 1.85, -.4, d)],
  fiveaxis: d => [B(0, 0, 0, 2.3, 1.2, 1.9, C.blue), B(0, 1.2, -.55, 2, 1, .7, C.white), Y(0, 1.2, .3, .5, .12, C.steel, { a: d ? null : spin(3) }), B(0, 1.32, .3, .5, .3, .3, C.sun, { a: d ? null : spin(3) }), K(0, 1.65, .3, .14, .4, C.dark), lamp(.85, 2.35, -.55, d)],
  press: d => [B(-.8, 0, 0, .35, 2.5, 1.2, C.sun), B(.8, 0, 0, .35, 2.5, 1.2, C.sun), B(0, 2.3, 0, 2.1, .5, 1.3, C.sun), B(0, 0, 0, 1.3, .55, 1.2, C.dark), B(0, 1.1, 0, 1.2, .4, 1, C.steel, { a: d ? null : (t, q, b) => { q.p[1] = b.p[1] + Math.pow(Math.abs(Math.sin(t * 2)), .5) * .5 - .3; } }), lamp(0, 2.95, 0, d)],
  printer: d => [B(0, 0, 0, 1.7, .5, 1.5, C.dark), B(0, .5, 0, 1.6, 1.3, 1.4, C.glass, { o: .45 }), Y(0, .5, 0, .35, .6, C.purple, { a: d ? null : (t, q) => { const h = (t * .15 % 1) * .9 + .05; q.s[1] = h; q.p[1] = .5 + h / 2; } }), B(0, 1.5, 0, 1.4, .08, .12, C.sun, { a: d ? null : (t, q, b) => { q.p[2] = b.p[2] + Math.sin(t * 6) * .45; } }), B(0, 1.8, 0, 1.7, .12, 1.5, C.dark), lamp(.6, 2.05, 0, d)],
  robotarm: d => [Y(0, 0, 0, .5, .35, C.dark), Y(0, .35, 0, .3, .5, C.red),
    ...[0, 1, 2].map(i => ({ g: i === 2 ? "box" : "box", p: [0, 0, 0], s: i === 0 ? [.28, 1.3, .28] : i === 1 ? [.22, 1.1, .22] : [.5, .12, .16], c: i === 2 ? C.dark : C.red, a: (t, q) => { const y = (d ? .4 : Math.sin(t * 1.3) * 1.4), z1 = .35 + (d ? 0 : Math.sin(t * 2.6) * .2), z2 = 1.9 + (d ? 0 : Math.sin(t * 2.6 + 1) * .25);
      const px = Math.sin(z1) * 1.3, py = .8 + Math.cos(z1) * 1.3, mx = i === 0 ? px / 2 : i === 1 ? px + Math.sin(z2) * .55 : px + Math.sin(z2) * 1.1, my = i === 0 ? (.8 + py) / 2 : i === 1 ? py + Math.cos(z2) * .55 : py + Math.cos(z2) * 1.1;
      q.l = [Math.cos(y) * mx, my, -Math.sin(y) * mx]; q.rot = [y, i === 0 ? -z1 : i === 1 ? -z2 : 0]; } })), lamp(0, .95, .3, d)],
  vision: d => [B(0, 0, 0, 2, .5, .8, C.dark), B(0, .5, 0, .9, 1.1, .9, C.purple), B(0, .7, .46, .6, .5, .04, "#c9b6ff", { e: 1 }), B(-.7, .5, 0, .25, .2, .25, C.box, { a: d ? null : (t, q, b) => { q.p[0] = b.p[0] + (t * .6 % 1.5); } }), lamp(0, 1.75, 0, d)],
  measure: d => [B(0, 0, 0, 1.7, .6, 1.3, "#4b5a60"), B(-.7, .6, 0, .16, 1.1, .16, C.white), B(.7, .6, 0, .16, 1.1, .16, C.white), B(0, 1.7, 0, 1.6, .18, .22, C.white), Y(0, .85, 0, .05, .85, C.red, { a: d ? null : (t, q, b) => { q.p[0] = b.p[0] + Math.sin(t * 1.5) * .5; } }), Y(.1, .6, 0, .22, .25, C.steel)],
  clean: () => [B(0, 0, 0, 2.5, .1, 2.2, C.white), B(0, .1, 0, 2.4, 1.6, 2.1, C.glass, { o: .35 }), B(-.4, .1, 0, 1, .7, .7, C.white), B(-.4, .8, 0, .5, .3, .4, "#7ee0c0"), B(0, 1.7, 0, 2.5, .16, 2.2, C.white), Y(.6, 1.86, 0, .3, .2, C.steel, { a: spin(4) })],
  rework: d => [B(0, 0, 0, 2, .7, 1.1, C.wood), Y(-.55, .7, 0, .35, .45, "#5aa06a"), B(.4, .7, 0, .5, .3, .5, C.box), Y(.4, 1, 0, .1, .4, C.dark, { a: d ? null : bob(.2, 5) })],
  iot: () => [Y(0, 0, 0, .08, 2.6, C.steel), B(0, 1.7, .1, .5, .35, .12, C.dark), S(0, 2.7, 0, .15, C.teal, { e: 1 }), ...[0, 1].map(i => Y(0, 2.68, 0, .3, .03, C.teal, { o: .5, a: (t, q) => { const r = ((t * .6 + i * .5) % 1) * 2.4; q.s[0] = q.s[2] = r + .1; } }))],
  smart: d => [B(0, 0, 0, 2.4, .9, 2, C.dark), B(0, .9, 0, 1.9, 1.7, 1.5, C.teal), B(0, 1.2, .77, 1.5, .9, .05, "#9ff3e0", { e: 1 }), B(.97, 1.2, 0, .05, .9, 1.1, "#9ff3e0", { e: 1 }), Y(0, 2.6, 0, .6, .15, C.white), { ...B(0, 2.8, 0, .9, .3, .1, C.red), a: spin(1.6) }, lamp(.7, 2.75, .5, d)],
};
const person = (x, z, col, ph, walk) => { const mv = (t, q, b) => { const u = Math.sin(t * .5 + ph) * walk; q.p[0] = b.p[0] + u; q.p[1] = b.p[1] + Math.abs(Math.sin(t * 6 + ph)) * .05; };
  return [Y(x, .1, z, .17, .55, col, { a: mv }), S(x, .8, z, .17, C.skin, { a: mv }), Y(x, .86, z, .19, .12, C.sun, { a: mv })]; };
const truck = (z, col, ph, L) => { const f = k => (t, q, b) => { const u = ((t * .11 + ph) % 1) * L * 2 - L; q.p[0] = b.p[0] + u; };
  return [B(0, .3, z, 1.9, 1.1, 1, C.white, { a: f() }), B(1.3, .3, z, .7, .85, .95, col, { a: f() }), B(1.55, .65, z, .3, .35, .85, C.glass, { a: f() }), B(.2, .15, z, 2.6, .18, .8, C.tire, { a: f() })]; };
const tree = (x, z, s = 1) => [Y(x, 0, z, .1 * s, .5 * s, C.wood), K(x, .4 * s, z, .55 * s, 1.3 * s, "#5f9a67")];

// 会社の状態から模型を組み立てる
function build(st) {
  const P = [], put = (parts, dx, dz) => { for (const q of parts) { q.p[0] += dx; q.p[2] += dz; q.off = [dx, dz]; P.push(q); } };
  const list = st.equip.filter(e => M[e.id]), cols = Math.max(3, Math.ceil(Math.sqrt(list.length * 1.35))), rows = Math.max(2, Math.ceil(list.length / cols)), g = 2.9;
  const w = cols * g + 1.2, d = rows * g + 2.6, x0 = -w / 2, z0 = -d / 2, own = new Set(st.own);
  const R = Math.max(w, d) / 2 + 7;
  P.push(B(0, -.6, 0, R * 2.3, .4, R * 2.3, st.night ? "#4d7a63" : C.grass, { bg: 1 }), B(0, -.22, d / 2 + 3, R * 2.3, .06, 2.6, C.road, { bg: 2 }), B(0, -.2, 0, w + 1, .22, d + 1, C.slab, { bg: 3 }), B(0, 0, 0, w, .08, d, C.floor, { bg: 4 }));
  for (let i = -3; i < 4; i++) P.push(B(i * R / 3.4, -.15, d / 2 + 3, 1, .02, .12, C.white, { bg: 5 }));
  P.push(B(0, .08, d / 2 - 1.75, w - .6, .02, .12, C.line, { bg: 6 }));
  // 壁（奥の2面）と窓、看板
  P.push(B(x0, 0, 0, .25, 2.5, d, C.wall, { bg: 7 }), B(0, 0, z0, w, 2.5, .25, C.wall, { bg: 7 }), B(x0, 2.5, 0, .4, .22, d + .2, C.trim, { bg: 7 }), B(0, 2.5, z0, w + .2, .22, .4, C.trim, { bg: 7 }));
  for (let i = 0; i < cols; i++) P.push(B(x0 + 2 + i * g, 1.1, z0 + .14, 1.7, .85, .04, st.night ? "#ffe9a0" : C.glass, { e: st.night, bg: 8 }));
  for (let i = 0; i < rows; i++) P.push(B(x0 + .14, 1.1, z0 + 2 + i * g, .04, .85, 1.7, st.night ? "#ffe9a0" : C.glass, { e: st.night, bg: 8 }));
  P.push(B(0, 2.75, z0, Math.min(w * .6, 6), 1, .3, C.red), B(0, 3.05, z0 + .17, Math.min(w * .6, 6) - .8, .14, .02, C.white), B(0, 3.33, z0 + .17, Math.min(w * .6, 6) - 1.8, .14, .02, C.white));
  list.forEach((e, i) => { const c = i % cols, r = Math.floor(i / cols); put(M[e.id](e.down), x0 + 2.05 + c * g, z0 + 1.9 + r * g); });
  // 空き区画
  for (let i = list.length; i < cols * rows; i++) { const c = i % cols, r = Math.floor(i / cols), x = x0 + 2.05 + c * g, z = z0 + 1.9 + r * g; for (const s of [-1, 1]) P.push(B(x + s, .08, z, .08, .02, 2, C.line), B(x, .08, z + s, 2, .02, .08, C.line)); }
  const fz = d / 2 - 1;
  if (own.has("conveyor")) { P.push(B(0, .08, fz, w - 1.4, .45, .8, C.dark)); P.push(B(0, .53, fz, w - 1.4, .05, .6, "#56666b")); for (let i = 0; i < cols + 2; i++) P.push(B(0, .58, fz, .45, .4, .4, C.box, { a: (t, q) => { q.p[0] = x0 + 1 + ((t * .8 + i * (w - 2) / (cols + 2)) % (w - 2)); } })); }
  else for (let i = 0; i < Math.min(3, st.workers); i++) put(person(0, 0, C.blue, i * 2, .8), x0 + 1.6 + i * 2.4, fz);
  const nP = Math.min(8, Math.max(1, Math.round(st.workers * .7))); for (let i = 0; i < nP; i++) put(person(0, 0, [C.blue, C.teal, "#d9763a"][i % 3], i * 1.7, .5), x0 + 1.2 + (i * 3.1 % (w - 2.4)), z0 + 3.35 + Math.floor(i * 3.1 / (w - 2.4)) * g);
  if (own.has("agv")) for (let i = 0; i < 2; i++) { const f = (t, q, b) => { q.p[0] = b.p[0] + Math.sin(t * .6 + i * 3) * (w / 2 - 1.4); }; P.push(B(0, .1, fz - .95, .9, .28, .6, C.sun, { a: f }), B(0, .38, fz - .95, .5, .35, .4, C.box, { a: f })); }
  // 屋外：在庫の箱、倉庫、発電、研究棟、煙突
  const bx = w / 2 + 1.6, nb = Math.min(18, Math.ceil(st.stock * 18)); for (let i = 0; i < nb; i++) P.push(B(bx + (i % 3) * .75, -.1 + Math.floor(i / 6) * .62, d / 2 - .6 - Math.floor(i % 6 / 3) * .75, .62, .58, .62, i % 4 ? C.box : C.wood));
  if (own.has("ware")) { P.push(B(bx + 1.2, -.1, 0, 2.6, 3.6, 3.2, C.white), B(bx + 1.2, 3.5, 0, 2.8, .25, 3.4, C.trim)); for (let i = 0; i < 3; i++) P.push(B(bx + 1.2, .1 + i * 1.1, 1.62, 2, .8, .05, i ? C.glass : C.dark)); }
  if (own.has("battery")) for (let i = 0; i < 2; i++) P.push(B(bx + .6 + i * 1.3, -.1, z0 + .8, 1, 1.3, 1.7, C.white), B(bx + .6 + i * 1.3, .3, z0 + 1.67, .5, .5, .04, "#4fd08a", { e: 1 }));
  if (own.has("solar")) for (let i = 0; i < 3; i++) P.push(B(x0 - 2.2, .25, -d / 4 + i * 1.9, 1.7, .08, 1.5, C.blue, { rot: [0, .45] }), Y(x0 - 2.2, -.15, -d / 4 + i * 1.9, .07, .5, C.steel));
  if (st.rd || st.tech) { const h = 1.4 + Math.min(4, st.tech) * .7, lx = x0 + 1.6, lz = z0 - 2.6; P.push(B(lx, -.15, lz, 2.8, h, 2.2, C.white)); for (let y = .4; y < h - .5; y += .75) P.push(B(lx, y, lz + 1.12, 2.3, .35, .04, st.night || st.rd ? "#ffe9a0" : C.glass, { e: 1 })); P.push(S(lx + .6, h + .1, lz, .55, C.purple), Y(lx - .7, h - .15, lz, .05, 1, C.steel)); if (st.rd) P.push(S(lx - .7, h + .9, lz, .13, C.red, { e: 1, a: (t, q) => { q.hide = Math.sin(t * 4) > .3; } })); }
  const cx = w / 2 - 1.2, cz = z0 - 1.4; P.push(Y(cx, -.15, cz, .38, 4.2, "#d8674f"), Y(cx, 3.4, cz, .4, .3, C.white));
  if (st.util > .02) for (let i = 0; i < 5; i++) P.push(S(cx, 4.2, cz, .3, C.white, { o: .6, a: (t, q) => { const u = (t * .22 + i / 5) % 1; q.p = [cx + u * 1.4, 4.2 + u * 3, cz]; const r = .3 + u * .9; q.s = [r, r, r]; q.o = .65 * (1 - u); } }));
  for (const [x, z, s] of [[-R + 1.5, d / 2 + .7, 1.1], [-R + 2.8, d / 2 - 1.2, .9], [R - 1.4, d / 2 + .5, 1], [-R + 1.6, 0, 1.2], [R - 1.5, z0 - 1, 1]]) P.push(...tree(x, z, s));
  P.push(...truck(d / 2 + 2.4, C.teal, .1, R)); if (st.util > .6) P.push(...truck(d / 2 + 3.6, C.red, .6, R));
  // 競合3社：奥に並び、能力に応じて大きくなる。倒産すると灰色
  st.rivals.forEach((r, i) => { const s = Math.min(2.4, .8 + Math.sqrt(r.cap) / 45), x = -R * .62 + i * R * .62 + (i === 0 ? R * .12 : 0), z = -R - .6, col = r.alive ? r.color : "#90979a"; P.push(B(x, -.2, z, 2.4 * s, 1.1 * s, 1.5, r.alive ? C.wall : "#b9bebf"), B(x, -.2 + 1.1 * s, z, 2.5 * s, .28, 1.7, col), Y(x + .8 * s, -.2, z - .3, .2, 1.9 * s, col)); });
  if (st.fire) for (let i = 0; i < 14; i++) P.push(K(0, 0, 0, .3, .8, i % 2 ? "#ff8a2b" : C.red, { e: 1, a: (t, q) => { const u = (t * 1.6 + i * .37) % 1; q.p = [Math.sin(i * 7) * 1.6, .6 + u * 2.6, Math.cos(i * 5) * 1.3]; const s = (1 - u) * 1.1 + .1; q.s = [s * .7, s * 1.3, s * .7]; } }));
  if (st.rain) for (let i = 0; i < 60; i++) P.push(B(0, 0, 0, .04, .7, .04, "#cfe9f2", { o: .7, a: (t, q) => { const u = (t * 1.5 + i * .137) % 1; q.p = [Math.sin(i * 12.9) * R * .9, 9 - u * 9, Math.cos(i * 7.7) * R * .9]; } }));
  for (const q of P) q.b = { p: [...q.p], s: [...q.s] };
  return { parts: P, R, w, d };
}
function step(q, t) { if (!q.a) return; q.hide = false; q.a(t, q, q.b); if (q.l) q.p = [q.off[0] + q.l[0], q.l[1], q.off[1] + q.l[2]]; }

// ── 描画1: Three.js
function threeRenderer(canvas) {
  const T = root.THREE, r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-10, 10, 10, -10, .1, 300), hemi = new T.HemisphereLight(0xffffff, 0x8fa39a, .6), sun = new T.DirectionalLight(0xfff1dc, .5);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.002; scene.add(hemi, sun, sun.target);
  const geo = { box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(.5, .5, 1, 20), cone: new T.ConeGeometry(.5, 1, 14), sph: new T.SphereGeometry(.5, 16, 12) };
  let group = null, dyn = [], mats = [];
  const setM = (o, q) => { o.position.set(...q.p); o.scale.set(...q.s); if (q.rot) { o.rotation.order = "YZX"; o.rotation.set(0, q.rot[0], q.rot[1]); } };
  return {
    kind: "three",
    load(model, night) {
      if (group) { scene.remove(group); group.traverse(o => { if (o.isInstancedMesh && o.dispose) o.dispose(); }); mats.forEach(m => m.dispose()); }
      group = new T.Group(); dyn = []; mats = []; const buckets = {}, mat = (q, white) => { const c = new T.Color(q.c), o = { color: white ? 0xffffff : c, transparent: q.o != null, opacity: q.o == null ? 1 : q.o }; const m = q.e ? new T.MeshBasicMaterial(o) : new T.MeshLambertMaterial(o); mats.push(m); return m; };
      for (const q of model.parts) if (q.a) { const m = new T.Mesh(geo[q.g], mat(q)); m.castShadow = q.o == null && !q.e; group.add(m); dyn.push([q, m]); } else { const k = q.g + (q.e ? 1 : 0) + (q.o == null ? "" : q.o); (buckets[k] = buckets[k] || []).push(q); }
      const o = new T.Object3D(); for (const k in buckets) { const l = buckets[k], im = new T.InstancedMesh(geo[l[0].g], mat(l[0], true), l.length); l.forEach((q, i) => { o.rotation.set(0, 0, 0); setM(o, q); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, new T.Color(q.c)); }); im.castShadow = im.receiveShadow = l[0].o == null && !l[0].e; im.frustumCulled = false; group.add(im); }
      scene.add(group); const R = model.R; sun.position.set(-R * .5, R * 1.7, R * 1.1); Object.assign(sun.shadow.camera, { left: -R * 1.3, right: R * 1.3, top: R * 1.3, bottom: -R * 1.3, near: .5, far: R * 5 }); sun.shadow.camera.updateProjectionMatrix();
      hemi.intensity = night ? .46 : .6; sun.intensity = night ? .24 : .5; sun.color.set(night ? 0xb9cdfd : 0xfff1dc);
    },
    draw(v, t) {
      for (const [q, m] of dyn) { step(q, t); m.visible = !q.hide; setM(m, q); if (q.o != null) m.material.opacity = q.o; }
      if (r._w !== v.w || r._h !== v.h || r._d !== v.dpr) { r.setPixelRatio(v.dpr); r.setSize(v.w, v.h, false); r._w = v.w; r._h = v.h; r._d = v.dpr; }
      cam.left = -v.w / 2 / v.k; cam.right = v.w / 2 / v.k; cam.top = v.h / 2 / v.k; cam.bottom = -v.h / 2 / v.k; cam.updateProjectionMatrix();
      const ce = Math.cos(v.e), D = 90; cam.position.set(v.c[0] + Math.sin(v.a) * ce * D, v.c[1] + Math.sin(v.e) * D, v.c[2] + Math.cos(v.a) * ce * D); cam.lookAt(...v.c); r.render(scene, cam);
    },
  };
}
// ── 描画2: WebGLやCDNが使えない環境のための 2.5D Canvas
function flatRenderer(canvas) {
  const x = canvas.getContext("2d"); let model, night; const memo = {};
  const shade = (c, f) => { const k = c + (f * 40 | 0) + night; if (memo[k]) return memo[k]; const n = parseInt(c.slice(1), 16), g = night ? .72 : 1; return memo[k] = "rgb(" + [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.min(255, v * f * (night && i === 2 ? .86 : g) | 0)).join() + ")"; };
  const N = 12, ring = [...Array(N)].map((_, i) => [Math.cos(i / N * 6.2832) / 2, Math.sin(i / N * 6.2832) / 2]);
  const V = [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, -.5, .5], [-.5, -.5, .5], [-.5, .5, -.5], [.5, .5, -.5], [.5, .5, .5], [-.5, .5, .5]], F = [[4, 7, 6, 5], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]], FN = [[0, 1, 0], [0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]];
  return {
    kind: "flat", load(m, n) { model = m; night = n; },
    draw(v, t) {
      const W = v.w * v.dpr | 0, H = v.h * v.dpr | 0; if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } x.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); x.clearRect(0, 0, v.w, v.h);
      const ca = Math.cos(v.a), sa = Math.sin(v.a), ce = Math.cos(v.e), se = Math.sin(v.e), out = [];
      const pr = p => { const X = p[0] - v.c[0], Yy = p[1] - v.c[1], Z = p[2] - v.c[2], f = X * sa + Z * ca; return [v.w / 2 + (X * ca - Z * sa) * v.k, v.h / 2 - (Yy * ce - f * se) * v.k, f * ce + Yy * se]; };
      for (const q of model.parts) {
        step(q, t); if (q.hide) continue; const cy = q.rot ? Math.cos(q.rot[0]) : 1, sy = q.rot ? Math.sin(q.rot[0]) : 0, cz = q.rot ? Math.cos(q.rot[1]) : 1, sz = q.rot ? Math.sin(q.rot[1]) : 0;
        const rot = (a, b, c) => { const X = a * cz - b * sz, Yy = a * sz + b * cz; return [X * cy + c * sy, Yy, -X * sy + c * cy]; }, W3 = (a, b, c) => { const u = rot(a * q.s[0], b * q.s[1], c * q.s[2]); return pr([u[0] + q.p[0], u[1] + q.p[1], u[2] + q.p[2]]); };
        const face = (pts, n) => { const nn = rot(...n); if ((nn[0] * sa + nn[2] * ca) * ce + nn[1] * se <= .001) return; const l = q.e ? 1.05 : .62 + .4 * Math.max(0, nn[1]) + .2 * nn[2] * .8 - .12 * nn[0]; out.push({ z: (q.bg || 90) * 1e4 + pts.reduce((s, p) => s + p[2], 0) / pts.length, pts, c: shade(q.c, l), o: q.o }); };
        if (q.g === "box") F.forEach((f, i) => face(f.map(j => W3(...V[j])), FN[i]));
        else if (q.g === "sph") { const p = pr(q.p); out.push({ z: 90e4 + p[2], ball: [p[0], p[1], q.s[0] / 2 * v.k], c: shade(q.c, q.e ? 1.1 : .98), o: q.o }); }
        else { const top = q.g === "cone" ? 0 : 1; for (let i = 0; i < N; i++) { const a = ring[i], b = ring[(i + 1) % N]; face([W3(a[0], -.5, a[1]), W3(b[0], -.5, b[1]), W3(b[0] * top, .5, b[1] * top), W3(a[0] * top, .5, a[1] * top)], [a[0] + b[0], 0, a[1] + b[1]]); } if (top) face(ring.map(a => W3(a[0], .5, a[1])), [0, 1, 0]); }
      }
      out.sort((a, b) => a.z - b.z); x.lineJoin = "round"; x.lineWidth = .6;
      for (const f of out) { x.globalAlpha = f.o == null ? 1 : Math.max(0, f.o); x.fillStyle = f.c; x.beginPath(); if (f.ball) x.arc(f.ball[0], f.ball[1], Math.max(.1, f.ball[2]), 0, 7); else { f.pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); } x.fill(); if (f.o == null && !f.ball) { x.strokeStyle = f.c; x.stroke(); } }
      x.globalAlpha = 1;
    },
  };
}
// ── カメラと操作
function create(canvas, wantFlat) {
  let ren;
  // 3Dが使えない・途中で失敗した場合は、新しいcanvasに替えて2.5D描画へ切り替える
  const fresh = () => { const c = canvas.cloneNode(); canvas.replaceWith(c); canvas = c; bind(); };
  const toFlat = () => { if (ren && ren.kind === "flat") return; if (ren) fresh(); ren = flatRenderer(canvas); if (model) ren.load(model, night); };
  const toThree = () => { try { if (!root.THREE) throw 0; ren = threeRenderer(canvas); canvas.addEventListener("webglcontextlost", toFlat); } catch (_) { ren = null; fresh(); toFlat(); } };
  let model, night = 0, yaw = .62, zoom = 1, last = 0, t = 0, run = true, slow = 0, drift = 0; const v = { a: yaw, e: .62, c: [0, 1, 0], k: 20, w: 1, h: 1, dpr: 1 }, still = root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pts = new Map(); let pinch = 0;
  function bind() { canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", e => { pts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { const o = pts.get(e.pointerId); if (!o) return; if (pts.size === 1) yaw = Math.max(.12, Math.min(1.35, yaw - (e.clientX - o[0]) * .006)); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom = Math.max(.7, Math.min(3, zoom * dd / pinch)); pinch = dd; } });
  for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, e => { pts.delete(e.pointerId); pinch = 0; });
  canvas.addEventListener("wheel", e => { e.preventDefault(); zoom = Math.max(.7, Math.min(3, zoom * Math.exp(-e.deltaY * .001))); }, { passive: false }); }
  bind(); if (wantFlat) toFlat(); else toThree();
  function frame(now) {
    requestAnimationFrame(frame); if (!run || !model || document.hidden) return; const dt = now - last, lim = ren.kind === "flat" ? 40 : 15; if (dt < lim) return; last = now; if (!still) t += Math.min(.1, dt / 1000);
    paint(now); if (ren.kind === "three" && dt > 45 && ++slow > 40) { v.cap = 1; slow = 0; }
  }
  function paint() { const b = canvas.getBoundingClientRect(); if (b.width < 2) return; v.w = b.width; v.h = b.height; v.dpr = Math.min(v.cap || 2, root.devicePixelRatio || 1); v.a = yaw; const R = Math.max(model.w, model.d) / 2 + 2.6; v.k = Math.min(v.w / (R * 2.55), v.h / (R * 1.72)) * zoom; v.c = [0, .9, -.6]; try { ren.draw(v, t); } catch (e) { if (ren.kind === "flat") throw e; toFlat(); ren.draw(v, t); } }
  requestAnimationFrame(frame);
  return { get kind() { return ren.kind; }, swap(flat) { if (flat) toFlat(); else if (ren.kind === "flat") { fresh(); toThree(); if (model) ren.load(model, night); } paint(); }, set(st) { model = build(st); night = st.night; try { ren.load(model, night); } catch (_) { toFlat(); } paint(); }, pause(p) { run = !p; }, shot() { paint(); return canvas; }, frameAt(x) { t = x; paint(); } };
}
root.FKScene = { create, build };
})(window);
