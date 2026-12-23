/* ===== 1. ルール: 中身の重さがそのまま性能になる ===== */
const KM=3.6,LIMIT=80,ITEMS={pc:{n:'ノートPC',s:'PC',kg:2.4},doc:{n:'書類',s:'書類',kg:1},bottle:{n:'水筒',s:'水筒',kg:1},bento:{n:'弁当',s:'弁当',kg:.8},umb:{n:'折り畳み傘',s:'傘',kg:.5},batt:{n:'電池',s:'電池',kg:.4}},KEYS=Object.keys(ITEMS);
const ICON={pc:'<path d="M5 6h14v9H5zM2 17h20v2H2z"/>',doc:'<path d="M6 2h9l4 4v16H6zM9 9h7v1.6H9zm0 4h7v1.6H9zm0 4h5v1.6H9z" fill-rule="evenodd"/>',bottle:'<path d="M9 2h6v4H9zM8 7h8v13a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2z"/>',bento:'<path d="M2 7h20v12H2zM4 9v8h8V9zm10 0v3h6V9zm0 5v3h6v-3z" fill-rule="evenodd"/>',umb:'<path d="M12 2a10 10 0 0 1 10 10H13v7a3 3 0 0 1-6 0h2a1 1 0 0 0 2 0v-7H2A10 10 0 0 1 12 2z"/>',batt:'<path d="M9 2h6v2h3v18H6V4h3zM13 7l-4 7h3l-1 5 4-7h-3z" fill-rule="evenodd"/>'};
const FORM={board:'ボード',ski:'スキー',wheel:'車輪',rocket:'ロケット',guard:'シールド',glide:'グライダー',sail:'帆船',giant:'巨大カバン',chase:'自動出勤中'};
const store={best:0,time:0,ends:[],snd:1,mot:matchMedia('(prefers-reduced-motion:reduce)').matches?0:1,seen:0};
try{Object.assign(store,JSON.parse(localStorage.getItem('bsk1')||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem('bsk1',JSON.stringify(store))}catch(e){}};
const inp={hold:false,steer:0,jump:false};
let G,P,HEAD=false,CAM=null;const LOOSE=[];
const kg=()=>P.items.reduce((a,k)=>a+ITEMS[k].kg,0),cap=()=>P.chase?270:min(500,500-36*kg()+(P.giant>0?60:0));
const formOf=n=>n>=6?'board':n>=4?'ski':n>=2?'wheel':'rocket';
function newGame(){G={mode:'title',t:0,slow:0,combo:1,lastT:-9,trick:0,maxV:0,maxH:0,maxFly:0,fly:null,smash:0,shake:0,flash:0,end:0,et:0,lost:[],tut:{}};
 P={s:4,x:0,h:0,g:0,v:5,vx:0,vh:0,st:0,items:[...KEYS],form:'board',act:'',mt:9,guard:1,lock:false,holdT:-9,gflash:0,giant:0,gs:1,chase:null,rag:0,inv:0,boost:0,cd:0,jcd:0,roll:0,rv:0,tum:[0,0,0],tv:[0,0,0],stum:0,spin:0,sat:false};
 for(const o of OBS){o.hit=null;o.nm=false;o.cx=o.x}for(const p of PICK)p.got=false;for(const r of RAMPS)r.used=false;pt.length=0;LOOSE.length=0;itemsUI()}
function pop(t,s){if(HEAD)return;const e=$('pop');e.textContent=t;if(s){const m=document.createElement('small');m.textContent=s;e.append(m)}e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
function trick(n,pts,sub){G.combo=G.t-G.lastT<3?min(5,G.combo+1):1;G.lastT=G.t;G.trick+=pts*G.combo;pop(n,sub||(G.combo>1?G.combo+'連コンボ':''))}
const here=(ds=0,dx=0,dh=0)=>at(P.s+ds,P.x+dx,P.h+dh);
function burst(n,sp,c=[.96,.97,1],gr=6){if(HEAD)return;const f=trk(P.s),o=here(0,0,.2);for(let i=0;i<n;i++)puff(o,V.add(V.add(V.mul(f.f,P.v*fx(.4,.9)),f.r,fx(-sp,sp)),f.u,fx(.5,sp)),fx(.3,.9),fx(.08,.22),c,.75,.9,gr)}
function reform(){const f=formOf(P.items.length);if(f!==P.form){P.form=f;P.mt=0;G.pend=[G.t+.75,FORM[f]+'に変形',`最高 ${floor(cap())}km/h`]}}
/* 中身が飛び出す */
function spill(k,thrown){const i=P.items.indexOf(k);if(i<0)return;P.items.splice(i,1);G.lost.push(k);const f=trk(P.s);
 if(!HEAD){const n=k==='doc'?12:1;for(let j=0;j<n;j++)LOOSE.push({k:k==='doc'?'sheet':k,p:here(0,0,1.1),v:V.add(V.add(V.mul(f.f,P.v*fx(.75,1.02)),f.r,fx(-6,6)),[0,1,0],fx(5,11)),r:[fx(0,6),fx(0,6)],w:[fx(-9,9),fx(-9,9)],t:3,flut:k==='doc'});
  if(k==='bento')for(let j=0;j<26;j++)puff(here(0,0,1.2),V.add(V.add(V.mul(f.f,P.v*fx(.8,1.05)),f.r,fx(-6,6)),[0,1,0],fx(3,10)),fx(.6,1.2),fx(.04,.10),[[1,1,.96],[1,.8,.2],[.85,.15,.12],[.3,.65,.25]][j%4],1,0,14);
  if(k==='bottle')for(let j=0;j<20;j++)puff(here(0,0,1.2),V.add(V.add(V.mul(f.f,P.v*fx(.85,1)),f.r,fx(-4,4)),[0,1,0],fx(3,9)),.8,.07,[.7,.92,1],.9,0,14);
  if(k==='doc'&&!thrown&&store.mot)paperScreen()}
 snd.drop();pop(`${ITEMS[k].n}を${thrown?'捨てた':'落とした'}`,`−${ITEMS[k].kg}kg　最高 ${floor(cap())}km/h`);if(thrown){P.v+=ITEMS[k].kg*3.2;P.boost=.35}itemsUI();reform()}
function paperScreen(){const e=$('papers');e.textContent='';['始末書','企画書','議事録','稟議書','日報'].forEach((t,i)=>{const p=document.createElement('i');p.textContent=t;p.style.cssText=`left:${[4,46,24,60,-6][i]}%;top:${[16,12,40,46,58][i]}%;--a:${[-14,9,-5,16,11][i]}deg;--x:${[-30,30,-10,40,-40][i]}vw;animation-delay:${i*.07}s`;e.append(p)});clearTimeout(paperScreen.t);paperScreen.t=setTimeout(()=>e.textContent='',2100)}
const launch=(o,k=1)=>{o.hit={v:P.v*fx(1.02,1.25),x:o.cx,vx:(o.cx-P.x)*5+fx(-7,7),h:0,vh:fx(6,14)*k,s:o.s,r:0,w:fx(-7,7)};G.smash++};
function crash(o){const k=P.v*KM,wasFull=P.items.length;P.guard=max(P.guard,.4);P.act='';P.rag=.85+.45*sat(k/400);P.inv=P.rag+1.1;P.vh=6+P.v*.06;P.vx=(o?Math.sign(P.x-o.cx||1):-Math.sign(P.x||1))*fx(3,6);P.v=max(P.v*.60,55/KM);P.tv=[-fx(6,11),fx(-3,3),fx(-5,5)];G.shake=1;G.slow=.36;G.combo=1;snd.hit(1);burst(24,8,[1,.8,.5]);burst(16,9);
 if(o&&o.d[4]===1&&!o.hide)o.hit={v:P.v*.8,x:o.cx,vx:(o.cx-P.x)*4,h:0,vh:4,s:o.s,r:0,w:fx(-3,3)};
 const n=k>330?2:1;for(let i=0;i<n&&P.items.length;i++)spill(P.items[floor(Math.random()*P.items.length)]);
 const okS=P.s<G0-420||(P.s>G1+20);if(!P.chase&&okS&&((k>300&&Math.random()<.5)||!wasFull)){P.chase={d:20,x:P.x,p:Math.random()*6,n:0};G.pend=[G.t+.7,'カバンが逃げた','左右を合わせて捕まえろ']}else if(P.chase)P.chase.d+=8}
function hit(o){const kd=o.d[4];
 if(P.giant>0){launch(o,1.2);G.shake=.5;snd.hit(.6);trick('踏みつぶし',300);burst(10,6);return}
 if(P.act==='guard'){const just=G.t-P.holdT<.24;P.gflash=.3;snd.guard(just);
  if(just||kd===3){P.vh=11+(6.1-kg())*.9;P.h+=.4;P.v*=1.05;P.rv=(Math.random()<.5?-1:1)*2*PI;if(kd!==3)launch(o);G.flash=.5;trick('カバントランポリン',800);burst(26,7);P.guard=min(1,P.guard+.4);return}
  launch(o);P.v*=P.items.includes('pc')?.97:.93;P.vx+=Math.sign(P.x-o.cx||1)*6;P.guard-=.10;G.shake=.35;burst(12,6,[1,.75,.35]);trick('シールド弾き',250);return}
 if(kd===0&&!P.chase){launch(o);P.v*=.92;P.stum=.6;P.inv=.4;G.shake=.3;snd.hit(.35);burst(8,4);return}
 crash(o)}
/* ===== 2. 物理 ===== */
const AIR=20;
function step(dt){if(G.mode!=='run')return;const ts=G.slow>0?.3:1;if(G.slow>0)G.slow-=dt;dt*=ts;G.t+=dt;
 const f=trk(P.s),gap=inGap(P.s);P.g=max(rampH(P.s,P.x),bankH(P.s,P.x));let gr=P.h-P.g<.25&&P.vh<=1;const can=P.rag<=0,land=P.s>4600,K=P.v*KM;
 P.st+=(inp.steer-P.st)*(1-exp(-dt*12));
 // カバンの使い方を決める
 let act='';if(can&&!P.chase&&P.giant<=0&&!P.sat){if(gap&&!gr)act='glide';else if(inp.hold){if(!gr&&P.h-P.g>.8)act='glide';else if(gr&&windAt(P.s,P.x))act='sail';else if(gr&&!P.lock&&P.guard>0)act='guard'}}
 if(inp.hold&&!P.wasHold)P.holdT=G.t;P.wasHold=inp.hold;if(!inp.hold&&P.guard>.25)P.lock=false;
 if(act!==P.act){if(act&&act!=='guard'){if(act==='glide'&&!gap&&!P.gl){P.gl=true;trick('カバングライダー',200)}if(act==='sail'&&G.t-(P.sl||-9)>4){P.sl=G.t;trick('カバン帆船',400,'追い風')}}if(act){snd.morph(act);P.mt=0}else P.mt=.12;P.act=act}
 P.mt+=dt;if(act==='guard'&&!land){P.guard-=dt/(P.items.includes('pc')?2.4:1.7);if(P.guard<=0){P.guard=0;P.lock=true;pop('盾が限界','離すと回復')}}else P.guard=min(1,P.guard+dt/(gr?3:5));
 // 前後
 const c=cap()/KM,W1=kg();let a=P.v<c?(9.5+(6.1-W1)*1.5)*(1-(P.v/(c*1.04))**2):-(P.v-c)*.45;
 if(act==='guard')a=land?-26*sat(P.v/22):a-3.5;if(act==='sail')a+=15;if(act==='glide')a=inp.hold?min(a,0)-4.5:a+(gap?5:0);
 if(gr&&abs(P.x)>9.3&&P.s<4860&&P.v>30)a-=9;if(P.rag>0)a=P.v>28?-4:2;if(P.boost>0){P.boost-=dt;a+=P.big?30:14}else P.big=false;
 P.v=clamp(P.v+a*dt,P.s<30?5:12,500/KM);P.cd-=dt;P.jcd-=dt;
 // 跳ぶ・電動ブースト
 if(inp.jump){inp.jump=false;if(can&&!P.sat){if(gr&&P.jcd<=0){P.vh=8.5+(6.1-W1)*.85;P.h=P.g+.3;gr=false;P.jcd=.3;snd.jump();burst(8,3)}else if(!gr&&!P.chase&&P.items.includes('batt')&&P.cd<=0){P.cd=4;P.boost=.6;P.big=true;P.vh=max(P.vh,0)+6;G.flash=.7;P.rv=2*PI;snd.boost();trick('電動ブースト',500)}}}
 // 左右
 const VL=(9+P.v*.13)*(P.items.includes('bottle')?1.2:1)*(P.rag>0?.15:act==='guard'?.75:1)*(gap?1.15:1);const tx=P.st*VL-clamp(P.v*P.v*f.k*.30,-7,7)*(gr?1:.4);P.vx+=(tx-P.vx)*(1-exp(-dt*(gr?8:4.5)));
 // 上下
 if(gr){P.h=P.g;P.vh=0;P.gl=false}else if(P.sat){P.vh+=60*dt;P.v=min(500/KM,P.v+20*dt)}
 else if(act==='glide'){const um=P.items.includes('umb'),up=gap?(inp.hold?clamp(P.v*.13,5,13)*(P.h>36?.1:1):-12):(um?-1.6:-3);if(!gap&&P.vh>0)P.vh-=AIR*.7*dt;else P.vh+=(up-P.vh)*(1-exp(-dt*(gap?2.4:4)))}
 else P.vh-=AIR*dt*(gap?.6:1);
 // 移動（最大0.5mずつ判定）
 const n=max(1,ceil(P.v*dt/.5)),d=dt/n;
 for(let i=0;i<n;i++){const os=P.s;P.s+=P.v*d;P.x+=P.vx*d;if(!gr)P.h+=P.vh*d;const g=max(rampH(P.s,P.x),bankH(P.s,P.x));
  if(os<G1&&P.s>=G1&&P.h<0){P.h=.5;gr=false;if(P.h<.6)crash(null);P.vh=9;pop('崖っぷち出勤')}
  const wall=inGap(P.s)?25:P.s>4866?44:P.h<2.4?12.2:14.4;if(abs(P.x)>wall){const im=abs(P.vx);P.x=Math.sign(P.x)*wall;P.vx*=-.3;if(im>12&&P.inv<=0&&wall<20){P.stum=.5;P.v*=.94;P.inv=.4;G.shake=.3;snd.hit(.3);burst(14,5)}}
  if(gr&&g<P.h-.35){const r=RAMPS.find(r=>abs(os-r.s)<6.2&&abs(P.x-r.x)<r.w+1);P.vh=r?min(P.v*r.H/12*.95,r.fin?17:13):0;gr=false;if(r&&!r.used){r.used=true;if(r.fin&&P.v*KM>=440&&!P.chase){P.sat=true;P.vh=30;G.flash=1;snd.boost();pop('第一宇宙速度','出勤とは')}else if(r.s<G0-20||r.s>G1)trick('大ジャンプ',300)}}else if(gr)P.h=g;
  if(!gr&&P.h<=g&&P.vh<=0){const iv=-P.vh;P.h=g;
   if(inGap(P.s)&&P.s<G1){P.vh=27;P.v=max(P.v,55);G.shake=.7;P.inv=1.5;snd.guard(true);burst(40,9);if(P.items.length)spill(P.items[floor(Math.random()*P.items.length)]);else trick('谷底トランポリン',300);P.rv=2*PI}
   else if(P.rag>0&&iv>3){P.vh=iv*.38;snd.hit(.4);burst(12,5)}else{P.vh=0;gr=true;if(iv>5){burst(floor(iv),4);snd.hit(.2);G.shake=max(G.shake,iv*.02)}}}
  P.g=g;
  for(const o of OBS){if(o.hit||o.s<P.s-14||o.s>P.s+14)continue;const D=o.d,cw=o.cross?D[1]:D[0],cl=o.cross?D[0]:D[1],big=P.giant>0?P.gs*.55:0,dx=abs(P.x-o.cx)-cw-big,ds=abs(P.s-o.s)-cl;if((P.inv<=0||P.giant>0)&&dx<.35&&ds<.35&&P.h<D[3]&&P.h+1.7>D[2]){hit(o);if(o.hide)P.x+=Math.sign(P.x-o.cx||1)*.6;break}
   if(!o.nm&&P.s>o.s+cl&&dx<1.2&&dx>=.35&&P.h<D[3]&&P.rag<=0&&K>120){o.nm=true;P.guard=min(1,P.guard+.3);trick('スレスレ',150)}}
  for(const p of PICK)if(!p.got&&abs(p.s-P.s)<1.2&&abs(p.x-P.x)<(p.h?3.2:1.9)&&abs(P.h-p.h)<(p.h?3.6:2.4)&&P.rag<=0&&!P.chase){p.got=true;if(p.k==='stack'){P.giant=6.5;P.gs=1;snd.morph('giant');G.shake=.4;trick('カバン巨大化',500,'大量の書類')}else{const L=KEYS.filter(k=>!P.items.includes(k));if(L.length){const k=L[floor(Math.random()*L.length)];P.items.push(k);G.lost=G.lost.filter(q=>q!==k);snd.pick();pop(`${ITEMS[k].n}を拾った`,`＋${ITEMS[k].kg}kg　最高 ${floor(cap())}km/h`);itemsUI();reform()}else{snd.pick();trick('落とし物を回収',300)}}}
  if(P.s>=GOAL)break}
 // 巨大化・逃走カバン
 if(P.giant>0){P.giant-=dt;P.gs=min(2.5,P.gs+dt*.45);if(gap)P.giant=min(P.giant,0);if(P.giant<=0){P.giant=0;P.mt=0;snd.hit(.6);if(!HEAD){const f2=trk(P.s);for(let j=0;j<26;j++)LOOSE.push({k:'sheet',p:here(fx(-1,2),fx(-1,1),1),v:V.add(V.add(V.mul(f2.f,P.v*fx(.8,1.1)),f2.r,fx(-9,9)),[0,1,0],fx(4,13)),r:[fx(0,6),fx(0,6)],w:[fx(-9,9),fx(-9,9)],t:3,flut:true})}pop('書類、大放出')}}
 if(P.chase){const q=P.chase;q.p+=dt;q.x+=(clamp(sin(q.p*1.1)*6+sin(q.p*2.7)*2,-7,7)-q.x)*(1-exp(-dt*2));if(P.rag<=0)q.d-=dt*4.6;if(P.s>G0-140&&P.s<G0)q.d=min(q.d,0),q.x=P.x;if(q.d<=.6){if(abs(q.x-P.x)<1.9){P.chase=null;P.mt=0;P.inv=.8;snd.pick();trick('カバン確保',1000)}else if(q.d<-1){q.d=13;q.n++;pop('すり抜けた')}}}
 if(P.h-P.g>.8&&!P.sat){if(G.fly===null)G.fly=P.s}else if(G.fly!==null){G.maxFly=max(G.maxFly,P.s-G.fly);G.fly=null}
 // 回転
 if(P.rv){const q=Math.sign(P.rv)*min(abs(P.rv),dt*11);P.roll+=q;P.rv-=q;if(abs(P.rv)<1e-3){P.rv=0;P.roll=0}}else P.roll=0;P.spin+=P.v*dt/.6;
 if(P.rag>0){P.rag-=dt;for(let i=0;i<3;i++)P.tum[i]+=P.tv[i]*dt;if(P.rag<=0)for(let i=0;i<3;i++)P.tum[i]=((P.tum[i]+PI)%(2*PI)+2*PI)%(2*PI)-PI}else for(let i=0;i<3;i++)P.tum[i]*=exp(-dt*9);
 P.inv-=dt;P.stum-=dt;P.gflash-=dt;G.shake=max(0,G.shake-dt*2);G.flash=max(0,G.flash-dt*2);if(G.pend&&G.t>G.pend[0]){pop(G.pend[1],G.pend[2]);snd.morph();G.pend=null}
 for(const o of OBS){if(o.cross&&!o.hit&&o.s-P.s<(abs(o.x)+4)/abs(o.cross)*P.v*.95&&o.s>P.s-60)o.cx+=o.cross*dt;if(o.hit){const q=o.hit;q.s+=q.v*dt;q.x+=q.vx*dt;q.vh-=16*dt;q.h=max(0,q.h+q.vh*dt);q.r+=q.w*dt*(q.h>0?1:0);q.v*=exp(-dt*(q.h>0?.2:1.6));if(q.h===0)q.vx*=exp(-dt*3)}}
 P.v=min(P.v,500/KM);G.maxV=max(G.maxV,P.v*KM);if(!P.sat)G.maxH=max(G.maxH,P.h-P.g);if(!HEAD)spray(dt,gr);
 if(P.s>=GOAL)finish()}
function looseStep(dt){for(let i=LOOSE.length;i--;){const q=LOOSE[i];q.t-=dt;if(q.t<=0){LOOSE.splice(i,1);continue}q.v[1]-=(q.flut?5:15)*dt;if(q.flut){q.v=V.mul(q.v,exp(-dt*.9));q.v[0]+=sin(q.t*9+i)*14*dt}q.p=V.add(q.p,q.v,dt);q.r[0]+=q.w[0]*dt;q.r[1]+=q.w[1]*dt}}
function spray(dt,gr){const f=trk(P.s),sp=P.v,n=ceil((sp>60?3:sp>18?2:0)*Q.part);if(gr&&P.rag<=0)for(let i=0;i<n;i++){const sd=Math.random()<.5?-1:1,cut=abs(P.st);puff(here(-.5,sd*fx(.1,.4)*(P.giant>0?P.gs*2:1),.08),V.add(V.add(V.mul(f.f,sp*fx(.5,.8)),f.r,sd*fx(1,3)-P.st*fx(0,9)),f.u,fx(.5,2.4+cut*3)),fx(.25,.65),fx(.08,.18),[.96,.97,1],.6,.8,4)}
 if(gr&&(P.act==='guard'||sp>105)&&Math.random()<.8)puff(here(0,fx(-.3,.3),.05),V.add(V.add(V.mul(f.f,sp*.75),f.r,fx(-5,5)),f.u,fx(1,5)),fx(.15,.35),.024,[1,.70,.25],1,0,14);
 if(P.boost>0||P.sat)for(let i=0;i<3;i++)puff(here(-.8,fx(-.4,.4),fx(.1,1.4)),V.mul(f.f,sp*.78),.25,.032,[.5,1,.7],.95);
 if(P.form==='rocket'&&!P.act&&!P.chase&&P.rag<=0)puff(here(-1.6,fx(-.2,.2),.35),V.add(V.mul(f.f,sp*.6),f.u,fx(0,1.5)),fx(.3,.6),.14,[.80,.74,.76],.45,1.3,-1);
 if(P.act==='sail')for(let i=0;i<2;i++)puff(here(fx(-6,8),fx(-3,3),fx(.3,3)),V.mul(f.f,sp*1.35),.3,.03,[.6,.95,1],.8)}
/* ===== 3. 結末 ===== */
const END=[null,
['完璧出勤','カバンに乗ったまま、荷物も無事に会社へ到着しました。',['普通に来られるじゃないか。','そのカバン、経費では落ちないぞ。','乗ってきた？ 何に？']],
['代理出勤','カバンだけが会社に到着しました。本人は飛んでいきました。',['君よりカバンのほうが真面目だ。','カバンの席を用意しよう。','本人はどこだ？']],
['手ぶら出勤','時間は守りました。中身は全部落としました。',['で、何をしに来たんだ。','速さは認める。仕事は？','カバンが軽そうだな。中身は？']],
['弁当配達員','弁当だけが社長の机にきれいに着地しました。',['うまい。採用だ。','頼んでいないが、いただこう。','明日は唐揚げで。']],
['強制転職','勢いあまって隣の会社に入社しました。',['退職届は後でいい。','隣でもがんばれよ。','うちは真ん中だ。']],
['最速退勤','会社を通り過ぎてしまいました。',['おつかれさま。','今、何か通ったか？','タイムカードは押したのか。']],
['空飛ぶ会社員','会社の屋上に着地しました。',['屋上は関係者以外立入禁止だ。','エレベーターは下りだぞ。','ヘリの予約はしていない。']],
['通勤衛星','加速しすぎて地球の周回軌道に入りました。',['今日はリモートだな。','90分で一周？ 残業代は出ない。','通勤手当は大気圏内までだ。']],
['忘れ物出勤','会社には着きましたが、荷物がだいぶ足りません。',['取りに帰るか？ 5kmだぞ。','道に落ちていたぞ、君の資料。','半分は持ってきたのか。えらい。']]];
const HN=[,'中身を5つ以上残し、260km/h未満で正面へ','終盤にカバンに逃げられたまま到着','中身を全部なくし、減速して正面へ','弁当だけを残し、減速して正面へ','会社の手前の広場で大きく左右へ','減速せずに正面へ突っ込む','最後の左のランプで跳び、翼で飛び続ける','軽いカバンで440km/hを超え、最後の左のランプへ','中身を半分ほど落として正面へ'];
const LATE=['遅刻だ。だが面白かった。','始業のチャイムは聞こえたか？','言い訳はカバンから聞こう。'];
function judge(q){if(q.sat)return 8;if(q.chase)return 2;if(abs(q.x)>14)return 5;if(q.h>=6)return 7;if(q.k>=260)return 6;const n=q.items.length;if(!n)return 3;if(n===1&&q.items[0]==='bento')return 4;return n>=5?1:9}
/* 1個の荷物は約4秒の時間短縮と同じ価値 */
const scoreOf=()=>{const L=[['時間',max(0,floor((LIMIT+20-G.t)*500))],['荷物',P.chase?0:P.items.length*2500],['速度',floor(G.maxV)*20],['技',G.trick]];return{L,sum:L.reduce((a,b)=>a+b[1],0)}};
const flat=(s,x,y)=>{const a=at(GOAL+10,0),t=trk(GOAL+10),F=V.norm([t.f[0],0,t.f[2]]);return V.add(V.add(V.add(a,F,s-GOAL-10),t.r,x),[0,y,0])};
function finish(){if(G.fly!==null)G.maxFly=max(G.maxFly,P.s-G.fly);const e=judge({sat:P.sat,chase:!!P.chase,x:P.x,h:P.h,k:P.v*KM,items:P.items});G.end=e;G.mode='end';CAM=null;G.et=0;G.score=scoreOf();G.slow=0;P.rag=0;P.boost=0;P.giant=0;P.act='';P.tum=[0,0,0];P.roll=0;P.lean=0;
 G.from=here();G.flat=flat;G.sp=V.add(flat(GOAL,0,0),[0,900,0]);if(P.chase)G.bag=at(P.s+min(P.chase.d,8),P.chase.x*.4);const sd=Math.sign(P.x||1);
 G.to=[,flat(GOAL+4,0,.05),flat(GOAL+1,0,.05),flat(GOAL+4,0,.05),flat(GOAL+20.4,-2.4,.4),flat(GOAL+3,sd*32,.05),flat(GOAL+260,0,1),flat(GOAL+13,2,46.7),G.sp,flat(GOAL+4,0,.05)][e];
 G.cam=[,[-4.6,2.0,1.4],[-7.5,3.4,1.9],[-4.4,2.0,1.5],[-4.6,1.8,1.9],[-5.4,2.2,1.5],[-9,4,2.6],[-5.2,3.4,.9],[-4.2,1.2,.6],[-4.4,2.0,1.5]][e];
 if(!HEAD){snd.end(e);inp.hold=false;G.isNew=!store.ends.includes(e);if(G.isNew)store.ends.push(e);G.rec=G.score.sum>store.best;if(G.rec)store.best=G.score.sum;store.seen=1;save();const q=(G.t>LIMIT&&e!==8?LATE:END[e][2]);G.q=q[floor(Math.random()*q.length)];$('papers').textContent='';show('hud',false)}}
/* ===== 4. 音（すべてその場で合成） ===== */
const snd=(()=>{let c,ma,mu,sf,wf,wg,ice,ig,lp,nb,next=0,beat=0,on=false;const mt=n=>440*2**((n-69)/12),ok=()=>c&&!HEAD;
 const noise=(t,d,f,q,g,ty='bandpass',f2)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),a=c.createGain();s.buffer=nb;s.loop=true;b.type=ty;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);b.Q.value=q;a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(a).connect(sf);s.start(t,Math.random());s.stop(t+d)};
 const tone=(t,d,f,g,ty='sine',f2,to)=>{const o=c.createOscillator(),a=c.createGain();o.type=ty;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(g,t+.006);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(to||sf);o.start(t);o.stop(t+d+.02)};
 /* 荷物が減るほど曲が速く、高くなる */
 const CHD=[[50,57,62,65],[46,53,58,62],[53,60,65,69],[48,55,60,64]],LEAD=[74,0,0,77,0,74,81,0,79,0,77,0,76,77,0,72,74,0,0,77,0,81,84,0,82,81,0,77,79,0,76,0];
 function seq(){if(!c||!on||c.state!=='running')return;while(next<c.currentTime+.12){const T=next,b=beat,run=G.mode==='run',play=run||G.mode==='end',air=run&&P.h-P.g>3,n=run?6-P.items.length:0,up=run?floor(n/2)*2:0,ch=CHD[(b>>4)%4];
  if(play){if(b%4===0&&!air)tone(T,.16,150,.5,'sine',42,mu);if(b%8===4&&!air)noise(T,.13,1700,.7,.17);if(b%2===0||n>3)noise(T,.03,8500,1,air?.03:.045,'highpass');if(!air&&b%4!==0)tone(T,.10,mt(ch[0]-12+up+(b%8===6?12:0)),.20,'sawtooth',0,lp);const l=LEAD[b%32];if(l)tone(T,air?.5:.13,mt(l+up),air?.08:.075,air?'triangle':'square',0,lp)}
  if(b%16===0)for(const k of ch)tone(T,1.4,mt(k+12+up),play?(air?.07:.03):.045,'triangle',0,mu);next+=60/(156+n*5)/4*(play?1:1.7);beat++}}
 return{init(){if(c){c.resume();return}try{c=new(window.AudioContext||window.webkitAudioContext)}catch(e){return}ma=c.createGain();ma.gain.value=store.snd?.8:0;ma.connect(c.createDynamicsCompressor()).connect(c.destination);mu=c.createGain();mu.gain.value=.55;mu.connect(ma);sf=c.createGain();sf.gain.value=.9;sf.connect(ma);lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;lp.connect(mu);
  nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const loop=(ty,f,q)=>{const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=nb;s.loop=true;b.type=ty;b.frequency.value=f;b.Q.value=q;g.gain.value=0;s.connect(b).connect(g).connect(sf);s.start();return[b,g]};[wf,wg]=loop('bandpass',400,.6);[ice,ig]=loop('bandpass',2600,1.6);next=c.currentTime+.05;on=true;setInterval(seq,30)},
 mute(){if(ma)ma.gain.setTargetAtTime(store.snd?.8:0,c.currentTime,.03)},pause(p){if(c)p?c.suspend():c.resume()},
 upd(){if(!c)return;const t=c.currentTime,r=G.mode==='run',v=r?sat(P.v/139):0,g=r&&P.h-P.g<.25&&P.rag<=0;wf.frequency.setTargetAtTime(250+v*2000,t,.08);wg.gain.setTargetAtTime(v*v*.6,t,.08);ice.frequency.setTargetAtTime(P.act==='guard'?1200:3200,t,.05);ig.gain.setTargetAtTime(g?(P.act==='guard'?.30:.03+v*.07):0,t,.04)},
 hit(k){if(!ok())return;const t=c.currentTime;tone(t,.28,150,.8*k,'sine',38);noise(t,.22,900,.6,.6*k,'lowpass',150);if(k>.8){tone(t+.05,.5,620,.12,'triangle',180);noise(t+.06,.3,5200,3,.14)}},
 guard(j){if(!ok())return;const t=c.currentTime;tone(t,.14,j?330:220,.5,'triangle',j?990:110);noise(t,.12,2400,2,.4);if(j)tone(t+.05,.4,440,.2,'sine',1320)},
 morph(){if(!ok())return;const t=c.currentTime;for(let i=0;i<4;i++)tone(t+i*.045,.07,mt(62+i*5),.13,'square');noise(t,.18,700,1,.35,'bandpass',2600)},
 drop(){if(!ok())return;const t=c.currentTime;tone(t,.3,880,.14,'square',220);noise(t+.02,.2,4200,2,.25)},pick(){if(!ok())return;const t=c.currentTime;tone(t,.1,mt(81),.15,'square');tone(t+.07,.2,mt(88),.15,'square')},
 jump(){if(!ok())return;tone(c.currentTime,.22,240,.25,'triangle',760)},boost(){if(!ok())return;const t=c.currentTime;noise(t,.6,300,.7,.9,'bandpass',4000);tone(t,.45,180,.25,'sawtooth',900)},
 end(e){if(!ok())return;const t=c.currentTime;(e===1||e===7||e===4?[74,78,81,86,90]:e===8?[62,69,74,81,86,93]:[74,73,72,69,57]).forEach((n,i)=>tone(t+.9+i*.12,.45,mt(n),.16,'square'))}}})();
/* ===== 5. 入力: 左右スライド・長押し・上スワイプ ===== */
const ptr=new Map();let mainP=null;const keys={};
function setInp(){const k=(keys.r?1:0)-(keys.l?1:0);inp.steer=k||(mainP&&mainP.mode!=='wait'?clamp((mainP.x-mainP.ox)/58,-1,1):0);inp.hold=!!(keys.sp||(mainP&&(mainP.mode==='hold'||mainP.pull))||ptr.size>1)}
cv.addEventListener('pointerdown',e=>{if(G.mode!=='run')return;e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}const q={id:e.pointerId,x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,t:performance.now(),ts:e.timeStamp,ry:e.clientY,rt:e.timeStamp,mode:'wait',pull:false};ptr.set(e.pointerId,q);if(!mainP)mainP=q;setInp()});
cv.addEventListener('pointermove',e=>{const q=ptr.get(e.pointerId);if(!q)return;q.x=e.clientX;q.y=e.clientY;
 if(q.y>q.ry||e.timeStamp-q.rt>230){q.ry=q.y;q.rt=e.timeStamp}if(q.ry-q.y>38){inp.jump=true;q.ry=q.y;q.rt=e.timeStamp;q.oy=q.y;q.pull=false;q.mode='steer'}
 if(q.mode==='wait'&&abs(q.x-q.ox)>=12)q.mode='steer';if(q.x-q.ox>76)q.ox=q.x-76;if(q.x-q.ox<-76)q.ox=q.x+76;
 if(q.mode==='steer'){if(!q.pull){q.oy=min(q.oy,q.y);if(q.y-q.oy>28){q.pull=true;q.py=q.y}}else{q.py=max(q.py,q.y);if(q.py-q.y>18){q.pull=false;q.oy=q.y}}}setInp()});
/* 120ミリ秒止まっていれば長押し */
function tick(q){if(q.mode==='wait'&&performance.now()-q.t>=120&&q.oy-q.y<10)q.mode='hold'}
const up=e=>{ptr.delete(e.pointerId);if(mainP&&mainP.id===e.pointerId){mainP=null;for(const q of ptr.values()){mainP=q;q.mode='steer';q.ox=q.x;q.oy=q.y;q.pull=false;break}}setInp()};
const clearInp=()=>{ptr.clear();mainP=null;keys.l=keys.r=keys.sp=false;inp.jump=false;setInp()};
for(const n of['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(n,up);
for(const n of['touchstart','touchmove','gesturestart','dblclick','contextmenu'])cv.addEventListener(n,e=>e.preventDefault(),{passive:false});
const KEY={KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',Space:'sp',ArrowDown:'sp',KeyS:'sp'};
addEventListener('keydown',e=>{const k=KEY[e.code],run=G.mode==='run';if(run&&k){keys[k]=true;setInp();e.preventDefault()}else if(run&&(e.code==='ArrowUp'||e.code==='KeyW')){if(!e.repeat)inp.jump=true;e.preventDefault()}else if(run&&/^Digit[1-6]$/.test(e.code))toss(KEYS[e.code[5]-1]);else if(e.code==='KeyR'&&/run|end|pause/.test(G.mode))start();else if(e.code==='Escape'){if(run)pause();else if(G.mode==='pause')resume()}});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k){keys[k]=false;setInp()}});addEventListener('blur',clearInp);document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='run')pause()});
function toss(k){if(G.mode==='run'&&P.items.includes(k)&&!P.chase&&!P.sat)spill(k,true)}
/* ===== 6. 画面 ===== */
const IB={};for(const k of KEYS){const b=document.createElement('button');b.innerHTML=`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[k]}</svg>${ITEMS[k].s}`;b.setAttribute('aria-label',ITEMS[k].n+'を捨てる');b.addEventListener('pointerdown',e=>{e.preventDefault();toss(k)});$('items').append(b);IB[k]=b}
function itemsUI(){if(HEAD)return;for(const k of KEYS)IB[k].classList.toggle('no',!P.items.includes(k))}
const show=(i,v)=>{$(i).hidden=!v},ui=()=>{show('title',G.mode==='title');show('hud',/run|pause/.test(G.mode));show('pause',G.mode==='pause');if(G.mode!=='end')show('result',false)};
const lab=()=>{$('snd').textContent=store.snd?'音 あり':'音 なし';$('mot').textContent=store.mot?'演出 標準':'演出 控えめ';$('rec').textContent=store.best?`最高 ${store.best.toLocaleString()}点　結末 ${store.ends.length} / 9`:'出勤記録なし'};
function start(){snd.init();newGame();clearInp();CAM=null;G.mode='run';$('pop').classList.remove('on');$('papers').textContent='';ui();show('imgp',false);if(document.activeElement)document.activeElement.blur();pop('遅刻まで80秒','カバンに乗れ')}
function pause(){G.mode='pause';clearInp();snd.pause(true);ui();$('res').focus()}function resume(){G.mode='run';snd.pause(false);ui();document.activeElement.blur()}
function title(){newGame();CAM=null;lab();ui()}
$('start').onclick=start;$('again').onclick=start;$('rst').onclick=()=>{snd.pause(false);start()};$('quit').onclick=()=>{snd.pause(false);title()};$('toT').onclick=title;$('pz').onclick=pause;$('res').onclick=resume;
$('snd').onclick=()=>{store.snd=store.snd?0:1;save();lab();snd.mute()};$('mot').onclick=()=>{store.mot=store.mot?0:1;save();lab()};$('how').onclick=()=>show('howp',true);$('howx').onclick=()=>show('howp',false);
const touch=matchMedia('(pointer:coarse)').matches;
function hint(){let t='';const s=P.s,H=touch?'長押し':'Space';if(P.chase)t='カバンと左右を合わせる';else if(!store.seen){if(s<170)t=touch?'左右にスライドで曲がる':'A・D か ←→ で曲がる';else if(s<330)t=`${H}でカバンを盾にする`;else if(s<520)t=touch?'上スワイプで跳ぶ':'W か ↑ で跳ぶ';else if(s>930&&s<1200&&P.items.length>4)t='上の中身を押すと捨てて加速'}
 if(!P.chase&&s>G0-230&&s<G0+260)t=`${H}で上昇、離すと急降下`;if(s>4560&&s<4930&&!P.sat&&!P.chase&&P.h<3)t=P.v*KM>=260?`${H}でブレーキ`:'';const e=$('hint');if(e.textContent!==t){e.textContent=t;e.hidden=!t}}
let hudN=0;function hud(){if(hudN++%3)return;$('kmh').textContent=floor(P.v*KM);$('cap').textContent=`最高 ${floor(cap())}　荷物 ${kg().toFixed(1)}kg`;$('rem').textContent=max(0,ceil(GOAL-P.s))+'m';const l=LIMIT-G.t;$('tm').textContent=l>=0?l.toFixed(1):'遅刻 '+(-l).toFixed(0);$('late').classList.toggle('on',l<15);$('fn').textContent=FORM[P.chase?'chase':P.giant>0?'giant':P.act||P.form];const b=$('gb');b.style.width=P.guard*100+'%';b.style.background=P.lock?'#ff5a45':'#ff8a2b';hint()}
function result(){const e=END[G.end],s=G.score;$('rn').textContent=e[0];$('rd').textContent=e[1];$('rp').textContent=s.sum.toLocaleString();$('rb').textContent=[G.rec?'最高記録':'',G.isNew?'新しい結末':''].filter(Boolean).join('　');$('rq').textContent=`社長「${G.q}」`;
 G.L=[['最高速度',floor(G.maxV)+' km/h'],['通勤時間',G.t.toFixed(1)+' 秒'],['荷物残存率',P.chase?'行方不明':Math.round(kg()/6.1*100)+'%'],['最長飛行',floor(G.maxFly)+' m'],['弾いた数',G.smash+' 台'],...s.L.map(([a,b])=>[a+'点',b.toLocaleString()])];$('rl').innerHTML=G.L.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
 const un=[1,2,3,4,5,6,7,8,9].filter(i=>!store.ends.includes(i)),h=un[floor(Math.random()*un.length)];$('rc').textContent=`集めた結末 ${store.ends.length} / 9`+(h?`　手がかり: ${HN[h]}`:'　全種類達成');show('result',true);$('result').firstElementChild.scrollTop=0;show('hud',false)}
$('shot').onclick=()=>{frame(0);const c=document.createElement('canvas');c.width=1200;c.height=675;const x=c.getContext('2d'),k=max(1200/W,675/H);x.drawImage(cv,(1200-W*k)/2,H>W?-H*k*.10:(675-H*k)*(innerHeight<700?.13:.24),W*k,H*k);const f='"Dela Gothic One","Hiragino Sans","Noto Sans CJK JP",sans-serif',g='"Hiragino Sans","Noto Sans CJK JP",sans-serif';x.fillStyle='#0c2430';x.beginPath();x.moveTo(0,430);x.lineTo(1200,385);x.lineTo(1200,675);x.lineTo(0,675);x.fill();x.font=`400 42px ${f}`;x.lineWidth=9;x.strokeStyle='#fff';x.lineJoin='round';x.strokeText('BAG SURF KING',40,70);x.fillText('BAG SURF KING',40,70);x.fillStyle='#ff8a2b';x.font=`400 72px ${f}`;x.fillText(END[G.end][0],40,524);x.fillStyle='#fff';x.font=`400 48px ${f}`;x.textAlign='right';x.fillText(G.score.sum.toLocaleString()+'点',1160,524);x.textAlign='left';x.font=`700 30px ${g}`;x.fillText(`社長「${G.q}」`,40,580,1120);x.fillStyle='#c5d5de';x.font=`700 25px ${g}`;x.fillText(G.L.slice(0,4).map(a=>a.join(' ')).join('　'),40,634,1120);$('im').src=c.toDataURL('image/jpeg',.9);show('imgp',true)};
const shareT=()=>`【${END[G.end][0]}】${G.score.sum.toLocaleString()}点\n最高${floor(G.maxV)}km/h、${G.t.toFixed(1)}秒で出勤しました。\n社長「${G.q}」\n#BAGSURFKING`;
$('cp').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText(shareT())}catch(e){ok=false}$('cp').textContent=ok?'コピーしました':'コピーできませんでした';setTimeout(()=>$('cp').textContent='文章をコピー',1600)};$('imx').onclick=()=>show('imgp',false);
/* ===== 7. カメラと描画 ===== */
const FV=[[0,64,60],[100,68,61],[200,76,67],[300,86,74],[400,97,81],[500,109,89]];
function fovNow(){const k=P.v*KM;let h=109,v=89;for(let i=1;i<FV.length;i++)if(k<=FV[i][0]){const t=(k-FV[i-1][0])/(FV[i][0]-FV[i-1][0]);h=mix(FV[i-1][1],FV[i][1],t);v=mix(FV[i-1][2],FV[i][2],t);break}if(!store.mot){h=min(h,80);v=min(v,68)}const as=innerWidth/innerHeight;return as>=1?2*Math.atan(Math.tan(h*PI/360)/max(as,16/9)):v*PI/180}
/* 無敵中に通り抜けた車がカメラを塞がないようにする */
const CAMX=()=>CAM?CAM.x:P.x;
function scene(s,time){const i0=floor((s-40)/CH),i1=floor((s+900)/CH);for(let i=max(0,i0);i<=min(CHM.length-1,i1);i++)draw(CHM[i],M.id(),undefined,i*CH<s+110);
 for(const r of RAMPS)if(r.s>s-20&&r.s<s+420){const f=trk(r.s);draw(T.ramp,M.basis(V.mul(f.r,r.w),V.mul(f.u,r.H),V.mul(f.f,-1),at(r.s,r.x,.02)),undefined,r.s<s+100)}
 for(const w of WINDS)if(w[1]>s-10&&w[0]<s+260)for(let q=max(w[0],ceil((s-10)/9)*9);q<min(w[1],s+260);q+=9){const f=trk(q),b=.55+.6*max(0,sin(q*.09-time*9));draw(T.chev,M.basis(f.r,f.u,V.mul(f.f,-1),at(q,w[2],.02)),[b,b,b])}
 for(const p of PICK)if(!p.got&&p.s>s-10&&p.s<s+300){const f=trk(p.s),B=M.basis(f.r,f.u,V.mul(f.f,-1),at(p.s,p.x,p.h));if(p.k==='stack')draw(T.stack,M.mul(B,M.ry(time*1.5)),undefined,p.s<s+100);else{const z=p.h?2.4:1.15;draw(T.halo,M.all(B,M.tr(0,1.15,0),M.sc(z,z,1)));bagM(B,[0,1.15,0],time*2.5,0,[1.3,1.3,1.3])}}
 for(const o of OBS){if(o.hide)continue;const q=o.hit,os=q?q.s:o.s;if(os<s-25||os>s+430)continue;if(!q&&G.mode==='run'&&os-o.d[1]<P.s+.5&&os+o.d[1]>P.s-9&&abs(o.cx-CAMX())<o.d[0]+1)continue;const f=trk(os),B=M.basis(f.r,f.u,V.mul(f.f,-1),at(os,q?q.x:o.cx,q?q.h:0));let m=M.mul(B,M.ry(o.yaw||0));if(q&&o.d[4]!==3)m=M.all(m,M.tr(0,.7,0),M.rx(q.r),M.rz(q.r*.6),M.tr(0,-.7,0));draw(T[o.k],m,/car|truck|bus/.test(o.k)?o.c:undefined,os<s+90)}
 for(const q of LOOSE)itemM(q.k,M.all(M.tr(...q.p),M.ry(q.r[1]),M.rx(q.r[0])),q.flut?1:1.5)}
let real=0;
function frame(dt){real+=dt;const t=real,pr=innerHeight>innerWidth;let cam,o;const f=trk(P.s);
 if(G.mode==='end'){G.et+=dt;const e=G.end,sp=e===8;if(!sp)scene(GOAL-40,t);endHero(t);const F=trk(GOAL+10),fw=V.norm([F.f[0],0,F.f[2]]),c=G.cam;let tg=e===6?flat(GOAL+4,0,1.8):e===2?flat(GOAL+1,.7,1.2):e===4?flat(GOAL+23.5,-.5,1.3):V.add(G.to,[0,sp?.7:1.1,0]);const sw=sin(t*.35)*.7,m=pr?1.45:1.05,e2=V.add(V.add(V.add(tg,fw,c[0]*m),F.r,(c[1]+sw)*m),[0,c[2],0]),k=1-exp(-dt*3.4);if(!CAM||sp&&G.et<.1)CAM={e:e2,t:tg};CAM.e=V.mix(CAM.e,e2,k);CAM.t=V.mix(CAM.t,e===2&&G.et<1.3?V.mix(tg,G.far||tg,.10):tg,k);
  const t2=pr?V.add(CAM.t,[0,-V.len(V.sub(CAM.t,CAM.e))*(innerHeight<700?.36:.29),0]):V.add(CAM.t,F.r,1.7);cam={e:CAM.e,t:t2,u:[0,1,0],fov:(pr?62:46)*PI/180};o={focus:CAM.t,ext:24,town:.6,fill:sp?.75:.55,space:sp?1:0};if(G.et>2.9&&$('result').hidden&&$('imgp').hidden)result()}
 else{
  if(G.mode==='title'){P.s=120;P.v=40;P.st=sin(t*.8)*.25;P.vx=P.st*6;P.h=P.g=0;P.mt=9;const B=M.basis(f.r,f.u,V.mul(f.f,-1),at(P.s,P.x,P.h));scene(P.s-60,t);hero(B,t);if(Math.random()<.8)spray(dt,true);const cs=pr?3.3:3.4;cam={e:at(P.s+cs,pr?1.5:2.2,.72+sin(t*.5)*.08),t:pr?at(P.s-1.2,-.35,1.28):at(P.s-1,1.7,1.0),u:V.norm(V.add([0,1,0],f.r,.10)),fov:(pr?66:46)*PI/180};o={focus:at(P.s,0,0),ext:34,vel:V.mul(f.f,24),streak:.010,town:0,fill:.42}}
  else{scene(P.s,t);const B=M.basis(f.r,f.u,V.mul(f.f,-1),at(P.s,P.x,P.h));hero(B,t);if(P.chase){const q=P.chase,s=P.s+max(q.d,.8),F=trk(s);bagRunner(M.basis(F.r,F.u,V.mul(F.f,-1),at(s,q.x)),t,1)}
   const air=sat((P.h-max(P.g,-2))/14),sp=sat(P.v/139),mot=store.mot,gi=P.giant>0?P.gs:0,D=mix(4.7,5.6,sp)+air*1.8+gi*1.5+(P.form==='wheel'&&!P.act?.8:0),Hh=1.95+air*.5+gi*.6+(P.form==='wheel'&&!P.act?.75:0)+(P.act==='glide'?.9:0)+(P.act==='sail'?.5:0);
   if(!CAM)CAM={x:P.x,h:P.h,r:0,b:0};CAM.x+=(P.x-CAM.x)*(1-exp(-dt*12));CAM.h+=(P.h-CAM.h)*(1-exp(-dt*12));CAM.r+=((mot?-P.st*.09-P.vx*.0035:0)-CAM.r)*(1-exp(-dt*5));CAM.b+=((mot&&(P.boost>0||P.sat)?.14:0)-CAM.b)*(1-exp(-dt*7));
   const bs=P.s-D,e0=at(bs,CAM.x*.96,max(CAM.h+Hh,inGap(bs)?-90:.5)),la=at(P.s+13+sp*10,mix(CAM.x,P.x,.5)*.96+P.vx*.03,CAM.h+1.0-(inGap(P.s)?2.4:0)+(P.sat?5:0)),sh=mot?G.shake*.16+sat((P.v*KM-330)/170)*.022:G.shake*.03,e=V.add(e0,[sin(t*61)*sh,sin(t*53+1)*sh,sin(t*47+2)*sh]);
   cam={e,t:la,u:V.norm(V.add([0,1,0],f.r,CAM.r)),fov:fovNow()+CAM.b};o={focus:at(P.s+22,P.x*.5,0),vel:V.add(V.mul(f.f,P.v),f.r,P.vx),streak:mot?.011:.003,blur:mot?sat((P.v*KM-160)/340)*.32+G.flash*.14:0,sat:G.flash,town:smooth(880,980,P.s)*(1-smooth(4820,4900,P.s)),fill:.24}}}
 render(cam,t,o)}
let last=0,acc=0,avg=16,slowN=0;
function loop(now){requestAnimationFrame(loop);const raw=min(100,now-last||16);last=now;const dt=raw/1000;if(mainP){tick(mainP);setInp()}
 if(G.mode==='run'){acc=min(acc+dt,.1);while(acc>=1/60&&G.mode==='run'){step(1/60);acc-=1/60}hud()}if(G.mode==='pause')return;const pd=G.slow>0?dt*.3:dt;partStep(pd);looseStep(pd);frame(dt);snd.upd();
 /* 重い端末では 解像度→粒子→影 の順に下げる */
 if(raw<90)avg+=(raw-avg)*.04;if(avg>21&&++slowN>70){slowN=0;avg=17;if(Q.scale>.62)Q.scale-=.13;else if(Q.part>.5)Q.part=.45;else Q.shadow=false}else if(avg<=21)slowN=max(0,slowN-1)}
newGame();lab();ui();if(!window.__noloop)requestAnimationFrame(loop);
/* 検証用の窓口 */
window.BSK={step,frame,start,get G(){return G},get P(){return P},inp,OBS,RAMPS,PICK,WINDS,store,Q,newGame,finish,judge,spill,crash,hud:()=>{hudN=0;hud()},partStep,looseStep,cap,set head(v){HEAD=v}};
