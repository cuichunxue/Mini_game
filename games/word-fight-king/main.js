// 進行・入力・カメラ・HUD・リプレイ
(()=>{'use strict';
const $=i=>document.getElementById(i),cv=$('cv'),snd=new Sound(),fx=new FX();
let G,world,town,GLY,meshes={},ready=false,mode='title',foe='taka',sim,bodies,brains,auto=false,time=0,last=0,scale=1,quality=2,slow=1,slowT=0,hold=0,shake=0,punch=0,pulse=[0,0,0],
  koT=0,koInfo=null,rec=[],recT=0,replay=null,shotCv=null,shotWant=0,paused=false,endT=0,cam=null,lastFire=null,pgCool=0,hintT=0,banT=0,firstGame=true,threat=1,koBreak=0;
const REC={wins:0,best:0,bestTime:0,maxFly:0,maxYen:0,titles:[]};try{Object.assign(REC,JSON.parse(localStorage.getItem('wfk1')||'{}'));firstGame=!REC.played;if(REC.mute)snd.mute(true)}catch(e){}
const save=()=>{try{localStorage.setItem('wfk1',JSON.stringify(REC))}catch(e){}};
const setMuteIcon=()=>$('mx').setAttribute('d',snd.on?'M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12':'M16 9l6 6M22 9l-6 6');

// ── 準備
const wait=()=>new Promise(r=>setTimeout(r,0));
async function boot(){
  try{G=new GL(cv)}catch(e){$('go').textContent='この端末は3D表示（WebGL2）に対応していません';return}
  G.shadows=true;G.eye=[0,3,13];resize();
  const step=async(t,f)=>{$('go').textContent=t;await wait();f()};
  await step('街をつくっています…',()=>{world=buildWorld(G);town=new Town(world,fx)});await step('文字を彫っています…',()=>{GLY=buildGlyphs(G);humanProgs(G)});
  await step('人を呼んでいます…',()=>{meshes.you=buildHuman(G,LOOKS.you);meshes[foe]=buildHuman(G,LOOKS[foe])});
  ready=true;$('go').textContent='ケンカ開始';$('go').disabled=false;showRec();startDemo();last=performance.now();requestAnimationFrame(loop);
  for(const k in FOES)if(!meshes[k]){await new Promise(r=>setTimeout(r,250));meshes[k]=buildHuman(G,LOOKS[k])}
}
function newMatch(){
  town.reset();sim=new Sim();bodies=[new Body(0,'you'),new Body(1,foe)];fx.sh.length=fx.p.length=0;slow=1;slowT=0;hold=0;shake=0;koT=0;koInfo=null;koBreak=0;rec=[];replay=null;shotCv=null;endT=0;lastFire=null;cam=null;time0=time;face=null;openT=0;threat=1;$('vig').classList.remove('dgr');
}
let time0=0,face=null,openT=0;
function startDemo(){newMatch();auto=true;const p={react:[.25,.4],guard:.6,err:.2,rest:22,wait:[.3,.7],volley:[2,3],gap:.24,chargeP:.55,lv:['c','d','e','f'],sup:.3,mash:6,pg:.5};brains=[new Brain(sim,0,p),new Brain(sim,1,{...p,pg:.3})];sim.f[0].rage=50}
function startGame(){
  if(!ready)return;snd.init();if(!meshes[foe])meshes[foe]=buildHuman(G,LOOKS[foe]);
  mode='play';auto=false;newMatch();brains=[null,new Brain(sim,1,FOES[foe])];
  $('title').classList.remove('on');$('res').classList.remove('on');$('hud').classList.add('on');$('pad').style.display='';$('pz').style.display='';$('foe').textContent=FOES[foe].name;
  for(const i of [0,1])$('g'+i).style.transform='';snd.gong();snd.music(true);banner('ケンカ開始！',.7,FOES[foe].type+'　'+FOES[foe].tip);hintT=0;input.reset();openT=.55;brains[1].next=1.6;
}
function toTitle(){mode='title';paused=false;$('pau').classList.remove('on');$('res').classList.remove('on');$('hud').classList.remove('on');$('title').classList.add('on');$('pz').style.display='none';$('tip').style.display='none';$('ban').textContent='';snd.music(false);showRec();startDemo()}
function showRec(){$('rec').textContent=REC.played?`通算${REC.wins}勝　最高スコア ${REC.best.toLocaleString()}　称号 ${REC.titles.length}/8${REC.maxFly?`　最長 ${REC.maxFly.toFixed(1)}m`:''}${REC.maxYen?`　最高被害 ${yenText(REC.maxYen)}`:''}`:'60秒1本勝負。相手の言葉は、自分の言葉で撃ち落とせます。'}
function banner(t,d,sub,col){const b=$('ban');b.classList.remove('go');b.textContent='';const s=document.createElement('span');s.textContent=t;if(col)s.style.color=col;if(sub){const m=document.createElement('small');m.textContent=sub;s.append(m)}b.append(s);void b.offsetWidth;b.classList.add('go');banT=d}
function tip(t){const e=$('tip');if(e.textContent!==t)e.textContent=t;e.style.display=t?'block':'none'}

// ── 入力
const input={keys:{},aim:0,sid:null,aid:null,
  reset(){this.aim=0;this.sid=this.aid=this.gid=null;this.g=false;$('grd').classList.remove('dn');this.keys={};$('knob').style.transform='';$('atk').classList.remove('dn')},
  setStick(y){const r=$('stick').getBoundingClientRect();this.aim=clamp(-(y-(r.top+r.height/2))/(r.height*.3),-1,1);if(Math.abs(this.aim)<.12)this.aim=0},
  live(){return mode==='play'&&!paused&&!sim.over},
  down(){if(this.live()){sim.press(0);buzz(8)}},up(){if(mode==='play'&&!paused)sim.release(0)},
  gOn(){this.g=true;$('grd').classList.add('dn')},gOff(){this.g=false;$('grd').classList.remove('dn');if(sim)sim.guardUp(0)}};
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
$('stick').addEventListener('pointerdown',e=>{e.preventDefault();input.sid=e.pointerId;try{$('stick').setPointerCapture(e.pointerId)}catch(_){}input.setStick(e.clientY)});
$('stick').addEventListener('pointermove',e=>{if(e.pointerId===input.sid)input.setStick(e.clientY)});
for(const t of ['pointerup','pointercancel'])$('stick').addEventListener(t,e=>{if(e.pointerId===input.sid){input.sid=null;input.aim=0}});
$('atk').addEventListener('pointerdown',e=>{e.preventDefault();input.aid=e.pointerId;try{$('atk').setPointerCapture(e.pointerId)}catch(_){}$('atk').classList.add('dn');input.down()});
for(const t of ['pointerup','pointercancel'])$('atk').addEventListener(t,e=>{if(e.pointerId===input.aid){input.aid=null;$('atk').classList.remove('dn');input.up()}});
$('grd').addEventListener('pointerdown',e=>{e.preventDefault();input.gid=e.pointerId;try{$('grd').setPointerCapture(e.pointerId)}catch(_){}input.gOn()});
for(const t of ['pointerup','pointercancel'])$('grd').addEventListener(t,e=>{if(e.pointerId===input.gid){input.gid=null;input.gOff()}});
$('sup').addEventListener('pointerdown',e=>{e.preventDefault();if(input.live())sim.special(0)});
addEventListener('contextmenu',e=>{if(!e.target.closest('#shot'))e.preventDefault()});
addEventListener('keydown',e=>{if(e.repeat){if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();return}const c=e.code;
  if(mode==='play'){if(c==='Space'){e.preventDefault();$('atk').classList.add('dn');input.down()}else if(c==='KeyC'||c.startsWith('Shift')){e.preventDefault();input.gOn()}else if(c==='KeyX'||c==='Enter'){e.preventDefault();if(input.live())sim.special(0)}else if(c==='Escape'||c==='KeyP')pause(!paused);else{if(c.startsWith('Arrow'))e.preventDefault();input.keys[c]=1}}
  else if(mode==='result'&&(c==='Space'||c==='Enter')&&e.target===document.body){e.preventDefault();startGame()}
  else if(mode==='title'&&(c==='Space'||c==='Enter')&&e.target===document.body){e.preventDefault();startGame()}});
addEventListener('keyup',e=>{input.keys[e.code]=0;if(e.code==='Space'){$('atk').classList.remove('dn');input.up()}if(e.code==='KeyC'||e.code.startsWith('Shift'))input.gOff()});
function pause(v){if(mode!=='play'||sim.over)return;paused=v;$('pau').classList.toggle('on',v);snd.music(!v);if(v){sim.f[0].press=false;sim.f[0].charge=null;input.gid=null;input.gOff()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
$('pz').onclick=()=>pause(true);$('resu').onclick=()=>pause(false);$('quit').onclick=toTitle;$('go').onclick=startGame;$('again').onclick=startGame;$('ch').onclick=toTitle;
$('mu').onclick=()=>{snd.init();snd.mute(snd.on);REC.mute=!snd.on;save();setMuteIcon();$('mu').blur()};
$('foes').innerHTML=Object.entries(FOES).map(([k,f],i)=>`<button data-k="${k}" aria-pressed="${k===foe}"><b>${f.nick}</b><span>${f.type}<br>${['やさしい','ふつう','強い'][i]}</span></button>`).join('');
$('foes').onclick=e=>{const b=e.target.closest('button');if(!b)return;foe=b.dataset.k;for(const x of $('foes').children)x.setAttribute('aria-pressed',x===b);if(ready){if(!meshes[foe])meshes[foe]=buildHuman(G,LOOKS[foe]);startDemo()}};

// ── ゲームの出来事 → 見た目と音
const PITCH={you:150,taka:205,gou:96,rei:135};
const colOf=g=>g.w.k==='X'?COL.gold:g.side?COL.red:COL.blue;
const lookKey=s=>s?foe:'you';
function mouthPos(s){const p=bodies[s].pts;if(!p)return[s?4.2:-4.2,2.05,0];const f=V.norm(V.sub(p.F,p.H));return[p.H[0]+f[0]*.27,p.H[1]-.2,p.H[2]+f[2]*.27]}
const letterYaw=()=>{const e=G.eye;return Math.atan2(e[0]*.9,Math.max(4,e[2]))*.62};
function events(){
  const quiet=auto;
  for(const e of sim.ev){
    if(e.type==='fire'){const w=e.g.w,b=bodies[e.side],m=mouthPos(e.side),d=e.side?-1:1;b.fire(w,w.big?.85:w.k==='M'?.4:.17);if(!quiet)snd.voice(e.side,e.key,PITCH[lookKey(e.side)],e.g.pw);
      const c=w.k==='X'?[1,.8,.3]:e.side?[1,.45,.35]:[.45,.7,1];fx.ring(V.add(m,[d*.4,0,.2]),c,.15,w.big?2.6:.7,w.big?.4:.18);
      for(let i=0;i<(w.big?16:4)*fx.q;i++)fx.add({k:1,add:1,p:[...m],v:[d*(6+Math.random()*12),(Math.random()-.5)*6,(Math.random()-.5)*6],L:.16+Math.random()*.15,s:.025,c:[1,.96,.88],al:.6,st:.05});
      town.shout(e.side,w.k);if(w.big){shake=Math.max(shake,w.k==='X'?.5:.24);fx.smoke([m[0]-d*.3,.15,0],7,1.1);if(w.k==='X'){pulse=[m[0],0,1.6];if(!quiet)banner('SUPER WORD!!',.9,e.side?'言葉を当て続けて砕け！':'',e.side?'#ff6a55':'#ffc21a');slow=.22;slowT=.55;fx.ring([m[0],.2,0],[1,.85,.45],1,17,.8);fx.ring([m[0],2.5,-.4],[1,.8,.3],.5,11,.6);fx.smoke([m[0],.2,.2],12,2.4);flash(.55,'#ffe9a8')}}
      if(e.side===0)lastFire=time}
    else if(e.type==='break'){const l=e.l,g=l.g;fx.shatter([l.x,l.y,0],letterYaw(),l.size*l.vis*(e.how==='ko'?.5:1),GLY[l.ch].pts,colOf(g),g.side?-1:1,e.how==='clash'?1.8:1);
      if(e.how==='ground'){fx.smoke([l.x,.2,0],3,.6);if(!quiet)snd.crash(false,l.x)}}
    else if(e.type==='cancel'){const p=[e.x,e.y,.25];fx.star(p,[1,.93,.45],.42+e.size*.35);fx.sparks(p,7,[1,.8,.35],10);fx.ring(p,[1,.95,.8],.2,1.1+e.size*.5,.22);if(!quiet)snd.crash(e.size>1.05&&Math.random()<.4,e.x);shake=Math.max(shake,.05+e.size*.05)}
    else if(e.type==='guard'){const p=[e.x+(e.side?-.35:.35),e.y,.45],c=e.side?[1,.62,.5]:[.5,.8,1];fx.ring(p,c,.25,1.25,.2);fx.sparks(p,4,c,7);if(!quiet){snd.hit(.12,e.side);if(e.first){const low=zoneOf(sim.f[e.side].aim);banner(low?'効かない！':'聞こえない！',.5,'',e.side?'#ffb3a6':'#a9d8ff');if(!e.side)buzz(8)}}}
    else if(e.type==='guardOn'){const m=mouthPos(e.side),low=zoneOf(sim.f[e.side].aim);fx.ring([m[0],low?1.3:2.15,.5],e.side?[1,.6,.5]:[.5,.8,1],.9,.45,.14)}
    else if(e.type==='gmiss'){if(!quiet&&!e.side)banner('ガードの高さが違う！',.7,sim.f[0].aim<RULE.lowAt?'頭に来た':'腹に来た','#ff8d7d')}
    else if(e.type==='gbreak'){const p=[...bodies[e.side].pts.H];fx.star([p[0],p[1]-.4,-.6],[1,.55,.2],1.9,.18);fx.ring([p[0],p[1]-.4,.4],[1,.7,.4],.4,4.5,.4);fx.sparks(p,26,[1,.7,.3],13);shake=Math.max(shake,.4);slow=.35;slowT=.3;if(!quiet){snd.crash(true,p[0]);buzz(40);banner('ガードが崩れた！',.8,e.side?'今がチャンス':'',e.side?'#ffc21a':'#ff6a55')}}
    else if(e.type==='stop'){const m=mouthPos(e.side);fx.smoke([m[0],m[1],.4],4,.5,[.95,.95,1],.5);if(!quiet)banner(e.side?'溜めを止めた！':'溜めを止められた',.6,'',e.side?'#ffc21a':'#ff8d7d')}
    else if(e.type==='pg'){const p=[e.x,e.y,.4],c=[1,.82,.25];fx.star([p[0],p[1],-.5],[1,.8,.15],1.05,.16);fx.star([p[0],p[1],-.4],[1,1,1],.6,.14);fx.ring(p,c,.3,3.4,.5);fx.ring(p,[1,1,1],.2,2,.35);fx.sparks(p,34,c,15,.045);fx.glow(p,c,2.6,.35);
      if(!quiet){snd.pg();slow=.3;slowT=.22;if(e.side===0){banner('ぴったり防御！',.8,'今すぐ叫べ！','#ffc21a');buzz([10,20,25])}else banner('見切られた！',.6,'','#ff8d7d')}}
    else if(e.type==='clash'){face=null;if(!quiet){banner('押し合い！',.95,firstGame?'':'連打で押し勝て');snd.crash(true,e.x)}town.clashStart(e.x);hold=.16;slow=.3;slowT=.3;flash(.35,'#fff');shake=.5;punch=1;fx.star([e.x,e.y,-.8],[1,.95,.7],2.2,.16);fx.ring([e.x,e.y,.3],[1,1,1],.4,4,.4)}
    else if(e.type==='push'){const c=sim.clash;if(c){fx.sparks([c.x,c.y+(Math.random()-.5)*1.6,.3],5,e.side?[1,.4,.3]:[.4,.65,1],11);shake=Math.max(shake,.12);if(!quiet)snd.hit(.1,e.side)}}
    else if(e.type==='clashEnd'){town.clash(e.x);const p=[e.x,e.y,.4];fx.star([p[0],p[1],-1.2],[1,.8,.3],4.2,.2);fx.star([p[0],p[1],-1.1],[1,1,1],2.4,.14);fx.ring(p,[1,.9,.7],.5,15,.7);fx.ring([e.x,.2,0],[1,.8,.5],.5,12,.6);flash(.6,'#fff');fx.sparks(p,50,[1,.75,.3],17,.06);fx.smoke([e.x,.3,0],16,2.6);shake=.85;slow=.16;slowT=.5;if(!quiet){snd.crash(true,e.x);buzz(40);banner(e.win===0?'押し勝った！':e.win===1?'押し負けた…':'相打ち！',.7)}}
    else if(e.type==='hit'){town.through(e.side,e.g,e.y);const b=bodies[e.side],m=V.add(b.pts.H,[0,e.y-2.2,.1]);if(b.mode==='fight')b.hurt(e.part,e.dmg,e.big);const p=[m[0]+(e.side?-.3:.3),e.part==='belly'?1.35:e.y,.35];
      const zoom=e.g.w.k==='X'&&!e.g.zoom&&!sim.over&&!sim.clash;if(zoom){e.g.zoom=1;const g=e.side?1:-1,S=b.s;face={s:e.side,t:.95};S.hy.x=g*.55;S.hy.v=0;S.hr.v=g*4;S.hp.x*=.3;S.hp.v=0;S.lean.v*=.3;S.sq.v=-9;S.eye.v=19;slow=.12;slowT=.85;fx.sh.length=0;fx.p=fx.p.filter(o=>o.k===3)}
      if(face&&face.s===e.side)fx.star([m[0],p[1],-1.3],[1,.85,.3],1.5,.2);else fx.star(p,[1,.98,.9],Math.min(.72,.3+e.dmg*.045+(e.big?.12:0)));fx.sparks(p,5+e.dmg*1.5,e.side?[.5,.7,1]:[1,.5,.4],8);if(!face)fx.shatter([e.x,e.y,0],0,e.l.size*(e.g.w.k==='X'?1.5:.7),GLY[e.l.ch].pts,colOf(e.g),e.side?.5:-.5,.8);
      for(let i=0;i<4;i++)fx.add({k:0,add:0,p:[...p],v:[(e.side?1:-1)*Math.random()*4,2+Math.random()*3,(Math.random()-.5)*4],L:.4,s:.05,c:[.75,.9,1],g:14});
      if(!quiet){snd.hit(clamp(e.dmg/8,0,1),e.side);if(e.side===0){buzz(e.big?35:14);$('vig').animate&&$('vig').animate([{boxShadow:'inset 0 0 80px 25px rgba(230,20,10,.6)'},{boxShadow:'inset 0 0 0 0 rgba(230,20,10,0)'}],220)}}
      shake=Math.max(shake,e.big?.32:.07);if(e.big&&e.dmg>3){hold=.045}}
    else if(e.type==='exhaust'){if(!quiet&&e.side===0){banner('息切れ！',.8,'撃つのを休め','#9fe9ff');snd.gasp()}}
    else if(e.type==='gasp'){if(!quiet&&e.side===0)snd.gasp()}
    else if(e.type==='ko'||e.type==='timeup')finish(e);
  }
  sim.ev.length=0;
}
const flash=(a,c)=>{const v=$('fl');if(auto||!v.animate)return;v.style.background=c;v.animate([{opacity:a},{opacity:0}],{duration:260,easing:'ease-out'})};
function finish(e){face=null;
  const lo=1-e.win,b=bodies[lo],w=bodies[e.win],d=lo?1:-1;koT=1e-6;sim.f[0].press=false;$('tip').style.display='none';
  if(e.type==='ko'){town.ko(e.g.w.k,b.pts.P[0]);const pw=1+Math.min(1,e.g.dealt/30)*.35;b.startRag([d*1.6,8.6*pw,-12.5*pw],[-9,d*3,d*5]);koInfo={lo,start:[...b.pts.P],word:e.g.w.text,big:e.g.w.big,fly:0};slow=.1;slowT=1.0;shake=.8;const p=[...b.pts.H];
    fx.star([p[0],p[1]-.1,-.9],[1,.93,.5],1.7,.16);fx.star([p[0],p[1]-.1,-.8],[1,1,1],1.15,.13);koBreak=.3;fx.ring([p[0],p[1],-.6],[1,.8,.4],.4,6,.5);fx.sparks(p,34,[1,.7,.3],15,.03);pulse=[p[0],p[2],2];shotWant=.66;if(!auto){snd.ko();buzz([60,40,90])}}
  else{b.mode='lose';w.mode='win';if(!auto)banner('時間切れ！',1.4,e.win===0?'判定勝ち':'判定負け');shotWant=.6}
  if(!auto){snd.music(false);$('pad').style.display='none';$('pz').style.display='none'}
}

// ── カメラ
const mix=(a,b,t)=>a+(b-a)*t;
function baseCam(){const as=cv.width/cv.height,po=as<1.05;const eye=po?[-9.4,4.3,10.2]:[-2.4,2.9,12.6],tg=po?[.7,1.7,-.3]:[.15,1.9,0],sh=po?.2:.17;
  let lo=.25,hi=1.6;for(let i=0;i<18;i++){const f=(lo+hi)/2,m=M4.mul(M4.persp(f,as,.1,200,sh),M4.look(eye,tg));let ok=true;for(const p of [[-5.15,.1,0],[-5.15,3,0],[5.15,.1,0],[5.15,3,0]]){const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15],X=(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w,Y=(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w;if(Math.abs(X)>(po?.93:.8)||Y>.66||Y<(po?-.3:-.7))ok=false}ok?hi=f:lo=f}
  return{eye,tg,f:hi,sh,po}}
let bc=null;
function camera(dt){
  if(!bc)bc=baseCam();let eye=[...bc.eye],tg=[...bc.tg],f=bc.f,sh=bc.sh,sx=0,k=1-Math.exp(-dt*5);
  if(mode==='title'){const t=time*.13;if(bc.po){sh=.12}else{sh=-.05;sx=.52;eye[0]+=1.5+Math.sin(t)*1.1;f*=1.5}eye[1]+=Math.sin(t*1.3)*.3}
  if(sim.clash){const q=sim.clash.k||0;tg=V.mix(tg,[sim.clash.x,2,0],.55+.2*q);eye=V.mix(eye,[sim.clash.x,2.1,eye[2]*.8],.18+.17*q);f*=cv.width>cv.height?.98-.1*q:.86-.14*q;if(cv.width>cv.height)tg[1]=3.15}
  else if(mode==='play'&&sim.groups.some(g=>g.w.k==='X')){f*=cv.width>cv.height?1.5:1.13;if(cv.width>cv.height)tg=V.add(tg,[0,1.35,0])}
  if(face&&!koInfo){const p=bodies[face.s].pts;face.t-=dt;if(p){const d=face.s?1:-1;eye=[p.H[0]-d*1.15,p.H[1]-.05,p.H[2]+2.3];tg=[p.H[0],p.H[1]-.03,p.H[2]];f=.56;sh=0;k=1-Math.exp(-dt*22)}if(face.t<=0)face=null}
  if(punch>0){f*=1-.08*punch;punch=Math.max(0,punch-dt*2.2)}
  if(koInfo&&mode!=='result'||replay&&koInfo){const p=(replay?replay.P:bodies[koInfo.lo].pts.P),d=koInfo.lo?1:-1;
    if(replay){eye=[p[0]*.35-d*5.5,2.6+p[1]*.25,p[2]+7.5];tg=[p[0],Math.max(1.3,p[1]+.3),p[2]];f=.72;sh=0;k=1-Math.exp(-dt*7)}
    else if(koT<1.05){const h=[p[0],Math.max(1.6,p[1]+.55),p[2]];eye=[p[0]-d*(2.7-koT*.4),2.0,3.9];tg=h;f=.66;sh=0;k=1-Math.exp(-dt*11)}
    else{eye=[p[0]*.4-d*3.2,3.2+p[1]*.3,p[2]+8.2];tg=[p[0],Math.max(1,p[1]),p[2]];f=.74;sh=0;k=1-Math.exp(-dt*6)}}
  else if(sim.over&&!koInfo&&mode!=='title'){const w=sim.over.win?5:-5;eye=[w*.35,2.3,6.5];tg=[w,1.8,0];f=.8;sh=0;k=1-Math.exp(-dt*3)}
  if(mode==='result'&&!replay){const L=koInfo&&!auto?bodies[koInfo.lo].pts.P:null,win=sim.over.win,b=bodies[win].pts;const as=cv.width/cv.height,wx=b?b.P[0]:0;eye=[wx+(win?-2.2:2.2)+Math.sin(time*.3)*.3,2.15,4.6];tg=[wx,1.75,0];f=.72;sh=0;if(as>1.05)sx=-.5;else sh=.46;k=1-Math.exp(-dt*4)}
  if(!cam||cam.po!==bc.po)cam={eye,tg,f,sh,sx,po:bc.po};else{cam.eye=V.mix(cam.eye,eye,k);cam.tg=V.mix(cam.tg,tg,k);cam.f=mix(cam.f,f,k);cam.sh=mix(cam.sh,sh,k);cam.sx=mix(cam.sx||0,sx,k)}
  shake=Math.max(0,shake-dt*1.6*(shake+.25));const s=shake*shake*.9+shake*.08,t=time*60;const o=[Math.sin(t*1.1)*s,Math.sin(t*1.37+2)*s,0];
  G.eye=V.add(cam.eye,o);const V0=M4.look(G.eye,V.add(cam.tg,V.mul(o,.4)));G.VP=M4.mul(M4.persp(cam.f,cv.width/cv.height,.1,260,cam.sh,cam.sx||0),V0);G.R=[V0[0],V0[4],V0[8]];G.U=[V0[1],V0[5],V0[9]];
}
function inv4(m){const a=m,o=new Float32Array(16),b=[];const s=(i,j)=>a[i]*a[j+1]-a[i+1]*a[j];
  const [a00,a01,a02,a03,a10,a11,a12,a13,a20,a21,a22,a23,a30,a31,a32,a33]=a,b0=a00*a11-a01*a10,b1=a00*a12-a02*a10,b2=a00*a13-a03*a10,b3=a01*a12-a02*a11,b4=a01*a13-a03*a11,b5=a02*a13-a03*a12,b6=a20*a31-a21*a30,b7=a20*a32-a22*a30,b8=a20*a33-a23*a30,b9=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32,d=1/(b0*b11-b1*b10+b2*b9+b3*b8-b4*b7+b5*b6);
  return new Float32Array([(a11*b11-a12*b10+a13*b9)*d,(a02*b10-a01*b11-a03*b9)*d,(a31*b5-a32*b4+a33*b3)*d,(a22*b4-a21*b5-a23*b3)*d,(a12*b8-a10*b11-a13*b7)*d,(a00*b11-a02*b8+a03*b7)*d,(a32*b2-a30*b5-a33*b1)*d,(a20*b5-a22*b2+a23*b1)*d,(a10*b10-a11*b8+a13*b6)*d,(a01*b8-a00*b10-a03*b6)*d,(a30*b4-a31*b2+a33*b0)*d,(a21*b2-a20*b4-a23*b0)*d,(a11*b7-a10*b9-a12*b6)*d,(a00*b9-a01*b7+a02*b6)*d,(a31*b1-a30*b3-a32*b0)*d,(a20*b3-a21*b1+a22*b0)*d])}

// ── 描画する状態を1コマにまとめる（リプレイも同じ形）
function snapshot(){
  const L=[],yaw=letterYaw();
  for(const l of sim.letters){if(l.s<0||face&&Math.abs(l.x-bodies[face.s].pts.H[0])<3.4)continue;const C=sim.clash,inC=C&&(l.g===C.a||l.g===C.b),q=inC?C.k||0:0;let s=l.size*l.vis,sh=inC?.03+.09*q:0,X=l.x,Y=l.y,Z=0,ck=1-l.hp/l.max;
    if(inC){ck=Math.max(ck,q*(.75-.45*(C.bias||0)*(l.g===C.a?1:-1)));s*=1+.1*q+.05*Math.sin(time*40)}
    if(l.g.w.k==='X'){ // 必殺は見た目だけビル級に巨大化（当たる位置とタイミングはそのまま）
      const gs=l.s+l.ld,e=clamp(gs/3.2,0,1),K=1+.95*e*e*(3-2*e),kb=mix(K,1,clamp((l.s/RULE.dist-.55)/.45,0,1)),d=l.side?-1:1,yb=Math.max(.12,l.y-l.oy-l.size*1.22);X=l.x-d*l.ld*(kb-1);Y=yb+(l.y-yb)*K;Z=-1.3*(K-1);s*=K}
    L.push([l.ch,X+(Math.random()-.5)*sh,Y+(Math.random()-.5)*sh,Z,Math.sin(l.ph+l.s*.9)*.1,yaw+l.spin*.12,Math.sin(l.ph*2+l.s*1.1)*.09,s,l.g.w.k==='X'?2:l.side,l.flash,ck])}
  for(const f of sim.f)if(f.charge&&!sim.over){const w=WORDS[f.charge],i=RULE.chargeSteps.findIndex(c=>c[1]===f.charge),d=f.side?-1:1,m=mouthPos(f.side),k=.42+.1*i,sz=w.size*k,x0=m[0]+d*(.45+w.rows[0].length*sz*.5);
    w.rows.forEach((r,ri)=>[...r].forEach((ch,ci,a)=>L.push([ch,x0+(ci-(a.length-1)/2)*sz*1.02+(Math.random()-.5)*.03,m[1]+(w.rows.length>1?(ri?-1:1)*sz*.55:0)+(Math.random()-.5)*.03,.3,0,yaw,Math.sin(time*30+ci)*.06,sz,f.side,.15+.15*Math.sin(time*25),0])))}
  fx.fill(GLY.shards,GLY.parts);town.fill(GLY.debris);
  return{L,T:town.snap(),H:bodies.map((b,i)=>{boneMats(b.pts,b.mats);return{k:lookKey(i),m:b.mats,f:b.face}})};
}
function drawScene(S){
  const g=G.g;G.time=time;
  if(G.shadows){g.bindFramebuffer(g.FRAMEBUFFER,G.shFB);g.viewport(0,0,G.SH,G.SH);g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.5,3);g.disable(g.CULL_FACE);
    world.draw(G.use('worldD',G.LVP),S.T);for(const h of S.H)drawHuman(G,meshes[h.k],LOOKS[h.k],h.m,h.f,'humanD',G.LVP);
    const u=G.use('glyphD',G.LVP);g.uniform1f(u.uInf,.02);for(const l of S.L){g.uniformMatrix4fv(u.uM,false,M4.trs([l[1],l[2],l[3]],l[4],l[5],l[6],l[7]));G.draw(GLY[l[0]])}
    g.disable(g.POLYGON_OFFSET_FILL);g.enable(g.CULL_FACE);g.bindFramebuffer(g.FRAMEBUFFER,null)}
  g.viewport(0,0,cv.width,cv.height);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT);
  let u=G.use('world');g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,world.tx);g.uniform1i(u.uT,0);g.uniform3fv(u.uPulse,pulse);world.draw(u,S.T,true);
  for(const h of S.H)drawHuman(G,meshes[h.k],LOOKS[h.k],h.m,h.f,'human');
  if(S.L.length){u=G.use('glyph');const C=[COL.blue,COL.red,COL.gold],Ms=S.L.map(l=>M4.trs([l[1],l[2],l[3]],l[4],l[5],l[6],l[7]));
    g.uniform1f(u.uInf,0);S.L.forEach((l,i)=>{const c=C[l[8]];g.uniform3fv(u.uA,c.a);g.uniform3fv(u.uBb,c.b);g.uniform1f(u.uGold,l[8]===2?1:0);g.uniform1f(u.uFlash,l[9]);g.uniform1f(u.uCrack,l[10]);g.uniformMatrix4fv(u.uM,false,Ms[i]);G.draw(GLY[l[0]])});
    g.cullFace(g.FRONT);g.uniform1f(u.uInf,.045);S.L.forEach((l,i)=>{g.uniform3fv(u.uOut,l[8]===2?[.35,.13,.0]:[1,1,1]);g.uniformMatrix4fv(u.uM,false,Ms[i]);G.draw(GLY[l[0]])});g.cullFace(g.BACK)}
  if(GLY.shards.n||GLY.debris.n){g.disable(g.CULL_FACE);G.use('shard');G.drawInst(GLY.shards);G.drawInst(GLY.debris);g.enable(g.CULL_FACE)}
  g.depthFunc(g.LEQUAL);u=G.use('sky');g.uniformMatrix4fv(u.uIV,false,inv4(G.VP));G.draw(world.tri);g.depthFunc(g.LESS);
  if(GLY.parts.n){g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);g.disable(g.CULL_FACE);u=G.use('part');g.uniform3fv(u.uR,G.R);g.uniform3fv(u.uU,G.U);G.drawInst(GLY.parts);g.enable(g.CULL_FACE);g.depthMask(true);g.disable(g.BLEND)}
}
function record(S){rec.push({t:recT,L:S.L,T:S.T,d:GLY.debris.arr.slice(0,GLY.debris.n*13),H:S.H.map(h=>({k:h.k,m:h.m.slice(),f:{...h.f}})),s:GLY.shards.arr.slice(0,GLY.shards.n*13),p:GLY.parts.arr.slice(0,GLY.parts.n*14),P:koInfo?[...bodies[koInfo.lo].pts.P]:null});while(rec.length>2&&rec[0].t<recT-(koInfo?4.2:1.7))rec.shift()}

// ── 1コマ進める
function update(rdt){
  time+=rdt;if(slowT>0){slowT-=rdt;if(slowT<=0)slow=1}if(hold>0){hold-=rdt;rdt*=.05}pgCool-=rdt;pulse[2]*=Math.exp(-rdt*4);
  const dt=rdt*slow;recT+=dt;
  if(mode==='play'&&!sim.over){const k=input.keys,ky=(k.ArrowUp||k.KeyW?1:0)-(k.ArrowDown||k.KeyS?1:0);const ta=input.sid!=null?input.aim:ky*.9;const f=sim.f[0];f.aim+=clamp(ta-f.aim,-dt*14,dt*14);if(input.g&&!f.guard&&openT<=0)sim.guardOn(0)}
  if(openT>0&&mode==='play'){openT-=dt;if(openT<=0)sim.opening()}
  const n=Math.max(1,Math.ceil(dt*120));for(let i=0;i<n;i++){const h=dt/n;if(!sim.over)for(const b of brains)b&&b.step(h);sim.step(h)}
  events();
  town.q=fx.q;town.step(dt,koInfo?bodies[koInfo.lo].pts.P[2]:null);if(town.quake){shake=Math.max(shake,town.quake);town.quake=0}
  for(const [b,x] of town.sound.splice(0).slice(0,3))if(!auto)snd.crash(!!b&&Math.random()<.6,x);
  sim.f.forEach((f,i)=>{const b=bodies[i];const ci=f.charge?RULE.chargeSteps.findIndex(c=>c[1]===f.charge)+1:0;b.update(face&&face.s===i?Math.max(dt,rdt*.38):dt,{hp01:f.hp/RULE.hp,breath:sim.over?100:f.breath,exhausted:f.exhausted&&!sim.over,guard:f.guard&&!sim.over?1+zoneOf(f.aim):0,stun:sim.over?0:f.stun,charge:sim.over?0:ci/4,rage:f.rage/100})});
  if(sim.clash){const c=sim.clash,q=c.k||0;fx.sparks([c.x,c.y+(Math.random()-.5)*2.4,.3],3+q*7,[1,.8,.4],10+q*8);shake=Math.max(shake,.2+.25*q);if(Math.random()<.14)fx.ring([c.x,c.y,-1],[1,.8,.5],.3,3+q*4,.3);if(Math.random()<.4)fx.smoke([c.x,.2,0],1,1.3);town.sway=Math.max(town.sway,.25+.5*q)}
  // 文字のスピードライン
  if(fx.q>.5||Math.random()<.5)for(const l of sim.letters)if(l.s>1&&l.g.mul>.5&&Math.random()<dt*22){const d=l.side?-1:1;fx.add({k:1,add:1,p:[l.x-d*l.size*.7,l.y+(Math.random()-.5)*l.size*.8,-.1],v:[d*2,0,0],ax:[d,0,0],len:.35+l.size*.7,L:.16,s:.025+l.size*.02,c:l.g.w.k==='X'?[1,.8,.35]:l.side?[1,.5,.42]:[.5,.72,1],al:.7})}
  // 着弾リング（寸前防御の合図）
  threat=1;if(!sim.over)for(const l of sim.letters)if(l.side===1&&l.s>0)threat=Math.min(threat,Math.max(0,sim.remain(l)));
  if(mode==='play'&&!sim.over&&bodies[0].pts){const h=bodies[0].pts.H;
    if(threat<.42){const go=threat<=RULE.just;fx.p.push({k:2,add:1,p:[h[0]+.25,h[1]-.02,.45],v:[0,0,0],t:0,L:.02,s:.42+threat*2.4,c:go?[1,.8,.2]:[1,1,1],al:go?1:.45,hold:1})}
    const f=sim.f[0],as=f.charge?(WORDS[f.charge].big?.42:.8):1,a=f.aim,arc=(a>0?a*2.1:a*1.05)*as,ty=a>0?mix(2.05,2.36,a):mix(2.05,1.3,-a);
    if(!sim.clash&&!f.guard)for(let i=1;i<20;i++){const u=(i+(time*2.2)%1)/20;fx.p.push({k:0,add:0,p:[-RULE.mouthX+u*RULE.dist,2.05*(1-u)+ty*u+4*arc*u*(1-u),.1],v:[0,0,0],t:0,L:.02,s:.075,c:[.85,.95,1],al:.85*(1-u*.35),hold:1})}}
  fx.step(koT>0&&slow<1?Math.max(dt,rdt*.55):dt);
  if(koT>0){koT+=rdt;if(koBreak&&koT>koBreak){koBreak=0;for(const l of sim.letters)if(l.s>0)sim.kill(l,'ko');sim.letters.length=0}const b=koInfo&&bodies[koInfo.lo];
    if(b){b.flash*=.86;const p=b.pts.P;koInfo.fly=Math.max(koInfo.fly,Math.hypot(p[0]-koInfo.start[0],p[2]-koInfo.start[2]));if(!b.landed&&p[1]>.6&&Math.random()<dt*30)fx.smoke([...p],1,.7,[.95,.9,.85],.45);
      for(const h of b.hits.splice(0)){if(time-(b.lh||0)>.09){b.lh=time;b.landed=true;fx.smoke([h[0],.15,h[1]],8,1.3);shake=Math.max(shake,Math.min(.5,h[2]*.045));if(!auto)snd.hit(.9,koInfo.lo)}}
      if(koT>1.05&&!koInfo.ban){koInfo.ban=1;if(!auto){banner('WORD KO!!',1.7,'',koInfo.lo?'#ffc21a':'#ff6a55');$('ban').firstChild.style.fontSize='min(1.9em,13vw)';snd.slam()}bodies[1-koInfo.lo].mode='win'}}
    const done=koT>(koInfo?3.7:2.3);
    if(done&&auto&&koT>4.2){startDemo();return}
    if(done&&!auto&&mode==='play')result()}
  // 画面表示
  if(banT>0){banT-=rdt;if(banT<=0)$('ban').textContent=''}
}
let hudC={};const setS=(id,k,v)=>{if(hudC[id+k]!==v){hudC[id+k]=v;$(id).style[k]=v}};
function hud(){
  sim.f.forEach((f,i)=>{const h=f.hp/RULE.hp,p=Math.ceil(h*100);setS('b'+i,'transform',`scaleX(${h.toFixed(3)})`);setS('g'+i,'transform',`scaleX(${h.toFixed(3)})`);if(hudC['h'+i]!==p){hudC['h'+i]=p;$('hp'+i).textContent=p}
    const b=$('br'+i),q=(f.breath/100).toFixed(2);if(hudC['q'+i]!==q){hudC['q'+i]=q;b.firstElementChild.style.transform=`scaleX(${q})`;b.classList.toggle('low',f.breath<21||f.exhausted)}
    const r=(f.rage/100).toFixed(2);if(hudC['r'+i]!==r){hudC['r'+i]=r;$('rg'+i).firstElementChild.style.transform=`scaleX(${r})`;if(!i){$('sup').firstElementChild.style.height=f.rage+'%';$('sup').classList.toggle('rdy',f.rage>=100);if(f.rage>=100)snd.ready()}}});
  const f=sim.f[0],tm=Math.ceil(RULE.time-sim.t);if(hudC.t!==tm){hudC.t=tm;$('tm').textContent=tm;$('tm').classList.toggle('hot',tm<=10)}
  if(hudC.yen!==town.yen){const n=Math.min(town.yen,Math.ceil((hudC.yen||0)+Math.max(1,(town.yen-(hudC.yen||0))*.12)));hudC.yen=town.yen<(hudC.yen||0)?town.yen:n;$('yen').textContent=hudC.yen?'街の被害 '+yenText(hudC.yen):''}
  const br=Math.round(f.breath);if(hudC.br!==br){hudC.br=br;$('ring').setAttribute('stroke-dasharray',br+' 100');$('ring').setAttribute('stroke',f.exhausted||br<21?'#ff7a3c':'#7fe7ff')}
  if(hudC.ex!==f.exhausted){hudC.ex=f.exhausted;$('atk').classList.toggle('out',f.exhausted)}
  const w=f.charge?WORDS[f.charge].text:'';if(hudC.w!==w){hudC.w=w;$('wd').textContent=w}
  if(hudC.ms!==!!sim.clash){hudC.ms=!!sim.clash;$('atk').classList.toggle('mash',hudC.ms);$('atk').firstElementChild.nextSibling.textContent=hudC.ms?'連打！':'叫ぶ'}
  const gt=f.stun>0?'崩れた':f.counter>0?'反撃！':zoneOf(f.aim)?'腹を守る':'頭を守る';if(hudC.gt!==gt){hudC.gt=gt;$('grd').lastElementChild.textContent=gt;$('atk').classList.toggle('ctr',f.counter>0)}
  setS('knob','transform',`translateY(${(-f.aim*($('stick').clientHeight*.27)).toFixed(0)}px)`);
  $('vig').classList.toggle('dgr',f.hp<RULE.hp*.2&&!sim.over);
  if(firstGame&&!sim.over){const s=f.st,t=sim.t;let m='';if(sim.clash)m='「叫ぶ」を連打して、押し返せ！';else if(t<2.2&&!s.shots)m='';else if(s.shots<2&&t<7)m='「叫ぶ」をタップ。相手の言葉も撃ち落とせる';else if(f.counter>0)m='いま「叫ぶ」を押すと、重い反撃！';else if(!s.gd&&!s.pg&&t>4)m=firstLow()?'下に来る！ レバーを下げて「ガード」':'相手の言葉は「ガード」長押しで防げる';else if(sim.f[1].charge)m='溜めている！ 連打で当てれば止まる';else if(sim.f[1].guard)m='守りを固めた。長押しの大きい言葉で崩せ';else if(!s.big&&!hintDone.b&&t>9)m='長押しで巨大文字を溜めて、離すと発射';else if(t>13&&!hintDone.a)m='レバーを下げて腹を狙うと、相手の息が減る';else if(f.exhausted||f.breath<22)m='息が苦しい。何もせず休むと回復';else if(t>20&&t<27)m='当たる直前にガードすると、反撃できる';if(s.big)hintDone.b=1;if(Math.abs(f.aim)>.5)hintDone.a=1;tip(m)}
}
const hintDone={},firstLow=()=>sim.letters.some(l=>l.side===1&&!l.dead&&l.g.low);

// ── 結果
const TITLES={first:'口喧嘩王',small:'一文字の達人',perfect:'完全防御王',come:'逆転王',crush:'破壊王',iron:'鉄壁の口',quiet:'沈黙の達人',town:'修繕費王'};
let resData=null;
function result(){
  mode='result';const p=sim.f[0],c=sim.f[1],s=p.st,win=sim.over.win===0,ko=sim.over.ko;
  if(!ko){bodies[sim.over.win].mode='win';bodies[1-sim.over.win].mode='lose'}
  const fly=koInfo?koInfo.fly:0,score=Math.round((s.hit*30+s.cancel*25+s.pg*200+s.maxCombo*20+(win?3000+p.hp*8+(RULE.time-sim.over.t)*40+fly*30:0))/10)*10,got=[];
  if(win){got.push('first');if(s.big===0&&p.kSmall/s.shots>=.85)got.push('small');if(s.taken===0)got.push('perfect');if(p.minHp<=RULE.hp*.1)got.push('come');if(koInfo&&koInfo.big)got.push('crush');if(s.shots<=25)got.push('quiet')}if(s.pg>=3)got.push('iron');if(town.yen>=12000)got.push('town');
  const fresh=got.filter(k=>!REC.titles.includes(k));REC.titles.push(...fresh);const nb=score>REC.best,nf=win&&fly>REC.maxFly,ny=town.yen>(REC.maxYen||0);REC.maxYen=Math.max(REC.maxYen||0,town.yen);REC.best=Math.max(REC.best,score);if(win){REC.wins++;if(ko)REC.bestTime=REC.bestTime?Math.min(REC.bestTime,sim.over.t):sim.over.t;REC.maxFly=Math.max(REC.maxFly,fly)}REC.played=1;firstGame=false;save();
  resData={win,ko,word:koInfo?koInfo.word:null,fly,score,yen:town.yen,max:s.maxDmg,wmax:(win?p:c).st.maxDmg,t:sim.over.t,foe:FOES[foe].name};
  $('hud').classList.remove('on');$('ban').textContent='';$('tip').style.display='none';const r=$('rt');r.textContent=win?(ko?'WORD KO!!':'判定勝ち！'):(ko?'言い負けた…':'判定負け…');r.style.color=win?'#ffc21a':'#ff8d7d';
  const lw=$('lw');lw.textContent='';if(koInfo){lw.append(win?'最後の一言 ':'とどめの一言 ');const b=document.createElement('b');b.textContent=`「${koInfo.word}」`;lw.append(b)}else lw.textContent=`残りHP ${Math.ceil(p.hp/RULE.hp*100)} 対 ${Math.ceil(c.hp/RULE.hp*100)}`;
  if(town.yen){const y=document.createElement('span');y.className='yn';y.textContent='街の被害額 '+yenText(town.yen)+(ny?'　新記録':'');lw.append(y)}
  const kv=[[score.toLocaleString(),nb?'自己ベスト':'スコア'],[koInfo?fly.toFixed(1)+'m':'なし',nf?'飛距離 新記録':'吹き飛び距離'],[s.maxDmg.toFixed(0),'最大ダメージ']];$('kv').innerHTML=kv.map(([a,b])=>`<div>${b}<b>${a}</b></div>`).join('');
  $('sts').innerHTML=[['発射した文字',s.letters],['砕いた文字',s.cancel],['当てた文字',s.hit],['ぴったり防御',s.pg],['ガード崩し',s.brk],[win&&ko?'勝利まで':'試合時間',sim.over.t.toFixed(1)+'秒']].map(([a,b])=>`<span>${a}<b>${b}</b></span>`).join('');
  $('tt').innerHTML=got.map(k=>`<span>${TITLES[k]}${fresh.includes(k)?'　獲得！':''}</span>`).join('');$('rp').style.display=koInfo?'':'none';$('vd').style.display=koInfo&&vid.ok?'':'none';$('ac').classList.toggle('four',!!koInfo&&vid.ok);$('res').classList.add('on');$('res').scrollTop=0;
}
$('rp').onclick=()=>{if(!rec.length)return;$('res').classList.remove('on');replay={t:rec[0].t,P:rec[rec.length-1].P||[0,1,0]};cam=null;banner('KO REPLAY',1.2)};
function stepReplay(rdt){time+=rdt;const ko=rec.find(r=>r.P),kt=ko?ko.t:0;replay.t+=rdt*(Math.abs(replay.t-kt)<.12?.18:.75);let i=rec.findIndex(r=>r.t>=replay.t);if(i<0){vid.stop();replay=null;cam=null;$('res').classList.add('on');$('ban').textContent='';return null}const r=rec[i];replay.P=r.P||(ko?ko.P:replay.P);GLY.shards.arr.set(r.s);GLY.shards.n=r.s.length/13;GLY.debris.arr.set(r.d);GLY.debris.n=r.d.length/13;GLY.parts.arr.set(r.p);GLY.parts.n=r.p.length/14;if(banT>0){banT-=rdt;if(banT<=0)$('ban').textContent=''}return r}
// KOリプレイを動画にして共有（音なし）
const vid={on:false,ok:!!(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream),
  start(){const po=cv.height>cv.width,c=this.c=document.createElement('canvas');c.width=po?720:1280;c.height=po?1280:720;this.x=c.getContext('2d');this.paint();
    const type=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));this.type=type||'';this.parts=[];
    this.r=new MediaRecorder(c.captureStream(30),{...(type?{mimeType:type}:{}),videoBitsPerSecond:6e6});this.r.ondataavailable=e=>{if(e.data.size)this.parts.push(e.data)};this.r.onstop=()=>this.done();this.r.start(500);this.on=true},
  paint(){const {x,c}=this,k=Math.max(c.width/cv.width,c.height/cv.height),D='"Dela Gothic One",sans-serif',W=c.width,H=c.height,u=Math.min(W,H)/720;x.drawImage(cv,(W-cv.width*k)/2,(H-cv.height*k)/2,cv.width*k,cv.height*k);
    const T=(t,Y,s,f)=>{x.font=`${s*u}px ${D}`;x.textAlign='center';x.lineJoin='round';x.lineWidth=s*u*.2;x.strokeStyle='#0d1020';x.strokeText(t,W/2,Y,W*.94);x.fillStyle=f;x.fillText(t,W/2,Y,W*.94)},r=resData;
    T('WORD FIGHT KING',H*.07,44,'#fff');if(r&&r.word){T(`「${r.word}」`,H-128*u,66,'#ffc21a');T(`吹き飛び ${r.fly.toFixed(1)}m　街の被害 ${yenText(r.yen)}`,H-58*u,38,'#fff')}},
  stop(){if(!this.on)return;this.on=false;try{this.r.stop()}catch(e){}},
  done(){if(this.cancel){this.cancel=false;return}const mp4=/mp4/.test(this.r.mimeType||this.type),b=new Blob(this.parts,{type:mp4?'video/mp4':'video/webm'});if(!b.size)return;const v=$('mv');if(v.src)URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(b);v.style.display='block';document.querySelector('#shot img').style.display='none';
    shareFile=new File([b],'word-fight-king.'+(mp4?'mp4':'webm'),{type:b.type});$('shm').textContent='動画ができました';$('shot').style.display='grid';v.play().catch(()=>{})}};
let shareFile=null;
$('vd').onclick=()=>{if(!rec.length)return;$('rp').onclick();try{vid.start()}catch(e){vid.ok=false;$('vd').style.display='none'}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&vid.on){vid.cancel=true;vid.stop()}});
function grab(){const c=document.createElement('canvas');c.width=1200;c.height=630;const x=c.getContext('2d'),k=Math.max(1200/cv.width,630/cv.height);x.drawImage(cv,(1200-cv.width*k)/2,(630-cv.height*k)/2,cv.width*k,cv.height*k);shotCv=c}
let blobP=null;
$('im').onclick=async()=>{if(!shotCv)return;const c=document.createElement('canvas');c.width=1200;c.height=630;const x=c.getContext('2d'),r=resData,D='"Dela Gothic One",sans-serif';x.drawImage(shotCv,0,0);const g=x.createLinearGradient(0,630,0,250);g.addColorStop(0,'rgba(10,12,34,.92)');g.addColorStop(1,'rgba(10,12,34,0)');x.fillStyle=g;x.fillRect(0,0,1200,630);
  const T=(t,X,Y,s,f,al='left')=>{x.font=`${s}px ${D}`;x.textAlign=al;x.lineJoin='round';x.lineWidth=s*.2;x.strokeStyle='#0d1020';x.strokeText(t,X,Y);x.fillStyle=f;x.fillText(t,X,Y)};
  T('WORD FIGHT KING',36,64,38,'#fff');T(r.win?(r.ko?'WORD KO!!':'判定勝ち！'):(r.ko?'言い負けた…':'判定負け…'),36,470,92,r.win?'#ffc21a':'#ff8d7d');T(r.word?`最後の一言「${r.word}」`:`${r.foe}と60秒の口喧嘩`,40,530,38,'#fff');T(`${r.ko?`吹き飛び ${r.fly.toFixed(1)}m　`:''}最大ダメージ ${r.wmax.toFixed(0)}　街の被害 ${yenText(r.yen)}`,40,590,32,'#fff');
  document.querySelector('#shot img').src=c.toDataURL('image/png');blobP=new Promise(q=>c.toBlob(q,'image/png'));$('shm').textContent='画像を長押しすると保存できます';$('mv').style.display='none';document.querySelector('#shot img').style.display='';blobP.then(b=>{shareFile=new File([b],'word-fight-king.png',{type:'image/png'})});$('shot').style.display='grid'};
$('sx').onclick=()=>{$('shot').style.display='none';$('mv').pause()};
const PORTAL='https://cuichunxue.github.io/Mini_game/#/play/word-fight-king',shareText=()=>{const r=resData;return `WORD FIGHT KING ${r.win?(r.ko?'WORD KO!!':'判定勝ち'):(r.ko?'言い負けた…':'判定負け…')}${r.word?` 最後の一言「${r.word}」`:''}${r.yen?` 街の被害額 ${yenText(r.yen)}`:''} スコア ${r.score.toLocaleString()}\n${PORTAL}`};
$('sv').onclick=async()=>{const f=shareFile;if(!f)return;
  if(navigator.canShare&&navigator.canShare({files:[f]}))try{await navigator.share({files:[f],text:shareText()});return}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(u),9e3);$('shm').textContent='保存しました'};
$('st').onclick=async()=>{const t=shareText();let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){const x=document.createElement('textarea');x.value=t;document.body.append(x);x.select();try{ok=document.execCommand('copy')}catch(_){}x.remove()}$('shm').textContent=ok?'文をコピーしました':t};

// ── ループと画質調整
function resize(){const d=Math.min(window.devicePixelRatio||1,quality>1?2:1.5)*scale;const w=Math.max(2,Math.round(innerWidth*d)),h=Math.max(2,Math.round(innerHeight*d));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}bc=null}
addEventListener('resize',()=>{if(G)resize()});
let acc=0,cnt=0,warm=0,capA=0,capN=0,capped=false;
// 画質を下げても速くならないときは、端末側が30コマに制限している（低電力モードなど）。画質を元に戻す
function perf(ms){warm++;if(capped||warm<40||document.hidden||ms>300)return;acc+=ms;cnt++;if(cnt<45)return;const a=acc/cnt;acc=cnt=0;
  if(capA&&a>30&&a<36&&a>capA*.93)capN++;else{capN=0;capA=0}
  if(capN>2){capped=true;scale=1;quality=2;fx.q=1;G.shadows=true;resize();return}
  if(a>21){if(!capA&&a>30&&a<36)capA=a;if(scale>.62)scale*=.82;else if(quality>0){quality--;if(quality===1)fx.q=.55;if(quality===0)G.shadows=false}resize()}}
let ended=false;
function frame(rdt){
  if(replay){const r=stepReplay(rdt);if(r){camera(rdt);drawScene(r);if(vid.on)vid.paint();return}}
  if(!paused)update(rdt);if(mode==='play'){hud();if(!paused)snd.tick(sim.t/60)}
  camera(paused?0:rdt);const S=snapshot();drawScene(S);
  if(shotWant&&koT>shotWant){grab();shotWant=0}
  if(!auto&&!paused&&mode==='play')record(S);
}
function loop(now){if(ended)return;requestAnimationFrame(loop);const ms=now-last;last=now;if(G.g.isContextLost())return;frame(Math.min(ms/1000,.05));perf(ms)}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ended=true;$('ban').textContent='画面を読み込み直してください'});
setMuteIcon();boot();
window.__wfk={stop(){ended=true},go(){ended=false;requestAnimationFrame(loop)},run(sec,dt=1/60){const n=Math.round(sec/dt);const s=drawScene;for(let i=0;i<n;i++){if(!paused)update(dt)}},frame,get sim(){return sim},get mode(){return mode},start:startGame,get bodies(){return bodies},set foe(v){foe=v},cam(e,t,f){cam={eye:e,tg:t,f,sh:0,po:bc&&bc.po}},get ready(){return ready},
  shot(e,t,f){G.eye=e;const V0=M4.look(e,t);G.VP=M4.mul(M4.persp(f,cv.width/cv.height,.1,260,0),V0);G.R=[V0[0],V0[4],V0[8]];G.U=[V0[1],V0[5],V0[9]];drawScene(snapshot())},get scale(){return scale},get koT(){return koT},result};
})();
