/* world.js ─ コート・街・観客・ゴール・選手の見た目 */
'use strict';
const TAU = Math.PI*2, clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v)), mix = (a,b,t) => a+(b-a)*t, ease = t => t*t*(3-2*t);
const damp = (a,b,k,dt) => a+(b-a)*(1-Math.exp(-k*dt)), rnd = (a=1,b) => b===undefined?Math.random()*a:a+Math.random()*(b-a);
const HOOP = { y:3.05, r:.235, board:-.40, bw:.92, by0:2.92, by1:4.0 }, ARC = 6.75;

/* 対戦相手 */
const RIVALS = [
  { name:'ハル', ram:0.12, talk:['うわっ、足が…!', '入った! 見た今の!?', '高っ…'], job:'ストリート初心者', tip:'相手が傾いた方向と逆へ切り返すと転ぶ', h:1.80, spd:3.9, lag:.34, lean:1.15, th:.50, resist:.08, steal:.08, contest:.5, block:.35, bite:.85, acc:.27, think:.9, handle:.25, fake:.05, dunk:.25, range:6.2, guard:1.55,
    skin:'#e8b48c', shirt:'#3aa8a0', trim:'#ffffff', shorts:'#2b3a44', shoe:'#f4f4f0', hair:'mop', hairC:'#6b3f22', num:'7', bulk:.94 },
  { name:'ジェット', ram:0.14, talk:['俺が、置いてかれた…?', '遅い遅い!', '読まれてたか'], job:'スピードスター', tip:'足は速いが、フェイクに釣られやすい', h:1.78, spd:5.7, lag:.19, lean:1.1, th:.66, resist:.28, steal:.34, contest:.7, block:.66, bite:.75, acc:.17, think:.56, handle:.45, fake:.12, dunk:.4, range:6.6, guard:1.35,
    skin:'#8d5a3a', shirt:'#f2d230', trim:'#1c1c1c', shorts:'#1c1c1c', shoe:'#f2d230', hair:'flat', hairC:'#17110e', num:'11', bulk:.92 },
  { name:'ゴウザン', ram:0.62, talk:['ぐ…っ、膝が笑う', 'どけ。', 'この俺の上を…'], job:'巨人センター', tip:'正面からは叩き落とされる。遠くへ誘い出せ', h:2.24, spd:3.7, lag:.30, lean:1.05, th:.66, resist:.30, steal:.08, contest:.95, block:.92, bite:.45, acc:.2, think:.7, handle:.12, fake:.08, dunk:.95, range:4.4, guard:1.5,
    skin:'#c98f66', shirt:'#6d7f3a', trim:'#f3ead2', shorts:'#3d4722', shoe:'#1f1f1f', hair:'bald', hairC:'#2a1a12', num:'55', bulk:1.22 },
  { name:'ミラージュ', ram:0.14, talk:['私を転ばせるなんてね', '全部、見せ技よ', 'やるじゃない'], job:'ドリブルマスター', tip:'「!」が出ないシュートは全部フェイク', h:1.88, spd:5.2, lag:.155, lean:1.05, th:.70, resist:.40, steal:.46, contest:.8, block:.78, bite:.4, acc:.12, think:.44, handle:.85, fake:.38, dunk:.55, range:7.2, guard:1.3,
    skin:'#b57a52', shirt:'#e9e9ec', trim:'#d4286a', shorts:'#d4286a', shoe:'#ffffff', hair:'locks', hairC:'#31130f', num:'3', bulk:.98 },
  { name:'BASKET KING', ram:0.4, talk:['…面白い', '王の一本だ', 'その目、嫌いじゃない'], job:'路上の王者', tip:'王者覚醒の7秒間は、守りに徹して耐えろ', h:2.02, spd:5.8, lag:.125, lean:1.0, th:.68, resist:.38, steal:.48, contest:.9, block:.80, bite:.3, acc:.07, think:.42, handle:.65, fake:.28, dunk:.9, range:7.6, guard:1.3,
    skin:'#6f432b', shirt:'#16130f', trim:'#e6b422', shorts:'#16130f', shoe:'#e6b422', hair:'crown', hairC:'#120c09', num:'1', bulk:1.08 }
];
const HERO = { name:'YOU', h:1.88, skin:'#e2a67c', shirt:'#f2541b', trim:'#ffffff', shorts:'#f2541b', shoe:'#ffffff', hair:'spike', hairC:'#1b1414', num:'10', bulk:1, band:1 };

/* ステージ */
const VENUES = [
  { name:'川沿いの公園', floor:'#1f8f86', key:'#f0803c', out:'#2c5f62', line:'#fff6e4', top:hex('#3b86c4'), hor:hex('#ffc58a'), fog:hex('#e9b58a'), amb:hex('#9fb6cf'), gnd:hex('#7a6350'), keyC:[2.15,1.7,1.2], sun:[-.62,.72,.5], disc:[-.55,.16,-1], discC:[1,.62,.3], star:0, fogD:.0085, pool:0, win:.12, rim:[.8,.5,.28], city:.62 },
  { name:'高架下ナイト', floor:'#c8364a', key:'#f1c52e', out:'#571d33', line:'#fff3e6', top:hex('#07142b'), hor:hex('#3b3a63'), fog:hex('#232a48'), amb:hex('#5d6f9c'), gnd:hex('#5e3448'), keyC:[2.3,2.15,1.9], sun:[.45,.95,.42], disc:[.3,.55,-1], discC:[.55,.6,.72], star:.8, fogD:.014, pool:.75, win:.5, rim:[.35,.55,.95], city:.3 },
  { name:'港のコンテナ場', floor:'#57646b', key:'#d8492c', out:'#343c42', line:'#f4f1e4', top:hex('#51606c'), hor:hex('#c9c2ae'), fog:hex('#a9aba4'), amb:hex('#9aa7b0'), gnd:hex('#5c5a52'), keyC:[1.9,1.8,1.6], sun:[.6,.8,.35], disc:[.5,.25,-1], discC:[.9,.82,.62], star:0, fogD:.02, pool:0, win:.2, rim:[.55,.6,.62], city:.5 },
  { name:'雨上がりの屋上', floor:'#262c57', key:'#dd3f86', out:'#171a33', line:'#eafcff', top:hex('#0a0b22'), hor:hex('#7a2f63'), fog:hex('#3a1c44'), amb:hex('#6a5f9e'), gnd:hex('#5a2850'), keyC:[2.1,2.05,2.3], sun:[-.4,.95,.45], disc:[-.5,.1,-1], discC:[.95,.32,.5], star:.5, fogD:.011, pool:.6, refl:.85, win:.62, rim:[.95,.3,.6], city:.25 },
  { name:'王の広場', floor:'#7c1420', key:'#14110f', out:'#2a0b0e', line:'#f0bf3a', top:hex('#0c0606'), hor:hex('#6b1c12'), fog:hex('#2b0d0a'), amb:hex('#7d5a4c'), gnd:hex('#5b2016'), keyC:[2.7,2.35,1.8], sun:[.35,1,.5], disc:[0,.3,-1], discC:[1,.42,.12], star:.3, fogD:.014, pool:.8, refl:.42, win:.4, rim:[1,.55,.15], city:.2 }
];

function canvas(w,h,f){ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); return c; }
function floorTex(v, king) { // 範囲 x:-11..11, z:-4..14 → 2048x1676
  const S=2048/22, X=x=>(x+11)*S, Z=z=>(z+4)*S;
  return canvas(2048,1676,(c,w,h)=>{
    c.fillStyle=v.out; c.fillRect(0,0,w,h); c.fillStyle=v.floor; c.fillRect(X(-7.5),Z(-1.2),15*S,12.4*S);
    c.save(); c.beginPath(); c.rect(X(-7.5),Z(-1.2),15*S,12.4*S); c.clip();
    c.globalAlpha=.16; c.fillStyle='#fff'; c.beginPath(); c.moveTo(X(-7.5),Z(-1.2)); c.lineTo(X(-6.6),Z(-1.2)); c.lineTo(X(-6.6),Z(0)); c.arc(X(0),Z(0),ARC*S,Math.PI*.985,0,true); c.lineTo(X(6.6),Z(-1.2)); c.lineTo(X(7.5),Z(-1.2)); c.lineTo(X(7.5),Z(11.2)); c.lineTo(X(-7.5),Z(11.2)); c.fill(); c.globalAlpha=1;
    c.fillStyle=v.key; c.fillRect(X(-2.45),Z(-1.2),4.9*S,5.8*S);
    // センターの王冠マーク
    const cx=X(0), cy=Z(8.6), r=S*1.25; c.fillStyle=v.key; c.beginPath(); c.arc(cx,cy,r*1.25,0,TAU); c.fill(); c.fillStyle=v.line; c.beginPath(); c.moveTo(cx-r*.75,cy+r*.5); c.lineTo(cx-r*.85,cy-r*.45); c.lineTo(cx-r*.38,cy); c.lineTo(cx,cy-r*.72); c.lineTo(cx+r*.38,cy); c.lineTo(cx+r*.85,cy-r*.45); c.lineTo(cx+r*.75,cy+r*.5); c.fill();
    c.restore();
    c.strokeStyle=v.line; c.lineWidth=S*.075; c.strokeRect(X(-7.5),Z(-1.2),15*S,12.4*S); c.strokeRect(X(-2.45),Z(-1.2),4.9*S,5.8*S);
    c.beginPath(); c.moveTo(X(-6.6),Z(-1.2)); c.lineTo(X(-6.6),Z(1.42)); c.arc(X(0),Z(0),ARC*S,Math.PI-Math.asin(1.42/ARC),Math.asin(1.42/ARC),true); c.lineTo(X(6.6),Z(-1.2)); c.stroke();
    c.beginPath(); c.arc(X(0),Z(4.6),1.8*S,0,Math.PI); c.stroke(); c.setLineDash([S*.35,S*.3]); c.beginPath(); c.arc(X(0),Z(4.6),1.8*S,Math.PI,TAU); c.stroke(); c.setLineDash([]); c.beginPath(); c.arc(X(0),Z(0),1.25*S,0,Math.PI); c.stroke();
    // 使い込まれたアスファルト
    for(let i=0;i<26000;i++){ c.fillStyle=Math.random()<.5?'rgba(0,0,0,.10)':'rgba(255,255,255,.07)'; const s=rnd(1,3.4); c.fillRect(rnd(w),rnd(h),s,s); }
    for(let i=0;i<60;i++){ const x=rnd(w),y=rnd(h),r=rnd(40,190),g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(0,0,0,.09)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(x-r,y-r,2*r,2*r); }
    c.lineCap='round'; for(let i=0;i<34;i++){ c.strokeStyle='rgba(0,0,0,.13)'; c.lineWidth=rnd(2,6); let x=rnd(X(-6),X(6)),y=rnd(Z(0),Z(9)),a=rnd(TAU); c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+Math.cos(a)*50,y+Math.sin(a)*50,x+Math.cos(a+.6)*100,y+Math.sin(a+.6)*100); c.stroke(); }
    for(let i=0;i<9;i++){ c.strokeStyle='rgba(0,0,0,.22)'; c.lineWidth=2.5; let x=rnd(w),y=rnd(h),a=rnd(TAU); c.beginPath(); c.moveTo(x,y); for(let k=0;k<16;k++){a+=rnd(-.5,.5); x+=Math.cos(a)*22; y+=Math.sin(a)*22; c.lineTo(x,y);} c.stroke(); }
  });
}
const fenceTex=()=>canvas(128,128,(c)=>{ c.strokeStyle='rgba(205,212,216,.95)'; c.lineWidth=7; for(const [a,b,d,e] of [[0,64,64,0],[64,0,128,64],[128,64,64,128],[64,128,0,64]]){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();} });
const ballTex=()=>canvas(512,256,(c,w,h)=>{ c.fillStyle='#d9661f'; c.fillRect(0,0,w,h); for(let i=0;i<7000;i++){c.fillStyle=Math.random()<.5?'rgba(80,25,0,.25)':'rgba(255,190,120,.2)';c.fillRect(rnd(w),rnd(h),2,2);} c.strokeStyle='#1d110b'; c.lineWidth=7; c.beginPath(); c.moveTo(0,h/2);c.lineTo(w,h/2); for(const x of [0,w/2,w]){c.moveTo(x,0);c.lineTo(x,h);} c.stroke(); for(const x of [w/4,w*3/4]){c.beginPath();c.ellipse(x,h/2,w*.13,h*.33,0,0,TAU);c.stroke();} });
function jerseyTex(k){ return canvas(1024,512,(c,w,h)=>{ c.fillStyle=k.shirt; c.fillRect(0,0,w,h); c.fillStyle=k.trim; for(const x of [w*.25,w*.75]) c.fillRect(x-24,0,48,h); c.fillRect(0,h-34,w,14);
  const cut=(f)=>{ c.beginPath(); f(); c.strokeStyle=k.trim; c.lineWidth=22; c.stroke(); c.fillStyle=k.skin; c.fill(); };
  for(const x of [w*.25,w*.75]) cut(()=>c.ellipse(x,h*.27,w*.078,h*.27,0,0,TAU)); cut(()=>c.ellipse(w/2,h*.17,w*.098,h*.15,0,0,TAU)); for(const x of [0,w]) cut(()=>c.ellipse(x,h*.13,w*.085,h*.1,0,0,TAU)); c.fillStyle=k.skin; c.fillRect(0,0,w,h*.17);
  c.font='900 205px "Dela Gothic One","Arial Black",sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.lineWidth=16; c.lineJoin='round';
  for(const x of [w/2,0,w]){ c.save(); c.translate(x,h*.62); c.scale(.62,1); c.strokeStyle='rgba(0,0,0,.35)'; c.strokeText(k.num,0,0); c.fillStyle=k.trim; c.fillText(k.num,0,0); c.restore(); } }); }
function faceTex(k,m=0){ return canvas(512,256,(c,w,h)=>{ c.fillStyle=k.skin; c.fillRect(0,0,w,h); const cx=w/2, ey=h*.50;
  c.fillStyle='rgba(0,0,0,.10)'; c.beginPath(); c.ellipse(cx,h*.80,46,20,0,0,TAU); c.fill();
  for(const s of [-1,1]){ const x=cx+s*27; if(m>1){ c.strokeStyle='#1a1210'; c.lineWidth=4.5; c.lineCap='round'; c.beginPath(); if(m===2){ c.moveTo(x-13,ey+4); c.quadraticCurveTo(x,ey-11,x+13,ey+4); } else if(m===3){ c.moveTo(x+s*12,ey-7); c.lineTo(x-s*9,ey+1); c.lineTo(x+s*12,ey+8); } else { c.moveTo(x-13,ey+1); c.quadraticCurveTo(x,ey+7,x+13,ey+1); } c.stroke(); c.strokeStyle=k.hairC; c.lineWidth=7.5; c.beginPath(); const e2=m===3?-7:0; c.moveTo(x-s*13,ey-16+e2); c.lineTo(x+s*14,ey-19-e2); c.stroke(); continue; } c.fillStyle='rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(x,ey,19,13,0,0,TAU); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.ellipse(x,ey+1,14,8.5,s*.08,0,TAU); c.fill(); c.fillStyle='#1a1210'; c.beginPath(); c.arc(x-s*1.5,ey+1,6.8,0,TAU); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(x-s*1.5+2.4,ey-2,2.1,0,TAU); c.fill();
    c.strokeStyle='#1a1210'; c.lineWidth=3.2; c.beginPath(); c.moveTo(x-s*14,ey-4); c.quadraticCurveTo(x,ey-11,x+s*15,ey-4); c.stroke(); c.strokeStyle=k.hairC; c.lineWidth=7.5; c.lineCap='round'; c.beginPath(); c.moveTo(x-s*13,ey-14); c.lineTo(x+s*14,ey-20); c.stroke(); }
  c.strokeStyle='rgba(60,20,10,.55)'; c.lineWidth=3; c.beginPath(); c.moveTo(cx-6,h*.655); c.quadraticCurveTo(cx,h*.68,cx+6,h*.655); c.stroke(); const mouth=()=>{ if(m===1||m===2||m===3){ c.fillStyle='#4a1512'; c.beginPath(); if(m===2){ c.moveTo(cx-21,h*.735); c.quadraticCurveTo(cx,h*.75,cx+21,h*.735); c.quadraticCurveTo(cx,h*.87,cx-21,h*.735); } else c.ellipse(cx,h*.765,17,m===1?12:9,0,0,TAU); c.fill(); c.fillStyle='#fff'; c.fillRect(cx-12,h*(m===2?.748:.735),24,5.5); } else { c.lineWidth=4; c.strokeStyle='rgba(90,25,20,.85)'; c.beginPath(); c.moveTo(cx-15,h*.755); c.quadraticCurveTo(cx+2,h*.785,cx+16,h*.745); c.stroke(); } }; mouth();
  if(k.hair==='bald'||k.hair==='crown'){ c.fillStyle=k.hairC; c.globalAlpha=.8; c.beginPath(); c.moveTo(cx-60,h*.62); c.quadraticCurveTo(cx-52,h*.98,cx,h); c.quadraticCurveTo(cx+52,h*.98,cx+60,h*.62); c.quadraticCurveTo(cx+36,h*.84,cx+19,h*.72); c.lineTo(cx-19,h*.72); c.quadraticCurveTo(cx-36,h*.84,cx-60,h*.62); c.fill(); c.globalAlpha=1; c.strokeStyle='#7c2f28'; c.lineWidth=5; c.beginPath(); if(m===1||m===2||m===3) mouth(); else { c.moveTo(cx-13,h*.765); c.lineTo(cx+13,h*.76); c.stroke(); } } }); }

/* 共有メッシュ(選手) */
function bodyMeshes(e){
  const g={}, W=[1,1,1], lim=(r)=>e.mesh(new Geo().loft(r,14,W));
  g.arm=lim([[-.24,0],[-.2,.7],[-.1,1.2],[.06,1.4],[.22,1.28],[.36,1.08],[.5,1.14],[.75,.86],[1,.8],[1.06,.55],[1.1,0]]);
  g.fore=lim([[-.08,0],[-.05,.6],[.0,.86],[.2,1.02],[.5,.86],[.85,.6],[1,.58],[1.05,0]]);
  g.thigh=lim([[-.08,0],[-.05,.7],[.05,1.02],[.3,1.06],[.65,.86],[.95,.72],[1.03,.5],[1.07,0]]);
  g.shin=lim([[-.08,0],[-.04,.7],[.03,.92],[.25,1.1],[.5,.92],[.85,.56],[1,.55],[1.03,0]]);
  g.sock=lim([[.60,.0],[.60,.88],[.64,.90],[.85,.70],[1,.68],[1.04,0]]);
  g.leg=lim([[-.2,.55],[-.1,.98],[0,1.05],[.35,1.12],[.72,1.2],[.73,1.12],[.70,.9]]);
  g.torso=e.mesh(new Geo().loft([[-.10,.15,.112],[-.02,.162,.118],[.08,.155,.11],[.2,.166,.116],[.33,.196,.132],[.42,.2,.13],[.48,.172,.112],[.52,.125,.09],[.535,.08,.07],[.53,.0,.0]],24,W));
  g.hip=e.mesh(new Geo().loft([[-.19,.0,.0],[-.19,.15,.125],[-.1,.183,.142],[0,.178,.134],[.055,.163,.12],[.055,0,0]],20,W));
  g.waist=e.mesh(new Geo().loft([[.025,.16,.12],[.025,.176,.133],[.062,.17,.127],[.062,.15,.11]],24,W));
  g.ball1=e.mesh(new Geo().sphere(1,W));
  g.neck=lim([[-.1,1.1],[.3,.95],[1,.98],[1.1,0]]);
  g.head=e.mesh(new Geo().loft([[-.145,0,0,.03],[-.142,.03,.03,.035],[-.125,.056,.062,.028],[-.09,.08,.09,.012],[-.04,.095,.108,.002],[.02,.102,.116,-.004],[.07,.1,.114,-.006],[.11,.082,.096,-.008],[.135,.05,.06,-.01],[.147,0,0,-.01]],24,W));
  g.ear=e.mesh(new Geo().sphere(.024,W,0,M4.scale(M4.move(.1,-.015,-.005),.55,1.25,.9),10).sphere(.024,W,0,M4.scale(M4.move(-.1,-.015,-.005),.55,1.25,.9),10));
  g.nose=e.mesh(new Geo().loft([[-.02,0,0],[-.016,.017,.018],[.004,.012,.013],[.034,.0,.0]],10,W,0,M4.move(0,-.03,.108)));
  g.shoe=e.mesh(new Geo().loft([[-.022,0,0,.055],[-.022,.047,.135,.055],[.02,.048,.137,.052],[.045,.044,.118,.04],[.075,.04,.075,.005],[.115,.042,.05,-.028],[.12,0,0,-.028]],18,W,0,null,.8));
  g.sole=e.mesh(new Geo().loft([[-.045,0,0,.055],[-.045,.049,.137,.055],[-.02,.052,.143,.056],[-.012,.051,.141,.055],[-.012,0,0,.05]],18,W,0,null,.75));
  g.hand=e.mesh(new Geo().sphere(.05,W,0,M4.scale(M4.move(0,.05,0),.84,1.25,.52),12).tube([.03,.03,0],[.062,.075,.012],.014,W).tube([-.024,.09,0],[-.027,.15,.008],.0125,W,0,6).tube([-.008,.095,0],[-.009,.162,.008],.0125,W,0,6).tube([.009,.095,0],[.011,.158,.008],.0125,W,0,6).tube([.025,.09,0],[.03,.145,.008],.0115,W,0,6));
  g.band=e.mesh(new Geo().loft([[.045,.103,.118,-.005],[.045,.108,.123,-.005],[.078,.107,.121,-.006],[.078,.098,.112,-.006]],24,W));
  g.wrist=lim([[.78,.6],[.78,.8],[.96,.74],[.96,.5]]);
  return g;
}
function hairMesh(e,type){
  const g=new Geo(), W=[1,1,1], cap=(k=1,y0=.02)=>g.loft([[y0,.104*k,.112*k,-.02],[.06,.109*k,.12*k,-.018],[.105,.095*k,.108*k,-.014],[.14,.064*k,.076*k,-.012],[.158,0,0,-.012]],20,W);
  const spike=(a,el,l,r,o=[0,.055,-.012])=>{ const d=[Math.sin(a)*Math.cos(el),Math.sin(el),Math.cos(a)*Math.cos(el)], b=V.add(o,V.mul(d,.07)); g.tube(b,V.add(b,V.mul(d,l)),r,W,0,7,.002); };
  if(type==='spike'){ cap(); for(let i=0;i<11;i++) spike(i/11*TAU+.2,.45+.1*(i%2),.12,.042); for(let i=0;i<7;i++) spike(i/7*TAU,1.05,.13,.044); spike(0,1.5,.12,.045); }
  else if(type==='mop'){ cap(1.09,-.02); for(let i=0;i<14;i++){const a=i/14*TAU; g.sphere(.036,W,0,M4.move(Math.sin(a)*.088,.045+(i%2)*.03,Math.cos(a)*.1-.01),8);} for(let i=0;i<8;i++){const a=i/8*TAU; g.sphere(.04,W,0,M4.move(Math.sin(a)*.052,.12,Math.cos(a)*.06-.01),8);} }
  else if(type==='flat'){ g.loft([[.02,.104,.114,-.012],[.07,.11,.12,-.012],[.15,.106,.114,-.012],[.215,.112,.12,-.012],[.225,.1,.105,-.012],[.225,0,0,-.012]],20,W,0,null,.75); }
  else if(type==='locks'){ cap(1.04); for(let i=0;i<20;i++){ const a=Math.PI*.42+i/19*Math.PI*1.16, s=Math.sin(a), c=Math.cos(a); g.tube([s*.085,.09,c*.095-.01],[s*.125,-.02,c*.14-.01],.016,W,0,6,.015); g.tube([s*.125,-.02,c*.14-.01],[s*.13,-.17-(i%3)*.02,c*.15-.012],.015,W,0,6,.009);} for(let i=0;i<6;i++) spike(i/6*TAU,.9,.05,.02); }
  else if(type==='bald'){ g.loft([[.098,.0,.0],[.1,.03,.09,-.01],[.15,.022,.08,-.012],[.19,.012,.06,-.02],[.2,0,0,-.02]],14,W); }
  else if(type==='crown'){ cap(1.0); }
  return e.mesh(g);
}
function crownMesh(e){ const g=new Geo(), c=hex('#f0b92a'); g.loft([[.10,.098,.108],[.10,.108,.118],[.15,.112,.122],[.15,.1,.11]],24,c,.12); for(let i=0;i<8;i++){const a=i/8*TAU,x=Math.sin(a)*.108,z=Math.cos(a)*.118; g.tube([x,.145,z],[x*1.12,.225,z*1.12],.034,c,.12,5,.004); g.sphere(.012,hex(i%2?'#ff5a3c':'#ffffff'),.5,M4.move(x*1.13,.232,z*1.13),8);} return e.mesh(g); }

/* 姿勢ベクトル:腰高, 前傾, 横傾, ひねり, 左手xyz, 右手xyz, 左足xyz, 右足xyz, 首, 全身ピッチ, 全身ロール */
const PN=19, REST=[.95,.05,0,0, .27,.86,.08, -.27,.86,.08, .12,.07,0, -.12,.07,0, 0,0,0];
class Look {
  constructor(e, B, k){ this.k=k; this.e=e; this.B=B; this.hair=hairMesh(e,k.hair); this.crown=k.hair==='crown'?crownMesh(e):null; this.jt=e.tex(jerseyTex(k)); this.ft=[0,1,2,3,4].map(m=>e.tex(faceTex(k,m)));
    this.c={skin:hex(k.skin),trim:hex(k.trim),shorts:hex(k.shorts),shoe:hex(k.shoe),hair:hex(k.hairC),white:hex('#f4f2ec')}; }
  /* root:{x,y,z,yaw} pose:配列  ghost があれば残像として描く */
  draw(root, p, ghost, opt={}){
    const e=this.e,B=this.B,k=this.k,C=this.c,s=k.h/1.9,b=k.bulk;
    let M=M4.trs([root.x,root.y,root.z],root.yaw,s);
    if(p[17]||p[18]){ const c=[0,.95,0]; M=M4.mul(M,M4.move(...c)); if(p[17]) M=M4.mul(M,M4.rot([1,0,0],p[17])); if(p[18]) M=M4.mul(M,M4.rot([0,0,1],p[18])); M=M4.mul(M,M4.move(0,-.95,0)); }
    const put=ghost?(m,l)=>e.ghosts.push({mesh:m,m:M4.mul(M,l),col:ghost.col,a:ghost.a}):(m,l,o)=>e.draw(m,M4.mul(M,l),Object.assign({rim:.5,gloss:.12},opt,o));
    const seg=(m,a,c,r,pole,o)=>{ const y=V.sub(c,a),L=V.len(y),d=V.mul(y,1/(L||1)); let x=V.norm(V.cross(d,pole)); const z=V.cross(x,d); put(m,M4.scale(M4.basis(x,d,z,a),r*b,L,r*b),o); };
    const hip=[0,p[0],0];
    // 体幹
    let T=M4.move(...hip); T=M4.mul(T,M4.rot([0,1,0],p[3]*.35)); const Hm=T; T=M4.mul(T,M4.rot([1,0,0],p[1])); T=M4.mul(T,M4.rot([0,0,1],p[2])); T=M4.mul(T,M4.rot([0,1,0],p[3]*.65));
    put(B.hip,M4.scale(Hm,b,1,b),{col:C.shorts,cloth:.011}); put(B.waist,M4.scale(Hm,b,1,b),{col:C.trim}); put(B.torso,M4.scale(T,b,1,b),{tex:this.jt,col:[1,1,1],cloth:.012,gloss:.05});
    const nk=M4.pt(T,[0,.49,-.01]), hd=M4.pt(T,[0,.70,.025]);
    seg(B.neck,nk,hd,.052,[0,0,1],{col:C.skin,cloth:-1,gloss:.3});
    let H=M4.basis([1,0,0],[0,1,0],[0,0,1],hd); H=M4.mul(H,M4.rot([0,1,0],p[3]*.3)); H=M4.mul(H,M4.rot([1,0,0],p[16]+p[1]*.25)); H=M4.mul(H,M4.rot([0,0,1],p[2]*.4)); H=M4.scale(H,1.13,1.1,1.13);
    put(B.head,H,{tex:this.ft[opt.mood||0],col:[1,1,1],cloth:-1,gloss:.22}); put(B.ear,H,{col:C.skin,cloth:-1,gloss:.3}); put(B.nose,H,{col:C.skin,cloth:-1,gloss:.3}); put(this.hair,H,{col:C.hair,gloss:.4}); if(k.band) put(B.band,H,{col:C.trim}); if(this.crown) put(this.crown,H,{gloss:.9});
    // 腕と脚(2関節IK)
    const ik=(a,t,l1,l2,pole)=>{ let d=V.sub(t,a),L=V.len(d); const mx=(l1+l2)*.998; if(L>mx){t=V.add(a,V.mul(d,mx/L));d=V.sub(t,a);L=mx;} L=Math.max(L,.12); const n=V.mul(d,1/L), c=clamp((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1), h=l1*Math.sqrt(1-c*c); const q=V.norm(V.sub(pole,V.mul(n,V.dot(pole,n)))); return [V.add(V.add(a,V.mul(n,l1*c)),V.mul(q,h)),t]; };
    for(const q of [1,-1]){ const i=q>0?4:7, sh=M4.pt(T,[q*.205*b,.425,0]), [el,ha]=ik(sh,[p[i],p[i+1],p[i+2]],.30,.27,[q*.75,-.55,-.6]);
      put(B.ball1,M4.scale(M4.move(...M4.pt(T,[q*.19*b,.425,0])),.056*b,.056*b,.056*b),{col:C.skin,cloth:-1});
      seg(B.arm,sh,el,.047,[0,0,1],{col:C.skin,cloth:-1,gloss:.3}); seg(B.fore,el,ha,.042,[0,0,1],{col:C.skin,cloth:-1,gloss:.3}); if(q<0||k.hair==='crown') seg(B.wrist,el,ha,.046,[0,0,1],{col:C.trim});
      const d=V.norm(V.sub(ha,el)), x=V.norm(V.cross(d,[0,.3,1])), z=V.cross(x,d); put(B.hand,M4.scale(M4.basis(x,d,z,ha),q*b,b,b),{col:C.skin,cloth:-1,gloss:.3});
      const j=q>0?10:13, hp=M4.pt(Hm,[q*.088*b,-.03,0]), an=[p[j],p[j+1]+.03,p[j+2]], yawF=q*.12, [kn,ank]=ik(hp,an,.46,.45,[q*.22,.05,1]);
      seg(B.thigh,hp,kn,.079,[0,0,1],{col:C.skin,cloth:-1,gloss:.3}); seg(B.leg,hp,kn,.096,[0,0,1],{col:C.shorts,cloth:.013,gloss:.05}); seg(B.shin,kn,ank,.06,[0,0,1],{col:C.skin,cloth:-1,gloss:.3}); seg(B.sock,kn,ank,.062,[0,0,1],{col:C.white});
      const toe=clamp((ank[1]-.12)*2.6,0,1)*.8, F=M4.scale(M4.mul(M4.mul(M4.move(ank[0],ank[1]-.035,ank[2]),M4.rot([0,1,0],yawF)),M4.rot([1,0,0],toe)),b*.98,1,b*.98);
      put(B.shoe,F,{col:C.shoe,gloss:.4}); put(B.sole,F,{col:C.trim});
    }
    this.M=M; return M;
  }
}

/* 背景 */
function buildVenue(e, v, lv, old){
  if(old) old.forEach(m=>m.free()); const r=(()=>{let s=lv*977+13;return(a=1,b)=>{s=(s*16807)%2147483647;const t=s/2147483647;return b===undefined?t*a:a+t*(b-a);}})();
  const o={}, W=[1,1,1];
  o.floor=e.mesh(new Geo().quad([[-11,0,14],[11,0,14],[11,0,-4],[-11,0,-4]],[0,1,0],W)); o.ft=e.tex(floorTex(v));
  const st=new Geo(), dark=hex('#25282b'), steel=hex('#8b9296'), oc=hex(v.out);
  st.quad([[-90,-.03,60],[90,-.03,60],[90,-.03,-90],[-90,-.03,-90]],[0,1,0],oc.map(x=>x*.7));
  // フェンスの柱と横棒
  for(let x=-9;x<=9;x+=3) st.tube([x,0,-3.2],[x,4.6,-3.2],.05,steel); for(let z=-3.2;z<=13;z+=3.2) for(const x of [-9,9]) st.tube([x,0,z],[x,4.6,z],.05,steel);
  for(const y of [.1,2.3,4.6]){ st.tube([-9,y,-3.2],[9,y,-3.2],.035,steel); for(const x of [-9,9]) st.tube([x,y,-3.2],[x,y,13],.035,steel); }
  // 照明塔
  for(const [x,z] of [[-10.4,-5],[10.4,-5],[-10.6,8],[10.6,8]]){ st.tube([x,0,z],[x,8.6,z],.12,dark,0,8,.08); const s=-Math.sign(x); st.box(x-.9,8.4,z-.18,x+.9,9.3,z+.18,dark); for(let i=0;i<4;i++) for(let j=0;j<2;j++) st.sphere(.17,v.pool?[1,.95,.82]:[.95,.95,.9],v.pool?1:.15,M4.move(x-.66+i*.44,8.63+j*.43,z+(z<0?.17:-.17)),8); }
  // ベンチ・バッグ・ボトル
  for(const s of [-1,1]){ st.box(s*8.3-.25,.42,2,s*8.3+.25,.5,5.2,hex('#b98a58')); for(const z of [2.2,5]) st.box(s*8.3-.2,0,z-.05,s*8.3+.2,.42,z+.05,dark); } st.box(8.05,.5,2.4,8.5,.82,3.1,hex('#e8e2d4')); st.tube([-8.3,.5,3],[-8.3,.74,3],.045,hex('#4bb5d8')); st.box(-8.5,.5,3.9,-8.1,.78,4.5,hex(v.key));
  // 会場ごとの大物
  if(lv===0){ for(let i=0;i<16;i++){ const x=(i<8?-1:1)*r(13,24), z=r(-14,8), h=r(3,4.6); st.tube([x,0,z],[x,h,z],.2,hex('#5b4130'),0,7,.13); for(let k=0;k<6;k++) st.sphere(r(1,1.8),hex(['#5f8d3a','#7aa345','#d88a35'][r(3)|0]),0,M4.scale(M4.move(x+r(-1.3,1.3),h+r(0,1.8),z+r(-1.3,1.3)),1,.85,1),10);} st.quad([[-70,.02,-16],[70,.02,-16],[70,.02,-34],[-70,.02,-34]],[0,1,0],hex('#6fb0c4'),.25); }
  if(lv===1){ st.box(-60,8.8,-15,60,10.4,-8,hex('#4d5560')); st.box(-60,10.4,-8.4,60,11.3,-8,hex('#6d7680')); for(let x=-40;x<=40;x+=11) st.box(x-1,0,-12.6,x+1,8.8,-10.4,hex('#59616c')); for(let x=-38;x<40;x+=5.5) st.box(x,8.68,-8.6,x+1.6,8.8,-8.35,[1,.55,.2],1); }
  if(lv===2){ const cs=['#b8432b','#2f6d8f','#d29b2a','#5e7a46','#8a8f92']; for(let i=0;i<34;i++){ const x=-34+(i%9)*7.6, y=(i/9|0)%3*2.6, z=-8.5-(i%2)*.5-((i/9|0)>2?4:0); if(i>17&&r()<.35) continue; st.box(x,y,z-2.4,x+7.2,y+2.55,z,hex(cs[r(5)|0])); for(let k=0;k<12;k++) st.box(x+.3+k*.58,y+.12,z,x+.52+k*.58,y+2.4,z+.05,hex(cs[(i+k*0)%5]).map(q=>q*.7)); } for(const x of [-24,22]){ st.box(x-1,0,-32,x+1,24,-30,hex('#c8492c')); st.box(x-14,22,-32,x+9,24,-30,hex('#c8492c')); st.tube([x,24,-31],[x-13,23.5,-31],.2,dark); } }
  if(lv===3){ for(let i=0;i<9;i++){const x=-26+i*6.5; st.box(x,0,-7.5,x+3.6,r(1.2,2.6),-5.4,hex('#4a4f63'));} for(const [x,y,w,h,c] of [[-13,6,5,2.6,'#ff4f8b'],[7,7.5,7,1.7,'#54e0ff'],[15,4.5,2,5,'#ffd447']]){ st.box(x-.2,y-.2,-12.3,x+w+.2,y+h+.2,-12,dark); st.box(x,y,-12,x+w,y+h,-11.85,hex(c),.9); st.box(x+.4,0,-12.4,x+.7,y,-12.2,dark); st.box(x+.3,y+h*.42,-11.85,x+w-.3,y+h*.6,-11.8,dark); } }
  if(lv===4){ for(let i=0;i<8;i++){ const x=(i%2?1:-1)*(4.2+(i>>1)*4.6); st.box(x-.55,0,-7,x+.55,7,-6,hex('#3a2622')); st.box(x-.75,6.9,-7.2,x+.75,7.4,-5.8,hex('#c9962a')); st.box(x-.42,2.4,-5.98,x+.42,6.5,-5.94,hex('#a3121f'),.08); st.sphere(.3,[1,.55,.15],1,M4.scale(M4.move(x,7.75,-6.5),1,1.6,1),8); } st.box(-2.4,0,-8.5,2.4,1.4,-6,hex('#4a2f27')); st.box(-1.1,1.4,-7.8,1.1,5.4,-7.3,hex('#d6a42e')); }
  o.st=e.mesh(st);
  // 街並み
  const ct=new Geo(); for(let i=0;i<70;i++){ const a=r(-1.75,1.75), d=r(38,95), x=Math.sin(a)*d, z=-Math.cos(a)*d-4, w=r(5,12), h=r(8,16)+r(0,1)**3*42*(lv===2?.3:1), q=v.city*r(.5,1.05); ct.box(x-w/2,0,z-w/2,x+w/2,h,z+w/2,[q*.52+i*.0007,q*.54,q*.62],0,.55); }
  o.city=e.mesh(ct);
  // 観客
  const cr=new Geo(), cs=['#d8452e','#e8b23a','#3f8f86','#e9e4d8','#3d5a8a','#8a3d62','#2e2e33','#6d8f3f'], sk=['#e8b48c','#c98f66','#8d5a3a','#6f432b'];
  const man=(x,z,yaw)=>{ const h=r(.88,1.08), id=r(.05,.95), c=hex(cs[r(8)|0]), s=hex(sk[r(4)|0]), hr=hex(['#1b1414','#4a2c1a','#8c5a2b','#2a2a30'][r(4)|0]), up=r()<.45, m=M4.trs([x,0,z],yaw,h), b=cr.n; const L=(p,q,ra,co)=>cr.tube(M4.pt(m,p),M4.pt(m,q),ra*h,co,0,6,ra*h*.85);
    L([.09,0,0],[.09,.85,0],.075,hex('#2b2f3a')); L([-.09,0,0],[-.09,.85,0],.075,hex('#2b2f3a')); cr.loft([[.8,.15,.1],[1.1,.17,.12],[1.38,.19,.12],[1.47,.1,.08],[1.5,0,0]],8,c,0,m); for(const q of [1,-1]) if(up){ L([q*.2,1.38,0],[q*.32,1.65,.06],.05,c); L([q*.32,1.65,.06],[q*.24,1.95,.08],.04,s);} else { L([q*.2,1.38,0],[q*.27,1.1,.05],.05,c); L([q*.27,1.1,.05],[q*.08,1.2,.22],.04,s);} cr.sphere(.115,s,0,M4.mul(m,M4.move(0,1.63,0)),8); cr.sphere(.122,hr,0,M4.mul(m,M4.scale(M4.move(0,1.67,-.022),1,.9,1)),8);
    for(let i=b;i<cr.n;i++) cr.v[i*12+6]=id; };
  const N=[13,16,13,17,21][lv]; for(let i=0;i<N;i++) man(-8.2+i/(N-1)*16.4+r(-.3,.3),-3.9-r(.9)-(i%2)*.5,r(-.2,.2)); for(let i=0;i<N;i++) for(const s of [-1,1]) if(r()<.75) man(s*(9.6+r(.9)),-1.5+i/N*12+r(-.3,.3),-s*Math.PI/2+r(-.3,.3));
  o.crowd=e.mesh(cr);
  const fn=new Geo(), fq=(a,b,n,L)=>fn.quad([[a[0],0,a[1]],[b[0],0,b[1]],[b[0],4.6,b[1]],[a[0],4.6,a[1]]],n,W,0,L/.36,4.6/.36);
  fq([-9,-3.2],[9,-3.2],[0,0,1],18); fq([-9,13],[-9,-3.2],[1,0,0],16.2); fq([9,-3.2],[9,13],[-1,0,0],16.2); o.fence=e.mesh(fn);
  o.free=()=>{ for(const k of ['floor','st','city','crowd','fence']) o[k].free(); e.g.deleteTexture(o.ft); }; return o;
}
function hoopMeshes(e){
  const d=hex('#2c3136'), p=new Geo(); p.tube([0,0,-2.1],[0,3.3,-2.1],.11,d,0,12); p.tube([0,3.2,-2.1],[0,3.75,-.55],.075,d,0,8); p.tube([0,2.5,-2.1],[0,3.1,-.55],.05,d,0,8); p.loft([[0,.3],[.12,.3],[.16,.12]],14,d,0,M4.move(0,0,-2.1)); p.loft([[.2,.19],[.25,.2],[1.75,.2],[1.8,.19],[1.8,.1]],14,hex('#e23d28'),0,M4.move(0,0,-2.1));
  const b=new Geo(), w=hex('#f3f4f1'), x=HOOP.bw,z=HOOP.board,y0=HOOP.by0,y1=HOOP.by1; b.box(-x,y0,z-.05,x,y1,z,w); const o=hex('#ea4a22'), bar=(a,c,e,f)=>b.box(a,c,z,e,f,z+.006,o); bar(-x,y0,x,y0+.05); bar(-x,y1-.05,x,y1); bar(-x,y0,-x+.05,y1); bar(x-.05,y0,x,y1); bar(-.31,3.12,.31,3.17); bar(-.31,3.55,.31,3.6); bar(-.31,3.12,-.26,3.6); bar(.26,3.12,.31,3.6); const f=new Geo(); f.box(-.35,y0-.12,z-.14,.35,y0+.1,z-.05,d); for(const [a,c,e2,h] of [[-x,y0,x,y0+.06],[-x,y1-.06,x,y1],[-x,y0,-x+.06,y1],[x-.06,y0,x,y1]]) f.box(a,c,z-.055,e2,h,z+.012,o);
  const r=new Geo(); r.torus(HOOP.r+.012,.013,hex('#ff5a1f'),.12,HOOP.y,36,8); r.box(-.08,HOOP.y-.06,z,.08,HOOP.y+.012,-HOOP.r-.005,hex('#ff5a1f'));
  return { pole:e.mesh(p), board:e.mesh(b), frame:e.mesh(f), rim:e.mesh(r) };
}
