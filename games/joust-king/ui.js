"use strict";
// ===== 画面・種目の進行・保存・動画 =====
const MODES=[{id:'tournament',n:'TOURNAMENT',d:'5人の騎士を順に倒す',u:'人撃破'},{id:'distance',n:'DISTANCE',d:'3本勝負。最高飛距離を競う',u:'m'},{id:'destruction',n:'DESTRUCTION',d:'3本勝負。壊した物の数を競う',u:'個'},{id:'survival',n:'SURVIVAL',d:'負けるまでの連勝数を競う',u:'連勝'},{id:'giant',n:'GIANT MODE',d:'さらに巨大な長棒で3本勝負',u:'m'},{id:'chaos',n:'CHAOS MODE',d:'毎回ちがう異常事態が起きる',u:'m'},{id:'endless',n:'ENDLESS',d:'相手が強くなり続ける。3敗で終了',u:'人抜き'}];
const UI={sv:{best:0,wins:0,plays:0,lv:0,mode:'tournament',lance:'gold',kmh:80,ev:{},rec:{},mute:0,q:'med',shake:1,champ:0},run:null};
{let s=null;try{s=JSON.parse(localStorage.getItem('joust1'))}catch(e){}if(s)UI.sv={...UI.sv,...s}}
// 旧版の進行を引き継ぐ。clr['難度-番号']=その騎士に勝ったときの最高飛距離
{const s=UI.sv;s.tier=s.tier||0;if(!s.clr){s.clr={};for(let i=0;i<(s.champ?5:s.lv);i++)s.clr['0-'+i]=0}}
const done=(t,i)=>UI.sv.clr[t+'-'+i]!=null,canPlay=(t,i)=>(t==0||done(0,4))&&(i==0||done(t,i-1));
UI.save=()=>{try{localStorage.setItem('joust1',JSON.stringify(UI.sv))}catch(e){}};
const mode=()=>MODES.find(m=>m.id==UI.sv.mode),lanceSel=()=>LANCES.find(l=>l.id==UI.sv.lance)||LANCES[0];
UI.newRun=()=>{UI.run={i:0,sum:0,best:0,win:0,life:3,score:0}};
const vary=(f,k)=>({...f,v:Math.min(125,f.v*(1+k*.06)),thr:Math.min(.5,f.thr+k*.018),res:Math.max(.62,f.res-k*.02)});
UI.prepare=()=>{const s=UI.sv,r=UI.run,M=s.mode,R=Math.random;let foe,chaos=null,giant=false;
  if(M=='tournament')foe=foeAt(s.lv,s.tier);else if(M=='survival')foe=vary(FOES[Math.min(4,(R()*2|0)+Math.min(3,r.win>>1))],Math.max(0,r.win-4));else if(M=='endless')foe=vary(FOES[r.win%5],r.win);else foe=FOES[R()*(M=='destruction'?2:3)|0];
  if(M=='giant')giant=true;if(M=='chaos')chaos=CHAOS[R()*CHAOS.length|0].id;
  UI.next={foe,chaos,giant};UI.home()};
UI.cfg=()=>({seed:(Math.random()*1e9)|0,lance:lanceSel(),kmh:UI.sv.kmh,easy:UI.sv.wins<2,...UI.next});
UI.home=()=>{G.state='home';$('home').hidden=false;$('hud').hidden=true;$('end').hidden=true;document.body.classList.remove('rec');const s=UI.sv,n=UI.next,M=mode(),r=UI.run;G.begin(UI.cfg());
  $('set').hidden=!s.plays;$('sub').textContent=s.best?'自己ベスト '+s.best.toFixed(1)+'m':'巨大な長棒で、どこまでぶっ飛ぶ？';$('bM').textContent='種目：'+M.n;
  const c=n.chaos&&CHAOS.find(x=>x.id==n.chaos),tri={distance:1,destruction:1,giant:1}[M.id];$('bL').hidden=M.id!='tournament';$('vs').firstChild.textContent=c?c.n:n.foe.n;$('vs').lastChild.textContent=c?c.d+'。相手は'+n.foe.n:(M.id=='tournament'?(s.tier?'':'レベル'+(s.lv+1)+'。'):tri?(r.i+1)+'本目。':M.id=='endless'?r.win+'人抜き、残り'+r.life+'敗。':r.win+'連勝中。')+n.foe.s;UI.set()};
UI.set=()=>{const s=UI.sv,l=lanceSel(),m=model(s.kmh,l);$('ls').innerHTML=LANCES.map(x=>`<button data-l="${x.id}" aria-pressed="${x==l}" ${s.best<x.need?'disabled':''}>${s.best<x.need?x.need+'mで解放':x.n}</button>`).join('');$('ld').textContent=l.d+(s.kmh>105?'。最高速は当てるのが難しい':s.kmh<60?'。慎重に狙える速さ':'');$('kv').innerHTML=s.kmh+'<small> km/h</small>';$('kmh').value=s.kmh;
  {const p=$('ls').querySelector('[aria-pressed=true]');if(p)$('ls').scrollLeft=p.offsetLeft-$('ls').clientWidth/2+p.offsetWidth/2}[['s1',m.pow/1.25,Math.round(m.pow)],['s2',m.stab,Math.round(m.stab)],['s3',m.risk,Math.round(m.risk)]].forEach(([i,v,t])=>{$(i).textContent=t+'%';$(i).parentNode.style.setProperty('--v',v+'%')})};
UI.go=()=>{if(G.state!='home')return;Snd.init();G.state='play';G.hold=true;$('home').hidden=true;$('hud').hidden=false;$('fl').hidden=true;$('rp').hidden=true;$('dm').hidden=$('km').hidden=$('fo').hidden=false;$('fo').textContent='相手：'+UI.next.foe.n;$('msg').className='';
  const m=G.begin(UI.cfg())||G.m;G.m.start();Snd.neigh();UI.hint(UI.sv.plays<2?'押したまま、指を動かして狙う':'');G.sw=0};
UI.hint=t=>{$('hint').hidden=!t;$('hint').firstChild.textContent=t};
UI.msg=(a,b='',d=1.3)=>{const e=$('msg');if(G.rep)return;e.className='';e.firstChild.textContent=a;e.lastChild.textContent=b;e.lastChild.hidden=!b;e.style.setProperty('--d',d+'s');void e.offsetWidth;e.className='sh on'};
UI.gold=()=>{$('fl').className='sh g'};
const tx=(e,s)=>{if(e.textContent!==s)e.textContent=s};
UI.frame=(m,dt)=>{if(G.state=='home')return;
  if(m.ph=='charge'&&!G.rep){tx($('dm').firstChild,String(Math.max(0,Math.round(m.d))));tx($('km').firstChild,String(Math.round(m.v*3.6)));if(UI.sv.plays<2)UI.hint(m.d<17?(m.strike?'':'輪が金色になったら、指を離す'):m.d<60?'赤い盾を避けて、兜か胸を狙う':'押したまま、指を動かして狙う')}
  if(m.ph!='charge'&&!G.rep&&$('dm').hidden===false){$('dm').hidden=$('km').hidden=$('fo').hidden=true;UI.hint('')}
  if(!G.rep&&(m.ph=='fly'||m.ph=='end')&&m.bodies[0]&&!m.out.draw){const f=$('fl');if(f.hidden){f.hidden=false;f.className='sh'}const b=f.children[1];tx(b,(m.dist||0).toFixed(1)+' m');tx(f.children[2],(m.out.self?'自分が飛んだ距離　':'')+(m.dest?'破壊 '+m.dest+'個':''))}
  if(!G.rep&&m.ph=='end'&&G.endT>0){G.endT-=dt;if(G.endT<=0)UI.result(m)}
  if(G.rep){const R=G.rep;R.t+=dt;if(R.video)UI.vframe(m);if(R.done){R.e=(R.e||0)+dt;if(R.e>(R.video?.7:1.6)){if(R.video)UI.vstop();else G.replay()}}}};
UI.result=m=>{const s=UI.sv,r=UI.run,o=m.out,M=s.mode,dist=o.draw?0:m.dist,old=s.best;G.state='end';s.plays++;G.recSave={cfg:G.cfg,in:G.rec.slice(),z0:m.z0,fin:G.fin,spot:G.spot};
  const evs=Object.keys(m.ev),sc=Math.round(dist*10+m.dest*50+evs.length*500+(m.strike&&m.strike.q==2?300:0));let next='もう一撃',T,I='',up=false;
  if(o.win){s.wins++;if(dist>s.best){s.best=+dist.toFixed(1);up=true}}
  T=o.draw?'引き分け':o.self?'自分がぶっ飛んだ':dist>=400?'神話の一撃':dist>=300?'伝説の一撃':dist>=200?'驚異の一撃':dist>=100?'見事な一撃':o.z=='saddle'?'置き去り成功':'撃破';
  const best=(k,v)=>{if(v>(s.rec[k]||0)){s.rec[k]=+v.toFixed(1);return true}};
  if(o.draw)I='勝負は持ち越し。もう一度ぶつかる';
  else if(M=='tournament'){if(o.win){const k=s.tier+'-'+s.lv,first=s.clr[k]==null;s.clr[k]=Math.max(s.clr[k]||0,+dist.toFixed(1));best(M,s.tier*5+s.lv+1);if(s.lv<4){s.lv++;next='次の騎士へ';I='次は'+foeAt(s.lv,s.tier).n}else{s.lv=0;s.champ++;if(!s.tier){s.tier=1;T='優勝！ 真のJOUST KING';next='ハードに挑む';I=first?'ハードを解放した':'次はハード'}else{T='完全制覇！ 伝説のJOUST KING';next='もう一度頂点へ';I='ハードの5人をすべて倒した'}}}else{I=foeAt(s.lv,s.tier).n+'に再挑戦できる';next='リベンジ'}}
  else if(M=='distance'||M=='giant'||M=='destruction'){const d=M=='destruction';r.i++;r.best=Math.max(r.best,o.win?dist:0);r.sum+=m.dest;const v=d?r.sum:r.best,u=d?'個':'m',f=d?v:v.toFixed(1);if(r.i<3){I=r.i+'本目終了。'+(d?'合計 ':'最高 ')+f+u;next=(r.i+1)+'本目へ'}else{const nb=best(M,v);T=nb?'種目の新記録！':'3本終了';I=(d?'合計 ':'最高 ')+f+u+'（種目記録 '+s.rec[M]+u+'）';next='最初から挑む';r.reset=1}}
  else if(M=='chaos'){if(o.win)best(M,dist);next='次の異常事態へ'}
  else{if(o.win){r.win++;best(M,r.win);I=r.win+(M=='survival'?'連勝中':'人抜き');next='次の相手へ'}else{r.life--;if(M=='survival'||r.life<=0){I='記録 '+r.win+(M=='survival'?'連勝':'人抜き')+'（最高 '+(s.rec[M]||0)+'）';T='挑戦終了';next='最初から挑む';r.reset=1}else I='あと'+r.life+'敗で終了'}}
  const un=LANCES.filter(l=>l.need>old&&l.need<=s.best);if(un.length)I='新しい長棒を解放：'+un.map(l=>l.n).join('、');
  UI.save();$('eT').textContent=T;const d=$('eD');d.hidden=o.draw;d.firstChild.textContent=dist.toFixed(1)+' m';d.lastChild.className=up?'up':'';d.lastChild.textContent=up?(old?'自己ベスト更新 ＋'+(dist-old).toFixed(1)+'m':'初記録！'):o.self?'これは自分の飛距離':'ベスト '+s.best.toFixed(1)+'m';
  $('eI').textContent=(I?I+'　':'')+'スコア '+sc.toLocaleString();$('eE').innerHTML=(m.dest?`<span>破壊 ${m.dest}個</span>`:'')+(o.win&&ZN[o.z]?`<span>${ZN[o.z]}</span>`:'')+(m.strike&&m.strike.q==2&&!o.draw?'<span>完璧なタイミング</span>':'')+evs.map(k=>`<span class="${G.newEv[k]?'new':''}">${EVENTS[k][0]}</span>`).join('');
  $('eN').textContent=next;const v=UI.canVideo&&!o.draw;$('eV').hidden=$('eW').hidden=!v;$('end').hidden=false;$('msg').className='';
  if(!o.draw){$('fl').hidden=true;$('rp').hidden=false;G.replay()}};
UI.next_=()=>{Snd.click();if(UI.run.reset)UI.newRun();G.rep=null;UI.prepare()};
// --- 動画：リプレイを決まった縦横比で描き直して録画 ---
UI.dl=null;UI.canVideo=false;UI.mime='';
(async()=>{try{if(!window.claude||!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return;UI.mime=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))||'';if(!UI.mime)return;UI.dl=await window.claude.use('downloads');UI.canVideo=!!UI.dl;if(UI.canVideo&&G.state=='end'&&!G.m.out.draw)$('eV').hidden=$('eW').hidden=false}catch(e){}})();
UI.video=(w,h)=>{const c=UI.vc=document.createElement('canvas');c.width=w;c.height=h;UI.vx=c.getContext('2d');Rn.force=[w,h];document.body.classList.add('rec');$('end').hidden=true;$('rp').hidden=true;$('rec').hidden=false;UI.blob=null;
  const st=c.captureStream(30);let nd=null;if(Snd.ctx){nd=Snd.ctx.createMediaStreamDestination();Snd.out.connect(nd);for(const t of nd.stream.getAudioTracks())st.addTrack(t)}
  const ch=[],mr=UI.mr=new MediaRecorder(st,{mimeType:UI.mime,videoBitsPerSecond:7e6});mr.ondataavailable=e=>e.data.size&&ch.push(e.data);mr.onstop=()=>{if(nd)try{Snd.out.disconnect(nd)}catch(e){}Rn.force=null;document.body.classList.remove('rec');$('rec').hidden=true;$('end').hidden=false;$('rp').hidden=false;UI.blob=new Blob(ch,{type:UI.mime});const b=w<h?$('eV'):$('eW');b.textContent='保存する';b.dataset.s=1;b.setAttribute('aria-pressed','true');$('eI').textContent='動画ができた。「保存する」を押すと端末に残せる';G.replay()};
  UI.vd=G.recSave?.fin?UI.lastDist:0;G.replay({video:1,d:16});UI.vframe(G.m);mr.start(500)};
UI.vframe=m=>{const x=UI.vx,c=UI.vc,w=c.width,h=c.height,u=Math.min(w,h)/720;x.drawImage(cv,0,0,w,h);const t=(s,X,Y,f,z,col)=>{x.font=f.replace('$',Math.round(z*u));x.textAlign='center';x.lineJoin='round';x.lineWidth=z*u*.16;x.strokeStyle='#1b0d12';x.strokeText(s,X,Y);x.fillStyle=col;x.fillText(s,X,Y)};
  if(m.bodies[0]){t('Flight Distance',w/2,h*.075+20*u,'400 $px "Pirata One",serif',44,'#fff');t((m.dist||0).toFixed(1)+' m',w/2,h*.075+140*u,'400 $px Anton,Impact,sans-serif',118,m.dist>100?'#ffcd45':'#fff')}t('Joust King 3D',w/2,h-34*u,'400 $px "Pirata One",serif',46,'#fff');$('rec').lastElementChild.style.setProperty('--v',Math.min(100,G.rep.t*11)+'%')};
UI.vstop=()=>{G.rep.video=0;if(UI.mr&&UI.mr.state!='inactive')UI.mr.stop()};
UI.vbtn=async(b,w,h)=>{if(b.dataset.s&&UI.blob){try{await UI.dl.save({filename:'joust-king.'+(UI.mime.includes('mp4')?'mp4':'webm'),data:UI.blob});$('eI').textContent='保存した'}catch(e){$('eI').textContent=e&&e.code=='declined'?'保存をやめた':'この画面では保存できなかった。ブラウザ版で開くと保存できることがある'}return}for(const i of['eV','eW']){delete $(i).dataset.s;$(i).removeAttribute('aria-pressed')}$('eV').textContent='縦の動画';$('eW').textContent='横の動画';UI.video(w,h)};
// --- 操作 ---
const open=i=>{Snd.click();$(i).hidden=false};
$('bM').onclick=()=>{$('ml').innerHTML=MODES.map(m=>`<button data-m="${m.id}" aria-pressed="${m.id==UI.sv.mode}"><b>${m.n}</b><small>${m.d}</small><em>${UI.sv.rec[m.id]?UI.sv.rec[m.id]+m.u:'—'}</em></button>`).join('');open('modes')};
$('ml').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;UI.sv.mode=b.dataset.m;UI.save();UI.newRun();$('modes').hidden=true;UI.prepare();Snd.click()};
let tab=0;const levels=()=>{const s=UI.sv,h=done(0,4);for(const b of $('lt').children){b.setAttribute('aria-pressed',+b.dataset.t==tab);if(b.dataset.t=='1'){b.disabled=!h;b.textContent=h?'ハード':'ハード（5人撃破で解放）'}}
  $('ll').innerHTML=FOES.map((_,i)=>{const f=foeAt(i,tab),ok=canPlay(tab,i),c=s.clr[tab+'-'+i];return`<button data-i="${i}" ${ok?'':'disabled'} aria-pressed="${s.tier==tab&&s.lv==i}"><b>${i+1}　${ok?f.n:'？？？'}</b><small>${ok?f.v.toFixed(0)+'km/h。'+f.s.replace('ハード。',''):'前の騎士を倒すと挑める'}</small><em>${c==null?'—':c?c+'m':'撃破'}</em></button>`}).join('')};
$('bL').onclick=()=>{tab=UI.sv.tier;levels();open('levels')};$('lt').onclick=e=>{const b=e.target.closest('[data-t]');if(!b||b.disabled)return;tab=+b.dataset.t;levels();Snd.click()};
$('ll').onclick=e=>{const b=e.target.closest('[data-i]');if(!b||b.disabled)return;UI.sv.tier=tab;UI.sv.lv=+b.dataset.i;UI.save();$('levels').hidden=true;UI.prepare();Snd.click()};
$('bB').onclick=()=>{const s=UI.sv.ev,k=Object.keys(EVENTS);$('bc').textContent=k.filter(x=>s[x]).length+' / '+k.length;$('bl').innerHTML=k.map(x=>`<div class="${s[x]?'y':''}"><b>${s[x]?EVENTS[x][0]:'？？？'}</b><span>${EVENTS[x][1]}${s[x]?'<br>'+s[x]+'回':''}</span></div>`).join('');open('book')};
const opt=()=>{const p=(i,v)=>{for(const b of $(i).children)b.setAttribute('aria-pressed',b.dataset.v==String(v))};p('oS',UI.sv.mute?0:1);p('oQ',UI.sv.q);p('oK',UI.sv.shake)};
$('bO').onclick=()=>{opt();open('opt')};for(const b of document.querySelectorAll('[data-x]'))b.onclick=()=>{b.closest('.pn').hidden=true;Snd.click()};
$('oS').onclick=e=>{const v=e.target.dataset.v;if(v==null)return;UI.sv.mute=v=='0'?1:0;Snd.mute(!!UI.sv.mute);UI.save();opt()};$('oQ').onclick=e=>{const v=e.target.dataset.v;if(!v)return;UI.sv.q=Rn.q=v;Rn.dyn=1;UI.fix=1;UI.save();opt()};$('oK').onclick=e=>{const v=e.target.dataset.v;if(!v)return;UI.sv.shake=G.shakeK=+v;UI.save();opt()};
$('ls').onclick=e=>{const b=e.target.closest('[data-l]');if(!b||b.disabled)return;UI.sv.lance=b.dataset.l;UI.save();G.begin(UI.cfg());UI.set();Snd.click()};
$('kmh').oninput=e=>{UI.sv.kmh=+e.target.value;UI.set()};$('kmh').onchange=()=>{UI.save()};
$('eN').onclick=UI.next_;$('eH').onclick=()=>{UI.next_()};$('eV').onclick=()=>UI.vbtn($('eV'),720,1280);$('eW').onclick=()=>UI.vbtn($('eW'),1280,720);
G.pt={dx:0,dy:0};let pid=null,lx=0,ly=0;
const down=e=>{if(!$('modes').hidden||!$('levels').hidden||!$('book').hidden||!$('opt').hidden)return;const t=e.target;if(G.state=='home'&&(t==cv||t.id=='go'||t==document.body)){pid=e.pointerId;lx=e.clientX;ly=e.clientY;G.pt.dx=G.pt.dy=0;UI.go();e.preventDefault()}else if(G.state=='play'){pid=e.pointerId;lx=e.clientX;ly=e.clientY;G.hold=true}};
addEventListener('pointerdown',down,{passive:false});addEventListener('pointermove',e=>{if(e.pointerId!==pid||G.state!='play')return;G.pt.dx+=e.clientX-lx;G.pt.dy+=e.clientY-ly;lx=e.clientX;ly=e.clientY});
const upF=e=>{if(e.pointerId!==pid)return;pid=null;G.hold=false;if(G.state=='play'&&G.m.ph=='charge'&&G.m.d>90)UI.hint('押し直して、狙い続ける')};addEventListener('pointerup',upF);addEventListener('pointercancel',upF);
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>{if(!e.target.closest||!e.target.closest('.pn,.strip,input'))e.preventDefault()},{passive:false});
G.keys={};addEventListener('keydown',e=>{G.keys[e.key]=1;if(e.target.tagName=='INPUT'||!$('modes').hidden||!$('levels').hidden||!$('book').hidden||!$('opt').hidden)return;if(e.key.startsWith('Arrow')&&G.state=='play')e.preventDefault();if(e.key==' '&&!e.repeat){if(G.state=='home'&&(e.target==document.body||e.target.id=='go')){e.preventDefault();UI.go()}else if(G.state=='play'){e.preventDefault();G.hold=true}}});
addEventListener('keyup',e=>{delete G.keys[e.key];if(e.key==' '){if(G.state=='play')G.hold=false;if(e.target.id=='go')e.preventDefault()}});
addEventListener('blur',()=>{G.keys={}});document.addEventListener('visibilitychange',()=>{if(Snd.ctx)document.hidden?Snd.ctx.suspend():Snd.ctx.resume()});
// --- 起動 ---
if(!gl)$('err').hidden=false;else{
  Rn.q=UI.sv.q;G.shakeK=UI.sv.shake;Snd.on=!UI.sv.mute;G.init();UI.newRun();UI.prepare();
  let last=0,slow=0,cnt=0;const loop=t=>{requestAnimationFrame(loop);const raw=(t-last)/1000,dt=clamp(raw,.001,.05);last=t;if(window.__hold||document.hidden)return;G.frame(dt);
    if(!Rn.force&&raw<.3){slow+=raw;if(++cnt==50){const a=slow/50;if(a>1/38&&Rn.dyn>.55)Rn.dyn=Math.max(.55,Rn.dyn*.86);else if(a<1/57&&Rn.dyn<1)Rn.dyn=Math.min(1,Rn.dyn*1.05);slow=cnt=0}}};requestAnimationFrame(loop)}
