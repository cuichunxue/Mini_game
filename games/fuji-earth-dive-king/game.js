(()=>{'use strict';
const $=id=>document.getElementById(id);
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[(Math.random()*a.length)|0],fmt=n=>Math.floor(n).toLocaleString('ja-JP');
/* ---------------- save ---------------- */
const SAVE_KEY = 'fedk_v1';
const DEF = () => ({ best: { depth: 0, score: 0 }, mat: 0, upg: { heat: 0, hp: 0, para: 0, mag: 0, shield: 0 }, disco: {}, secrets: {}, endings: {}, plays: 0, mute: false });
let SV = DEF();
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s) SV = Object.assign(DEF(), s, { best: Object.assign(DEF().best, s.best), upg: Object.assign(DEF().upg, s.upg) }); } catch (e) {}
const save = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SV)); } catch (e) {} };

/* ---------------- worlds (compressed depth) ---------------- */
const WORLDS=[
 {id:1,name:'富士山の火口',en:'FUJI CRATER',km0:0,km1:3,len:960,v:34,heat:0,press:0,dark:0},
 {id:2,name:'地殻の秘密洞窟',en:'CRYSTAL CRUST',km0:3,km1:30,len:1380,v:38,heat:0,press:0,dark:.1},
 {id:3,name:'マントル迷宮',en:'MANTLE MAZE',km0:30,km1:2900,len:1620,v:41,heat:2.4,press:0,dark:.35},
 {id:4,name:'外核・鉄の海',en:'OUTER CORE',km0:2900,km1:5150,len:1680,v:44,heat:2.6,press:0,dark:.45,mag:true},
 {id:5,name:'地球の中心',en:'INNER CORE',km0:5150,km1:6371,len:1440,v:46,heat:2,press:2.4,dark:.3}];
let acc0 = 0; for (const w of WORLDS) { w.d0 = acc0; acc0 += w.len; w.d1 = acc0; }
const TOTAL = acc0, CORE_KM = 6371;
const worldAt = d => WORLDS.find(w => d < w.d1) || WORLDS[WORLDS.length - 1];
const kmAt = d => { if (d <= 0) return 0; const w = worldAt(d); return Math.min(CORE_KM, w.km0 + (w.km1 - w.km0) * clamp((d - w.d0) / w.len, 0, 1)); };

/* ---------------- discoveries / events ---------------- */
const EQUIP = {
  para: { name: 'パラシュート', img: 'parachute', desc: '落下中に長押しで減速（初期装備）' },
  drill: { name: 'ドリルブーツ', img: 'drill_boots', desc: 'ひびの入った岩を砕ける・秘密の壁を掘れる' },
  heat: { name: '耐熱スーツ', img: 'heat_suit', desc: '熱の上昇を抑える' },
  magnet: { name: 'マグネット', img: 'magnet', desc: '近くの宝石を吸い寄せる' },
  shield: { name: '高圧シールド', img: 'pressure_shield', desc: '地球中心の圧力に耐える' },
  scanner: { name: 'コア探査装置', img: 'core_scanner', desc: '地球中心への最終進入に必要' }
};
// ns = nonsense (無厘頭) / rare = counts as レア発見
const EVENTS = {
  ramen: { name: '地下ラーメン屋', img: 'ramen_shop', ns: 1, w: [1, 2, 3, 4], text: '地下1,000kmで営業中の老舗。名物「替え玉」を食べると落下速度が一時的に2倍に！' },
  sunglasses: { name: '恐竜の忘れ物', e: '🕶️', ns: 1, rare: 1, w: [2, 3, 4, 5], text: '地下でサングラスを発見。持ち主はティラノサウルスだったらしい。' },
  toll: { name: '地底人の料金所', img: 'toll_gate', ns: 1, w: [2, 3, 4, 5], text: '「ここを通るなら通行料、宝石10個ね。払わないなら…抜け道は危ないよ？」' },
  mole: { name: 'モグラ商人', img: 'mole_merchant', w: [1, 2, 3, 4, 5], text: '「へい、らっしゃい。地底価格で何でもそろうよ」' },
  onsen: { name: '地底温泉', e: '♨️', ns: 1, w: [2, 3, 4], text: '地熱で沸いた秘湯。疲れも熱も吹き飛ぶ。' },
  tablet: { name: '古代遺跡の石板', e: '🗿', rare: 1, w: [2, 3], text: '謎の文字が刻まれている──「中心ニ至ル者、鍵ヲ持テ」。コア探査装置のことだろうか？' },
  penguin: { name: '迷子のペンギン', e: '🐧', ns: 1, w: [1, 2, 3], text: 'なぜこんな地底に？ 南極に帰りたいらしい。' },
  karaoke: { name: '地底カラオケ', e: '🎤', ns: 1, w: [2, 3, 4], text: '地底人たちが熱唱中。「一曲どう？」' },
  vending: { name: '地下の自販機', e: '🥤', ns: 1, w: [1, 2, 3, 4, 5], text: 'なぜか電気が通っている。何が出るかはお楽しみ。' },
  diamond: { name: '巨大ダイヤ', e: '💎', rare: 1, w: [2, 3, 4, 5], text: '人の頭ほどもあるダイヤモンドが埋まっている！' },
  mailbox: { name: '地底ポスト', e: '📮', ns: 1, w: [1, 2, 3, 4, 5], text: '未来の自分から手紙が届いていた。' },
  fossil: { name: '恐竜の化石', e: '🦴', rare: 1, w: [2, 3], text: '全長20mの化石。地上の博物館が欲しがりそう。' },
  lake: { name: '地下湖', e: '🌊', w: [2], text: '青く光る静かな湖。冷たい水がのどを潤す。' },
  whale: { name: '鉄のクジラ', e: '🐋', ns: 1, rare: 1, w: [4], text: '液体金属の海を泳ぐ巨大な影。背中に乗れそうだ…！' },
  corelab: { name: 'コア研究所跡', e: '🛰️', rare: 1, w: [5], text: '昔の探検隊の研究所。棚に「コア探査装置」が残っている！' }
};
const SECRETS = {
  1: [{ id: 's_tube', name: '溶岩トンネルの抜け道', e: '🕳️' }],
  2: [{ id: 's_heart', name: '水晶の心臓部', e: '🔷' }, { id: 's_ruins', name: '古代遺跡の宝物庫', e: '🏛️' }],
  3: [{ id: 's_garden', name: 'マグマ庭園', e: '🌋' }],
  4: [{ id: 's_cath', name: '鉄の大聖堂', e: '⛪' }],
  5: [{ id: 's_prism', name: '結晶の間', e: '🔮' }]
};
const ENDINGS = {
  true: { name: '地球の裏側へ', e: '🌏', text: 'コア探査装置が扉を開いた。中心を突き抜け…気づけばブラジルの海岸に立っていた！' },
  normal: { name: '閉ざされた中心', e: '🔒', text: '地球の中心に着いた。だが巨大な結晶の扉は開かない。鍵が必要だ…' },
  ramen: { name: '地底ラーメン王', e: '🍜', text: '替え玉を食べすぎて地球の中心で屋台を開くことにした。名物は「マントル豚骨」。' }
};
const DEX = [
  ...Object.entries(EVENTS).map(([id, v]) => ({ id: 'ev_' + id, name: v.name, e: v.e, img: v.img, rare: v.rare, desc: v.text })),
  ...Object.values(SECRETS).flat().map(s => ({ id: s.id, name: s.name, e: s.e, rare: 1, desc: '秘密エリア' })),
  ...Object.entries(EQUIP).filter(([k]) => k !== 'para').map(([id, v]) => ({ id: 'eq_' + id, name: v.name, img: v.img, desc: v.desc })),
  ...Object.entries(ENDINGS).map(([id, v]) => ({ id: 'end_' + id, name: v.name, e: v.e, rare: 1, desc: 'エンディング' }))
];
const dexCount = () => DEX.filter(d => SV.disco[d.id]).length;

/* ---------------- audio (synth) ---------------- */
const AU = { ctx: null, master: null, wind: null };
function audioInit() {
  if (!AU.ctx) {
    try {
      const C = window.AudioContext || window.webkitAudioContext; AU.ctx = new C();
      AU.master = AU.ctx.createGain(); AU.master.gain.value = SV.mute ? 0 : .7; AU.master.connect(AU.ctx.destination);
      const n = AU.ctx.sampleRate * 2, b = AU.ctx.createBuffer(1, n, AU.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      AU.noise = b;
      const src = AU.ctx.createBufferSource(); src.buffer = b; src.loop = true;
      const f = AU.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = .7;
      const g = AU.ctx.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(AU.master); src.start();
      AU.wind = { g, f };
    } catch (e) { AU.ctx = null; }
  }
  if (AU.ctx && AU.ctx.state !== 'running') { try { AU.ctx.resume().catch(() => {}); } catch (e) {} }
}
const live = () => AU.ctx && !SV.mute && AU.ctx.state === 'running';
function tone(f0, f1, dur, type = 'square', vol = .08, delay = 0) {
  if (!live()) return; const c = AU.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + .05);
}
function noise(dur, vol, f0, f1, delay = 0) {
  if (!live()) return; const c = AU.ctx, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(AU.master); s.start(t); s.stop(t + dur + .05);
}
const SFX = {
  gem: (n = 0) => { const f = 1050 * 2 ** ([0, 2, 4, 7, 9, 12][n % 6] / 12); tone(f, f * 1.02, .09, 'triangle', .07); tone(f * 2, f * 2, .12, 'sine', .04, .03); },
  near: () => { noise(.22, .3, 5200, 700); tone(900, 1500, .1, 'triangle', .05); },
  ring: (n = 1) => { const f = 440 * 2 ** (Math.min(12, n * 2) / 12); tone(f, f * 2, .22, 'triangle', .09); tone(f * 1.5, f * 3, .25, 'sine', .06, .05); noise(.4, .2, 900, 5000); },
  meteor: () => { noise(1.4, .5, 300, 6000); tone(80, 520, .8, 'sawtooth', .12); [0, 4, 7, 12].forEach((s, i) => tone(392 * 2 ** (s / 12), 392 * 2 ** (s / 12), .5, 'square', .05, .2 + i * .08)); },
  smash: () => { noise(1.5, .9, 5000, 60); tone(130, 28, 1.3, 'sine', .4); tone(70, 24, 1.6, 'triangle', .3, .05); },
  warn: () => { for (let i = 0; i < 3; i++) tone(620, 620, .1, 'square', .05, i * .17); },
  roar: () => { noise(1.6, .5, 700, 90); tone(120, 46, 1.5, 'sawtooth', .16); tone(174, 62, 1.4, 'sawtooth', .1, .1); },
  up: n => { [0, 4, 7].forEach((s, i) => tone(523 * 2 ** ((s + n * 2) / 12), 523 * 2 ** ((s + n * 2) / 12), .14, 'triangle', .07, i * .05)); },
  hit: () => { noise(.3, .5, 1200, 120); tone(160, 60, .25, 'sawtooth', .1); },
  jump: () => tone(360, 720, .14, 'square', .06),
  land: () => noise(.08, .15, 600, 200),
  cave: () => { noise(.6, .25, 300, 2400); tone(220, 440, .4, 'triangle', .06); },
  exit: () => { tone(330, 990, .35, 'triangle', .08); noise(.5, .2, 2400, 400, .1); },
  chest: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .16, 'triangle', .08, i * .07)),
  event: () => [392, 523, 659].forEach((f, i) => tone(f, f * 1.01, .2, 'sine', .08, i * .09)),
  world: () => { tone(110, 55, 1.2, 'sawtooth', .09); tone(220, 110, 1.2, 'triangle', .07); noise(1, .2, 800, 100); },
  dive: () => { tone(600, 1600, .25, 'square', .06); noise(.3, .2, 3000, 800); },
  break: () => { noise(.25, .45, 3000, 300); tone(240, 80, .2, 'square', .07); },
  dead: () => [392, 330, 262, 196].forEach((f, i) => tone(f, f * .97, .3, 'sawtooth', .07, i * .14)),
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, .35, 'triangle', .09, i * .12)),
  tick: () => tone(900, 900, .04, 'square', .03)
};
function setMute(m) {
  SV.mute = m; save(); $('bSound').classList.toggle('off', m); $('bSound2').textContent = '音：' + (m ? 'OFF' : 'ON');
  if (AU.master) AU.master.gain.value = m ? 0 : .7;
}

/* ===== 3D描画の土台 ===== */
const TAU=Math.PI*2,mix=lerp,damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)),ease=t=>t*t*(3-2*t),smooth=(a,b,v)=>ease(clamp((v-a)/(b-a),0,1));
let _sd=11;const srnd=(a=0,b=1)=>{_sd=(Math.imul(_sd,1664525)+1013904223)>>>0;return a+_sd/4294967296*(b-a)};
const canvas=$('cv'),R3=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
R3.outputEncoding=THREE.sRGBEncoding;R3.toneMapping=THREE.ACESFilmicToneMapping;R3.shadowMap.type=THREE.PCFShadowMap;R3.shadowMap.enabled=true;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(70,1,.1,1400);scene.add(cam);scene.fog=new THREE.Fog(0x88aacc,20,200);scene.background=new THREE.Color(0x88aacc);
const _o=new THREE.Object3D(),_c=new THREE.Color(),_v=new THREE.Vector3(),_m=new THREE.Matrix4();
const tex=(w,h,fn,rep)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
const std=(c,r=.7,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:r,metalness:0,envMapIntensity:.7},o)),vmat=(r=.65,o)=>std(0xffffff,r,Object.assign({vertexColors:true},o));
const additive=o=>Object.assign({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide},o);
const glowTex=tex(128,128,(g,w)=>{const q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'#fff');q.addColorStop(.2,'rgba(255,255,255,.55)');q.addColorStop(.5,'rgba(255,255,255,.15)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,w,w)});
const smokeTex=tex(128,128,(g,w)=>{for(let i=0;i<30;i++){const x=64+srnd(-28,28),y=64+srnd(-28,28),r=srnd(12,32),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.2)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,w,w)}});
const glow=(c,s,o=1)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial(additive({map:glowTex,color:c,opacity:o})));m.scale.set(s,s,1);return m};
/* 形 */
const at=(g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{if(rx||ry||rz)g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)));g.translate(x,y,z);return g};
const box=(w,h,d,...a)=>at(new THREE.BoxGeometry(w,h,d),...a),cyl=(a,b,h,n,...q)=>at(new THREE.CylinderGeometry(a,b,h,n),...q),sph=(r,x=0,y=0,z=0,sx=1,sy=1,sz=1,n=14)=>{const g=new THREE.SphereGeometry(r,n,Math.ceil(n*.7));g.scale(sx,sy,sz);return at(g,x,y,z)},tor=(R,r,n,...q)=>at(new THREE.TorusGeometry(R,r,8,n),...q);
function limb(r1,r2,len,n=10){const p=[];for(let i=0;i<=3;i++){const a=i/3*Math.PI/2;p.push([Math.sin(a)*r1,Math.cos(a)*r1])}p.push([(r1+r2)*.53,-len*.5]);for(let i=0;i<=3;i++){const a=Math.PI/2+i/3*Math.PI/2;p.push([Math.max(1e-4,Math.sin(a)*r2),-len+Math.cos(a)*r2])}return new THREE.LatheGeometry(p.reverse().map(q=>new THREE.Vector2(q[0],q[1])),n)}
function merge(list){let n=0,k=0;for(const[g]of list){n+=g.attributes.position.count;k+=g.index?g.index.count:g.attributes.position.count}const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Float32Array(n*3),I=new(n>65535?Uint32Array:Uint16Array)(k);let a=0,b=0;const c=new THREE.Color();
 for(const[g,col]of list){const q=g.attributes,m=q.position.count;P.set(q.position.array,a*3);N.set(q.normal.array,a*3);if(q.uv)U.set(q.uv.array,a*2);c.set(col===undefined?0xffffff:col).convertSRGBToLinear();for(let i=0;i<m;i++)C.set([c.r,c.g,c.b],(a+i)*3);if(g.index)for(let i=0;i<g.index.count;i++)I[b++]=g.index.array[i]+a;else for(let i=0;i<m;i++)I[b++]=a+i;a+=m}
 const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(P,3));o.setAttribute('normal',new THREE.BufferAttribute(N,3));o.setAttribute('uv',new THREE.BufferAttribute(U,2));o.setAttribute('color',new THREE.BufferAttribute(C,3));o.setIndex(new THREE.BufferAttribute(I,1));return o}
/* 角ばった岩 */
function rockGeo(r,amp,det,sd){_sd=sd;const g=new THREE.IcosahedronGeometry(r,det),p=g.attributes.position,H={};for(let i=0;i<p.count;i++){const k=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(3)).join();const s=H[k]||(H[k]=1+srnd(-amp,amp));p.setXYZ(i,p.getX(i)*s,p.getY(i)*s,p.getZ(i)*s)}g.computeVertexNormals();return g}
/* 質感: 継ぎ目のない岩肌・割れ目 */
const TS=256,hash=(x,y,s)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,y,f,s)=>{x*=f;y*=f;const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j),w=(a,b)=>hash((a%f+f)%f,(b%f+f)%f,s);return mix(mix(w(i,j),w(i+1,j),u),mix(w(i,j+1),w(i+1,j+1),u),v)};
const fbm=(x,y,f,s)=>vn(x,y,f,s)*.5+vn(x,y,f*2,s+1)*.26+vn(x,y,f*4,s+2)*.15+vn(x,y,f*8,s+3)*.09;
const vor=(x,y,f,s)=>{x*=f;y*=f;const i=Math.floor(x),j=Math.floor(y);let a=9,b=9,id=0;for(let q=-1;q<2;q++)for(let r=-1;r<2;r++){const X=((i+q)%f+f)%f,Y=((j+r)%f+f)%f,d=Math.hypot(i+q+hash(X,Y,s)-x,j+r+hash(X,Y,s+9)-y);if(d<a){b=a;a=d;id=hash(X,Y,s+5)}else if(d<b)b=d}return[b-a,id]};
function field(fn){const c=document.createElement('canvas');c.width=c.height=TS;const g=c.getContext('2d'),im=g.createImageData(TS,TS);for(let j=0;j<TS;j++)for(let i=0;i<TS;i++){const v=fn(i/TS,j/TS),o=(j*TS+i)*4;im.data[o]=v[0];im.data[o+1]=v[1];im.data[o+2]=v[2];im.data[o+3]=255}g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
const gray=v=>{v=clamp(v,0,1)*255;return[v,v,v]};
const T_rock=field((x,y)=>{const f=fbm(x,y,6,3),r=1-Math.abs(fbm(x,y,4,20)*2-1)*2.2,e=vor(x,y,9,2)[0];const st=Math.abs(((y*7+f*2.2)%1+1)%1-.5)*2;return gray(.05+f*.95+(st-.5)*.16-clamp(.045-e,0,.045)*4*smooth(.45,.6,f)-(r>.86?(r-.86)*2.6:0))});
const T_facet=field((x,y)=>{const[e,id]=vor(x,y,8,7),f=fbm(x,y,8,40);return gray(.16+id*id*.62+f*.22+(e<.05?.16:0))});
const crack=(f,w,s)=>field((x,y)=>{const wob=fbm(x,y,5,s)*.12,e=vor(x+wob,y+wob*.7,f,s)[0],m=fbm(x,y,3,s+3),v=clamp(1-e/w,0,1)*smooth(.38,.6,m);return[255*v,255*v*v*.75+40*v,255*v*v*v*.5]});
const T_lava=crack(6,.16,31),T_vein=field((x,y)=>{const e=vor(x,y,8,7)[0],m=fbm(x,y,3,60),v=clamp(1-e/.07,0,1)*smooth(.35,.55,m);return gray(v)}),T_flow=field((x,y)=>{const a=fbm(x,y,3,80),v=smooth(.8,.97,1-Math.abs(fbm(x+a*.2,y,4,90)*2-1));return[255*v,190*v*v,110*v*v*v]});
/* 縦穴の曲がり: 遠くだけがうねる(手前の当たり判定には影響しない) */
const BEND={value:new THREE.Vector2()},bendable=m=>{m.onBeforeCompile=s=>{s.uniforms.uB=BEND;s.vertexShader='uniform vec2 uB;\n'+s.vertexShader.replace('#include <project_vertex>','vec4 mvPosition=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nmvPosition=instanceMatrix*mvPosition;\n#endif\nvec4 wP=modelMatrix*mvPosition;float bz=max(0.,-wP.z-12.);wP.xy+=uB*bz*bz;mvPosition=viewMatrix*wP;gl_Position=projectionMatrix*mvPosition;')};return m};
const bendX=z=>{const b=Math.max(0,-z-12);return BEND.value.x*b*b},bendY=z=>{const b=Math.max(0,-z-12);return BEND.value.y*b*b};
/* 光 */
const hemi=new THREE.HemisphereLight(0xffffff,0x606060,.8),sun=new THREE.DirectionalLight(0xffffff,1.4),lampP=new THREE.PointLight(0xffe0b0,1.6,22,1.4),deepL=new THREE.PointLight(0xff8040,2.5,70,1.2),burstL=new THREE.PointLight(0xffc060,0,30,1.4);
sun.position.set(6,10,14);sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;Object.assign(sun.shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:1,far:50});scene.add(hemi,sun,sun.target,lampP,deepL,burstL);
{const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.SphereGeometry(20,16,12),new THREE.MeshBasicMaterial({color:0x3a4252,side:THREE.BackSide})));const p=(x,y,z,a,b,c,i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(i,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(a,b,c)}));m.position.set(x,y,z);s.add(m)};p(5,12,9,7,7,7,4);p(-12,3,5,2,3,5,3);p(2,-4,-14,6,3,1.2,4);const g=new THREE.PMREMGenerator(R3);scene.environment=g.fromScene(s,.03).texture;g.dispose()}
/* ===== 地層の見た目 ===== */
const SHAFT=6.3;
const LOOK=[
 {wall:0x7a4a3a,map:T_rock,em:0xff5a18,emap:T_lava,ei:.7,fog:0xb85a2c,cf:0x3a1c18,far:150,hemi:[0xffc8a0,0x301818,.55],deep:0xff7a30,dir:0xffe0c0,sun:.95,dust:0xffc890,gem:0xff4060},
 {wall:0x24567c,map:T_facet,em:0x30c8ff,emap:T_vein,ei:.7,fog:0x1c84b4,cf:0x0a2438,far:160,hemi:[0x80c8ff,0x101c38,.5],deep:0x40c8ff,dir:0xb0dcff,sun:.7,dust:0xa0f0ff,gem:0x40e0ff},
 {wall:0x4a2420,map:T_rock,em:0xff6a10,emap:T_lava,ei:2.4,fog:0xc83c0c,cf:0x3c0e06,far:140,hemi:[0xff9060,0x300c08,.45],deep:0xff5010,dir:0xffb890,sun:.7,dust:0xffa040,gem:0xff50a0},
 {wall:0x4c3c34,map:T_rock,em:0xffa030,emap:T_flow,ei:1.8,fog:0xb87824,cf:0x382008,far:145,hemi:[0xffd090,0x201408,.45],deep:0xffb040,dir:0xffdca8,sun:.8,dust:0xffe090,gem:0xffe040},
 {wall:0x3c2c74,map:T_facet,em:0xc080ff,emap:T_vein,ei:1.1,fog:0x9468dc,cf:0x24104a,far:155,hemi:[0xb098f0,0x180c38,.5],deep:0xf0d8ff,dir:0xd8c8ff,sun:.7,dust:0xe8d0ff,gem:0x50ffa8}];
/* 壁: 60mごとに繰り返す */
const PER=60,wallN=(a,z,s)=>{const u=a/TAU,v=z/PER;return fbm(((u%1)+1)%1,((v%1)+1)%1,5,s)};
const wallGeo=(()=>{const A=44,Z=34,P=[],U=[],I=[];for(let j=0;j<=Z;j++)for(let i=0;i<=A;i++){const a=i/A*TAU,z=j/Z*PER,n=wallN(a,z,5),r=SHAFT+n*n*4.2+(vn(((i/A)%1),((j/Z)%1),9,8)-.5)*.5;P.push(Math.cos(a)*r,Math.sin(a)*r,-z);U.push(i/A*4,j/Z*6)}for(let j=0;j<Z;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+1,c=a+A+1,d=c+1;I.push(a,b,c,b,d,c)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
 const N=g.attributes.normal;for(let j=0;j<=Z;j++){const a=j*(A+1),b=a+A,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z);N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}return g})();
const wallMats=LOOK.map(L=>bendable(std(L.wall,L.map===T_facet?.42:.86,{map:L.map,bumpMap:L.map,bumpScale:L.map===T_facet?.12:.2,emissive:L.em,emissiveMap:L.emap,emissiveIntensity:L.ei,side:THREE.DoubleSide,metalness:L.map===T_facet?.15:0})));
const spikeG=(n,h,r,sd,c1,c2)=>{_sd=sd;const L=[];for(let i=0;i<n;i++){const k=srnd(.5,1),g=new THREE.ConeGeometry(r*k,h*k,6);g.translate(0,h*k/2,0);L.push([at(g.toNonIndexed(),srnd(-r,r)*1.3,0,srnd(-r,r)*1.3,srnd(-.6,.6),0,srnd(-.6,.6)),i%2?c1:c2])}const g=merge(L);g.computeVertexNormals();return g};
const decoGeo=[
 merge([[rockGeo(.9,.25,1,4),0xffffff],[at(rockGeo(.6,.25,1,9),.9,0,.3),0xc8a898]]),
 spikeG(7,2.7,.34,21,0x8af0ff,0x3aa8e8),
 spikeG(6,2,.5,33,0x6a2a1c,0x3a1612),
 merge([[rockGeo(1.1,.12,1,12),0xffffff],[cyl(.2,.3,2,8,0,.6,0),0xd8b080]]),
 spikeG(8,3,.3,45,0xe8c8ff,0x9a70ff)];
const decoMats=[std(0x7a5040,.9),vmat(.18,{emissive:0x1880b0,emissiveIntensity:.55,metalness:.1}),vmat(.8,{emissive:0x701800,emissiveIntensity:.5}),std(0x8a7058,.35,{metalness:.8}),vmat(.15,{emissive:0x7040c0,emissiveIntensity:.6})].map(bendable);
const shaftG=new THREE.Group();scene.add(shaftG);
const SEGN=5,segs=Array.from({length:SEGN},()=>{const g=new THREE.Group(),w=new THREE.Mesh(wallGeo,wallMats[0]);w.frustumCulled=false;g.add(w);_sd=77;g.d=LOOK.map((L,wi)=>{const m=new THREE.InstancedMesh(decoGeo[wi],decoMats[wi],15);for(let i=0;i<15;i++){const a=srnd(0,TAU),z=srnd(0,PER),n=wallN(a,z,5),r=SHAFT+n*n*4.2+.5,s=srnd(.55,1.15);_o.position.set(Math.cos(a)*r,Math.sin(a)*r,-z);_o.rotation.set(0,0,a+Math.PI/2);_o.scale.setScalar(s);_o.updateMatrix();m.setMatrixAt(i,_o.matrix)}m.frustumCulled=false;m.visible=false;g.add(m);return m});g.w=w;shaftG.add(g);return g});
/* 富士山と雲海 */
const cloudTex=tex(256,160,(g,w,h)=>{_sd=91;for(let i=0;i<70;i++){const t=srnd(-1,1),x=128+t*88,y=92-Math.abs(srnd(0,34))*(1-t*t)+srnd(-4,10),r=srnd(14,34)*(1-.45*t*t),q=g.createRadialGradient(x,y-r*.2,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.42)');q.addColorStop(.6,'rgba(250,252,255,.2)');q.addColorStop(1,'rgba(240,246,255,0)');g.fillStyle=q;g.fillRect(0,0,w,h)}});
const surf=new THREE.Group();scene.add(surf);
{const A=96,Rn=70,P=[],C=[],I=[],c=new THREE.Color(),c2=new THREE.Color();for(let j=0;j<=Rn;j++)for(let i=0;i<=A;i++){const a=i/A*TAU,t=j/Rn,r=6.6+Math.pow(t,2.4)*820,n=fbm(((i/A)%1),clamp(t,0,.999),12,50),rid=Math.abs(Math.sin(a*11+n*7))*.5+Math.abs(Math.sin(a*23+n*4))*.3;let h=r<17?mix(-16,0,smooth(6.6,17,r)):-(Math.pow((r-17)/260,.72)*100);if(r>330)h=-(Math.pow(313/260,.72)*100)-(n-.5)*14;h+=(r>17?(rid-.4)*Math.min(11,(r-17)*.12)*(r<300?1:.25):(n-.5)*3);
 P.push(Math.cos(a)*r,Math.sin(a)*r,h);const snow=smooth(150,95,r+rid*70+n*40);c.set(r<17?0x5a3228:r>320?0x4a8048:0x46506e).lerp(c2.set(0x3c7040),r<17?0:smooth(190,330,r+n*60)).lerp(c2.set(0xf6f9ff),r<14?0:snow);if(r>380&&fbm(((i/A)%1),clamp(t,0,.999),7,70)>.62)c.set(0x2a6a94);c.convertSRGBToLinear();C.push(c.r,c.g,c.b)}
 for(let j=0;j<Rn;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+1,d=a+A+1,e=d+1;I.push(a,d,b,b,d,e)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();const m=new THREE.Mesh(g,vmat(.95,{envMapIntensity:.25,side:THREE.DoubleSide}));m.frustumCulled=false;surf.add(m);
 const cm=new THREE.MeshBasicMaterial({map:cloudTex,transparent:true,depthWrite:false,opacity:.95,color:0xffffff}),cl=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),cm,150);_sd=5;for(let i=0;i<150;i++){const a=srnd(0,TAU),r=i<110?srnd(230,640):srnd(150,260),s=srnd(70,170)*(i<110?1:.6);_o.position.set(Math.cos(a)*r,Math.sin(a)*r,srnd(-66,-34));_o.rotation.set(0,0,srnd(0,TAU));_o.scale.set(s,s*srnd(.5,.9),1);_o.updateMatrix();cl.setMatrixAt(i,_o.matrix)}cl.frustumCulled=false;surf.add(cl);
 const near=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),cm.clone(),26);for(let i=0;i<26;i++){const a=srnd(0,TAU),r=srnd(14,60),s=srnd(18,46);_o.position.set(Math.cos(a)*r,Math.sin(a)*r,srnd(70,300));_o.rotation.set(0,0,srnd(0,TAU));_o.scale.set(s,s*.6,1);_o.updateMatrix();near.setMatrixAt(i,_o.matrix)}near.material.opacity=.6;near.frustumCulled=false;surf.add(near)}
/* 地球の核 */
const coreG=new THREE.Group();scene.add(coreG);const coreBall=new THREE.Mesh(new THREE.SphereGeometry(16,48,32),std(0xff6a10,.5,{emissive:0xff5200,emissiveMap:T_flow,emissiveIntensity:2.2,fog:false})),coreGl=glow(0xffc070,120,.95),coreR=[0,1,2].map(i=>{const m=new THREE.Mesh(new THREE.TorusGeometry(22+i*4,.5,8,80),std(0xfff0d0,.25,{metalness:.7,emissive:0xffd890,emissiveIntensity:.7,fog:false}));coreG.add(m);return m});coreG.add(coreBall,coreGl);coreG.visible=false;
/* ===== ダイバー ===== */
const HERO=(()=>{const g=new THREE.Group(),hip=new THREE.Group(),or=0xf24a00,dk=0x2a3350,wh=0xf2f0ea,cl=vmat(.62),part=(p,L,x=0,y=0,z=0,m=cl)=>{const a=new THREE.Group();a.position.set(x,y,z);const q=new THREE.Mesh(merge(L),m);q.castShadow=true;a.add(q);p.add(a);return a};
 const body=part(hip,[[at(new THREE.LatheGeometry([[.001,-.02],[.2,0],[.235,.12],[.215,.3],[.25,.5],[.2,.62],[.001,.66]].map(p=>new THREE.Vector2(...p)),16).scale(1,1,.76)),or],[at(new THREE.LatheGeometry([[.215,-.03],[.245,-.02],[.245,.05],[.215,.06]].map(p=>new THREE.Vector2(...p)),16).scale(1,1,.8),0,.1,0),dk],[box(.09,.07,.03,0,.115,.19),0xffd040],[box(.055,.5,.03,.13,.36,.165,-.06),wh],[box(.055,.5,.03,-.13,.36,.165,-.06),wh]]);
 const pack=part(body,[[box(.36,.44,.2,0,.36,-.27),0x35456e],[box(.38,.1,.22,0,.55,-.27),0xd84028],[cyl(.06,.06,.42,10,.24,.36,-.26),0xc8ccd4],[cyl(.06,.06,.42,10,-.24,.36,-.26),0xc8ccd4]]);const coreLt=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.03,16).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0x80f0ff}));coreLt.position.set(0,.36,-.38);pack.add(coreLt);
 const head=part(body,[[sph(.15,0,.17,0,1,1.05,1),0xf0c098],[sph(.155,0,.225,-.02,1.03,.8,1.03),0x4a2a1a],[sph(.022,.055,.165,.143,.8,1.3,.5,8),0x181018],[sph(.022,-.055,.165,.143,.8,1.3,.5,8),0x181018],[box(.05,.012,.02,0,.105,.142),0x9a4030],[tor(.2,.04,20,0,.0,0,Math.PI/2),wh],[cyl(.06,.06,.1,10,.27,.17,0,0,0,Math.PI/2),0xd84028],[cyl(.06,.06,.1,10,-.27,.17,0,0,0,Math.PI/2),0xd84028]],0,.64,0);
 const glass=new THREE.Mesh(new THREE.SphereGeometry(.275,22,16),new THREE.MeshStandardMaterial({color:0x9fe0ff,transparent:true,opacity:.24,roughness:.05,metalness:.1,envMapIntensity:2.2,depthWrite:false}));glass.position.y=.17;head.add(glass);
 const arm=s=>{const a=part(body,[[limb(.088,.07,.27),or],[sph(.1,0,0,0),0xd86a10]],s*.27,.52,0),f=part(a,[[limb(.07,.058,.24),or],[tor(.065,.022,12,0,-.21,0,Math.PI/2),dk],[sph(.075,0,-.3,.01,1,1.1,.8),wh]],0,-.28,0);return[a,f]},leg=s=>{const a=part(hip,[[limb(.115,.09,.32),dk]],s*.115,.02,0),f=part(a,[[limb(.09,.07,.3),dk],[cyl(.1,.105,.16,12,0,-.26,0),0xd84028],[sph(.1,0,-.36,.05,.95,.7,1.5),0x3a2a22],[box(.18,.045,.3,0,-.42,.05),0xe8e0d0]],0,-.34,0);return[a,f]};
 const[aL,fL]=arm(1),[aR,fR]=arm(-1),[lL,sL]=leg(1),[lR,sR]=leg(-1);const drill=[sL,sR].map(s=>{const m=new THREE.Mesh(new THREE.ConeGeometry(.11,.26,10).rotateX(Math.PI),std(0xc8d0dc,.25,{metalness:.9}));m.position.set(0,-.55,.03);m.visible=false;s.add(m);return m});
 const chute=new THREE.Group(),cg=new THREE.SphereGeometry(1.15,20,8,0,TAU,0,1.15),cc=[];for(let i=0;i<cg.attributes.position.count;i++){const a=Math.atan2(cg.attributes.position.getZ(i),cg.attributes.position.getX(i)),q=_c.set(Math.floor((a+Math.PI)/TAU*10+.01)%2?0xffffff:0xff6020).convertSRGBToLinear();cc.push(q.r,q.g,q.b)}cg.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));const cm=new THREE.Mesh(cg,vmat(.7,{side:THREE.DoubleSide,transparent:true,opacity:.62}));cm.position.y=1.4;chute.add(cm);const lp=[];for(let i=0;i<8;i++){const a=i/8*TAU;lp.push(0,0,0,Math.cos(a)*1.05,1.87,Math.sin(a)*1.05)}const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lp,3));chute.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.6})));chute.position.set(0,.4,-.2);chute.visible=false;body.add(chute);
 const aura=glow(0xff8020,3.4,0);hip.add(aura);g.add(hip);scene.add(g);return{g,hip,body,head,glass,aL,fL,aR,fR,lL,sL,lR,sR,drill,chute,aura,coreLt}})();
const setR=(o,x,y,z,k)=>{o.rotation.x=mix(o.rotation.x,x,k);o.rotation.y=mix(o.rotation.y,y,k);o.rotation.z=mix(o.rotation.z,z,k)};
/* 姿勢: 体・頭・両腕(上,下)・両脚(上,下) */
function pose(p,k){const H=HERO;setR(H.hip,...p[0],k);setR(H.head,...p[1],k);setR(H.aL,...p[2],k);setR(H.fL,...p[3],k);setR(H.aR,...p[4],k);setR(H.fR,...p[5],k);setR(H.lL,...p[6],k);setR(H.sL,...p[7],k);setR(H.lR,...p[8],k);setR(H.sR,...p[9],k)}
/* ===== 粒子 ===== */
function cloud(n,map,add){const g=new THREE.BufferGeometry(),P=new Float32Array(n*3),C=new Float32Array(n*4),S=new Float32Array(n);g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('c4',new THREE.BufferAttribute(C,4));g.setAttribute('sz',new THREE.BufferAttribute(S,1));const m=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:{map:{value:map},k:{value:600}},transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,vertexShader:'attribute vec4 c4;attribute float sz;varying vec4 v;uniform float k;void main(){v=c4;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(sz*k/max(.2,-p.z),420.);}',fragmentShader:'uniform sampler2D map;varying vec4 v;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(v.rgb,v.a*t.a);}'}));m.frustumCulled=false;scene.add(m);return{m,P,C,S,n,L:[]}}
let fxQ=1;const smoke=cloud(200,smokeTex,false),spark=cloud(520,glowTex,true);smoke.m.renderOrder=3;spark.m.renderOrder=4;
const emit=(C,p)=>{if(C.L.length>=C.n)C.L.shift();p.m=0;C.L.push(p)};
function sparks(x,y,z,c,n,v,o={}){_c.set(c);const{r,g,b}=_c;n=Math.ceil(n*fxQ);for(let i=0;i<n;i++){const a=rnd(TAU),e=rnd(-1,1),q=Math.sqrt(1-e*e),s=v*rnd(.25,1);emit(spark,{x,y,z,vx:Math.cos(a)*q*s,vy:Math.sin(a)*q*s,vz:e*s*(o.flat||1)+(o.vz||0),g:o.g||0,l:rnd(.3,.7)*(o.l||1),s:rnd(.08,.2)*(o.s||1),r,G:g,b,d:o.d===undefined?1.4:o.d,a:1})}}
function puffs(x,y,z,c,n,v,o={}){_c.set(c);const{r,g,b}=_c;n=Math.ceil(n*fxQ);for(let i=0;i<n;i++){const a=rnd(TAU),s=v*rnd(.3,1);emit(smoke,{x:x+rnd(-.3,.3),y:y+rnd(-.3,.3),z,vx:Math.cos(a)*s,vy:Math.sin(a)*s,vz:rnd(-1,1)*v*.5+(o.vz||0),g:0,l:rnd(.4,.9)*(o.l||1),s:rnd(.7,1.4)*(o.s||1),r,G:g,b,d:2,a:o.a||.5,gr:1.8})}}
function cloudTick(C,dt,dz){C.L=C.L.filter(p=>{p.m+=dt;if(p.m>=p.l)return false;p.vy-=p.g*dt;const q=Math.exp(-p.d*dt);p.vx*=q;p.vy*=p.g?1:q;p.vz*=q;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt+dz*(p.st?0:1);return true});let i=0;for(const p of C.L){const f=p.m/p.l;C.P.set([p.x,p.y,p.z],i*3);C.C.set([p.r,p.G,p.b,p.a*(1-f)*(p.gr?Math.min(1,f*6):1)],i*4);C.S[i]=p.s*(p.gr?1+f*p.gr:1-f*.6);i++}C.m.geometry.setDrawRange(0,i);for(const k in C.m.geometry.attributes)C.m.geometry.attributes[k].needsUpdate=true}
/* 部品ごとの一括描画 */
const pools=[];function pool(geo,mat,n){const m=new THREE.InstancedMesh(geo,mat,n);m.setColorAt(0,_c.set(0xffffff));m.frustumCulled=false;m.count=0;m.n=0;m.max=n;m.castShadow=true;scene.add(m);pools.push(m);return m}
function put(P,x,y,z,s=1,rx=0,ry=0,rz=0,col,sx=1,sy=1,sz=1){if(P.n>=P.max)return;_o.position.set(x,y,z);_o.rotation.set(rx,ry,rz);_o.scale.set(s*sx,s*sy,s*sz);_o.updateMatrix();P.setMatrixAt(P.n,_o.matrix);P.setColorAt(P.n,_c.set(col===undefined?0xffffff:col).convertSRGBToLinear());P.n++}
const beginP=()=>{for(const p of pools)p.n=0},endP=()=>{for(const p of pools){p.count=p.n;p.visible=p.n>0;if(p.n){p.instanceMatrix.needsUpdate=true;p.instanceColor.needsUpdate=true}}};
const oct=new THREE.CylinderGeometry(.0,.24,.3,6,1).translate(0,.15,0),gemG=merge([[oct,0xffffff],[new THREE.CylinderGeometry(.24,0,.42,6,1).translate(0,-.21,0),0xd8d8d8]].map(([g,c])=>{g=g.toNonIndexed();g.computeVertexNormals();return[g,c]}));
const heartG=(()=>{const s=new THREE.Shape();s.moveTo(0,-.32);s.bezierCurveTo(-.55,.05,-.36,.44,0,.2);s.bezierCurveTo(.36,.44,.55,.05,0,-.32);return new THREE.ExtrudeGeometry(s,{depth:.12,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:10}).translate(0,0,-.06)})();
const golemG=merge([[rockGeo(1,.16,1,60),0x8a6a5a],[at(rockGeo(.5,.2,1,61),.95,.1,.1),0x6a4a40],[at(rockGeo(.5,.2,1,62),-.95,.1,.1),0x6a4a40],[box(.3,.1,.1,.34,.45,.88,-.3,0,-.4),0x2a1a18],[box(.3,.1,.1,-.34,.45,.88,-.3,0,.4),0x2a1a18]]),golemE=merge([[sph(.15,.33,.24,.86,1.2,.8,.5,8),0xffffff],[sph(.15,-.33,.24,.86,1.2,.8,.5,8),0xffffff],[box(.5,.1,.1,0,-.2,.93),0xffffff]]);
const cone6=(()=>{const g=new THREE.CylinderGeometry(.5,.62,14,6,1).toNonIndexed();g.computeVertexNormals();return g})(),shardG=(()=>{const g=new THREE.OctahedronGeometry(1,0);g.scale(.42,2.5,.42);return g})();
const I={gem:pool(gemG,vmat(.12,{emissive:0xffffff,emissiveIntensity:.0,metalness:.1,envMapIntensity:1.8}),150),gemGl:pool(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial(additive({map:glowTex})),150),heart:pool(heartG,std(0xff4870,.3,{emissive:0xff2050,emissiveIntensity:.5}),6),
 rock:pool(rockGeo(1,.2,1,3),std(0x9a7a6a,.9,{map:T_rock}),46),brit:pool(rockGeo(1,.2,1,17),std(0xb89070,.8,{map:T_rock,emissive:0xffa030,emissiveMap:T_lava,emissiveIntensity:1.7}),30),crysR:pool(rockGeo(1,.3,0,8),std(0x60c8f0,.15,{emissive:0x2080c0,emissiveIntensity:.5}),30),
 iron:pool(rockGeo(1,.1,1,23),std(0xa09488,.3,{metalness:.9,envMapIntensity:1.5}),40),lava:pool(rockGeo(1,.1,2,29),std(0x401008,.7,{emissive:0xff5a10,emissiveMap:T_flow,emissiveIntensity:2.6}),30),shard:pool(shardG,std(0xc8a0ff,.12,{emissive:0x8040e0,emissiveIntensity:.7}),30),
 beam:pool(cone6,std(0x8a6a5c,.85,{map:T_rock}),26),beamC:pool(cone6,std(0x70d0f0,.14,{emissive:0x1878b0,emissiveIntensity:.6,transparent:true,opacity:.9}),26),beamL:pool(cone6,std(0x381410,.8,{map:T_rock,emissive:0xff5010,emissiveMap:T_lava,emissiveIntensity:2.4}),26),
 golem:pool(golemG,vmat(.9),12),golemE:pool(golemE,new THREE.MeshBasicMaterial({color:0xffd040}),12),ring:pool(new THREE.TorusGeometry(1.55,.13,10,40),std(0x60f0ff,.25,{emissive:0x30d0ff,emissiveIntensity:1.6}),10),
 seg:pool(merge([[sph(1,0,0,0,1,1,1.15,16),0xffffff],[at(new THREE.ConeGeometry(.35,1.1,6),0,1.2,0,-.3),0xffc060]]),std(0xe03a1c,.4,{vertexColors:true,map:T_facet,emissive:0xff4a08,emissiveMap:T_vein,emissiveIntensity:3}),48),streak:pool(new THREE.BoxGeometry(.028,.028,1),new THREE.MeshBasicMaterial(additive({opacity:.5})),90),
 spike:pool(new THREE.ConeGeometry(.28,.75,7).translate(0,.37,0),std(0xb8b0c0,.4,{metalness:.4}),40)};
for(const k of['gemGl','streak','golemE'])I[k].castShadow=false;
/* 円盤の関門: 欠けた扇形 / 穴あき */
const plateMat=i=>[std(0x9a6c58,.85,{map:T_rock,bumpMap:T_rock,bumpScale:.1}),std(0x4aa8d0,.18,{map:T_facet,emissive:0x1468a0,emissiveIntensity:.5}),std(0x5a2820,.8,{map:T_rock,emissive:0xff5010,emissiveMap:T_lava,emissiveIntensity:2}),std(0xa89478,.32,{metalness:.85,map:T_facet,envMapIntensity:1.4}),std(0x8868d8,.2,{map:T_facet,emissive:0x5828b0,emissiveIntensity:.6})][i];
const plateMats=[0,1,2,3,4].map(plateMat),edgeMat=[0xffb050,0x80f0ff,0xffa020,0xffe080,0xf0c0ff].map(c=>new THREE.MeshBasicMaterial({color:c}));
const ext=s=>{const g=new THREE.ExtrudeGeometry(s,{depth:.9,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:1,curveSegments:18}),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*.16,u.getY(i)*.16);return g.translate(0,0,-.45)};
const PLATE={};for(const[k,sp]of[['s2',TAU*.5],['s3',TAU*.62],['fan',TAU*.17]]){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(7.6,0);s.absarc(0,0,7.6,0,sp,false);s.closePath();const L=[[box(7.2,.16,1.25,3.6,0,0),0],[at(box(7.2,.16,1.25,3.6,0,0),0,0,0,0,0,sp),0]];PLATE[k]={g:ext(s),e:merge(L),sp}}
{const s=new THREE.Shape();s.absarc(0,0,8.4,0,TAU,false);const h=new THREE.Path();h.absarc(2.3,0,2.05,0,TAU,true);s.holes.push(h);PLATE.hole={g:ext(s),e:at(new THREE.TorusGeometry(2.05,.13,8,44),2.3,0,0)}}
const plateM=Array.from({length:12},()=>{const g=new THREE.Group(),a=new THREE.Mesh(PLATE.s2.g,plateMats[0]),b=new THREE.Mesh(PLATE.s2.e,edgeMat[0]);g.add(a,b);g.a=a;g.b=b;g.visible=false;a.frustumCulled=b.frustumCulled=false;scene.add(g);return g});
/* 地層の境目の岩盤 */
const crust=new THREE.Mesh(new THREE.CylinderGeometry(9,9,1.4,40,1).rotateX(Math.PI/2),std(0x9a8070,.8,{map:T_rock,emissive:0xffc060,emissiveMap:T_lava,emissiveIntensity:2.4}));crust.visible=false;scene.add(crust);
/* 噴気・溶岩流 */
const jetTex=tex(64,128,(g,w,h)=>{const q=g.createLinearGradient(0,0,w,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.95)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-out';for(let i=0;i<60;i++){g.fillStyle=`rgba(0,0,0,${srnd(.1,.5)})`;g.beginPath();g.ellipse(srnd(0,w),srnd(0,h),srnd(2,7),srnd(6,22),0,0,TAU);g.fill()}},1);
const jetM=Array.from({length:12},()=>{const g=new THREE.Group(),m=new THREE.MeshBasicMaterial(additive({map:jetTex,color:0xffffff})),a=new THREE.Mesh(new THREE.PlaneGeometry(1.9,6.2).translate(0,3.1,0),m),b=new THREE.Mesh(new THREE.PlaneGeometry(1.9,6.2).translate(0,3.1,0).rotateY(Math.PI/2),m),n=new THREE.Mesh(new THREE.CylinderGeometry(.75,1.1,1,10),std(0x4a3a38,.7,{emissive:0xff4010,emissiveIntensity:.3}));g.add(a,b,n);g.mt=m;g.visible=false;scene.add(g);return g});
/* 洞窟の入口 */
const gateTex=tex(256,256,(g,w)=>{g.translate(128,128);for(let k=0;k<4;k++)for(let i=0;i<70;i++){const a=k*TAU/4+i*.07,r=122-i*1.7;g.fillStyle=`rgba(255,255,255,${.04+.3*(1-i/70)})`;g.beginPath();g.arc(Math.cos(a)*r,Math.sin(a)*r,9*(1-i/90),0,TAU);g.fill()}const q=g.createRadialGradient(0,0,0,0,0,126);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(.5,'rgba(255,255,255,.28)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(-128,-128,256,256)});
const mkGate=()=>{const g=new THREE.Group(),L=[];_sd=3;for(let i=0;i<13;i++){const a=i/13*TAU;L.push([at(rockGeo(.62,.25,1,i+70),Math.cos(a)*2.15,Math.sin(a)*2.15,srnd(-.2,.2)),i%2?0x9a7a6a:0x7a5c52])}const s=new THREE.Mesh(new THREE.CircleGeometry(2,40),new THREE.MeshBasicMaterial(additive({map:gateTex,color:0x60ffc0,fog:false}))),gl=glow(0x50ffb0,8,.55),t=new THREE.Mesh(new THREE.TorusGeometry(1.75,.07,8,48),new THREE.MeshBasicMaterial({color:0xa0ffd8,fog:false}));g.add(new THREE.Mesh(merge(L),vmat(.9)),s,gl,t);g.s=s;g.visible=false;scene.add(g);return g};
const gateM=[mkGate(),mkGate()];
/* 磁場の帯 */
const magM=Array.from({length:7},()=>{const m=new THREE.Mesh(new THREE.TorusGeometry(5.6,.06,6,50,2.4),new THREE.MeshBasicMaterial(additive({color:0x60a0ff,opacity:.6})));m.visible=false;scene.add(m);return m});
const abyss=glow(0xff8030,60,1);abyss.material.depthTest=true;scene.add(abyss);
/* ===== 入力 ===== */
const IN={l:false,r:false,u:false,dn:false,act:false,actEdge:false,actUp:false,ax:0,ay:0,stick:false,up:false,drag:false,dive:false,brake:false};
const G={state:'title'};let R=null,VW=375,VH=633;
const axisX=()=>IN.stick?IN.ax:(IN.r?1:0)-(IN.l?1:0);
const relIn=()=>{for(const k of['l','r','u','dn','act','stick','up','drag','dive','brake'])IN[k]=false;IN.ax=IN.ay=0;for(const b of['bAct','bDive','bBrake'])$(b).classList.remove('on')};
const inCave=()=>R&&R.mode==='cave';
addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP'){if(G.state==='play')pause();else if(G.state==='pause')resume();return}if(G.state!=='play')return;const c=e.code;
 const m={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'dn',KeyS:'dn',Space:'sp',Enter:'sp',ShiftLeft:'br',ShiftRight:'br'}[c];if(!m)return;e.preventDefault();if(e.repeat)return;audioInit();
 if(R.mode==='intro'){IN.actEdge=true;return}if(m==='sp'||m==='u'&&inCave()){if(inCave()){IN.actEdge=true;IN.act=true}else IN.dive=true}else if(m==='br')IN.brake=true;else IN[m]=true});
addEventListener('keyup',e=>{const c=e.code;if(c==='Space'||c==='Enter'||c==='ArrowUp'||c==='KeyW'){if(IN.act)IN.actUp=true;IN.act=false;if(c==='Space'||c==='Enter')IN.dive=false}if(c.startsWith('Shift'))IN.brake=false;const m={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'dn',KeyS:'dn'}[c];if(m)IN[m]=false});
function bind(id,down,up){const el=$(id);let pid=null;el.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();if(pid!==null)return;pid=e.pointerId;try{el.setPointerCapture(pid)}catch(x){}el.classList.add('on');down()});const end=e=>{if(e.pointerId!==pid)return;pid=null;el.classList.remove('on');up()};for(const n of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(n,end);el.addEventListener('contextmenu',e=>e.preventDefault())}
bind('bAct',()=>{IN.actEdge=true;IN.act=true},()=>{if(IN.act)IN.actUp=true;IN.act=false});bind('bDive',()=>IN.dive=true,()=>IN.dive=false);bind('bBrake',()=>IN.brake=true,()=>IN.brake=false);
/* 落下: 画面のどこでもドラッグ / 洞窟: 左側のボール */
{const zone=$('pad'),stick=$('stick'),knob=$('knob'),RAD=50;let pid=null,ox=0,oy=0,lx=0,ly=0;
 const home=()=>{stick.style.left=(VW>VH?92:86)+'px';stick.style.top=(VH-(VW>VH?84:104))+'px';knob.style.transform='';stick.classList.add('idle')};
 const axis=(dx,dy)=>{const l=Math.hypot(dx,dy),k=l>RAD?RAD/l:1;dx*=k;dy*=k;knob.style.transform=`translate(${dx}px,${dy}px)`;const dz=v=>Math.abs(v)<.14?0:(v-Math.sign(v)*.14)/.86;IN.ax=dz(dx/RAD);IN.ay=dz(dy/RAD);const up=IN.ay<-.5;if(up&&!IN.up)IN.stickJump=true;if(!up&&IN.up)IN.actUp=true;IN.up=up};
 zone.addEventListener('pointerdown',e=>{e.preventDefault();audioInit();if(G.state!=='play'||pid!==null)return;const r=zone.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(R.mode==='intro'){IN.actEdge=true}if(inCave()&&x>VW*.66)return;pid=e.pointerId;try{zone.setPointerCapture(pid)}catch(x){}ox=lx=x;oy=ly=y;if(inCave()){stick.style.left=x+'px';stick.style.top=y+'px';stick.classList.remove('idle');IN.stick=true;axis(0,0)}else IN.drag=true});
 zone.addEventListener('pointermove',e=>{if(e.pointerId!==pid||!R)return;const r=zone.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(IN.stick)axis(x-ox,y-oy);else if(IN.drag&&R.mode==='fall'){const k=dragK();R.tx+=(x-lx)*k;R.ty-=(y-ly)*k;const l=Math.hypot(R.tx,R.ty);if(l>REACH){R.tx*=REACH/l;R.ty*=REACH/l}R.hinted=true}lx=x;ly=y});
 const end=e=>{if(e.pointerId!==pid)return;pid=null;IN.stick=IN.drag=false;IN.ax=IN.ay=0;if(IN.up)IN.actUp=true;IN.up=false;home()};for(const n of['pointerup','pointercancel','lostpointercapture'])zone.addEventListener(n,end);
 window.__padReset=()=>{pid=null;home()}}
const dragK=()=>2*Math.tan(baseFov*Math.PI/360)*CAMD/VH*1.55;
document.addEventListener('touchmove',e=>{if(G.state==='play')e.preventDefault()},{passive:false});for(const n of['gesturestart','dblclick','contextmenu'])document.addEventListener(n,e=>{if(e.target.id!=='shareImg')e.preventDefault()},{passive:false});
/* ===== 画面 ===== */
const screens=['scrTitle','scrHow','scrUpg','scrDex','scrPause','scrModal','scrDead','scrResult'];
function show(id){for(const s of screens)$(s).hidden=s!==id}
function setPad(){const c=inCave(),f=R&&!c;$('stick').hidden=!c;$('bAct').hidden=!c;$('bDive').hidden=$('bBrake').hidden=!f;relIn();window.__padReset()}
function setPlayUI(on){for(const i of['ctrl','sys','pad','hud'])$(i).hidden=!on;if(on)setPad();else relIn()}
let toastT=0,bigT=0;
function toast(t,s=2){$('toast').textContent=t;$('toast').classList.add('on');toastT=s}
function big(t,s='',w){const b=$('big');b.innerHTML=`<b>${t}</b><span>${s}</span>`;b.classList.remove('on');b.classList.toggle('world',!!w);void b.offsetWidth;b.classList.add('on');bigT=w?2.8:2}
const pops=Array.from({length:10},()=>{const d=document.createElement('div');d.className='pop';$('pops').append(d);return d});let pi=0;
function popAt(X,Y,Z,b,v,c=''){_v.set(X,Y,Z).project(cam);if(_v.z>1)return;const d=pops[pi++%10];d.className='pop '+c;d.innerHTML=`<b>${b}</b>${v===undefined?'':`<span>${typeof v==='number'?'+'+v:v}</span>`}`;d.style.left=clamp((_v.x*.5+.5)*VW,50,VW-50)+'px';d.style.top=clamp((.5-_v.y*.5)*VH,96,VH-140)+'px';void d.offsetWidth;d.classList.add('on')}
const popup=(x,y,b,v,c)=>{if(!SIM.on)popAt(x,y+.7,0,b,v,c)};
const SIM={on:false};
/* ===== 1回のダイブ ===== */
const maxHp=()=>100+20*SV.upg.hp,INTRO=5.2;
function newRun(){R={t:0,mode:'intro',introT:0,d:-400,x:0,y:0,tx:0,ty:0,vx:0,vy2:0,vy:70,spd:70,face:1,hp:maxHp(),heat:0,gems:0,mat:0,rare:0,secNew:0,disc:[],ramen:0,buffRamen:0,divebonus:0,tech:0,combo:0,comboT:0,maxCombo:0,gau:0,met:0,boost:0,gemRun:0,diveT:0,auto:0,stop:0,flash:0,pain:0,near1:0,
  eq:{para:true,drill:false,heat:false,magnet:SV.upg.mag>=2,shield:SV.upg.shield>0,scanner:false,sunglasses:false},objs:[],caves:[],ann:[],setDone:{},spawnZ:45,nextCave:330,coreLabPlaced:false,shieldGiven:false,firstCave:true,
  inv:0,lastHit:'',cp:null,rescued:false,revives:0,world:1,shake:0,cave:null,magDir:1,magT:0,magWarn:0,worldsReached:{1:true},ending:null,caveCount:0,caveTime:0,hintT:0};SV.plays++;save()}
function addDisc(id,name,rare){const fresh=!SV.disco[id];SV.disco[id]=true;save();if(!R.disc.find(d=>d.id===id))R.disc.push({id,name,rare:!!rare,fresh});if(rare)R.rare++;return fresh}
const CU=1/40;function pop(t,x,y){if(!SIM.on)popAt(x*CU,-y*CU+.6,0,t)}
function burst(x,y,n,col,sp=120){if(!SIM.on)sparks(x*CU,-y*CU,.3,col,n,sp/30,{g:7,s:1.3})}
const score=()=>Math.floor(kmAt(Math.max(R.d,0)))+10*R.gems+100*R.rare+500*R.secNew+R.tech;
function whaleRide(){R.d=Math.min(TOTAL-60,R.d+260);R.objs=[];R.ann=[];R.caves=R.caves.filter(c=>c.y>R.d+90);R.spawnZ=R.d+80;R.nextCave=Math.max(R.nextCave,R.d+150);R.flash=1;R.boost=25;FX.whale()}
/* ---------------- cave generation (templates) ---------------- */
function genCave(wid, special) {
  const first = R.firstCave; R.firstCave = false;
  const len = special ? 1300 : first ? 1450 : rnd(1550, 2050) + wid * 60;
  const C = { wid, len, ground: [], plats: [], gems: [], spikes: [], vents: [], walkers: [], chest: null, ev: null, cp: null, secret: null, wall: null, exit: null, special };
  const gemCol = { 1: 'gem_red', 2: 'gem_blue', 3: 'gem_red', 4: 'gem_gold', 5: 'gem_green' }[wid];
  let x = 0, segs = 0;
  while (x < len) {
    const sl = segs === 0 ? 260 : rnd(170, 330), x1 = Math.min(len + 140, x + sl);
    C.ground.push([x, x1]); segs++;
    x = x1;
    if (x < len - 120) {
      const gap = rnd(58, 82 + wid * 6);
      if (Math.random() < .55) C.plats.push({ x: x + gap / 2, y: -rnd(70, 110), w: 92, crys: wid === 2 || wid === 5 });
      for (let i = 0; i < 3; i++) C.gems.push({ x: x + gap / 2 - 22 + i * 22, y: -95 - Math.sin(i / 2 * Math.PI) * 26, c: gemCol });
      x += gap;
    }
  }
  const segMid = () => { const s = pick(C.ground.slice(1, -1).length ? C.ground.slice(1, -1) : C.ground); return [s, rnd(s[0] + 40, s[1] - 40)]; };
  const danger = special ? 0 : (wid <= 1 ? 1 : wid <= 3 ? 2 : 3) - (first ? 1 : 0);
  for (let i = 0; i < danger + 1; i++) { const [s, sx] = segMid(); if (s[1] - s[0] > 120) C.spikes.push({ x: sx }); }
  if (wid <= 3 && Math.random() < .6 && !first) { const [, sx] = segMid(); C.vents.push({ x: sx, ph: rnd(6) }); }
  if (wid >= 2 && !special) for (let i = 0; i < (wid >= 4 ? 2 : 1); i++) { const s = pick(C.ground.slice(1)); if (s[1] - s[0] > 160) C.walkers.push({ x0: s[0] + 30, x1: s[1] - 30, x: s[0] + 40, dir: 1, alive: true, sp: 40 + wid * 8 }); }
  for (let i = 0; i < 2; i++) C.plats.push({ x: rnd(220, len - 200), y: -rnd(120, 150), w: 92, crys: wid === 2 || wid === 5, gems: true });
  C.plats.filter(p => p.gems).forEach(p => { for (let i = 0; i < 3; i++) C.gems.push({ x: p.x - 22 + i * 22, y: p.y - 26, c: gemCol }); });
  // chest
  if (first || special || Math.random() < .72) {
    let content;
    if (first) content = { k: 'equip', id: 'drill' };
    else if (!R.eq.drill && Math.random() < .3) content = { k: 'equip', id: 'drill' };
    else if (wid === 4 && !R.eq.shield && !R.shieldGiven) { content = { k: 'equip', id: 'shield' }; R.shieldGiven = true; }
    else if (wid >= 3 && !R.eq.heat && Math.random() < .35) content = { k: 'equip', id: 'heat' };
    else if (!R.eq.magnet && Math.random() < .12) content = { k: 'equip', id: 'magnet', rare: true };
    else if (Math.random() < .42) content = { k: 'mat', n: Math.random() < .3 ? 2 : 1 };
    else if (Math.random() < .25) content = { k: 'heart' };
    else content = { k: 'gems', n: (8 + Math.random() * 10 | 0) + wid * 2 };
    C.chest = { x: rnd(len * .3, len * .55), open: false, content };
  }
  // event (≈30% of draws are nonsense)
  if (special) C.ev = { id: special, x: len * .6, used: false };
  else if (Math.random() < (first ? 0 : .62)) {
    const pool = Object.entries(EVENTS).filter(([id, v]) => v.w.includes(wid) && id !== 'corelab');
    const nsP = pool.filter(([, v]) => v.ns), nP = pool.filter(([, v]) => !v.ns);
    const fromNs = nsP.length && (Math.random() < .5 || !nP.length);
    const pl = fromNs ? nsP : nP;
    const [id] = pick(pl.length ? pl : pool);
    C.ev = { id, x: rnd(len * .62, len * .8), used: false };
  }
  if (wid >= 2 && Math.random() < .4) C.cp = { x: rnd(len * .15, len * .28), got: false };
  // secret: drill wall (needs drill boots) or high ledge
  if (!first && Math.random() < .42) {
    const sec = pick(SECRETS[wid]);
    if (Math.random() < .5) { C.wall = { x: -30, broken: false }; C.ground[0][0] = -220; C.secret = Object.assign({ via: 'wall', x: -150, got: false }, sec); }
    else {
      const bx = rnd(len * .35, len * .7);
      C.plats.push({ x: bx, y: -150, w: 70, crys: true }, { x: bx + 90, y: -230, w: 70, crys: true });
      C.secret = Object.assign({ via: 'ledge', x: bx + 90, y: -230 - 30, got: false }, sec);
    }
  }
  const lastSeg = C.ground[C.ground.length - 1]; lastSeg[1] = Math.max(lastSeg[1], C.len + 60);
  C.exit = { x: C.len - 60 };
  // reward preview shown at the entrance (TRIZ: prior action)
  const gemsN = C.gems.length + (C.chest && C.chest.content.k === 'gems' ? C.chest.content.n : 0);
  C.preview = { gems: gemsN, chest: !!C.chest, ev: !!C.ev, secret: !!C.secret, danger: Math.max(0, danger), equip: C.chest && C.chest.content.k === 'equip' ? C.chest.content.id : null };
  return C;
}

/* ---------------- damage / death ---------------- */
const CAUSE = {
  rock: ['落石に激突', '光るひびの岩は、急降下かドリルブーツで砕ける'],
  spike: ['トゲに接触', '洞窟のトゲは手前でジャンプ'],
  vent: ['噴気をあびた', '噴気は出たり止まったりする。離れて通ろう'],
  lava: ['溶岩に触れた', '溶岩は回っている。来る方の逆へ避けよう'],
  dragon: ['マグマ竜に巻かれた', '竜の体の反対側へ、回りながら逃げよう'],
  gate: ['回る扉に激突', '減速すると、すき間を待てる'],
  cr: ['岩石生物にぶつかった', '洞窟では上から踏めば倒せる'],
  iron: ['鉄の塊に激突', '外核では磁場で流される。矢印の向きに注意'],
  shard: ['回転する結晶に接触', '結晶は回っている。すき間をねらおう'],
  pit: ['洞窟の穴に転落', 'ジャンプは足場のぎりぎりで'],
  heat: ['熱で力尽きた', '洞窟の中は涼しい。耐熱スーツの強化も有効'],
  press: ['高圧に押しつぶされた', '高圧シールドが必要。外核の洞窟の宝箱や装備強化で手に入る']
};
function hurt(n, cause) {
  if (R.inv > 0 || R.mode === 'dead') return;
  if (cause === 'lava' && R.eq.heat) n *= .5;
  R.hp -= n; R.inv = 1.1; R.lastHit = cause; R.shake = 8; R.pain = 1;
  SFX.hit(); if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {}
  if (R.hp <= 0) die();
}
function drain(n, cause) { R.hp -= n; R.lastHit = cause; if (R.hp <= 0) die(); }
function die() {
  R.hp = 0;
  if (!R.rescued && SV.plays <= 2 && !R.cp && R.d < WORLDS[2].d0) { // first-failure rescue
    R.rescued = true; R.hp = maxHp() * .6; R.inv = 2.5; toast('🧚 地底の妖精が助けてくれた！（初回サービス）', 3); SFX.event(); return;
  }
  R.mode = 'dead'; SFX.dead();
  setTimeout(() => {
    if (G.state !== 'play') return;
    G.state = 'dead'; setPlayUI(false); show('scrDead');
    const c = CAUSE[R.lastHit] || ['力尽きた', ''];
    $('deadCause').textContent = c[0]; $('deadHint').textContent = 'ヒント：' + c[1];
    $('deadDepth').textContent = fmt(kmAt(R.d)); $('deadGems').textContent = R.gems; $('deadDisc').textContent = R.disc.length;
    const can = R.cp && R.revives < 2;
    $('bRevive').hidden = !can;
    if (can) $('bRevive').textContent = `チェックポイントから再開（💎${Math.ceil(R.gems / 2)}を失う）`;
  }, 900);
}
function revive() {
  R.revives++; R.gems = Math.floor(R.gems / 2);
  R.cave = null; R.mode = 'fall'; R.d = R.cp.d; R.x = R.tx = R.cp.x; R.y = R.ty = 0; R.vx = 0; R.vy = 20; R.combo = 0; R.met = 0; R.auto = 0; R.hp = maxHp() * .65; R.heat = 0; R.inv = 2.5;
  R.objs = []; R.ann = []; R.caves = R.caves.filter(c => c.y > R.d + 100); R.spawnZ = R.d + 90; R.world = worldAt(R.d).id; leaveCave();
  G.state = 'play'; show(null); setPlayUI(true); toast('チェックポイントから再開！ 宝石を半分失った', 2.5);
}

/* ===== 縦穴ダイブ ===== */
const REACH=4.55,PR=.42,DIVE_MUL=1.55;
const WTIP=[0,'落石と岩盤。欠けた所へ体を入れよう','水晶の柱と回る関門','溶岩流とマグマ竜。熱に注意','磁場で流される。鉄塊に注意','高圧の結晶地帯。中心はすぐそこ'];
const tierN=()=>1+Math.min(4,Math.floor(R.combo/8));
function combo(n=1){const a=tierN();R.combo+=n;R.comboT=4.2;R.maxCombo=Math.max(R.maxCombo,R.combo);if(tierN()>a){toast(`コンボ ×${tierN()}`,.9);SFX.up(tierN())}}
function tech(v){v=Math.round(v*tierN());R.tech+=v;return v}
function gauge(n){if(R.met>0||R.mode!=='fall')return;R.gau=Math.min(100,R.gau+n);if(R.gau>=100){R.gau=0;R.met=5;R.shake=6;R.flash=.6;SFX.meteor();big('流星ダイブ','無敵で突き破れ！');FX.meteor()}}
/* --- 障害物の並べ方 --- */
const polar=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
const add=o=>{R.objs.push(o);return o};
function gems(z,n,a,r,da,dr=0,gap=2.6){for(let i=0;i<n;i++){const[x,y]=polar(a+da*i,clamp(r+dr*i,0,4.1));add({k:'gem',x,y,z:z+i*gap,w:R.genW})}}
const PAT={
 trail(z){const a=rnd(TAU),n=9+(Math.random()*5|0);gems(z,n,a,rnd(1.4,3.4),pick([-.2,.2,.1,-.1]),rnd(-.1,.1));if(Math.random()<.5){const[x,y]=polar(a,2.4);add({k:'ring',x,y,z:z+n*2.6+3})}return n*2.6+10},
 rings(z){let a=rnd(TAU);const d=pick([-1,1])*rnd(.35,.6);for(let i=0;i<4;i++){const[x,y]=polar(a+d*i,2.5);add({k:'ring',x,y,z:z+i*15});gems(z+i*15+5,2,a+d*(i+.4),2.5,d*.2,0,3)}return 66},
 heart(z){const[x,y]=polar(rnd(TAU),rnd(1,3.4));add({k:'heart',x,y,z});return 8},
 rocks(z,l,kind){const n=3+(l*4|0);const sa=rnd(TAU);for(let i=0;i<n;i++){const[x,y]=polar(sa+rnd(1,5.2),rnd(.4,4.4)),r=rnd(.75,1.35);const t=kind||(Math.random()<.35?'brit':'rock');add({k:t,x,y,z:z+i*(9-l*3),r,rot:rnd(6),vx:0,vy:0})}gems(z,5,sa,2.8,0,0,5);return n*(9-l*3)+10},
 plate(z,l,sh){const k=sh||pick(['s2','s2','s3']),a=rnd(TAU),vr=(Math.random()<.35+l*.4?1:0)*pick([-1,1])*rnd(.35,.6+l*.7);add({k:'plate',sh:k,a,vr,z,w:R.genW});if(!vr){const g=a+(PLATE[k].sp+TAU)/2;gems(z-10,7,g,2.7,0,0,3)}return 30-l*4},
 hole(z,l){const a=rnd(TAU),vr=Math.random()<l*.7?pick([-1,1])*rnd(.25,.6):0;add({k:'plate',sh:'hole',a,vr,z,w:R.genW});if(!vr)gems(z-9,6,a,2.3,0,0,3);return 32-l*4},
 fan(z,l){const v=pick([-1,1])*rnd(.7,1.1+l*.6),a=rnd(TAU);for(let i=0;i<3;i++)add({k:'plate',sh:'fan',a:a+i*TAU/3,vr:v,z,w:R.genW,mate:i});return 32-l*4},
 beams(z,l){const n=3+(l*3|0);let a=rnd(TAU);for(let i=0;i<n;i++){a+=rnd(.6,1.5);add({k:'beam',a,p:rnd(-1.6,1.6),z:z+i*(14-l*4),w:R.genW})}return n*(14-l*4)+8},
 cross(z,l){const a=rnd(TAU);for(const q of[0,Math.PI/2])for(const p of[-2.5,2.5])add({k:'beam',a:a+q,p,z:z+(q?1.5:0),w:R.genW});gems(z-7,5,0,0,0,0,3);return 24},
 jets(z,l,lava){const n=2+(l*3|0);let a=rnd(TAU);for(let i=0;i<n;i++){a+=rnd(1.1,2.4);add({k:'jet',a,z:z+i*(12-l*3),ph:rnd(6),lava,len:rnd(5.4,7)})}return n*(12-l*3)+8},
 lavas(z,l){const n=3+(l*3|0);for(let i=0;i<n;i++)add({k:'lava',a:rnd(TAU),va:pick([-1,1])*rnd(.5,1+l*.6),ra:rnd(1.2,3.6),z:z+i*9,r:rnd(.8,1.15),x:0,y:0});return n*9+8},
 golems(z,l){const n=2+(l*2|0);for(let i=0;i<n;i++)add({k:'golem',a:rnd(TAU),va:pick([-1,1])*rnd(.7,1.3),ra:rnd(1.6,3.4),z:z+i*14,r:1.15,x:0,y:0});return n*14+6},
 shards(z,l){const n=3+(l*3|0);for(let i=0;i<n;i++){const[x,y]=polar(rnd(TAU),rnd(.3,3.4));add({k:'shard',x,y,z:z+i*10,rot:rnd(6),vr:pick([-1,1])*rnd(.8,2)})}gems(z+4,4,rnd(TAU),2.2,.2,0,7);return n*10+8},
 dragon(z){const s=pick([-1,1]);for(let i=0;i<42;i++)add({k:'seg',i,z:z+i*6,ph:i*.34*s,s,r:i>38?1.45:1.05+.25*Math.sin(i*.4),head:i===41,x:0,y:0});for(let i=0;i<20;i++){const a=i*2*.34*s+Math.PI;const[x,y]=polar(a,2.4);add({k:'gem',x,y,z:z+i*12,w:3,orb:[a,2.4,s]})}add({k:'end',z:z+262,name:'マグマ竜',big:1});R.ann.push({z:z-120,t:'マグマ竜 出現',s:'体の反対側へ回り込め！'});return 275},
 crystal(z){R.ann.push({z:z-110,t:'水晶の大森林',s:'柱のすき間をぬけろ！'});let a=rnd(TAU);for(let i=0;i<13;i++){a+=rnd(.7,1.2);add({k:'beam',a,p:(i%2?1:-1)*rnd(.4,1.6),z:z+i*13,w:2})}for(let i=0;i<4;i++)add({k:'ring',x:0,y:0,z:z+20+i*39,free:1});add({k:'end',z:z+180,name:'水晶の大森林'});return 190},
 slide(z){R.ann.push({z:z-90,t:'大落石',s:'岩をかわして降りろ！'});for(let i=0;i<22;i++){const[x,y]=polar(i*2.4+rnd(-.4,.4),rnd(.6,4.2));add({k:i%4?'rock':'brit',x,y,z:z+i*7,r:rnd(.75,1.2),rot:rnd(6)})}add({k:'end',z:z+165,name:'大落石'});return 175},
 storm(z){R.ann.push({z:z-110,t:'磁気嵐',s:'回る鉄の羽をくぐれ！'});for(let i=0;i<6;i++){const v=(i%2?1:-1)*(.8+i*.1),a=rnd(TAU);for(let j=0;j<3;j++)add({k:'plate',sh:'fan',a:a+j*TAU/3,vr:v,z:z+i*34,w:4,mate:j});if(i<5){const[x,y]=polar(rnd(TAU),2.4);add({k:'ring',x,y,z:z+i*34+17})}}add({k:'end',z:z+190,name:'磁気嵐'});return 205},
 gates(z){R.ann.push({z:z-110,t:'核の守り',s:'三重の回る扉を突破しろ！'});for(let i=0;i<7;i++)add({k:'plate',sh:i%3===2?'hole':'s2',a:rnd(TAU),vr:(i%2?1:-1)*rnd(.55,.95),z:z+i*31,w:5});add({k:'end',z:z+205,name:'核の守り'});return 220}};
const MENU=[0,
 ['trail','rocks','rocks','plate','jets','hole','rings'],
 ['trail','rings','beams','beams','plate','hole','crys','cross','rocks','jets'],
 ['trail','lavas','lavas','jetsL','golems','plate','beams','hole','rings'],
 ['trail','irons','irons','fan','plate','golems','lavas','rings','hole'],
 ['trail','shards','shards','plate','fan','hole','cross','irons','rings']],SET=[0,['slide',.58],['crystal',.55],['dragon',.52],['storm',.56],['gates',.62]];
function spawn(){while(R.spawnZ<R.d+230&&R.spawnZ<TOTAL){const w=worldAt(R.spawnZ),z=R.spawnZ;R.genW=w.id;
 if(z>w.d1-75){R.spawnZ=w.d1+(w.id<5?55:200);if(w.id<5)add({k:'crust',z:w.d1,w:w.id+1});continue}
 const q=(z-w.d0)/w.len,l=clamp((w.id-1)*.17+q*.3,0,1),c=R.caves.find(c=>c.y>z-26&&c.y<z+60);
 if(!R.setDone[w.id]&&q>SET[w.id][1]&&!R.caves.some(c=>c.y>z-20&&c.y<z+290)){R.setDone[w.id]=1;R.spawnZ+=PAT[SET[w.id][0]](z+12)+30;continue}
 if(c&&z>c.y-40&&z<c.y+22){R.spawnZ=c.y+24;continue}
 let k=pick(MENU[w.id]);if(z<90)k='trail';else if(k===R.lastPat)k=pick(MENU[w.id]);R.lastPat=k;if(Math.random()<.055)R.spawnZ+=PAT.heart(z);
 const len=k==='crys'?PAT.rocks(R.spawnZ,l,'crysR'):k==='irons'?PAT.rocks(R.spawnZ,l,'iron'):k==='jetsL'?PAT.jets(R.spawnZ,l,1):PAT[k](R.spawnZ,l);
 if(c&&z+len>c.y-20&&z<c.y)R.objs=R.objs.filter(o=>o.k==='gem'||o.k==='ring'||Math.abs(o.z-c.y)>20);
 R.spawnZ+=len+(12-l*7)}
 while(R.nextCave<R.d+420&&R.nextCave<TOTAL-150){let y=R.nextCave;const w=worldAt(y);if(y>w.d1-90&&w.id<5)y=w.d1+80;let special=null;const W=worldAt(y);if(W.id===5&&!R.coreLabPlaced&&y>W.d0+180){special='corelab';R.coreLabPlaced=true}
  R.caves.push({y,side:Math.random()<.5?-1:1,desc:genCave(W.id,special),state:'pending'});R.objs=R.objs.filter(o=>o.k==='gem'||o.k==='ring'||o.k==='crust'||Math.abs(o.z-y)>20);
  R.nextCave=y+(W.id===2?rnd(400,560):rnd(470,700));if(W.id===5&&!R.coreLabPlaced&&R.nextCave>W.d0+190)R.nextCave=Math.max(y+150,W.d0+195)}}
const HPAIN={rock:15,crysR:15,iron:18,brit:15,lava:20,golem:18,shard:18,beam:16,plate:18,jet:12,seg:22};
function impact(o,cause){ // ぶつかった: 流星中なら粉砕
 const boom=R.met>0||o.k==='brit'&&(R.eq.drill||R.dive&&R.vy>45);
 if(boom){o.dead=true;if(o.k==='plate')for(const q of R.objs)if(q.k==='plate'&&q.z===o.z)q.dead=true;const v=tech(o.k==='plate'?60:30);combo();if(o.k==='brit')R.gems++;R.shake=Math.max(R.shake,3);popup(R.x,R.y,'粉砕',v);SFX.break();FX.smash(o);return}
 if(R.inv>0)return;o.dead=o.k!=='seg'&&o.k!=='jet';if(o.k==='plate')for(const q of R.objs)if(q.k==='plate'&&q.z===o.z)q.dead=true;R.setHit=true;hurt(HPAIN[o.k]||15,cause);R.vy*=.55;R.combo=0;R.stop=.07;FX.smash(o,1)}
function miss(o,gap){if(o.nm||R.inv>0)return;o.nm=1;const v=tech(o.k==='plate'||o.k==='beam'?40:30);combo();gauge(6);popup(R.x,R.y+.9,'紙一重',v);SFX.near();R.near1=.25}
const angIn=(a,s,sp)=>{let d=((a-s)%TAU+TAU)%TAU;return d<sp?Math.min(d,sp-d):-Math.min(d-sp,TAU-d)};
function plateHit(o){const r=Math.hypot(R.x,R.y);if(o.sh==='hole'){const d=Math.hypot(R.x-Math.cos(o.a)*2.3,R.y-Math.sin(o.a)*2.3);return d-2.05+PR*.75}const m=angIn(Math.atan2(R.y,R.x),o.a,PLATE[o.sh].sp);return m>0?Math.min(r,m*r)+PR*.6:Math.max(-r,m*r)+PR*.75}
function updateFall(dt){
 const w=worldAt(Math.max(0,R.d));
 if(w.id!==R.world){R.world=w.id;enterWorld(w)}
 R.comboT-=dt;if(R.comboT<=0&&R.combo)R.combo=0;if(R.met>0){R.met-=dt;if(R.met<=0){R.met=0;R.inv=Math.max(R.inv,1)}}
 // 横移動
 if(!IN.drag){const kx=(IN.r?1:0)-(IN.l?1:0),ky=(IN.u?1:0)-(IN.dn?1:0);R.tx+=kx*9*dt;R.ty+=ky*9*dt}
 if(w.mag){R.magT+=dt;if(R.magT>6.5){R.magT=0;R.magDir*=-1;R.magWarn=1.2;toast(R.magDir>0?'磁場反転 →':'← 磁場反転',1.1);SFX.tick()}R.tx+=R.magDir*1.55*dt*(R.magT<.5?.2:1)}
 {const l=Math.hypot(R.tx,R.ty);if(l>REACH){R.tx*=REACH/l;R.ty*=REACH/l}}
 const px=R.x,py=R.y;R.x=damp(R.x,R.tx,15,dt);R.y=damp(R.y,R.ty,15,dt);R.vx=(R.x-px)/dt;R.vy2=(R.y-py)/dt;
 // 速度
 const brake=IN.brake&&R.met<=0,dive=IN.dive&&!brake;R.para=brake;R.dive=dive;let near=null;
 for(const c of R.caves){if(c.state!=='pending')continue;const z=c.y-R.d;if(z>0&&z<150)R.caveSeen=c;if(z>0&&z<46&&R.x*c.side>1.3)near=c;
  if(z<=.6&&z>-4&&Math.hypot(R.x-c.side*3.1,R.y)<1.95&&R.met<=0){enterCave(c);return}
  if(z<-4){c.state='skipped';if(R.vy>30){R.gems+=2;R.divebonus++;popup(R.x,R.y+1,'DIVE 続行','💎+2');SFX.dive()}}}
 R.near=near;let target=w.v*(1+.12*(R.d-w.d0)/w.len);if(R.met>0)target*=2.1;else if(brake)target=15-2*SV.upg.para;else if(dive)target*=DIVE_MUL;if(R.buffRamen>0){target*=1.5;R.buffRamen-=dt}if(near&&!dive)target=Math.min(target,17);R.boost=Math.max(0,R.boost-dt*9);
 R.vy=damp(R.vy,target,brake||near?3.4:R.vy>target?1.6:2.2,dt);const v=R.vy+R.boost,d0=R.d;R.d+=v*dt;R.spd=v;if(dive&&R.met<=0){R.diveT+=dt;if(R.diveT>1){R.diveT-=1;R.tech+=12*tierN()}}
 // 熱と圧力
 if(w.heat){R.heat=Math.min(100,R.heat+w.heat*(1-.22*SV.upg.heat)*(R.eq.heat?.6:1)*dt);if(R.heat>=100)drain(7*dt,'heat')}else R.heat=Math.max(0,R.heat-15*dt);if(w.press&&!R.eq.shield)drain(w.press*dt,'press');if(R.mode!=='fall')return;
 while(R.ann.length&&R.d>R.ann[0].z){const a=R.ann.shift();big(a.t,a.s);SFX.warn();R.setHit=false;if(a.t[0]==='マ')SFX.roar()}
 spawn();const magR=R.eq.magnet||R.met>0?4.4:1.25+.8*SV.upg.mag;
 for(const o of R.objs){if(o.dead)continue;const z=o.z-R.d,z0=o.z-d0;if(z<-14){o.dead=true;continue}if(z>90&&o.k!=='seg')continue;
  switch(o.k){
  case'gem':{if(o.orb){const a=o.orb[0]+R.t*.55*o.orb[2],[x,y]=polar(a,o.orb[1]);o.x=x;o.y=y}const dx=o.x-R.x,dy=o.y-R.y,q=Math.hypot(dx,dy);if(z<9&&z>-3&&q<magR){const k=Math.min(1,dt*12);o.x-=dx*k;o.y-=dy*k;o.z-=z*k;o.orb=null}if(q<1&&Math.abs(z)<1.3||q<1&&z0>0&&z<=0){o.dead=true;R.gems++;R.comboT=Math.max(R.comboT,2.4);if(++R.gemRun%5===0)combo();gauge(1.6);SFX.gem(R.gemRun);FX.gem(o)}break}
  case'heart':if(Math.hypot(o.x-R.x,o.y-R.y)<1.4&&Math.abs(z)<1.5){o.dead=true;R.hp=Math.min(maxHp(),R.hp+25);popup(R.x,R.y,'回復','HP+25','green');SFX.chest()}break;
  case'ring':if(z0>0&&z<=0){const q=Math.hypot(o.x-R.x,o.y-R.y);if(q<1.7){o.dead=true;R.boost=Math.min(30,R.boost+16);R.ringN=(R.ringN||0)+1;const v=tech(50);combo(2);gauge(10);popup(R.x,R.y+.8,'加速',v,'cyan');SFX.ring(R.ringN);FX.ring(o)}else R.ringN=0}break;
  case'rock':case'brit':case'crysR':case'iron':{if(o.k==='iron'&&w.mag&&z<70){o.vx=lerp(o.vx||0,R.magDir*1.5,dt);o.x+=o.vx*dt;const l=Math.hypot(o.x,o.y);if(l>4.8){o.x*=4.8/l;o.y*=4.8/l}}const q=Math.hypot(o.x-R.x,o.y-R.y)-o.r*.92-PR;if(Math.abs(z)<o.r*.8||z0>0&&z<=0){if(q<0)impact(o,o.k==='crysR'?'shard':o.k==='iron'?'iron':'rock');else if(q<.75&&z<=0)miss(o)}break}
  case'lava':case'golem':{o.a+=o.va*dt;o.x=Math.cos(o.a)*o.ra;o.y=Math.sin(o.a)*o.ra;const q=Math.hypot(o.x-R.x,o.y-R.y)-o.r*.92-PR;if(Math.abs(z)<o.r*.7||z0>0&&z<=0){if(q<0)impact(o,o.k==='lava'?'lava':'cr');else if(q<.75&&z<=0)miss(o)}break}
  case'seg':{const a=o.ph+R.t*.55*o.s;o.x=Math.cos(a)*2.55;o.y=Math.sin(a)*2.55;const q=Math.hypot(o.x-R.x,o.y-R.y)-o.r-PR*.8;if(Math.abs(z)<1||z0>0&&z<=0){if(q<0)impact(o,'dragon');else if(q<.8&&z<=0&&o.i%4===0)miss(o)}break}
  case'shard':{o.rot+=o.vr*dt;const c=Math.cos(o.rot),s=Math.sin(o.rot),dx=R.x-o.x,dy=R.y-o.y,lx=Math.abs(dx*c+dy*s),ly=Math.abs(-dx*s+dy*c);if(Math.abs(z)<.5||z0>0&&z<=0){const q=Math.max(lx-.35-PR,ly-2.3-PR*.5);if(q<0)impact(o,'shard');else if(q<.7&&z<=0)miss(o)}break}
  case'beam':if(Math.abs(z)<.5||z0>0&&z<=0){const q=Math.abs(-R.x*Math.sin(o.a)+R.y*Math.cos(o.a)-o.p)-.55-PR;if(q<0)impact(o,o.w===2?'shard':o.w===3?'lava':'rock');else if(q<.7&&z<=0)miss(o)}break;
  case'plate':o.a+=o.vr*dt;if(z0>.4&&z<=.4){const q=plateHit(o);if(q>0)impact(o,o.w>=4?'gate':'rock');else if(q>-.7&&!o.mate)miss(o)}break;
  case'jet':{o.on=o.lava||Math.sin(R.t*2.6+o.ph)>-.1;o.warn=!o.on&&Math.sin(R.t*2.6+o.ph+.7)>-.1;if(!o.on)break;const c=Math.cos(o.a),s=Math.sin(o.a),al=R.x*c+R.y*s,pe=Math.abs(-R.x*s+R.y*c),q=Math.max(pe-.62-PR*.7,(6.4-o.len)-al);if(Math.abs(z)<.6||z0>0&&z<=0){if(q<0)impact(o,o.lava?'lava':'vent');else if(q<.6&&z<=0)miss(o)}break}
  case'crust':if(!o.warned&&z<70){o.warned=1;R.inv=Math.max(R.inv,.1)}if(z<26)R.auto=1;if(z0>0&&z<=0){o.dead=true;R.auto=0;FX.crust(o);R.shake=11;R.flash=.9;R.stop=.12;SFX.smash()}break;
  case'end':if(z<=0){o.dead=true;const v=tech(R.setHit?150:400);combo(3);gauge(20);big(o.name+' 突破',R.setHit?`技 +${v}`:`無傷！ 技 +${v}`);SFX.win()}break}
  if(R.mode!=='fall')return}
 R.objs=R.objs.filter(o=>!o.dead);R.caves=R.caves.filter(c=>c.y>R.d-20||c.state==='in');if(R.d>=TOTAL)reachCore()}
function enterWorld(w){big(w.name,`第${w.id}層　${WTIP[w.id]}`,1);SFX.world();if(!R.worldsReached[w.id]){R.worldsReached[w.id]=true;R.mat+=1;R.tech+=200;R.hp=Math.min(maxHp(),R.hp+15);popup(R.x,R.y+1,'地層突破','🪨+1','gold')}}
/* ---------------- cave mode ---------------- */
function enterCave(c) {
  c.state = 'in'; R.caveCount++;
  R.cave = { c, desc: c.desc, px: 40, py: 0, vx: 0, vy: 0, onG: true, coyote: 0, safe: 40, camX: 0, t: 0, face: 1, act: null, challenge: false };
  R.cave.camX = c.desc.wall ? -70 : 0;
  R.mode = 'cave'; R.vx = 0; R.stop = 0; SFX.cave(); buildCave(c); setPad();
  toast(c.desc.special ? '🛰️ 特別な洞窟を発見！' : R.caveCount === 1 ? 'ボールを上にはじく／● でジャンプ！' : '洞窟を探索！ 出口のポータルをめざせ', 1.8);
}
function exitCave() {
  const k = R.cave, c = k.c; leaveCave();
  c.state = 'done'; R.caveTime += k.t;
  if (k.challenge) { R.rare++; addDisc('ev_toll', EVENTS.toll.name, false); toast('抜け道突破！ レア報酬 +100点', 1.8); }
  R.mode = 'fall'; R.cave = null; R.d = c.y + 5; R.x = R.tx = c.side * 2.4; R.y = R.ty = 0; R.vy = 18; R.vx = 0; R.inv = 1.2; R.combo = 0; setPad();
  SFX.exit(); toast('ふたたび落下！', 1.2);
}
const groundAt = (C, x) => C.ground.some(([a, b]) => x > a && x < b);
function updateCave(dt) {
  const k = R.cave, C = k.desc;
  k.t += dt;
  R.heat = Math.max(0, R.heat - 12 * dt); // caves are cool: a reason to DISCOVER in the deep worlds
  const ax = axisX();
  k.vx = lerp(k.vx, ax * 195, Math.min(1, dt * (k.onG ? 14 : 6)));
  if (ax) k.face = Math.sign(ax);
  // interactables
  k.act = null;
  const near = (x, r = 34) => Math.abs(k.px - x) < r && k.py > -60;
  if (C.chest && !C.chest.open && near(C.chest.x)) k.act = { k: 'chest' };
  else if (C.ev && !C.ev.used && near(C.ev.x, 40)) k.act = { k: 'ev' };
  else if (C.wall && !C.wall.broken && k.px < C.wall.x + 60 && k.py > -50) k.act = { k: 'wall' };
  $('actLbl').textContent = k.act ? (k.act.k === 'wall' ? (R.eq.drill ? '掘る' : '調べる') : '調べる') : 'ジャンプ';
  if (IN.actEdge || IN.stickJump) {
    if (IN.actEdge && k.act) interact(k.act.k);
    else if (k.onG || k.coyote > 0) { k.vy = -610; k.onG = false; k.coyote = 0; SFX.jump(); }
  }
  if (IN.actUp && k.vy < -260) k.vy = -260; // variable jump height
  k.vy += 1650 * dt; if (k.vy > 900) k.vy = 900;
  const ox = k.px, oy = k.py;
  k.px += k.vx * dt;
  const minX = C.wall ? (C.wall.broken ? -200 : C.wall.x + 16) : 12;
  k.px = clamp(k.px, minX, C.exit.x + 24);
  k.py += k.vy * dt;
  // landing on ground / one-way platforms
  const wasG = k.onG; k.onG = false;
  if (k.vy >= 0) {
    if (oy <= 0.5 && k.py >= 0 && groundAt(C, k.px)) { k.py = 0; k.vy = 0; k.onG = true; k.safe = k.px; }
    for (const p of C.plats) if (oy <= p.y + .5 && k.py >= p.y && Math.abs(k.px - p.x) < p.w / 2) { k.py = p.y; k.vy = 0; k.onG = true; }
  }
  if (k.onG && !wasG && oy < -10) SFX.land();
  k.coyote = k.onG ? .1 : Math.max(0, k.coyote - dt);
  if (k.py > 380) { hurt(10, 'pit'); if (R.mode === 'dead') return; k.px = k.safe; k.py = -20; k.vy = 0; k.vx = 0; }
  // gems
  const magR = R.eq.magnet ? 140 : 30 + 25 * SV.upg.mag;
  for (const g of C.gems) { if (g.got) continue; const dx = g.x - k.px, dy = g.y - (k.py - 18), dd = Math.hypot(dx, dy);
    if (dd < magR) { g.x -= dx * Math.min(1, dt * 6); g.y -= dy * Math.min(1, dt * 6); }
    if (dd < 22) { g.got = true; R.gems++; SFX.gem(k.gn = (k.gn || 0) + 1); burst(g.x, g.y, 5, '#cff'); } }
  // hazards
  for (const s of C.spikes) if (Math.abs(k.px - s.x) < 20 && k.py > -16) { hurt(15, 'spike'); k.vy = -420; k.vx = -k.face * 150; }
  for (const v of C.vents) { v.on = Math.sin(k.t * 2.4 + v.ph) > .2; if (v.on && Math.abs(k.px - v.x) < 16 && k.py > -120) { hurt(10, 'vent'); k.vy = Math.min(k.vy, -380); } }
  for (const wk of C.walkers) {
    if (!wk.alive) continue;
    wk.x += wk.dir * wk.sp * dt; if (wk.x < wk.x0 || wk.x > wk.x1) wk.dir *= -1;
    if (Math.abs(k.px - wk.x) < 24 && k.py > -46 && k.py < 6) {
      if (k.vy > 50 && k.py < -24) { wk.alive = false; k.vy = -480; R.gems += 2; pop('ふみつけ！ 💎+2', wk.x, -40, '#ffc83d'); SFX.break(); }
      else { hurt(15, 'cr'); k.vx = (k.px < wk.x ? -1 : 1) * 260; k.vy = -300; }
    }
  }
  // checkpoint
  if (C.cp && !C.cp.got && Math.abs(k.px - C.cp.x) < 22 && k.py > -50) {
    C.cp.got = true; R.cp = { d: k.c.y + 5, x: k.c.side * 2.4 };
    toast('🚩 チェックポイント！', 1.6); SFX.chest();
  }
  // secret
  const S = C.secret;
  if (S && !S.got) {
    const hit = S.via === 'wall' ? (C.wall.broken && k.px < S.x + 30) : (Math.abs(k.px - S.x) < 26 && Math.abs(k.py - (S.y + 30)) < 30);
    if (hit) foundSecret(S);
  }
  // exit
  if (Math.abs(k.px - C.exit.x) < 30 && k.py > -260) exitCave();
  k.camX = clamp(k.px, 0, C.len);
}
function foundSecret(S) {
  S.got = true;
  const freshArea = !SV.secrets[S.id];
  SV.secrets[S.id] = true; save();
  addDisc(S.id, S.name, true);
  if (freshArea) R.secNew++;
  R.gems += 15; R.mat += 1;
  SFX.win(); burst(R.cave.px, -30, 30, '#ffe680', 200);
  openModal({ title: '秘密エリア発見！', pic: S.e, ns: 'SECRET AREA', text: `${S.name}にたどり着いた。${freshArea ? '<br><b style="color:#ffc83d">初発見ボーナス +500点</b>' : ''}`,
    result: 'レア発見 +100点 ・ 💎+15 ・ 🪨+1', choices: [['やったー！', () => null]] });
}
function interact(kind) {
  const k = R.cave, C = k.desc;
  if (kind === 'chest') {
    C.chest.open = true; SFX.chest(); burst(C.chest.x, -20, 20, '#ffd76a');
    const ct = C.chest.content; let msg, pic = '📦', title = '宝箱を開けた！';
    if (ct.k === 'equip') {
      R.eq[ct.id] = true; const E = EQUIP[ct.id]; pic = `<img src="assets/equipment/${E.img}.png" alt="">`; title = E.name + 'を手に入れた！';
      msg = E.desc; const fresh = addDisc('eq_' + ct.id, E.name, ct.rare);
      if (ct.id === 'drill') msg += '<br>落下中のひびの岩を砕き、洞窟の秘密の壁も掘れる！';
      if (fresh) msg += '<br><small>📖 図鑑に登録</small>';
    } else if (ct.k === 'gems') { R.gems += ct.n; msg = `宝石 💎×${ct.n}`; }
    else if (ct.k === 'mat') { R.mat += ct.n; msg = `強化素材 🪨×${ct.n}（失敗しても残る）`; }
    else { R.hp = Math.min(maxHp(), R.hp + 40); msg = 'ハート！ HP+40'; }
    if (!SIM.on) setTimeout(() => { if (G.state === 'play') openModal({ title, pic, text: msg, choices: [['OK', () => null]] }); }, 420);
  } else if (kind === 'ev') {
    C.ev.used = true; runEvent(C.ev.id);
  } else if (kind === 'wall') {
    if (R.eq.drill) { C.wall.broken = true; SFX.break(); burst(C.wall.x, -40, 30, '#b9a', 200); toast('ドリルで壁を掘った！ 奥に何かある…', 1.8); }
    else toast('奥から風が…ドリルブーツがあれば掘れそう', 2);
  }
}

/* ---------------- events ---------------- */
function runEvent(id) {
  const E = EVENTS[id]; SFX.event();
  const fresh = addDisc('ev_' + id, E.name, E.rare);
  const pic = E.img ? `<img src="assets/${id === 'mole' ? 'npcs' : 'events'}/${E.img}.png" alt="">` : E.e;
  const base = { title: E.name, pic, ns: (E.ns ? '無厘頭イベント' : E.rare ? 'レア発見' : 'イベント') + (fresh ? ' ・ 図鑑に新登録' : ''), text: E.text };
  const pay = (n, f) => () => { if (R.gems < n) return '宝石が足りない…'; R.gems -= n; return f(); };
  const C = {
    ramen: [['替え玉を頼む（💎5）', pay(5, () => { R.ramen++; R.buffRamen = 14; return 'ズルズル完食！ 次の落下は速度2倍（14秒）'; })], ['ごちそうさま', () => 'またのお越しを']],
    sunglasses: [['かけてみる', () => { R.eq.sunglasses = true; return '暗闇がよく見える！ 深部の暗さが軽くなった'; }]],
    toll: [['払う（💎10）→ 安全＋回復', pay(10, () => { R.hp = Math.min(maxHp(), R.hp + 30); return '「まいど！」HP+30。安全に通れた'; })],
      ['抜け道に挑戦（危険・レア報酬）', () => { const k = R.cave; k.challenge = true; const cx = k.desc.ev.x;
        for (let i = 1; i <= 3; i++) k.desc.spikes.push({ x: cx + 70 + i * 55 });
        k.desc.gems.push({ x: k.desc.exit.x - 30, y: -40, c: 'gem_gold' }, { x: k.desc.exit.x - 50, y: -40, c: 'gem_gold' });
        return 'トゲだらけの抜け道！ 出口まで突破すればレア報酬（+100点）'; }]],
    mole: [['ハート（💎8）HP+35', pay(8, () => { R.hp = Math.min(maxHp(), R.hp + 35); return 'HP+35'; })], ['強化素材（💎12）🪨+1', pay(12, () => { R.mat++; return '🪨+1（失敗しても残る）'; })],
      ...(!R.eq.magnet ? [['マグネット（💎20）', pay(20, () => { R.eq.magnet = true; addDisc('eq_magnet', EQUIP.magnet.name, true); return 'マグネット装備！ 宝石を吸い寄せる'; })]] : []), ['見るだけ', () => '「また来てね」']],
    onsen: [['ひとっ風呂', () => { R.hp = maxHp(); R.heat = 0; return 'HP全回復・熱ゼロ！'; }]],
    tablet: [['読み解く', () => 'レア発見！ +100点。コア探査装置が鍵らしい…']],
    penguin: [['励ます', () => { R.gems += 6; return 'お礼に宝石をくれた！ 💎+6'; }]],
    karaoke: [['熱唱する', () => { const s = 70 + (Math.random() * 30 | 0); R.gems += Math.round(s / 10); return `採点 ${s}点！ ご褒美 💎+${Math.round(s / 10)}`; }]],
    vending: [['買う（💎4）', pay(4, () => { const r = Math.random(); if (r < .3) { R.hp = Math.min(maxHp(), R.hp + 30); return '「マグマソーダ」HP+30'; } if (r < .55) { R.mat++; return '「謎の鉱石」🪨+1'; } R.gems += 12; return '当たり！ 宝石が12個出てきた 💎+12'; })], ['やめる', () => '…']],
    diamond: [['持っていく', () => { R.gems += 30; return '💎+30！ レア発見 +100点'; }]],
    mailbox: [['読む', () => { R.mat++; const b = Math.floor(SV.best.depth); return `「最深記録は ${fmt(b)} km。君ならもっと深く行ける」── 同封の 🪨+1`; }]],
    fossil: [['スケッチする', () => 'レア発見！ +100点']],
    lake: [['水を飲む', () => { R.hp = Math.min(maxHp(), R.hp + 20); R.heat = 0; return 'HP+20・熱ゼロ'; }]],
    whale: [['背中に乗る', () => { R.whale = true; return '鉄のクジラが深く運んでくれる！（出口から一気に深度+）'; }]],
    corelab: [['装置を持っていく', () => { R.eq.scanner = true; addDisc('eq_scanner', EQUIP.scanner.name, false); return 'コア探査装置を手に入れた！ これで中心の扉が開くはず'; }]]
  }[id] || [['OK', () => null]];
  openModal(Object.assign(base, { choices: C }));
}
function openModal(o) {
  G.state = 'modal'; setPlayUI(false);
  const card = $('modalCard');
  card.innerHTML = `${o.ns ? `<div class="ns">${o.ns}</div>` : ''}<div class="pic">${o.pic || ''}</div><h3>${o.title}</h3><p>${o.text || ''}</p>${o.result ? `<p class="res">${o.result}</p>` : ''}<div class="list" id="mChoices"></div>`;
  const box = card.querySelector('#mChoices');
  o.choices.forEach(([label, fn]) => {
    const b = document.createElement('button'); b.className = 'btn sub'; b.type = 'button'; b.textContent = label;
    b.onclick = () => {
      const res = fn();
      if (res) { card.querySelector('.list').innerHTML = `<p class="res">${res}</p>`; const okb = document.createElement('button'); okb.className = 'btn'; okb.type = 'button'; okb.textContent = 'つづける'; okb.onclick = closeModal; card.querySelector('.list').appendChild(okb); okb.focus(); }
      else closeModal();
    };
    box.appendChild(b);
  });
  show('scrModal'); setTimeout(() => { const f = box.querySelector('button'); f && f.focus({ preventScroll: true }); }, 30);
}
function closeModal() {
  show(null); G.state = 'play'; setPlayUI(true); IN.actEdge = false; IN.act = false;
  if (R.whale && R.mode === 'cave') { R.whale = false; exitCave(); whaleRide(); toast('🐋 一気に深く！', 1.5); }
}

/* ---------------- core / ending / result ---------------- */
function reachCore() {
  if (R.mode === 'end') return;
  R.mode = 'end'; R.d = TOTAL;
  const end = R.ramen >= 3 ? 'ramen' : R.eq.scanner ? 'true' : 'normal';
  R.ending = end; const E = ENDINGS[end];
  const fresh = !SV.disco['end_' + end]; addDisc('end_' + end, E.name, true);
  SV.endings[end] = true; save();
  SFX.win();
  R.met = 0; FX.core(end);
  setTimeout(() => openModal({ title: E.name, pic: E.e, ns: 'ENDING' + (fresh ? ' ・ 初到達' : ''), text: E.text, result: '地球の中心 6,371 km 到達！', choices: [['結果を見る', () => { setTimeout(finish, 50); return null; }]] }), 2600);
}
function finish() {
  G.state = 'result'; setPlayUI(false);
  const depth = Math.floor(kmAt(Math.max(0, R.d))), S = score();
  const newBest = S > SV.best.score, newDeep = depth > SV.best.depth;
  SV.best.score = Math.max(SV.best.score, S); SV.best.depth = Math.max(SV.best.depth, depth);
  SV.mat += R.mat; save();
  $('resTitle').textContent = R.ending ? '地球の中心に到達！' : (R.mode === 'dead' ? 'ダイブ終了' : 'リタイア');
  $('resEnding').textContent = R.ending ? `エンディング：${ENDINGS[R.ending].name}` : (CAUSE[R.lastHit] && R.mode === 'dead' ? '原因：' + CAUSE[R.lastHit][0] : '');
  $('resScore').innerHTML = fmt(S) + '<small> 点</small>' + (newBest ? '<div style="font-size:14px;color:#5fdc9b">ハイスコア更新！</div>' : '');
  $('rDepth').textContent = fmt(depth) + (newDeep ? '' : ''); $('rGems').textContent = R.gems; $('rRare').textContent = `${R.rare} / ${R.secNew}`;
  const disc = R.disc.length ? R.disc.map(d => `${d.rare ? '★' : '・'}${d.name}${d.fresh ? ' <b>NEW</b>' : ''}`).join('<br>') : 'まだ何も発見していない…洞窟に入ってみよう';
  $('rDisc').innerHTML = `<b>今回の発見（${R.disc.length}）</b><br>${disc}<br><span style="color:var(--mute)">洞窟 ${R.caveCount}回 ・ DIVE ${R.divebonus}回 ・ 最大コンボ ${R.maxCombo} ・ 技 ${fmt(R.tech)} ・ 強化素材 🪨+${R.mat}</span>`;
  const nw = WORLDS.find(w => w.km0 > depth);
  const next = R.ending ? (R.ending === 'true' ? `図鑑コンプリートをめざそう（${dexCount()} / ${DEX.length}）` : 'コア探査装置を見つけて「真のエンディング」へ（地球の中心の手前の洞窟に…）')
    : nw ? `次の目標：${nw.name}（${fmt(nw.km0)} km）に到達しよう` : 'もう少しで地球の中心！';
  $('rNext').innerHTML = `<b>NEXT</b>　${next}<br><span style="color:var(--mute)">最深 ${fmt(SV.best.depth)} km ・ ハイスコア ${fmt(SV.best.score)}</span>`;
  $('shareImg').src = shareImage(depth, S);
  show('scrResult');
}
function shareImage(depth, S) {
  const c = document.createElement('canvas'); c.width = 600; c.height = 820; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 820); gr.addColorStop(0, '#2a1830'); gr.addColorStop(.5, '#4a1a1a'); gr.addColorStop(1, '#1c1230'); g.fillStyle = gr; g.fillRect(0, 0, 600, 820);
  try { render(0); const k = Math.max(600 / canvas.width, 820 / canvas.height), w = canvas.width * k, h = canvas.height * k; g.drawImage(canvas, 300 - w / 2, 410 - h / 2, w, h); g.fillStyle = 'rgba(14,6,22,.62)'; g.fillRect(0, 0, 600, 820); } catch (e) {}
  g.textAlign = 'center'; g.fillStyle = '#ff6a2a'; g.font = '400 46px "Dela Gothic One",sans-serif'; g.fillText('FUJI EARTH', 300, 80);
  g.fillStyle = '#ffc83d'; g.fillText('DIVE KING', 300, 134);
  g.fillStyle = '#fff'; g.font = '800 26px "M PLUS Rounded 1c",sans-serif'; g.fillText(R.ending ? '🌏 地球の中心に到達！' : `深度 ${fmt(depth)} km まで潜った！`, 300, 200);
  g.font = '400 92px "Dela Gothic One",sans-serif'; g.fillStyle = '#ffc83d'; g.fillText(fmt(S), 300, 320);
  g.font = '800 22px "M PLUS Rounded 1c",sans-serif'; g.fillStyle = '#e8dcff'; g.fillText('SCORE', 300, 352);
  g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '800 24px "M PLUS Rounded 1c",sans-serif';
  [`💎 宝石 ${R.gems}`, `★ レア発見 ${R.rare}`, `🔓 新しい秘密 ${R.secNew}`, R.ending ? `🏁 ${ENDINGS[R.ending].name}` : `🪨 素材 +${R.mat}`].forEach((t, i) => g.fillText(t, 50, 420 + i * 40));
  g.font = '800 20px "M PLUS Rounded 1c",sans-serif'; g.fillStyle = '#ffc83d'; g.fillText('今回の発見', 50, 600);
  g.fillStyle = '#fff'; g.font = '500 19px "M PLUS Rounded 1c",sans-serif';
  (R.disc.slice(0, 5).map(d => (d.rare ? '★ ' : '・') + d.name)).forEach((t, i) => g.fillText(t, 60, 632 + i * 28));
  g.textAlign = 'center'; g.fillStyle = '#c7b8d8'; g.font = '700 18px "M PLUS Rounded 1c",sans-serif'; g.fillText('きみはどこまで潜れる？ #FUJIEARTHDIVEKING', 300, 795);
  try { return c.toDataURL('image/png'); } catch (e) { return ''; }
}
async function share() {
  const depth = Math.floor(kmAt(Math.max(0, R.d)));
  const txt = `FUJI EARTH DIVE KING で深度 ${fmt(depth)} km、スコア ${fmt(score())}！${R.disc.filter(d => d.rare).length ? ' レア発見：' + R.disc.filter(d => d.rare).map(d => d.name).slice(0, 3).join('・') : ''} #FUJIEARTHDIVEKING`;
  try {
    if (navigator.share) {
      const blob = await (await fetch($('shareImg').src)).blob(); const file = new File([blob], 'fuji-earth-dive.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ text: txt, files: [file] }); else await navigator.share({ text: txt });
      return;
    }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(txt); toast('共有文をコピーしました', 1.6); } catch (e) { toast('共有できませんでした', 1.6); }
}

const UPG = [
  { k: 'hp', name: '最大HP', img: 'heart', dir: 'items', max: 3, cost: [3, 6, 10], desc: l => `最大HP +20（現在 ${100 + 20 * l}）` },
  { k: 'heat', name: '耐熱スーツ', img: 'heat_suit', dir: 'equipment', max: 3, cost: [3, 6, 10], desc: l => `熱の上昇 -22%/Lv（現在 -${22 * l}%）` },
  { k: 'para', name: 'パラシュート', img: 'parachute', dir: 'equipment', max: 2, cost: [2, 5], desc: l => `減速がより強くなる（Lv${l}）` },
  { k: 'mag', name: '宝石レーダー', img: 'magnet', dir: 'equipment', max: 2, cost: [4, 8], desc: l => l >= 2 ? 'マグネットを最初から装備' : `宝石を吸い寄せる範囲アップ（Lv${l}）・Lv2でマグネット常備` },
  { k: 'shield', name: '高圧シールド', img: 'pressure_shield', dir: 'equipment', max: 1, cost: [12], desc: l => l ? '最初から装備（地球の中心の圧力に耐える）' : '最初から装備できるようになる' }
];
function renderUpg() {
  $('uMat').textContent = SV.mat; const box = $('upgList'); box.innerHTML = '';
  for (const u of UPG) {
    const l = SV.upg[u.k], c = u.cost[l], el = document.createElement('div'); el.className = 'item';
    el.innerHTML = `<img src="assets/${u.dir}/${u.img}.png" alt=""><div><b>${u.name} Lv${l}/${u.max}</b><small>${u.desc(l)}</small></div>`;
    const b = document.createElement('button'); b.type = 'button';
    if (l >= u.max) { b.textContent = 'MAX'; b.disabled = true; } else { b.textContent = `🪨${c} 強化`; b.disabled = SV.mat < c; b.onclick = () => { SV.mat -= c; SV.upg[u.k]++; save(); SFX.chest(); renderUpg(); }; }
    el.appendChild(b); box.appendChild(el);
  }
}
function renderDex() {
  const box = $('dexGrid'); box.innerHTML = ''; $('dexCount').textContent = `${dexCount()} / ${DEX.length}`;
  for (const d of DEX) {
    const got = SV.disco[d.id], el = document.createElement('div'); el.className = (got ? '' : 'no') + (d.rare ? ' rare' : '');
    const pic = got ? (d.img ? `<img src="assets/${d.id === 'ev_mole' ? 'npcs' : d.id.startsWith('eq_') ? 'equipment' : 'events'}/${d.img}.png" alt="" style="width:40px;height:40px">` : `<span class="e">${d.e || '❔'}</span>`) : '<span class="e">❔</span>';
    el.innerHTML = `${pic}<b>${got ? d.name : '？？？'}</b>${got ? (d.rare ? '★レア' : '') : ''}`;
    el.title = got ? d.desc : '未発見';
    box.appendChild(el);
  }
}
/* ===== 洞窟の3D ===== */
let CG=null;const CL={};
const caveRock=LOOK.map((L,i)=>std([0x86604e,0x3f6a90,0x6e3a30,0x7a6250,0x5c4c94][i],L.map===T_facet?.5:.9,{map:L.map,bumpMap:L.map,bumpScale:.08,emissive:L.em,emissiveMap:L.emap,emissiveIntensity:L.ei*.35}));
const uvBox=(w,h,d,x,y,z)=>{const g=new THREE.BoxGeometry(w,h,d,Math.max(1,Math.round(w*1.2)),Math.max(1,Math.round(h*.8)),2),p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const X=p.getX(i)+x,Y=p.getY(i)+y,Z=p.getZ(i)+z;const top=p.getY(i)>h/2-.01,e=(fbm(((X*.05)%1+1)%1,((Y*.09+Z*.13)%1+1)%1,6,9)-.5);if(!top){p.setX(i,p.getX(i)-Math.sign(p.getX(i))*(Math.abs(p.getX(i))>w/2-.01?Math.max(0,e)*.8:0));if(p.getZ(i)>0)p.setZ(i,p.getZ(i)+e*1.5)}else p.setY(i,p.getY(i)-(p.getZ(i)>d/2-.01?.1:0));if(Math.abs(n.getY(i))>.5)u.setXY(i,X*.14,Z*.14);else u.setXY(i,X*.14,Y*.14)}g.translate(x,y,z);g.computeVertexNormals();return g};
const mesh=(L,m=vmat(.7),p=CG)=>{const q=new THREE.Mesh(Array.isArray(L)?merge(L):L,m);q.castShadow=q.receiveShadow=true;p.add(q);return q};
const signTex=(t,bg='#8a2a18',fg='#ffe8b0',w=256,h=96)=>tex(w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=`900 ${h*.56}px "Dela Gothic One","Hiragino Sans",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,w/2,h*.54,w*.92)});
const sign=(t,w,h,x,y,z,p,bg,fg)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:signTex(t,bg,fg,256,Math.round(256*h/w))}));m.position.set(x,y,z);p.add(m);return m};
const lantern=(x,y,z,p,c=0xff5028)=>{const m=new THREE.Mesh(sph(.2,0,0,0,1,1.25,1),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);p.add(m);const g=glow(c,1.6,.6);g.position.set(x,y,z+.1);p.add(g)};
const glowM=(c,o)=>new THREE.MeshBasicMaterial(Object.assign({color:c},o));
const moleL=(x=0,y=0,z=0)=>[[sph(.42,x,y+.45,z,1,1.15,.9),0x5a4038],[sph(.3,x,y+1.02,z+.05,1,.92,1),0x6a4c40],[sph(.1,x,y+.98,z+.36,1.2,.9,1),0xff9a90],[sph(.035,x+.12,y+1.1,z+.3),0x100c0c],[sph(.035,x-.12,y+1.1,z+.3),0x100c0c],[sph(.31,x,y+1.14,z,1.02,.7,1.02),0xffc020],[cyl(.07,.07,.06,10,x,y+1.27,z+.27,Math.PI/2),0xfff6c0],[sph(.13,x+.4,y+.4,z+.2,1,.7,1.2),0xff9a90],[sph(.13,x-.4,y+.4,z+.2,1,.7,1.2),0xff9a90]];
const EVM={
 ramen(g){mesh([[box(2.6,.9,.8,0,.45,.1),0x8a5030],[box(2.8,.1,1,0,.94,.15),0xc08850],[cyl(.06,.06,2.4,8,-1.25,1.2,-.3),0x5a3420],[cyl(.06,.06,2.4,8,1.25,1.2,-.3),0x5a3420],[box(3.1,.14,1.5,0,2.42,0,.14),0x3a4a68],[box(2.7,1.5,.1,0,1.6,-.5),0x6a4028],[cyl(.2,.13,.16,16,-.6,1.07,.3),0xe83828],[cyl(.17,.17,.03,16,-.6,1.15,.3),0xf0c060],[cyl(.2,.13,.16,16,.1,1.07,.3),0xe83828],[cyl(.17,.17,.03,16,.1,1.15,.3),0xf0c060],...moleL(.75,.5,-.15)],undefined,g);for(let i=0;i<4;i++)mesh(box(.6,.5,.03,-.96+i*.64,2.08,.62),std(0xd03020,.9,{side:2}),g);sign('地下ラーメン',2.2,.5,0,2.72,.72,g);lantern(-1.55,1.9,.5,g);lantern(1.55,1.9,.5,g)},
 sunglasses(g){mesh([[at(rockGeo(.8,.2,1,5),0,.3,0),0x8a7a68],[cyl(.3,.3,.07,20,-.36,1.25,.2,Math.PI/2),0x101018],[cyl(.3,.3,.07,20,.36,1.25,.2,Math.PI/2),0x101018],[box(.2,.06,.06,0,1.32,.2),0xffc030],[box(.06,.06,.7,-.66,1.3,-.12),0xffc030],[box(.06,.06,.7,.66,1.3,-.12),0xffc030]],vmat(.2,{metalness:.3}),g)},
 toll(g){mesh([[box(1.1,1.9,.9,-.9,.95,-.2),0x4a68a0],[box(1.3,.14,1.1,-.9,1.95,-.2),0xf0c040],[box(.8,.6,.06,-.9,1.3,.27),0x1a2030],[cyl(.08,.08,1.1,10,.1,.55,.3),0xd0d4dc],[box(2.2,.13,.08,1.1,1,.3,0,0,.35),0xe83028],...moleL(-.9,.5,-.1)],undefined,g);sign('料金所',1.2,.42,-.9,2.3,.35,g,'#22345a','#fff')},
 mole(g){mesh([...moleL(0,0,0),[box(1.5,.6,.5,0,.3,.75),0x9a6838],[box(1.7,.08,.7,0,.63,.75),0xd8a058],[at(rockGeo(.16,.2,1,3),-.5,.8,.75),0x50d8ff],[sph(.13,-.1,.79,.75),0xff4060],[cyl(.1,.12,.25,10,.35,.8,.75),0x60e090]],undefined,g);sign('地底商店',1.4,.4,0,2,.2,g,'#3a2a18')},
 onsen(g){mesh([...Array.from({length:12},(_,i)=>[at(rockGeo(.32,.25,1,i+1),Math.cos(i/12*TAU)*1.5,.15,Math.sin(i/12*TAU)*.8+.1),0x8a8088]),[cyl(.4,.4,.02,4,0,-.5,0),0]],undefined,g);const w=mesh(cyl(1.45,1.45,.04,30,0,0,0).scale(1,1,.55).translate(0,.24,.1),std(0x50c8d8,.05,{emissive:0x208090,emissiveIntensity:.6}),g);sign('ゆ',.7,.7,0,1.9,-.6,g,'#2050a0','#fff');g.steam=1},
 tablet(g){mesh([[box(1.4,2.2,.35,0,1.1,0,-.06),0x8a9080],[box(1.9,.3,.8,0,.15,0),0x6a7068]],undefined,g);const t=tex(128,192,c=>{c.fillStyle='#0000';c.strokeStyle='#8affd8';c.lineWidth=4;for(let i=0;i<20;i++){const x=22+(i%4)*28,y=24+(i/4|0)*34;c.beginPath();c.moveTo(x-8,y+srnd(-9,9));c.lineTo(x+8,y+srnd(-9,9));c.lineTo(x+srnd(-8,8),y+11);c.stroke()}});const m=new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.9),glowM(0xffffff,{map:t,transparent:true}));m.position.set(0,1.12,.23);m.rotation.x=-.06;g.add(m)},
 penguin(g){mesh([[sph(.42,0,.55,0,1,1.3,.9),0x1c2438],[sph(.34,0,.5,.14,1,1.25,.8),0xf6f8ff],[sph(.28,0,1.15,0),0x1c2438],[sph(.1,.09,1.18,.22),0xffffff],[sph(.1,-.09,1.18,.22),0xffffff],[sph(.04,.09,1.18,.31),0x08080c],[sph(.04,-.09,1.18,.31),0x08080c],[at(new THREE.ConeGeometry(.07,.2,8),0,1.08,.36,Math.PI/2),0xffa020],[sph(.14,.17,.04,.15,1,.4,1.4),0xffa020],[sph(.14,-.17,.04,.15,1,.4,1.4),0xffa020],[tor(.27,.07,16,0,.95,0,Math.PI/2),0xe83838]],undefined,g);g.bob=1},
 karaoke(g){mesh([[box(2.6,.3,1.6,0,.15,-.1),0x5a2878],[box(.6,1.2,.5,-1.1,.9,-.4),0x20202c],[box(.6,1.2,.5,1.1,.9,-.4),0x20202c],[cyl(.2,.2,.05,16,-1.1,1.15,-.13,Math.PI/2),0x606078],[cyl(.2,.2,.05,16,1.1,1.15,-.13,Math.PI/2),0x606078],[cyl(.03,.03,1,8,.45,.8,.3),0xc0c4d0],[sph(.09,.45,1.35,.3),0x30303c],...moleL(0,.3,-.1)],undefined,g);sign('地底カラオケ',2.2,.5,0,2.4,-.3,g,'#d02880','#fff');const b=mesh(new THREE.IcosahedronGeometry(.3,1),std(0xffffff,.05,{metalness:1,envMapIntensity:3}),g);b.position.set(0,3.2,0);g.spin=b},
 vending(g){mesh([[box(1.2,2.1,.8,0,1.05,0),0xd83028],[box(1,.9,.04,0,1.5,.41),0x182030],...Array.from({length:8},(_,i)=>[cyl(.08,.08,.26,10,-.36+(i%4)*.24,1.68-(i>>2)*.4,.45),[0x50c0ff,0xffc030,0x60e080,0xff70a0][i%4]]),[box(.7,.22,.06,0,.35,.41),0x101014]],vmat(.35),g);const l=glow(0xfff0d0,2.6,.35);l.position.set(0,1.5,.6);g.add(l)},
 diamond(g){mesh([[at(rockGeo(.9,.2,1,5),0,.1,-.1),0x5a5068]],undefined,g);const d=merge([[new THREE.CylinderGeometry(.42,.75,.35,8,1).translate(0,.17,0),0xffffff],[new THREE.CylinderGeometry(.75,0,.95,8,1).translate(0,-.47,0),0xffffff]]).toNonIndexed();d.computeVertexNormals();const m=mesh(d,std(0xb0f0ff,.02,{metalness:.2,envMapIntensity:3,emissive:0x40a0c0,emissiveIntensity:.5}),g);m.position.y=1.75;g.spin=m;const l=glow(0x80e8ff,4,.5);l.position.y=1.7;g.add(l)},
 mailbox(g){mesh([[cyl(.42,.42,1.3,20,0,.95,0),0xd82820],[sph(.42,0,1.6,0,1,.6,1),0xd82820],[cyl(.5,.5,.1,20,0,1.6,0),0xb01c18],[box(.5,.08,.06,0,1.35,.41),0x180808],[cyl(.3,.34,.35,16,0,.17,0),0x404048]],vmat(.35),g);sign('〒',.4,.4,0,1,.44,g,'#d82820','#fff')},
 fossil(g){const L=[[at(rockGeo(1.3,.12,1,6).scale(1.5,1,.4),0,1,-.5),0x8a7458]];for(let i=0;i<9;i++){L.push([sph(.12,-1.3+i*.3,1.35+Math.sin(i*.4)*.25,.05),0xf4ecd8]);if(i>2&&i<8)L.push([tor(.38,.045,10,-1.3+i*.3,1,.05,0,Math.PI/2),0xeee4cc])}L.push([sph(.36,1.55,1.45,.1,1.4,.9,.7),0xf4ecd8],[box(.5,.12,.3,1.85,1.18,.1,0,0,-.1),0xe8dcc0],[sph(.09,1.6,1.55,.36),0x201810]);mesh(L,undefined,g)},
 lake(g){const w=mesh(cyl(1.9,1.9,.05,36,0,.03,.1).scale(1,1,.6),std(0x2090e0,.03,{metalness:.2,emissive:0x1060c0,emissiveIntensity:.9,envMapIntensity:2.4}),g);mesh([[at(spikeG(6,1.3,.2,8,0x90f0ff,0x50b0f0),-1.8,0,-.5),0xffffff],[at(spikeG(5,1,.2,9,0x90f0ff,0x50b0f0),1.9,0,-.4),0xffffff]],vmat(.15,{emissive:0x2090c0,emissiveIntensity:.5}),g);const l=glow(0x40b0ff,5,.4);l.position.y=.6;g.add(l)},
 whale(g){mesh([[sph(1.3,0,1.2,-.6,1.7,.85,.9,20),0x98a4b4],[sph(1.1,.3,.85,-.45,1.7,.6,.9,18),0xd8dce4],[sph(.09,1.4,1.3,.35),0x101018],[at(new THREE.ConeGeometry(.6,1.1,4),-2.4,1.9,-.6,0,0,.9),0x8490a0],[box(.9,.08,.4,.4,.7,.6,.3,0,-.4),0x8490a0]],vmat(.25,{metalness:.75,envMapIntensity:1.6}),g);g.bob=1},
 corelab(g){mesh([[box(3,1.8,.2,0,.9,-.7),0x50586c],[box(1.1,.9,.6,-.8,.45,0),0x3a4256],[cyl(.5,.6,.3,20,.7,.15,.1),0x687088],[tor(.42,.05,20,.7,1.2,.1),0xffc840],[tor(.42,.05,20,.7,1.2,.1,0,Math.PI/2),0xffc840]],vmat(.3,{metalness:.6}),g);sign('CORE LAB',1.6,.4,-.6,1.5,-.55,g,'#0a2030','#60f0ff');const m=mesh(new THREE.IcosahedronGeometry(.22,1),std(0xffffff,.1,{emissive:0xc080ff,emissiveIntensity:2}),g);m.position.set(.7,1.2,.1);g.spin=m;const l=glow(0xc090ff,3,.7);l.position.set(.7,1.2,.3);g.add(l)}};
const chestL=[[box(1,.55,.66,0,.28,0),0x8a4e22],[box(1.04,.08,.7,0,.52,0),0xe0a830],[box(.1,.58,.7,-.36,.29,0),0xe0a830],[box(.1,.58,.7,.36,.29,0),0xe0a830]],lidL=[[at(new THREE.CylinderGeometry(.35,.35,1,14,1,false,0,Math.PI),0,0,0,0,0,Math.PI/2).scale(1,.85,1).translate(0,0,.33),0x9a5a28],[box(.16,.22,.08,0,0,.68),0xffd850]];
const evCache={};
function buildCave(c){leaveCave();const C=c.desc,wi=C.wid-1,L=LOOK[wi];CG=new THREE.Group();scene.add(CG);const M=caveRock[wi],len=C.len*CU;_sd=(c.y|0)+3;CL.C=C;CL.wi=wi;
 const X0=-9,X1=len+13;const gs=C.ground.map(([a,b],i)=>[i?a*CU:X0,i<C.ground.length-1?b*CU:X1]);for(const[a,b]of gs){const w=b-a;mesh(uvBox(w,9,5.4,a+w/2,-4.5,-.6),M)}
 // 奥の壁と天井
 const bg=new THREE.PlaneGeometry(X1-X0+30,30,70,24),p=bg.attributes.position,u=bg.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,(fbm(((x*.021)%1+1)%1,((y*.03)%1+1)%1,8,14)-.5)*7);u.setXY(i,x*.09,y*.09)}bg.computeVertexNormals();const B=mesh(bg,new THREE.MeshStandardMaterial({color:_c.set(M.color).multiplyScalar(.62).getHex(),map:M.map,bumpMap:M.bumpMap,bumpScale:.12,roughness:.95,emissive:L.em,emissiveMap:L.emap,emissiveIntensity:L.ei*.45}));B.position.set((X0+X1)/2,4,-8);B.castShadow=false;
 const dc=[],N=Math.ceil((X1-X0)/1.5);for(let i=0;i<N;i++){const x=X0+i*1.5+srnd(-.6,.6);dc.push([at(new THREE.ConeGeometry(srnd(.3,.9),srnd(1.6,5),7),x,9.2-srnd(0,1.2),srnd(-6,-1.5),Math.PI,0,srnd(-.08,.08)),0xd0c8c0])}for(let i=0;i<N*.4;i++)dc.push([at(rockGeo(srnd(.5,1.3),.25,1,i+30),X0+srnd(0,X1-X0),srnd(-.2,.2),srnd(-5,-3)),0xc0b8b0]);mesh(dc,std(M.color.getHex(),.9,{vertexColors:true,map:M.map}));
 mesh(uvBox(X1-X0+20,6,8,(X0+X1)/2,12,-3),M);
 const dec=new THREE.InstancedMesh(decoGeo[wi],caveDeco[wi],22);for(let i=0;i<22;i++){const up=i%4===3;_o.position.set(X0+srnd(0,X1-X0),up?9:0,srnd(-5,-2.7));_o.rotation.set(up?Math.PI:0,srnd(0,6),0);_o.scale.setScalar(srnd(.45,1.1));_o.updateMatrix();dec.setMatrixAt(i,_o.matrix)}dec.frustumCulled=false;CG.add(dec);
 for(let i=0;i<8;i++){const g=glow(L.deep,srnd(4,9),.2);g.position.set(X0+srnd(0,X1-X0),srnd(0,6),srnd(-6,-4));CG.add(g)}
 const pit=new THREE.Mesh(new THREE.PlaneGeometry(X1-X0+20,14),new THREE.MeshBasicMaterial({map:glowTex,color:L.deep,transparent:true,depthWrite:false,opacity:.0}));CG.add(pit);const lava=new THREE.Mesh(new THREE.PlaneGeometry(X1-X0+20,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:_c.set(L.deep).multiplyScalar(.9).getHex(),map:T_facet}));lava.material.map=T_flow;lava.position.set((X0+X1)/2,-5.4,-1);CG.add(lava);
 CL.plats=C.plats.map(q=>mesh([[at(rockGeo(.6,.18,1,Math.abs(q.x|0)+2).scale(q.w*CU/1.25,.55,1),0,-.34,0),0xffffff],[box(q.w*CU,.12,1,0,-.06,0),q.crys?0x90f0ff:0xd8b890]],q.crys?std(0x80d0f0,.2,{vertexColors:true,emissive:0x2080b0,emissiveIntensity:.6}):std(M.color.getHex(),.85,{vertexColors:true,map:M.map})));CL.plats.forEach((m,i)=>m.position.set(C.plats[i].x*CU,-C.plats[i].y*CU,0));
 if(C.chest){const g=new THREE.Group();g.position.set(C.chest.x*CU,0,-.75);mesh(chestL,vmat(.45),g);const l=new THREE.Group();l.position.set(0,.55,-.33);mesh(lidL,vmat(.45),l);g.add(l);CG.add(g);const w=glow(0xffd860,2.6,.45);w.position.y=.8;g.add(w);CL.lid=l;CL.cg=w}else CL.lid=null;
 if(C.ev){const g=new THREE.Group();g.position.set(C.ev.x*CU,0,-1.1);(EVM[C.ev.id]||EVM.diamond)(g);CG.add(g);CL.ev=g;const l=new THREE.PointLight(0xffd8a0,1.3,8,1.5);l.position.set(C.ev.x*CU,3,1.6);CG.add(l)}else CL.ev=null;
 if(C.cp){const g=new THREE.Group();g.position.set(C.cp.x*CU,0,-.4);mesh([[cyl(.045,.045,2.1,8,0,1.05,0),0xe8e8f0]],undefined,g);CL.flag=mesh(box(.8,.5,.04,.42,1.75,0),std(0x8a8a98,.8),g);CG.add(g)}else CL.flag=null;
 CL.wall=null;if(C.wall){CL.wall=mesh([[at(rockGeo(1.2,.18,1,91).scale(.55,1.9,1.3),0,1.6,0),0xb08a70],[at(rockGeo(.8,.2,1,92),.1,.5,.4),0x9a7860],[at(rockGeo(.7,.2,1,93),.1,3,.3),0xa88468]],std(0xffffff,.9,{vertexColors:true,emissive:0xffa030,emissiveMap:T_lava,emissiveIntensity:1.4}));CL.wall.position.set(C.wall.x*CU,0,0)}
 if(C.secret){const g=new THREE.Group();g.position.set(C.secret.x*CU,C.secret.via==='wall'?1.1:-C.secret.y*CU,0);const m=mesh(new THREE.OctahedronGeometry(.42,0),std(0xfff0a0,.1,{emissive:0xffc020,emissiveIntensity:1.3}),g);g.add(glow(0xffe080,3.4,.8));CG.add(g);CL.sec=g;CL.secM=m}else CL.sec=null;
 const e=gateM[0];CL.exit=e;C.vm=C.vents.map(()=>{const g=new THREE.Group(),m=new THREE.MeshBasicMaterial(additive({map:jetTex,color:0xffe0c0,opacity:.8})),a=new THREE.Mesh(new THREE.PlaneGeometry(1,3.2).translate(0,1.6,0),m);g.add(a);g.mt=m;CG.add(g);mesh(cyl(.3,.5,.3,10,0,.1,0),std(0x6a4a40,.8),g);return g});
 CL.cam=null;R.fade=1}
const caveDeco=decoMats.map((m,i)=>i===0?std(0x7a5040,.9):vmat(.2,{emissive:[0,0x1880b0,0x701800,0x302008,0x7040c0][i],emissiveIntensity:.55}));
function leaveCave(){if(!CG)return;scene.remove(CG);CG.traverse(o=>{if(o.geometry&&!decoGeo.includes(o.geometry))o.geometry.dispose();if(o.material&&!caveRock.includes(o.material)&&!caveDeco.includes(o.material)){if(o.material.map&&o.material.map.image&&o.material.map.image.height<=256&&o.material.map.isCanvasTexture&&![glowTex,T_rock,T_facet,T_flow,jetTex].includes(o.material.map))o.material.map.dispose();o.material.dispose()}});CG=null;gateM[0].visible=false;R.fade=1}
function drawCave(dt,t){const k=R.cave,C=k.desc,wi=C.wid-1,L=LOOK[wi],w=WORLDS[wi],x=k.px*CU,y=-k.py*CU,H=HERO;
 BEND.value.set(0,0);cam.up.set(0,1,0);const asp=cam.aspect,fov=asp<1?50:40;cam.fov=fov;const tn=Math.tan(fov*Math.PI/360),D=Math.max(asp<1?4.15/(tn*asp):4.3/tn,9);const tx=clamp(x+k.face*(asp<1?1:1.6),C.wall&&!C.wall.broken?1:-3.5,C.len*CU-.4),ty=clamp(y*.55,-1,4)+(asp<1?1.5:1.75);
 if(!CL.cam)CL.cam=[tx,ty];CL.cam[0]=damp(CL.cam[0],tx,4.5,dt);CL.cam[1]=damp(CL.cam[1],ty,4,dt);const sh=R.shake*.018;cam.position.set(CL.cam[0]+rnd(-sh,sh),CL.cam[1]+1.1+rnd(-sh,sh),D);cam.rotation.set(0,0,0);cam.lookAt(CL.cam[0],CL.cam[1]-(asp<1?.6:.2),0);cam.updateProjectionMatrix();
 const dk=w.dark*(R.eq.sunglasses?.3:1);scene.fog.color.set(L.cf);scene.background.set(L.cf);scene.fog.near=D+2;scene.fog.far=D+24;hemi.color.set(L.hemi[0]);hemi.groundColor.set(L.hemi[1]);hemi.intensity=1-dk*.9;sun.color.set(L.dir);sun.intensity=1.7-dk*1.7;sun.castShadow=true;sun.position.set(CL.cam[0]+4,12,9);sun.target.position.set(CL.cam[0],0,0);lampP.position.set(x+k.face*.5,y+1.6,1.7);lampP.intensity=1.2+dk*2.4;lampP.distance=13;deepL.position.set(CL.cam[0],-3.5,1);deepL.color.set(L.deep);deepL.intensity=1.1;deepL.distance=14;
 // 主人公
 const g=H.g;g.position.set(x,y+.68,0);g.scale.setScalar(.78);const sp=Math.abs(k.vx)/195,f=k.face,b=t*13;g.rotation.set(0,damp(g.rotation.y,f*(sp>.1?1.35:.75),12,dt),0);H.chute.visible=false;H.aura.material.opacity=0;H.drill.forEach(d=>d.visible=R.eq.drill);H.g.visible=!(R.inv>0&&Math.sin(R.t*40)>.3);
 if(!k.onG)pose(k.vy<0?[[.12,0,0],[-.2,0,0],[-2.5,0,.3],[-.4,0,0],[-1.6,0,-.4],[-.6,0,0],[-1.1,0,0],[1.3,0,0],[.35,0,0],[.7,0,0]]:[[.05,0,0],[.2,0,0],[-1.4,0,1.2],[-.5,0,0],[-1.4,0,-1.2],[-.5,0,0],[-.5,0,0],[.8,0,0],[.15,0,0],[.5,0,0]],1-Math.exp(-16*dt));
 else if(sp>.1){const s=Math.sin(b),c=Math.cos(b);pose([[.24*sp,0,0],[-.12,0,0],[-s*1.05,0,.15],[-1.3,0,0],[s*1.05,0,-.15],[-1.3,0,0],[s*1.05*sp-.1,0,0],[Math.max(0,c)*1.4*sp+.15,0,0],[-s*1.05*sp-.1,0,0],[Math.max(0,-c)*1.4*sp+.15,0,0]],.6);g.position.y+=Math.abs(c)*.05*sp;if(dt&&Math.random()<sp*.25)puffs(x-f*.2,y+.08,.1,0xc0a890,1,.5,{s:.35,a:.35})}
 else pose([[0,0,0],[Math.sin(t*1.7)*.06,Math.sin(t*.8)*.25,0],[.1,0,.18],[-.25,0,0],[.1,0,-.18],[-.25,0,0],[0,0,.05],[.05,0,0],[0,0,-.05],[.05,0,0]],.2);
 beginP();for(const q of C.gems)if(!q.got&&Math.abs(q.x*CU-CL.cam[0])<14){const X=q.x*CU,Y=-q.y*CU+Math.sin(t*3+q.x)*.05;put(I.gem,X,Y,0,1,0,t*2.4+q.x,0,L.gem);put(I.gemGl,X,Y,-.1,1.3,0,0,0,L.gem)}
 for(const s of C.spikes)for(const q of[-.3,0,.3])put(I.spike,s.x*CU+q,-.05,.1,q?.85:1.1,0,q*3,-q*.5,0xff9080);
 for(const q of C.walkers){if(!q.alive)continue;put(I.golem,q.x*CU,.55+Math.abs(Math.sin(t*6+q.x0))*.1,0,.5,0,q.dir*1.1,Math.sin(t*6)*.12);put(I.golemE,q.x*CU,.55+Math.abs(Math.sin(t*6+q.x0))*.1,0,.5,0,q.dir*1.1,Math.sin(t*6)*.12)}
 C.vents.forEach((v,i)=>{const m=C.vm[i];if(!m)return;m.position.set(v.x*CU,0,.1);const warn=!v.on&&Math.sin(k.t*2.4+v.ph+.6)>.2;m.children[0].visible=v.on||warn;m.children[0].scale.set(v.on?1:.5,v.on?1:.25,1);m.mt.opacity=v.on?.85:.4});jetTex.offset.y=-t*1.6;
 if(CL.lid)CL.lid.rotation.x=damp(CL.lid.rotation.x,C.chest.open?-1.9:0,8,dt),CL.cg.material.opacity=C.chest.open?.12:.4+.12*Math.sin(t*4);
 if(CL.ev){if(CL.ev.spin)CL.ev.spin.rotation.y=t*1.2;if(CL.ev.bob)CL.ev.position.y=Math.abs(Math.sin(t*2.2))*.08;if(CL.ev.steam&&Math.random()<.2)puffs(CL.ev.position.x+rnd(-1,1),.4,-.8,0xffffff,1,.3,{s:.8,a:.3,l:2})}
 if(CL.flag&&C.cp.got){CL.flag.material.color.set(0xff8020);CL.flag.material.emissive.set(0x802000);CL.flag.rotation.y=Math.sin(t*4)*.3}if(CL.wall)CL.wall.visible=!C.wall.broken;if(CL.sec){CL.sec.visible=!C.secret.got;CL.secM.rotation.y=t*2}
 const e=gateM[0];e.visible=true;e.position.set(C.exit.x*CU+.5,1.55,-.5);e.rotation.set(0,-.35,0);e.scale.setScalar(.85);e.s.rotation.z=-t*2.4;e.s.material.color.set(0x60ffc0);
 endP();if(dt&&Math.random()<.3)emit(spark,{x:CL.cam[0]+rnd(-6,6),y:rnd(-1,6),z:rnd(-3,2),vx:rnd(-.2,.2),vy:rnd(.1,.5),vz:0,g:0,l:2.4,s:rnd(.05,.13),r:_c.set(L.dust).r,G:_c.g,b:_c.b,d:0,a:.7});cloudTick(smoke,dt,0);cloudTick(spark,dt,0)}
/* ===== 表示 ===== */
const CAMD=7.4;let baseFov=74,PRk=1,tm=0,lastD=0;
function resize(){const r=$('app').getBoundingClientRect();VW=r.width||1;VH=r.height||1;const pr=Math.min(2,devicePixelRatio||1,Math.sqrt(3e6/(VW*VH)))*PRk;R3.setPixelRatio(pr);R3.setSize(VW,VH,false);cam.aspect=VW/VH;baseFov=VW<VH?74:58;cam.fov=baseFov;cam.updateProjectionMatrix();smoke.m.material.uniforms.k.value=spark.m.material.uniforms.k.value=VH*pr/(2*Math.tan(baseFov*Math.PI/360));if(window.__padReset)window.__padReset()}
addEventListener('resize',()=>{clearTimeout(resize.t);resize.t=setTimeout(resize,60)});
const rings=Array.from({length:7},()=>{const m=new THREE.Mesh(new THREE.RingGeometry(.9,1,44),new THREE.MeshBasicMaterial(additive({color:0xffffff})));m.visible=false;scene.add(m);return m});let ri=0;
function wave(x,y,z,c,s,d=.5){const m=rings[ri++%7];m.position.set(x,y,z);m.material.color.set(c);m.t=0;m.s=s;m.d=d;m.visible=true}
/* 演出 */
const OC={rock:0xb08870,brit:0xffb060,crysR:0x70d8ff,iron:0xffd890,lava:0xff6a20,golem:0xc09070,shard:0xd0a0ff,seg:0xff5020,jet:0xffa060};
const FX={gem(o){if(SIM.on)return;sparks(R.x,R.y,-.3,LOOK[R.world-1].gem,4,3,{vz:R.spd*.35})},
 ring(o){if(SIM.on)return;wave(R.x,R.y,-.5,0x60f0ff,5);wave(R.x,R.y,-.5,0xffffff,3,.35);sparks(R.x,R.y,0,0x80f4ff,22,9,{vz:12});R.flash=Math.max(R.flash,.15)},
 smash(o,h){if(SIM.on)return;const w=LOOK[(o.w||R.world)-1],c=OC[o.k]||w.gem;sparks(R.x,R.y,-.6,h?0xff8060:c,34,12,{vz:R.spd*.3,s:1.5});puffs(R.x,R.y,-.8,o.k==='lava'?0x40201a:0x9a8070,7,5,{vz:R.spd*.3,s:1.6});wave(R.x,R.y,-.3,h?0xff4030:0xffe0a0,4,.35);burstL.position.set(R.x,R.y,-1);burstL.color.set(c);burstL.intensity=6;const G=plateMats[(o.w||R.world)-1];for(let i=0;i<9;i++)DB.push({x:R.x+rnd(-1,1),y:R.y+rnd(-1,1),z:rnd(-1.5,0),vx:rnd(-7,7),vy:rnd(-7,7),vz:rnd(4,16),s:rnd(.2,.5),r:rnd(6),t:0,c})},
 meteor(){if(SIM.on)return;wave(R.x,R.y,-.5,0xffc040,8,.7);wave(R.x,R.y,-.5,0xff6020,5,.5);sparks(R.x,R.y,0,0xffb040,50,14,{vz:6,s:1.5})},
 crust(){if(SIM.on)return;wave(0,0,-1,0xffe0a0,13,.8);sparks(0,0,-1,0xffc070,90,20,{vz:18,s:2,l:1.6});puffs(0,0,-1,0xb09880,24,11,{vz:14,s:3,l:1.5});for(let i=0;i<34;i++){const a=rnd(TAU),r=rnd(.6,5.5);DB.push({x:Math.cos(a)*r,y:Math.sin(a)*r,z:rnd(-2,0),vx:Math.cos(a)*rnd(2,9),vy:Math.sin(a)*rnd(2,9),vz:rnd(2,15),s:rnd(.4,1.2),r:rnd(6),t:0,c:0xc0a088})}},
 whale(){big('鉄のクジラに乗った','一気に深くへ！')},core(){R.flash=1;R.coreT=0;R.shake=10}};
let DB=[];const dbP=pool(rockGeo(1,.25,0,66),std(0xffffff,.85),60);
/* 縦穴の描画 */
const stk=Array.from({length:80},()=>({a:rnd(TAU),r:rnd(1.9,5.8),z:rnd(-120,8)}));
function drawFall(dt,t){const g=R,d=g.d,spd=g.spd||0,H=HERO,intro=g.mode==='intro',end=g.mode==='end';const w=worldAt(Math.max(0,d)),L=LOOK[w.id-1];
 // 空気と光
 const under=smooth(-22,14,d),dk=w.dark*(g.eq.sunglasses?.35:1),K=1-Math.exp(-2.6*dt);
 if(d<30){scene.fog.color.set(0x9cc8ec).lerp(_c.set(L.fog),under);scene.fog.near=mix(420,20,under);scene.fog.far=mix(1300,L.far,under);hemi.color.set(0xe8f4ff).lerp(_c.set(L.hemi[0]),under);hemi.groundColor.set(0x8090a0).lerp(_c.set(L.hemi[1]),under);hemi.intensity=mix(.85,L.hemi[2],under);sun.color.set(0xfff0d8).lerp(_c.set(L.dir),under);sun.intensity=mix(1.9,L.sun,under)}
 else{scene.fog.color.lerp(_c.set(L.fog),K);scene.fog.near=20;scene.fog.far=damp(scene.fog.far,L.far-dk*30,2,dt);hemi.color.lerp(_c.set(L.hemi[0]),K);hemi.groundColor.lerp(_c.set(L.hemi[1]),K);hemi.intensity=damp(hemi.intensity,L.hemi[2]*(1-dk*.35),3,dt);sun.color.lerp(_c.set(L.dir),K);sun.intensity=damp(sun.intensity,L.sun,3,dt)}
 scene.background.copy(scene.fog.color);sun.castShadow=false;sun.position.set(d<0?60:5,d<0?-40:8,d<0?70:14);sun.target.position.set(0,0,-10);
 lampP.position.set(g.x,g.y,2.4);lampP.distance=24;lampP.intensity=(1.1+dk*2)*under;deepL.position.set(0,0,-34);deepL.color.set(L.deep);deepL.intensity=[1.8,.55,2.2,1.4,.5][w.id-1]*under;deepL.distance=70;
 // 地上
 surf.visible=d<26;surf.position.z=d;coreG.visible=d>TOTAL-420;if(coreG.visible){coreG.position.set(0,0,-(TOTAL+30-d));coreBall.rotation.set(t*.1,t*.16,0);coreR.forEach((m,i)=>m.rotation.set(t*.4*(i+1)*.5+i,t*.3+i*1.3,0))}
 const bk=under*.00062*(1-smooth(TOTAL-420,TOTAL-250,d));BEND.value.set(Math.sin(d/190)*bk,Math.cos(d/250)*bk*.8-bk*.1);
 const n0=Math.max(0,Math.floor((d-12)/PER));segs.forEach((s,i)=>{const n=n0+i,z=n*PER;s.visible=n>=0&&z<TOTAL-100;if(!s.visible)return;s.position.z=d-z;const wi=worldAt(z+1).id-1;if(s.wi!==wi){s.wi=wi;s.w.material=wallMats[wi];s.d.forEach((m,j)=>m.visible=j===wi)}});
 T_flow.offset.y=t*.12;wallMats[2].emissiveIntensity=2+.5*Math.sin(t*2.2);
 const az=-Math.min(170,TOTAL+40-d);abyss.position.set(bendX(az),bendY(az),az);abyss.material.color.set(L.deep);abyss.material.opacity=.85*under;abyss.scale.setScalar(44+Math.sin(t*3)*2);abyss.visible=d>-20&&!coreG.visible;
 // 物
 beginP();let pn=0,jn=0;gateM.forEach(m=>m.visible=false);crust.visible=false;
 for(const o of g.objs){if(o.dead)continue;const z=d-o.z;if(z>9||z<-215)continue;const bx=bendX(z),by=bendY(z),x=(o.x||0)+bx,y=(o.y||0)+by;
  switch(o.k){
  case'gem':put(I.gem,x,y,z,1.05,.5,t*2.6+o.z,0,LOOK[o.w-1].gem);put(I.gemGl,x,y,z-.05,1.5,0,0,0,LOOK[o.w-1].gem);break;
  case'heart':put(I.heart,x,y,z,1.5,0,Math.sin(t*2)*.5,0);put(I.gemGl,x,y,z-.1,3.4,0,0,0,0xff4070);break;
  case'ring':put(I.ring,x,y,z,1+.05*Math.sin(t*8+o.z),0,0,t*2);put(I.gemGl,x,y,z-.1,4.6,0,0,0,0x105a70);break;
  case'rock':case'brit':case'crysR':case'iron':put(I[o.k],x,y,z,o.r,o.rot+t*.4,o.rot*2+t*.3,o.rot);break;
  case'lava':put(I.lava,x,y,z,o.r,t+o.a,t*.7,0);put(I.gemGl,x,y,z+.3,o.r*4,0,0,0,0x702008);break;
  case'golem':put(I.golem,x,y,z,o.r*.95,0,Math.sin(t*2+o.z)*.4,Math.sin(t*3+o.z)*.25);put(I.golemE,x,y,z,o.r*.95,0,Math.sin(t*2+o.z)*.4,Math.sin(t*3+o.z)*.25);break;
  case'seg':if(o.head){put(I.seg,x,y,z,1.7,0,0,o.ph,0xffb090,1,1,1.25);put(I.golemE,x,y,z+.6,1.9,-.2,0,Math.sin(t*3)*.1,0xffe060);put(I.gemGl,x,y,z+.5,8,0,0,0,0x802008)}else put(I.seg,x,y,z,o.r,0,0,o.ph+t*.55*o.s-Math.PI/2);break;
  case'shard':put(I.shard,x,y,z,1.05,0,0,o.rot-Math.PI/2+Math.PI/2);break;
  case'beam':{const c=Math.cos(o.a),s=Math.sin(o.a),P=o.w===2||o.w===5?I.beamC:o.w===3?I.beamL:I.beam;put(P,bx-s*o.p,by+c*o.p,z,1,0,0,o.a-Math.PI/2,o.w===5?0xd0a0ff:undefined);break}
  case'plate':{const m=plateM[pn++];if(!m)break;m.visible=true;const S=PLATE[o.sh];if(m.sh!==o.sh){m.sh=o.sh;m.a.geometry=S.g;m.b.geometry=S.e}m.a.material=plateMats[o.w-1];m.b.material=edgeMat[o.w-1];m.position.set(bx,by,z);m.rotation.z=o.a;break}
  case'jet':{const m=jetM[jn++];if(!m)break;m.visible=true;m.position.set(bx+Math.cos(o.a)*6.5,by+Math.sin(o.a)*6.5,z);m.rotation.z=o.a+Math.PI/2;const f=o.on?1:o.warn?.3:0;o.f=damp(o.f===undefined?f:o.f,f,14,dt);for(const i of[0,1]){m.children[i].scale.set(o.on?1:.5,Math.max(.01,o.f*o.len/6.2),1);m.children[i].visible=o.f>.04}m.mt.color.set(o.lava?0xff5a10:R.world===2?0xa0f0ff:0xffd8b8);m.mt.opacity=o.lava?1:.85;break}
  case'crust':crust.visible=true;crust.position.set(bx,by,z);break}}
 for(;pn<plateM.length;pn++)plateM[pn].visible=false;for(;jn<jetM.length;jn++)jetM[jn].visible=false;jetTex.offset.y=-t*2;
 let gi=0;for(const c of g.caves){const z=d-c.y;if(c.state!=='pending'||z<-200||z>8||gi>1)continue;const m=gateM[gi++];m.visible=true;m.position.set(c.side*3.4+bendX(z),bendY(z),z);m.rotation.set(0,0,0);m.scale.setScalar(1+.03*Math.sin(t*5));m.s.rotation.z=-t*2.6;m.s.material.color.set(c.desc.special?0xffd040:0x50ffb0)}
 magM.forEach((m,i)=>{m.visible=!!w.mag&&g.mode==='fall'&&d<TOTAL-150;if(!m.visible)return;const z=-((i*17-d*.6)%119+119)%119;m.position.set(bendX(z),bendY(z),z);m.rotation.z=(g.magDir>0?-1.2:Math.PI-1.2);m.material.opacity=.25+.3*Math.sin(t*6+i);m.material.color.set(g.magDir>0?0x50a0ff:0xff70a0)});
 // 風
 if(spd>5&&!intro||d>-60)for(const s of stk){s.z+=spd*1.25*dt;if(s.z>9){s.z=-rnd(70,120);s.a=rnd(TAU);s.r=rnd(1.9,5.8)}put(I.streak,Math.cos(s.a)*s.r+bendX(s.z),Math.sin(s.a)*s.r+bendY(s.z),s.z,1,0,0,0,g.met>0?0xffb050:L.dust,1,1,clamp(spd*.055,.4,7))}
 DB=DB.filter(q=>{q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.t>1.4||q.z>8)return false;put(dbP,q.x,q.y,q.z,q.s*(1-q.t*.4),q.r+q.t*5,q.r+q.t*3,0,q.c);return true});endP();
 for(const m of rings){if(!m.visible)continue;m.t+=dt/m.d;if(m.t>=1){m.visible=false;continue}m.scale.setScalar(.2+m.s*(1-(1-m.t)**3));m.material.opacity=(1-m.t)*.9}
 // ダイバー
 const dv=g.dive||g.auto||g.met>0,br=g.para,bank=clamp(-g.vx*.05,-.75,.75),K2=1-Math.exp(-9*dt),f=Math.sin(t*15)*.05,f2=Math.cos(t*13)*.05;H.g.visible=!(g.inv>0&&g.met<=0&&g.inv<1.6&&!intro&&Math.sin(t*42)>.3);H.g.scale.setScalar(1);H.g.position.set(g.x,g.y-(dv?.1:.25),0);H.g.rotation.set(0,Math.PI,0);H.drill.forEach(q=>q.visible=g.eq.drill);
 if(dv)pose([[1.15+clamp(-g.vy2*.03,-.3,.3),0,-bank],[-.5,0,0],[.35+f,0,.25],[-.1,0,0],[.35-f,0,-.25],[-.1,0,0],[.12+f,0,.06],[.15,0,0],[.12-f,0,-.06],[.15,0,0]],K2);
 else if(br)pose([[-.2,0,-bank*.6],[.15,0,0],[.2+f,0,2.6],[0,0,.25],[.2-f,0,-2.6],[0,0,-.25],[-.35,0,.12],[.9+f,0,0],[-.3,0,-.12],[.8-f,0,0]],K2);
 else pose([[.22+clamp(-g.vy2*.035,-.4,.4),0,-bank],[-.35,Math.sin(t*.9)*.15,0],[.4+f,0,1.85+f2],[.3,0,.75],[.4-f,0,-1.85+f2],[.3,0,-.75],[.35+f2,0,.34],[.95+f,0,0],[.35-f2,0,-.34],[.95-f2,0,0]],K2);
 H.chute.visible=!!br&&g.mode==='fall';if(H.chute.visible){H.chute.rotation.set(-1.05+Math.sin(t*3)*.05,0,bank*.4);const s=damp(H.chute.scale.x,1,10,dt);H.chute.scale.setScalar(Math.max(.3,s))}else H.chute.scale.setScalar(.25);
 H.aura.material.opacity=g.met>0?.85:dv?.2:0;H.aura.material.color.set(g.met>0?0xff7a18:0x60c0ff);if(dt&&g.met>0){for(let i=0;i<3;i++)emit(spark,{x:g.x+rnd(-.5,.5),y:g.y+rnd(-.5,.5),z:.4,vx:rnd(-1,1),vy:rnd(-1,1),vz:rnd(6,14),g:0,l:.5,s:rnd(.3,.7),r:1.4,G:rnd(.35,.8),b:.1,d:0,a:.8,st:1})}
 // カメラ
 const sh=g.shake*.016+(spd>70?.02:0),bl=intro?ease(clamp((g.introT-1.5)/2)):1,pt=VW<VH;const fx=g.x*.6,fy=g.y*.6+(pt?-.55:-.1);
 if(end){hid('ctrl',true);hid('hint',true);g.coreT=(g.coreT||0)+dt;const a=g.coreT*.25;cam.up.set(0,1,0);cam.position.set(Math.sin(a)*5,1.5,7+g.coreT*.4);cam.lookAt(g.x*.5,g.y*.5,-12)}
 else if(bl<1){const a=-1.1+g.introT*.16,p=_v.set(Math.cos(a)*3.5,Math.sin(a)*3.5,5);cam.up.set(-Math.cos(a)*(1-bl),mix(-Math.sin(a),1,bl),0).normalize();cam.position.set(mix(p.x,fx,bl)+Math.sin(bl*Math.PI)*1.5,mix(p.y,fy,bl),mix(p.z,CAMD,bl));cam.lookAt(mix(p.x*(pt?.0:.0)-0,g.x*.72,bl),mix(0,g.y*.72+(pt?.1:0),bl),mix(-2.4,-6,bl))}
 else{cam.up.set(Math.sin(bank*.12),Math.cos(bank*.12),0);cam.position.set(fx+rnd(-sh,sh),fy+rnd(-sh,sh),CAMD);cam.lookAt(g.x*.72+rnd(-sh,sh),g.y*.72+(pt?-.1:0),-6)}
 const fv=baseFov*(1+(g.met>0?.2:dv?.11:br?-.05:0)+clamp((spd-40)/300,0,.1)+(g.boost>8?.05:0));cam.fov=damp(cam.fov,fv,5,dt);cam.updateProjectionMatrix();
 const dz=(d-lastD);cloudTick(smoke,dt,clamp(dz,0,3));cloudTick(spark,dt,clamp(dz,0,3)*.35)}
let titleS=null;
function render(dt){tm+=dt;burstL.intensity=damp(burstL.intensity,0,8,dt);let g=R;
 if(!g){if(!titleS){const p=SV.plays;newRun();titleS=R;SV.plays=p;save();titleS.d=-400;titleS.mode='intro';R=null}R=titleS;R.introT=1.2*Math.sin(tm*.12);R.t=tm;R.y=Math.sin(tm*1.3)*.15;drawFall(dt,tm);R=null;if(VW>VH)cam.setViewOffset(VW,VH,-VW*.26,0,VW,VH);R3.render(scene,cam);cam.clearViewOffset();return}
 const cv_=g.mode==='cave'&&g.cave;if(cv_){surf.visible=coreG.visible=abyss.visible=crust.visible=false;shaftG.visible=false;gateM[1].visible=false;for(const m of plateM.concat(jetM,magM,rings))m.visible=false;drawCave(dt,tm)}else{shaftG.visible=true;drawFall(dt,tm)}lastD=g.d;R3.render(scene,cam)}
/* ===== 計器 ===== */
const txt=(id,v)=>{const e=$(id);if(e.textContent!==v)e.textContent=v},css=(id,p,v)=>{const s=$(id).style;if(s[p]!==v)s[p]=v},hid=(id,v)=>{const e=$(id);if(e.hidden!==v)e.hidden=v};
$('gauge').innerHTML=WORLDS.map(w=>`<i style="background:${['#a8623c','#3aa0d0','#d8481c','#d89a38','#a878f0'][w.id-1]}"></i>`).join('')+'<b id="mark"></b>';
function hud(dt){const g=R,d=Math.max(0,g.d),km=kmAt(d),w=worldAt(d),c=g.mode==='cave';txt('hKm',fmt(km));txt('hLeft','中心まで '+fmt(CORE_KM-km)+' km');txt('hGem',String(g.gems));txt('hScore',fmt(score()));css('hpF','width',100*clamp(g.hp/maxHp())+'%');$('hp').classList.toggle('low',g.hp/maxHp()<.3);hid('heat',!(w.heat||g.heat>0));css('heatF','width',g.heat+'%');$('heat').classList.toggle('low',g.heat>=80);hid('press',!w.press);if(w.press){txt('press',g.eq.shield?'高圧シールド':'高圧！');$('press').classList.toggle('ok',g.eq.shield)}
 css('mark','top',(w.id-1+clamp((d-w.d0)/w.len))*20+'%');hid('gauge',c);hid('meteo',c);css('metF','width',(g.met>0?g.met/5*100:g.gau)+'%');$('meteo').classList.toggle('on',g.met>0);txt('metL',g.met>0?'流星中！':'流星');hid('combo',c||g.combo<3);txt('cbN',String(g.combo));txt('cbM','×'+tierN());css('cbT','transform',`scaleX(${clamp(g.comboT/4.2)})`);txt('spd',Math.round((g.spd||0)*7.2)+' km/h');hid('spd',c);
 let ch=g.caves.find(q=>q.state==='pending'&&q.y-d>0&&q.y-d<150);hid('chip',!ch||c);if(ch&&!c){const p=ch.desc.preview;$('chip').className=ch.side<0?'l':'r';const s=`${ch.side<0?'◀ ':''}洞窟 ${Math.ceil((ch.y-d)/10)*10}m${ch.side>0?' ▶':''}`;txt('chT',s);txt('chP',`💎${p.gems}${p.chest?' 📦':''}${p.ev?' ❗':''}${p.secret?' ❓':''}${ch.desc.special?' 🛰️':''}`)}
 const eq=Object.keys(EQUIP).filter(k=>k!=='para'&&g.eq[k]).join();if($('eq').dataset.k!==eq){$('eq').dataset.k=eq;$('eq').innerHTML=eq.split(',').filter(Boolean).map(k=>`<img src="assets/equipment/${EQUIP[k].img}.png" alt="${EQUIP[k].name}">`).join('')}
 txt('buff',g.buffRamen>0?`替え玉加速 ${Math.ceil(g.buffRamen)}秒`:'');if(c){const k=g.cave;css('prF','width',clamp(k.px/k.desc.exit.x)*100+'%')}hid('prog',!c);
 let h='';if(g.mode==='fall'&&SV.plays<=3&&g.d<TOTAL-200){h=g.hintT<4.5&&!g.hinted?'画面をドラッグして体を動かす':g.hintT<9?'「急降下」長押しで加速・ひび岩を粉砕':g.hintT<13?'「減速」で回る関門のすき間を待つ':ch&&g.caveCount===0?'緑の輪に飛び込むと洞窟へ':''}else if(c&&g.caveCount===1&&g.cave.t<6&&SV.plays<=3)h='ボールを倒して移動・上にはじくとジャンプ';txt('hint',h);hid('hint',!h);
 g.pain=Math.max(0,g.pain-dt*1.8);g.flash=Math.max(0,g.flash-dt*2.2);g.fade=Math.max(0,(g.fade||0)-dt*2.4);css('pain','opacity',String(Math.max(g.pain,g.hp/maxHp()<.3?.3+.15*Math.sin(tm*6):0)));css('flash','opacity',String(g.flash*.85));css('fade','opacity',String(g.fade));css('burn','opacity',String(g.met>0?.75:g.heat>70?(g.heat-70)/45:0))}
/* ===== 曲 ===== */
const BG={n:0,t:0};const SONG=[[118,45,[0,2,3,7,10]],[104,50,[0,2,4,7,11]],[132,40,[0,1,5,7,8]],[126,43,[0,3,5,6,10]],[140,45,[0,3,7,10,14]]];
function music(){if(!live())return;const c=AU.ctx,g=R,play=G.state==='play'&&g,cv_=play&&g.mode==='cave',w=play?worldAt(Math.max(0,g.d)).id-1:1,[bp,root,sc]=SONG[w],bpm=cv_?92:play?bp*(g.met>0?1.12:1):84,s=60/bpm/4;if(BG.t<c.currentTime)BG.t=c.currentTime+.05;const nt=(i,o=0)=>440*2**((root+o+sc[((i%5)+5)%5]+12*Math.floor(i/5)-69)/12);
 while(BG.t<c.currentTime+.15){const n=BG.n%16,b=(BG.n>>4)%4,dl=BG.t-c.currentTime,ch=[0,3,-2,1][b],hot=play&&!cv_&&g.mode==='fall'?(g.met>0||g.combo>14?1:.6):.2;
  if(hot>.3){if(n%4===0)tone(120,42,.2,'sine',.3,dl);if(n%8===4)noise(.13,.2,3800,900,dl);if(n%2===1||hot>.9)noise(.03,.05,9000,7000,dl);if(n%2===0)tone(nt(ch,n%4?12:0),nt(ch,n%4?12:0),s*1.6,'sawtooth',.05,dl);const m=[0,2,4,2,5,4,2,7,0,4,5,4,7,5,4,2][n];if(hot>.9||n%2===0)tone(nt(ch+m,24),nt(ch+m,24),s*1.8,'square',.018,dl)}
  else if(n%2===0){const m=[0,4,2,5,7,4,5,2][n>>1];tone(nt(ch+m,cv_?24:19),nt(ch+m,cv_?24:19),s*5,'triangle',.028,dl)}
  if(n===0)for(const k of[0,2,4])tone(nt(ch+k,12),nt(ch+k,12),s*15,'triangle',.022,dl);BG.n++;BG.t+=s}}
setInterval(()=>{if(G.state!=='pause'&&!document.hidden)music()},40);
/* ===== 進行 ===== */
function update(dt){R.t+=dt;if(R.inv>0)R.inv-=dt;if(R.stop>0){R.stop-=dt;dt*=.12}if(R.shake>0)R.shake=Math.max(0,R.shake-dt*22);
 if(R.mode==='intro'){R.introT+=dt;R.spd=R.vy=damp(R.vy,84,1,dt);R.d+=R.vy*dt;if(IN.actEdge&&R.introT>.4&&R.introT<3.4){R.introT=3.5;R.d=Math.max(R.d,-85)}if(R.d>=0){R.mode='fall';R.introT=9;R.vy=60;R.shake=5;enterWorld(WORLDS[0]);SFX.smash()}}
 else if(R.mode==='fall'){R.hintT+=dt;updateFall(dt)}else if(R.mode==='cave')updateCave(dt);else if(R.mode==='dead'){R.vy=damp(R.vy,6,2,dt);R.spd=R.vy;R.d+=R.vy*dt}
 IN.actEdge=IN.actUp=IN.stickJump=false;if(AU.wind&&live()){const on=R.mode==='fall'||R.mode==='intro'?clamp(R.spd/90,0,.6):0;AU.wind.g.gain.setTargetAtTime(on*.45,AU.ctx.currentTime,.1);AU.wind.f.frequency.setTargetAtTime(260+R.spd*13,AU.ctx.currentTime,.2)}}
const STEP=1/60;let acc=0,last=0,avg=16.7,slowN=0;
function frame(now){requestAnimationFrame(frame);const raw=now-(last||now),dt=Math.min(.1,raw/1000);last=now;if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').classList.remove('on')}if(bigT>0){bigT-=dt;if(bigT<=0)$('big').classList.remove('on')}
 if(G.state==='play'){acc+=dt;while(acc>=STEP&&G.state==='play'){update(STEP);acc-=STEP}}else acc=0;if(G.state!=='pause')render(G.state==='dead'||G.state==='result'?dt*.4:dt);if(R)hud(dt);
 if(raw>0&&raw<200&&G.state==='play'){avg+=(raw-avg)*.05;if(avg>21){if(++slowN>70){slowN=0;avg=17;if(PRk>.55){PRk-=.13;resize()}else fxQ=.5}}else slowN=Math.max(0,slowN-1)}}
function refreshTitle(){$('tDepth').textContent=fmt(SV.best.depth);$('tScore').textContent=fmt(SV.best.score);$('tDex').textContent=`${dexCount()}/${DEX.length}`;$('tMat').textContent=`🪨 ${SV.mat}`}
function toTitle(){G.state='title';leaveCave();R=null;setPlayUI(false);refreshTitle();show('scrTitle');if(AU.wind)AU.wind.g.gain.value=0}
function start(){audioInit();leaveCave();newRun();DB=[];smoke.L=[];spark.L=[];lastD=R.d;G.state='play';show(null);setPlayUI(true);acc=0;last=performance.now()}
function pause(){if(G.state!=='play')return;G.state='pause';setPlayUI(false);show('scrPause');if(AU.wind)AU.wind.g.gain.value=0}
function resume(){if(G.state!=='pause')return;G.state='play';show(null);setPlayUI(true);last=performance.now();audioInit()}
$('bStart').onclick=start;$('bHow').onclick=()=>show('scrHow');$('bHowBack').onclick=()=>show('scrTitle');$('bUpg').onclick=()=>{renderUpg();show('scrUpg')};$('bUpgBack').onclick=()=>{refreshTitle();show('scrTitle')};$('bDex').onclick=()=>{renderDex();show('scrDex')};$('bDexBack').onclick=()=>show('scrTitle');
$('bPause').onclick=pause;$('bResume').onclick=resume;$('bSound').onclick=$('bSound2').onclick=()=>{audioInit();setMute(!SV.mute)};$('bRetire').onclick=()=>{show(null);finish()};$('bRevive').onclick=revive;$('bToResult').onclick=finish;$('bAgain').onclick=start;$('bResTitle').onclick=toTitle;$('bShare').onclick=share;
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G.state==='play')pause();if(AU.ctx&&AU.ctx.state==='running')AU.ctx.suspend()}else if(AU.ctx)audioInit()});addEventListener('blur',()=>{if(G.state==='play')pause()});
for(const ev of['pointerdown','touchend','keydown'])addEventListener(ev,()=>{if(AU.ctx&&AU.ctx.state!=='running'&&!document.hidden)AU.ctx.resume().catch(()=>{})},{passive:true,capture:true});
resize();setMute(SV.mute);refreshTitle();show('scrTitle');requestAnimationFrame(frame);
})();
