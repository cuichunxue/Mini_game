// 進行・操作・演出
'use strict';
{const $=i=>document.getElementById(i),bd=document.body,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t;
const start=()=>{let E;try{E=new Engine($('gl'))}catch(e){$('load').textContent='このブラウザでは3D表示（WebGL2）が使えません。別のブラウザで開いてください。';console.error(e);return}
const snd=new Snd(),ov=$('ov'),og=ov.getContext('2d'),rd=$('rd').getContext('2d');
E.signTex(signAtlas());const [cm,lo]=city();const one=(m,o)=>{const q=E.add(m,1,{still:1,...o});E.put(q,0,0,0);return q};one(cm);one(lo).skipRef=1;
const M={};for(const k in MODELS)M[k]=E.add(MODELS[k](),{patrol:8,ambu:5,fire:4,flee:3}[k]||70);
const PM={};for(const k of['man','lady','kid','old'])PM[k]=E.add(person(k),90);PM.bike=E.add(bike(),50);const UM=E.add(umbrella(),110),TR=E.add(train(),1);const OF=E.add(officer(),1,{bones:1});E.put(OF,0,0,0);
let sim=new Sim(),mode='title',T=0,face=2,yaw=0,camYaw=0,pair=true,cd=0,shake=0,flash=0,act='idle',actT=0,sig=[1,0,0],zap=0,endT=0,introT=0,thunder=0,sun=1,tut=0,paused=false,trainT=20,parts=[],bub=[],pops=[],dpr=1,ft=16,slow=0;
const yawOf=a=>[0,-Math.PI/2,Math.PI,Math.PI/2][a],DIR=[[0,-1],[1,0],[0,1],[-1,0]],NM=['北','東','南','西'];
const pose={idle:[.14,.05,0,.18,.14,.05,0,.18,0,0,0],stopP:[2.85,.0,0,.0,1.5,.0,.0,0,0,0,0],stop1:[2.7,.0,0,.05,.2,.05,0,.3,0,0,0],whist:[.35,1.15,-.35,1.95,.25,.1,0,.3,0,-.05,.03],salute:[1.25,.35,2.35,.2,.1,0,0,.05,0,.02,-.03],sigh:[.1,.1,0,.2,.1,.1,0,.2,0,-.35,.12],cheer:[2.6,.2,.3,.2,2.6,.2,.3,.2,0,.15,-.05]};let cp=pose.idle.slice();cp[11]=0;
const best=()=>{try{return JSON.parse(localStorage.getItem('tpk-best')||'null')}catch(e){return null}};const showBest=()=>{const b=best();$('best').textContent=b?`自己ベスト ${b.rank}（${b.tot}点・${b.passed}台通過）`:'制限時間180秒。事故ゼロを目指そう'};showBest();
const toast=(h,c='info',ms=2300)=>{const d=document.createElement('div');d.className='t '+c;const[a,b]=h.split('|');d.textContent=a;if(b){const s=document.createElement('small');s.textContent=b;d.append(s)}const m=$('msg');m.append(d);while(m.children.length>2)m.firstChild.remove();setTimeout(()=>d.remove(),ms)};
const rel=a=>['正面','右','うしろ','左'][(a-face+4)&3];
const spark=(x,y,z,n,c,sp,g=9,sz=.12,l=.7)=>{for(let i=0;i<n&&parts.length<560;i++){const a=Math.random()*6.283,u=Math.random();parts.push({x,y,z,vx:Math.cos(a)*sp*u,vy:sp*(.3+Math.random()*.8),vz:Math.sin(a)*sp*u,g,sz:sz*(.6+Math.random()*.8),l:l*(.5+Math.random()),m:l,c})}};
const smoke=(x,y,z,n,s=1)=>{for(let i=0;i<n&&parts.length<560;i++)parts.push({x:x+(Math.random()-.5)*s,y,z:z+(Math.random()-.5)*s,vx:(Math.random()-.5)*1.6,vy:.5+Math.random()*1.4,vz:(Math.random()-.5)*1.6,g:-.2,sz:.7*s,gr:1.6,l:1.1+Math.random(),m:2,c:[.3,.3,.32],a:.35})};
const bubble=(o,k,l=1.8,h=2.3)=>{if(bub.length<16&&!bub.some(b=>b.o==o))bub.push({o,k,l,t:0,h})};
const pop=(x,z,s,c)=>{if(pops.length<9)pops.push({x,z,s,c,t:0})};
const NMV={ambu:'救急車',patrol:'パトカー',fire:'消防車隊',flee:'逃走車'};
const cb=(k,d)=>{
 if(k=='acc'){flash=.6;shake=.5;snd.skid(d.x,d.z);snd.crash(d.x,d.z);spark(d.x,.8,d.z,30,[4,2.2,.6],7);smoke(d.x,.8,d.z,14,2);bubble(d,'rage',2.5);toast(`事故発生！ ${rel(d.arm)}の道|パトカーが${rel((d.arm+2)&3)}から来る。早く通すほど早く片づく`,'bad',4600)}
 else if(k=='pile'){shake=.8;snd.crash(d.x,d.z);spark(d.x+d.fx*2,.8,d.z+d.fz*2,40,[4,2.2,.6],8);smoke(d.x,.8,d.z,14,2);toast('追突事故に！','bad',1800)}
 else if(k=='arrive'){if(d.job=='acc')toast('パトカー到着！ 事故処理中','info');else if(d.job=='fire'&&d.type=='fire'&&!d.last&&sim.fire.wet<1)toast('消防車が到着、放水開始！','info')}
 else if(k=='acclear'){toast('事故処理が完了！|車線が元どおりになった','good');snd.chime()}
 else if(k=='chase'){snd.skid(d.x,d.z);toast(`逃走車だ！ ${rel(d.arm)}から|信号も警官も無視。交わる道を止めろ`,'bad',4600)}
 else if(k=='caught'){if(d)toast('逃走車が衝突して停止|巻きこみ事故が出てしまった','bad',2800);else{toast('追跡成功！ 犯人を確保','good',2800);snd.fan(true)}}
 else if(k=='fire'){flash=.5;toast(`ビル火災発生！ ${rel(d.at)}|消防車隊が${rel(d.arm)}から来る。まとめて通せ`,'bad',5000);snd.zap()}
 else if(k=='fireout'){toast('鎮火した！ 街を守った','good',3000);snd.fan(true)}
 else  if(k=='horn'){snd.horn(d.x,d.z,d.type=='bus'||d.type=='truck');bubble(d,d.anger>.6?'rage':'mad')}
 else if(k=='angry'){snd.horn(d.x,d.z);bubble(d,'rage',3.5);toast(`${rel(d.arm)}の車が限界！|警笛でなだめるか、GOで通そう`,'warn')}
 else if(k=='rush'){toast('待ちきれず飛び出した！','bad');bubble(d,'rage',3)}
 else if(k=='near'){flash=.7;shake=.35;snd.skid(d.x,d.z);toast('ヒヤリ！ 急ブレーキ','bad',1300);smoke(d.x,.2,d.z,8)}
 else if(k=='scare'){flash=.7;snd.skid(d.x,d.z);snd.whistle(1);toast('歩行者が危ない！','bad',1600)}
 else if(k=='crash'){flash=1;shake=1;snd.crash(d.x,d.z);toast('接触事故！|現場が片づくまで通りにくい','bad',2600);spark(d.x,.8,d.z,46,[4,2.2,.6],8);smoke(d.x,.8,d.z,22,2);act='sigh';actT=1.4;try{navigator.vibrate&&navigator.vibrate(120)}catch(e){}}
 else if(k=='pass'){const n=sim.S.combo;if(n%5==0)snd.ok(n/5|0);if(n&&n%25==0){toast(`${n}台 連続通過！`,'good',1700);snd.chime()}if(Math.random()<.16&&d.type!='ambu')bubble(d,'joy',1.6);if(Math.abs(d.x)<30&&Math.abs(d.z)<30)pop(d.x,d.z,'+'+(d.type=='bus'?3:1),'#fff')}
 else if(k=='ped'){if(d.kind=='kid'&&Math.random()<.3||Math.random()<.1)bubble(d,'joy',1.6,d.kind=='kid'?1.6:2.1)}
 else if(k=='ambu'){toast(`救急車接近！ ${rel(d.arm)}から|ほかを止めて、${rel(d.arm)}をGO。詰まったら警笛`,'bad',4200)}
 else if(k=='amok'){toast(`${NMV[d.c.type=='ambu'&&d.c.job=='fire'?'fire':d.c.type]}が通過！ ${d.tm.toFixed(0)}秒`,'good');snd.chime();for(const c of sim.cars)if(Math.random()<.3)bubble(c,'joy')}
 else if(k=='jam'){toast('大渋滞パニック！|車が増えてきた。リズムよく流そう','warn',3200)}
 else if(k=='kids'){toast(`子供たちが集団横断！ ${rel(d)}|その道を止めて、渡り終わるまで待とう`,'warn',3800)}
 else if(k=='elder'){toast(`お年寄りの横断！ ${rel(d)}|ゆっくり歩く。警笛で車に注意`,'warn',3500)}
 else if(k=='rain'){toast('突然の豪雨！|停止距離が長い。早めにSTOP','info',3600);thunder=.01;snd.thunder()}
 else if(k=='rainend'){toast('雨が上がった','good')}
 else if(k=='last'){toast('ラスト20秒！|信号の復旧まで持ちこたえろ','warn',2600)}};
const turn=d=>{if(mode!='play'||paused||!d)return;face=(face+d+4)&3;tut=Math.max(tut,1)};
const cmd=go=>{if(mode!='play'||paused||!sim.ctrl)return;sim.command(face,go,pair);act=go?'go':'stop';actT=go?2.4:1.9;snd.whistle(go?0:1);tut=Math.max(tut,go?3:2)};
const whistle=()=>{if(mode!='play'||paused||!sim.ctrl||cd>0)return;cd=5;sim.whistle(face);snd.whistle(2);act='whist';actT=.95;pops.push({x:0,z:0,ring:1,t:0})};
const begin=()=>{snd.start();reseed();sim=new Sim(cb);mode='intro';introT=0;bd.className='play';face=0;camYaw=yaw=0;endT=0;sig=[1,0,0];tut=0;bub=[];pops=[];parts=[];cd=0;act='idle';sun=1;paused=false;$('msg').textContent='';$('tip').textContent=''};
const setP=p=>{if(mode=='title'||mode=='res')p=false;paused=p;bd.classList.toggle('paused',p)};
const dn=(id,f)=>{const b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();b.classList.add('dn');f()});for(const k of['pointerup','pointercancel','pointerleave'])b.addEventListener(k,()=>b.classList.remove('dn'));b.addEventListener('keydown',e=>{if(e.key=='Enter'){e.preventDefault();f()}})};
dn('bs',()=>cmd(0));dn('bg',()=>cmd(1));dn('bw',whistle);dn('bp',()=>{pair=!pair;$('bp').classList.toggle('on',pair);$('bp').setAttribute('aria-pressed',pair);$('bp').innerHTML=pair?'両手で<br>向かい側も':'片手で<br>この道だけ'});
$('go').onclick=$('again').onclick=begin;$('pa').onclick=()=>setP(!paused);$('resume').onclick=()=>setP(false);$('quit').onclick=()=>{setP(false);mode='title';bd.className='';sim=new Sim();sig=[1,0,0];showBest()};
const muI=()=>$('mu').innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z" fill="#fff"/><path d="${snd.on?'M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11':'M17 9l5 6M22 9l-5 6'}"/></svg>`;muI();$('mu').onclick=()=>{snd.on=!snd.on;muI()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(mode=='play'||mode=='intro'))setP(true)});
addEventListener('keydown',e=>{if(e.repeat)return;const k=e.key.toLowerCase();if(k=='arrowleft'||k=='a')turn(-1);else if(k=='arrowright'||k=='d')turn(1);else if(k=='arrowdown'||k=='s')turn(2);else if(k=='z'||k=='j')cmd(0);else if(k=='x'||k=='k')cmd(1);else if(k==' '||k=='c'){if(mode=='play'){e.preventDefault();whistle()}else return}else if(k=='escape'||k=='p')setP(!paused);else return;if(k.startsWith('arrow'))e.preventDefault()});
// 方向ボール
let ball=[0,0],bid=null,fired=false;{const el=$('dir'),R=()=>el.getBoundingClientRect(),mv=e=>{const r=R();let x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1,l=Math.hypot(x,y);ball=l>.72?[x/l*.72,y/l*.72]:[x,y];if(!fired&&l>.34){fired=true;turn(Math.abs(x)>Math.abs(y)?(x>0?1:-1):(y>0?2:0));if(tut<1&&y<0)tut=1}if(l<.2)fired=false};
 el.addEventListener('pointerdown',e=>{e.preventDefault();if(bid!==null)return;bid=e.pointerId;fired=false;try{el.setPointerCapture(bid)}catch(_){}mv(e)});el.addEventListener('pointermove',e=>{if(e.pointerId===bid)mv(e)});for(const k of['pointerup','pointercancel'])el.addEventListener(k,e=>{if(e.pointerId===bid){bid=null}})}
const radar=()=>{const g=rd,W=356,c=W/2;g.clearRect(0,0,W,W);g.save();g.translate(c,c);g.fillStyle='#071a33dd';g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(0,0,c-5,0,7);g.fill();g.stroke();g.beginPath();g.arc(0,0,c-9,0,7);g.clip();g.rotate(camYaw);const s=2.55;
 g.fillStyle='#3c4754';g.fillRect(-20,-c,40,W);g.fillRect(-c,-20,W,40);
 for(let a=0;a<4;a++){g.save();g.rotate(a*Math.PI/2);const go=sim.st[a],sel=a==face||(pair&&a==((face+2)&3));g.fillStyle=go?'#19c97d':'#ff3b3b';g.globalAlpha=sel?1:.6;g.fillRect(2,-58,18,7);if(sel&&sim.ctrl){g.strokeStyle='#ffd400';g.lineWidth=5;g.strokeRect(0,-c+8,21,c-60)}g.globalAlpha=1;if(sim.xing&&sim.xing[a]){g.fillStyle='#fff';for(let i=0;i<5;i++)g.fillRect(-18+i*8,-49,4,11)}g.restore()}
 for(const o of sim.cars){if(Math.abs(o.x)>75||Math.abs(o.z)>75)continue;const am=o.em;g.save();g.translate(o.x*s,o.z*s);g.rotate(-o.yaw);g.fillStyle=am?(T%.4<.2?'#ff2020':'#fff'):o.anger>.6?'#ff9a3c':'#d7e2ee';const l=o.L*s*.5+(am?4:0),w=am?6:2.6;g.fillRect(-w,-l,w*2,l*2);g.restore()}
 g.lineWidth=5;g.strokeStyle='#ff9a1f';for(const o of sim.blks||[]){const x=o.x*s,y=o.z*s;g.beginPath();g.moveTo(x-8,y-8);g.lineTo(x+8,y+8);g.moveTo(x+8,y-8);g.lineTo(x-8,y+8);g.stroke()}if(sim.fire&&sim.fire.lv>0){const x=sim.fire.x*s*.9,y=sim.fire.z*s*.9,q=1+.25*Math.sin(T*9);g.save();g.translate(x,y);g.rotate(-camYaw);g.scale(q,q);g.fillStyle='#ff5a14';g.beginPath();g.moveTo(0,-19);g.quadraticCurveTo(15,0,9,9);g.quadraticCurveTo(0,17,-9,9);g.quadraticCurveTo(-13,0,0,-19);g.fill();g.fillStyle='#ffd23c';g.beginPath();g.arc(0,6,5,0,7);g.fill();g.restore()}
 g.fillStyle='#ffd400';for(const p of sim.peds)if(p.st==2)g.fillRect(p.x*s-2.5,p.z*s-2.5,5,5);
 g.restore();if(bid===null){ball[0]*=.75;ball[1]*=.75}const bx=c+ball[0]*c,by=c+ball[1]*c;const q=g.createRadialGradient(bx-14,by-16,3,bx,by,46);q.addColorStop(0,'#fff');q.addColorStop(.35,'#6fb0ff');q.addColorStop(1,'#0b4ea2');g.fillStyle=q;g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.arc(bx,by,42,0,7);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.moveTo(bx,by-24);g.lineTo(bx+15,by+8);g.lineTo(bx,by+1);g.lineTo(bx-15,by+8);g.fill();
 g.fillStyle='#fff';for(const[a,b,r]of[[c,18,0],[W-18,c,1],[c,W-18,2],[18,c,3]]){g.save();g.translate(a,b);g.rotate(r*Math.PI/2);g.beginPath();g.moveTo(0,-9);g.lineTo(12,8);g.lineTo(-12,8);g.fill();g.restore()}};
const faceIcon=(g,x,y,s,k)=>{g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#fff';g.beginPath();g.arc(0,0,19,0,7);g.moveTo(-6,16);g.lineTo(0,28);g.lineTo(7,16);g.fill();g.fillStyle=k=='joy'?'#ffcf33':k=='rage'?'#ff4b36':'#ff9d4a';g.beginPath();g.arc(0,0,15.5,0,7);g.fill();g.strokeStyle='#2a1408';g.lineWidth=2.4;g.lineCap='round';g.beginPath();if(k=='joy'){g.arc(-6,-2,3,Math.PI,0);g.moveTo(9,-2);g.arc(6,-2,3,0,Math.PI,true);g.moveTo(7,4);g.arc(0,4,7,0,Math.PI)}else{g.moveTo(-10,-7);g.lineTo(-3,-3);g.moveTo(10,-7);g.lineTo(3,-3);g.moveTo(-6,9);g.quadraticCurveTo(0,2,6,9)}g.stroke();if(k!='joy'){g.fillStyle='#2a1408';g.beginPath();g.arc(-5,0,2,0,7);g.arc(5,0,2,0,7);g.fill()}if(k=='rage'){g.strokeStyle='#c00010';g.lineWidth=3;g.translate(15,-15);for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.arc(6,6,4.5,Math.PI,Math.PI*1.5);g.stroke()}}g.restore()};
const overlay=dt=>{const W=ov.width,H=ov.height,k=Math.min(W,H)/390;og.clearRect(0,0,W,H);if(mode=='title'||mode=='res')return;
 bub=bub.filter(b=>(b.t+=dt)<b.l);for(const b of bub){const p=E.proj([b.o.x,b.h+(b.o.L>5.8?1.4:0),b.o.z]);if(!p||p[2]>75)continue;const a=Math.min(1,b.t*7,(b.l-b.t)*4);faceIcon(og,p[0]*W,p[1]*H-18*k,k*clamp(17/p[2],.42,1.05)*a*(1+(b.k=='rage'?Math.sin(T*30)*.06:0)),b.k)}
 pops=pops.filter(p=>(p.t+=dt)<1);for(const p of pops){if(p.ring){const c=E.proj([0,2,0]);if(c){og.strokeStyle='#ffd400';og.lineWidth=5*k*(1-p.t);og.globalAlpha=1-p.t;for(const r of[0,.18]){og.beginPath();og.arc(c[0]*W,c[1]*H,Math.max(0,p.t-r)*230*k,0,7);og.stroke()}og.globalAlpha=1}continue}const c=E.proj([p.x,2+p.t*1.6,p.z]);if(!c)continue;og.globalAlpha=1-p.t*p.t;og.font=`900 ${20*k}px "M PLUS 1p",sans-serif`;og.textAlign='center';og.lineWidth=4*k;og.strokeStyle='#0b4ea2';og.strokeText(p.s,c[0]*W,c[1]*H);og.fillStyle=p.c;og.fillText(p.s,c[0]*W,c[1]*H);og.globalAlpha=1}
 // 画面外の救急車を矢印で
 const am=sim.am;if(am&&!am.pass&&mode=='play'){const p=E.proj([am.x,2,am.z]);if(!p||p[0]<.02||p[0]>.98){const r=(am.arm-face+4)&3,x=r==1?W-34*k:r==3?34*k:W>H?W*.4:W*.13,y=r==2?H*.63:H*.42;if(T%.5<.36){og.save();og.translate(x,y);og.rotate(r==1?0:r==3?Math.PI:Math.PI/2);og.fillStyle='#e01020';og.strokeStyle='#fff';og.lineWidth=4*k;og.beginPath();og.moveTo(22*k,0);og.lineTo(-12*k,-24*k);og.lineTo(-12*k,24*k);og.closePath();og.fill();og.stroke();og.restore()}}}};
let lastR=null;const finish=()=>{const r=lastR=sim.result();$('share').textContent='結果をシェア';mode='res';bd.className='res';$('rk').textContent=r.rank;$('rt').textContent=r.title;const tot=Math.round(r.tot);const b=best(),nw=!b||tot>b.tot;$('rs').textContent=`総合 ${tot}点${nw?'　自己ベスト更新':''}`;if(nw)try{localStorage.setItem('tpk-best',JSON.stringify({rank:r.rank,tot,passed:r.S.passed}))}catch(e){}
 $('rows').innerHTML=[['交通安全 40%',r.safe],['車両通過 25%',r.flow],['渋滞解消 15%',r.jam],['歩行者 10%',r.ped],['緊急車両 10%',r.em]].map(([n,v])=>`<div class="row"><span>${n}</span><div><i style="width:${v}%"></i></div><b>${Math.round(v)}</b></div>`).join('');
 const S=r.S;$('facts').textContent=`通過 ${S.passed}台（最大連続 ${S.maxCombo}台）・解決した事件 ${S.res||0}件・横断 ${S.pedOK}人・事故 ${S.acc}件・ヒヤリ ${S.near+S.scare}回`+(S.emer.length?`・緊急車両 平均${Math.round(S.emer.reduce((a,b)=>a+b,0)/S.emer.length)}秒`:'');
 const w=[[r.safe,'方向を切り替えるときは、STOPのあと交差点が空くまで2秒待ってからGO。'],[r.flow,'STOPとGOの間を短くして、待ちが長い道を先に流そう。'],[r.jam,'列が伸びた道を見きわめて、1回のGOを12〜16秒に。'],[r.ped,'歩行者は車が止まると渡り始める。渡り終わりをレーダーの黄色い点で確認。'],[r.em,'サイレンが聞こえたら、交わる道を先にSTOPしよう。']].sort((a,b)=>a[0]-b[0])[0];$('adv').textContent=w[0]>96?'完璧な交通整理。次は最大連続通過の記録に挑戦！':'次のコツ：'+w[1];snd.fan(tot>=68)};
const shareT=()=>{const r=lastR;return`TRAFFIC POLICE KING 3D\n${r.rank}ランク「${r.title}」 ${Math.round(r.tot)}点\n通過${r.S.passed}台・最大${r.S.maxCombo}台連続・事故${r.S.acc}件\nhttps://cuichunxue.github.io/Mini_game/#/play/traffic-police-king`};
const share=async()=>{const s=shareT(),b=$('share');if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:s});return}catch(e){if(e.name=='AbortError')return}}
 let ok=0;try{await navigator.clipboard.writeText(s);ok=1}catch(_){const t=document.createElement('textarea');t.value=s;t.style.cssText='position:fixed;opacity:0;user-select:text;-webkit-user-select:text';document.body.append(t);t.focus();t.select();t.setSelectionRange(0,9999);try{ok=document.execCommand('copy')}catch(_){}t.remove()}b.textContent=ok?'コピーした':'コピーできない'};
$('share').onclick=share;$('home').onclick=()=>$('quit').onclick();
addEventListener('pointerdown',()=>{if(snd.c&&snd.c.state!='running')snd.c.resume().catch(()=>{})},true);
const resize=()=>{const w=innerWidth,h=innerHeight;if(!w||!h)return;const px=Math.min(devicePixelRatio||1,2)*dpr,mx=Math.min(1,1700/Math.max(w*px,h*px));E.size(Math.round(w*px*mx),Math.round(h*px*mx));const o=Math.min(devicePixelRatio||1,2);if(ov.width!=Math.round(w*o)||ov.height!=Math.round(h*o)){ov.width=Math.round(w*o);ov.height=Math.round(h*o)}};
let hud=0;
const tick=dt=>{T+=dt;
 if(mode=='title'){sim.st=T%22<11?[1,0,1,0]:[0,1,0,1];if(T%11<.05)sim.tc=[sim.t,sim.t,sim.t,sim.t];sim.t=Math.min(sim.t,20);sim.plan=[];sim.step(dt);sig=sim.st[0]?[1,0,0]:[0,0,1]}
 else if(mode=='intro'){introT+=dt;sim.step(dt*.999);if(introT>1.2&&introT<2.9){sig=Math.random()<.5?[Math.random()*2,Math.random()*2,Math.random()*2]:[0,0,0];if(!zap||introT>zap){zap=introT+.4;snd.zap();for(const[x,z]of[[-5,-19.6],[5,19.6],[19.6,-5],[-19.6,5]])spark(x,5.8,z,16,[5,3.4,1.2],5)}}else if(introT>=2.9){sig=[0,0,0]}if(introT>1.2&&!tut){tut=.5;toast('信号機が故障！|交差点の全信号が消えた','bad',2600)}if(introT>4.2){mode='play';sim.ctrl=true;sim.st=[0,0,0,0];sim.tc=[sim.t,sim.t,sim.t,sim.t];act='whist';actT=1;snd.whistle(1);tut=0;zap=0}}
 else if(mode=='play'){sim.step(dt);cd=Math.max(0,cd-dt);sig=[0,0,0];
  let tx='';if(sim.t<40){const g0=sim.st[0]||sim.st[2],g1=sim.st[1]||sim.st[3];if(!g0&&!g1)tx=sim.S.stops?(sim.t-Math.max(...sim.tc)<1.6?'交差点が空くのを待って…':face%2==lastAx?'ボールを左右にはじいて横の道へ':'GOで横の道を通そう'):'GOを押して、正面の車を通そう';else if(g0&&g1)tx='危ない！ 片方をSTOP';else{lastAx=g0?0:1;if(sim.t-Math.max(...sim.tc)>9)tx=face%2==lastAx?'STOPで止めて、横の道と交代':'流れている道へ向いてSTOP'}}else if(sim.both&&!sim.am)tx='危ない！ 交わる道が両方GO';{const e=sim.am;if(e&&!e.pass&&!(e.crash>0)){const n=NMV[e.job=='fire'?'fire':e.type],w=rel(e.arm);tx=sim.st[(e.arm+1)&3]||sim.st[(e.arm+3)&3]?`${n}が${w}から！ 交わる道をSTOP`:!sim.st[e.arm]?`${n}が来る${w}の道をGO`:`そのまま！ ${n}の通過を待とう`}}if($('tip').dataset.t!=tx){$('tip').dataset.t=tx;$('tip').innerHTML=tx?'<span></span>':'';if(tx)$('tip').firstChild.textContent=tx}
  if(sim.t>=DUR){mode='end';endT=0;$('msg').textContent='';bd.className='play fin';$('tip').textContent='';$('tip').dataset.t='';toast('信号機が復旧！ 任務完了','good',4000);snd.chime();sim.ctrl=false;act='salute';actT=9}}
 else{endT+=dt;sim.S.frozen||(sim.S.frozen=1);const P=sim.S.passed;sig=(endT%14)<7?[1,0,0]:[0,0,1];if(mode=='end'){const a=(endT%14)<7?[1,0,1,0]:[0,1,0,1];for(let i=0;i<4;i++)if(sim.st[i]!=a[i]){sim.st[i]=a[i];sim.tc[i]=sim.t}}else sim.st=sig[0]?[1,0,1,0]:[0,1,0,1];sim.step(dt);if(mode=='end'&&endT>5.2)finish();if(act!='salute'&&act!='cheer'){act='salute';actT=9}}
 actT-=dt;if(actT<=0)act='idle';flash=Math.max(0,flash-dt*1.8);shake=Math.max(0,shake-dt*2);if(thunder>0){thunder+=dt;if(thunder>9){thunder=.01;if(sim.t<140&&mode=='play')snd.thunder();else thunder=0}}
 const ty=yawOf(face);const da=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};const w=da(yaw,ty);yaw+=w*Math.min(1,dt*11);camYaw+=da(camYaw,ty)*Math.min(1,dt*6.5);
 let g=pose.idle.slice();if(act=='stop')g=(pair?pose.stopP:pose.stop1).slice();else if(act=='go'){const a=.5+.5*Math.sin(T*8.5),b=.5-.5*Math.sin(T*8.5);g=pair?[1.45,.15,.1+a*1.9,.1,1.45,.15,.1+b*1.9,.1,0,0,0]:[1.5,.1,.1+a*2,.1,.15,.05,0,.3,0,0,0]}else if(pose[act])g=pose[act].slice();else{g[8]=Math.sin(T*.8)*.35}
 for(let i=0;i<11;i++)cp[i]+=(g[i]-cp[i])*Math.min(1,dt*(act=='go'?16:12));cp[11]=clamp(Math.abs(w)*1.5,0,1);
 fires(dt);
 trainT-=dt;if(trainT<-22)trainT=18+Math.random()*12;
 for(const p of parts){p.l-=dt;p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<.05&&p.g>1){p.y=.05;p.vy*=-.35}if(p.gr)p.sz=Math.max(.05,p.sz+p.gr*dt)}parts=parts.filter(p=>p.l>0);
 for(const c of sim.cars)if(c.crash>0&&Math.random()<dt*7)smoke(c.x+c.fx*1.6,.9,c.z+c.fz*1.6,1,1)};
// 火災：炎・黒煙・放水
const fires=dt=>{const f=sim.fire;if(!f)return;const P=o=>{if(parts.length<1400)parts.push(o)},R=()=>Math.random()-.5,tx=-f.nz,tz=f.nx;
 if(f.lv>0||(f.end=(f.end||4)-dt)>0){const lv=Math.max(f.lv,0),grow=Math.min(1,f.t/3);
  for(let n=dt*150*lv*grow;n>Math.random();n--){const c=(Math.random()*3|0)-1,u=c*2.7+R()*1.5,y=5.2+(Math.random()*2|0)*3+R()*.8,l=.45+Math.random()*.5;P({x:f.x+f.nx*.35+tx*u,y,z:f.z+f.nz*.35+tz*u,vx:f.nx*.5+R(),vy:2.4+Math.random()*2.4,vz:f.nz*.5+R(),g:-1.5,sz:1.1+Math.random()*1.1,gr:-1.1,l,m:l,c:Math.random()<.5?[5,1.5,.18]:[6,3,.6],a:.6})}
  for(let n=dt*26*grow;n>Math.random();n--){const l=3+Math.random()*1.6,k=f.lv>0&&f.wet<1?.045:.34;P({x:f.x+tx*R()*7,y:9+Math.random()*2,z:f.z+tz*R()*7,vx:-1.2+R()*1.6,vy:3.4+Math.random()*2,vz:R()*1.6,g:-.1,sz:2,gr:1.7,l,m:l*1.2,c:[k,k,k*1.05],a:.5})}}
 if(f.lv>0)for(const c of sim.cars)if(c.type=='fire'&&c.parked&&!c.gone)for(let n=dt*120;n>Math.random();n--){const T=1.05,ox=c.x,oy=3.2,oz=c.z,u=Math.sin(T*3+performance.now()*.0012+c.id)*3,gx=f.x+tx*u+R(),gy=7+Math.sin(performance.now()*.0009+c.id)*1.8,gz=f.z+tz*u+R();P({x:ox,y:oy,z:oz,vx:(gx-ox)/T,vy:(gy-oy)/T+4.9*T,vz:(gz-oz)/T,g:9.8,sz:.26,gr:.35,l:T*1.02,m:T*2,c:[.72,.82,.95],a:.5})}};
let lastAx=0;
const draw=dt=>{resize();const R=sim.rain,wet=sim.wet,asp=E.w/E.h,por=asp<.8;
 for(const m of E.ms)if(!m.still)m.cnt=0;E.put(OF,0,0,0);
 for(const c of sim.cars){const bl=T%.7<.36?1:0,hz=c.crash>0||c.blk||c.parked&&c.park;const jit=c.v<.1?Math.sin(T*50+c.id)*.0015:0;E.put(M[c.type],c.x,jit,c.z,c.yaw+(c.tw||0),clamp(c.a*.006,-.05,.03),c.crash>0?.02:0,1,0,c.col[0],c.col[1],c.col[2],0,c.br,.12+R*.88+(c.pre?bl*.8:0),hz||(c.turn==1&&c.s<D0+4&&c.s>50)?bl:0,hz||(c.turn==2&&c.s<D0+12&&c.s>50)?bl:0)}
 E.put(M.patrol,-10.9,.14,-25,Math.PI,0,0,1,0,.75,.76,.77,0,0,.3,0,0);
 for(const c of sim.cars)if(c.parked&&c.park&&c.type!='ambu'){const pol=c.type=='patrol',q=pol?[.02,.035,.09]:[.75,.22,.02];for(let i=0;i<(pol?2:3);i++){const s=pol&&i==0?1:-1,u=(pol?2.9:5)+i*.9;E.put(PM.man,c.x+c.fx*u+c.fz*s*.45*i,0,c.z+c.fz*u-c.fx*s*.45*i,c.yaw+(pol?Math.PI/2+i:.9),0,0,1.03,T*5+i*2,q[0],q[1],q[2],.35)}}
 for(const p of sim.peds){const k=p.kind=='kid',y=(Math.abs(p.x)<7.9||Math.abs(p.z)<7.9?0:.14)+(p.jump>0?Math.sin(p.jump/.6*3.14)*.5:0);const am=p.kind=='bike'?.35:p.v>.2?(p.v>2.4?.85:.55):0;E.put(PM[p.kind],p.x,y,p.z,p.yaw,0,0,k?.72:p.kind=='old'?.93:p.kind=='lady'?.95:1.02,p.ph,p.col[0],p.col[1],p.col[2],am);
  if(wet>.45&&R>.2&&p.kind!='bike'&&!k)E.put(UM,p.x,y,p.z,p.yaw,0,0,1,0,...hex([0x1a1c22,0xd8e4ea,0xb01c2c,0x1f3f80,0xe8c030][p.lat*50%5|0]),0)}
 if(trainT<0)E.put(TR,-240-trainT*24,8.2,-122);
 let n=0;for(const p of parts){const a=(p.a||1)*Math.min(1,p.l/p.m*2);E.pd.set([p.x,p.y,p.z,p.sz*1.3,p.c[0],p.c[1],p.c[2],a],n*8);n++}
 // カメラ
 let eye,at,fov=por?1.12:.92;const f=[-Math.sin(camYaw),-Math.cos(camYaw)];const pe=()=>{const D=por?10.2:8.2,Hh=por?6.6:4.9;return[[-f[0]*D-f[1]*.0,Hh,-f[1]*D],[f[0]*13,por?-.9:.4,f[1]*13]]};
 if(mode=='title'){const a=-.78+Math.sin(T*.07)*.3;eye=[Math.sin(a)*23,por?13:10,Math.cos(a)*23];at=[1,por?3.2:2.5,-1];fov=por?1.05:.85}
 else if(mode=='intro'){const k=clamp((introT-1.7)/2.4,0,1),s=k*k*(3-2*k),b=pe();const A=[-9,9.5,-6],B=[-3.2,5.7,-19.6];eye=V.mix(A,b[0],s);at=V.mix(B,b[1],s)}
 else if(mode=='end'||mode=='res'){const k=clamp(endT/2.6,0,1),s=k*k*(3-2*k),b=pe();const a=camYaw+Math.PI*s+endT*.05,d=lerp(por?10.2:8.2,por?4.6:4.2,s);eye=[Math.sin(a)*d,lerp(b[0][1],1.9,s),Math.cos(a)*d];at=V.mix(b[1],[0,por?1.55:1.75,0],Math.min(1,s*1.6));fov=lerp(fov,.8,s)}
 else[eye,at]=pe();
 if(shake>0){const q=shake*shake*.35;eye=V.add(eye,[(Math.random()-.5)*q,(Math.random()-.5)*q,(Math.random()-.5)*q])}
 const lt=thunder>0&&thunder<.5&&(thunder*14|0)%3!=1?1:0;const end=mode=='end'||mode=='res'?Math.min(1,endT/2):0;const gl=clamp((sim.t-150)/20,0,1)*(1-R);
 const cl=clamp(R*1.05,0,1);const day={sunC:[3.9,3.25,2.5],zen:[.20,.40,.80],hor:[.80,.80,.80]},rn={sunC:[.16,.18,.22],zen:[.13,.16,.20],hor:[.27,.31,.36]},gd={sunC:[4.6,3.2,1.75],zen:[.22,.40,.78],hor:[1.02,.82,.62]};
 const mx=k=>V.mix(V.mix(day[k],gd[k],gl),rn[k],cl);const add=lt*.8;
 const bones=bonesOf(0,.25,0,yaw,cp,T);const s2=i=>face==i||pair&&((face+2)&3)==i?1:0;
 E.frame({fov,eye,at,t:T%1000,sun:V.norm([-.60,.62,.52]),sunC:mx('sunC'),zen:mx('zen').map(v=>v+add*.5),hor:mx('hor').map(v=>v+add),wet,rain:R,dark:cl*.85,fog:lerp(.0021,.0066,cl),cloud:cl,sig:new Float32Array(sig),bones,st:sim.st.slice(),sel:[s2(0),s2(1),s2(2),s2(3)],game:mode=='play'?1:0,exp:lerp(.76,1.45,cl),flash,tint:V.mix([1.03,1,.96],[.94,1,1.07],cl),np:n});
 overlay(dt);
 const fw=V.norm(V.sub(at,eye));snd.ear(eye,fw);const am=sim.am;let dop=0,mv=0;for(const c of sim.cars)mv+=c.v;if(am)dop=clamp(-(am.fx*(am.x-eye[0])+am.fz*(am.z-eye[2]))/(Math.hypot(am.x-eye[0],am.z-eye[2])||1)*am.v/13,-1,1);snd.upd({rain:R,move:mv/20,am:am&&mode!='title'?am:null,dop,play:mode=='play'&&!paused,order:sim.order,last:sim.t>160,pause:paused||document.hidden});
 hud-=dt;if(mode!='title'&&hud<=0){hud=.05;radar();$('tm').textContent=Math.ceil(Math.max(0,DUR-sim.t));const o=Math.round(sim.order);$('op').textContent=o+'%';$('ob').style.width=o+'%';$('ob').style.background=o<40?'#e8303a':o<70?'#ffd400':'#1fd08a';if(mode=='play'){$('ps').textContent=sim.S.passed;$('ac').textContent=sim.S.acc}$('bw').style.setProperty('--cd',cd/5);const c=sim.S.combo;$('cb').textContent=c;$('combo').className=c>=5&&mode=='play'?'on':''}};
let last=0;const loop=now=>{requestAnimationFrame(loop);if(window.__hold)return;const rdt=Math.min(100,now-last);last=now;let dt=Math.min(.05,rdt/1000);ft+=(rdt-ft)*.05;
 // 端末の速さに合わせて解像度を調整
 slow+=rdt;if(slow>2200&&!document.hidden){slow=0;if(ft>27&&dpr>.5)dpr=Math.max(.5,dpr-.12);else if(ft<17.5&&dpr<1&&mode=='title')dpr=Math.min(1,dpr+.06)}
 if(!paused)tick(dt);draw(dt)};
$('gl').addEventListener('webglcontextlost',e=>{e.preventDefault();setP(true);setTimeout(()=>location.reload(),600)});
window.__T={tick,draw,begin,cmd,turn,whistle,get sim(){return sim},get mode(){return mode},get face(){return face},E};
resize();requestAnimationFrame(t=>{last=t;loop(t);$('load').style.opacity=0;setTimeout(()=>$('load').remove(),500)})};
const f=document.fonts;Promise.race([f&&f.load?f.load('900 40px "M PLUS 1p"','薬局').catch(()=>{}):0,new Promise(r=>setTimeout(r,1500))]).then(()=>setTimeout(start,30))}
