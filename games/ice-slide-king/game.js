(function(){
'use strict'
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s))
const state=s=>{$('game').dataset.state=s;mode=s}
const num=v=>Math.floor(v).toLocaleString('en-US'),vis=(id,on)=>$(id).hidden=!on
const read=(key,fallback)=>{try{return localStorage.getItem('ice-slide-king.'+key)??fallback}catch{return fallback}}
function save(key,val){try{localStorage.setItem('ice-slide-king.'+key,val)}catch{}}
let muted=read('muted','0')==='1',best=+read('best','0')||0,fastest=+read('time','0')||0
let mode='home',rink,s,sim=0,clock=0,before=0,then=0,raf=0,finish=0,points=0,held=0,lastCue='',nice=0,reach=0,slow=0,lastWind=0,toast,pressTime=0,pulse=0,ending='',phrase='',stamp=0
let historyFrames=[],replayTime=0,previousBest=0
const lake=new Image();lake.src='lake.webp'
const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches
for(let i=0;i<52;i++){
 const e=document.createElement('i'),r=1+Math.random()*4
 e.style.cssText='width:'+r+'px;height:'+r+'px;left:'+(Math.random()*112-5)+'%;opacity:'+(Math.random()*.71+.19)+';animation-duration:'+(5+Math.random()*9)+'s;animation-delay:'+(-Math.random()*14)+'s'
 $('snow').append(e)
}
function displayBest(){for(let b of all('.scoreBest'))b.textContent=num(best)}
displayBest()
let ac,mix,wind,noise,skid
function initAudio(){
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)()
   mix=ac.createGain();mix.connect(ac.destination);mix.gain.value=muted?0:.6
   const samples=ac.sampleRate*2,buf=ac.createBuffer(1,samples,ac.sampleRate),v=buf.getChannelData(0)
   for(let i=0;i<samples;i++)v[i]=Math.random()*2-1
   noise=ac.createBufferSource();noise.buffer=buf;noise.loop=true;wind=ac.createBiquadFilter()
   wind.type='bandpass';wind.frequency.value=520;wind.Q.value=.56
   skid=ac.createGain();skid.gain.value=0;noise.connect(wind);wind.connect(skid);skid.connect(mix);noise.start()
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{})
 }catch{}
}
function tone(hz,end,len,gain=.13,delay=0,kind='sine'){
 if(!ac||muted)return
 const start=ac.currentTime+delay,g=ac.createGain(),o=ac.createOscillator()
 o.type=kind;o.frequency.setValueAtTime(hz,start);o.frequency.exponentialRampToValueAtTime(end,start+len)
 g.gain.setValueAtTime(.001,start);g.gain.exponentialRampToValueAtTime(gain,start+.012)
 g.gain.exponentialRampToValueAtTime(.0001,start+len);o.connect(g);g.connect(mix);o.start(start);o.stop(start+len+.02)
}
function air(value,freq=750){
 if(!skid)return
 skid.gain.setTargetAtTime(value,ac.currentTime,.066)
 wind.frequency.setTargetAtTime(freq,ac.currentTime,.08)
}
function soundIcon(){
 $('sound').setAttribute('aria-pressed',String(!muted));$('sound').setAttribute('aria-label',muted?'音を出す':'音を消す')
 $('volume').setAttribute('href',muted?'#off':'#waves')
}
function speak(msg){
 clearTimeout(toast);$('toast').textContent=msg;vis('toast',true);toast=setTimeout(()=>vis('toast',false),1850)
}
soundIcon()
$('sound').onclick=()=>{muted=!muted;save('muted',muted?'1':'0');initAudio();soundIcon();if(mix)mix.gain.value=muted?0:.6;tone(580,875,.18)}
function dialog(id){
 vis('overlay',!!id)
 for(let k of ['howto','paused','result'])vis(k,k===id)
 $('landing').inert=!!id;$('arena').inert=!!id;$('toolbar').inert=!!id
 if(id)$(id).querySelector('button').focus({preventScroll:true})
}
function hideHelp(){dialog('');state('home');$('help').focus({preventScroll:true})}
$('help').onclick=()=>{state('help');dialog('howto')}
$('close').onclick=hideHelp
$('overlay').onclick=e=>{if(mode==='help'&&e.target===$('overlay'))hideHelp()}
const fingers=new Map(),keys=new Set()
function input(){
 let v=0
 for(const dir of fingers.values())v+=dir
 for(const key of keys)v+=key==='KeyA'||key==='ArrowLeft'?-1:1
 let old=held;held=Math.sign(v)
 if(held!==old&&held){pressTime=s.time+.088;pulse=held}
 if(held===0&&old===0)pulse=0
 $('left').classList.toggle('down',held<0);$('right').classList.toggle('down',held>0)
}
function clear(){keys.clear();fingers.clear();input();pulse=0;pressTime=0}
for(let k of all('[data-dir]')){
 k.addEventListener('pointerdown',e=>{
  if(mode!=='run'||e.button!==0)return
  e.preventDefault();k.setPointerCapture?.(e.pointerId);fingers.set(e.pointerId,+k.dataset.dir);input()
 })
 k.addEventListener('pointermove',e=>{
  if(fingers.has(e.pointerId)){let d=e.clientX<innerWidth*.5?-1:1;if(fingers.get(e.pointerId)!==d){fingers.set(e.pointerId,d);input()}}
 })
 for(let event of ['pointerup','pointercancel','lostpointercapture'])k.addEventListener(event,e=>{if(fingers.delete(e.pointerId))input()})
 k.addEventListener('click',e=>{if(e.detail===0&&mode==='run'){pulse=+k.dataset.dir;pressTime=s.time+.13}})
 k.addEventListener('contextmenu',e=>e.preventDefault())
}
const controls=['ArrowLeft','ArrowRight','KeyA','KeyD']
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.altKey||e.ctrlKey||e.target.tagName==='TEXTAREA')return
 const k=e.code
 if(mode==='run'&&controls.includes(k)){
  e.preventDefault();keys.add(k);input();return
 }
 if(e.repeat)return
 if(k==='Escape'||k==='KeyP'){
  if(mode==='run')pause();else if(mode==='pause')resume();else if(mode==='help')hideHelp();else if(mode==='result')home();else if(mode==='replay')stopReplay()
 }else if(k==='KeyR'&&(mode==='result'||mode==='pause'))start()
 else if((k==='Space'||k==='Enter')&&document.activeElement.tagName!=='BUTTON'){
  e.preventDefault()
  if(['home','help','result'].includes(mode))start()
  else if(mode==='pause')resume()
  else if(mode==='run')pause();else if(mode==='replay')stopReplay()
 }
})
window.addEventListener('keyup',e=>{if(keys.delete(e.code))input()})
window.addEventListener('blur',()=>{if(mode==='run')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='run')pause();air(0)}else then=performance.now()})
function shout(str){
 if($('shout').textContent===str)return
 $('shout').textContent=str;$('shout').classList.remove('pop')
 if(str){void $('shout').offsetWidth;$('shout').classList.add('pop')}
}
function cue(str,warn=false){
 if(lastCue!==str){$('cue').textContent=str;lastCue=str}
 $('cue').classList.toggle('warn',warn)
}
function freshFrame(){
 cancelAnimationFrame(raf);then=performance.now();raf=requestAnimationFrame(loop)
}
function start(){
 initAudio();clear();dialog('');state('run');document.activeElement.blur()
 vis('landing',false);vis('arena',true);vis('help',false);vis('pause',true);vis('steer',true);vis('toolbar',true);vis('toast',false)
 historyFrames=[];previousBest=best;beforeWarning=0;vis('stopReplay',false)
 s=new Slide(Math.random());clock=0;sim=0;finish=0;reach=0;nice=0;lastWind=0;before=0;stamp=0
 if(!rink)rink=new Rink($('world'),lake)
 shout('');cue('傾いたら、逆側を軽く押そう！')
 paint();freshFrame()
 tone(115,1170,.76,.15,0,'triangle');tone(360,610,.17,.16);tone(690,1030,.32,.17,.1)
}
function home(){
 cancelAnimationFrame(raf);air(0);clear();s=null;dialog('');state('home')
 vis('landing',true);vis('arena',false);vis('help',true);vis('toolbar',true);vis('pause',false);vis('toast',false)
}
function pause(){
 if(mode!=='run')return
 state('pause');clear();air(0);cancelAnimationFrame(raf);dialog('paused')
}
function resume(){
 if(mode!=='pause')return
 initAudio();dialog('');state('run');clear();document.activeElement.blur();freshFrame()
}
function finishRun(){
 const won=s.ended==='goal';state(won?'win':'fall');clear();vis('steer',false);vis('toolbar',false)
 points=Math.floor(s.d)
 const pb=points>best,record=won&&(!fastest||s.time<fastest)
 if(pb){best=points;save('best',best);displayBest()}
 if(record){fastest=s.time;save('time',fastest)}
 if(won){
  ending='出社成功！';phrase='部長「今日は全員、在宅だぞ」'
  shout('GOAL!');cue('1,000 m 完走！');air(0)
  for(const [i,hz] of [523,659,784,1046,1318,1568].entries())tone(hz,hz,.54,.19,i*.115,'triangle')
 }else{
  const jokes=[
    [0,'玄関前で転倒！','まだ家のWi-Fiが届いてる。'],
    [40,'大転倒！','出社より先に、尻が着地。'],
    [100,'書類、飛散！','企画書が、ひと足先に飛び立った。'],
    [230,'見事な尻もち！','部長「資料、空から届いたよ」'],
    [400,'大回転！','回ったのは、頭より先に体だった。'],
    [560,'氷上の大の字！','顔認証より先に、氷に顔を登録。'],
    [720,'惜しい！','会社まであと少し。メガネは山の向こう。'],
    [900,'あと一歩！','出勤したのは、カバンだけ。']
  ]
  let joke=jokes.filter(j=>points>=j[0]).at(-1);ending=joke[1];phrase=joke[2]
  if(points>=40&&points<230&&s.seed>.52)phrase='有給の申請書だけ、風に乗った。'
  cue('');shout('あっ…！');air(.23,1550)
  tone(880,115,.77,.23,0,'triangle');tone(180,44,.35,.4,.78);tone(390,82,.51,.18,.91,'triangle')
 }
 $('ending').textContent=ending;$('score').textContent=num(points);$('punch').textContent=phrase
 $('maxSpeed').textContent=won?'完走 '+s.time.toFixed(2)+' 秒':'最高 '+Math.round(s.top*3.6)+' km/h'
 $('result').dataset.best=pb||record?'true':'false'
 vis('copyText',false);vis('timeRecord',won)
 if(won)$('timeRecord').textContent='最速記録 '+fastest.toFixed(2)+' 秒'
}
function showResult(){
 air(0);state('result');dialog('result')
 if($('result').dataset.best==='true')tone(660,990,.36,.18)
}
function recordFrame(force=false){
 if(!force&&historyFrames.length&&clock-historyFrames.at(-1).time<.031)return
 historyFrames.push({time:clock,angle:s.angle,x:s.x,d:s.d,v:s.v,wind:s.wind,held})
 while(historyFrames.length>1&&(historyFrames.length>68||clock-historyFrames[0].time>2.25))historyFrames.shift()
}
function startReplay(){
 if(mode!=='result'||!historyFrames.length)return
 initAudio();dialog('');state('replay');vis('stopReplay',true)
 replayTime=historyFrames[0].time;shout('');cue('SLOW REPLAY');freshFrame()
}
function stopReplay(){
 if(mode!=='replay')return
 cancelAnimationFrame(raf);vis('stopReplay',false);shout('');cue('')
 air(0);state('result');dialog('result');paint()
}
$('replay').onclick=startReplay;$('stopReplay').onclick=stopReplay
function replayStep(dt){
 let last=historyFrames.at(-1)
 replayTime+=dt*(replayTime<last.time?.79:.58)
 const end=Math.max(0,replayTime-last.time),f=historyFrames.findIndex(k=>k.time>=replayTime)
 if(end>1.97){stopReplay();return}
 let p=f<0?last:historyFrames[Math.max(0,f-1)],q=f<0?last:historyFrames[f],v=(replayTime-p.time)/((q.time-p.time)||1)
 const snap={}
 for(let k of ['angle','x','d','v','wind'])snap[k]=p[k]+(q[k]-p[k])*v
 rink.draw(snap,replayTime,p.held,s.ended==='fall'?end:0,s.ended==='goal'?end:0,reduce)
 $('meters').textContent=num(snap.d);$('progressFill').style.transform='scaleX('+(snap.d/1000)+')'
 $('kmh').textContent=Math.round(snap.v*3.6*Math.exp(-end*2))
 air(end>.67?0:.09,530)
 raf=requestAnimationFrame(loop)
}
function paint(){
 if(!s)return
 rink.draw(s,clock,held,s.ended==='fall'?finish:0,s.ended==='goal'?finish:0,reduce)
 $('meters').textContent=num(s.d);$('progressFill').style.transform='scaleX('+(s.d/1000)+')'
 $('kmh').textContent=Math.round(s.v*3.6*Math.exp(-finish*2))
 $('pointer').style.left=(50+Math.min(1,Math.max(-1,s.angle))*49)+'%'
 if(s.ended)return
 let abs=Math.abs(s.angle),risk=abs>.69
 let tip=abs<.34?(s.perfect>.84?'加速中！':'バランス'):s.angle>0?'左を押そう':'右を押そう'
 $('tip').textContent=tip;$('tip').style.background=risk?'#d8250e':abs>.34?'#063d8e':'#052863ed'
 if(s.warn&&!lastWind){tone(540,740,.17,.15);tone(540,740,.17,.13,.15)}
 lastWind=s.warn
 if(s.saves>before){before=s.saves;nice=s.time+1.02;tone(890,1320,.24,.13)}
 const post=Math.floor(s.d/100)
 if(post>reach){reach=post;stamp=s.time+1.32;tone(587,587,.14,.14);tone(880,880,.27,.13,.092)}
 if(s.warn){cue((s.wind?'横風！ ':'まもなく横風 ')+(s.warn>0?'右へ ▶▶':'◀◀ 左へ'),true)}
 else if(s.time<2.5)cue('傾いたら、逆側を軽く押そう！')
 else if(previousBest>0&&previousBest<1000&&s.d>=previousBest+1&&s.d<previousBest+21)cue('自己ベスト突破！')
 else if(s.time<nice)cue('ナイス復帰！')
 else if(s.d>=974)cue('あと '+Math.ceil(1000-s.d)+' m！')
 else if(s.time<stamp)cue(reach===5?'あと500 m！':reach===9?'ラスト100 m！':reach*100+' m 通過！')
 else cue('')
 if(abs>.87&&s.time>2.5&&clock>beforeWarning){tone(260,155,.18,.08);beforeWarning=clock+.53}
 air(.033+s.v*.0031+Math.abs(s.wind)*.037+abs*.04,285+s.v*31+abs*560)
 $('speed').classList.toggle('boosted',s.perfect>.84)
}
let beforeWarning=0
function loop(now){
 const elapsed=Math.max(0,Math.min(.11,(now-then)/1000));then=now
 if(mode==='replay'){replayStep(elapsed);return}
 if(mode==='run'){
  sim+=elapsed
  while(sim>=1/120&&!s.ended){
   s.tick(1/120,held||(s.time<pressTime?pulse:0));sim-=1/120;clock+=1/120
  }
  recordFrame(!!s.ended)
  if(s.ended)finishRun()
 }else if(mode==='fall'||mode==='win'){
  clock+=elapsed;finish+=elapsed
  if(mode==='fall'){
   if(finish>.75&&finish<1.5){shout('ズテーン！');air(.11,495)}
   else if(finish>=1.5){shout('');air(0);cue(ending)}
  }else if(finish>1.33){shout('');cue('会社に到着！')}
  if(finish>(mode==='fall'?2.36:2.7)){showResult();return}
 }else return
 
 paint()
 if(elapsed>.031&&clock>.4)slow+=2;else slow=Math.max(0,slow-1)
 if(slow>18&&!rink.low){rink.low=true;rink.resize()}
 raf=requestAnimationFrame(loop)
}
for(let b of all('.retry'))b.onclick=start
for(let b of all('.back'))b.onclick=home
$('play').onclick=start;$('begin').onclick=start;$('pause').onclick=pause;$('resume').onclick=resume
window.addEventListener('resize',()=>{if(rink){rink.resize();if(s)paint()}})
$('shareScore').onclick=async()=>{
 const msg='革靴で '+num(points)+' m 滑った！ '+(points===1000?s.time.toFixed(2)+'秒で完走！':phrase)+' #ICE_SLIDE_KING'
 try{
  if(navigator.share){await navigator.share({title:'ICE SLIDE KING',text:msg});return}
  await navigator.clipboard.writeText(msg);speak('記録をコピーしました')
 }catch(err){
  if(err.name==='AbortError')return
  vis('copyText',true);$('copyText').value=msg;$('copyText').focus();$('copyText').select()
 }
}
})()
