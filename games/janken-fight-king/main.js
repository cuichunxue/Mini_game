// 進行・入力・カメラ・HUD・リプレイ（WORD FIGHT KING の描画エンジンを土台に、じゃんけん用に作り直したもの）
(()=>{'use strict';
const $=i=>document.getElementById(i),cv=$('cv'),snd=new Sound(),fx=new FX();
let G,world,town,GLY,meshes={},ready=false,mode='title',fi=0,foe='gonta',sim,bodies,brains,auto=false,time=0,last=0,scale=1,quality=2,slow=1,slowT=0,hold=0,shake=0,punch=0,pulse=[0,0,0],
  koT=0,koInfo=null,rec=[],recT=0,replay=null,shotCv=null,shotWant=0,paused=false,endT=0,cam=null,banT=0,koBreak=0,intro=0,roul=0,rollT=0;
const REC={wins:0,best:0,maxRally:0,maxFly:0,played:0,rv:0,st:[0,0,0,0,0],titles:[],help:true};try{Object.assign(REC,JSON.parse(localStorage.getItem('jfk1')||'{}'));if(REC.mute)snd.mute(true)}catch(e){}
if(!Array.isArray(REC.st)||REC.st.length!==5)REC.st=[0,0,0,0,0];
const save=()=>{try{localStorage.setItem('jfk1',JSON.stringify(REC))}catch(e){}},won=i=>REC.st[i]&1,open_=i=>!i||won(i-1),starN=()=>REC.st.reduce((a,v)=>a+(v&1)+(v>>1&1)+(v>>2&1),0);
const setMuteIcon=()=>$('mx').setAttribute('d',snd.on?'M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12':'M16 9l6 6M22 9l-6 6');
const setFoe=i=>{fi=i;foe=FOES[i].id};setFoe(FOES[REC.rv]&&open_(REC.rv)?REC.rv:0);
const look=k=>k==='you'?LOOKS.you:LOOKS[FOES.find(f=>f.id===k).look],mesh=k=>meshes[k]||(meshes[k]=buildHuman(G,look(k)));
const VK=['r','s','p','x'],rate=s=>s?clamp(FOES[fi].pitch/185,.66,1.28):1.02;

// ── 準備
const wait=()=>new Promise(r=>setTimeout(r,0));
async function boot(){
  try{G=new GL(cv)}catch(e){$('go').textContent='この端末は3D表示（WebGL2）に対応していません';return}
  G.shadows=true;G.eye=[0,3,13];resize();
  const step=async(t,f)=>{$('go').textContent=t;await wait();f()};
  await step('街をつくっています…',()=>{world=buildWorld(G);town=new Town(world,fx)});await step('巨大な手をこねています…',()=>{GLY=buildHands(G);humanProgs(G);icons()});
  await step('相手を呼んでいます…',()=>{mesh('you');mesh(foe)});
  ready=true;drawFoes();startDemo();last=performance.now();requestAnimationFrame(loop);
  for(const f of FOES)if(!meshes[f.id]){await new Promise(r=>setTimeout(r,250));mesh(f.id)}
}
// ボタンの絵は、3Dの手をそのまま撮って使う
function icons(){const g=G.g,N=256,w=cv.width,h=cv.height,sh=G.shadows;cv.width=cv.height=N;G.shadows=false;G.time=0;
  [0,1,2,3].forEach(s=>{const c=[[.80,.09,.07],[.04,.50,.19],[.07,.25,.80],[.55,.28,.03]][s];g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,N,N);g.clearColor(...c,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
    G.eye=[.1,.25,4.2];G.VP=M4.mul(M4.persp(.62,1,.1,20,0),M4.look(G.eye,[.1,.08,0]));const a=COL[s];drawHands(G,GLY,[[s,.02,s===2?-.03:.06,0,0,-.12,s===0?.06:.5,s===0?1.25:1.02,0,.06,0]],false);
    const o=document.createElement('canvas');o.width=o.height=N;o.getContext('2d').drawImage(cv,0,0);const u=`url(${o.toDataURL('image/webp',.92)})`;for(const e of document.querySelectorAll('.ic'+s))e.style.backgroundImage=u});
  g.clearColor(0,0,0,1);cv.width=w;cv.height=h;G.shadows=sh}
function newMatch(){
  town.reset();sim=new Sim();bodies=[new Body(0,'you'),new Body(1,foe)];fx.sh.length=fx.p.length=0;slow=1;slowT=0;hold=0;shake=0;koT=0;koInfo=null;koBreak=0;rec=[];replay=null;shotCv=null;endT=0;cam=null;intro=0;hudC={};$('vig').classList.remove('dgr','zn','ls');heat=0;supW=0;pops.length=0;$('ral').textContent='';
}
function startDemo(){newMatch();auto=true;const p={pref:[.34,.33,.33],ans:.97,dec:.03,react:[.25,.4],late:.5,wait:[.3,.6],chg:.6,morph:.2,tie:.1,see:0,tell:.4,sup:.5};brains=[new Brain(sim,0,p),new Brain(sim,1,{...p,fast:FOES[fi].fast})];sim.f[0].rage=60}
function startGame(){
  if(!ready)return;snd.init();mesh(foe);REC.rv=fi;save();
  mode='play';auto=false;newMatch();brains=[null,new Brain(sim,1,FOES[fi])];brains[1].next=1;
  $('title').classList.remove('on');$('res').classList.remove('on');$('hud').classList.add('on');$('pad').style.display='';$('pz').style.display='';$('foe').textContent=FOES[fi].nick;document.body.classList.add('playing');
  for(const i of [0,1])$('g'+i).style.transform='';snd.gong();snd.music(true);input.reset();intro=2.3;introS=0;banner(`${fi+1}人目 ${FOES[fi].nick}`,1.05,'「'+FOES[fi].say+'」');
}
let introS=0;
function toTitle(){mode='title';paused=false;document.body.classList.remove('playing');$('pau').classList.remove('on');$('res').classList.remove('on');$('hud').classList.remove('on');$('title').classList.add('on');$('pz').style.display='none';tip('');$('ban').textContent='';snd.music(false);drawFoes();startDemo()}
function drawFoes(){
  $('foes').innerHTML=FOES.map((f,i)=>`<button data-k="${i}" aria-pressed="${i===fi}" ${open_(i)?'':'disabled'}><b>${open_(i)?f.nick:'？'}</b><em>${[1,2,4].map(b=>REC.st[i]&b?'★':'☆').join('')}</em></button>`).join('');
  const f=FOES[fi];$('fd').innerHTML=`<b>${f.name}</b>　${f.type}<br>★ 勝つ　★ ラリー${f.ral}回　★ 神・後出し${f.god}回`;
  $('rec').textContent=REC.played?`★ ${starN()}/15　${REC.wins}勝　最長ラリー ${REC.maxRally}回　最高 ${REC.best.toLocaleString()}点`:'';$('go').textContent='勝負する';$('go').disabled=!ready;$('hp').setAttribute('aria-pressed',!!REC.help);$('hp').lastElementChild.textContent=REC.help?'あり':'なし'}
function banner(t,d,sub,col){const b=$('ban');b.classList.remove('go');b.textContent='';const s=document.createElement('span');s.textContent=t;if(col)s.style.color=col;if(sub){const m=document.createElement('small');m.textContent=sub;s.append(m)}b.append(s);void b.offsetWidth;b.classList.add('go');banT=d}
function tip(t){const e=$('tip');if(e.textContent!==t)e.textContent=t;e.style.display=t?'block':'none'}

// ── 入力：3つの手のボタン。押すと構え、離すと飛ぶ。相手の手が来ているときは押した瞬間に出る
const KEYS={KeyA:0,KeyS:1,KeyD:2,Digit1:0,Digit2:1,Digit3:2,ArrowLeft:0,ArrowDown:1,ArrowRight:2};
const input={p:{},
  reset(){this.p={};for(const b of document.querySelectorAll('.hb'))b.classList.remove('dn')},
  live(){return mode==='play'&&!paused&&!sim.over&&intro<=0},
  down(s,id){$('h'+s).classList.add('dn');this.p[id]=s;if(this.live()){snd.init();sim.press(0,s);buzz(8)}},
  up(id){const s=this.p[id];if(s===undefined)return;delete this.p[id];$('h'+s).classList.remove('dn');if(mode==='play'&&!paused&&!sim.over)sim.release(0,s)}};
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
for(const s of [0,1,2]){const b=$('h'+s);b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(_){}input.down(s,e.pointerId)});for(const t of ['pointerup','pointercancel'])b.addEventListener(t,e=>input.up(e.pointerId))}
// 必殺は、自分の手が飛んでいる間に押しても覚えておき、出せるようになったら撃つ
let supW=0,hbT=0;const sup=()=>{if(input.live()&&!sim.special(0)&&sim.f[0].rage>=100)supW=1.2};
$('sup').addEventListener('pointerdown',e=>{e.preventDefault();sup()});
addEventListener('contextmenu',e=>{if(!e.target.closest('#shot'))e.preventDefault()});
addEventListener('keydown',e=>{const c=e.code;if(mode==='play'){if(c in KEYS||c==='Space')e.preventDefault();if(e.repeat)return;if(c in KEYS)input.down(KEYS[c],c);else if(c==='Space'||c==='Enter')sup();else if(c==='Escape'||c==='KeyP')pause(!paused)}
  else if(!e.repeat&&(c==='Space'||c==='Enter')&&e.target===document.body){e.preventDefault();if(mode==='title')startGame();else if(mode==='result'&&!replay)$($('nx').style.display==='none'?'again':'nx').click()}});
addEventListener('keyup',e=>input.up(e.code));
function pause(v){if(mode!=='play'||sim.over)return;paused=v;$('pau').classList.toggle('on',v);snd.music(!v);if(v){sim.f[0].hold=-1;input.reset()}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
$('pz').onclick=()=>pause(true);$('resu').onclick=()=>pause(false);$('quit').onclick=toTitle;$('go').onclick=startGame;$('again').onclick=startGame;$('ch').onclick=toTitle;$('nx').onclick=()=>{setFoe(Math.min(4,fi+1));startGame()};
$('mu').onclick=()=>{snd.init();snd.mute(snd.on);REC.mute=!snd.on;save();setMuteIcon();$('mu').blur()};
$('hp').onclick=()=>{REC.help=!REC.help;save();drawFoes()};
$('foes').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled||!ready)return;setFoe(+b.dataset.k);mesh(foe);drawFoes();startDemo()};

// ── ゲームの出来事 → 見た目と音
const C3=[[1,.35,.2],[.3,1,.45],[.35,.62,1],[1,.8,.3]];
const lookKey=s=>s?foe:'you';
function mouthPos(s){const p=bodies[s].pts;if(!p)return[s?4.2:-4.2,2.05,0];const f=V.norm(V.sub(p.F,p.H));return[p.H[0]+f[0]*.27,p.H[1]-.2,p.H[2]+f[2]*.27]}
const say=(k,s,g=1)=>{if(!auto)snd.voice(k,s,rate(s),g)};
const big=p=>p>=36,wOf=h=>({k:sizeK(h),big:big(h.pow)||!!h.X});
let lastN=0;const pops=[];
function smash(h,x,f=1){const s=sizeOf(h),c=h.X?COL[3]:COL[h.s];for(let i=0;i<2;i++)fx.shatter([x,RULE.y,0],0,s*(i?.6:.9),GLY[h.X?3:h.s].pts,c,h.side?-1:1,f)}
function events(){
  const quiet=auto;
  for(const e of sim.ev){
    if(e.type==='fire'){const h=e.h,b=bodies[e.side],m=mouthPos(e.side),d=e.side?-1:1,w=wOf(h),c=C3[h.s];b.fire(w,w.big?.6:.28);b.point=1;say(VK[h.s],e.side,e.ans?.8:1);if(!quiet)snd.whoosh(e.side,h.X?1:clamp(h.pow/40,.1,1));
      fx.ring(V.add(m,[d*.6,0,.2]),c,.2,w.big?3:1.3,w.big?.4:.2);for(let i=0;i<(w.big?16:6)*fx.q;i++)fx.add({k:1,add:1,p:[...m],v:[d*(6+Math.random()*12),(Math.random()-.5)*6,(Math.random()-.5)*6],L:.16+Math.random()*.15,s:.025,c:[1,.96,.88],al:.6,st:.05});
      town.shout(e.side,w.k);if(w.big)shake=Math.max(shake,.24);if(h.X){pulse=[m[0],0,1.6];if(!quiet)banner('グチョパ砲！！',.9,e.side?'ぎりぎりで手を出せば半減':'どの手にも勝つ',e.side?'#ff6a55':'#ffc21a');slow=.22;slowT=.5;fx.ring([m[0],.2,0],[1,.85,.45],1,17,.8);fx.smoke([m[0],.2,.2],12,2.4);flash(.55,'#ffe9a8')}}
    else if(e.type==='charge'){const m=mouthPos(e.side);fx.ring([m[0],m[1]+.3,.4],C3[sim.f[e.side].hold]||[1,1,1],1.1,.4,.16);if(!quiet&&!e.side){snd.tickTock(e.n>2);buzz(10)}}
    else if(e.type==='hold'&&e.ch){const m=mouthPos(e.side);fx.ring([m[0],m[1]+.7,.4],C3[e.s],.3,1.3,.2)}
    else if(e.type==='win'){const p=[e.x,RULE.y,.35],s=sizeOf(e.h);smash(e.old,e.x,1.3);fx.star([p[0],p[1],-.9],e.g>1?[1,.82,.15]:[1,.95,.6],.9+s*.45,.15);fx.ring(p,e.g?[1,.82,.25]:C3[e.h.s],.4,2.4+s+e.g*1.8,.35);fx.sparks(p,14+e.g*14+Math.min(20,e.rally*2),e.g?[1,.8,.3]:[1,.9,.7],11+e.g*3,.04);
      hold=Math.min(.1,.035+e.h.pow*.0005);shake=Math.max(shake,.14+Math.min(.4,e.h.pow*.004)+e.g*.08);punch=Math.max(punch,.35+e.g*.3);if(e.h.pow>60)town.sway=Math.max(town.sway,.5);
      if(e.rally===RULE.gear[0]||e.rally===RULE.gear[1]||e.rally===RULE.gear[2]){const g=gear(e.rally);fx.ring([e.x,.15,.2],[1,.7,.25],.6,9+g*4,.6);shake=Math.max(shake,.3+.1*g);town.sway=Math.max(town.sway,.5*g);if(!quiet){snd.cheer(.5+.25*g);flash(.16+.08*g,'#ffb14a')}}
      if(!quiet){snd.back(e.rally,e.g,e.x);if(e.rally===RULE.gear[0]||e.rally===RULE.gear[1]||e.rally===RULE.gear[2])banner(['白熱！','限界突破！','神ラリー！！'][gear(e.rally)-1],.75,`${e.rally}回　威力 ${Math.round(e.h.pow)}`,'#ffc21a');else snd.crash(e.h.pow>45,e.x);if(e.g>1){slow=.3;slowT=.16;flash(.25,'#ffe9a8')}if(!e.side){buzz(e.g>1?[12,20,30]:16);if(gear(e.rally)>gear(e.rally-1));else if(e.g>1)banner('神・後出し！',.6,'威力 ×1.4','#ffc21a');else if(e.g)banner('後出し！',.45,'威力 ×1.2','#ffe08a')}else if(e.g>1)banner('後出しされた！',.5,'','#ff8d7d')}}
    else if(e.type==='broken'){smash(e.h,e.x,1.2);fx.star([e.x,RULE.y,-.6],[1,.4,.3],1.1,.13);shake=Math.max(shake,.25);if(!quiet){snd.crash(false,e.x);if(!e.side){buzz(30);banner(e.by.X?'砕かれた！':`${NAME[e.by.s]}に${NAME[e.h.s]}は負け！`,.7,'','#ff8d7d')}}}
    else if(e.type==='guardX'){if(!quiet)banner(e.side?'受け流された':'受け流した！',.6,'ダメージ半減','#a9d8ff');fx.ring([e.x,RULE.y,.4],[.5,.8,1],.4,4,.35);shake=.4}
    else if(e.type==='even'){fx.star([e.x,RULE.y,-.8],[1,.95,.7],3.4,.2);town.clash(e.x);shake=.7}
    else if(e.type==='morph'){fx.ring([sim.xOf(e.h),RULE.y,.5],[1,1,1],1.8,.3,.22);if(!quiet){say('chg',e.side,.8);if(e.side)banner('手が変わる！',.5,'','#ffe08a')}}
    else if(e.type==='morphed'){const x=sim.xOf(e.h);fx.star([x,RULE.y,-.5],C3[e.h.s],1.3,.14);fx.ring([x,RULE.y,.5],C3[e.h.s],.4,2.6,.25)}
    else if(e.type==='norage'){if(!quiet&&!e.side)banner('ゲージが足りない',.5,'変わり手は20必要','#cfd6ea')}
    else if(e.type==='numb'){if(!quiet&&!e.side)banner('手がしびれている！',.35,'','#cfd6ea')}
    else if(e.type==='aiko'){rollT=0;if(!quiet){banner('あいこで…',1.3,e.n?`${e.n+1}回目　威力 ${Math.round(sim.clash.pot*1.25)}`:'相手の手を見て、勝つ手を押せ');say('aiko',0,1);say('aiko',1,.55);snd.crash(true,e.x);buzz(20)}if(!e.n)town.clashStart(e.x);hold=.06;flash(.3,'#fff');shake=.45;punch=1;fx.star([e.x,RULE.y,-.8],[1,.95,.7],2.4,.16);fx.ring([e.x,RULE.y,.3],[1,1,1],.4,4,.4)}
    else if(e.type==='pick'){const m=mouthPos(e.side);if(!e.side)fx.ring([m[0],m[1]+1.2,.4],C3[e.s],.3,1.5,.2)}
    else if(e.type==='aikoEnd'){if(e.win<0){if(!quiet)banner('時間切れ',.6);}else{town.clash(e.x);const p=[e.x,RULE.y,.4];fx.star([p[0],p[1],-1.2],[1,.8,.3],3.8,.2);fx.star([p[0],p[1],-1.1],[1,1,1],2.2,.14);fx.ring(p,[1,.9,.7],.5,13,.7);flash(.55,'#fff');fx.sparks(p,46,[1,.75,.3],17,.06);fx.smoke([e.x,.3,0],14,2.4);shake=.8;slow=.2;slowT=.3;if(!quiet){say('sho',0);say('sho',1,.6);snd.crash(true,e.x);buzz(40);banner(e.win?(e.lose<0?'出し遅れ！':'読み負けた！'):'読み勝った！',.7,`${NAME[e.h.s]}${e.lose<0?'':'で'+NAME[e.lose]+'に勝ち'}`,e.win?'#ff8d7d':'#ffc21a')}}}
    else if(e.type==='hit'){const h=e.h,g={w:h.w};town.through(e.side,g,2.1);if(h.pow>70)town.through(e.side,{w:{k:'L'}},2);const b=bodies[e.side],q=b.pts.H;if(b.mode==='fight')b.hurt(Math.random()<.7?'face':'head',clamp(e.dmg/9,1.2,9),e.big);const p=[q[0]+(e.side?-.35:.35),2.05,.35];smash(h,e.x,1);
      fx.star(p,[1,.98,.9],clamp(.5+e.dmg*.014,.6,1.9),.15);fx.ring(p,C3[h.X?3:h.s],.4,2+e.dmg*.05,.3);fx.sparks(p,12+e.dmg*.4,[1,.8,.5],11);for(let i=0;i<6;i++)fx.add({k:0,add:0,p:[...p],v:[(e.side?1:-1)*Math.random()*5,2+Math.random()*3,(Math.random()-.5)*4],L:.4,s:.05,c:[.75,.9,1],g:14});
      if(!quiet){snd.hit(clamp(e.dmg/60,.2,1),e.side);if(e.big)snd.slam();if(e.side===0){buzz(e.big?45:22);$('vig').animate&&$('vig').animate([{boxShadow:'inset 0 0 80px 25px rgba(230,20,10,.6)'},{boxShadow:'inset 0 0 0 0 rgba(230,20,10,0)'}],260)}else if(e.dmg>=60&&!sim.over)banner(`${Math.round(e.dmg)} ダメージ！`,.7,'','#ffc21a')}
      shake=Math.max(shake,clamp(e.dmg*.008,.15,.75));hold=clamp(e.dmg*.0014,.03,.13);if(e.dmg>50){slow=.3;slowT=.25}}
    else if(e.type==='last'){lastN=0;pops.length=0;slow=1;slowT=0;flash(.5,'#fff');$('vig').classList.add('ls');town.sway=1;if(!quiet){banner('最後のじゃんけん',1.5,e.side?'勝てばとどめ、負ければ復活される':'勝てば復活、負ければ終わり','#ffc21a');$('ban').firstChild.style.fontSize='min(1.25em,10.5vw)';snd.music(false);snd.voice('last',-1,1);snd.slam();snd.roll(1.5);buzz([40,60,40])}}
    else if(e.type==='lastShow'){if(e.s>=0){const p=[2.1,3.1,.4];fx.ring(p,C3[e.s],.5,4,.3);shake=Math.max(shake,.3);if(!quiet){snd.voice(e.real?'pon':'ken',1,rate(1),1);if(e.real){snd.slam();banner('ぽん！',.6,`${NAME[e.s]}に勝つ手を出せ`,'#ffc21a')}}}else if(!quiet)banner('まだだ！',.35,'手が止まるまで待て','#ffe08a')}
    else if(e.type==='lastPick'){fx.ring([-2.1,3.1,.4],C3[e.s],.4,3.4,.25);if(!quiet){say(VK[e.s],0);buzz(15)}}
    else if(e.type==='lastTie'){town.clash(0);flash(.4,'#fff');shake=.6;if(!quiet){banner('あいこで…',.7,`${NAME[e.s]}どうし`);say('aiko',0);say('aiko',1,.6);snd.crash(true,0);snd.roll(.8)}}
    else if(e.type==='lastEnd'){$('vig').classList.remove('ls');flash(.6,e.win?'#ffb0a0':'#ffe9a8');shake=.8;town.clash(0);slow=.3;slowT=.35;const b=bodies[e.win];b.point=1;b.fire({k:'X',big:true},.6);fx.ring([0,2.4,.4],e.win?[1,.35,.25]:[1,.85,.35],.5,13,.7);fx.sparks([0,2.4,.4],40,[1,.8,.3],16,.05);
      if(!quiet){snd.crash(true,0);snd.music(true);const y=!e.win;snd.cheer(y?1:.6);banner(e.re?(y?'根性で復活！':'復活された！'):y?'とどめだ！':'読み負けた…',1,e.lose<0?'出し遅れ':`${NAME[e.h.s]}で${NAME[e.lose]}に勝ち`,y?'#ffc21a':'#ff8d7d');snd.voice(e.re?'rev':'fin',e.win,rate(e.win),1);buzz(y?[30,40,80]:60)}}
    else if(e.type==='rush'){pops.length=0;const m=mouthPos(1);fx.ring([m[0],m[1],.4],[1,.4,.25],.4,7,.5);shake=.4;flash(.3,'#ff6a55');bodies[1].fire({k:'X',big:true},.6);if(!quiet){banner(e.p.name,1.25,`${['勝つ手','同じ手','負ける手'][e.p.rule]}で${e.n}連続返せ`,'#ffc21a');snd.voice('rush',1,rate(1),1);snd.slam();snd.roll(1.1);buzz([20,40,20])}}
    else if(e.type==='rushOk'){const s=1.6;fx.shatter([e.x,RULE.y,0],0,1.5,GLY[e.old].pts,COL[e.old],1,1.2);pops.push({s:e.s,x:e.x-.5,t:0});fx.star([e.x,RULE.y,-.9],e.g?[1,.82,.15]:[1,.95,.6],1.5,.14);fx.ring([e.x,RULE.y,.35],C3[e.s],.4,3+e.i*.5,.3);hold=.03;shake=Math.max(shake,.22+.05*e.i);bodies[0].point=1;bodies[0].fire({k:'M',big:false},.2);if(!quiet){say(VK[e.s],0,.9);snd.back(e.i*2+1,e.g,e.x);snd.crash(false,e.x);buzz(18);if(e.i<e.n-1)banner(`${e.i+1}`,.3,'','#ffc21a')}}
    else if(e.type==='rushEnd'){if(e.ok){flash(.45,'#ffe9a8');slow=.3;slowT=.3;shake=.6;bodies[0].fire({k:'X',big:true},.6);if(!quiet){banner('完全攻略！',.9,'まとめて打ち返せ','#ffc21a');snd.voice('perf',0,1,1);snd.cheer(.9);buzz([20,30,50])}}else if(!quiet)banner(e.s<0?'間に合わない！':'その手じゃない！',.8,`${NAME[e.old]}には${NAME[e.need]}`,'#ff8d7d')}
    else if(e.type==='ko'||e.type==='timeup')finish(e);
  }
  sim.ev.length=0;
}
const flash=(a,c)=>{const v=$('fl');if(auto||!v.animate)return;v.style.background=c;v.animate([{opacity:a},{opacity:0}],{duration:260,easing:'ease-out'})};
function finish(e){
  const lo=1-e.win,b=bodies[lo],w=bodies[e.win],d=lo?1:-1;koT=1e-6;sim.f[0].hold=-1;tip('');$('ral').textContent='';
  if(e.type==='ko'){const k=wOf(e.h);town.ko(k.k==='S'?'M':k.k,b.pts.P[0]);const pw=1+Math.min(1,e.h.pow/110)*.45;b.startRag([d*1.6,8.6*pw,-12.5*pw],[-9,d*3,d*5]);koInfo={lo,start:[...b.pts.P],word:e.h.X?'グチョパ砲':NAME[e.h.s],s:e.h.X?3:e.h.s,rally:e.h.rally,pow:e.h.pow,fly:0};slow=.1;slowT=1.0;shake=.8;const p=[...b.pts.H];
    fx.star([p[0],p[1]-.1,-.9],[1,.93,.5],1.9,.16);fx.star([p[0],p[1]-.1,-.8],[1,1,1],1.25,.13);koBreak=.3;fx.ring([p[0],p[1],-.6],[1,.8,.4],.4,6,.5);fx.sparks(p,34,[1,.7,.3],15,.03);pulse=[p[0],p[2],2];shotWant=.66;if(!auto){snd.ko();buzz([60,40,90])}}
  else{b.mode='lose';w.mode='win';if(!auto)banner('時間切れ！',1.4,e.win===0?'判定勝ち':'判定負け');shotWant=.6}
  if(!auto){snd.music(false);$('pad').style.display='none';$('pz').style.display='none'}
}

// ── カメラ
const mix=(a,b,t)=>a+(b-a)*t;
function baseCam(){const as=cv.width/cv.height,po=as<1.05;const eye=po?[-9.4,4.3,10.2]:[-2.4,2.9,12.6],tg=po?[.7,1.7,-.3]:[.15,1.9,0],sh=po?.2:.17;
  let lo=.25,hi=1.6;for(let i=0;i<18;i++){const f=(lo+hi)/2,m=M4.mul(M4.persp(f,as,.1,200,sh),M4.look(eye,tg));let ok=true;for(const p of [[-5.15,.1,0],[-5.15,3,0],[5.15,.1,0],[5.15,3,0]]){const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15],X=(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w,Y=(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w;if(Math.abs(X)>(po?.93:.8)||Y>.66||Y<(po?-.3:-.7))ok=false}ok?hi=f:lo=f}
  return{eye,tg,f:hi,sh,po}}
let bc=null,heat=0;const gear=n=>n>=RULE.gear[2]?3:n>=RULE.gear[1]?2:n>=RULE.gear[0]?1:0;
function camera(dt){
  if(!bc)bc=baseCam();let eye=[...bc.eye],tg=[...bc.tg],f=bc.f,sh=bc.sh,sx=0,k=1-Math.exp(-dt*5);
  if(mode==='title'){const t=time*.13;if(bc.po){sh=.12}else{sh=-.05;sx=.52;eye[0]+=1.5+Math.sin(t)*1.1;f*=1.5}eye[1]+=Math.sin(t*1.3)*.3}
  const K=sim.clash||(sim.last&&{k:Math.min(1,sim.last.t/2.2),x:0})||(sim.rush&&{k:-.9,x:-.4});if(K){const q=K.k||0;tg=V.mix(tg,[K.x,2,0],.55+.2*q);eye=V.mix(eye,[K.x,2.3,eye[2]*.85],.18+.17*q);f*=cv.width>cv.height?.98-.1*q:.86-.14*q;if(cv.width>cv.height)tg[1]=3.15}
  else if(mode==='play'&&sim.hands.some(h=>h.X||h.pow>75)){f*=cv.width>cv.height?1.28:1.1;if(cv.width>cv.height)tg=V.add(tg,[0,1.35,0])}
  if(mode==='play'&&!K&&!sim.over){const g=gear(sim.rally),h=sim.hands.find(h=>h.rally>=4);heat+=((h?g/3:0)-heat)*(1-Math.exp(-dt*3));f*=1-.13*heat;if(h)tg=V.mix(tg,[sim.xOf(h)*.5,2,0],.55*heat)}
  if(mode==='play'&&intro>1.15){const p=bodies[1].pts;if(p){eye=[p.H[0]-2.3,1.75,p.H[2]+2.9];tg=[p.H[0]-.1,1.75,p.H[2]];f=.72;sh=cv.width>cv.height?0:.1;k=1}}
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
  const L=[],jit=a=>(Math.random()-.5)*a,c=sim.clash;
  for(const h of sim.hands){const d=h.side?-1:1,s=sizeOf(h)*(bc&&bc.po?1.28:1)*clamp(.35+h.u*3.2+(h.rally||h.aiko?.65:0),.3,1),x=sim.xOf(h),sp=h.X?1:0,mk=h.mt>0?1:0;
    L.push([h.X?3:h.s,x,RULE.y+(s-1.6)*.22+Math.sin(time*9+h.id)*.05,0,Math.sin(time*7+h.id)*.16,d*-.2,d*Math.sin(time*11+h.id)*.06,s*(1+mk*.14*Math.sin(time*50)),h.side,Math.min(1,h.flash*.6+mk*(.45+.45*Math.sin(time*60))),0,gear(h.rally)])}
  // あいこ：真ん中で同じ手が押し合う
  if(c){const q=c.k||0,s=1.35+Math.min(.8,c.pot/110)+.12*c.n;for(const i of [0,1])L.push([c.s,c.x+(i?1:-1)*s*(1.12-.05*Math.sin(time*40))+jit(.05+.08*q),RULE.y+.1+jit(.04+.08*q),0,0,i?.2:-.2,0,s,i,.14*q*Math.abs(Math.sin(time*22)),.15+q*.5]);
    for(const i of [0,1]){const b=bodies[i].pts.H,shown=i?(c.t>=c.end-(c.showT||.4)?c.show&&c.show[1]:-1):c.pick[0],kn=shown!=null&&shown>=0;if(!i&&!kn)continue;L.push([kn?shown:roul,b[0]+(i?-.25:.25),b[1]+1.25,.3,0,i?.25:-.25,0,kn?1.12+.08*Math.sin(time*20):.7,i,kn?.05:.4,0])}}
  // 最後のじゃんけん：2人の頭上で巨大な手が向き合う
  if(sim.last){const l=sim.last,v=sim.lastShow(),in_=clamp((l.t-(l.n?0:.5))/.4,0,1),j=.03+.05*Math.min(1,l.t/l.at),S=(bc&&bc.po?1.5:1.75)*in_;if(in_>0){const w=clamp(1-(l.t-l.at)/l.win,0,1);
    L.push([v>=0?v:roul,2.05+jit(j),3+jit(j)+(v<0?Math.abs(Math.sin(l.t*7.5))*.35:0),.2,0,-.22,0,S*(v>=0?1.15+.25*Math.max(0,1-(l.t-l.at)*6)*(l.t>=l.at?1:0):.92),1,v>=0?0:.35,0]);
    L.push([l.pick>=0?l.pick:roul,-2.05+jit(j),3+jit(j)+(l.pick<0?Math.abs(Math.sin(l.t*7.5))*.35:0),.2,0,.22,0,S*(l.pick>=0?1.15:.8),0,l.pick>=0?0:.55,0]);
    if(l.t>=l.at&&l.pick<0)fx.p.push({k:2,add:1,p:[2.05,3,.6],v:[0,0,0],t:0,L:.02,once:1,s:.9+w*2.6,c:w>.4?[1,.9,.4]:[1,.3,.2],al:1,hold:1})}}
  // 連続じゃんけん：列になって飛んでくる
  if(sim.rush){const r=sim.rush;for(let i=r.seq.length-1;i>=r.i;i--){const u=sim.rushU(i);if(u<-.02)continue;const x=RULE.reach*(1-2*u),hid=r.p.hide&&u<.42,s=(r.p.big?2.15:1.5)*(bc&&bc.po?1.15:1)*clamp(.4+u*5,.4,1)*(i===r.i?1.08:.92);L.push([hid?roul:r.seq[i],x,RULE.y+.1+Math.sin(time*10+i)*.06,-.05*(i-r.i),0,.2,Math.sin(time*12+i)*.05,s,1,hid?.75:0,0]);
    if(i===r.i)fx.p.push({k:2,add:1,p:[x,RULE.y,.6],v:[0,0,0],t:0,L:.02,once:1,s:s*1.25,c:u>=RULE.late?[1,.8,.2]:[1,1,1],al:.6,hold:1})}}
  for(const q of pops)L.push([q.s,q.x+q.t*3,RULE.y,.35,0,-.2,0,1.9*(1-q.t*2),0,Math.max(0,.6-q.t*4),0]);
  // 構え：頭の上に、次に出す手が見える
  for(const f of sim.f)if(f.hold>=0&&!sim.over){const n=sim.level(f),m=mouthPos(f.side),d=f.side?-1:1,s=.72+.3*n+Math.min(.1,f.holdT*.3);L.push([f.hold,m[0]+d*.15+jit(.02+n*.015),m[1]+1.15+n*.12,.25,0,d*-.25,Math.sin(time*(12+n*9))*.05,s,f.side,n>2?.2+.2*Math.sin(time*30):0,0])}
  fx.fill(GLY.shards,GLY.parts);town.fill(GLY.debris);
  return{L,T:town.snap(),H:bodies.map((b,i)=>{boneMats(b.pts,b.mats);return{k:lookKey(i),m:b.mats,f:b.face}})};
}
function drawScene(S){
  const g=G.g;G.time=time;
  if(G.shadows){g.bindFramebuffer(g.FRAMEBUFFER,G.shFB);g.viewport(0,0,G.SH,G.SH);g.clear(g.DEPTH_BUFFER_BIT);g.enable(g.POLYGON_OFFSET_FILL);g.polygonOffset(1.5,3);g.disable(g.CULL_FACE);
    world.draw(G.use('worldD',G.LVP),S.T);for(const h of S.H)drawHuman(G,meshes[h.k],look(h.k),h.m,h.f,'humanD',G.LVP);
    drawHands(G,GLY,S.L,true);
    g.disable(g.POLYGON_OFFSET_FILL);g.enable(g.CULL_FACE);g.bindFramebuffer(g.FRAMEBUFFER,null)}
  g.viewport(0,0,cv.width,cv.height);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT);
  let u=G.use('world');g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,world.tx);g.uniform1i(u.uT,0);g.uniform3fv(u.uPulse,pulse);world.draw(u,S.T,true);
  for(const h of S.H)drawHuman(G,meshes[h.k],look(h.k),h.m,h.f,'human');
  drawHands(G,GLY,S.L,false);
  if(GLY.shards.n||GLY.debris.n){g.disable(g.CULL_FACE);G.use('shard');G.drawInst(GLY.shards);G.drawInst(GLY.debris);g.enable(g.CULL_FACE)}
  g.depthFunc(g.LEQUAL);u=G.use('sky');g.uniformMatrix4fv(u.uIV,false,inv4(G.VP));G.draw(world.tri);g.depthFunc(g.LESS);
  if(GLY.parts.n){g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);g.disable(g.CULL_FACE);u=G.use('part');g.uniform3fv(u.uR,G.R);g.uniform3fv(u.uU,G.U);G.drawInst(GLY.parts);g.enable(g.CULL_FACE);g.depthMask(true);g.disable(g.BLEND)}
}
function record(S){rec.push({t:recT,L:S.L,T:S.T,d:GLY.debris.arr.slice(0,GLY.debris.n*13),H:S.H.map(h=>({k:h.k,m:h.m.slice(),f:{...h.f}})),s:GLY.shards.arr.slice(0,GLY.shards.n*13),p:GLY.parts.arr.slice(0,GLY.parts.n*14),P:koInfo?[...bodies[koInfo.lo].pts.P]:null});while(rec.length>2&&rec[0].t<recT-(koInfo?4.2:1.7))rec.shift()}

// ── 1コマ進める
function update(rdt){
  for(let i=fx.p.length;i--;)if(fx.p[i].once)fx.p.splice(i,1); // 1コマだけの印（スロー中に重ならないように）
  time+=rdt;if(slowT>0){slowT-=rdt;if(slowT<=0)slow=1}if(hold>0){hold-=rdt;rdt*=.05}pulse[2]*=Math.exp(-rdt*4);
  const dt=rdt*slow;recT+=dt;rollT-=rdt;if(rollT<0){rollT=.07;roul=(roul+1)%3}
  if(intro>0&&mode==='play'){intro-=rdt;if(introS===0&&intro<1.15){introS=1;banner('じゃん　けん',.75);snd.voice('jan',-1,1);}if(introS===1&&intro<=.12){introS=2;intro=0;banner('ぽん！',.5,'','#ffc21a');snd.voice('pon',-1,1);snd.slam();shake=.3}}
  const go=intro<=0||mode!=='play';
  if(go){const n=Math.max(1,Math.ceil(dt*120));for(let i=0;i<n;i++){const h=dt/n;if(!sim.over)for(const b of brains)b&&b.step(h);sim.step(h)}}
  if(supW>0){supW-=rdt;if(!input.live()||sim.special(0))supW=0}
  events();
  for(const q of pops)q.t+=dt;while(pops[0]&&pops[0].t>.22)pops.shift();
  // 危ない手が目の前に来ると、世界が一瞬ゆっくりになる（1つの手につき1回）
  if(mode==='play'&&!sim.over&&!sim.clash){const h=sim.foeHand(0);if(h&&!h.ans&&!h.X&&h.u>.6&&h.slo!==h.rally&&!sim.mine(0)&&(h.rally>=6||h.pow>=sim.f[0].hp)){h.slo=h.rally;slow=.42;slowT=.3;snd.heart(1)}}
  if(mode==='play'&&!sim.over&&(sim.last||sim.f[0].hp<RULE.hp*.2)){hbT-=rdt;if(hbT<0){hbT=sim.last?.42:.85;snd.heart(sim.last?1:.6)}}
  town.q=fx.q;town.step(dt,koInfo?bodies[koInfo.lo].pts.P[2]:null);if(town.quake){shake=Math.max(shake,town.quake);town.quake=0}
  for(const [b,x] of town.sound.splice(0).slice(0,3))if(!auto)snd.crash(!!b&&Math.random()<.6,x);
  sim.f.forEach((f,i)=>{const b=bodies[i];b.update(dt,{hp01:f.hp/RULE.hp,breath:100,exhausted:false,guard:0,stun:sim.over?0:f.stun*.8+(f.numb>.5?.2:0),charge:sim.over||f.hold<0?0:sim.level(f)/3+.08,rage:f.rage/100})});
  const c=sim.clash;if(c){const q=c.k||0;fx.sparks([c.x,RULE.y+(Math.random()-.5)*2.4,.3],2+q*6,[1,.8,.4],10+q*8);shake=Math.max(shake,.16+.2*q);if(Math.random()<.14)fx.ring([c.x,RULE.y,-1],[1,.8,.5],.3,3+q*4,.3);if(Math.random()<.4)fx.smoke([c.x,.2,0],1,1.3);town.sway=Math.max(town.sway,.25+.4*q);if(!auto&&!c.tk&&c.t>=c.end-.02){c.tk=1}}
  // スピードライン
  for(const h of sim.hands)if(h.u>.06&&!c){const d=h.side?-1:1,s=sizeOf(h),x=sim.xOf(h);for(let i=0;i<(h.pow>40?2:1);i++)if(Math.random()<dt*50*fx.q)fx.add({k:1,add:1,p:[x-d*s*(.5+Math.random()*.4),RULE.y+(Math.random()-.5)*s*.9,(Math.random()-.5)*.6],v:[d*2,0,0],ax:[d,0,0],len:.5+s*.8,L:.18,s:.03+s*.018,c:C3[h.X?3:h.s],al:.8});const gr=gear(h.rally);if(gr)for(let i=0;i<gr;i++)if(Math.random()<dt*55*fx.q)fx.add({k:0,add:0,p:[x-d*s*(.3+Math.random()*.7),RULE.y+(Math.random()-.5)*s*1.1,(Math.random()-.5)*.8],v:[-d*(1+Math.random()*2),1.5+Math.random()*2.5,0],L:.25+Math.random()*.25,s:.1+.05*gr,c:[1,.35+Math.random()*.4,.05],al:.95});if(h.pow>45&&Math.random()<dt*24)fx.smoke([x-d*s*.5,.15,0],1,1,[.8,.66,.55],.4)}
  // 自分へ来る手：輪が縮む。金色の間が「後出し」
  const e=sim.foeHand(0);let zone=0;if(mode==='play'&&!sim.over&&e&&!e.ans&&!c){const h=bodies[0].pts.H,u=e.u;zone=u>=RULE.god?2:u>=RULE.late?1:0;fx.p.push({k:2,add:1,p:[h[0]+.3,RULE.y,.5],v:[0,0,0],t:0,L:.02,once:1,s:.7+(1-u)*3.2,c:zone>1?[1,.95,.5]:zone?[1,.72,.12]:[1,1,1],al:zone?1:.4,hold:1})}
  if(mode==='play'&&!sim.over)for(const [u,cc,al] of [[RULE.late,[1,.6,.1],.5],[RULE.god,[1,.9,.35],.8]]){const x=RULE.reach-2*RULE.reach*u;for(let i=0;i<9;i++)fx.p.push({k:0,add:1,p:[x,.07,-1.6+i*.42],v:[0,0,0],t:0,L:.02,once:1,s:.13,c:cc,al:al*(zone?1:.55),hold:1})}
  if((zone>0)!==zoneOn){zoneOn=zone>0;$('vig').classList.toggle('zn',zoneOn)}
  fx.step(koT>0&&slow<1?Math.max(dt,rdt*.55):dt);
  if(koT>0){koT+=rdt;if(koBreak&&koT>koBreak){koBreak=0;sim.hands.length=0}const b=koInfo&&bodies[koInfo.lo];
    if(b){b.flash*=.86;const p=b.pts.P;koInfo.fly=Math.max(koInfo.fly,Math.hypot(p[0]-koInfo.start[0],p[2]-koInfo.start[2]));if(!b.landed&&p[1]>.6&&Math.random()<dt*30)fx.smoke([...p],1,.7,[.95,.9,.85],.45);
      for(const h of b.hits.splice(0)){if(time-(b.lh||0)>.09){b.lh=time;b.landed=true;fx.smoke([h[0],.15,h[1]],8,1.3);shake=Math.max(shake,Math.min(.5,h[2]*.045));if(!auto)snd.hit(.9,koInfo.lo)}}
      if(koT>1.05&&!koInfo.ban){koInfo.ban=1;if(!auto){banner('勝負あり！',1.7,'',koInfo.lo?'#ffc21a':'#ff6a55');$('ban').firstChild.style.fontSize='min(1.9em,15vw)';snd.slam();snd.voice('ko',-1,1)}bodies[1-koInfo.lo].mode='win'}}
    const done=koT>(koInfo?3.7:2.3);
    if(done&&auto&&koT>4.2){startDemo();return}
    if(done&&!auto&&mode==='play')result()}
  if(banT>0){banT-=rdt;if(banT<=0)$('ban').textContent=''}
}
let zoneOn=false,hudC={};const setS=(id,k,v)=>{if(hudC[id+k]!==v){hudC[id+k]=v;$(id).style[k]=v}};
function hud(){
  sim.f.forEach((f,i)=>{const h=f.hp/RULE.hp,p=Math.ceil(h*100);setS('b'+i,'transform',`scaleX(${h.toFixed(3)})`);setS('g'+i,'transform',`scaleX(${h.toFixed(3)})`);if(hudC['h'+i]!==p){hudC['h'+i]=p;$('hp'+i).textContent=p}
    const r=(f.rage/100).toFixed(2);if(hudC['r'+i]!==r){hudC['r'+i]=r;$('rg'+i).firstElementChild.style.transform=`scaleX(${r})`;if(!i){$('sup').firstElementChild.style.height=f.rage+'%';const y=f.rage>=100;if(y&&!hudC.rd)snd.ready();hudC.rd=y;$('sup').classList.toggle('rdy',y)}}});
  const f=sim.f[0],tm=Math.max(0,Math.ceil(RULE.time-sim.clk));if(hudC.t!==tm){hudC.t=tm;$('tm').textContent=tm;$('tm').classList.toggle('hot',tm<=10)}
  $('vig').classList.toggle('dgr',f.hp<RULE.hp*.22&&!sim.over);
  const e=sim.foeHand(0),c=sim.clash,top=sim.hands.find(h=>h.rally>0),n=c?0:top?top.rally:0,pw=top?Math.round(top.pow):0,lethal=!!top&&top.pow>=sim.f[1-top.side].hp,rk=n+'/'+pw+lethal;
  const ru=sim.rush,rr=ru?`${['勝つ手','同じ手','負ける手'][ru.p.rule]}で返せ<small>${ru.i} / ${ru.seq.length}</small>`:'';if(ru){if(hudC.rk!==rr){hudC.rk=rr;const r=$('ral');r.innerHTML=ru.t>1.1?rr:'';if(ru.t<=1.1)hudC.rk='';r.style.setProperty('--z',1.25)}}
  else if(hudC.rk!==rk){const up=(hudC.rn||0)!==n;hudC.rk=rk;hudC.rn=n;const r=$('ral');r.innerHTML=n?`<b>${n}</b>ラリー<small class="${lethal?'lt':''}">${lethal?(top.side?'食らえば終わり！':'決まればとどめ！'):'威力 '+pw}</small>`:'';r.style.setProperty('--z',Math.min(1.75,1+n*.07));r.dataset.g=gear(n);if(up&&n){r.classList.remove('go');void r.offsetWidth;r.classList.add('go')}}
  // 勝つ手のお手本：手助け「あり」のとき、最初の相手だけ
  let a=-1;if(REC.help&&!sim.over){if(sim.last){if(fi<2&&sim.last.t>=sim.last.at&&sim.last.pick<0)a=winOf(sim.last.s)}else if(sim.rush){const u=sim.rushU(sim.rush.i);if(fi<2&&u>.06)a=sim.need(sim.rush.seq[sim.rush.i])}else if(c){if(c.t>=c.end-(c.showT||.4)&&c.show&&c.show[1]>=0)a=winOf(c.show[1])}else if(e&&!e.X&&f.numb<=0&&!sim.mine(0)&&(fi===0||e.rally<2&&fi===1))a=winOf(e.mt>0?e.to:e.s)}
  if(hudC.a!==a){hudC.a=a;for(const s of [0,1,2])$('h'+s).classList.toggle('ans',s===a)}
  const nb=f.numb>.15&&!c&&!!e;if(hudC.nb!==nb){hudC.nb=nb;$('pad').classList.toggle('numb',nb)}
  const nr=f.hold>=0?sim.level(f):0;if(hudC.lv!==nr){hudC.lv=nr;$('pad').dataset.lv=nr}
  if(sim.last||sim.rush)tip('');else if(fi===0&&!won(0)&&!sim.over){const s=f.st,t=sim.t;let m='';if(c)m='相手の頭の上に手が見えたら、勝つ手を押す';else if(!s.win&&e&&!e.ans)m=`${NAME[e.s]}が来た。光る「${NAME[winOf(e.s)]}」で打ち返せ`;else if(s.win<4)m=s.win?'いいぞ。返すほど速く、強くなる':'手を押すと、自分からも飛ばせる';else if(!s.late&&t>10)m='輪が金色になるまで待つと、威力が上がる';else if(s.serve&&t>20&&t<32&&!hintDone.c)m='長押しで大きな手を溜められる';else if(f.rage>=100)m='必殺「グチョパ砲」が使える';tip(m)}else tip('');
}
const hintDone={};

// ── 結果
const TITLES={first:'じゃんけん王',god:'神の後出し',rally:'ラリー職人',perfect:'無傷の勝利',come:'大逆転',aiko:'あいこ制覇',one:'一撃必殺',rev:'根性復活',perf:'連続じゃんけん攻略',king:'最強の手'};
let resData=null;
function result(){
  mode='result';document.body.classList.remove('playing');const p=sim.f[0],c=sim.f[1],s=p.st,win=sim.over.win===0,ko=sim.over.ko,F=FOES[fi];
  if(!ko){bodies[sim.over.win].mode='win';bodies[1-sim.over.win].mode='lose'}
  const fly=koInfo?koInfo.fly:0,score=Math.round((s.win*60+s.late*60+s.god*140+s.rally*120+s.aikoWin*200+(s.rush||0)*600+(s.rev?800:0)+s.maxDmg*12+(win?3000+p.hp*8+Math.max(0,RULE.time-sim.over.t)*40:0))/10)*10,got=[];
  if(win){got.push('first');if(s.taken===0)got.push('perfect');if(p.minHp<=RULE.hp*.15)got.push('come');if(fi===4)got.push('king')}if(s.god>=6)got.push('god');if(s.rally>=10)got.push('rally');if(s.aikoWin>=3)got.push('aiko');if(s.maxDmg>=150)got.push('one');if(win&&s.rev)got.push('rev');if(s.rush)got.push('perf');
  const had=REC.st[fi],bit=(win?1:0)|(s.rally>=F.ral?2:0)|(s.god>=F.god?4:0),open=win&&!(had&1)&&fi<4,king=win&&!(had&1)&&fi===4;REC.st[fi]=had|bit;
  const fresh=got.filter(k=>!REC.titles.includes(k));REC.titles.push(...fresh);const nb=score>REC.best,nr=s.rally>REC.maxRally;REC.best=Math.max(REC.best,score);REC.maxRally=Math.max(REC.maxRally,s.rally);REC.maxFly=Math.max(REC.maxFly,win?fly:0);if(win)REC.wins++;REC.played++;if(win)REC.rv=Math.min(4,fi+(open?1:0));save();
  resData={win,ko,word:koInfo?koInfo.word:null,fly,score,yen:town.yen,rally:s.rally,max:s.maxDmg,wmax:(win?p:c).st.maxDmg,foe:F.nick};
  $('hud').classList.remove('on');$('ban').textContent='';tip('');const r=$('rt');r.textContent=win?`${F.nick}に勝利！`:`${F.nick}に敗北…`;r.style.color=win?'#ffc21a':'#ff8d7d';
  const lw=$('lw');lw.textContent='';if(koInfo){lw.append('決まり手 ');const b=document.createElement('b');b.textContent=koInfo.word;lw.append(b,koInfo.rally?`　${koInfo.rally}ラリーの末、威力 ${Math.round(koInfo.pow)}`:`　威力 ${Math.round(koInfo.pow)}`)}else lw.textContent=`残り体力 ${Math.ceil(p.hp/RULE.hp*100)} 対 ${Math.ceil(c.hp/RULE.hp*100)}`;if(!win){const m=document.createElement('span');m.className='yn';m.textContent=`相手の残り体力 ${Math.ceil(c.hp/RULE.hp*100)}%`;lw.append(m)}
  const go=[['勝つ',win?'':`あと${Math.ceil(c.hp/RULE.hp*100)}%`],[`ラリー${F.ral}回`,`${s.rally}回`],[`神・後出し${F.god}回`,`${s.god}回`]];$('stz').innerHTML=go.map(([t,v],i)=>{const has=REC.st[fi]>>i&1,now=bit>>i&1;return`<li class="${has?'has':''}"><b>${has?'★':'☆'}</b><span>${t}</span><em>${now&&!(had>>i&1)?'獲得！':has?'達成済み':v}</em></li>`}).join('');
  $('un').textContent=open?`次の相手「${FOES[fi+1].name}」が現れた`:king?'5人抜き達成！ じゃんけん王の誕生':'';$('un').style.display=$('un').textContent?'':'none';
  const kv=[[score.toLocaleString(),nb?'自己ベスト':'スコア'],[s.rally+'回',nr?'ラリー記録':'最長ラリー'],[s.maxDmg.toFixed(0),'最大の一撃']];$('kv').innerHTML=kv.map(([a,b])=>`<div>${b}<b>${a}</b></div>`).join('');
  $('tt').innerHTML=fresh.map(k=>`<span>称号「${TITLES[k]}」獲得</span>`).join('');const nx=won(fi)&&fi<4;$('nx').style.display=nx?'':'none';if(nx)$('nx').textContent=`次の相手 ${FOES[fi+1].nick}に挑む`;$('again').textContent=win?'もう一度勝負':`${F.nick}に再挑戦`;$('again').classList.toggle('sub2',nx);
  $('rp').style.display=koInfo?'':'none';$('vd').style.display=koInfo&&vid.ok?'':'none';$('res').classList.add('on');$('res').scrollTop=0;if(!auto&&win)setTimeout(()=>snd.voice(king?'win':'ko',-1,1,king?1:0),300);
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
    T('JANKEN FIGHT KING',H*.07,44,'#fff');if(r&&r.word){T(`決まり手 ${r.word}`,H-128*u,62,'#ffc21a');T(`最長ラリー ${r.rally}回　街の被害 ${yenText(r.yen)}`,H-58*u,36,'#fff')}},
  stop(){if(!this.on)return;this.on=false;try{this.r.stop()}catch(e){}},
  done(){if(this.cancel){this.cancel=false;return}const mp4=/mp4/.test(this.r.mimeType||this.type),b=new Blob(this.parts,{type:mp4?'video/mp4':'video/webm'});if(!b.size)return;const v=$('mv');if(v.src)URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(b);v.style.display='block';document.querySelector('#shot img').style.display='none';
    shareFile=new File([b],'janken-fight-king.'+(mp4?'mp4':'webm'),{type:b.type});$('shm').textContent='動画ができました';$('shot').style.display='grid';v.play().catch(()=>{})}};
let shareFile=null;
$('vd').onclick=()=>{if(!rec.length)return;$('rp').onclick();try{vid.start()}catch(e){vid.ok=false;$('vd').style.display='none'}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&vid.on){vid.cancel=true;vid.stop()}});
function grab(){const c=document.createElement('canvas');c.width=1200;c.height=630;const x=c.getContext('2d'),k=Math.max(1200/cv.width,630/cv.height);x.drawImage(cv,(1200-cv.width*k)/2,(630-cv.height*k)/2,cv.width*k,cv.height*k);shotCv=c}
let blobP=null;
$('im').onclick=async()=>{if(!shotCv)return;const c=document.createElement('canvas');c.width=1200;c.height=630;const x=c.getContext('2d'),r=resData,D='"Dela Gothic One",sans-serif';x.drawImage(shotCv,0,0);const g=x.createLinearGradient(0,630,0,250);g.addColorStop(0,'rgba(10,12,34,.92)');g.addColorStop(1,'rgba(10,12,34,0)');x.fillStyle=g;x.fillRect(0,0,1200,630);
  const T=(t,X,Y,s,f,al='left')=>{x.font=`${s}px ${D}`;x.textAlign=al;x.lineJoin='round';x.lineWidth=s*.2;x.strokeStyle='#0d1020';x.strokeText(t,X,Y);x.fillStyle=f;x.fillText(t,X,Y)};
  T('JANKEN FIGHT KING',36,64,38,'#fff');T(r.win?`${r.foe}に勝利！`:`${r.foe}に敗北…`,36,470,84,r.win?'#ffc21a':'#ff8d7d');T(r.word?`決まり手 ${r.word}`:'時間切れの判定',40,530,38,'#fff');T(`最長ラリー ${r.rally}回　最大ダメージ ${r.wmax.toFixed(0)}　街の被害 ${yenText(r.yen)}`,40,590,32,'#fff');
  document.querySelector('#shot img').src=c.toDataURL('image/png');blobP=new Promise(q=>c.toBlob(q,'image/png'));$('shm').textContent='画像を長押しすると保存できます';$('mv').style.display='none';document.querySelector('#shot img').style.display='';blobP.then(b=>{shareFile=new File([b],'janken-fight-king.png',{type:'image/png'})});$('shot').style.display='grid'};
$('sx').onclick=()=>{$('shot').style.display='none';$('mv').pause()};
const PORTAL='https://cuichunxue.github.io/Mini_game/#/play/janken-fight-king',shareText=()=>{const r=resData;return `JANKEN FIGHT KING ${r.foe}に${r.win?'勝利！':'敗北…'}${r.word?` 決まり手は${r.word}。`:' '}最長ラリー ${r.rally}回 ★${starN()}/15\n${PORTAL}\n#MiniGame`};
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
  if(!paused)update(rdt);if(mode==='play'){hud();if(!paused)snd.tick(Math.min(1,sim.t/RULE.time*.5+(sim.hands[0]?sim.hands[0].rally*.09:0)+(sim.rush?.5:0)))}
  camera(paused?0:rdt);const S=snapshot();drawScene(S);
  if(shotWant&&koT>shotWant){grab();shotWant=0}
  if(!auto&&!paused&&mode==='play')record(S);
}
function loop(now){if(ended)return;requestAnimationFrame(loop);const ms=now-last;last=now;if(G.g.isContextLost())return;frame(Math.min(ms/1000,.05));perf(ms)}
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ended=true;$('ban').textContent='画面を読み込み直してください'});
setMuteIcon();boot();
window.__jfk={cut(){cam=null},stop(){ended=true},go(){ended=false;requestAnimationFrame(loop)},run(sec,dt=1/60){const n=Math.round(sec/dt);const s=drawScene;for(let i=0;i<n;i++){if(!paused)update(dt)}},frame,get sim(){return sim},get mode(){return mode},start:startGame,get bodies(){return bodies},set foe(v){setFoe(v)},REC,get bc(){return bc},snap(){drawScene(snapshot())},input,cam(e,t,f){cam={eye:e,tg:t,f,sh:0,po:bc&&bc.po}},get ready(){return ready},
  shot(e,t,f){G.eye=e;const V0=M4.look(e,t);G.VP=M4.mul(M4.persp(f,cv.width/cv.height,.1,260,0),V0);G.R=[V0[0],V0[4],V0[8]];G.U=[V0[1],V0[5],V0[9]];drawScene(snapshot())},get scale(){return scale},get koT(){return koT},result};
})();
