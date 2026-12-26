/* game.js ─ ルール・AI・操作・カメラ・演出 */
'use strict';
const $ = s => document.querySelector(s), WIN = 11, G9 = 9.8, JG = 11, BR = .12;
const cv = $('#cv'); let E, B, HM, ballM, ballT, fenceT, venue, env, heroL, foeL, foeLooks = {};
const G = { phase:'menu', lv:0, sel:0, score:[0,0], poss:0, t:0, clock:12, ts:1, slow:0, slowV:1, combo:0, best:0, gauge:0, time:0, paused:false, shake:0, flash:0, tint:[1,1,1], zoneA:0, hoopK:0, hoopV:0, net:[0,0,0], netV:[0,0,0], cheer:0, passed:false, stat:{}, first:{}, muted:false, match:0, lastPts:0 };
let stars=[0,0,0,0,0]; try { stars=(localStorage.getItem('bk1on1.stars')||'0,0,0,0,0').split(',').map(Number); } catch(e) {}
let unlocked = 1; try { unlocked = clamp(+localStorage.getItem('bk1on1.unlocked')||1,1,6); } catch(e) {}
const L = () => RIVALS[G.lv];
const ent = id => ({ id, x:0,z:4,y:0,vx:0,vz:0,vy:0,yaw:0,st:'move',t:0,ph:0,run:0,hs:-1,bp:0,lean:0,slow:0,pp:[0,4],pv:[0,0],zone:0,stam:100,cool:0,pose:Float32Array.from(REST),imm:0,sw:[0,0],sv:[0,0],ox:0,oz:0,land:0,landT:1,landA:0,load:0,ct:0,cn:[0,0],think:1,plan:null,steal:2,react:-1,seed:0 });
const P = ent(0), A = ent(1), ball = { x:0,y:1,z:4,vx:0,vy:0,vz:0,st:'held',R:M4.rot([1,0,0],0),t:0,pts:2,by:0,trail:[] };
const off = () => G.poss ? A : P, def = () => G.poss ? P : A, look = e => e.id ? foeL : heroL, scl = e => look(e).k.h/1.9;
const hd = e => Math.hypot(e.x,e.z), gap = () => Math.hypot(P.x-A.x,P.z-A.z), gauss = () => (Math.random()+Math.random()+Math.random()-1.5)*1.15;
const angTo = (e,x,z) => Math.atan2(x-e.x,z-e.z);
const lane = e => { const d=hd(e)||1, n=[e.x/d,e.z/d]; if (d<.6) return {n:[0,1],l:[1,0]}; return {n, l:[n[1],-n[0]]}; };
const set = (e,st) => { e.st=st; e.t=0; e.f=0; e.load=0; e.ram=false; };
const mass = e => { const k=look(e).k; return 78*k.bulk*(k.h/1.88)**2; }, vib = t => { try { navigator.vibrate&&navigator.vibrate(t); } catch(_) {} };
const shove = (e,x,z,k=3) => { e.sv[0]+=x*k; e.sv[1]+=z*k; };   // 上体が力の向きに持っていかれる
const landed = (e,v) => { const a=clamp(v/5.2,.25,1.25); e.land=e.landT=.15+.17*a; e.landA=a; dust(e.x,e.z,4+a*6|0); S.thud(.18+a*.3); if (!e.id&&a>.6) { G.shake=Math.max(G.shake,.16*a); vib(12); } };
const DUNK_R = 4.3, dunkR = () => P.zone>0?7:DUNK_R, canDunk = () => G.phase==='live'&&G.poss===0&&ball.st==='held'&&hd(P)<dunkR()&&['move','dash','cross','spin'].includes(P.st);
/* 相手の読み:同じ攻め方を続けるほど、守り方を変えてくる */
const stance = () => { const r=G.read; if (!r||P.zone>0) return ''; return r.d-r.s>.3?'in':r.s-r.d>.3?'out':''; };
function learn(k) { if (P.zone>0) return; const r=G.read, o=k==='d'?'s':'d'; r[k]=Math.min(1,r[k]+.2+G.lv*.07); r[o]*=.35; }
const speedOf = e => e.id ? L().spd*(e.zone>0?1.22:1) : 4.9*(1+Math.min(G.combo,8)*.025)*(e.zone>0?1.8:1);

/* ── 音 ── */
const S = { ctx:null, out:null,
  init() { if (this.ctx) { this.ctx.resume(); return; } try { const c=this.ctx=new (window.AudioContext||webkitAudioContext)(); this.out=c.createDynamicsCompressor(); this.g=c.createGain(); this.g.gain.value=G.muted?0:.8; this.out.connect(this.g); this.g.connect(c.destination); const n=this.nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate), d=n.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; this.crowd(); this.next=c.currentTime+.1; this.beat=0; } catch(e) { this.ctx=null; } },
  tone(f,f2,t,v,type='sine',at=0) { const c=this.ctx; if(!c) return; const o=c.createOscillator(), g=c.createGain(), s=(at||c.currentTime); o.type=type; o.frequency.setValueAtTime(f,s); o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),s+t); g.gain.setValueAtTime(v,s); g.gain.exponentialRampToValueAtTime(.0008,s+t); o.connect(g); g.connect(this.out); o.start(s); o.stop(s+t+.02); },
  noise(t,v,f,q=1,type='bandpass',at=0,f2=f) { const c=this.ctx; if(!c) return; const b=c.createBufferSource(), g=c.createGain(), l=c.createBiquadFilter(), s=(at||c.currentTime); b.buffer=this.nb; l.type=type; l.frequency.setValueAtTime(f,s); l.frequency.exponentialRampToValueAtTime(f2,s+t); l.Q.value=q; g.gain.setValueAtTime(v,s); g.gain.exponentialRampToValueAtTime(.0008,s+t); b.connect(l); l.connect(g); g.connect(this.out); b.start(s,Math.random()); b.stop(s+t); },
  crowd() { const c=this.ctx,b=c.createBufferSource(),l=c.createBiquadFilter(); this.cg=c.createGain(); b.buffer=this.nb; b.loop=true; l.type='bandpass'; l.frequency.value=750; l.Q.value=.6; this.cg.gain.value=.02; b.connect(l); l.connect(this.cg); this.cg.connect(this.out); b.start(); },
  dribble(v=.5) { this.tone(125,58,.11,v); this.noise(.05,v*.25,900); }, swish() { this.noise(.32,.5,4200,.8,'bandpass',0,1500); }, rim() { this.tone(420,395,.4,.22,'triangle'); this.tone(1130,1090,.28,.08,'square'); this.noise(.06,.25,2400); }, board() { this.tone(160,90,.16,.5); this.noise(.07,.3,600); },
  squeak() { this.tone(rnd(1500,2100),rnd(2300,2900),.07,.045,'sawtooth'); }, glass() { this.noise(.7,.7,5200,.6,'highpass'); for(let i=0;i<14;i++) this.tone(rnd(2200,6500),rnd(1800,5000),rnd(.08,.3),.05,'triangle',this.ctx?this.ctx.currentTime+rnd(.02,.65):0); }, heart() { this.tone(62,38,.16,.75); this.tone(56,34,.18,.55,'sine',this.ctx?this.ctx.currentTime+.17:0); }, slam() { this.tone(150,34,.55,1); this.noise(.4,.7,300,.5,'lowpass'); this.rim(); }, thud(v) { this.tone(105,44,.13,v); this.noise(.07,v*.55,420,.7,'lowpass'); }, body(v) { this.tone(150,52,.17,v); this.noise(.11,v*.8,650,.6,'lowpass'); }, block() { this.tone(240,70,.2,.8); this.noise(.16,.8,1500,.6); }, whoosh() { this.noise(.28,.35,500,1.2,'bandpass',0,2600); },
  buzz() { this.tone(190,180,.5,.18,'sawtooth'); }, zone() { this.tone(60,880,.7,.3,'sawtooth'); this.tone(90,42,1.1,.9); this.noise(.9,.4,300,.8,'bandpass',0,6000); }, tick() { this.tone(900,880,.06,.12,'square'); }, boo() { this.tone(300,190,.3,.12,'triangle'); }, start() { this.noise(.3,.2,2900,18); this.tone(2900,2850,.3,.09,'square'); },
  update() { const c=this.ctx; if(!c||c.state!=='running') return; this.cg.gain.setTargetAtTime(.02+G.cheer*.3,c.currentTime,.12); if(G.paused){this.next=c.currentTime+.1;return;} const z=P.zone>0, bpm=z?132:G.phase==='menu'?86:96, st=60/bpm/4;
    while(this.next<c.currentTime+.12){ const b=this.beat%32, a=this.next+(b%2?st*.14:0), v=G.phase==='menu'?.7:G.mp?.45:1; if(G.mp&&b%16===0) this.heart(); if([0,7,10,16,19,26].includes(b)) this.tone(118,40,.2,.42*v,'sine',a); if(b%8===4){ this.noise(.13,.2*v,1700,.7,'bandpass',a); this.tone(210,140,.08,.1*v,'triangle',a);} if(b%2===0||b%16===13) this.noise(.035,.05*v,8500,1,'highpass',a);
      const n=[0,,,0,,,3,,-2,,,-2,,,-5,,0,,,0,,5,,3,-4,,,-4,,-2,,][b]; if(n!==undefined) this.tone(49*2**(n/12),48*2**(n/12),st*1.9,.2*v,'triangle',a); if(z&&b%2===0) this.tone(196*2**([0,3,7,10][(b/2)%4]/12)*2,390,.09,.04,'square',a); if(!z&&(b===3||b===11||b===22)) for(const k of [0,3,7,10]) this.tone(196*2**((k+(b>16?-4:0))/12),195*2**((k+(b>16?-4:0))/12),.22,.024,'sawtooth',a); this.next+=st; this.beat++; } }
};
/* ── 画面の文字 ── */
let sayT = 0;
function say(t, c='', d=1.05) { const e=$('#say'); e.className=''; void e.offsetWidth; e.textContent=t; e.style.setProperty('--n',Math.max(4,[...t].reduce((a,q)=>a+(q.charCodeAt(0)<256?.84:1.03),0))); e.className='on '+c; sayT=d; }
function hint(t, d=3.6) { const e=$('#hint'); if(t) e.textContent=t; e.classList.toggle('on',!!t); G.hintT=d; }
const kick = (s,f=0,tint=[1,1,1]) => { G.shake=Math.max(G.shake,s); if(f){G.flash=f;G.tint=tint;} }, slowmo = (v,t) => { G.slowV=v; G.slow=t; };
function gain(n, txt, cls='') { if (txt) say(txt,cls); G.combo++; G.best=Math.max(G.best,G.combo); G.cheer=Math.min(1,G.cheer+.35); if (P.zone<=0) { G.gauge=Math.min(100,G.gauge+n*.36*(1+Math.min(G.combo,6)*.07)); if (G.gauge>=100 && G.phase==='live' && G.poss===0 && ball.st==='held' && P.st!=='dunk') zoneOn(); } }
function zoneOn() { P.zone=5; G.gauge=100; say('ZONE','zone',1.5); S.zone(); kick(.35,.75,[.5,.85,1]); slowmo(.25,.55); G.stat.zone++; ring(P.x,.05,P.z,[.3,.75,1],5); for(let i=0;i<40;i++) part(P.x,rnd(.2,1.8),P.z,rnd(-6,6),rnd(1,8),rnd(-6,6),[.35,.8,1],rnd(.3,.8),.05,1); }

/* ── パーティクル ── */
let shards=[], parts=[], rings=[], ghosts=[], confetti=[];
const part=(x,y,z,vx,vy,vz,c,life,s,add,g=6)=>{ if(parts.length<420) parts.push({x,y,z,vx,vy,vz,c,life,l:life,s,add,g}); }, ring=(x,y,z,c,r,v=0)=>rings.push({x,y,z,c,r,t:0,v});
const dust=(x,z,n=6)=>{ for(let i=0;i<n;i++) part(x,.06,z,rnd(-1.4,1.4),rnd(.2,.8),rnd(-1.4,1.4),[.85,.8,.74],rnd(.25,.5),rnd(.07,.16),0,-.2); };
const burst=(x,y,z,c,n,sp=6)=>{ for(let i=0;i<n;i++) part(x,y,z,rnd(-sp,sp),rnd(-sp*.5,sp),rnd(-sp,sp),c,rnd(.25,.7),rnd(.025,.06),1); };

/* ── 試合の進行 ── */
function setVenue(i) { const old=venue; venue=buildVenue(E,VENUES[i],i); if(old) old.free(); const v=VENUES[i]; env={ top:v.top,hor:v.hor,fog:v.fog,amb:v.amb,gnd:v.gnd,key:v.keyC,sun:v.sun,disc:v.disc,discC:v.discC,refl:v.refl||0,star:v.star,fogD:v.fogD,pool:v.pool,win:v.win,rimC:v.rim,time:0 }; foeL=foeLooks[i]||(foeLooks[i]=new Look(E,B,RIVALS[i])); }
function select(i) { G.sel=i; if (G.phase==='menu') { G.lv=i; setVenue(i); } ui(); }
function startMatch(i, score) { G.lv=i; if(venue.lv!==i){ setVenue(i); venue.lv=i; } G.score=score||[0,0]; G.combo=0;G.best=0;G.gauge=0;P.zone=A.zone=0; G.read={d:0,s:0}; G.last=''; G.stat0=0; G.kingUsed=false; G.mp=G.mpSaid=false; G.match=0; G.kinds=new Set(); G.stat={dunk:0,block:0,ankle:0,steal:0,zone:0,three:0}; G.phase='intro'; G.t=0; G.paused=false; G.first={}; confetti=[]; rec=[]; G.rep=null; G.dunkCam=0; G.pend=G.kingPend=false; place(0); $('#vsNo').textContent='LEVEL '+(i+1); $('#vsName').textContent=L().name; $('#vsJob').textContent=L().job; $('#vsTip').textContent=L().tip; S.start(); hint(''); ui(); }
function reset(e) { e.vx=e.vz=e.vy=e.y=0; e.land=0; e.ct=0; e.sw=[0,0]; e.sv=[0,0]; e.ox=e.oz=0; e.airhit=false; set(e,'move'); e.lean=e.slow=0; e.imm=0; e.react=-1; e.cool=0; e.steal=rnd(1.4,2.6); e.guard=e.gx=false; e.gt=0; e.plan=null; e.think=.5; e.spinO=0; e.bpi=0; }
function place(poss) { G.broken=false; shards=[]; G.camS=Math.random()<.5?1:-1; G.poss=poss; reset(P); reset(A); const o=off(), d=def(); o.x=rnd(-.8,.8); o.z=8.1; d.x=o.x*.8; d.z=6.2; o.yaw=Math.PI; d.yaw=0; o.hs=-1; o.bp=.5; d.pp=[o.x,o.z]; ball.st='held'; ball.by=poss; ball.trail=[]; G.clock=14; G.passed=false; G.shotTry=0; P.stam=100; }
function ready(poss) { place(poss); G.phase='ready'; G.t=0; G.mp=Math.max(...G.score)>=WIN-2; if (G.mp&&!G.mpSaid) { G.mpSaid=true; say('MATCH POINT','big',1.2); S.heart(); G.cheer=1; } else say(poss?'ディフェンス':'オフェンス',poss?'df':'of',.7); if (G.gauge>=100&&!poss&&P.zone<=0) G.pend=true;
  if (G.lv===0) { const k=poss?'d':'o', n=G.first[k]=(G.first[k]||0)+1; const T={o1:'光る線の中で「ダンク」を押せ',o2:'相手が傾いたら、逆へ「技」。転ばせて突破',o3:'遠くからは「シュート」長押し。緑で離す',d1:'「ガード」長押しで押し返せ',d2:'「!」が見えた瞬間に「ブロック」',d3:'相手が切り返す瞬間に「スティール」'}[k+n]; if(T) hint(T,5); }
  else if (G.lv===2&&poss&&!G.first.pw) { G.first.pw=1; hint('「ガード」長押しで突進を止めろ',4); }
  else if (poss&&!G.first.gd) { G.first.gd=1; hint('「ガード」長押しで押し返せ',3.6); }
  ui(); }
function dead(next, t=1.35) { hint(''); G.phase='dead'; G.t=0; G.next=next; G.deadT=t; }
function turnover(by, txt, cls) { say(txt,cls); if (by===0) { G.cheer=1; } else { G.combo=0; S.boo(); } dead(by, .95); }
function scored(by, pts, dunk) { if (G.phase!=='live') return; G.score[by]+=pts; G.lastPts=pts; S.swish(); G.cheer=1; const fin=G.score[by]>=WIN;
  if (by===0) { const kd=dunk?'d':pts===3?'3':'2', mixd=G.last&&G.last!==kd; G.kinds.add(kd); G.last=kd; if(pts===3) G.stat.three++; if (dunk) { G.stat.dunk++; } gain((dunk?28:pts===3?34:26)*(mixd?1.35:1), dunk?(P.zone>0?'ZONE DUNK':'ダンク!'):pts===3?'3ポイント!':'ナイスショット!', dunk?'big':'of'); burst(0,3,0,[1,.7,.25],24,4); }
  else { G.combo=0; G.gauge=Math.max(0,G.gauge-8); say(dunk?'やられた…':'決められた','df'); }
  if (G.lv===4&&!G.kingUsed&&Math.max(...G.score)>=5&&!fin) { G.kingUsed=true; G.kingPend=true; }
  if (fin) slowmo(.22,1.3); dead(1-by, fin?1.6:dunk?1.35:1.05); G.fin=fin; ui(); }
function finish() { G.phase='over'; G.t=0; const win=G.score[0]>G.score[1]; $('#rTitle').textContent=win?(G.lv===4?'王座奪取':'勝利'):'敗北'; $('#rScore').textContent=G.score[0]+' – '+G.score[1]; const s=G.stat; $('#rStat').innerHTML=[['ダンク',s.dunk],['ブロック',s.block],['アンクルブレイク',s.ankle],['スティール',s.steal],['ZONE',s.zone],['最大コンボ',G.best]].map(a=>`<div><b>${a[1]}</b><span>${a[0]}</span></div>`).join('');
  const goals=[[win,'勝利'],[win&&G.kinds.size>=2,'決め方2種類'],[win&&G.score[1]<=6,'失点6以下']], n=goals.filter(g=>g[0]).length; stars[G.lv]=Math.max(stars[G.lv]||0,n); try{localStorage.setItem('bk1on1.stars',stars.join());}catch(e){} $('#rStars').innerHTML=goals.map(g=>`<span class="${g[0]?'ok':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l3.3 7 7.7 1-5.6 5.3L18.8 22 12 18.200l-6.800 3.800 1.400-7.700L1 9l7.700-1z"/></svg>${g[1]}</span>`).join('');
  $('#rMsg').textContent=win?(G.lv===4?'BASKET KINGの称号は、今日からあなたのもの。':`次は${RIVALS[G.lv+1].job}、${RIVALS[G.lv+1].name}。`):L().tip+'。'; $('#rNext').textContent=win?(G.lv===4?'もう一度王者戦':'次の相手へ'):'リベンジする'; $('#result').classList.toggle('lose',!win);
  if (win) { G.cheer=1; if (unlocked<G.lv+2) { unlocked=G.lv+2; try{localStorage.setItem('bk1on1.unlocked',unlocked);}catch(e){} } for(let i=0;i<150;i++) confetti.push({x:rnd(-6,6),y:rnd(3,9),z:rnd(-2,9),v:rnd(.8,1.8),a:rnd(6),w:rnd(2,6),c:hex(['#f2541b','#f5c93a','#3fb7a9','#ffffff','#e8467c'][rnd(5)|0])}); } else S.buzz(); ui(); }

/* ── 技 ── */
const busy = e => !['move'].includes(e.st);
function doMove(e, type, s) { // s:画面右=+1
  if (e.st!=='move' && !(e.st==='cross'&&e.t>.2)) return false; if (e.cool>0) return false; const cost=type==='dash'?26:18; if (!e.id) { if (e.stam<cost) { if(!e.id) say('息切れ','df',.5); return false; } if(e.zone<=0) e.stam-=cost; }
  const o=e, d=e.id?P:A, {n,l}=lane(e), g=gap(), k=e.zone>0&&!e.id?1.45:1; set(e,type); e.s=s; e.hs0=e.hs; e.cool=.06; S.squeak(); dust(e.x,e.z,4);
  if (type==='cross') { e.hs=-s; e.bv=[l[0]*s*6.3*k-n[0]*2.4*k, l[1]*s*6.3*k-n[1]*2.4*k]; } else if (type==='spin') { e.hs=-s; S.whoosh(); e.bv=[l[0]*s*4.6*k-n[0]*3.4*k, l[1]*s*4.6*k-n[1]*3.4*k]; } else if (type==='back') { e.bv=[n[0]*6.8*k,n[1]*6.8*k]; } else { S.whoosh(); let w=e.wish&&Math.hypot(...e.wish)>.3?V.norm([e.wish[0],0,e.wish[1]]):[-n[0],0,-n[1]]; const v=(e.id?L().spd*1.75:9.2)*(e.zone>0&&!e.id?1.35:1); e.bv=[w[0]*v,w[2]*v]; }
  if (type!=='dash'&&G.phase==='live'&&G.poss===e.id&&g<2.5&&!['fall','stumble','dunk'].includes(d.st)) {
    if (!e.id) { const wrong = type==='back' ? d.closing>2.2 : d.lean*s < -L().th*(stance()==='out'?.8:stance()==='in'?1.12:1);
      if (d.st==='reach') { set(d,'stumble'); gain(16,'かわした!','of'); slowmo(.45,.35); }
      else if (wrong && d.imm<=0) { if (Math.random()>=L().resist+(stance()==='in'?.35:stance()==='out'?-.2:0)) ankle(d); else { d.imm=.9; say('踏ん張られた!','sm',.6); } }
      else if (type==='cross'&&g<1.35&&Math.abs(d.lean)<.25&&d.imm<=0&&Math.random()<L().steal*.55) { steal(1); }
      else { gain(type==='spin'?9:7); d.lean*=.4; } }
    else if (d.st==='reach') { set(d,'stumble'); say('抜かれた!','df',.7); } }
  return true; }
function talk(i,d=1.7) { const e=$('#talk'); e.innerHTML=`<b>${L().name}</b>${L().talk[i]}`; e.classList.add('on'); G.talkT=d; hint(''); }
function ankle(d) { talk(0); hint(''); set(d,'fall'); d.imm=4.2; G.stat.ankle++; gain(34,'アンクルブレイク!','big'); slowmo(.28,.75); kick(.18); S.whoosh(); dust(d.x,d.z,14); G.focus={e:d,t:.75}; }
function steal(by) { const o=off(); ball.st='loose'; ball.vx=rnd(-3,3); ball.vz=rnd(2,5); ball.vy=2.5; ball.t=0; if (by===0) { G.stat.steal++; gain(26); slowmo(.4,.4); } S.block(); turnover(by, by?'奪われた…':'スティール!', by?'df':'of'); set(o,'stumble'); }
function shootStart(e) { const d=hd(e), zone=!e.id&&e.zone>0, R=e.id?(walled()?0:2.8):dunkR(); if (e.st!=='move'&&e.st!=='dash'&&!(e.st==='cross'&&e.t>.12)&&e.st!=='spin') return; if (d<R) return dunkStart(e,zone);
  set(e,'shoot'); e.rel=false; e.held=true; e.vx*=.25; e.vz*=.25; ball.pts=d>ARC?3:2; if(!e.id) contestPlan(false); else { e.relT=.72; e.tele=false; } }
function dunkStart(e, zone) { G.st0=stance(); const o=e.id?P:A, a=Math.atan2(e.x,Math.max(e.z,.35)), aa=clamp(a,-1.1,1.1), d=hd(e); set(e,'dunk'); e.from=[e.x,e.z]; e.to=[Math.sin(aa)*.44,Math.cos(aa)*.44]; e.D=.56+d*.062; e.typ=zone?3:e.id?(G.lv===2?0:1+(Math.random()*2|0)):(Math.random()<.3?0:1+(Math.random()*2|0)); e.y0=e.yaw; e.done=false; e.jdg=0; e.off=0; e.tele=false; ball.pts=2; S.whoosh(); dust(e.x,e.z,8); G.dunkCam=1; G.dunkSide=(e.x-o.x>=0?1:-1);
  slowmo(zone?.38:.55,zone?1.4:.5);
  if (!e.id) { const g=gap(), front=hd(o)<d+.15&&g<2.1&&!['fall','stumble','jump','reach'].includes(o.st); e.tap=null; e.front=!zone&&front; if (!zone) learn('d'); e.tight=G.st0==='in'; e.willBlock=!zone&&front&&Math.random()<(e.tight?.97:Math.min(.96,L().block+.12)); if (front) o.jumpAt=e.D*.28; e.poster=false; hint(''); if (!G.first.tap) { G.first.tap=1; if (G.lv<2) hint('輪が重なる瞬間に、もう一度押して叩き込め',2.2); } } }
function contestPlan(fake) { const a=A, g=gap(); if (['fall','stumble','jump'].includes(a.st)) return; if (g<2.7 && Math.random()<(fake?(stance()==='out'?.95:stance()==='in'?L().bite*.5:L().bite):Math.min(1,L().contest+(stance()==='out'?.2:0)))) a.react=L().lag*.75+.06; }
function jump(e, vy) { if (e.st!=='move') return; set(e,'jump'); e.vy=0; e.load=.075; e.runup=Math.hypot(e.vx,e.vz)>2.2; e.v0=vy*(e.zone>0&&!e.id?1.4:1)*(e.id?1:1+Math.min(G.combo,8)*.015); S.squeak(); const o=off(); if (G.phase==='live'&&ball.st==='held') { const a=angTo(e,o.x,o.z), g=gap(); e.vx=e.vx*.35+Math.sin(a)*Math.min(2.2,g*.9); e.vz=e.vz*.35+Math.cos(a)*Math.min(2.2,g*.9); } }
function release(e, off2) { e.rel=true; if (!e.id&&hd(e)>DUNK_R-.2) learn('s'); const h=[ball.x,ball.y,ball.z], d=hd(e), o=e.id?P:A, g=gap(), s=scl(o); let con=0; const front=(e.x-o.x)*e.x+(e.z-o.z)*e.z>-.1;
  if (o.y>.12&&g<2.4&&front) con=(1-g/2.6)*(e.id?1:s); else if (g<1.15&&!['fall','stumble'].includes(o.st)) con=o.guard?.38:.2;
  if (!e.id&&e.zone<=0&&o.y>.18&&g<1.5&&front&&Math.random()<L().block) return blocked(1);
  if (e.id&&o.y>.34&&g<1.5&&front) return blocked(0);
  let er, side; if (!e.id) { const a=Math.abs(off2), per=a<.05; er=per?0:Math.sign(off2)*(a-.035)*1.35; side=per?0:gauss()*.05; if (e.zone>0) {er*=.2;side=0;} else { er+=gauss()*con*.34+(per?0:gauss()*Math.max(0,d-7)*.08); side+=gauss()*con*.2; } G.perfect=per; if (per) { say('PERFECT','of',.6); ring(e.x,.05,e.z,[.3,1,.5],2); } else say(off2<0?'早い':'遅い','sm',.5); } else { er=gauss()*(L().acc*.62+con*.55); side=gauss()*(L().acc*.35+con*.2); }
  const u=[-e.x/d,-e.z/d], tx=u[0]*er+u[1]*side, tz=u[1]*er-u[0]*side, H=Math.max(h[1],HOOP.y)+.7+d*.115, vy=Math.sqrt(2*G9*(H-h[1])), T=vy/G9+Math.sqrt(2*(H-HOOP.y)/G9);
  Object.assign(ball,{st:'shot',vx:(tx-h[0])/T,vz:(tz-h[2])/T,vy,t:0,by:e.id,rim:false,trail:[]}); G.shotTry++; }
function blocked(by) { const e=off(), d=def(); Object.assign(ball,{st:'loose',vx:(e.x-d.x)*4+rnd(-2,2),vz:(e.z-d.z)*3+rnd(2,5),vy:rnd(1,3),t:-9}); S.block(); kick(.4,.35,by?[1,.35,.2]:[1,.95,.7]); burst(ball.x,ball.y,ball.z,by?[1,.35,.2]:[1,.85,.4],30,7); ring(ball.x,ball.y,ball.z,by?[1,.3,.2]:[1,.8,.3],2.2,1); slowmo(.2,.38); { const nx=e.x-d.x, nz=e.z-d.z, q=Math.hypot(nx,nz)||1; if (e.st==='dunk') { e.st='jump'; e.load=0; e.t=.3; e.vy=.9; e.spinO=0; e.vx=nx/q*2.6; e.vz=nz/q*2.6+.6; e.airhit=true; shove(e,nx/q*1.7,nz/q*1.7); } else shove(e,nx/q,nz/q); shove(d,-nx/q*.5,-nz/q*.5); S.body(.7); vib(35); } if (by===0) { G.stat.block++; gain(36); } turnover(by, by?'叩き落とされた!':'スーパーブロック!', by?'df big':'big'); }
function slam(e) { e.done=true; Object.assign(ball,{x:0,y:HOOP.y-.02,z:0,vx:0,vy:-7.5,vz:.3,st:'loose',t:-9,by:e.id}); const z=e.zone>0; G.hoopV=z?9:5; G.netV[1]=-7; S.slam(); kick(z?.9:.55,z?.7:.4,z?[.55,.85,1]:[1,.9,.75]); const c=e.id?[1,.35,.2]:z?[.35,.8,1]:[1,.65,.2]; ring(0,3.05,0,c,z?5:3,1); ring(0,.05,.4,c,z?7:4); burst(0,3,0,c,z?70:36,z?9:6); { const o=e.id?P:A, near=Math.hypot(o.x-e.x,o.z-e.z)<1.35; if (e.poster||(e.id&&o.st==='jump'&&near)) { const nx=o.x-e.x, nz=o.z-e.z+.3, q=Math.hypot(nx,nz)||1; set(o,'fall'); o.vy=Math.max(1.4,o.vy*.3); o.y=Math.max(.02,o.y); o.vx=nx/q*3.6; o.vz=nz/q*3.6; shove(o,nx/q*2,nz/q*2); S.body(.8); vib(45); } } const ps=!e.id&&e.tap!==null; scored(e.id,2,true); if (!e.id) { if (e.poster) { say('ポスタライズ!','big',1.3); gain(12); talk(2); } else if (ps) { say(z?'BACKBOARD BREAK!':'PERFECT SLAM!','big',1.3); gain(8); } } if (z&&ps) shatter(); slowmo(.2,z?.9:ps?.6:.4); }

function shatter() { G.broken=true; S.glass(); kick(1.1,.6,[.8,.95,1]); const nx=13, ny=8, w=HOOP.bw*2/nx, h=(HOOP.by1-HOOP.by0)/ny; for (let i=0;i<nx;i++) for (let j=0;j<ny;j++) { const x=-HOOP.bw+(i+.5)*w, y=HOOP.by0+(j+.5)*h, d=Math.hypot(x,y-3.35)+.25; shards.push({p:[x,y,HOOP.board],v:[x/d*rnd(1,2.6)+rnd(-.6,.6),(y-3.35)/d*rnd(.6,2)+rnd(0,2),rnd(.6,4.2)/d*.8],a:rnd(TAU),w:rnd(-11,11),ax:V.norm([rnd(-1,1),rnd(-1,1),rnd(-1,1)]),q:[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[a*w*rnd(.32,.62),b*h*rnd(.32,.62),0]),o:Math.abs(x)<.31&&y>3.1&&y<3.6}); } for (let i=0;i<50;i++) part(rnd(-.9,.9),rnd(2.9,4),HOOP.board+.1,rnd(-3,3),rnd(-1,5),rnd(1,6),[.8,.95,1],rnd(.4,1),.03,1); }

/* ── ボール物理 ── */
function ballStep(dt) { const b=ball, py=b.y, pz=b.z; b.vy-=G9*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.z+=b.vz*dt; b.t+=dt;
  const w=Math.hypot(b.vx,b.vz), sp=b.st==='shot'?-9:w/BR; if (w>.05) b.R=M4.mul(M4.rot([b.vz/w,0,-b.vx/w],sp*dt),b.R);
  const hit=(n,r)=>{ const v=b.vx*n[0]+b.vy*n[1]+b.vz*n[2]; if (v<0) { b.vx-=(1+r)*v*n[0]; b.vy-=(1+r)*v*n[1]; b.vz-=(1+r)*v*n[2]; } return -v; };
  const h=Math.hypot(b.x,b.z), R=HOOP.r+.012;
  if (Math.abs(b.y-HOOP.y)<.2&&h>.001) { const q=[b.x/h*R,HOOP.y,b.z/h*R], d=V.sub([b.x,b.y,b.z],q), l=V.len(d); if (l<BR+.013) { const n=V.mul(d,1/(l||1)); b.x=q[0]+n[0]*(BR+.013); b.y=q[1]+n[1]*(BR+.013); b.z=q[2]+n[2]*(BR+.013); const v=hit(n,.5); if (v>.7) { S.rim(); G.hoopV+=v*.25; } b.rim=true; } }
  if (!G.broken&&Math.abs(b.x)<HOOP.bw+.05&&b.y>HOOP.by0-.06&&b.y<HOOP.by1+.06) { if (b.z-BR<HOOP.board&&pz-BR>=HOOP.board-.05&&b.vz<0) { b.z=HOOP.board+BR; if (hit([0,0,1],.62)>1) { S.board(); G.hoopV+=.8; } b.rim=true; } else if (b.z+BR>HOOP.board-.05&&b.z<HOOP.board-.05&&b.vz>0) { b.z=HOOP.board-.05-BR; hit([0,0,-1],.5); } }
  if (py>=HOOP.y&&b.y<HOOP.y&&h<HOOP.r-.04&&b.vy<0) { G.netV[0]+=b.vx*1.2; G.netV[1]-=3.5; G.netV[2]+=b.vz*1.2; b.vx*=.25; b.vz*=.25; b.vy*=.55; if (b.st==='shot') { b.st='loose'; b.t=-9; scored(b.by,b.pts,false); if (b.by===1) talk(1); } }
  if (b.y<BR) { b.y=BR; if (b.vy<-1.2) { S.dribble(Math.min(.4,-b.vy*.05)); dust(b.x,b.z,2); } hit([0,1,0],.68); b.vx*=.86; b.vz*=.86; }
  if (Math.abs(b.x)>8.8) { b.x=Math.sign(b.x)*8.8; b.vx*=-.5; } if (b.z<-3) { b.z=-3; b.vz*=-.5; } if (b.z>12.6) { b.z=12.6; b.vz*=-.5; } }
function land() { let y=ball.y-.9, t=(ball.vy+Math.sqrt(Math.max(0,ball.vy**2+2*G9*Math.max(0,y))))/G9; return [clamp(ball.x+ball.vx*t,-7,7),clamp(ball.z+ball.vz*t,-.6,10.5)]; }

/* ── 1人分の更新 ── */
function step(e, dt) {
  e.t+=dt; e.cool-=dt; e.imm-=dt; const me=G.poss===e.id&&ball.st==='held', o=e.id?P:A, w=e.wish||[0,0], sp=speedOf(e)*(e.wk??1); let yaw=e.yaw, yk=10;
  const face=()=>{ if (ball.st!=='held') return angTo(e,ball.x,ball.z); if (me) { const v=Math.hypot(e.vx,e.vz), a=angTo(e,0,0); if (v>2.6) { let b=Math.atan2(e.vx,e.vz), q=Math.atan2(Math.sin(b-a),Math.cos(b-a)); return a+clamp(q,-1.25,1.25); } return a; } return angTo(e,o.x,o.z); };
  const go=(tx,tz,k)=>{ e.vx=damp(e.vx,tx,k,dt); e.vz=damp(e.vz,tz,k,dt); };
  switch (e.st) {
    case 'move': { const lf=e.land>0?.42:1; go(w[0]*sp*lf,w[1]*sp*lf,e.id?8.5:11); yaw=face(); break; }
    case 'cross': go(e.bv[0],e.bv[1],26); yaw=angTo(e,0,0); if (e.t>.28) set(e,'move'); break;
    case 'spin': { const k=e.t/.42; go(e.bv[0]*(1-k*.3)-(k>.5?e.x/hd(e)*2.5:0),e.bv[1]*(1-k*.3)-(k>.5?e.z/hd(e)*2.5:0),22); e.spinO=-e.s*TAU*ease(clamp(k)); yaw=angTo(e,0,0); if (k>=1) { e.spinO=0; set(e,'move'); } break; }
    case 'back': go(e.bv[0]*(e.t<.24?1:.15),e.bv[1]*(e.t<.24?1:.15),20); e.y=Math.max(0,Math.sin(clamp(e.t/.26)*Math.PI)*.16); yaw=angTo(e,0,0); if (e.t>.32) { e.y=0; set(e,'move'); } break;
    case 'dash': go(e.bv[0],e.bv[1],24); yaw=me?Math.atan2(e.vx,e.vz):face(); if (e.t>.34) set(e,'move'); break;
    case 'wind': go(0,0,9); yaw=angTo(e,o.x,o.z); yk=16; if (e.t>.34) { const q=gap()||1, v=L().spd*1.15+1.9; set(e,'dash'); e.ram=true; e.bv=[(o.x-e.x)/q*v,(o.z-e.z)/q*v]; S.whoosh(); S.squeak(); dust(e.x,e.z,7); } break;
    case 'fake': go(0,0,10); yaw=angTo(e,0,0); yk=16; if (e.t>.4) set(e,'move'); break;
    case 'reach': go(Math.sin(e.yaw)*2.6,Math.cos(e.yaw)*2.6,10); if (e.t>.2&&!e.f) { e.f=1; tryReach(e); } if (e.t>.42&&e.st==='reach') set(e,'move'); break;
    case 'stumble': go(0,0,4); if (e.t>.62) set(e,'move'); break;
    case 'fall': if (e.y>0||e.vy>0) { e.vy-=11*dt; e.y+=e.vy*dt; e.t=Math.min(e.t,.16); if (e.y<=0) { S.body(.6); dust(e.x,e.z,12); G.shake=Math.max(G.shake,.25); e.y=0; e.vy=0; } } else go(0,0,4.2); if (e.t>1.5) set(e,'move'); break;
    case 'jump': if (G.phase==='live') yaw=face(); if (e.load>0) { e.load-=dt; e.vx*=1-dt*3; e.vz*=1-dt*3; if (e.load<=0) { e.vy=e.v0; e.y=.01; dust(e.x,e.z,5); } break; }
      e.vy-=(e.vy>0?9.8:12.6)*dt; e.y+=e.vy*dt; e.vx*=1-dt*.35; e.vz*=1-dt*.35; if (e.airhit) yk=2; if (e.y<=0&&e.vy<0) { const v=-e.vy, h=e.airhit; e.y=0; e.vy=0; e.airhit=false; landed(e,v); set(e,h?'stumble':'move'); } break;
    case 'bump': go(0,0,5.5); if (e.t>e.bt) set(e,'move'); break;
    case 'shoot': { go(0,0,6); yaw=angTo(e,0,0); yk=18; const T0=e.id?e.relT-.32:.2; if (e.t>T0&&!e.f) { e.f=1; e.vy=e.zone>0&&!e.id?4.4:3.3; if (e.id) { e.tele=true; S.tick(); } S.squeak(); } if (e.f) { e.vy-=JG*dt; e.y=Math.max(0,e.y+e.vy*dt); }
      if (!e.rel) { if (e.id) { if (e.t>=e.relT) release(e,0); } else { if (!e.held&&e.t<.16) e.t=e.t; if (!e.held&&e.t>.2) release(e,e.t-.5); else if (e.t>.8) release(e,.3); } }
      if (e.rel&&e.y<=0&&e.vy<=0&&e.t>.4) { e.y=0; e.tele=false; landed(e,2.8); set(e,'move'); } break; }
    case 'dunk': { const k=clamp(e.t/e.D), s=scl(e), Y=Math.max(.35,3.24-1.83*s); if (!e.done) { const u=1-(1-k)**1.35; const px=e.x,pz=e.z; e.x=mix(e.from[0],e.to[0],u); e.z=mix(e.from[1],e.to[1],u); e.vx=(e.x-px)/dt; e.vz=(e.z-pz)/dt; const kj=clamp((k-.13)/.87), a=Math.sin(clamp(kj/.7)*Math.PI/2); if (k>.13&&!e.off) { e.off=1; dust(e.x,e.z,10); S.thud(.4); } e.y=Y*a+(e.zone>0?.75:.32)*Math.sin(kj*Math.PI); const a0=Math.atan2(-e.to[0],-e.to[1]); let q=Math.atan2(Math.sin(a0-e.y0),Math.cos(a0-e.y0)); e.yaw=yaw=e.y0+q*ease(clamp(k*2.4)); e.spinO=e.typ===3?G.dunkSide*TAU*ease(clamp((k-.12)/.74)):0;
        if (!e.id) { if (k>.80&&!e.jdg) { e.jdg=1; const ok=e.tap!==null; if (e.front&&ok) { e.poster=true; } else if (e.willBlock) { blocked(1); break; } } } else if (k>.38&&k<.95&&P.y>.42&&gap()<1.45) { blocked(0); break; }
        if (k>=1) { slam(e); e.spinO=0; } } else { e.vx=e.vz=0; const h=e.t-e.D; if (h>.42) { e.st='jump'; e.t=1; e.vy=0; e.vz=.8; } else e.y=Y-.22*Math.sin(clamp(h/.42)*Math.PI/2); } break; }
    case 'cheer': go(0,0,8); break;
  }
  if (e.st!=='dunk') { e.x+=e.vx*dt; e.z+=e.vz*dt; e.x=clamp(e.x,-7.3,7.3); e.z=clamp(e.z,-1,11); if (hd(e)<.3&&e.y<1) {} if (Math.hypot(e.x,e.z+2.1)<.5) e.z=-1.55; }
  if (e.st!=='fall'&&e.st!=='stumble') { const q=Math.atan2(Math.sin(yaw-e.yaw),Math.cos(yaw-e.yaw)); e.yaw+=q*(1-Math.exp(-yk*dt)); }
  if (e.land>0) e.land-=dt; e.ct-=dt; { const ax=clamp((e.vx-e.ox)/dt*.011,-.2,.2), az=clamp((e.vz-e.oz)/dt*.011,-.2,.2); e.ox=e.vx; e.oz=e.vz; const g0=e.y>.05?.25:1; e.sv[0]+=((ax*g0-e.sw[0])*150-e.sv[0]*13)*dt; e.sv[1]+=((az*g0-e.sw[1])*150-e.sv[1]*13)*dt; e.sw[0]=clamp(e.sw[0]+e.sv[0]*dt,-.75,.75); e.sw[1]=clamp(e.sw[1]+e.sv[1]*dt,-.75,.75); }
  const v=Math.hypot(e.vx,e.vz); e.run=damp(e.run,clamp(v/5),12,dt); e.ph+=(v*1.75+1.2)*dt;
  if (me&&['move','dash'].includes(e.st)) { const pb=e.bp; e.bp+=dt*(1.75+e.run*.8); if (e.bp>=1) { e.bp-=1; S.dribble(.22+e.run*.12); } } else e.bp=.5;
}
function tryReach(e) { const o=off(); if (e.id===o.id||ball.st!=='held'||G.phase!=='live'||gap()>1.75) return miss(e); if (e.id) { if (['cross','spin','back','dash'].includes(o.st)) { set(e,'stumble'); gain(16,'かわした!','of'); slowmo(.45,.35); } else if (o.st==='move'&&Math.random()<L().steal*1.6+.12&&P.zone<=0) steal(1); }
  else { const open=o.st==='cross'||o.st==='spin', p=o.st==='stumble'?.95:open?.8:o.st==='move'?.24-L().handle*.1:.05; if (Math.random()<p) steal(0); else miss(e); } }
const miss = e => { if (e.id===0) { set(e,'stumble'); e.t=.25; } };

/* ── AI ── */
function aiDefend(dt) { const st=stance(), a=A,p=P,l=L(), {n,l:lt}=lane(p), k=1/l.lag; a.pp[0]=damp(a.pp[0],p.x+p.vx*.12,k*1.6,dt); a.pp[1]=damp(a.pp[1],p.z+p.vz*.12,k*1.6,dt);
  const vl=p.vx*lt[0]+p.vz*lt[1]; a.slow=damp(a.slow,vl,1.9+G.lv*.35,dt); a.lean=damp(a.lean,a.st==='move'?clamp((vl-a.slow)/3,-1,1)*l.lean:0,1.9/l.lag,dt);
  const q=Math.hypot(...a.pp)||1, d=hd(p), want=Math.max(.5,q-(st==='in'?Math.max(l.guard,Math.min(3.1,q-2.7)):st==='out'?l.guard-.2:d>7.4?l.guard+.8:l.guard)+(p.st==='shoot'?-.4:0)), tx=a.pp[0]/q*want, tz=a.pp[1]/q*want, dx=tx-a.x, dz=tz-a.z, m=Math.hypot(dx,dz), s=clamp(m*2.6); a.wish=m>.05?[dx/m*s,dz/m*s]:[0,0]; const bh=hd(a)>d; a.wk=bh?.92+G.lv*.045:1; a.closing=(a.vx*(p.x-a.x)+a.vz*(p.z-a.z))/(gap()||1);
  if (a.react>0) { a.react-=dt; if (a.react<=0) jump(a,G.lv===2?3.6:4.1); } if (p.st==='dunk'&&a.jumpAt&&p.t>a.jumpAt) { a.jumpAt=0; if(a.st==='move') { set(a,'jump'); a.vy=4.6; const t=angTo(a,p.to[0],p.to[1]+.5); a.vx=Math.sin(t)*2.2; a.vz=Math.cos(t)*2.2; } }
  a.steal-=dt; if (a.steal<=0) { a.steal=rnd(1.1,2.4)/(0.55+l.steal*2); if (gap()<1.75&&a.st==='move'&&p.st==='move') { set(a,'reach'); } } }
function aiAttack(dt) { const a=A,p=P,l=L(),d=hd(a),g=gap(),{n,l:lt}=lane(a), off1=(p.x-a.x)*lt[0]+(p.z-a.z)*lt[1], ahead=hd(p)<d-.1, out=['fall','stumble','jump'].includes(p.st), wall=ahead&&Math.abs(off1)<.85&&g<2.5&&!out; a.think-=dt; a.plan=a.plan||{k:'size',s:Math.random()<.5?1:-1}; const pl=a.plan;
  if (a.st==='move') { if (d<2.75&&(!wall||a.think<=0)) { shootStart(a); return; } if (out&&d<l.range&&d>2.75&&Math.random()<dt*3) { shootStart(a); return; }
    if (G.clock<2.6&&!a.last) { a.last=1; shootStart(a); return; }
    if (a.think<=0) { a.think=l.think*rnd(.7,1.35); const r=Math.random(), open=g>2.35||!ahead; if (open&&d<l.range&&d>3&&r<.62) return shootStart(a); if (wall&&g<2.1&&g>.8&&P.st==='move'&&Math.random()<l.ram) { set(a,'wind'); S.squeak(); S.thud(.25); pl.k='drive'; pl.s=off1>0?-1:1; a.think=.5; return; }
      if (wall&&r<l.fake&&d<l.range) { set(a,'fake'); pl.k='drive'; pl.s=off1>0?-1:1; return; }
      if (wall&&g<2.2&&r<l.fake+l.handle) { const pv=p.vx*lt[0]+p.vz*lt[1], s=Math.abs(pv)>1.2?-Math.sign(pv):(off1>0?-1:1), t=Math.random(); doMove(a,t<.6?'cross':t<.85?'spin':'back',s); pl.k='drive'; pl.s=s; return; }
      if (r<.88) { pl.k='drive'; pl.s=off1>0?-1:1; if (Math.random()<l.handle*.6+.15&&d>3.4) { a.wish=[-n[0]*.8+lt[0]*pl.s*.7,-n[1]*.8+lt[1]*pl.s*.7]; doMove(a,'dash',pl.s); } } else { pl.k='size'; pl.s*=-1; if (d<l.range&&d>3&&g>1.3) return shootStart(a); } } }
  let wx,wz; if (pl.k==='drive') { const sd=wall?(G.lv===2?.3:G.lv===4?.7:.95):.1; wx=-n[0]+lt[0]*pl.s*sd; wz=-n[1]+lt[1]*pl.s*sd; } else { const t=d>6.6?-.7:d<5.2?.35:-.1; wx=n[0]*t+lt[0]*pl.s*.6; wz=n[1]*t+lt[1]*pl.s*.6; } const m=Math.hypot(wx,wz)||1; if(m>1){wx/=m;wz/=m;} a.wish=[wx,wz]; a.wk=1; }

/* ── ガード:押している間、相手とゴールの間に入って外へ押し返す。体力を使う ── */
const inFront = () => { const q=hd(A)||1, g=gap()||1; return ((A.x-P.x)*A.x+(A.z-P.z)*A.z)/(q*g)>.2; };   // 自分がゴール側にいるか
const walled = () => P.guard&&P.stam>0&&inFront()&&gap()<1.4;
function guardStep(dt, m) {
  if (P.gx&&P.stam>35) P.gx=false;
  const on=ctl.g&&G.poss===1&&ball.st==='held'&&G.phase==='live'&&!P.gx&&P.st==='move'&&P.y<=0; if (on&&!P.guard) { P.gp=[A.x,A.z]; S.squeak(); } P.guard=on; P.gt=Math.max(0,(P.gt||0)-dt); if (!on) return false;
  P.stam=clamp(P.stam-dt*(P.gt>0?6.5:-9),0,100); if (P.stam<=0) { guardBreak(); return false; }
  const k=10.5-G.lv*.7; P.gp[0]=damp(P.gp[0],A.x+A.vx*.07,k,dt); P.gp[1]=damp(P.gp[1],A.z+A.vz*.07,k,dt);
  const q=Math.hypot(...P.gp)||1, w=P.wish, t=Math.max(.75,q-.84), dx=P.gp[0]/q*t-P.x, dz=P.gp[1]/q*t-P.z, d=Math.hypot(dx,dz)||1, v=clamp(d*3.4); let x=dx/d*v, z=dz/d*v; if (m>.12) { x+=w[0]*.3; z+=w[1]*.3; } const n=Math.max(1,Math.hypot(x,z)); P.wish=[x/n,z/n]; P.wk=1.12; return true; }
function guardBreak() { P.guard=false; P.gx=true; P.stam=0; set(P,'bump'); P.bt=.42; say('押し切られた!','df',.7); S.body(.7); vib(30); }
function guardHit(o, d, dt, nx, nz, g) {   // 当たっている間:内側へ入る勢いを消し、外へ押す
  const R=['cross','spin'].includes(o.st)?.88:1, q=R-g; if (q<=0) return; const u=lane(o).n, w=clamp(mass(P)/mass(o),.55,1.05); P.gt=.14; G.stat.guard=(G.stat.guard||0)+dt;
  o.x+=nx*q*.86; o.z+=nz*q*.86; d.x-=nx*q*.14; d.z-=nz*q*.14; const push=1.25*w, vr=o.vx*u[0]+o.vz*u[1], c=-(o.vx-d.vx)*nx-(o.vz-d.vz)*nz;
  if (vr<push) { const a=Math.min(1,dt*30); o.vx+=u[0]*(push-vr)*a; o.vz+=u[1]*(push-vr)*a; }
  const fresh=o.ct<=0; o.ct=d.ct=.16; o.cn=[-nx,-nz]; d.cn=[nx,nz]; shove(o,nx,nz,dt*7); P.gr=(P.gr||0)-dt; if (P.gr<=0) { P.gr=.34; S.squeak(); dust(d.x,d.z,2); ring(d.x+nx*.4,.05,d.z+nz*.4,[.35,.85,1],1.1); vib(8); }
  if (fresh&&c>1) { const f=clamp(c/6); S.body(.25+f*.5); shove(o,nx,nz,1.6+f*2); G.shake=Math.max(G.shake,.1+f*.22); dust(d.x,d.z,4); vib(12+f*20); }
  if (o.st==='dash'&&c>1.5) { const ram=o.ram, cost=ram?18+(1-w)*14:6; if (P.stam<=cost) { guardBreak(); return; } P.stam-=cost; set(o,ram?'stumble':'bump'); o.bt=.3; o.think=ram?1:.35; o.vx=nx*2.4; o.vz=nz*2.4; gain(ram?14:7,'止めた!','of'); S.block(); slowmo(.4,.14); } }

/* ── 1ステップ ── */
const ctl = { x:0,y:0,g:0, camF:[0,-1] };
function sim(dt) {
  const real=dt, slowA=P.zone>0?.5:1; const o=off(), d=def(); G.match+=dt;
  // プレイヤーの向き(画面基準)
  const f=ctl.camF, r=[-f[1],f[0]], m=Math.hypot(ctl.x,ctl.y); P.wish=m>.12?[(r[0]*ctl.x+f[0]*ctl.y)/Math.max(1,m),(r[1]*ctl.x+f[1]*ctl.y)/Math.max(1,m)]:[0,0]; P.wk=1;
  if (G.phase==='live') {
    if (!P.guard) P.stam=Math.min(100,P.stam+dt*24);
    if (ball.st==='held') { if (G.poss===0) aiDefend(dt*slowA); else { aiAttack(dt); if (m<.12&&P.st==='move') { const {n}=lane(A), k=Math.max(.6,hd(A)-1.45), dx=n[0]*k-P.x, dz=n[1]*k-P.z, q=Math.hypot(dx,dz); P.wish=q>.08?[dx/q*clamp(q*2)*.62,dz/q*clamp(q*2)*.62]:[0,0]; } else if (m>.12) P.wk=1.06; }
      guardStep(dt,m);
      if (!['shoot','dunk'].includes(o.st)) { G.clock-=dt; if (G.clock<=0) { S.buzz(); ball.st='loose'; ball.vx=ball.vz=0; ball.vy=1; ball.t=-9; turnover(1-G.poss,'時間切れ',G.poss?'of':'df'); } }
      if (G.poss===0&&!G.passed&&hd(P)<hd(A)-.3&&gap()<2.3&&hd(P)<6.4&&P.st!=='dunk') { G.passed=true; gain(13,A.st==='fall'?'':'突破!','of'); slowmo(.34,.5); G.spd=1; S.whoosh(); }
    } else { const [lx,lz]=land(); for (const e of [P,A]) { const dx=lx-e.x, dz=lz-e.z, q=Math.hypot(dx,dz); if (e.id||m<.12) { e.wish=q>.15?[dx/q*clamp(q*2),dz/q*clamp(q*2)]:[0,0]; e.wk=e.id?(ball.rim||ball.t>.75?.86:0):(ball.rim||ball.t>.75?.8:0); }
        if (e.id&&ball.rim&&e.st==='move'&&q<.8&&ball.y<3.2&&ball.vy<0&&ball.y>2.3) { set(e,'jump'); e.vy=3; }
        if ((ball.rim||ball.t>1.1)&&ball.y<HOOP.y-.1&&!['fall','stumble','dunk'].includes(e.st)&&Math.hypot(ball.x-e.x,ball.z-e.z)<.72&&ball.y<e.y+2.3*scl(e)) { rebound(e); break; } }
      if (ball.st!=='held'&&ball.t>5&&G.phase==='live') turnover(1-ball.by,'アウト','sm'); }
  } else { A.wish=[0,0]; P.wish=[0,0]; if (G.phase==='dead'&&(ball.st==='loose')) {} }
  if (G.phase!=='live'||ball.st!=='held'||!G.poss) P.guard=false;
  step(P,dt); step(A,dt*slowA);
  contact(o,d,dt,m);
  // ボール
  if (ball.st==='held') { const e=off(), q=ballLocal(e), w=wpt(e,q); const v=[(w[0]-ball.x),(w[1]-ball.y),(w[2]-ball.z)]; [ball.x,ball.y,ball.z]=w; ball.R=M4.mul(M4.rot([Math.cos(e.yaw),0,-Math.sin(e.yaw)],dt*7),ball.R); } else ballStep(dt);
  // ゴールとネットのばね
  G.hoopV+=(-G.hoopK*260-G.hoopV*5)*dt; G.hoopK+=G.hoopV*dt; for (let i=0;i<3;i++) { G.netV[i]+=(-G.net[i]*150-G.netV[i]*6)*dt; G.net[i]+=G.netV[i]*dt; }
  for (const e of [P,A]) pose(e,dt*(e.id?slowA:1));
}
/* 体と体のぶつかり合い:体重・勢い・踏ん張りで押し合う */
function contact(o,d,dt,stick) {
  if (P.st==='fall'||A.st==='fall'||Math.abs(P.y-A.y)>1.05) return; const g=gap(); if (d===P&&walled()&&o.y<=.05&&o.st!=='dunk') return guardHit(o,d,dt,(o.x-d.x)/(g||1),(o.z-d.z)/(g||1),g); const slip=['cross','spin','dash'].includes(o.st)&&o.y<=0&&!o.ram, fixed=o.st==='dunk'?o:d.st==='dunk'?d:null, R=slip?.5:fixed?.62:.76; if (g>=R) return;
  const nx=(o.x-d.x)/(g||1), nz=(o.z-d.z)/(g||1), live=G.phase==='live';
  const br=e=>{ const s=e===o?-1:1; return e.st==='move'&&e.y<=0&&(e.id?(d===e?.55:.8):stick>.12?1:.15)*((e.wish[0]*nx+e.wish[1]*nz)*s>.35?1:0); }, bo=br(o), bd=br(d), mo=mass(o)*(1+bo*.45)*(o.y>.05?.55:1)*(slip?1.5:1), md=mass(d)*(1+bd*1.1)*(d.y>.05?.55:1);
  const q=R-g, so=fixed===o?0:fixed===d?1:md/(mo+md); o.x+=nx*q*so; o.z+=nz*q*so; d.x-=nx*q*(1-so); d.z-=nz*q*(1-so);
  const vn=(o.vx-d.vx)*nx+(o.vz-d.vz)*nz; if (vn>=0) { return; }
  const c=-vn, J=(1.12)*c/(1/mo+1/md)*(slip?.3:1), vo=J/mo, vd=J/md; if (fixed!==o) { o.vx+=nx*vo; o.vz+=nz*vo; } if (fixed!==d) { d.vx-=nx*vd; d.vz-=nz*vd; }
  const fresh=o.ct<=0; o.ct=d.ct=.16; o.cn=[-nx,-nz]; d.cn=[nx,nz]; if (!live||fixed) return;
  if (!fresh) { shove(d,-nx*vd,-nz*vd,.9); shove(o,nx*vo,nz*vo,.5); if (Math.random()<dt*5) { S.squeak(); dust(d.x,d.z,2); } return; }
  if (c<.9) return; const h=clamp(c/6); G.hit=Math.max(G.hit||0,c); S.body(.22+h*.6); shove(d,-nx*Math.max(.4,vd),-nz*Math.max(.4,vd),slip?2.2:3.4); shove(o,nx*Math.max(.3,vo),nz*Math.max(.3,vo),2.2); dust(d.x,d.z,3+h*8|0); if (d.y>.1||o.y>.1) { for (const e of [o,d]) if (e.y>.1&&c>2.4) e.airhit=true; }
  G.shake=Math.max(G.shake,.12+h*.3); if (!d.id||!o.id) vib(10+h*30); if (c>2.6) slowmo(.4,.09);
  if (d.id===0&&d.y<=0&&d.st==='move'&&c>2.7) { if (bd>.5) { if (c>3&&!slip&&o.y<=0) { set(o,'stumble'); o.t=-.2; gain(16,'踏ん張った!','of'); } } else { set(d,'bump'); d.bt=.22+h*.3; d.vx-=nx*(.6+h*1.4); d.vz-=nz*(.6+h*1.4); if (o.ram) { say('押し込まれた!','df',.7); set(o,'move'); o.think=.22; o.vx*=.15; o.vz*=.15; } } }
  else if (o.id===0&&o.y<=0&&['move','dash'].includes(o.st)&&c>4&&A.st==='move') { set(o,'bump'); o.bt=.2; } }
function rebound(e) { const same=e.id===ball.by; S.dribble(.4); if (same) { ball.st='held'; G.poss=e.id; e.hs=-1; e.last=0; set(e,'move'); if(e.y>.05) {e.y=0;} G.clock=Math.max(G.clock,7); G.passed=false; (e.id?P:A).pp=[e.x,e.z]; say('リバウンド!',e.id?'df':'of',.7); if(e.id) e.think=.3; else gain(8); } else { ball.st='held'; G.poss=e.id; if(e.y>.05)e.y=0; set(e,'move'); turnover(e.id,'リバウンド',e.id?'df':'of'); if(!e.id) gain(8); } ui(); }

/* ── ボール位置と姿勢 ── */
const wpt = (e,q) => { const s=scl(e), a=e.yaw+(e.spinO||0), c=Math.cos(a), n=Math.sin(a); return [e.x+(q[0]*c+q[2]*n)*s, e.y+q[1]*s, e.z+(-q[0]*n+q[2]*c)*s]; };
const lpt = (e,w) => { const s=scl(e), a=e.yaw+(e.spinO||0), c=Math.cos(a), n=Math.sin(a), x=w[0]-e.x, z=w[2]-e.z; return [(x*c-z*n)/s,(w[1]-e.y)/s,(x*n+z*c)/s]; };
function ballLocal(e) { const h=e.hs, r=e.run; switch (e.st) {
  case 'cross': { const u=clamp(e.t/.25), x=mix(e.hs0,h,ease(u))*.4; return [x,.13+Math.abs(2*u-1)*.62,.34]; }
  case 'spin': return [h*.27,.82,.26]; case 'back': return [h*.3,.86,.3]; case 'bump': return [h*.34,.8,.3]; case 'stumble': return [h*.3,.8,.35];
  case 'shoot': { const u=ease(clamp(e.t/(e.id?e.relT*.85:.42))); return [mix(h*.2,-.07,u),mix(.9,1.93,u),mix(.34,.2+.12*Math.sin(u*3.14),u)]; }
  case 'fake': { const u=Math.sin(clamp(e.t/.4)*Math.PI); return [mix(h*.2,-.05,u),mix(.95,1.72,u),.34]; }
  case 'dunk': { const k=clamp(e.t/e.D); if (e.typ===0) return [0,mix(.95,k>.8?1.86:2.0,ease(clamp(k*1.7))),k>.8?.42:mix(.3,-.02,ease(clamp(k*1.6)))]; if (e.typ===1) { const u=ease(clamp(k*1.7)), v=ease(clamp((k-.74)/.26)); return [-.2*(1-v)-.03,mix(mix(.95,1.86,u),1.88,v),mix(mix(.3,-.3,u),.44,v)]; }
    const a=-1.2-ease(clamp((k-.1)/.86))*(TAU*.98-.9); return [-.22*(1-k),1.36+Math.sin(a+Math.PI)*-.55*(k<.96?1:.95)+(k>.8?.02:0),Math.cos(a)*.5*(1-.2*k)]; }
  default: { const H=.98-.1*r, u=2*e.bp-1, y=.13+(H-.13)*(1-u*u); return [h*(.34+.04*r),y,.26+.16*r]; } } }
function pose(e, dt) { const T=Float32Array.from(REST), me=G.poss===e.id&&ball.st==='held', ph=e.ph, r=e.run, a=e.yaw+(e.spinO||0); let k=18;
  const lv=[(e.vx*Math.cos(a)-e.vz*Math.sin(a)),(e.vx*Math.sin(a)+e.vz*Math.cos(a))], v=Math.hypot(...lv)||1, dx=lv[0]/v, dz=lv[1]/v, sd=me||G.phase!=='live'&&G.phase!=='ready'?.1:1;
  const feet=(st,lift,wide)=>{ const s=Math.sin(ph), c=Math.cos(ph), S0=st*r*.42; T[10]=.13+wide+dx*s*S0; T[12]=dz*s*S0; T[11]=.07+Math.max(0,c)*lift*r; T[13]=-.13-wide-dx*s*S0; T[15]=-dz*s*S0; T[14]=.07+Math.max(0,-c)*lift*r; };
  const hands=(L0,R0)=>{ if(L0){T[4]=L0[0];T[5]=L0[1];T[6]=L0[2];} if(R0){T[7]=R0[0];T[8]=R0[1];T[9]=R0[2];} };
  const br=Math.sin(G.time*2.4+e.id)*.008;
  if (e.st==='move'||e.st==='dash'||e.st==='reach') { const low=(G.phase==='live'||G.phase==='ready')?1:0; feet(1.15,.30,low*(me?.05:.13)); T[0]=.95-.09*low-.05*r+Math.abs(Math.sin(ph))*.035*r+br; T[1]=.1+.16*low+.16*r*dz; T[2]=-dx*r*.16; T[3]=me?0:Math.sin(ph)*.12*r; T[16]=-.18*low;
    if (me) { const q=lpt(e,[ball.x,ball.y,ball.z]), hy=Math.max(.74,q[1]+.10), o=[-e.hs*.36,1.02,.26+Math.sin(ph)*.12*r]; const h=[q[0],hy,q[2]-.03]; e.hs>0?hands(h,o):hands(o,h); k=26; }
    else if (e.guard) { const u=Math.sin(G.time*9)*.04, p=e.gt>0?1:0; T[0]-=.1+.03*p; T[1]+=.1+.1*p; T[10]+=.09; T[13]-=.09; p?hands([.3,1.18+u,.5],[-.3,1.14-u,.5]):hands([.66,1.12+u,.24],[-.66,1.12-u,.24]); k=24; }
    else if (low) { const u=Math.sin(G.time*5)*.05; hands([.52,1.12+u,.3],[-.52,1.12-u,.3]); if (e.id===1) { T[2]+=-e.lean*.38*-1*(1); T[10]+=e.lean<-.2?.1:0; T[0]-=Math.abs(e.lean)*.05; } }
    else { const s=Math.sin(ph)*.3*r; hands([.26,.95,.1-s],[-.26,.95,.1+s]); }
    if (e.st==='dash') { T[1]+=.24; T[0]-=.06; if (e.ram) { T[1]+=.12; T[2]=.18*e.hs; T[3]=.7*e.hs; } } if (e.st==='reach') { T[1]+=.25; T[0]-=.1; hands([.5,1,.1],[-.05,.9,.62]); T[3]=.5; k=30; } }
  else if (e.st==='cross') { const q=ballLocal(e), u=clamp(e.t/.28), sx=-e.s; T[0]=.76; T[1]=.36; T[2]=e.s*.32*Math.sin(u*Math.PI); T[3]=sx*.25; T[10]=.3+(sx>0?.16:0); T[13]=-.3-(sx<0?.16:0); T[12]=sx>0?.1:-.12; T[15]=sx<0?.1:-.12; const hx=[q[0],Math.max(.6,q[1]+.08),q[2]]; u<.5?(e.hs0>0?hands(hx,[-.3,.7,.35]):hands([.3,.7,.35],hx)):(e.hs>0?hands(hx,[-.3,.8,.3]):hands([.3,.8,.3],hx)); T[16]=-.25; k=28; }
  else if (e.st==='spin') { T[0]=.82; T[1]=.24; T[10]=.2; T[13]=-.2; T[12]=.12; T[15]=-.14; T[14]=.14; hands([.3,.88,.3],[-.3,.88,.3]); k=24; }
  else if (e.st==='back') { T[0]=.84; T[1]=-.1; T[12]=.34; T[11]=.1; T[15]=-.14; T[14]=.12; hands([.26,.9,.3],[-.26,.92,.3]); k=24; }
  else if (e.st==='shoot'||e.st==='fake') { const q=ballLocal(e), u=e.st==='fake'?Math.sin(clamp(e.t/.4)*Math.PI):clamp(e.t/.3), air=e.y>.03; T[0]=e.f?.98:.95-.16*Math.sin(clamp(e.t/.24)*Math.PI*.9); T[1]=.04; T[16]=-.22; if (e.rel) hands([.2,1.5,.2],[-.08,1.92,.34]); else hands([q[0]+.11,q[1]-.04,q[2]+.02],[q[0]-.05,q[1]-.1,q[2]-.07]); if (air) { T[11]=T[14]=.02; T[12]=-.05; T[15]=.04; } k=24; }
  else if (e.st==='jump') { if (e.load>0) { T[0]=.68; T[1]=.52; T[16]=-.35; T[10]=.18; T[13]=-.18; T[12]=.12; T[15]=-.12; hands([.36,.72,-.32],[-.36,.72,-.32]); k=30; }
    else { const v0=e.v0||4, r1=clamp(1-e.vy/v0), dn=clamp(-e.vy/3.2), tk=Math.sin(clamp(r1)*Math.PI/2)*(1-dn), df=e.id===(G.poss?0:1), rc=clamp(r1*1.9)*(1-dn*.75); T[0]=.99; T[1]=mix(.14,-.07,r1)+dn*.2; T[17]=-.09*(1-dn)+.05*dn; T[16]=-.36+dn*.45;
      if (df) hands([mix(.3,.24,rc),mix(1.15,1.76,rc),mix(.3,.12,rc)],[mix(-.3,-.1,rc),mix(1.2,1.95,rc),mix(.26,.2+.26*clamp((r1-.7)*3),rc)]); else hands([.46,mix(1.05,1.4,tk),.14],[-.46,mix(1.05,1.4,tk),.14]); T[3]=df?-.28*rc:0;
      if (e.runup) { T[11]=.08+.42*tk; T[12]=.24*tk+.1*dn; T[14]=.05+.12*tk; T[15]=-.34*tk; } else { T[11]=.05+.2*tk; T[12]=-.16*tk+.1*dn; T[14]=.05+.32*tk; T[15]=-.32*tk+.04*dn; } T[10]=.13+.05*dn; T[13]=-.13-.05*dn; k=22; } }
  else if (e.st==='wind') { const u=ease(clamp(e.t/.24)); T[0]=.95-.24*u; T[1]=.2+.34*u; T[2]=.2*u*e.hs; T[3]=.6*u*e.hs; T[12]=.3; T[15]=-.34; T[14]=.1; T[16]=-.3; hands(e.hs>0?[.4,.9,-.12]:[.2,1.12,.36],e.hs>0?[-.2,1.12,.36]:[-.4,.9,-.12]); k=22; }
  else if (e.st==='bump') { const u=clamp(e.t/(e.bt||.3)), s=Math.sin(u*Math.PI), f=e.cn[0]*Math.sin(a)+e.cn[1]*Math.cos(a); T[0]=.9-.1*s; T[1]=-.12*s*Math.sign(f||1); T[10]=.2; T[13]=-.2; const st=Math.sin(u*Math.PI*2); T[12]=-.34*f*clamp(u*2.2); T[11]=.07+.2*Math.max(0,st); T[15]=.18*f-.4*f*clamp(u*2-1); T[14]=.07+.18*Math.max(0,-st); hands([.62,1.2+.1*s,.18-.1*s],[-.62,1.16+.14*s,.2-.1*s]); T[16]=.12*s; k=26; }
  else if (e.st==='dunk') { const q=ballLocal(e), kk=clamp(e.t/e.D); T[0]=.99; if (!e.done&&kk<.13) { const h=[q[0]-.02,q[1]-.02,q[2]-.08]; T[0]=.72; T[1]=.46; T[12]=.34; T[15]=-.3; T[14]=.12; T[16]=-.4; hands([.34,.9,.1],h); k=30; } else if (!e.done) { T[1]=kk>.75?.28:-.12; T[17]=kk<.7?-.12:.1; T[11]=.34; T[12]=.16; T[14]=.14; T[15]=-.42; if (kk>.8) { T[11]=.24; T[12]=-.12; T[15]=-.3; } const h=[q[0]-.02,q[1]-.02,q[2]-.08]; e.typ===0?hands([q[0]+.13,q[1]-.02,q[2]],[q[0]-.13,q[1]-.02,q[2]]):hands([.42,1.5-kk*.3,.22],h); k=34; } else { hands(e.typ===0?[.14,1.92,.34]:[.4,1.1,.2],[-.1,1.94,.34]); T[11]=.36; T[12]=.34; T[14]=.3; T[15]=.28; T[17]=-.2; k=16; } }
  else if (e.st==='fall') { const u=clamp(e.t/.3), up=clamp((e.t-1.05)/.45); if (up>0) { T[0]=mix(.24,.8,up); T[1]=mix(-.5,.5,up); hands([.35,mix(.12,.8,up),mix(-.35,.3,up)],[-.35,mix(.12,.8,up),mix(-.35,.3,up)]); T[12]=mix(.72,.12,up); T[15]=mix(.6,-.12,up); T[11]=T[14]=.07; } else { T[0]=mix(.7,.2,u); T[1]=mix(-.2,-.62,u); T[2]=.12; hands([.42,mix(1.1,.07,u),-.42],[-.42,mix(1.2,.07,u),-.38]); T[10]=.2; T[12]=.74; T[11]=.09+.3*(1-u); T[13]=-.22; T[15]=.62; T[14]=.1+.4*(1-u); T[16]=.35; } k=14; }
  else if (e.st==='stumble') { const u=Math.sin(e.t*16); T[0]=.78; T[1]=.5; T[2]=u*.15; hands([.6,1+u*.15,.25],[-.6,1-u*.15,.2]); T[12]=.32; T[15]=-.25; T[14]=.16; k=16; }
  else if (e.st==='cheer') { const u=Math.abs(Math.sin(G.time*5)); T[0]=.96; T[1]=-.12; hands([.36,1.86+u*.05,.05],[-.3,1.9,.1]); T[16]=-.35; e.y=u*.22; k=12; }
  else if (e.st==='idle') { T[0]=.95+br; T[1]=.04; const q=[-.02,1.0,.27]; if (e.id) { hands([.3,.98,.05],[-.38,1.66,.24]); T[1]=-.05; T[2]=.05; T[16]=-.05; } else { hands([.13,1.0,.3],[-.13,1.02,.27]); } T[10]=.17; T[13]=-.17; T[15]=.1; k=10; }
  else if (e.st==='sad') { T[0]=.8; T[1]=.75; hands([.16,.62,.34],[-.16,.62,.34]); T[16]=.4; k=8; }
  // 着地の沈み込み・押し合い・力で揺れる上体
  if (e.land>0&&e.y<=0.02) { const d=Math.sin(clamp(1-e.land/e.landT)*Math.PI*.9+.25)*e.landA; T[0]-=.27*d; T[1]+=.34*d; T[10]+=.07*d; T[13]-=.07*d; T[5]-=.22*d; T[8]-=me?0:.22*d; T[4]+=.08*d; T[7]-=me?0:.08*d; T[16]-=.15*d; k=Math.max(k,30); }
  const fw=e.sw[0]*Math.sin(a)+e.sw[1]*Math.cos(a), sd2=e.sw[0]*Math.cos(a)-e.sw[1]*Math.sin(a), mg=Math.min(.6,Math.hypot(fw,sd2));
  if (e.ct>0&&['move','dash'].includes(e.st)) { const cf=e.cn[0]*Math.sin(a)+e.cn[1]*Math.cos(a), cs=e.cn[0]*Math.cos(a)-e.cn[1]*Math.sin(a); T[1]+=.2*cf; T[2]-=.2*cs; T[0]-=.07; T[12]-=.16*cf; T[15]-=.26*cf; if (!me) hands([.24+cs*.1,1.2,.42],[-.24+cs*.1,1.14,.42]); else { const i=e.hs>0?7:4; T[i]=-e.hs*.3; T[i+1]=1.12; T[i+2]=.4; } }
  if (!['fall','dunk'].includes(e.st)) { T[1]+=fw*1.15; T[2]-=sd2*1.15; T[16]-=fw*.5; if (mg>.1) { const w=(mg-.1)*1.3; T[4]+=w*.5; T[5]+=w*.35; if (!me) { T[7]-=w*.5; T[8]+=w*.35; } if (e.y<=0) { T[sd2>0?10:13]+=sd2*.5; T[fw<0?15:12]+=fw*.5; } } } else if (e.st==='fall') T[1]+=fw*.4;
  const q=1-Math.exp(-k*dt); for (let i=0;i<PN;i++) e.pose[i]+=(T[i]-e.pose[i])*q; }

/* ── カメラ ── */
const cam = { p:[0,3,14], a:[0,1.5,2], f:.9 };
function camera(dt) { const po=E.h>E.w, base=po?1.12:.86; let p,a,f=base,k=5; const o=off();
  if (G.phase==='menu') { const t=Math.sin(G.time*.35)*.22; p=po?[Math.sin(t-.32)*4.7,1.25,5+Math.cos(t-.32)*4.7]:[Math.sin(t-.2)*4.3-.0,1.2,5+Math.cos(t-.2)*4.3]; a=po?[.05,1.12,5]:[-1.15,1.15,5]; f=po?.98:.78; k=4; }
  else if (G.phase==='intro') { const u=clamp(G.t/2.7), s=scl(A), t=mix(-.9,.35,ease(u)); p=[A.x+Math.sin(t)*2.5*s,.55+u*.9*s,A.z+Math.cos(t)*(po?3.4:2.7)*s]; a=[A.x+(po?0:-.55),1.32*s-(po?.0:0),A.z]; f=po?.95:.78; k=G.t<.05?99:7; }
  else if (G.phase==='over') { const e=G.score[0]>G.score[1]?P:A, t=e.yaw+Math.sin(G.time*.35)*.65; p=[e.x+Math.sin(t)*3.7,1.1,e.z+Math.cos(t)*3.7]; a=po?[e.x,.72,e.z]:[e.x+Math.cos(t)*1.05,1.25,e.z-Math.sin(t)*1.05]; f=po?1.05:.85; k=3; }
  else if (G.phase==='replay') { const u=G.t; const cut=u>1.6; p=cut?[-G.repS*2.5,3.9-(u-1.6)*.25,2.5]:[G.repS*(3.3-u*.25),1.0+u*.22,3.1-u*.2]; if (cut&&!G.cut) { cam.p=p; } G.cut=cut; a=[0,2.1,.5]; const r=G.rep; if (r) a=[r.p[0]*.7,mix(1.4,r.p[1]+1.5,.7),r.p[2]*.7]; f=po?1.15:.85; k=G.t<.05?99:8; }
  else { const e=ball.st==='held'?o:null, fx=e?(e.id?mix(e.x,P.x,.42):e.x):mix(P.x,A.x,.5), fz=e?(e.id?mix(e.z,P.z,.2):e.z):mix(P.z,A.z,.5), dx=fx*.82, dz=fz+5.5, d=Math.hypot(dx,dz)||1, n=[dx/d,dz/d], D=(po?5.3:4.7)+(G.poss?.35:0); if (G.poss) { if (Math.abs(fx)>1.6) G.camS=fx>0?-1:1; G.camA=damp(G.camA||0,G.camS*.5,3,dt); const c=Math.cos(G.camA),s=Math.sin(G.camA),q=[n[0]*c+n[1]*s,n[1]*c-n[0]*s]; n[0]=q[0]; n[1]=q[1]; } else G.camA=0; p=[fx+n[0]*D,(po?2.9:2.5)+(G.poss?1.05:0)+(P.zone>0?-.35:0),fz+n[1]*D]; ; const near=clamp((fz-1)/7); a=[fx*mix(.5,.9,near),mix(1.75,1.35,near)-(po?.75:0),mix(-.3,fz-3.4,near)]; f=base+(P.zone>0?.12:0)+(o.st==='dash'?.06:0); k=P.zone>0?8:5.2; if (G.poss) { const u=.72; a[0]=mix(a[0],fx-n[0]*3,u); a[2]=mix(a[2],fz-n[1]*3,u); } ctl.camF=[-n[0],-n[1]];
    if (ball.st==='shot') { a=V.lerp(a,[ball.x*.5,Math.max(1.6,ball.y*.75),ball.z*.4],.45); }
    if (o.st==='dunk'||G.phase==='dead'&&G.dunkCam) { const s=G.dunkSide; p=[s*(po?4.1:3.1)+o.x*.5,1.0+o.y*.25,(po?3.9:3.2)+o.z*.55]; a=[o.x*.8,mix(1.6,o.y+1.35,.8),o.z*.78]; f=base*(P.zone>0?1.08:.98); k=6.5; } else if (G.phase==='live') G.dunkCam=0;
    if (G.focus&&G.focus.t>0) { G.focus.t-=dt; f*=.82; a=V.lerp(a,[A.x,.8,A.z],.55); } }
  const q=1-Math.exp(-k*dt); cam.p=V.lerp(cam.p,p,q); cam.a=V.lerp(cam.a,a,Math.min(1,q*1.35)); cam.f=mix(cam.f,f,Math.min(1,q*1.3)); if (cam.p[1]<.35) cam.p[1]=.35;
  const s=G.shake*G.shake*.55, j=()=>(Math.random()-.5)*s; E.camera([cam.p[0]+j(),cam.p[1]+j(),cam.p[2]+j()],[cam.a[0]+j()*.6,cam.a[1]+j()*.6,cam.a[2]],cam.f,j()*.05); G.shake=Math.max(0,G.shake-dt*1.5); }

/* ── 描画 ── */
let rec=[];
const snap = () => ({ t:G.simT, p:[P.x,P.y,P.z,P.yaw+(P.spinO||0),...P.pose], a:[A.x,A.y,A.z,A.yaw+(A.spinO||0),...A.pose], b:[ball.x,ball.y,ball.z], R:ball.R, h:G.hoopK, n:G.net.slice(), z:P.zone>0, br:G.broken });
const I16 = () => M4.trs([0,0,0]);
function bolt(a, b, w, col, al) { let p=a; const n=6; for (let i=1;i<=n;i++) { const u=i/n, j=i<n?.16:0, q=V.add(V.lerp(a,b,u),[rnd(-j,j),rnd(-j,j),rnd(-j,j)]); E.line(true,p,q,w,col,al); E.line(true,p,q,w*4,[.1,.35,1],al*.25); p=q; } }
function draw(dt) {
  const R0=G.phase==='replay'&&G.rep, z=R0?R0.z:P.zone>0, blink=(G.time*18|0)%2;
  E.draw(venue.floor,I16(),{tex:venue.ft,gloss:G.lv===3?.95:G.lv===4?.7:.28,noShadow:true,floor:true}); E.draw(venue.st,I16(),{gloss:.15}); E.draw(venue.city,I16(),{mode:3,noShadow:true}); E.draw(venue.crowd,I16(),{bob:clamp(G.cheer*1.2+.06),rim:.35,noShadow:true}); E.draw(venue.fence,I16(),{mode:2,tex:fenceT,noShadow:true});
  const hk=R0?R0.h:G.hoopK, hm=M4.mul(M4.mul(M4.move(0,3.2,-2.1),M4.rot([1,0,0],hk*.16)),M4.move(0,-3.2,2.1)); E.draw(HM.pole,I16(),{gloss:.4}); if (!G.broken) E.draw(HM.board,hm,{gloss:.6}); else E.draw(HM.frame,hm,{gloss:.5});
  for (const s of shards) { const m=M4.mul(M4.move(...s.p),M4.rot(s.ax,s.a)), q=s.q.map(v=>M4.pt(m,v)), gl=.55+.45*Math.abs(Math.sin(s.a*1.7)); E.q(false,...q,3,s.o?[.95,.4,.2]:[.75*gl+.1,.88*gl+.1,.95*gl+.05],.88); if (gl>.985) E.bill(true,s.p,.14,.14,0,[.8,.95,1],.9); } const rm=M4.mul(hm,M4.mul(M4.mul(M4.move(0,3.05,-.4),M4.rot([1,0,0],hk*.35)),M4.move(0,-3.05,.4))); E.draw(HM.rim,rm,{gloss:.6});
  // ネット
  const nt=R0?R0.n:G.net, NS=12, pts=[]; for (let r=0;r<=5;r++) { const u=r/5, rad=mix(.238,.135,Math.sin(u*Math.PI/2))*(1-.25*clamp(-nt[1])*u), row=[]; for (let i=0;i<NS;i++) { const a=(i+(r%2)*.5)/NS*TAU, k=u*u; row.push(M4.pt(rm,[Math.sin(a)*rad+nt[0]*k*.35,HOOP.y-u*.44-nt[1]*k*.55*(nt[1]>0?1.6:.5),Math.cos(a)*rad+nt[2]*k*.35])); } pts.push(row); }
  for (let r=0;r<5;r++) for (let i=0;i<NS;i++) { const o=r%2?1:-1, w=.0068; E.line(false,pts[r][i],pts[r+1][i],w,[.97,.97,.95],1,3); E.line(false,pts[r][i],pts[r+1][(i+o+NS)%NS],w,[.97,.97,.95],1,3); }
  // 選手
  const zc=[.3,.75,1], ra=R0?R0.p:null, rb=R0?R0.a:null, rootP=ra?{x:ra[0],y:ra[1],z:ra[2],yaw:ra[3]}:{x:P.x,y:P.y,z:P.z,yaw:P.yaw+(P.spinO||0)}, rootA=rb?{x:rb[0],y:rb[1],z:rb[2],yaw:rb[3]}:{x:A.x,y:A.y,z:A.z,yaw:A.yaw+(A.spinO||0)}, poP=ra?ra.slice(4):P.pose, poA=rb?rb.slice(4):A.pose;
  const showP=G.phase!=='intro', showA=G.phase!=='menu'||false; const bl=t=>(G.time+t)%3.3<.11?4:0, md=e=>{ if (G.phase==='over') return (G.score[0]>G.score[1])===(e.id===0)?2:3; if (['dunk','shoot','jump','reach'].includes(e.st)) return 1; if (['fall','stumble','bump'].includes(e.st)) return 3; return bl(e.id*1.4); }; if (showP) heroL.draw(rootP,poP,null,Object.assign({mood:R0?1:md(P)},z?{rimC:[.3,1,2.1],rim:1}:{})); const far=(r,m)=>Math.hypot(r.x-E.eye[0],r.y+1-E.eye[1],r.z-E.eye[2])>m;
  if (showA&&(G.phase!=='dead'&&G.phase!=='replay'&&P.st!=='dunk'||far(rootA,2.1))) foeL.draw(rootA,poA,null,Object.assign({mood:R0?1:md(A)},A.zone>0?{rimC:[2,.7,.15],rim:1.4}:{}));
  for (const g of ghosts) (g.id?foeL:heroL).draw(g.r,g.p,{col:g.id?[1,.4,.1]:z||g.z?zc:[1,.55,.25],a:g.l/g.m*(z||g.z?.1:.09)});
  for (const [r,on] of [[rootP,showP],[rootA,showA]]) if (on) { const k=1-clamp(r.y/2.5)*.6; E.floor(false,r.x,r.z,.52*k,.52*k,0,[0,0,0],.6*k,0,.012); }
  const bp=R0?R0.b:[ball.x,ball.y,ball.z], bs=true; if (bs) { const b=G.phase==='menu'?wpt(P,[0,1.0,.36]):G.phase==='intro'?wpt(A,[-.40,2.02,.26]):G.phase==='over'?[P.x+5,.12,P.z-5]:bp; E.draw(ballM,M4.mul(M4.move(b[0],b[1],b[2]),R0?R0.R:G.phase==='intro'?M4.rot([.2,.97,0],G.time*13):ball.R),{tex:ballT,gloss:.35,rim:.5}); if (b[1]<3) E.floor(false,b[0],b[2],.16,.16,0,[0,0,0],.5*(1-b[1]/4),0,.013); }
  if (G.phase==='live'||G.phase==='ready') {
    E.floor(true,P.x,P.z,.5,.5,1,z?zc:[1,.45,.15],.85,0,.02); E.floor(true,A.x,A.z,.5,.5,1,[.9,.9,.9],.28,0,.02);
    if (G.poss===0) { const r=dunkR(), on=hd(P)<r, c=P.zone>0?[.3,.75,1]:[1,.5,.12]; for (let i=0;i<28;i++) { const a=-1.62+i/28*3.24, b=a+.085; E.line(true,[Math.sin(a)*r,.03,Math.cos(a)*r],[Math.sin(b)*r,.03,Math.cos(b)*r],on?.075:.05,stance()==='in'?[1,.12,.08]:c,on?1:.75,3); } }
    if (G.poss===0&&stance()==='in') for (let i=0;i<40;i++) { const a=-1.28+i/40*2.56, b=a+.04; E.line(true,[Math.sin(a)*(ARC+.12),.03,Math.cos(a)*(ARC+.12)],[Math.sin(b)*(ARC+.12),.03,Math.cos(b)*(ARC+.12)],.055,[.2,1,.5],.95,3); }
    if (G.poss===0&&G.phase==='live') { const lt=lane(P).l; if (Math.abs(A.lean)>L().th&&gap()<2.7&&A.st==='move'&&A.imm<=0) { const s=-Math.sign(A.lean), a=Math.atan2(-lt[1]*s,lt[0]*s); for (let i=0;i<3;i++) E.floor(true,P.x+lt[0]*s*(.85+i*.38),P.z+lt[1]*s*(.85+i*.38),.24,.3,4,[.25,1,.5],(blink?1:.7)*(1-i*.2),a,.03); }
      if (A.st==='reach'&&A.t<.25) mark(A,[1,.75,.1]);
      if (P.st==='shoot'&&!P.rel) {} }
    if (P.guard) { const n=lane(A).n, a0=Math.atan2(n[0],n[1]), c=P.stam<30?[1,.35,.1]:[.35,.85,1]; for (let i=0;i<10;i++) { const a=a0-.95+i*.19, b=a+.16, R=.62; E.line(true,[P.x+Math.sin(a)*R,.03,P.z+Math.cos(a)*R],[P.x+Math.sin(b)*R,.03,P.z+Math.cos(b)*R],P.gt>0?.1:.06,c,P.gt>0?1:.75,3); } }
    if (G.poss===1&&A.st==='wind') { const dx=P.x-A.x, dz=P.z-A.z, q=Math.hypot(dx,dz)||1, an=Math.atan2(-dz,dx); for (let i=0;i<3;i++) E.floor(true,A.x+dx/q*(.55+i*.36),A.z+dz/q*(.55+i*.36),.26,.32,4,[1,.35,.08],clamp(A.t*12-i),an,.03); }
    if (G.poss===1&&A.tele&&(A.st==='shoot'&&!A.rel)) mark(A,[1,.25,.12]); if (G.poss===1&&A.st==='dunk'&&!A.done) mark(A,[1,.25,.12]); }
  if (P.st==='dunk'&&!P.done&&G.phase==='live'&&P.t/P.D<.84) { const k=P.t/P.D, ok=Math.abs(k-.66)<tapW(), c=P.tap!==null||ok?[.3,1,.5]:[1,1,1], s=.34+Math.max(0,.66-k)*1.15, b=[ball.x,ball.y,ball.z]; E.bill(true,b,.36,.36,1,c,.95); if (P.tap===null) E.bill(true,b,s,s,1,c,1); }
  // ZONE
  if (z&&showP) { const r=rootP; for (let i=0;i<4;i++) { const a=rnd(TAU),b=a+rnd(1,2.4); bolt([r.x+Math.cos(a)*.42,r.y+rnd(.1,1.9),r.z+Math.sin(a)*.42],[r.x+Math.cos(b)*.5,r.y+rnd(.1,2),r.z+Math.sin(b)*.5],.009,[.75,.95,1],.95); } if (Math.random()<.5) { const a=rnd(TAU); bolt([r.x,r.y+.6,r.z],[r.x+Math.cos(a)*1.3,.02,r.z+Math.sin(a)*1.3],.011,[.7,.9,1],.9); } E.floor(true,r.x,r.z,1.3,1.3,0,[.1,.4,1],.6,0,.018); E.bill(true,[r.x,r.y+1,r.z],1.15,1.5,0,[.08,.3,.9],.18); E.bill(true,bp,.42,.42,0,[.25,.65,1],.8); }
  if (A.zone>0&&showA) { for (let i=0;i<2;i++) part(A.x+rnd(-.4,.4),rnd(.1,1.2),A.z+rnd(-.4,.4),0,rnd(1,2.6),0,[1,.45,.1],.45,.06,1,-2); E.floor(true,A.x,A.z,1.1,1.1,0,[1,.3,.05],.5,0,.018); }
  // 軌跡
  const tr=ball.trail; for (let i=1;i<tr.length;i++) E.line(true,tr[i-1],tr[i],.075*i/tr.length,G.perfect&&!ball.by?[.35,1,.55]:ball.by?[1,.3,.2]:[1,.6,.25],.55*i/tr.length);
  for (const p of parts) { const u=p.l/p.life; E.bill(p.add,[p.x,p.y,p.z],p.s*(p.add?1:2-u),p.s*(p.add?1:2-u),0,p.c,p.add?u:u*.5); if (p.add) E.line(true,[p.x,p.y,p.z],[p.x-p.vx*.035,p.y-p.vy*.035,p.z-p.vz*.035],p.s*.4,p.c,u*.8); }
  for (const r of rings) { const u=r.t, s=r.r*(1-(1-u)**3); r.v?E.bill(true,[r.x,r.y,r.z],s,s,6,r.c,(1-u)*.8):E.floor(true,r.x,r.z,s,s,6,r.c,(1-u)*.9,0,.03); }
  for (const c of confetti) E.bill(false,[c.x+Math.sin(G.time*2+c.a)*.3,c.y,c.z],.05,.032*Math.abs(Math.sin(G.time*c.w+c.a))+.006,3,c.c.map(x=>x**.45),1,c.a+G.time);
  const vv=VENUES[G.lv], mk=G.mpA=damp(G.mpA||0,G.mp&&playingNow()?1:0,3,dt); env.pool=mix(vv.pool,.96,mk); env.amb=vv.amb.map(x=>x*(1-.42*mk)); env.key=vv.keyC.map(x=>x*(1+.12*mk)); const cine=['menu','intro','replay','over'].includes(G.phase);
  env.time=G.time; env.focus=[clamp(cam.a[0],-4,4),0,clamp((P.z+A.z)/2,1,8)]; E.render(env,{zone:G.zoneA,flash:G.flash,tint:G.tint,spd:Math.max(z?.75:0,G.spd||0),slow:G.phase==='replay'?.35:0,dof:E.hq&&cine?.95:0,foc:V.len(V.sub(cam.a,cam.p)),dim:G.wipe||0}); }
function mark(e,c) { const y=e.y+2.35*scl(e), p=[e.x,y+.18,e.z], d=E.U; const a=V.add(p,V.mul(d,.2)), b=V.add(p,V.mul(d,-.04)), q=V.add(p,V.mul(d,-.14)); E.bill(true,p,.42,.42,0,c,.7); E.line(false,a,b,.05,[1,1,1],1,3); E.bill(false,q,.05,.05,3,[1,1,1],1); E.bill(true,p,.36+.1*Math.sin(G.time*30),.36+.1*Math.sin(G.time*30),1,c,1); }

const tapW=()=>(.105-G.lv*.008)*(P.tight&&P.front?.6:1);
const playingNow=()=>['ready','live','dead','replay'].includes(G.phase);
/* ── 1フレーム ── */
let acc=0, gh=0; G.simT=0;
function frame(rd) {
  if (G.paused) rd=0; G.time+=rd; G.t+=rd; if (sayT>0&&(sayT-=rd)<=0) $('#say').className=''; if (G.hintT>0&&(G.hintT-=rd)<=0) hint('');
  G.slow-=rd; const tv=G.slow>0?G.slowV:1; G.ts=damp(G.ts,tv,tv<G.ts?30:9,rd); let dt=rd*G.ts;
  const playing=['ready','live','dead'].includes(G.phase);
  if (P.zone>0&&G.phase==='live') { P.zone-=rd; G.gauge=Math.max(0,P.zone/5*100); if (P.zone<=0) { G.gauge=0; P.zone=0; } } if (A.zone>0&&G.phase==='live') A.zone-=rd; if (G.phase==='dead'&&G.next!==undefined&&P.zone>0&&G.t>G.deadT-.1) { P.zone=0; G.gauge=0; }
  G.zoneA=damp(G.zoneA,P.zone>0?1:0,8,rd); G.flash=Math.max(0,G.flash-rd*3.2); G.cheer=Math.max(G.phase==='over'?.4:0,G.cheer-rd*.4); G.spd=Math.max(0,(G.spd||0)-rd*2); G.wipe=damp(G.wipe||0,0,7,rd);
  if (playing) { acc+=dt; const H=1/120; let n=0; while (acc>=H&&n++<14) { acc-=H; G.simT+=H; sim(H); } if (n>=14) acc=0; if (G.phase!=='ready') { rec.push(snap()); while (rec.length&&rec[0].t<G.simT-2.4) rec.shift(); } }
  else if (G.phase==='menu') { P.x=0; P.z=5; P.y=0; P.yaw=0; P.run=0; P.spinO=0; P.st='idle'; pose(P,rd); }
  else if (G.phase==='intro') { A.st='idle'; A.yaw=0; A.run=0; pose(A,rd); if (G.t>2.1) { ready(0); G.wipe=1; } }
  else if (G.phase==='over') { const w=G.score[0]>G.score[1]; P.y=0;A.y=0;P.run=A.run=0; P.spinO=A.spinO=0; P.st=w?'cheer':'sad'; A.st=w?'sad':'idle'; if (Math.hypot(P.x-A.x,P.z-A.z)<2) A.x+=rd*3; pose(P,rd); pose(A,rd); }
  if (G.phase==='ready'&&G.t>.6) { G.phase='live'; if (G.pend) { G.pend=false; zoneOn(); } if (G.kingPend) { G.kingPend=false; A.zone=7; say('王者覚醒','df big',1.2); S.zone(); kick(.3,.5,[1,.4,.1]); } }
  if (G.phase==='dead') G.gnd=P.y<=.02&&A.y<=.02&&!['dunk'].includes(P.st)&&A.st!=='dunk'?(G.gnd||0)+rd:0;
  if (G.phase==='dead'&&G.t>G.deadT&&(G.gnd>.32||G.t>G.deadT+1.4)) { if (Math.max(...G.score)>=WIN) { G.phase='replay'; G.t=0; G.cut=false; G.broken=false; shards=[]; G.repT=rec.length?Math.max(rec[0].t,rec[rec.length-1].t-1.75):0; G.repS=G.dunkSide||1; say(G.score[0]>=WIN?'WINNING SHOT':'','sm',2); if (!rec.length||G.score[1]>=WIN) finish(); ui(); } else { G.dunkCam=0; G.wipe=1; ready(G.next); } }
  if (G.phase==='replay') { G.repT+=rd*.55; let r=rec.find(q=>q.t>=G.repT); if (!r) { G.wipe=1; G.rep=null; finish(); } else { G.rep=r; if (r.br&&!G.broken) shatter(); } }
  if (G.phase==='replay') dt*=.42;
  for (const p of parts) { p.l-=dt; p.vy-=p.g*dt; p.x+=p.vx*dt; p.y=Math.max(.02,p.y+p.vy*dt); p.z+=p.vz*dt; } parts=parts.filter(p=>p.l>0); for (const r of rings) r.t+=rd*1.7; rings=rings.filter(r=>r.t<1);
  for (const s of shards) { s.v[1]-=G9*dt; s.a+=s.w*dt; for (let i=0;i<3;i++) s.p[i]+=s.v[i]*dt; if (s.p[1]<.04) { s.p[1]=.04; s.v[1]*=-.28; s.v[0]*=.55; s.v[2]*=.55; s.w*=.35; } }
  if (G.talkT>0&&(G.talkT-=rd)<=0) $('#talk').classList.remove('on');
  for (const c of confetti) { c.y-=c.v*rd; if (c.y<0) c.y=rnd(6,9); }
  gh-=dt; if (playing&&gh<=0) { gh=.045; for (const e of [P,A]) if ((!e.id&&e.zone>0&&(e.run>.3||e.st==='dunk'))||['dash','spin'].includes(e.st)||(e.st==='dunk'&&!e.done)||(e.st==='cross'&&!e.id)) ghosts.push({id:e.id,r:{x:e.x,y:e.y,z:e.z,yaw:e.yaw+(e.spinO||0)},p:e.pose.slice(),l:.24,m:.24,z:e.zone>0}); } for (const g of ghosts) g.l-=dt; ghosts=ghosts.filter(g=>g.l>0).slice(-7);
  if (playing&&(ball.st==='shot')) { ball.trail.push([ball.x,ball.y,ball.z]); if (ball.trail.length>22) ball.trail.shift(); } else if (ball.trail.length) ball.trail.shift();
  camera(rd||.0001); S.update(); hud(); }

/* ── HUD ── */
let hc={}; const txt=(id,v)=>{ if (hc[id]!==v) { hc[id]=v; $(id).textContent=v; } };
function hud() { if (!['ready','live','dead'].includes(G.phase)) return; txt('#sP',G.score[0]); txt('#sA',G.score[1]); const c=Math.max(0,Math.ceil(G.clock)); txt('#clk',c); $('#clk').classList.toggle('hot',c<=3); $('#gz').style.transform=`scaleX(${G.gauge/100})`; $('#gauge').classList.toggle('on',P.zone>0); $('#st').style.transform=`scaleX(${P.stam/100})`; { const v=P.gx?'x':P.stam<30?'l':''; if (hc.sl!==v) { hc.sl=v; $('#stBar').className=v; $('#bGuard').classList.toggle('no',v==='x'); } } txt('#cmb',G.combo>1?G.combo+' COMBO':'');
  shootLabel(); const sc=G.poss||G.phase==='dead'?'':stance(); if (hc.st!==sc) { hc.st=sc; const e=$('#read'); e.className=sc; if (sc) e.innerHTML=sc==='in'?'<b>中を固めた</b>外から撃て':'<b>前に出てきた</b>フェイクで抜け'; } const m=$('#meter'); if (P.st==='shoot'&&!P.rel) { const p=E.project([P.x,P.y+1.1,P.z]); m.style.display='block'; m.style.left=clamp(p[0]*100+ (E.h>E.w?15:7),8,92)+'%'; m.style.top=p[1]*100+'%'; $('#mk').style.bottom=clamp(P.t/.8)*100+'%'; } else if (m.style.display!=='none') m.style.display='none'; }
function shootLabel() { const live=P.st==='dunk'&&!P.done&&G.phase==='live'&&P.tapped!==P.from, c=canDunk(); txt('#bShoot span',G.poss?'ブロック':live?'叩き込め!':c?'ダンク':'シュート'); $('#bShoot').classList.toggle('dk',!G.poss&&(live||c)); }
function ui() { const b=document.body; b.dataset.phase=G.phase; b.dataset.poss=G.poss; b.classList.toggle('paused',G.paused); $('#nA').textContent=L().name; txt('#sP',G.score[0]); txt('#sA',G.score[1]); shootLabel(); $('#bMove span').textContent=G.poss?'スティール':'技'; $('#bDash span').textContent='加速'; 
  document.querySelectorAll('#foes button').forEach((q,i)=>{ q.setAttribute('aria-pressed',i===G.sel); q.classList.toggle('lock',i>=unlocked); q.classList.toggle('won',stars[i]>0); q.dataset.s='★'.repeat(stars[i])+'☆'.repeat(3-stars[i]); }); const s=RIVALS[G.sel], lk=G.sel>=unlocked; $('#fName').textContent=s.name; $('#fJob').textContent=s.job; $('#fTip').textContent=lk?`Lv${G.sel}に勝つと挑戦できる`:s.tip; $('#go').disabled=lk; }

/* ── 操作 ── */
const act = { shootDown() { if (G.phase==='intro') { G.t=9; return; } if (G.phase!=='live') return; if (P.st==='dunk'&&!P.done) { if (P.tapped!==P.from) { P.tapped=P.from; const k=P.t/P.D; if (Math.abs(k-.66)<tapW()) { P.tap=k; S.tone(700,1400,.12,.3,'square'); ring(ball.x,ball.y,ball.z,[.3,1,.5],1.4,1); slowmo(.2,.3); } else { S.boo(); } } return; } if (G.poss===0&&ball.st==='held') shootStart(P); else jump(P,4.4); }, shootUp() { P.held=false; },
  move(dx=0,dy=0) { if (G.phase!=='live') return; if (G.poss===1||ball.st!=='held') { if (P.st==='move'&&ball.st==='held') { set(P,'reach'); S.whoosh(); } return; } if (Math.abs(dx)<.3&&Math.abs(dy)<.3) { dx=ctl.x; dy=ctl.y; } if (Math.abs(dx)<.3&&Math.abs(dy)<.3) return doMove(P,'cross',P.hs); if (Math.abs(dx)>=Math.abs(dy)*.9) doMove(P,'cross',Math.sign(dx)); else if (dy>0) doMove(P,'spin',Math.abs(dx)>.15?Math.sign(dx):(A.lean?-Math.sign(A.lean):P.hs)); else doMove(P,'back',1); },
  dash() { if (G.phase!=='live') return; doMove(P,'dash',1); }, fake() { if (G.phase!=='live'||G.poss||ball.st!=='held'||P.st!=='move') return; set(P,'fake'); S.squeak(); contestPlan(true); if (A.react>0) gain(5); } };
function bind() {
  const keys={};
  const btn=(id,dn,up)=>{ const b=$(id); b.addEventListener('pointerdown',e=>{ e.preventDefault(); S.init(); b.classList.add('dn'); try{b.setPointerCapture(e.pointerId);}catch(_){} dn(e); }); const u=e=>{ if(!b.classList.contains('dn')) return; b.classList.remove('dn'); up&&up(e); }; b.addEventListener('pointerup',u); b.addEventListener('pointercancel',u); };
  btn('#bShoot',act.shootDown,act.shootUp); btn('#bDash',act.dash); btn('#bFake',act.fake); let ms=null; btn('#bMove',e=>{ ms=[e.clientX,e.clientY]; if (G.poss) { act.move(); ms=null; } },()=>{ if (ms) act.move(); ms=null; }); $('#bMove').addEventListener('pointermove',e=>{ if (!ms) return; const x=e.clientX-ms[0], y=ms[1]-e.clientY; if (Math.hypot(x,y)>20) { const q=Math.hypot(x,y); ms=null; act.move(x/q,y/q); } });
  // ガードは押している間。指をずらしてブロックへ入れば、そのまま跳ぶ
  let gb=false; btn('#bGuard',()=>{ ctl.g=1; gb=true; },()=>{ ctl.g=keys.KeyI||0; }); $('#bGuard').addEventListener('pointermove',e=>{ if (!gb||!$('#bGuard').classList.contains('dn')) return; const b=$('#bShoot').getBoundingClientRect(); if (Math.hypot(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)<b.width*.45) { gb=false; ctl.g=0; $('#bGuard').classList.remove('dn'); act.shootDown(); } });
  const z=$('#stick'), kn=$('#knob'), bs=$('#base'); let id=null,c=[0,0]; z.addEventListener('pointerdown',e=>{ e.preventDefault(); S.init(); if (G.phase==='intro') { G.t=9; } if (id!==null) return; id=e.pointerId; try{z.setPointerCapture(id);}catch(_){} c=[e.clientX,e.clientY]; bs.style.left=c[0]+'px'; bs.style.top=c[1]+'px'; bs.classList.add('on'); });
  z.addEventListener('pointermove',e=>{ if (e.pointerId!==id) return; let x=e.clientX-c[0], y=e.clientY-c[1], d=Math.hypot(x,y), R=52; if (d>R) { c[0]+=x*(1-R/d)*.6; c[1]+=y*(1-R/d)*.6; x*=R/d; y*=R/d; } ctl.x=x/R; ctl.y=-y/R; kn.style.transform=`translate(${x}px,${y}px)`; }); const end=e=>{ if (e.pointerId!==id) return; id=null; ctl.x=ctl.y=0; kn.style.transform=''; bs.classList.remove('on'); }; z.addEventListener('pointerup',end); z.addEventListener('pointercancel',end);
  const ks=()=>{ ctl.g=keys.KeyI||$('#bGuard').classList.contains('dn')?1:0; ctl.x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0); ctl.y=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0); };
  addEventListener('keydown',e=>{ const inGame=!['menu','over'].includes(G.phase); if (!inGame||e.metaKey||e.ctrlKey) return; if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code]=1; ks(); S.init(); document.body.classList.add('kb'); if (G.paused&&e.code!=='Escape'&&e.code!=='KeyP') return; ({KeyJ:()=>act.move(),KeyK:act.dash,ShiftLeft:act.dash,KeyL:act.shootDown,Space:act.shootDown,KeyI:act.fake,Escape:()=>pause(),KeyP:()=>pause()}[e.code]||(()=>{}))(); if(G.phase==='replay') G.repT=1e9; });
  addEventListener('keyup',e=>{ keys[e.code]=0; ks(); if (e.code==='KeyL'||e.code==='Space') act.shootUp(); }); addEventListener('blur',()=>{ for (const k in keys) keys[k]=0; $('#bGuard').classList.remove('dn'); ks(); act.shootUp(); if (['live','ready'].includes(G.phase)&&!G.paused&&!window.BK.test) pause(true); });
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) { if (['live','ready','dead'].includes(G.phase)) pause(true); S.ctx&&S.ctx.suspend(); } else S.ctx&&S.ctx.resume(); }); document.addEventListener('contextmenu',e=>e.preventDefault()); cv.addEventListener('pointerdown',()=>{ if (G.phase==='replay') G.repT=1e9; });
  $('#foes').innerHTML=RIVALS.map((r,i)=>`<button type="button" aria-label="レベル${i+1} ${r.name}" style="--c:${r.shirt==='#16130f'?r.trim:r.shirt==='#e9e9ec'?r.trim:r.shirt}"><b>${i+1}</b></button>`).join(''); document.querySelectorAll('#foes button').forEach((b,i)=>b.onclick=()=>{ S.init(); S.tick(); select(i); });
  $('#go').onclick=()=>{ S.init(); startMatch(G.sel); }; $('#rNext').onclick=()=>{ const w=G.score[0]>G.score[1], n=w&&G.lv<4?G.lv+1:G.lv; G.sel=n; startMatch(n); }; $('#rMenu').onclick=$('#pMenu').onclick=toMenu; $('#pause').onclick=()=>pause(); $('#pGo').onclick=()=>pause(false); $('#pRe').onclick=()=>startMatch(G.lv); $('#snd').onclick=()=>{ G.muted=!G.muted; S.init(); if (S.g) S.g.gain.value=G.muted?0:.8; $('#snd').setAttribute('aria-pressed',G.muted); $('#snd').textContent=G.muted?'音 OFF':'音 ON'; }; }
function pause(v=!G.paused) { if (!['live','ready','dead','intro'].includes(G.phase)) return; G.paused=v; act.shootUp(); ui(); }
function toMenu() { G.mp=false; G.broken=false; shards=[]; $('#talk').classList.remove('on'); G.paused=false; G.phase='menu'; P.zone=A.zone=0; G.gauge=0; G.combo=0; confetti=[]; parts=[]; ghosts=[]; hint(''); $('#say').className=''; G.wipe=1; G.sel=Math.min(G.sel,4); G.lv=G.sel; setVenue(G.sel); venue.lv=G.sel; ui(); }

/* ── 起動 ── */
let q=1, slowF=0;
function size() { const d=Math.min(devicePixelRatio||1,1.75)*q; E.resize(Math.max(2,Math.round(innerWidth*d)),Math.max(2,Math.round(innerHeight*d))); }
function boot(st={}) {
  try { E=new Engine(cv); } catch(e) { console.error(e); $('#err').hidden=false; return; }
  E.h=1;E.w=0; B=bodyMeshes(E); HM=hoopMeshes(E); ballM=E.mesh(new Geo().sphere(BR,[1,1,1],0,null,28)); ballT=E.tex(ballTex()); fenceT=E.tex(fenceTex(),true); heroL=new Look(E,B,HERO); G.sel=clamp(unlocked-1,0,4); G.lv=G.sel; setVenue(G.sel); venue.lv=G.sel; bind(); size(); ui(); $('#load').hidden=true;
  if (st&&st.score&&st.lv>=0) { startMatch(st.lv,st.score); G.phase='ready'; ready(0); pause(true); }
  addEventListener('resize',size); let last=0; const loop=t=>{ requestAnimationFrame(loop); if (window.BK.test) return; const d=Math.min(.05,(t-last)/1000||.016); last=t; if (d>.027) { if (++slowF>45&&(q>.5||E.hq)) { if (E.hq&&q<.85) E.hq=false; else q=Math.max(.5,q*.82); slowF=0; size(); } } else slowF=Math.max(0,slowF-.5); size(); frame(d); draw(d); }; requestAnimationFrame(loop); }
window.BK={ G,P,A,ball,act,ctl,frame,draw,startMatch,sim,select,ready,zoneOn,gap,hd,lane,unlock(n){unlocked=n;ui();} };
window.claude?.hot?.snapshot?.(()=>['live','ready','dead'].includes(G.phase)&&Math.max(...G.score)<WIN?{lv:G.lv,score:G.score}:{});
const go=()=>{ if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data??{}); };
Promise.race([document.fonts?document.fonts.load('900 40px "Dela Gothic One"','7'):0,new Promise(r=>setTimeout(r,1500))]).then(go,go);
