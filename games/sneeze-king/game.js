import {Game,H,init} from './physics.js'
import {View} from './view.js'
import {MiniMap} from './map.js'
import {names,cap} from './world.js'
import {initSound,sound,soundToggle,rush} from './audio.js'
const $=id=>document.getElementById(id),body=document.body
const {sin,cos,min,max,floor,round,abs}=Math
let view,game,map=new MiniMap($('map')),phase='ready',modal='',loaded=false,pressTime=0,hold=null,wait=0,misfire=false,power=0,previous=0,acc=0,clock=0,crashTime=-1,bannerEnd=0,glow=0
let padX=0,padY=0,stick=null,swipe=null,orbit={x:0,y:0},keys={},lastTick=0
let ctx=$('fx').getContext('2d'),particles=[],actor=document.querySelector('.actor')
let best={}
try{best=JSON.parse(localStorage.getItem('sneezeKing2'))||{}}catch{}
const dist=m=>m>=1000?[(m/1000).toFixed(2),' km']:[Math.floor(m).toLocaleString('en'),' m']
function record(){let [val,unit]=dist(best.dist||0);$('best').textContent=val;$('unit').textContent=unit}
record()
$('verb').textContent='長押しでためる'
const art=Array.from({length:18},(_,i)=>{let a=new Image();a.src='sprites/'+(i===17?'go':'h'+String(i).padStart(2,'0'))+'.webp';return a})
function face(i){const im=art[i];if(im.complete&&im.naturalWidth&&$('face').src!==im.src)$('face').src=im.src}
function change(p){phase=p;body.dataset.phase=p;body.classList.toggle('inflight',p==='play'||p==='result')}
function dialog(name=''){
 modal=name;$('veil').hidden=!name
 for(let id of ['stop','guide','result'])$(id).hidden=name!==id
 if(name){releaseSticks();rush(0)}
 previous=performance.now()
 if(phase==='play'){fpsCount=0;fpsStart=previous}
}
function releaseSticks(){
 keys={};stick=swipe=null;padX=padY=0;$('pad').firstElementChild.style.transform=''
}
function reset(){
 game?.reset();map.reset();change('ready');dialog();hold=null;wait=acc=glow=power=0;particles=[];releaseSticks();rush(0);face(0);actor.style.transform=''
 $('flash').style.opacity=0;$('verb').textContent='長押しでためる';$('burst').style.opacity=0;bannerEnd=0;orbit.x=orbit.y=0;record()
}
function popup(label,duration=.75){
 $('burst').textContent=label;$('burst').style.opacity=1;bannerEnd=clock+duration
}
function notify(event,mass){
 if(event==='crash'&&clock-crashTime<.082)return
 if(event==='crash')crashTime=clock
 sound(event)
 if(event==='boost'){popup('ハックション！',.54);glow=.36}
 if(event==='sonic'){popup('SONIC BOOM!!',1.05);glow=.63}
 if(event==='land')popup('ゴロゴロ〜！',1.21)
 if(event==='bounce')popup('BOING!',.42)
 if(event==='pierce'){popup('ドカーン！',.6);glow=Math.max(glow,.3)}
 if(event==='water')popup('SPLASH!',.7)
 if(event==='crash'||event==='pierce'||event==='bounce'||event==='water'||event==='sonic'){
  const water=event==='water',n=water?75:event==='crash'?20:event==='pierce'?26:34
  for(let j=0;j<n&&particles.length<175;j++){
   let a=Math.random()*6.283,s=70+Math.random()*470
   particles.push({x:innerWidth*.5,y:innerHeight*.62,u:cos(a)*s,v:sin(a)*s-118,r:3+Math.random()*12,t:.36+Math.random()*.32,color:water?['#d7ffff','#40cefd'][j%2]:event==='pierce'?['#fff','#c9ced4','#9aa3ad','#ffd613'][j%4]:['#fff','#ffd613','#ff6728','#52ddfc'][j%4]})
  }
 }
}
function input(){
 return [cap(padX+(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),-1,1),cap(padY+(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),-1,1)]
}
function begin(id){
 if(modal==='result'){reset();return}
 if(modal||phase==='fire')return
 initSound()
 if(phase==='play'){game.sneeze(...input());return}
 if(phase!=='ready')return
 change('charge');power=0;hold=id;pressTime=performance.now();lastTick=0;charge(pressTime);sound('charge')
}
function charge(now){
 const s=(now-pressTime)*.001
 power=cap(s<1.77?s*.95/1.77:.95+.05*(s-1.77)/.405,0,1)
 const pct=floor(power*100+.00001)
 if(pct>=95&&lastTick<95){sound('perfect');lastTick=95}
 else if(pct-lastTick>=10){sound('tick');lastTick=pct}
 $('fill').style.width=pct+'%';$('percent').textContent=pct+'%';$('needle').style.left='calc('+pct+'% - 3px)'
 $('level').textContent=pct>=95?'PERFECT!!':'くしゃみパワー'
 $('verb').textContent=pct>=95?'今だ！ 離して！':'離して発射！'
 actor.style.transform='translate(-50%,-50%) rotate('+(sin(81*s)*power*1.5)+'deg) scale('+(1+power*.038)+')'
 face(round(power*16));rush(0,power)
 if(s>=2.26)fire(true)
}
function end(id){
 if(hold!==id||phase!=='charge')return
 charge(performance.now());if(phase==='charge')fire(false)
}
function fire(wild){
 hold=null;misfire=wild;change('fire');wait=.30;face(17);$('verb').textContent='ハックション！';rush(0);sound('sneeze')
 if(wild){$('level').textContent='暴発！';$('verb').textContent='ハックション！'}
}
function launch(){
 change('play');acc=0;fpsCount=0;fpsStart=performance.now();game.launch(power,misfire);glow=.95
 popup(misfire?'暴発!!':power>=.95?'PERFECT!!':'ハックション！',1.05)
}
function finish(){
 change('result');rush(0);sound('end')
 let g=game,fresh=g.dist>(best.dist||0)
 for(let k of ['dist','peak','height','air','breaks','maxCombo','score'])best[k]=max(best[k]||0,g[k])
 try{localStorage.setItem('sneezeKing2',JSON.stringify(best))}catch{}
 $('grade').textContent=fresh?'NEW BEST!':'RESULT'
 $('final').textContent=dist(g.dist).join('')
 $('points').textContent=g.score.toLocaleString('en')+' POINT'
 $('stats').innerHTML=[['最高速度',round(g.peak)+' km/h'],['最高高度',round(g.height)+' m'],['滞空時間',g.air.toFixed(1)+' s'],['破壊数',g.breaks],['最大コンボ',g.maxCombo],['最長飛距離',dist(best.dist).join('')]].map(([a,b])=>'<div>'+a+'<strong>'+b+'</strong></div>').join('')
 dialog('result')
}
// 結果の共有。共有画面が無い端末では文をコピーする
$('share').onclick=async()=>{
 const text='SNEEZE KING くしゃみ王\nくしゃみで '+dist(game.dist).join('').trim()+' 飛んだ！ 最高 '+round(game.peak).toLocaleString('en')+' km/h、'+game.score.toLocaleString('en')+' POINT\nhttps://cuichunxue.github.io/Mini_game/#/play/sneeze-king'
 const say=m=>{$('share').textContent=m;setTimeout(()=>$('share').textContent='結果をシェア',1800)}
 if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text);say('文をコピーしました')}
 catch{const a=document.createElement('textarea');a.value=text;a.style.cssText='position:fixed;opacity:0;user-select:text;-webkit-user-select:text';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();say(ok?'文をコピーしました':'コピーできませんでした')}
}
$('help').onclick=()=>{if(phase==='ready')dialog('guide')}
$('sound').onclick=()=>{$('sound').classList.toggle('off',soundToggle())}
$('pause').onclick=()=>dialog('stop')
$('resume').onclick=$('close').onclick=()=>dialog()
for(let e of document.querySelectorAll('.reset'))e.onclick=reset
function padMove(e){
 let b=$('pad').getBoundingClientRect(),r=b.width*.39
 let x=e.clientX-b.left-b.width*.5,y=e.clientY-b.top-b.height*.5,len=max(r,Math.hypot(x,y))
 padX=x/len;padY=-y/len
 $('pad').firstElementChild.style.transform='translate('+padX*r+'px,'+(-padY*r)+'px)'
}
window.addEventListener('pointerdown',e=>{
 if(e.button!==0||modal)return
 let b=e.target.closest('button')
 if(b&&b.id!=='start'&&b.id!=='boost')return
 if(b||phase==='ready'){
  e.preventDefault();e.target.setPointerCapture(e.pointerId);begin(e.pointerId);return
 }
 if(phase!=='play')return
 e.target.setPointerCapture(e.pointerId)
 if(e.target.closest('#pad')){
  stick=e.pointerId;padMove(e)
 }else swipe={id:e.pointerId,x:e.clientX,y:e.clientY}
})
window.addEventListener('pointermove',e=>{
 if(stick===e.pointerId)padMove(e)
 if(swipe?.id===e.pointerId){orbit.x-=(e.clientX-swipe.x)*.008;orbit.y=cap(orbit.y-(e.clientY-swipe.y)*.006,-.78,.84);swipe.x=e.clientX;swipe.y=e.clientY}
})
for(let kind of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(kind,e=>{
 if(stick===e.pointerId){padX=padY=0;stick=null;$('pad').firstElementChild.style.transform=''}
 if(swipe?.id===e.pointerId)swipe=null
 if(hold===e.pointerId){if(kind==='pointercancel')reset();else end(e.pointerId)}
})
window.addEventListener('contextmenu',e=>e.preventDefault())
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 let k=e.code;keys[k]=true
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
 if(e.repeat)return
 if(k==='KeyR')reset()
 else if(k==='Escape'||k==='KeyP'){
  if(modal==='guide'||modal==='stop')dialog();else if(phase==='play')dialog('stop')
 }else if(k==='Space')begin('space')
})
window.addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='Space')end('space')})
function suspend(){releaseSticks();if(phase==='charge')reset();else if(phase==='play'&&!modal)dialog('stop')}
window.addEventListener('blur',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
function size(){
 let ratio=min(devicePixelRatio,1.55)
 ctx.canvas.width=innerWidth*ratio;ctx.canvas.height=innerHeight*ratio;ctx.setTransform(ratio,0,0,ratio,0,0)
 view?.resize()
}
window.addEventListener('resize',size);size()
function effects(dt){
 let c=ctx,w=innerWidth,h=innerHeight,r=min(w,h)
 c.clearRect(0,0,w,h)
 if(phase!=='play'){
  for(let i=0;i<23;i++){
   let x=((i*.307+clock*(.017+i%3*.007))%1)*w,y=(.13+(.376*i%1)*.86)*h+14*cos(i+clock*1.8)
   c.fillStyle=i%3?'#fffdebab':'#ffda53b8';c.beginPath();c.arc(x,y,1+i%3,0,6.29);c.fill()
  }
  if(phase==='charge'&&power>.13){
   let portrait=w/h<.9,cx=w*(portrait?.48:.70),cy=h*(portrait?.54:.46)
   for(let i=0;i<39;i++){
    let a=i*2.4,t=1-((clock*1.51+i*.41)%1)
    c.globalAlpha=power*sin(t*Math.PI);c.strokeStyle=i%3?'white':'#ffef1f';c.lineWidth=3
    c.beginPath();c.moveTo(cx+cos(a)*r*(.25+.32*t),cy+sin(a)*r*(.28+.33*t));c.lineTo(cx+cos(a)*r*(.27+.39*t),cy+sin(a)*r*(.3+.4*t));c.stroke()
   }
   c.globalAlpha=1
  }
  return
 }
 let speed=game.v.length(),st=cap((speed-45)/555+.45*game.zoom,0,1)
 c.save();c.translate(w*.5,h*.54)
 for(let i=0;i<65;i++){
  let a=i*2.4,t=(clock*(1.23+st*2)+.383*i)%1,d=.29+t*.43,l=.018+st*.18*(.19+i%5*.19)
  c.globalAlpha=st*(.28+.6*t);c.fillStyle=i%5?'#fff':'#95f8ff'
  c.beginPath();c.moveTo(cos(a)*d*w,sin(a)*d*h);c.lineTo(cos(a+.004)*(d+l)*w,sin(a+.004)*(d+l)*h);c.lineTo(cos(a-.003)*(d+l)*w,sin(a-.003)*(d+l)*h);c.fill()
 }
 if(game.shock>0){
  // A short spray travels along the opposite of the impulse vector.
  let n=game.exhaust
  if(n){
   let duration=1-game.shock
   for(let k=0;k<26;k++){
    let d=duration*(6+k*.32),a=k*2.4
    let b=game.p.clone().addScaledVector(n,d)
    b.y+=.81+sin(a)*(.3+d*.21);b.x+=cos(a)*(.3+d*.21)
    b.project(view.camera)
    if(b.z>1||b.z<0)continue
    c.beginPath();c.arc(b.x*w*.5,(-b.y-.08)*h*.5,r*(.004+.027*duration)*(1+k%3*.41),0,6.29)
    c.globalAlpha=(1-duration)*.48;c.fillStyle=k%3?'#fff':'#aeffff';c.fill()
   }
  }
  let rad=r*(.08+(1-game.shock)*1.13)
  c.save();c.translate(0,h*.061);c.beginPath();c.arc(0,0,rad,0,6.29);c.arc(0,0,rad*.85,0,6.29,true);c.clip()
  c.globalAlpha=game.shock*.67
  let target=view.gpu?$('city'):$('soft')
  c.drawImage(target,-w*.53,-h*.638,w*1.06,h*1.06)
  c.restore()
 }
 if(game.shock>0)for(let j=0;j<3;j++){
  let p=1-game.shock-j*.126
  if(p<0)continue
  c.beginPath();c.ellipse(0,h*.061,r*(p*1.24+.063),r*(p+.05),0,0,6.29)
  c.globalAlpha=(1-p)*.74;c.strokeStyle=j===1?'#afffff':'white';c.lineWidth=3+game.shock*10;c.stroke()
 }
 c.restore()
 for(let k=particles.length-1;k>=0;k--){
  let p=particles[k];p.x+=p.u*dt;p.y+=p.v*dt;p.v+=dt*700;p.t-=dt
  if(p.t<=0){particles.splice(k,1);continue}
  c.save();c.translate(p.x,p.y);c.rotate(p.t*14);c.fillStyle=p.color;c.globalAlpha=min(1,p.t*5);c.fillRect(-p.r,-p.r*.4,2*p.r,p.r*.86);c.restore()
 }
 glow=max(0,glow-dt*3.5);$('flash').style.opacity=glow
}
function hud(){
 let g=game,[m,u]=dist(g.dist)
 $('meters').textContent=m;$('suffix').textContent=u;$('district').textContent=names[g.zone]
 $('kmh').textContent=round(g.v.length()*3.6).toLocaleString('en');$('alt').textContent='高度 '+round(g.p.y)+' m'
 $('chain').textContent=g.time-g.lastHit<1.75&&g.combo>1?g.combo+' COMBO!':''
 if(clock>=bannerEnd)$('burst').style.opacity=0
 $('boost').lastElementChild.style.width=(g.cd/1.62*100)+'%'
 $('boost').style.visibility=g.slide||g.time>174?'hidden':'visible'
 map.draw(g,view.camYaw??g.yaw,clock)
 rush(min(1,g.v.length()/650))
}
let fpsCount=0,fpsStart=0,slowAt=0,sameCount=0,capped=false
function frame(t){
 let dt=min(.12,max(0,(t-previous)*.001));previous=t
 if(modal){requestAnimationFrame(frame);return}
 clock+=dt
 if(phase==='charge')charge(t)
 if(phase==='fire'){wait-=dt;if(wait<=0&&loaded)launch()}
 if(phase==='play'){
  acc+=dt;let [x,y]=input()
  if(game.stop>0){game.stop-=dt;acc=0} // 突き破った瞬間だけ止めて、重さを伝える
  while(acc>=H){game.step(x,y);acc-=H;if(game.stop>0){acc=0;break}}
  if(!swipe){orbit.x*=Math.exp(-dt*6);orbit.y*=Math.exp(-dt*6)}
  view.draw(game,orbit);hud()
  const sampleFrames=view.gpu?36:12
  if(++fpsCount>=sampleFrames){
   const elapsed=t-fpsStart
   const averageMs=elapsed/fpsCount
   // 画質を下げても30コマのまま変わらないなら、端末側の制限（低電力モード）。画質を元に戻す
   const near30=averageMs>30&&averageMs<36
   if(!capped&&averageMs>29){
    if(near30&&slowAt&&averageMs>slowAt*.93&&++sameCount>1){capped=true;view.scale=1;view.resize()}
    else if(view.scale>.7){if(near30&&!slowAt)slowAt=averageMs;view.scale=max(.7,view.scale*.87);view.resize()}
   }else if(!capped){slowAt=sameCount=0}
   fpsStart=t;fpsCount=0
  }
 }
 effects(dt)
 if(phase==='play'&&game.done)finish()
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
init.then(()=>{game=new Game(notify);view=new View();loaded=true}).catch(err=>{
 console.error(err);$('message').textContent='ゲームの読み込みに失敗しました。ページを再読み込みしてください。';$('message').hidden=false
})
