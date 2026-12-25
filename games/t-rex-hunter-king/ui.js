"use strict";
// ===== 画面・入力・ループ =====
{
const $=i=>document.getElementById(i),KEY='trex-hunter-v1';let sv={best:{},lv:'norm',seen:0};try{sv={...sv,...JSON.parse(localStorage.getItem(KEY)||'{}')};Object.assign(opt,sv.opt||{})}catch(e){}
const save=()=>{sv.opt=opt;try{localStorage.setItem(KEY,JSON.stringify(sv))}catch(e){}};
let paused=false,back='title';const show=id=>document.querySelectorAll('.scr').forEach(s=>s.classList.toggle('on',s.id==id));
const tap=(id,f)=>$(id).addEventListener('click',()=>{Snd.init();Snd.click();f()});
function title(){newGame(sv.lv,'title');const la=innerWidth>innerHeight;G.p.p=[0,0,14];G.p.yaw=.35;G.r.p=[la?-12:-7,0,-22];G.r.yaw=.30;G.cam.init=false;paused=false;show('title');lvUi()}
function lvUi(){document.querySelectorAll('#lv button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l==sv.lv));const b=sv.best[sv.lv];$('tB').textContent=b?`自己ベスト ${b.tot}点 ランク${b.rank}`:'突進をビルに誘い、瓦礫をかけ上がれ'}
function start(intro=true){newGame(sv.lv,'play');Snd.inten=.2;paused=false;show('hud');clr();const r=G.r,P=G.p;
  if(intro){let b=null;for(const o of City.bld)if(o.x>-20&&o.x<20&&o.z<-52&&o.z>-92){if(!b||o.h>b.h)b=o}if(!b)b=City.bld.filter(o=>!o.demo).sort((a,c)=>Math.hypot(a.x,a.z+72)-Math.hypot(c.x,c.z+72))[0];
    for(const o of City.bld)if(o!=b&&Math.abs(o.x)<24&&o.z<-48&&o.z>-96){Rn.setMain(o.idx,false);o.alive=false;City.total-=o.val}
    G.lost=0;b.alive=true;r.p=[0,0,b.z-10];r.yaw=0;r.st='idle';startCine('intro',8.6);G.cine.b=b}
  else{r.st='chase';r.cd=2}}
function end(){const R=result(),b=sv.best[sv.lv],nw=G.win&&(!b||R.tot>b.tot);if(nw)sv.best[sv.lv]={tot:R.tot,rank:R.rank};sv.seen++;save();show('end');
  $('eR').textContent=R.rank;$('eN').textContent=G.win?'東京を守った':G.why;$('eS').textContent=R.tot+'点';$('eB').textContent=nw?'自己ベスト更新':b?`自己ベスト ${b.tot}点`:'';$('eB').className=nw?'new':'';
  $('eT').innerHTML=['戦闘技術','都市保護率','撃破時間','回避技術','最大コンボ'].map((n,i)=>{const m=[25,30,20,15,10][i];return`<div><span>${n}</span><span class="bar"><i style="--v:${R.s[i]/m}"></i></span><span class="num">${R.s[i]}/${m}</span></div>`}).join('');
  $('eX').textContent=`時間 ${tm(G.t)}　街 ${Math.round(city100())}%　気絶 ${G.stunN}回　瓦礫 ${G.ladN}段　見切り ${G.just}回　最大 ${G.maxC}コンボ`;
  const tx=`T-REX HUNTER KING（${LVL[sv.lv].n}）\n${G.win?`全長40mの恐竜を${tm(G.t)}で撃破`:'東京を守れなかった…'}\nランク${R.rank} ${R.tot}点　街の保護率${Math.round(city100())}%　瓦礫${G.ladN}段`;$('bXs').href='https://x.com/intent/post?text='+encodeURIComponent(tx+'\n#TREXHUNTERKING');$('bCp').onclick=()=>navigator.clipboard.writeText(tx).then(()=>$('bCp').textContent='コピー済み',()=>$('bCp').textContent='失敗');$('bCp').textContent='コピー'}
const tm=t=>(t/60|0)+':'+String(t%60|0).padStart(2,'0');
function pause(){if(G.mode=='play'&&!G.next){paused=true;show('pause');clr()}}
document.querySelectorAll('#lv button').forEach(b=>b.onclick=()=>{Snd.init();Snd.click();sv.lv=b.dataset.l;save();lvUi()});
tap('bGo',()=>start());tap('bRe',()=>start(false));tap('bTi',title);tap('pTi',title);tap('pRe',()=>start(false));tap('pGo',()=>{paused=false;show('hud')});tap('bPs',pause);
for(const[a,b,s]of[['bHow','title','how'],['pHow','pause','how'],['bOp','title','opt'],['pOp','pause','opt']])tap(a,()=>{back=b;show(s)});tap('hBk',()=>show(back));tap('oBk',()=>show(back));
$('bSk').onclick=()=>{if(G.cine){G.cine.skip=true;if(G.cine.k=='awk'||G.cine.k=='rage')G.cine.t=G.cine.d}if(G.cine&&G.cine.k=='fin'&&G.cine.t>2.6)G.next='end'};
const qUi=()=>document.querySelectorAll('#oQ button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.q==opt.q)),setQ=()=>{Rn.q=opt.q=='auto'?'med':opt.q;Rn.dyn=1};
document.querySelectorAll('#oQ button').forEach(b=>b.onclick=()=>{opt.q=b.dataset.q;setQ();save();qUi()});$('oSh').checked=opt.shake;$('oSn').checked=Snd.on=opt.snd;$('oSh').onchange=e=>{opt.shake=e.target.checked;save()};$('oSn').onchange=e=>{opt.snd=e.target.checked;Snd.mute(!opt.snd);save()};qUi();setQ();
// 入力
const keys={};function clr(){for(const k in keys)keys[k]=0;inp.x=inp.y=0;inp.atk=inp.grd=false;kn(0,0);$('bAt').classList.remove('dn')}
function kn(x,y){$('knob').style.transform=`translate(${x*36}px,${y*36}px)`}
const KM={KeyJ:'atk',Space:'jmp',ShiftLeft:'dod',ShiftRight:'dod',KeyK:'dod',KeyE:'wir',KeyL:'wir',KeyQ:'stop',KeyF:'awk',KeyG:'grd',KeyI:'grd'};
const press=k=>{if(G.cine&&G.cine.k=='intro')return;inp[k+'P']=1;if(k=='atk')inp.atk=true;if(k=='grd')inp.grd=true};
addEventListener('keydown',e=>{if($('hud').classList.contains('on')){if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code=='Escape'||e.code=='KeyP')return pause();if(e.repeat)return;document.body.classList.remove('touch');Snd.init();keys[e.code]=1;if(KM[e.code])press(KM[e.code]);ax()}});
addEventListener('keyup',e=>{keys[e.code]=0;if(KM[e.code]=='atk')inp.atk=false;if(KM[e.code]=='grd')inp.grd=false;ax()});
function ax(){const k=keys;inp.x=((k.KeyD||k.ArrowRight)?1:0)-((k.KeyA||k.ArrowLeft)?1:0);inp.y=((k.KeyW||k.ArrowUp)?1:0)-((k.KeyS||k.ArrowDown)?1:0)}
let sid=null,sx=0,sy=0;const Z=$('zone');
Z.addEventListener('pointerdown',e=>{if(sid!=null)return;sid=e.pointerId;Z.setPointerCapture(sid);const b=Z.getBoundingClientRect();sx=e.clientX;sy=e.clientY;$('base').style.left=sx-b.left+'px';$('base').style.top=sy-b.top+'px'});
Z.addEventListener('pointermove',e=>{if(e.pointerId!=sid)return;let x=(e.clientX-sx)/48,y=(e.clientY-sy)/48;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}kn(x,y);const d=l<.14?0:1;inp.x=x*d;inp.y=-y*d});
const zu=e=>{if(e.pointerId!=sid)return;sid=null;inp.x=inp.y=0;kn(0,0);$('base').style.left='';$('base').style.top=''};Z.addEventListener('pointerup',zu);Z.addEventListener('pointercancel',zu);
for(const[i,k]of[['bGd','grd'],['bAt','atk'],['bJm','jmp'],['bDo','dod'],['bWi','wir'],['bTs','stop'],['bAw','awk']]){const b=$(i);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();press(k);b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch(_){}});const u=()=>{b.classList.remove('dn');if(k=='atk')inp.atk=false;if(k=='grd')inp.grd=false};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u)}
let wid=null,wx=0;const W=$('swp');W.addEventListener('contextmenu',e=>e.preventDefault());W.addEventListener('pointerdown',e=>{if(e.pointerType=='mouse'&&e.button==0){press('atk');wid=-1;return}wid=e.pointerId;wx=e.clientX;W.setPointerCapture(wid)});W.addEventListener('pointermove',e=>{if(e.pointerId!=wid)return;inp.look-=(e.clientX-wx)*.0065;wx=e.clientX});const wu=e=>{if(e.pointerType=='mouse')inp.atk=false;wid=null};W.addEventListener('pointerup',wu);W.addEventListener('pointercancel',wu);
addEventListener('pointerdown',e=>{Snd.init();if(e.pointerType!='mouse')document.body.classList.add('touch')},true);if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('touch');
addEventListener('blur',()=>{clr();pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
// HUD
let mid=0;const dm=[...Array(16)].map(()=>{const d=document.createElement('div');d.className='dm';d.hidden=true;$('nm').append(d);return d});const last={};
const set=(k,v,f)=>{if(last[k]!==v){last[k]=v;f(v)}},v2=(id,v)=>set(id,Math.round(v*400)/400,x=>$(id).style.setProperty('--v',x));
function hud(){const P=G.p,r=G.r;set('cin',!!(G.cine||G.mode=='fin'),v=>document.body.classList.toggle('cin',v));v2('rh',Math.max(0,r.hp/r.max));v2('hp',P.hp/100);set('lowh',P.hp<30,v=>$('hp').classList.toggle('low',v));v2('ga',P.gold>0?P.gold/11:P.gauge/100);set('gl',P.gold>0?'女神覚醒中':'覚醒ゲージ',v=>$('gL').textContent=v);
  const c=Math.ceil(city100());set('ci',c,v=>{$('hCi').textContent=v+'%';$('hCi').classList.toggle('low',v<40)});set('tm',tm(Math.max(0,TL-G.t)),v=>$('hT').textContent=v);set('cb',G.combo,v=>{$('cN').textContent=v;$('cb').classList.toggle('on',v>2)});
  set('aw',P.gauge>=100&&P.gold<=0&&P.hurt<=0,v=>$('bAw').classList.toggle('on',v));const L=G.lad,lj=!!(L&&L.i<L.steps.length),dv=!!(L&&L.n>=2);set('lj',lj,v=>{$('bJm').classList.toggle('hot',v);$('jT').textContent=v?'瓦礫！':'ジャンプ'});set('dv',dv,v=>{$('bAt').classList.toggle('hot',v);$('aT').textContent=v?'天墜斬':'斬撃'});
  for(const[i,a]of[['bDo',P.cdD/.62],['bWi',P.cdW/4],['bTs',P.cdS/22],['bGd',P.gBrk>0?1:1-P.gS/100]])set(i,Math.round(clamp(a,0,1)*40)/40,v=>$(i).style.setProperty('--c',v));
  const hi=G.mode=='play'&&!G.cine&&hitIn()<.3&&P.gBrk<=0;set('gh',hi,v=>$('bGd').classList.toggle('hot',v));
  if(G.msg&&G.msg.id!=mid){mid=G.msg.id;const m=$('msg');m.children[0].textContent=G.msg.a;m.children[1].textContent=G.msg.b;m.style.setProperty('--d',G.msg.t+'s');m.classList.remove('on');void m.offsetWidth;m.classList.add('on')}
  const on=G.mode=='play'&&!G.cine,h=project(add(rexS.headW,[0,4,0])),w=$('wn'),vis=h[2]>0&&h[0]>.02&&h[0]<.98&&h[1]>-.1&&h[1]<1;
  if(G.warn&&on){w.style.display='block';w.textContent=G.warn.k;w.style.left=clamp(vis?h[0]*100:50,18,82)+'%';w.style.top=clamp(vis?h[1]*100:22,19,52)+'%'}else w.style.display='none';
  const ar=$('ar');if(on&&!vis){const x=h[2]>0?h[0]-.5:-(h[0]-.5),s=x>0?1:-1;ar.style.display='block';ar.style.left=s>0?'95%':'5%';ar.style.top='42%';ar.style.transform=`rotate(${s*90}deg)`}else ar.style.display='none';
  dm.forEach((d,i)=>{const n=G.nums[i];if(!n){if(!d.hidden)d.hidden=true;return}const q=project(add(n.p,[0,n.t*4,0]));d.hidden=q[2]<0;d.className=n.big?'dm big':n.hv?'dm hv':'dm';d.textContent=n.d;d.style.left=q[0]*100+'%';d.style.top=q[1]*100+'%';d.style.opacity=Math.min(1,(.8-n.t)*4)})}
// 起動
newGame(sv.lv,'title');Rn.init();{const M=new MeshBuf(9000);buildRex(M,rexS);RG=Rn.mesh(M,true)}
{const M=new MeshBuf(7000);hs.B=[[1,0,0],[0,1,0],[0,0,1]];const c=n=>[...Array(n)].map((_,i)=>[0,2-i*.1,-.2]);hs.hair=c(10);hs.rib=[c(9),c(9)];buildHero(M,POSE.idle,hs);HG=Rn.mesh(M,true)}
title();$('load').remove();
let t0=0,ft=16,n=0;function loop(t){requestAnimationFrame(loop);if(window.__hold)return;const raw=t-t0;t0=t;const dt=Math.min(raw/1000,.05);if(!paused){step(dt);draw();hud();if(G.next=='end'&&!G.ended){G.ended=1;end()}
    if(raw<200){ft+=(raw-ft)*.04;if(opt.q=='auto'&&++n>70){n=0;if(ft>27){if(Rn.dyn>.7)Rn.dyn=Math.max(.7,Rn.dyn-.12);else if(Rn.q=='med'){Rn.q='low';Rn.dyn=.95}}}}}
  const P=G.p;Snd.frame({gold:P.gold>0?1:0,int:G.mode=='play'?(G.r.rage?1:G.r.stun>0||G.combo>15?.8:.5):.12,pause:paused})}
requestAnimationFrame(loop);
window.__K={start,title,hud,end,step,draw,render:()=>{draw();hud()},get G(){return G},inp};
}
