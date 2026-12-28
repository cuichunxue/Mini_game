'use strict';
const $=id=>document.getElementById(id),sel=s=>document.querySelector(s),fmt=n=>String(Math.round(n)).padStart(7,'0');
let best=0,mode='title',g,last=0,nextHome=0,drag=null,keys=new Set(),oldBest;
try{best=Number(localStorage.novaStrikeHi)||0}catch{}
$('record').textContent=fmt(best);
const setText=(el,t)=>{if(el.textContent!==t)el.textContent=t};
const show=(id,b)=>$(id).hidden=!b;
function icon(id,name,title){
 const b=$(id);b.querySelector('use').setAttribute('href','#'+name);b.title=title;b.setAttribute('aria-label',title);
}
function audioIcon(){icon('audio',AudioFX.muted?'mute':'sound',AudioFX.muted?'音をオンにする':'音をオフにする')}
audioIcon();
$('audio').onclick=()=>{AudioFX.toggle();audioIcon();$('audio').blur()};
const root=document.documentElement,full=()=>document.fullscreenElement||document.webkitFullscreenElement;
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)show('expand',false);
$('expand').onclick=async()=>{
 try{if(full())await(document.exitFullscreen||document.webkitExitFullscreen).call(document);
 else await(root.requestFullscreen||root.webkitRequestFullscreen).call(root)}
 catch{show('expand',false)}
 $('expand').blur()
};
function fullIcon(){icon('expand',full()?'min':'full',full()?'全画面を終了':'全画面');resize()}
document.addEventListener('fullscreenchange',fullIcon);document.addEventListener('webkitfullscreenchange',fullIcon);
function clearInput(){keys.clear();drag=null;if(g?.free)Flight.release()}
function dialog(kind){
 clearInput();mode=kind;
 const guide=kind==='guide',pause=kind==='pause',win=kind==='win',end=win||kind==='loss';
 show('guide',guide);show('stats',end);show('close',!end);show('sub',!guide);
 $('caption').textContent=guide?'操作方法':pause?'一時停止':win?'地球防衛成功':'作戦失敗';
 $('eyebrow').textContent=guide?'HOW TO PLAY':pause?'PAUSED':win?'MISSION COMPLETE':'GAME OVER';
 sel('#confirm span').textContent=guide?'タイトルに戻る':pause?(g?.free?'飛行を再開':'戦闘を再開'):'もう一度出撃';
 if(end){
  $('finalPts').textContent=fmt(g.score);$('newBest').textContent=g.score>oldBest?'NEW HIGH SCORE':'SCORE';
  $('recap').textContent='WAVE 0'+g.wave+'　／　撃破数 '+g.kills+'　／　最大 '+g.highCombo+' 連撃';
  AudioFX.fx(kind);
 }
 for(let id of ['home','hud','cruise','tools'])$(id).inert=true;
 show('veil',true);$('panel').scrollTop=0;$('confirm').focus({preventScroll:true});
}
function hideDialog(){
 show('veil',false);
 for(let id of ['home','hud','cruise','tools'])$(id).inert=false;
 document.activeElement?.blur()
}
function title(){
 hideDialog();clearInput();mode='title';g=null;show('cruise',false);show('view',false);$('game').classList.remove('free');
 $('game').classList.remove('flying');show('hud',false);show('stop',false);show('home',true);
 $('record').textContent=fmt(best);homeFX(performance.now()/1000)
}
function pause(){if(mode==='play'&&!g.ending){dialog('pause');AudioFX.fx('ui')}}
function resume(){hideDialog();mode='play';last=performance.now();AudioFX.play();AudioFX.fx('ui')}
function confirmAction(){if(mode==='guide'){AudioFX.fx('ui');title()}else if(mode==='pause')resume();else launch()}
$('confirm').onclick=confirmAction;$('sub').onclick=title;$('close').onclick=confirmAction;
$('how').onclick=()=>{AudioFX.unlock();AudioFX.fx('ui');dialog('guide')};
$('stop').onclick=pause;$('start').onclick=launch;
function launch(){
 $('field').setAttribute('aria-label','地球軌道上の戦闘エリア');
 AudioFX.play(true);AudioFX.fx('start');hideDialog();clearInput();oldBest=best;
 $('game').classList.add('flying');show('home',false);show('hud',true);show('stop',true);
 g={gate:null,gateAt:3.6,gates:0,rapid:0,camX:0,camY:0,tilt:0,time:0,wave:1,clock:0,score:0,combo:0,highCombo:0,kills:0,streak:0,energy:0,cool:0,hurt:0,shake:0,burst:0,
 p:{kind:'player',u:.5,v:.72,z:19,scale:.9,bank:0,cd:0,spin:0,trail:[],pitch:.21,roll:0,yaw:0,hp:100,inv:0,tx:.5,ty:.69,boost:1},
 enemies:[],shots:[],bullets:[],fx:[],target:null,rocks:makeRocks(),laser:null,boss:null};
 mode='play';last=performance.now();
 $('hint').textContent=matchMedia('(pointer:coarse)').matches?'ドラッグで飛行 ・ ROLL で回避':'ドラッグ / WASD で飛行 ・ Shift で回避';
 $('hint').style.opacity=1;beginWave(1);updateHUD();render(g,0);
}
function announce(main,sub,alert=false){
 $('notice').className='';void $('notice').offsetWidth;
 sel('#notice b').textContent=main;sel('#notice span').textContent=sub;
 $('notice').className=alert?'show alert':'show'
}
function beginWave(n){
 g.gateAt=g.time+3.6;g.wave=n;g.clock=0;g.added=0;g.nextSpawn=n===3?.48:.19;g.nextWave=0;
 g.p.hp=Math.min(100,g.p.hp+20);
 if(n<3)announce('WAVE 0'+n,n===1?'敵編隊を迎撃せよ':'重装部隊を突破せよ');
 else{announce('WARNING','巨大戦艦ガルーダ接近',true);AudioFX.fx('warning')}
 $('wave').textContent='WAVE 0'+n;
 document.querySelectorAll('.track i').forEach((e,i)=>e.classList.toggle('done',i<n));
 show('bossBar',n===3);sel('#bossBar i').style.width='100%';
}
function updateHUD(){
 let p=g.p;
 setText($('pts'),fmt(g.score));setText($('hp'),String(p.hp));setText($('chain'),g.combo>1?g.combo+' COMBO':'');
 const roll=$('roll');
 roll.classList.toggle('cooling',p.cd>0);
 roll.style.setProperty('--ready',100*(1-p.cd/1.65)+'%');
 setText(sel('#roll em'),p.cd>0?p.cd.toFixed(1)+'s':matchMedia('(pointer:coarse)').matches?'回避':'SHIFT');
 const bonus=$('bonus');bonus.hidden=!(g.rapid>0);
 if(!bonus.hidden)setText(bonus,'高速連射　'+g.rapid.toFixed(1)+'s');
 let high=g.energy>=100;
 setText($('charge'),high?'GO':Math.floor(g.energy)+'%');
 sel('#life i').style.width=p.hp+'%';$('life').classList.toggle('critical',p.hp<=30);
 sel('#burst i').style.width=g.energy+'%';$('burst').classList.toggle('ready',high);
 setText(sel('#burst small'),high?(matchMedia('(pointer:coarse)').matches?'タップで発動':'SPACE で発動'):'');
 $('burst').setAttribute('aria-disabled',String(!high));
 if(g.boss)sel('#bossBar i').style.width=100*clamp(g.boss.hp/g.boss.max)+'%';
}
function points(n){
 g.score+=n;if(g.score>best){best=g.score;try{localStorage.novaStrikeHi=String(best)}catch{}}
}
function charge(amount){
 if(g.energy>=100||g.ending)return;
 g.energy=Math.min(100,g.energy+amount);if(g.energy>=100)AudioFX.fx('ready')
}
function birth(kind,i,slot,group=0){
 const boss=kind==='boss',heavy=kind==='heavy',hp=boss?255:heavy?12:g.wave===1?5:6;
 const col=(slot-2)*.154;
 let u=.5+col,v=.255+Math.abs(slot-2)*.056;
 if(group%3===1)v=.405-Math.abs(slot-2)*.066;
 if(group%3===2)v=.24+(slot%2)*.16;
 const q={kind,age:0,z:180,scale:boss?2.5:heavy?1.72:1.42,hp,max:hp,
 u:.5+col*.27,v:.332,baseX:u,baseY:v,phase:i*.91,group,slot,
 startX:group%3===0?.5+col*.27:group%3===1?-.05:1.05,
 startY:group%3===0?.34:.23+slot*.072,fly:rand(48,68),
 cool:boss?2.8:1.55+(slot*.44+i*.13)%1.95+Math.random()*.45,
 roll:0,yaw:0,pitch:0,flash:0,salvo:0,beam:5.3,escort:8.5};
 if(boss){q.u=.5;q.v=.22;g.boss=q}
 g.enemies.push(q)
}
function spawn(){
 const n=g.wave;
 if(n===3){if(!g.boss&&g.clock>g.nextSpawn)birth('boss',0,2);return}
 const total=n===1?15:25;
 if(g.added<total&&g.clock>=g.nextSpawn&&g.enemies.length<7){
  let i=g.added++,k=i%5;
  birth((n===2&&(k===2||i%7===0))?'heavy':'scout',i,[2,0,4,1,3][k],Math.floor(i/5));
  g.nextSpawn=g.clock+(k===4?(n===1?3.25:3.7):.22)
 }
 if(g.added===total&&g.enemies.length===0){
  g.gate=null;g.nextWave=g.clock+2.45;g.bullets=[];g.shots=[];g.target=null;
  announce('WAVE CLEAR','シールド回復 ＋20');AudioFX.fx('ready');points(1500*n)
 }
}
function aimedShot(e,dx,dy,life,aimed=true,side=0){
 g.bullets.push({t:0,life,sx:e.u+side*e.scale*F/(e.z*W),sy:e.v,tx:g.p.u+dx*D/W,ty:g.p.v+dy*D/H,aimed})
}
function enemies(dt){
 const n=g.wave;
 for(const e of g.enemies){
  e.age+=dt;e.cool-=dt;e.flash=Math.max(0,e.flash-dt);
  let a=e.age;
  if(e.kind==='boss'){
   let k=1-Math.pow(1-clamp(a/3.75),3),phase=e.hp/e.max<.46;
   e.z=mix(185,36+Math.cos(a*1.2)*3,k);e.v=.235+k*(.069+.046*Math.sin(a*1.55));
   e.u=.5+Math.sin(a*.81)*(W<H?.145:.205)*k;
   e.u-=g.camX*.47;e.v-=g.camY*.5;
   e.yaw=-.3*Math.cos(a*.81);e.roll=.13*Math.sin(a*1.65);e.pitch=.16+.09*Math.cos(a);
   e.beam-=dt;e.escort-=dt;
   if(e.escort<=0&&e.hp>28){e.escort=8;for(let s of [0,4])birth('scout',s,s,3)}
   if(e.beam<=0){
    e.beam=phase?4.35:6.9;
    g.laser={boss:e,x:g.p.u,y:g.p.v,ttl:1.8,rad:.105,firing:false};AudioFX.fx('warning')
   }
   if(e.cool<=0){
    let speed=phase?.97:1.28;
    e.cool=phase?1.12:1.6;e.salvo++;
    if(e.salvo%2===0){for(let j=-2;j<=2;j++)aimedShot(e,j*.145,.06*Math.abs(j),speed,j===0,j*.45)}
    else for(let j of [-1,1])aimedShot(e,j*.028,0,speed,true,j*1.41)
   }
  }else{
   const k=1-Math.pow(1-clamp(a/1.5),3);
   let x=e.baseX+Math.sin(a*1.32+e.phase)*.076,y=e.baseY+.065*Math.sin(a*1.89+e.phase);
   const dive=Math.pow(Math.max(0,Math.sin(a*1.44+e.phase)),3)*clamp((a-1.9)*.65);
   e.z=mix(186,e.fly+9*Math.cos(a*1.6+e.phase)-dive*17,k);
   e.u=mix(e.startX,x,k);e.v=mix(e.startY,y+dive*.1,k);
   e.u-=g.camX*.66;e.v-=g.camY*.74;
   e.roll=Math.cos(a*1.32+e.phase)*.48+(1-k)*.8;e.pitch=.14+.16*Math.sin(a*1.32+e.phase);
   e.yaw=(e.u-.5)*.74+.21*Math.cos(a*2+e.phase);
   if(e.cool<=0){
    const speed=(n===1?1.55:1.29)+rand(-.11,.16);
    aimedShot(e,rand(-.028,.028),rand(-.015,.015),speed);
    if(e.kind==='heavy')for(let d of [-1,1])aimedShot(e,d*.137,.01,speed,false);
    e.cool=rand(2.2,3.15)
   }
  }
 }
 if(g.laser){
  const L=g.laser;L.ttl-=dt;
  if(L.ttl<.45){
   if(!L.firing){L.firing=true;g.shake=6;AudioFX.fx('laser')}
   if(Math.hypot((L.x-g.p.u)*W,(L.y-g.p.v)*H)<D*L.rad)damage(25)
  }
  if(L.ttl<=0)g.laser=null
 }
}
function sparks(u,v,r,count,hit=false){
 for(let i=0;i<count;i++){
  let f=rand(0,TAU),v0=rand(.3,3.55)*r;
  g.fx.push({type:'spark',x:u,y:v,vx:Math.cos(f)*v0,vy:Math.sin(f)*v0,r:rand(.001,.0048),t:0,life:rand(.19,.76),c:hit?'#43e8ff':i%3===0?'#ff4216':i%3===1?'#ffe28d':'#ff8127'})
 }
}
function boom(u,v,r,large=false){
 sparks(u,v,r,large?48:21);
 g.fx.push({type:'flash',x:u,y:v,r,t:0,life:large?.78:.45,c:'#ff490b'});
 g.shake=Math.max(g.shake,large?9:2.6);AudioFX.fx('boom')
}
function hit(e,dmg,burst=false){
 if(e.hp<=0||g.ending)return;
 e.hp-=dmg;e.flash=.048;
 if(!burst){charge(e.kind==='boss'?.72:.57);sparks(e.u+rand(-.012,.012),e.v,.039,4,true)}
 if(e.hp<=0){
  const boss=e.kind==='boss';
  g.combo++;g.highCombo=Math.max(g.highCombo,g.combo);g.streak=3.25;g.kills++;
  if(!burst)charge(e.kind==='heavy'?11:8);
  const n=(boss?25000:e.kind==='heavy'?1300:500)+Math.min(15,g.combo-1)*100;
  points(n);boom(e.u,e.v,boss?.26:e.kind==='heavy'?.129:.087,boss);
  g.fx.push({type:'points',label:'+'+n,x:e.u,y:e.v-.025,t:0,life:.84});
  g.enemies=g.enemies.filter(a=>a!==e);
  if(boss){
   points(g.p.hp*100);g.ending='win';g.count=2.25;g.bullets=[];g.laser=null;g.shots=[];
   g.enemies=[];g.target=null;show('bossBar',false);$('notice').className=''
  }
 }
}
function damage(n){
 if(g.p.inv>0||g.ending)return;
 const p=g.p;p.hp=Math.max(0,p.hp-n);p.inv=1.05;g.combo=0;g.hurt=.34;g.shake=8;
 charge(6);sparks(p.u,p.v,.16,21);AudioFX.fx('damage');
 if(p.hp<=0){boom(p.u,p.v,.2,true);g.ending='loss';g.count=1.33;g.shots=[];g.bullets=[];g.laser=null}
}
function burst(){
 if(mode!=='play'||g.energy<100||g.ending)return;
 g.energy=0;g.burst=1.4;g.shake=8;g.bullets=[];g.laser=null;g.p.inv=2.3;
 announce('NOVA BURST','全方位攻撃');AudioFX.fx('burst');
 for(const e of g.enemies.slice())hit(e,e.kind==='boss'?38:30,true);
 g.shots.length=0;g.target=null;updateHUD()
}
$('burst').onclick=()=>{burst();$('burst').blur()};
function updateShots(dt){
 const p=g.p;let near=null,dist=100;
 for(const e of g.enemies){
  if(e.age<(e.kind==='boss'?2:.43))continue;
  let d=Math.hypot((e.u-p.u)*1.16,e.v-Math.max(.17,p.v-.26));
  if(g.target===e)d-=.065;
  if(e.kind==='boss'&&g.enemies.length>1)d+=.072;
  if(d<dist){dist=d;near=e}
 }
 g.target=near;g.cool-=dt;
 if(g.cool<=0&&near&&g.time>1.25){
  g.cool=(dist<.16?.088:.132)*(g.rapid>0?.52:1);
  g.shots.push({t:0,life:clamp((near.z-p.z)*.004,.118,.28),enemy:near,span:p.scale*1.72/p.z,rapid:g.rapid>0,x:p.u,y:p.v,z:near.z,roll:p.roll});AudioFX.fx('shoot')
 }
 for(let b of g.shots){b.t+=dt;if(b.t>=b.life)hit(b.enemy,1)}
 g.shots=g.shots.filter(b=>b.t<b.life&&b.enemy.hp>0);
 for(let b of g.bullets){
  b.t+=dt;
  if(b.t>=b.life){
   let d=Math.hypot((b.tx-p.u)*W,(b.ty-p.v)*H)/D;
   if(d<.042)damage(g.wave===3?15:10);
   if((d>=.042&&d<.096||d<.042&&p.spin>0)&&g.time>(g.lastDodge||0)+.4){
    g.lastDodge=g.time;points(250);charge(5);
    g.fx.push({type:'points',label:'DODGE +250',x:clamp(p.u,.15,.85),y:p.v-.055,t:0,life:.65})
   }
  }
 }
 g.bullets=g.bullets.filter(b=>b.t<b.life)
}
function direction(){
 return [Number(keys.has('ArrowRight')||keys.has('KeyD'))-Number(keys.has('ArrowLeft')||keys.has('KeyA')),
 Number(keys.has('ArrowDown')||keys.has('KeyS'))-Number(keys.has('ArrowUp')||keys.has('KeyW'))]
}
function roll(){
 if(mode!=='play'||g.ending||g.p.cd>0)return;
 const p=g.p;let [x,y]=direction();
 if(!x&&!y){x=p.tx-p.u;y=p.ty-p.v}
 if(Math.hypot(x,y)<.009){x=p.u>.5?-1:1;y=0}
 let len=Math.hypot(x,y);x/=len;y/=len;
 if(p.u+x*.14>.89||p.u+x*.14<.11)x=-x;
 if(p.v+y*.12>.8||p.v+y*.12<.18)y=-y;
 p.spin=.46;p.cd=1.65;p.inv=Math.max(.62,p.inv);p.turn=x<0?1:-1;
 p.tx=clamp(p.u+x*.245,.088,.912);p.ty=clamp(p.v+y*.205,.155,.839);
 AudioFX.fx('roll')
}
$('roll').onclick=()=>{roll();$('roll').blur()};
function rings(dt){
 g.rapid=Math.max(0,g.rapid-dt);
 if(g.nextWave)return;
 if(!g.gate&&g.time>=g.gateAt){
  let x=g.p.u>.5?rand(.17,.4):rand(.6,.83);
  g.gate={x,y:g.gates%2?rand(.29,.47):rand(.54,.72),age:0};
  g.gateAt=g.time+7.6;g.gates++;
 }
 const a=g.gate;if(!a)return;
 a.age+=dt;
 let k=1-Math.pow(1-clamp(a.age/1.6),2);
 a.u=mix(.5,a.x,k)-g.camX*.35;a.v=mix(.36,a.y,k)-g.camY*.37;
 a.r=.026+.067*k;
 if(a.age>.65&&Math.hypot((a.u-g.p.u)*W,(a.v-g.p.v)*H)<a.r*D){
  g.gate=null;g.rapid=4;points(1000);charge(12);g.p.hp=Math.min(100,g.p.hp+10);
  sparks(a.u,a.v,.205,33,true);AudioFX.fx('ready');
  g.fx.push({type:'points',label:'BOOST +1000',x:a.u,y:a.v-.05,t:0,life:.9})
 }else if(a.age>4.65)g.gate=null
}
function movement(dt){
 let p=g.p,[dx,dy]=direction(),len=Math.max(1,Math.hypot(dx,dy));
 p.cd=Math.max(0,p.cd-dt);p.spin=Math.max(0,p.spin-dt);
 let margin=clamp(F/W*.109,.057,.109),top=clamp(.118+39/H,.147,.224),floor=clamp(.922-55/H,.766,.866);
 if(p.spin>.24){dx=0;dy=0}
 p.tx=clamp(p.tx+dx/len*dt*.87,margin,1-margin);p.ty=clamp(p.ty+dy/len*dt*.78,top,floor);
 let lx=p.tx-p.u,ly=p.ty-p.v,k=1-Math.exp(-dt*(p.spin>0?11:18));
 p.u+=lx*k;p.v+=ly*k;
 p.bank=mix(p.bank,-clamp(lx*10,-.91,.91),k*.72);
 let q=1-p.spin/.46;
 p.roll=p.bank+(p.spin>0&&!reduced?p.turn*TAU*q*q*(3-2*q):0);
 p.yaw=mix(p.yaw,clamp(lx*4,-.36,.36)+(.5-p.u)*.14,k);
 p.pitch=mix(p.pitch,.31+Math.sin(g.time*3)*.017-clamp(ly*2.55,-.24,.13),k);
 p.boost=clamp(Math.hypot(lx,ly)*6+g.burst+Math.max(0,1-g.time)*.9+p.spin*3+(g.rapid>0?.62:0));
 p.inv=Math.max(0,p.inv-dt);
 p.z=mix(p.z,18+(.81-p.v)*6+p.spin*5,k*.55);
 const oldX=g.camX,oldY=g.camY;
 g.camX=mix(oldX,(p.u-.5)*.32,k*.34);g.camY=mix(oldY,(p.v-.5)*.36,k*.34);
 g.tilt=mix(g.tilt,reduced?0:p.bank*.08,k*.36);
 // Keep incoming projectiles anchored as the camera tracks the ship.
 let ax=g.camX-oldX,ay=g.camY-oldY;
 for(let b of g.bullets){b.sx-=ax*.67;b.sy-=ay*.74;b.tx-=ax;b.ty-=ay}
 if(g.laser){g.laser.x-=ax;g.laser.y-=ay}
 for(let a of g.fx){a.x-=ax;a.y-=ay}
 for(let t of p.trail){t.age+=dt;t.u-=ax;t.v-=ay}
 p.trail=p.trail.filter(t=>t.age<.23);
 if(!reduced&&p.boost>.14)p.trail.push({u:p.u,v:p.v,roll:p.roll,z:p.z,age:0});
 rings(dt)
}
function update(dt){
 g.time+=dt;g.clock+=dt;g.shake=Math.max(0,g.shake-31*dt);g.hurt=Math.max(0,g.hurt-dt);g.burst=Math.max(0,g.burst-dt);g.streak-=dt;
 if(g.streak<=0)g.combo=0;
 if(g.time>5.55)$('hint').style.opacity=0;
 if(!g.ending){
  movement(dt);
  if(g.nextWave){if(g.clock>=g.nextWave)beginWave(g.wave+1)}
  else{spawn();enemies(dt);if(!g.ending)updateShots(dt)}
  charge(dt*1.1)
 }else{
  g.count-=dt;
  if(g.ending==='win'&&g.count>.92&&Math.random()<dt*10)boom(g.boss.u+rand(-.16,.16)*D/W,g.boss.v+rand(-.11,.11)*D/H,rand(.08,.18),true);
  if(g.count<=0){dialog(g.ending);return}
 }
 for(let a of g.fx){
  a.t+=dt;
  if(a.type==='spark'){a.x+=a.vx*D/W*dt;a.y+=a.vy*D/H*dt;a.vx*=Math.exp(-1.9*dt);a.vy*=Math.exp(-1.9*dt)}
  else if(a.type==='points')a.y-=dt*.096
 }
 g.fx=g.fx.filter(a=>a.t<a.life)
}
canvas.addEventListener('pointerdown',ev=>{
 if(g?.free||mode!=='play'||drag)return;
 canvas.setPointerCapture(ev.pointerId);drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY};
 if(ev.pointerType==='mouse'){g.p.tx=ev.clientX/W;g.p.ty=ev.clientY/H}
});
canvas.addEventListener('pointermove',ev=>{
 if(g?.free||mode!=='play'||drag?.id!==ev.pointerId)return;
 const p=g.p;
 if(p.spin>.21){drag.x=ev.clientX;drag.y=ev.clientY;return}
 if(ev.pointerType==='mouse'){p.tx=ev.clientX/W;p.ty=ev.clientY/H}
 else{
  p.tx=clamp(p.tx+(ev.clientX-drag.x)/W*1.37,.04,.96);
  p.ty=clamp(p.ty+(ev.clientY-drag.y)/H*1.39,.12,.88)
 }
 drag.x=ev.clientX;drag.y=ev.clientY
});
for(let event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,ev=>{if(drag?.id===ev.pointerId)drag=null});
window.addEventListener('keydown',ev=>{
 if(ev.metaKey||ev.altKey||ev.ctrlKey)return;
 if(ev.code==='Tab'&&!$('veil').hidden){
  const choices=[...$('panel').querySelectorAll('button:not([hidden])')],i=choices.indexOf(document.activeElement);
  ev.preventDefault();choices[(i+choices.length+(ev.shiftKey?-1:1))%choices.length].focus();return
 }
 if(ev.code==='Escape'||ev.code==='KeyP'){
  if(ev.repeat)return;
  if(mode==='pause')resume();else if(mode==='play')pause();else if(mode==='guide')confirmAction();return
 }
 if(mode==='title'&&['Enter','Space'].includes(ev.code)&&document.activeElement.tagName!=='BUTTON'&&!ev.repeat){ev.preventDefault();Flight.start();return}
 if(mode!=='play')return;
 if(g?.free){Flight.key(ev);return}
 if(ev.code==='ShiftLeft'||ev.code==='ShiftRight'){ev.preventDefault();if(!ev.repeat)roll()}
 if(ev.code==='Space'){ev.preventDefault();if(!ev.repeat)burst()}
 if(/^(Arrow(Up|Down|Left|Right)|Key[WASD])$/.test(ev.code)){ev.preventDefault();keys.add(ev.code)}
});
window.addEventListener('keyup',ev=>keys.delete(ev.code));
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();pause()}});
window.addEventListener('blur',()=>{clearInput();pause()});
function frame(now){
 const dt=clamp((now-last)*.001,0,.066);last=now;
 if(mode==='title'||mode==='guide'){
  if(now>=nextHome){homeFX(now*.001);nextHome=now+33}
 }else if(mode==='play'){
  if(g.free){Flight.frame(dt);requestAnimationFrame(frame);return}
  AudioFX.music(g.wave);
  let rem=dt;
  while(rem>.00001&&mode==='play'){let step=Math.min(rem,1/60);update(step);rem-=step}
  updateHUD();render(g,dt)
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame);
