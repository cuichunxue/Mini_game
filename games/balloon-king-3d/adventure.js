'use strict';
const Voyage=(()=>{
 const {hypot,atan2,abs,exp,PI}=Math;
 const islands=[
  ['桜の五重塔','temple',0,28,146,1.75,0,16.2],
  ['風車の丘','mill',192,46,93,1.98,1.57,13.7],
  ['虹の滝','spring',202,20,-115,1.92,-2.95,20],
  ['星降る灯台','lighthouse',0,43,-221,2.05,-1.98,13.4],
  ['氷晶の峰','ice',-197,62,-115,1.82,-1.1,16],
  ['千の鳥居','shrine',-190,33,107,1.92,.1,10.4],
  ['天空の城','castle',0,83,-80,2.18,2.2,26]
 ].map(([name,kind,x,y,z,size,angle,height],i)=>({i,name,kind,x,y,z,size,angle,height}));
 const mix=(x,y,t)=>x+(y-x)*t;
 const horizon=load('horizon.webp');
 let rings=read('rainbows')&63;
 const arches=[[0,0,41],[0,146,41],[192,93,59],[202,-115,33],[0,-221,56],[-197,-115,75]].map(([x,z,y],i)=>{
  const p=islands[i],a=atan2(p.x-x,p.z-z),side=i%2===0?-1:1;
  return {x:mix(x,p.x,.49)+side*24*cos(a),z:mix(z,p.z,.49)-side*24*sin(a),
    y:mix(y,p.y+13,.49),angle:a,i,cool:0}
 });
 const rainbowCount=()=>arches.filter(r=>rings&(1<<r.i)).length;
 let craft,s,touch,fromMap,boostPointer,bits=read('stamps')&127;
 const seen=i=>!!(bits&(1<<i)),unlocked=()=>(bits&63)===63;
 const count=()=>islands.filter(p=>seen(p.i)).length;
 const track=()=>unlocked()?islands:islands.slice(0,6);
 const dest=()=>islands[s.index],distance=p=>hypot(p.x-s.x,p.z-s.z);
 const angleTo=p=>atan2(p.x-s.x,p.z-s.z);
 const wrap=a=>atan2(sin(a),cos(a));
 const setText=(id,s)=>{const el=$(id);if(el.textContent!==s)el.textContent=s};
 const flying=()=>mode==='adventure';
 const px=x=>50+x/580*100,py=z=>50-(z+34)/544*100;
 let seed=1894;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const mist=Array.from({length:188},(_,i)=>({x:840*(rnd()-.5),z:840*(rnd()-.5),y:i%5?rnd()*10-14:rnd()*54-8,w:32+68*rnd(),i}));
 const tiny=Array.from({length:30},(_,i)=>{let a=TAU*i/30,r=295+90*rnd();return {x:r*sin(a),z:r*cos(a),y:rnd()*49-13,i}});
 const fleet=Array.from({length:37},(_,i)=>({x:(rnd()-.5)*550,y:9+rnd()*74,z:(rnd()-.5)*550,i}));
 const glitter=Array.from({length:165},()=>[rnd(),rnd()*.57,rnd()]);
 const paths=[
  'M12 1l1 3 5 3h-3v2l6 3h-5v2l7 3h-6v5H7v-5H1l7-3v-2H3l6-3V7H6l5-3z',
  'M12 10 15 1l4 2-6 8 9 3-2 4-8-6-3 9-4-2 6-8-9-3 2-4zm0 5 3 7H9z',
  'M12 1C10 6 4 11 4 15a8 8 0 0 0 16 0C20 10 14 5 12 1zm-5 13c1 2 3 4 6 5-5 1-7-2-6-5z',
  'M1 7l6 1V4L1 5zm22 0-6 1V4l6 1zM8 8h8l2 14H6zm0-5 4-3 4 3v4H8z',
  'M1 8l5-6h12l5 6-11 15zM5 8h14L12 5zm4 2 3 9 3-9z',
  'M1 3q11 3 22 0v3l-4 1v3h3v2h-3l1 10h-3l-1-10H8L7 22H4l1-10H2v-2h3V7L1 6zm7 4v3h8V7z',
  'M1 3l6 7 5-9 5 9 6-7-3 15H4zm3 17h16v3H4z'
 ];
 for(let p of islands){
  const tag=document.createElement('button');tag.textContent=p.name;
  tag.className='tag';tag.onclick=()=>direct(p.i);tag.setAttribute('aria-label',p.name+'へ飛ぶ');
  $('markers').append(tag);p.tag=tag;
  const pin=document.createElement('button');
  pin.style.left=px(p.x)+'%';pin.style.top=py(p.z)+'%';
  pin.onclick=()=>{if(mode!=='atlas')return;closeChart();if(mode==='menu')start(p.i);else direct(p.i)};
  $('pins').append(pin);p.pin=pin
 }
 const ringDots=arches.map(a=>{
  const dot=document.createElement('i');dot.className='ringDot';dot.setAttribute('aria-hidden','true');
  dot.style.left=px(a.x)+'%';dot.style.top=py(a.z)+'%';$('pins').prepend(dot);
  return dot
 });
 function chart(){
  if(mode!=='menu'&&!flying())return;
  fromMap=mode;mode='atlas';clear();tune();
  $('map').hidden=false;$('closeMap').focus({preventScroll:true});
  const active=fromMap==='adventure';
  ringDots.forEach((dot,i)=>dot.classList.toggle('passed',!!(rings&(1<<i))));
  $('mapCount').textContent=count()+' / '+track().length;
  $('journey').setAttribute('d','M'+track().map(p=>px(p.x)+' '+py(p.z)).join(' L'));
  for(let p of islands){
   let disabled=p.i===6&&!unlocked(),name=disabled?'ひみつの島':p.name;
   p.pin.className=(seen(p.i)?'done ':'')+(active&&s.index===p.i?'selected':'');
   p.pin.disabled=disabled;p.pin.setAttribute('aria-label',name+(seen(p.i)?' 発見済み':''));
   p.pin.innerHTML='<i>'+(disabled?'？':'<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+paths[p.i]+'"/></svg>')+'</i><span>'+name+'</span>'
  }
  $('here').hidden=!active;
  if(active){
   $('here').style.left=clamp(px(s.x),4,96)+'%';$('here').style.top=clamp(py(s.z),5,95)+'%';
   $('here').style.transform='translate(-50%,-50%) rotate('+s.yaw+'rad)'
  }
  $('mapText').innerHTML='<strong>'+(!unlocked()?'6つの島を巡ると、ひみつの島が出現！':seen(6)?'全島発見！　虹の輪 '+rainbowCount()+' / 6':'天空の城が現れた！')+'</strong><br>島をタップして自動飛行'
 }
 function closeChart(){
  $('map').hidden=true;mode=fromMap;lastStamp=performance.now();tune();document.activeElement?.blur()
 }
 function tip(str,t=2.7,big=false){
  $('tips').textContent=str;$('tips').classList.toggle('discover',big);s.expiry=age+t
 }
 function clear(){touch=null;boostPointer=null;release();$('gust').classList.remove('active')}
 function holding(on){
  s.hold=on;$('hold').setAttribute('aria-pressed',String(on));
  $('hold').querySelector('span').textContent=on?'進む':'止まる';
  $('hold').setAttribute('aria-label',on?'飛行を再開':'空中で止まる')
 }
 function hold(){
  if(!flying())return;
  holding(!s.hold);s.auto=false;s.dwell=0;s.rush=0;s.v=0;
  tip(s.hold?'空中で停止中　ドラッグで見回せます':'飛行を再開',2)
 }
 function setCourse(i){
  s.index=i;
  const p=dest(),d=distance(p),n=Math.max(0,Math.floor((d-32)/31));
  s.trail=[];s.startY=s.y;s.startD=d;
  for(let j=0;j<n;j++){
   let f=(j+1)/(n+1.4);
   s.trail.push({x:mix(s.x,p.x,f),z:mix(s.z,p.z,f),y:mix(s.y,p.y+13,f),id:j})
  }
 }
 function direct(i){
  if(!flying()||i===6&&!unlocked())return;
  holding(false);s.auto=true;s.dwell=0;islands[i].inside=false;
  setCourse(i);tip(dest().name+'へ自動飛行',1.55);beep(700,.14)
 }
 function pilot(){
  if(!flying())return;
  if(s.auto){s.auto=false;s.dwell=0;tip('手動飛行　左右で旋回・上下で昇降')}
  else direct(s.index)
 }
 function boost(){
  if(!flying())return;
  holding(false);s.dwell=0;s.rush=Math.max(s.rush,1.4);beep(220,.35,'sine',.041,0,740)
 }
 function start(i){
  craft??=world.islands();
  clear();age=0;toast=0;fx=[];effect=null;
  s={x:0,y:41,z:0,v:10,yaw:0,turn:0,climb:0,bank:0,auto:true,stars:0,chain:0,meters:0,
     rush:0,zoom:0,dwell:0,celebrate:0,night:0,petals:0,skyShow:0,hold:false,
     burst:[],index:0,reached:-1,whaleBonus:0};
  for(let p of islands)p.inside=false;for(let a of arches)a.cool=0;
  setCourse(i??track().find(p=>!seen(p.i))?.i??0);s.yaw=angleTo(dest());
  mode='adventure';document.querySelector('main').className='expedition';
  $('overlay').hidden=$('map').hidden=$('best').hidden=$('help').hidden=$('select').hidden=$('hud').hidden=$('cue').hidden=true;
  $('skyStats').hidden=$('pause').hidden=$('view').hidden=$('explore').hidden=false;
  holding(false);viewChange();stats();
  tip('ドラッグで旋回・昇降　地図で行き先を選択',3.45);
  music.currentTime=0;tune();beep(440);beep(660,.33,'sine',.06,.12);
  document.activeElement?.blur();lastStamp=performance.now()
 }
 function pause(){
  if(!flying())return;mode='rest';clear();$('cue').hidden=true;
  dialog('空の旅をひと休み','<div class="stats"><span>'+icon('atlas')+count()+' / '+track().length+'</span><span>'+icon('star')+s.stars+'</span></div><p>飛行距離 '+Math.round(s.meters).toLocaleString('ja-JP')+' m　高度 '+Math.round(s.y)+' m</p><p>虹の輪　'+rainbowCount()+' / 6　・　すべてくぐると虹の軌跡が出現！<br>空を泳ぐクジラをタップすると…？</p>','つづける',resume)
 }
 function resume(){
  mode='adventure';document.activeElement?.blur();$('overlay').hidden=true;lastStamp=performance.now();tune()
 }
 function final(){
  mode='rest';clear();
  dialog('雲海の王様！','<div class="stats"><span>'+icon('atlas')+'7 / 7</span><span>'+icon('star')+s.stars+'</span></div><p>すべての島を発見！<br>王冠つきの金色の気球で飛べます。</p>','金色の気球で飛ぶ',()=>{choose(4);first=false;save('first',0);viewChange();resume();s.auto=true;holding(false);s.dwell=0;s.skyShow=4;tip('新しい気球で、どこまでも！')})
 }
 function stats(){
  setText('found',count()+' / '+track().length);setText('gems',String(s.stars));
  const p=dest();
  setText('target',p.name+' '+Math.round(distance(p))+' m');
  setText('autoLabel',s.auto?'自動飛行中 ・ 解除':'タップで自動飛行');
  if($('pilot').getAttribute('aria-pressed')!==String(s.auto)){
   $('pilot').setAttribute('aria-pressed',String(s.auto));
   $('pilot').setAttribute('aria-label',s.auto?'自動飛行を解除':'目的地まで自動飛行')
  }
  $('needle').style.transform='rotate('+wrap(angleTo(p)-s.yaw)+'rad)'
 }
 $('best').onclick=$('chart').onclick=chart;$('closeMap').onclick=closeChart;
 $('map').onclick=e=>{if(e.target===$('map'))closeChart()};
 $('pilot').onclick=pilot;$('hold').onclick=hold;$('start').onclick=()=>start();
 $('gust').onpointerdown=e=>{if(!flying())return;boostPointer=e.pointerId;$('gust').setPointerCapture(e.pointerId);boost()};
 $('gust').onclick=e=>{if(e.detail===0)boost()};
 for(let ev of ['pointerup','lostpointercapture','pointercancel'])$('gust').addEventListener(ev,e=>{if(e.pointerId===boostPointer)boostPointer=null});
 screen.addEventListener('pointerdown',e=>{
  if(!flying()||touch)return;
  e.preventDefault();screen.setPointerCapture(e.pointerId);
  const wh=s.whale;
  touch={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY,h:0,v:0,whale:wh&&hypot((e.clientX-wh.x)/wh.w,(e.clientY-wh.y)/wh.h)<1}
 });
 screen.addEventListener('pointermove',e=>{
  if(!flying()||touch?.id!==e.pointerId)return;
  const t=touch,len=clamp(unit*.127,44,88);
  t.x=e.clientX;t.y=e.clientY;
  let dx=t.x-t.ox,dy=t.oy-t.y,mag=hypot(dx,dy);
  if(mag>5)t.whale=false;
  if(mag>len){t.ox=t.x-dx*len/mag;t.oy=t.y+dy*len/mag}
  let k=clamp((mag-5)/(len-5),0,1)/Math.max(1,mag);
  t.h=dx*k;t.v=dy*k
 });
 for(let ev of ['pointerup','pointercancel','lostpointercapture'])screen.addEventListener(ev,e=>{
  if(e.pointerId!==touch?.id)return;
  if(ev==='pointerup'&&touch.whale&&s.whaleBonus<=age){
   s.whaleBonus=age+9;s.stars+=5;s.rush=3;
   tip('クジラの贈り物　★ +5',2.5,true);burst('#91faff');
   beep(199,.66,'sine',.092,0,510);beep(510,.72,'sine',.055,.6,215)
  }
  touch=null
 });
 function input(e){
  let key=e.code;
  if(mode==='atlas'){
   if(key==='Escape'||key==='KeyM'){e.preventDefault();if(!e.repeat)closeChart()}
   return true
  }
  if(mode==='rest'){if((key==='Escape'||key==='KeyP')&&!e.repeat)$('primary').click();return true}
  if(!flying())return false;
  if(key==='Space'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return true;
  if(/^(Arrow|Key[WASD]|Space|Shift)/.test(key)){
   e.preventDefault();keys.add(key);
   if(!e.repeat&&/^(Space|Shift)/.test(key))boost()
  }else if(!e.repeat){
   const fn={Escape:pause,KeyP:pause,KeyM:chart,KeyC:toggleCamera,KeyH:hold,KeyF:pilot}[key];
   if(fn){e.preventDefault();fn()}
  }
  return true
 }
 function discover(p){
  p.inside=true;
  const fresh=!seen(p.i);
  if(p.i===0)s.petals=5;
  if(p.i===1)s.gale=age+7;
  if(p.i===6)s.skyShow=7.5;
  if(fresh){
   bits|=1<<p.i;save('stamps',bits);
   if(p.i===6){save('crown',1);s.celebrate=5.7}
   burst('#ffed87');
   [523,659,784,1046,1318].forEach((f,j)=>beep(f,.52,'sine',.062,j*.094));
   tip(p.i===6?'天空の城を発見！':count()===6?'6島発見！　天空の城が出現':'✦ '+p.name+'を発見！　'+count()+' / 6',3.2,true)
  }else{tip(p.name+'に到着！',2.55);beep(784,.29)}
  if(p.i===s.index||count()===6&&fresh){
   let next;
   for(let i=1;i<=6;i++){
    const k=(p.i+i)%6;
    if(!seen(k)){next=k;break}
   }
   if(next===undefined)next=!seen(6)?6:(p.i+1)%7;
   if(s.auto){s.reached=p.i;s.dwell=age+(p.i===6?6:3.2);s.v=0}
   islands[next].inside=false;setCourse(next)
  }
 }
 function collect(gem){
  gem.got=true;s.stars++;let rush=++s.chain%3===0;
  if(rush)s.rush=Math.max(s.rush,2.2);
  beep([660,830,990][(s.chain-1)%3],.29,'sine',.07);if(rush)beep(1320,.4,'sine',.05,.1);
  s.spark={t:age,str:rush?'追い風！':'★ +1'};
  burst(rush?'#b6fff2':'#fff88f')
 }
 function step(dt){
  age+=dt;if(age>=toast)$('cue').hidden=true;
  if(age>=s.expiry)setText('tips','');
  if(s.celebrate>0){s.celebrate-=dt;if(s.celebrate<=0){final();return}}
  const key=(...codes)=>codes.some(c=>keys.has(c))?1:0;
  let stick=(touch?.h||0)+key('ArrowRight','KeyD')-key('ArrowLeft','KeyA'),
      lift=(touch?.v||0)+key('ArrowUp','KeyW')-key('ArrowDown','KeyS');
  if(abs(stick)+abs(lift)>.025){s.auto=false;s.dwell=0}
  if(!s.hinted&&age>3.5&&age<4.6&&s.index===0&&age>s.expiry){
   s.hinted=true;tip('虹の輪をくぐると一気に加速！',2.2)
  }
  const waiting=s.auto&&age<s.dwell,tar=waiting?islands[s.reached]:dest(),d=distance(tar);
  let diff=wrap(angleTo(tar)-s.yaw);
  if(s.auto){
   stick=clamp(diff*1.62,-.83,.83);
   const fraction=waiting?1:clamp(1-(d-18)/Math.max(s.startD,1),0,1);
   lift=clamp((mix(s.startY,tar.y+13,fraction)-s.y)*.125,-.82,.82)
  }
  s.turn=mix(s.turn,clamp(stick,-1,1)*1.53,1-exp(-7*dt));
  s.climb=mix(s.climb,clamp(lift,-1,1)*16,1-exp(-5*dt));
  s.yaw=wrap(s.yaw+s.turn*dt);
  s.bank=mix(s.bank,-s.turn*.042,1-exp(-3.7*dt));
  if(boostPointer!==null||key('Space','ShiftLeft','ShiftRight'))s.rush=1;
  s.rush=Math.max(0,s.rush-dt);
  let speed=s.rush>0||s.gale>age?29:13.25;
  if(s.auto){
   speed*=clamp(1-abs(diff)*.61,.09,1)*clamp((d-25)/32,.42,1);
   if(d<44&&abs(s.y-tar.y-13)>21&&d>26)speed=0
  }
  if(s.hold||waiting)speed=0;
  s.v=mix(s.v,speed,1-exp(-4*dt));s.meters+=s.v*dt;
  s.zoom=mix(s.zoom,clamp((s.v-14)/15,0,1),1-exp(-4*dt));
  s.x+=sin(s.yaw)*dt*s.v;s.z+=cos(s.yaw)*dt*s.v;
  s.y=clamp(s.y+dt*s.climb,4,145);
  if(hypot(s.x,s.z)>385&&!s.auto&&!s.hold){
   const closest=[...track()].sort((a,b)=>distance(a)-distance(b))[0];
   direct(closest.i);tip('島へ戻る風に乗った！',2)
  }
  for(let p of track()){
   let near=distance(p),r=p.i===6?50:38;
   if(!p.inside&&near<=r&&(abs(s.y-p.y-13)<34||near<26))discover(p);
   if(p.inside&&near>r+16)p.inside=false;
   if(near<r+2&&!p.inside&&abs(s.y-p.y-13)>=34&&s.index===p.i&&!s.auto&&age>s.expiry)
    tip(s.y>p.y+13?'少し降りて島に近づこう':'高度を上げて島へ',1.45);
   // Ride a soft updraft when flying over a landmark.
   let reach=p.i===6?46:34,cap=p.y+p.height*p.size+6;
   if(near<reach){
    let amount=clamp((reach-near)/(reach*.6),0,1);
    s.y=Math.max(s.y,mix(4,cap,amount*amount*(3-2*amount)))
   }
  }
  for(let star of s.trail){
   if(!star.got&&hypot(star.x-s.x,star.y-s.y,star.z-s.z)<8.8)collect(star)
  }
  for(let r of arches){
   if(r.cool>age)continue;
   const dx=s.x-r.x,dz=s.z-r.z,side=dx*cos(r.angle)-dz*sin(r.angle),along=dx*sin(r.angle)+dz*cos(r.angle);
   if(abs(along)<2.1&&hypot(side,s.y-r.y)<8.25){
    let before=rings;rings|=1<<r.i;save('rainbows',rings);
    r.cool=age+10;s.rush=4.5;s.stars+=10;s.colors=age+5;
    if(before!==63&&rings===63)s.skyShow=5;
    tip(rings===63&&before!==63?'虹の軌跡を解放！':'虹の輪 '+rainbowCount()+' / 6　★ +10',2.3,true);
    burst('#afffee');[523,659,784,1047,1318,1568].forEach((f,i)=>beep(f,.31,'sine',.07,i*.055))
   }
  }
  s.petals=Math.max(0,s.petals-dt);s.skyShow=Math.max(0,s.skyShow-dt);
  const dark=Math.max(...[3,4,5,6].map(i=>i===6&&!unlocked()?0:clamp((153-distance(islands[i]))/96,0,1)*(i===5?.77:1)));
  s.night=mix(s.night,dark,1-exp(-1.7*dt))
 }
 function backdrop(f,pitch,bank){
  const yaw=s.yaw,night=s.night,cy=H*.48-f*Math.tan(pitch)+(s.y-42)*.00072*H;
  const w=Math.max(1.34*H*3,1.54*W),h=w/3;
  sky.save();sky.translate(W/2,cy);sky.rotate(-bank*.6);
  sky.fillStyle='#207bd9';sky.fillRect(-W,-H,W*2,H*2);
  if(horizon.naturalWidth){
   const x0=-w*(.49+yaw/PI);
   for(let j=-1;j<=2;j++){
    let x=x0+j*w;
    if(x>w*.55||x+w<-w*.55)continue;
    sky.save();sky.translate(x+(j%2?w:0),0);if(j%2)sky.scale(-1,1);
    sky.drawImage(horizon,0,-h*.538,w+1,h);
    sky.translate(0,h*.921);sky.scale(1,-1);sky.drawImage(horizon,0,-h*.538,w+1,h);
    sky.restore()
   }
  }
  sky.restore();
  let haze=sky.createLinearGradient(0,0,0,H);
  haze.addColorStop(0,'#3469cc00');haze.addColorStop(.65,'#ffddd224');haze.addColorStop(1,'#abaedf');
  sky.fillStyle=haze;sky.fillRect(0,0,W,H);
  if(night<.006)return;
  let dusk=sky.createLinearGradient(0,0,0,H);
  dusk.addColorStop(0,'#071641');dusk.addColorStop(.35,'#212563ee');dusk.addColorStop(.7,'#6555afa6');dusk.addColorStop(1,'#193c7890');
  sky.globalAlpha=night;sky.fillStyle=dusk;sky.fillRect(0,0,W,H);
  for(let [u,v,k] of glitter){
   sky.globalAlpha=night*(.66+.34*sin(3*age+u*45));
   sky.fillStyle='#fff9e6';star(sky,(u-yaw/TAU+1)%1*W,v*H,.64+k*k*2.1,4);sky.fill()
  }
  if(distance(islands[4])<165){
   sky.globalCompositeOperation='lighter';
   const amount=clamp((165-distance(islands[4]))/100,0,1);
   for(let j=0;j<3;j++){
    let glow=sky.createLinearGradient(0,0,0,H*.43);
    glow.addColorStop(0,'#0fceb900');glow.addColorStop(1,j===1?'#878afe':'#23efbe');
    sky.fillStyle=glow;sky.globalAlpha=.31*night*amount;
    sky.beginPath();sky.moveTo(0,0);
    for(let i=0;i<=80;i++){
     let a=i/80;sky.lineTo(W*a,H*(.16+.055*j+.08*sin(a*6+age*.45+j*.72)+.04*sin(a*12+age*.5)))
    }
    sky.lineTo(W,0);sky.fill()
   }
   sky.globalCompositeOperation='source-over'
  }
  for(let j=0;j<3;j++){
   let a=(age*.39+j*.35)%1;
   if(a>.32)continue;
   sky.globalAlpha=night*sin(PI*a/.32);
   sky.strokeStyle='#e8ffff';sky.lineWidth=1.7;sky.beginPath();
   sky.moveTo((.35+j*.32-a*1.2)*W,a*.83*H);sky.lineTo((.27+j*.32-a*1.2)*W,(a*.83+.054)*H);sky.stroke()
  }
  sky.globalAlpha=1
 }
 function render(){
  const co=cos(s.yaw),si=sin(s.yaw),bob=.35*sin(age*1.69),light=s.night;
  const f=Math.min(W*1.06,H*.925)*(1-.159*s.zoom);
  const behind=first?0:Math.max(16.7,30*f/H),up=first?0:Math.min(11.7,behind*.48);
  const pitch=first?.037-s.climb*.004:.182-s.climb*.0026;
  const rise=s.y+bob+up;
  const pos=(X,Y,Z)=>[(X-s.x)*co-(Z-s.z)*si,Y-rise,(X-s.x)*si+(Z-s.z)*co+behind];
  const projected=(X,Y,Z)=>world.project(...pos(X,Y,Z));
  const visible=([x,y,q,d],r)=>d>3&&x>-q*r&&x<W+q*r&&y>-q*r&&y<H+q*r;
  const draw=(mesh,x,y,z,k=1,a=0,b=0)=>world.draw(mesh,...pos(x,y,z),k,a-s.yaw,b);
  const fog=[.97-.59*light,.815-.44*light,.814-.17*light];
  world.begin(f,pitch,s.bank,W*.5,H*.475,485,fog);
  backdrop(f,pitch,s.bank);
  const cloudsInView=[];
  for(let c of mist){
   let r=projected(c.x,c.y,c.z),d=r[3];
   if(d<8||d>330||!visible(r,c.w*.55))continue;
   cloudsInView.push([c,r])
  }
  cloudsInView.sort((a,b)=>b[1][3]-a[1][3]);
  for(let [c,[x,y,q,d]] of cloudsInView){
   let im=clouds[c.i%3],w=q*c.w;
   if(!im.naturalWidth)continue;
   sky.globalAlpha=clamp((330-d)/125,0,.92)*clamp((d-8)/36,0,1)*(1-.57*light);
   sky.drawImage(im,x-w/2,y-w*.27,w,w*.54)
  }
  sky.globalAlpha=1;
  for(let item of tiny){
   let p=projected(item.x,item.y,item.z);
   if(p[3]>32&&p[3]<(world.hardware?410:255)&&visible(p,18))
    draw(m.isles[item.i%3],item.x,item.y,item.z,.8+.35*sin(item.i),item.i)
  }
  const marked=[];
  for(let p of [...track()].sort((a,b)=>a.i===s.index?-1:b.i===s.index?1:distance(a)-distance(b))){
   let k=p.size,h=p.y+sin(age*.85+p.i)*.41,angle=p.angle;
   let [u,v,q,d]=projected(p.x,h,p.z);
   if(d<6||d>488||!visible([u,v,q,d],57))continue;
   if(distance(p)<32&&s.y>p.y+25&&d<behind*.74)continue;
   let model=p.i===3?m.isles[2]:craft[p.kind];
   draw(model,p.x,h,p.z,k,angle);
   if(p.i===1)draw(craft.rotor,p.x-2.75*k*sin(angle),h+7.65*k,p.z-2.75*k*cos(angle),k,angle,age*.87);
   if(p.i===2){
    draw(craft.arc,p.x+5*sin(angle),h,p.z+5*cos(angle),k,angle);
    for(let j=0;j<3;j++){
     let a=angle-1.25+j*1.87;
     draw(craft.fall,p.x-9.6*k*sin(a),h+sin(5*age+j)*.31,p.z-9.6*k*cos(a),k,a)
    }
   }
   if(p.i===5||p.i===6){
    let n=world.hardware?36:19;
    for(let i=0;i<n;i++){
     let a=TAU*i/n+age*.09,r=23+sin(i*5.66)*9;
     draw(craft.lantern,p.x+r*cos(a),h-8+(i*13+age*4)%51,p.z+r*sin(a),.76+.46*sin(i*1.3))
    }
   }
   if(p.i===3){
    let [cx,cy,r]=projected(p.x,h+11.2*k,p.z);
    if(r>0){
     let rad=clamp(r*8,8,180),lens=sky.createRadialGradient(cx,cy,0,cx,cy,rad);
     lens.addColorStop(0,'#fff9a9');lens.addColorStop(1,'#ffe69200');sky.fillStyle=lens;sky.fillRect(cx-rad,cy-rad,2*rad,2*rad)
    }
   }
   let target=p.i===s.index,top=projected(p.x,h+p.height*k,p.z)[1]-53;
   let left=clamp(u,62,W-62),yy=Math.max(H<500?51:83,top);
   if(d>34&&d<(target?480:310)&&u>12&&u<W-12&&yy<H*.67&&v>yy+31&&
     !marked.some(([a,b])=>abs(a-left)<130&&abs(b-yy)<48)&&marked.length<(W<550?2:3)){
    p.tag.style.transform='translate3d('+left+'px,'+yy+'px,0) translateX(-50%)';
    p.tag.className='tag'+(target?' focus':'')+(seen(p.i)?' seen':'');
    marked.push([left,yy,p.i])
   }
  }
  for(let p of islands)p.tag.hidden=!marked.some(t=>t[2]===p.i);
  // Flukes and flippers pivot separately as the whale crosses the route.
  let a=age*.085-.32,wx=sin(a)*132,wz=cos(a)*86,wy=56+sin(age*.69)*2.5;
  const proj=projected(wx,wy,wz);s.whale=null;
  if(visible(proj,26)&&hypot(wx-s.x,wy-s.y,wz-s.z)>18){
   let angle=atan2(sin(a)*86,cos(a)*132),k=2.45,roll=.11*cos(age*.69);
   draw(craft.whale,wx,wy,wz,k,angle,roll);
   draw(craft.tail,wx-6.76*k*cos(angle)*cos(roll),wy-6.76*k*sin(roll),wz+6.76*k*sin(angle)*cos(roll),k,angle,roll+.45*sin(2.2*age));
   draw(craft.fins,wx+k*.82*cos(angle),wy-.79*k,wz-k*.82*sin(angle),k,angle,roll+.28*sin(1.8*age));
   s.whale={x:proj[0],y:proj[1],w:Math.max(26,(6+13*abs(cos(angle-s.yaw)))*proj[2]),h:Math.max(22,proj[2]*7)};
  }
  for(let b of fleet){
   let xx=b.x+sin(age*.2+b.i)*5,yy=b.y+sin(age*.54+b.i)*1.7;
   let p=projected(xx,yy,b.z);
   if(p[3]<10||p[3]>260||!visible(p,8))continue;
   draw(m.other[b.i%4],xx,yy,b.z,1.43,b.i+.25*age,sin(b.i+age)*.054)
  }
  for(let r of arches){
   if(age<r.cool)continue;
   let p=projected(r.x,r.y,r.z);
   if(p[3]>174||!visible(p,12))continue;
   draw(craft.gate,r.x,r.y,r.z,1,r.angle);
   draw(m.star,r.x,r.y,r.z,1.58,s.yaw+.61*sin(age*2.4),.18*sin(age*3));
   for(let i=0;i<10;i++){
    let a=TAU*i/10+age;
    draw(m.light,r.x+8.6*cos(a)*cos(r.angle),r.y+8.6*sin(a),r.z-8.6*cos(a)*sin(r.angle),1.8)
   }
  }
  for(let r of s.trail){
   if(r.got)continue;
   let y=r.y+.58*sin(age*2+r.id),p=projected(r.x,y,r.z);
   if(!visible(p,5)||p[3]>216)continue;
   draw(m.star,r.x,y,r.z,1.56+.11*cos(age*4),s.yaw+.7*sin(age*2.4+r.id),sin(age+r.id)*.2);
   for(let i=0;i<4;i++){
    let t=age*1.61+i*PI*.5;
    draw(m.light,r.x+2*cos(t),y+1.8*sin(t),r.z+sin(t),.7+.2*cos(age))
   }
  }
  if(!first)world.draw(m.player[selected],0,-up,behind,1,.24*sin(age*.72)-s.turn*.38,-s.turn*.157,.088+Math.max(0,s.climb)*.021+.22*s.zoom);
  world.end();if(first)basket()
 }
 function effects(dt){
  const bright=s.zoom;
  if(rings===63||s.colors>age){
   const colors=['#ff7582','#ffaf30','#fff379','#67ffb1','#5adfff','#c39bff'];
   for(let i=0;i<84;i++){
    let t=(age*1.3+i*.671)%1,side=i%2===0?1:-1;
    g.globalAlpha=.88*sin(t*PI);g.fillStyle=colors[i%6];
    star(g,W/2+side*unit*(.04+t*t*.52)+sin(i+4*t)*11,H*(first?.74:.75)+t*H*.24+cos(i*3)*14,2+t*3,4);g.fill()
   }
   g.globalAlpha=1
  }
  for(let i=0;i<62;i++){
   let t=(i*.4184+s.meters*.0077+age*.073)%1,a=i*24.731;
   let r=unit*.08+t*t*Math.max(W,H)*.76,x=W*.5+cos(a)*r,y=H*.46+sin(a)*r;
   g.globalAlpha=sin(t*PI)*(.63+.28*bright);
   if(bright>.08&&i%3){
    g.lineWidth=1.4;g.strokeStyle='#eeffff';g.beginPath();g.moveTo(x,y);
    g.lineTo(x+cos(a)*r*.28*bright,y+sin(a)*r*.28*bright);g.stroke()
   }else{g.fillStyle='#fff8cd';star(g,x,y,(i%5?.72:1.52)*(1+1.8*t),4);g.fill()}
  }
  g.globalAlpha=1;
  if(s.petals>0||distance(islands[0])<72){
   g.globalAlpha=clamp(Math.max(s.petals,(72-distance(islands[0]))/23),0,.95);
   for(let i=0;i<54;i++){
    let x=W*((i*.633+age*.059)%1)+cos(i+age)*14,y=H*((i*.273+age*(.13+i%5*.014))%1.1-.07);
    g.fillStyle=i%2?'#ffacd5':'#ffe7f3';
    g.beginPath();g.ellipse(x,y,4+2*sin(i),2.2,age*2+i,0,TAU);g.fill()
   }
   g.globalAlpha=1
  }
  for(let p of fx){
   p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=160*dt;
   g.globalAlpha=clamp(p.t*3,0,1);g.fillStyle=p.color;star(g,p.x,p.y,Math.max(0,p.t*8+.8),4);g.fill()
  }
  fx=fx.filter(p=>p.t>0);g.globalAlpha=1;
  if(s.spark&&age-s.spark.t<1.03){
   let t=age-s.spark.t;
   g.save();g.textAlign='center';g.globalAlpha=clamp((1.03-t)*2.6,0,1);g.lineJoin='round';g.lineWidth=5;
   g.font='italic 900 '+clamp(unit*.06,22,38)+'px system-ui';g.strokeStyle='#45204c';g.fillStyle='#ffec74';
   g.strokeText(s.spark.str,W*.5,H*(.5-.087*t));g.fillText(s.spark.str,W*.5,H*(.5-.087*t));g.restore()
  }
  if(s.skyShow>0&&(!s.nextFire||age>s.nextFire)){
   s.nextFire=age+.41;
   const u=.13+.74*rnd(),v=.14+.24*rnd(),col=['#fff171','#96fff9','#ff9eca','#ffcf78'][Math.floor(rnd()*4)];
   beep(240,.28,'triangle',.026,0,65);
   for(let i=0;i<51;i++){
    let a=TAU*i/51,speed=.1+.174*rnd();
    s.burst.push({x:u*W,y:v*H,vx:unit*speed*cos(a),vy:unit*speed*sin(a),t:.69+rnd()*.56,col})
   }
  }
  g.lineWidth=2;
  for(let b of s.burst){
   b.t-=dt;b.vy+=unit*dt*.18;b.x+=dt*b.vx;b.y+=dt*b.vy;
   g.globalAlpha=clamp(b.t*2,0,1);g.strokeStyle=b.col;g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x-b.vx*.075,b.y-b.vy*.075);g.stroke()
  }
  s.burst=s.burst.filter(b=>b.t>0);g.globalAlpha=1;
  if(touch){
   g.strokeStyle='#ffffffbc';g.lineWidth=2;g.fillStyle='#1629615f';circle(g,touch.ox,touch.oy,clamp(unit*.127,44,88));g.fill();g.stroke();
   g.fillStyle='#ffffffe0';circle(g,touch.x,touch.y,15);g.fill()
  }
 }
 function frame(dt){
  let t=dt;while(t>0&&flying()){let q=Math.min(.016,t);step(q);t-=q}
  render();effects(dt);stats();$('gust').classList.toggle('active',s.zoom>.2)
 }
 return {frame,input,start,pause}
})();
