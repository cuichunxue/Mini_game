'use strict';
const $=s=>document.getElementById(s), sky=$('sky').getContext('2d'), g=$('stage').getContext('2d');
const world=Scene3D($('world')),m=world.models;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=2*Math.PI,icon=id=>'<svg><use href="#'+id+'"/></svg>';
const read=(key,def=0)=>{try{return Number(localStorage.getItem('bk3'+key))||def}catch{return def}},save=(key,val)=>{try{localStorage.setItem('bk3'+key,val)}catch{}};
function load(url){const im=new Image;im.src=url;return im}
const skins=[0,1,2,3].map(k=>load('b'+k+'.webp')),clouds=[1,2,3].map(k=>load('c'+k+'.webp'));
let W,H,D,F,back,zScale,unit,mode='menu',selected=read('skin')%(read('crown')?5:4),best=read('best'),bestStars=read('stars'),sound=!read('mute'),ac;
let dist=0,hp=3,score=0,combo=0,age=0,clock=0,lastStamp=0,inv=0,damage=0,toast=0,first=!!read('first'),spin=0,ringIndex=0;
let x=0,y=0,tx=0,ty=0,vx=0,vy=0,fx=[],drag=null,keys=new Set(),effect=null;
const music=$('music');music.volume=.65;
function resize(){
 W=$('stage').clientWidth;H=$('stage').clientHeight;unit=Math.min(W,H);
 D=Math.min(devicePixelRatio||1,2,2200/Math.max(W,H));F=Math.min(H*.944,W*1.33);
 back=F/H*29;zScale=clamp(W/H+.32,.74,1);
 for(const c of [g,sky]){c.canvas.width=Math.round(W*D);c.canvas.height=Math.round(H*D);c.setTransform(D,0,0,D,0,0)}
 world.resize(W,H,world.hardware?D:Math.min(D,1480/Math.max(W,H)));drag=null;
}
addEventListener('resize',resize);resize();
function tune(){
 $('speaker').setAttribute('href',sound?'#sound':'#mute');
 $('audio').setAttribute('aria-pressed',String(sound));
 if(!sound||(mode!=='flight'&&mode!=='adventure')||document.hidden)music.pause();else music.play().catch(()=>{});
}
function beep(f,d=.11,kind='sine',vol=.055,delay=0,end=f){
 if(!sound)return;
 try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume().catch(()=>{});
 let a=ac.currentTime+delay,o=ac.createOscillator(),gain=ac.createGain();
 o.type=kind;o.frequency.setValueAtTime(f,a);o.frequency.exponentialRampToValueAtTime(end,a+d);
 gain.gain.setValueAtTime(.00001,a);gain.gain.exponentialRampToValueAtTime(vol,a+.009);gain.gain.exponentialRampToValueAtTime(.00001,a+d);
 o.connect(gain);gain.connect(ac.destination);o.start(a);o.stop(a+d+.02)}catch{}
}
$('audio').onclick=()=>{sound=!sound;save('mute',+!sound);tune();beep(694)};
function choose(n){
 const count=read('crown')?5:4;if(count===5&&$('dots').children.length===4)$('dots').append(document.createElement('i'));
 selected=(n+count)%count;save('skin',selected);spin=1.06;
 Array.from($('dots').children).forEach((el,i)=>el.className=i===selected?'on':'');
}
for(let d of [-1,1])$(d<0?'prev':'next').onclick=()=>{choose(selected+d);beep(390+selected*50)};
function release(){drag=null;keys.clear()}
function menu(){
 mode='menu';document.querySelector('main').className='cover';$('map').hidden=$('explore').hidden=$('skyStats').hidden=true;release();fx=[];dist=age=damage=0;$('vista').style.filter='';
 $('overlay').hidden=$('route').hidden=$('hud').hidden=$('pause').hidden=$('view').hidden=$('cue').hidden=$('guide').hidden=true;
 $('select').hidden=$('best').hidden=$('help').hidden=false;
 let stamps=read('stamps').toString(2).split('1').length-1;
 $('record').textContent=stamps+' / '+(stamps>=6?7:6);tune()
}
function dialog(title,html,action,fn){
 $('overlay').hidden=false;$('title').textContent=title;$('copy').innerHTML=html;
 $('primary').textContent=action;$('primary').onclick=fn;$('primary').focus({preventScroll:true});tune()
}
$('help').onclick=()=>{
 mode='help';
 dialog('空の冒険','<div class="row">'+icon('tap')+'<span>ドラッグで手動操縦。左右に旋回、上下に昇降。矢印キーでも飛べます。</span></div><div class="row">'+icon('atlas')+'<span>地図で行き先を選ぶと自動飛行。6つの島を見つけると、空にお城が現れます。</span></div><div class="row">'+icon('star')+'<span>星を3つ集めると追い風が吹きます。寄り道して虹の輪をくぐると、さらに加速！</span></div>','冒険に出発',()=>Voyage.start())
};
$('home').onclick=menu;
function notice(text,seconds){$('cue').textContent=text;$('cue').hidden=false;toast=age+seconds}
function hud(){
 $('hearts').innerHTML=Array.from({length:3},(_,i)=>'<span style="opacity:'+(i<hp?1:.25)+'">'+icon('heart')+'</span>').join('');
 $('points').textContent=score+' / 20';
}
const route=[[0,0],[6,2],[8,-3],[1,-5],[-6,-2],[-8,4],[-2,6],[5,3],[8,-4],[2,-6],[-7,-4],[-8,4],[0,6],[8,3],[7,-5],[-2,-6],[-8,0],[-3,6],[6,3],[0,0]].map(([x,y],i)=>({x,y,z:50+i*50}));
const storms=[];
route.forEach((gate,i)=>{
 if(i<2||i===19)return;
 let side=gate.x>0?-1:1;
 let a=i%3===2&&Math.hypot(gate.x,gate.y)>6.4?[0,0]:[gate.x+side*9,gate.y*.64];
 storms.push({x:a[0],y:a[1],z:gate.z+1,id:i});
 if(i>6&&i%2===1)storms.push({x:gate.x*.7,y:gate.y>0?-5:5,z:gate.z-6,id:i+2});
});
function stormLoc(o){return [o.x+Math.sin(age*1.42+o.id)*.68,o.y+.65*Math.cos(age*1.1+o.id)]}
function viewChange(){
 $('view').setAttribute('aria-pressed',String(first));$('view').setAttribute('aria-label',first?'後ろから見る':'かごから見る');
}
function toggleCamera(){
 if(mode!=='flight'&&mode!=='adventure')return;first=!first;save('first',+first);viewChange();beep(510);notice(first?'かごからの視点':'後方からの視点',1.12)
}
$('view').onclick=toggleCamera;
function start(){
 document.querySelector('main').className='race';release();mode='flight';hp=3;dist=age=score=inv=damage=combo=ringIndex=0;x=y=tx=ty=vx=vy=0;fx=[];effect=null;
 for(let o of storms)o.hit=false;
 for(let a of route)a.hit=false;
 $('overlay').hidden=$('select').hidden=$('best').hidden=$('help').hidden=true;
 $('route').hidden=$('hud').hidden=$('pause').hidden=$('guide').hidden=$('view').hidden=false;
 $('vista').style.filter='';hud();viewChange();updatePanel();
 music.currentTime=0;tune();beep(440);beep(660,.22,'sine',.05,.09);lastStamp=performance.now();
 notice('輪をくぐって星を10個集めよう',3);
 document.activeElement?.blur()
}
$('raceStart').onclick=()=>{
 mode='help';
 dialog('星集めレース','<div class="row">'+icon('tap')+'<span>上下左右にドラッグして、緑に光る輪をくぐろう。</span></div><div class="row">'+icon('star')+'<span>雷雲を避け、星を10個以上集めて 1,000 m 先のゴールへ。5連続でライフが1つ回復！</span></div><p>自己ベスト　'+best.toLocaleString('ja-JP')+' m　★ '+bestStars+' / 20</p>','レース開始',start)
};
function pause(){
 if(mode==='adventure'){Voyage.pause();return}
 if(mode!=='flight')return;mode='paused';release();
 dialog('ひと休み','<p>飛行距離 '+Math.floor(dist)+' m　・　星 '+score+' 個</p>','つづける',resume);
}
function resume(){mode='flight';$('overlay').hidden=true;lastStamp=performance.now();tune();document.activeElement?.blur()}
$('pause').onclick=pause;
function stop(win){
 mode=win?'win':'lost';release();$('cue').hidden=true;
 let meters=Math.floor(dist),isBest=meters>best||(meters===best&&score>bestStars);
 if(isBest){best=meters;bestStars=score;save('best',best);save('stars',score)}
 if(win){[523,659,784,1047,1319].forEach((f,i)=>beep(f,.4,'sine',.085,.115*i))}
 else beep(280,.39,'triangle',.08,0,104);
 dialog(win?(score===20?'パーフェクト！':'雲海を渡りきった！'):dist===1000?'到着！ 星があと'+(10-score)+'個':'フライト終了','<div class="stats"><span>'+meters.toLocaleString('en-US')+' m</span><span>'+icon('star')+score+'/20</span></div><p>'+(isBest?'自己ベスト更新！':('ベスト '+best.toLocaleString('en-US')+' m ・ 星 '+bestStars+' 個'))+'</p>','もう一度',start);
}
const screen=$('stage');
screen.addEventListener('pointerdown',e=>{
 if(mode!=='flight'||drag)return;e.preventDefault();screen.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}
});
screen.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId||mode!=='flight')return;
 let factor=clamp(35/unit,.038,.119);
 tx=clamp(tx+(e.clientX-drag.x)*factor,-12,12);ty=clamp(ty-(e.clientY-drag.y)*factor,-8,8);
 drag.x=e.clientX;drag.y=e.clientY
});
for(let ev of ['lostpointercapture','pointerup','pointercancel'])screen.addEventListener(ev,e=>{if(drag&&e.pointerId===drag.id)drag=null});
addEventListener('keydown',e=>{
 if(Voyage.input(e))return;
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat){if(mode==='flight')pause();else if(mode==='paused')resume();else if(mode==='help')menu()}return}
 if(mode==='menu'&&['ArrowRight','ArrowLeft'].includes(e.code)){choose(selected+(e.code==='ArrowRight'?1:-1));return}
 if(mode==='menu'&&e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();Voyage.start();return}
 if(mode!=='flight')return;
 if(e.code==='KeyC'&&!e.repeat){toggleCamera();return}
 if(/^(Arrow|Key[WASD]|Space)/.test(e.code)){e.preventDefault();keys.add(e.code)}
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();tune()});
function burst(color){
 for(let i=0;i<30;i++){
  let a=Math.random()*TAU,v=80+Math.random()*unit*.6;
  fx.push({x:W/2,y:H*(first?.51:.61),vx:Math.cos(a)*v,vy:Math.sin(a)*v-44,t:.42+Math.random()*.4,color});
 }
}
function updatePanel(){
 const a=route[ringIndex],d=Math.floor(dist);
 $('distance').innerHTML=d.toLocaleString('en-US')+' <small>/ 1,000 m</small>';
 $('progress').style.width=dist*.1+'%';
 if(!a)return;
 let ok=Math.hypot(a.x-x,a.y-y)<4.55;
 $('guide').classList.toggle('ok',ok);$('dir').textContent=ok?'✓':'➤';
 $('dir').style.transform='rotate('+(ok?0:Math.atan2(y-a.y,a.x-x))+'rad)';
 $('guideText').textContent=(ok?'そのまま':'次の輪')+'　'+Math.ceil(a.z-dist)+' m'
}
function update(dt){
 age+=dt;if(age>=toast)$('cue').hidden=true;
 inv=Math.max(0,inv-dt);damage=Math.max(0,damage-dt);
 const has=(...a)=>a.some(v=>keys.has(v))?1:0;
 tx=clamp(tx+dt*13*(has('ArrowRight','KeyD')-has('ArrowLeft','KeyA')),-12,12);
 ty=clamp(ty+dt*12*(has('ArrowUp','KeyW','Space')-has('ArrowDown','KeyS')),-8,8);
 vx+=((tx-x)*78-15*vx)*dt;vy+=((ty-y)*78-15*vy)*dt;
 x=clamp(x+clamp(vx,-19,19)*dt,-12,12);y=clamp(y+clamp(vy,-17,17)*dt,-8,8);
 let old=dist;dist=Math.min(1000,dist+(16+dist*.009)*dt);
 if(old<315&&dist>=315){$('vista').style.filter='saturate(1.23) hue-rotate(-11deg)';notice('追い風でスピードアップ！',1.5)}
 if(old<715&&dist>=715){$('vista').style.filter='brightness(1.06) saturate(1.13) hue-rotate(8deg)';notice('最後の雲海へ！',1.3)}
 let a=route[ringIndex];
 if(a&&dist>=a.z){
  if(Math.hypot(x-a.x,y-a.y)<4.55){
   a.hit=true;score++;combo++;
   let heal=combo%5===0&&hp<3;if(heal)hp++;
   beep(523.25*Math.pow(2,[0,2,4,7,9][(combo-1)%5]/12),.3,'sine',.085);
   beep(1047,.21,'sine',.043,.085);
   burst('#fff594');effect={text:heal?'♥ +1':combo>=2?combo+' COMBO!':'★ +1',time:age,color:heal?'#ff9eaa':'#fff17c'};hud()
  }else{combo=0;effect={text:'MISS',time:age,color:'#ffddce'}}
  ringIndex++;
 }
 for(let o of storms){
  if(o.hit||inv>0||Math.abs(o.z-dist)>3.1)continue;
  let [u,v]=stormLoc(o);
  if(((x-u)/4.52)**2+((y-v)/3.6)**2+((dist-o.z)/3.1)**2<1){
   o.hit=true;hp--;combo=0;inv=1.8;damage=.33;beep(117,.38,'sawtooth',.041,0,37);
   burst('#ff8279');effect={text:'−1 ♥',time:age,color:'#ffa3a1'};hud();if(!hp){stop(false);return}
  }
 }
 if(dist>=1000){updatePanel();stop(score>=10);return}
 for(let f of fx){f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=160*dt}
 fx=fx.filter(f=>f.t>0);
}
function star(c,x,y,r,n=5){
 c.beginPath();
 for(let j=0;j<2*n;j++){let a=j*Math.PI/n-Math.PI/2,k=j%2?r*(n===4?.24:.53):r;c.lineTo(x+Math.cos(a)*k,y+Math.sin(a)*k)}
 c.closePath();
}
function menuSky(){
 sky.clearRect(0,0,W,H);
 const T=clock;
 $('vista').style.transform='translate('+(-Math.sin(T*.068)*1.74)+'%,'+(-.7*Math.cos(T*.31))+'%)';
 let balloons=[[.267,.398,.102,1],[.787,.6,.081,3],[.859,.29,.052,2],[.217,.263,.046,0]];
 for(let [x,b,h,k] of balloons){
  if(W/H<.92&&k===0)continue;
  if(W/H<.92){if(k===3)b=.694;if(k===1){x=.115;b=.371}if(k===2)b=.404}
  let z=H*h*(W/H<.92?.69:1),X=x*W+W*.019*Math.sin(T*.15+k);

  let Y=H*b+H*.013*Math.sin(T*.24+k);
  sky.globalAlpha=h>.07?.9:.73;
  if(skins[k].naturalWidth)sky.drawImage(skins[k],X-z/3,Y-z/2,z*.6667,z)
 }
 sky.globalAlpha=1;
 for(let i=0;i<7;i++){
 let x=W*(.685+i*.024)-T*4.4%(W*.9),y=H*(.36+Math.sin(i*.66)*.04)+Math.sin(clock*.81+i)*4;
 let r=(i%3+3)*Math.min(1,W/570),a=1+Math.sin(4*clock+i)*2;
 sky.beginPath();sky.moveTo(x-r*1.55,y-a);sky.quadraticCurveTo(x-r*.4,y-2,x,y+1);sky.quadraticCurveTo(x+r*.43,y-2,x+r*1.55,y-a);sky.lineWidth=1.45;sky.strokeStyle='#562941b8';sky.stroke()
 }
 for(let i=0;i<54;i++){
 let x=(W*((.1341*i)%1)+W-((T*5+i*14)%W))%W, y=H*((.764*i+.08)%1)+5*Math.sin(i+T*.6);
 sky.globalAlpha=.48+.4*Math.sin(clock*1.65+i);sky.fillStyle='#ffefae';
 star(sky,x,y,i%5===0?4.4:1.6,4);sky.fill()
 }
 sky.globalAlpha=1;
}
const sin=Math.sin,cos=Math.cos;
function titleScene(dt){
 menuSky();
 spin*=Math.exp(-dt*4);
 const rect=$('hanger').getBoundingClientRect();
 let f=Math.max(H,W*.46),height=Math.min(rect.height*.95,rect.width*.72*1.45);
 world.begin(f,.004,0,W*.5,rect.top+rect.height*(.5+.025*sin(clock*1.7)));
 world.draw(m.player[selected],0,selected===4?.61:.93,height>0?f*(selected===4?6.62:5.93)/height:20,1,clock*.271+spin-.28,sin(clock*1.54)*.032,.08+.021*sin(clock*7));world.end()
}
function basket(){
 g.save();const r=unit*.0057;
 for(let side of [-1,1]){
  const x=side===1?W:0;
  for(let a of [0,.042]){
   g.beginPath();g.moveTo(x+side*(W*a+W*.052),0);g.lineTo(x-side*W*(.142-a),H);
   g.lineWidth=r*2.8;g.strokeStyle='#502637';g.stroke();g.lineWidth=r;g.strokeStyle='#e2a253';g.stroke()
  }
 }
 g.beginPath();g.moveTo(-2,H*.868);g.quadraticCurveTo(W*.5,H*.988,W+2,H*.868);g.lineTo(W+2,H+1);g.lineTo(-2,H+1);g.closePath();
 let b=g.createLinearGradient(0,H*.874,0,H);b.addColorStop(0,'#e8ad65');b.addColorStop(.42,'#ae592c');b.addColorStop(1,'#451d30');g.fillStyle=b;g.fill();g.strokeStyle='#4c2030';g.lineWidth=r*4.5;g.stroke();g.strokeStyle='#e69747';g.lineWidth=r*2.45;g.stroke();
 g.clip();g.lineWidth=r;g.strokeStyle='#4e2229a6';
 for(let i=0;i<W+44;i+=r*3.7){g.beginPath();g.moveTo(i,H*.84);g.lineTo(i-24,H);g.stroke()}
 g.restore()
}
function circle(c,x,y,r){c.beginPath();c.arc(x,y,r,0,TAU)}
function playScene(){
 const pitch=first?0:.214,bank=clamp(-vx*.0027,-.047,.047),z0=first?0:back,up=first?0:back*.462;
 let camX=x-(first?0:clamp(x*.17+vx*.084,-2.8,2.8)),camY=y+up-(first?0:clamp(y*.11+vy*.036,-1.35,1.35));
 let cx=W*.5,cy=H*(first?.51:.486);
 world.begin(F,pitch,bank,cx,cy);
 const delta=(xx,yy,zz)=>[xx-camX,yy-camY,z0+(zz-dist)*zScale];
 const loc=(xx,yy,zz)=>world.project(...delta(xx,yy,zz));
 sky.clearRect(0,0,W,H);
 $('vista').style.transform='scale(1.12) translate('+(-camX*.48)+'%,'+((camY-up)*.62-(first?0:4))+'%) rotate('+(-bank*.42)+'rad)';
 const start=Math.floor(dist/7);
 for(let i=start+32;i>=start-5;i--){
   let X=sin(i*4.32)*54+sin(age*.25+i)*2,Y=-22+sin(i*2.27)*5.7,Z=i*7;
   let [xx,yy,q,depth]=loc(X,Y,Z);
   if(depth<3)continue;
   let w=(47+cos(i*18.7)*10)*q,h=w*.52;
   if(xx+w/2<0||xx-w/2>W||yy-h*.5>H)continue;
   let im=clouds[(i%3+3)%3];sky.globalAlpha=clamp((230-depth)/108,0,.94);
   if(im.naturalWidth)sky.drawImage(im,xx-w/2,yy-h/2,w,h)
 }
 sky.globalAlpha=1;
 for(let j=0;j<23;j++){
  let Z=j*53+47,k=j%3,sign=j%2?1:-1,X=sign*(29+sin(j*2.9)*4),Y=-11+sin(j*3)*3;
  let [xx,yy,q,d]=loc(X,Y,Z);
  if(d<9||d>186||xx+q*14<0||xx-q*14>W)continue;
  world.draw(m.isles[k],...delta(X,Y,Z),.78+.095*sin(j*7),-sign*.4)
 }
 for(let i=0;i<20;i++){
  const Z=56*i+33,xx=(i%2?-1:1)*(20+4*sin(i*14))+1.8*sin(age*.72+i),yy=6+sin(i*8)*6+sin(age*.67+i);
  const [u,v,q,d]=loc(xx,yy,Z);
  if(d<4||d>175||u<-q*3||u>W+q*3||v<-q*4)continue;
  world.draw(m.other[(i+1)%4],...delta(xx,yy,Z),.96,clock*.31+i,.063*sin(age+i))
 }
 for(let o of storms){
  if(o.hit||o.z-dist>145||o.z<dist-6)continue;
  const [u,v]=stormLoc(o);
  world.draw(m.storm,...delta(u,v,o.z),1,.18*sin(age*1.5+o.id),.056*sin(age*1.9))
 }
 let a=route[ringIndex];
 for(let j=0;j<route.length;j++){
  let gate=route[j],left=gate.z-dist,close=Math.hypot(gate.x-x,gate.y-y)<4.55;
  if(left>148||left<(first?1.5:-5.5))continue;
  const pos=delta(gate.x,gate.y,gate.z);
  if(left>=0||gate.hit)world.draw(j===19?(close?m.finishGreen:m.finish):gate.hit||gate===a&&close?m.green:m.gold,...pos,1,0,j===19?0:age*.147+j*.32);
  if(left>1.8)world.draw(m.star,...pos,1+.095*sin(age*4.7+j),.72*sin(age*3.3+j),.11*sin(age*2))
 }
 if(a){
  for(let i=1;i<8;i++){
   let h=(i+age*1.4%1)/8;
   let d=(a.z-dist)*h;
   if(d>4)world.draw(m.light,...delta(x+(a.x-x)*h,y+(a.y-y)*h,dist+d),.62+.3*h)
  }
 }
 if(!first){
  world.draw(m.player[selected],...delta(x,y,dist),1,.19*sin(age*.67)-vx*.018,-clamp(vx*.017,-.2,.2),vy>0?.42+.12*sin(age*39):.084)
 }
 world.end();
 if(first)basket();
 if(first&&mode==='flight'){
  g.beginPath();g.arc(cx,cy,8,0,TAU);g.strokeStyle='#1639509e';g.lineWidth=4;g.stroke();
  g.strokeStyle='#fffcde';g.lineWidth=2;g.stroke()
 }
 for(let i=0;i<85;i++){
  let t=(i*.4356+dist*.0126)%1,a=i*24.731;
  let q=unit*.10+t*t*Math.max(W,H)*.72;
  let xx=cx+cos(a)*q,yy=cy-.144*H+sin(a)*q;
  g.globalAlpha=Math.sin(t*Math.PI)*.8;g.fillStyle='#fff8ba';
  star(g,xx,yy,(i%7?.62:1.55)*(1+1.8*t),4);g.fill()
 }
 g.globalAlpha=1;
 if(damage>0){g.fillStyle='rgba(255,45,40,'+damage*.71+')';g.fillRect(0,0,W,H)}
 for(let p of fx){
  g.globalAlpha=clamp(p.t*3,0,1);g.fillStyle=p.color;star(g,p.x,p.y,p.t*8+.8,4);g.fill()
 }
 g.globalAlpha=1;
 if(effect&&age-effect.time<1.05){
  let t=age-effect.time;
  g.save();g.globalAlpha=clamp((1.05-t)*2.8,0,1);g.translate(W/2,H*(.35-t*.06));g.font='italic 950 '+Math.round(clamp(unit*.066,20,38))+'px system-ui';
  g.textAlign='center';g.lineJoin='round';g.strokeStyle='#421a3d';g.lineWidth=5;g.strokeText(effect.text,0,0);g.fillStyle=effect.color;g.fillText(effect.text,0,0);g.restore()
 }
 if(drag){
  let dx=drag.x-drag.sx,dy=drag.y-drag.sy,l=Math.hypot(dx,dy),k=l>43?43/l:1;
  g.strokeStyle='#ffffff8a';g.lineWidth=2;g.fillStyle='#35285140';circle(g,drag.x-dx*k,drag.y-dy*k,38);g.fill();g.stroke();
  g.fillStyle='#ffffffbc';circle(g,drag.x,drag.y,12);g.fill()
 }
}
function frame(now){
 let dt=Math.min(.084,Math.max(0,(now-lastStamp)*.001));lastStamp=now;
 if(!document.hidden&&!['paused','atlas','rest'].includes(mode)){
  clock+=dt;g.clearRect(0,0,W,H);
  if(mode==='flight'){
   let t=dt;while(t>0&&mode==='flight'){let q=Math.min(.01,t);update(q);t-=q}
   updatePanel()
  }
  if(mode==='adventure')Voyage.frame(dt);else if(mode==='menu'||mode==='help')titleScene(dt);else playScene()
 }
 requestAnimationFrame(frame)
}
choose(selected);menu();requestAnimationFrame(frame);
