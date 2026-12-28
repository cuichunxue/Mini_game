'use strict';
const Flight=(()=>{
 const add=(a,b,s=1)=>[a[0]+s*b[0],a[1]+s*b[1],a[2]+s*b[2]];
 const sub=(a,b)=>add(a,b,-1),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a));
 const scale=(a,s)=>a.map(x=>x*s),unit=a=>scale(a,1/(len(a)||1));
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const pic=name=>{let img=new Image();img.src=name+'.webp';return img};
 const systems=Atlas.systems;
 let worlds=systems[0].worlds;
 const originals=[pic('cloud0'),pic('cloud1')];
 const nebulae=systems.map((sys,i)=>originals.map(img=>Atlas.texture(img,i)));
 let seed=314159;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const sphere=()=>{let a=random()*TAU,b=random()*2-1,k=Math.sqrt(1-b*b);return [k*Math.cos(a),b,k*Math.sin(a)]};
 const stars=Array.from({length:4100},()=>({p:sphere(),s:.29+random()**5*1.4}));
 const clouds=Array.from({length:16},(_,i)=>({p:unit(i===0?[-.32,.28,.88]:i===1?[.38,.08,.94]:sphere()),a:random()*3,r:.7+random()*.88}));
 const fields=systems.map(({worlds},region)=>{
  const stones=[];
  for(const w of worlds){
   for(let i=0;i<100;i++){
    let a=random()*TAU,r=w.r*(1.55+random()*1.08);
    stones.push({pos:add(w.pos,[r*Math.cos(a),r*Math.cos(a)*.21+w.r*(random()-.5)*.19,r*Math.sin(a)]),size:random()**3*w.r*.027+1.5,phase:a*9})
   }
  }
  for(let i=0;i<88;i++)stones.push({pos:[(random()-.5)*740,(random()-.5)*345,random()*1100],size:random()**2*11+1,phase:random()*TAU});
  // Each region has its own banked course, with a clear first gate.
  const sign=region===1?-1:1,bank=[.14,-.42,.76][region];
  function point(a){
   let k=sign*(650-650*Math.cos(a)),h=105*Math.sin(a)*Math.sin(a*2);
   return [k*Math.cos(bank)-h*Math.sin(bank),k*Math.sin(bank)+h*Math.cos(bank),930*Math.sin(a)]
  }
  const gates=[];
  for(let i=1;i<36;i++){
   let a=TAU*i/36,p=point(a);
   if(worlds.every(w=>len(sub(p,w.pos))>w.r*1.1+35))gates.push({pos:p,normal:unit(sub(point(a+.01),point(a-.01))),id:i})
  }
  return {stones,gates}
 });
 let stones,gates,s,stick=null,accelerator=null;
 const labels=['巡航','低速','停止'],rate=[46,13,0];
 function say(t,d=2){$('flightMsg').textContent=t;s.msg=d;$('flightMsg').style.opacity=1}
 function setRegion(i,index){
  s.region=i;worlds=systems[i].worlds;({stones,gates}=fields[i]);
  s.visited=s.log[i];s.passed.clear();s.index=index;s.flyby=null;
  s.pos=[0,0,0];s.front=[0,0,1];s.right=[1,0,0];s.up=[0,1,0];
  s.r=s.right;s.u=s.up;s.yaw=s.pitch=s.bank=s.roll=0;s.edge=false;
  setDestination()
 }
 function loadLog(){
  let saved=[];
  try{saved=JSON.parse(localStorage.novaAtlasV1||'[]')}catch{}
  return systems.map((sys,i)=>new Set(sys.worlds.filter(w=>Array.isArray(saved?.[i])&&saved[i].includes(w.name)).map(w=>w.i)))
 }
 function saveLog(){
  try{localStorage.novaAtlasV1=JSON.stringify(s.log.map((set,i)=>[...set].map(n=>systems[i].worlds[n].name)))}catch{}
 }
 function start(){
  hideDialog();clearInput();$('route').disabled=false;AudioFX.play(true);AudioFX.fx('start');
  s=g={free:true,time:0,sector:1,cam:false,auto:false,speed:38,pace:0,distance:0,boost:0,boostTime:0,msg:0,jump:null,
   log:loadLog(),arrival:0,passed:new Set(),rings:0,quiet:false,idle:0,tour:new Set(),
   dust:Array.from({length:335},()=>scale(sphere(),rand(8,170)))};
  setRegion(0,0);
  mode='play';last=performance.now();$('game').classList.add('flying','free');
  show('home',false);show('hud',false);show('cruise',true);show('stop',true);show('view',true);
  $('field').setAttribute('aria-label','自由飛行エリア');$('view').setAttribute('aria-pressed','false');
  $('pilot').setAttribute('aria-pressed','false');sel('#pace b').textContent=labels[0];
  say('ドラッグで旋回　・　左上で航路選択',5);frame(0)
 }
 const flying=()=>mode==='play'&&g?.free;
 function wake(){
  if(!s)return;
  s.idle=0;s.quiet=false;$('game').classList.remove('quiet')
 }
 function release(){wake();stick=null;accelerator=null;$('turbo').classList.remove('active')}
 function setDestination(){
  $('where').textContent=worlds[s.index].name;
  $('sector').textContent=systems[s.region].name+'　'+s.visited.size+'/5';
  $('route').setAttribute('aria-label','航路を選択　'+systems[s.region].name+'　'+worlds[s.index].name)
 }
 function next(){
  if(s.jump)return;
  s.arrival=0;s.flyby=null;s.index=(s.index+1)%worlds.length;setDestination();say('目的地　'+worlds[s.index].name);AudioFX.fx('ui')
 }
 function autopilot(on){
  s.auto=on;s.flyby=null;s.arrival=0;s.tour.clear();$('pilot').setAttribute('aria-pressed',String(on));
  if(on&&s.pace===2){s.pace=0;sel('#pace b').textContent=labels[0]}
  say(on?'自動飛行　・　ドラッグで手動に戻ります':'手動飛行')
 }
 function jump(region,index){
  if(s.jump)return;
  s.jump={region,index,t:0,changed:false,duration:reduced?.9:2.3};
  s.flyby=null;s.boostTime=0;$('route').disabled=true;
  say(systems[region].name+'星域へワープ',s.jump.duration*.55);AudioFX.fx('warp')
 }
 function navigate(region,index,auto){
  autopilot(auto);
  if(region!==s.region){jump(region,index);return}
  s.index=index;setDestination();say(worlds[index].name+(auto?' へ自動飛行':' を目的地に設定'))
 }
 function transit(dt){
  const j=s.jump;j.t+=dt/j.duration;
  if(j.t>=.5&&!j.changed){
   j.changed=true;s.sector++;s.tour.clear();setRegion(j.region,j.index);
   say(systems[j.region].name+'星域　・　'+systems[j.region].feature,3.4);
   AudioFX.fx('ready')
  }
  if(j.t>=1){s.jump=null;s.arrival=s.auto?2.45:0;$('route').disabled=false}
 }
 function speed(){s.pace=(s.pace+1)%3;sel('#pace b').textContent=labels[s.pace];if(s.pace===2){s.boostTime=0;if(s.auto)autopilot(false)}say(labels[s.pace]);AudioFX.fx('ui')}
 function spin(){if(!s.roll){s.roll=.77;s.turn=s.yaw<0?1:-1;AudioFX.fx('roll')}}
 function camera(){s.cam=!s.cam;$('view').setAttribute('aria-pressed',String(s.cam));say(s.cam?'パノラマ視点':'追従視点',1.2)}
 const actions={route:Chart.open,pace:speed,view:camera,spin,pilot:()=>autopilot(!s.auto)};
 for(let [id,f] of Object.entries(actions))$(id).onclick=()=>{if(flying())f();$(id).blur()};
 $('explore').onclick=start;
 window.addEventListener('pointerdown',()=>{if(flying())wake()},true);
 window.addEventListener('pointermove',e=>{if(flying()&&e.pointerType==='mouse')wake()});
 window.addEventListener('focusin',()=>{if(flying())wake()});
 $('turbo').onpointerdown=e=>{
  if(!flying())return;
  accelerator=e.pointerId;$('turbo').setPointerCapture(accelerator);AudioFX.fx('roll')
 };
 $('turbo').onclick=e=>{if(flying()&&!e.detail)s.boostTime=2};
 canvas.addEventListener('pointerdown',e=>{
  if(!flying()||stick)return;
  wake();
  canvas.setPointerCapture(e.pointerId);stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,moved:false}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!flying()||stick?.id!==e.pointerId)return;
  let r=clamp(D*.16,54,115),x=(e.clientX-stick.x)/r,y=(e.clientY-stick.y)/r,l=Math.max(1,Math.hypot(x,y));
  stick.dx=x/l;stick.dy=y/l;
  if(!s.jump&&Math.hypot(x,y)>.11&&s.auto)autopilot(false);
  stick.x=e.clientX-stick.dx*r;stick.y=e.clientY-stick.dy*r
 });
 for(let e of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(e,ev=>{
  if(ev.pointerId===stick?.id){
   // A quick swipe can begin and end between two rendered frames.
   if(e==='pointerup'&&flying()&&!s.jump&&!s.auto&&!stick.moved){
    s.yaw=mix(s.yaw,stick.dx,.77);s.pitch=mix(s.pitch,-stick.dy,.77)
   }
   stick=null
  }
  if(ev.pointerId===accelerator)accelerator=null
 });
 function key(ev){
  wake();
  const map={KeyM:Chart.open,KeyC:speed,KeyN:next,KeyG:actions.pilot,KeyV:camera,ShiftLeft:spin,ShiftRight:spin};
  if(map[ev.code]){ev.preventDefault();if(!ev.repeat)map[ev.code]();return}
  if(/^(Arrow(Up|Down|Left|Right)|Key[WASD]|Space)$/.test(ev.code)){ev.preventDefault();keys.add(ev.code)}
 }
 function rotate(a,b,theta){
  let c=Math.cos(theta),v=Math.sin(theta);return [add(scale(a,c),b,v),add(scale(b,c),a,-v)]
 }
 // Approach along a tangent, then trace a short arc for a close view before departure.
 function guide(w,to,dist){
  const inward=unit(to),alt=dist/w.r;
  if(!s.flyby&&alt<1.73){
   const across=add(s.front,inward,-dot(s.front,inward));
   const tangent=unit(len(across)>.19?across:Math.abs(dot(s.right,inward))<.85?s.right:s.up);
   s.flyby={axis:unit(cross(inward,tangent)),angle:0};
  }
  let dest=inward;
  if(s.flyby){
   const f=s.flyby,tangent=unit(cross(f.axis,inward));
   const a=clamp((alt-1.28)*2.7,-.95,1.25);
   dest=unit(add(tangent,inward,a));
   if(alt>2.1)s.flyby=null;
   else if(f.angle>1.28){
    s.tour.add(s.index);s.flyby=null;
    if(s.tour.size===worlds.length)jump((s.region+1)%systems.length,0);
    else{
     do{s.index=(s.index+1)%worlds.length}while(s.tour.has(s.index));
     setDestination();say('次の目的地　'+worlds[s.index].name,2)
    }
   }
  }
  const a=dot(dest,s.front),b=dot(dest,s.right),c=dot(dest,s.up);
  const ang=Math.atan2(Math.hypot(b,c),a),k=Math.min(1,ang*1.85)/(Math.hypot(b,c)||1);
  return [a<0&&Math.abs(c)+Math.abs(b)<1e-6?1:b*k,-c*k]
 }
 function move(dt){
  s.time+=dt;s.msg-=dt;s.roll=Math.max(0,s.roll-dt);s.boostTime=Math.max(0,s.boostTime-dt);
  if(s.msg<=0)$('flightMsg').style.opacity=0;
  if(s.jump){transit(dt);return}
  let [x,y]=direction();
  if(stick){x+=stick.dx;y+=stick.dy;if(Math.hypot(stick.dx,stick.dy)>.11)stick.moved=true}
  if(Math.hypot(x,y)>.11&&s.auto)autopilot(false);
  let target=worlds[s.index],to=sub(target.pos,s.pos),dist=len(to);
  const holding=accelerator!==null||keys.has('Space');
  s.arrival=Math.max(0,s.arrival-dt);
  if(holding)s.arrival=0;
  if(s.auto&&!s.arrival)[x,y]=guide(target,to,dist);
  const max=Math.max(1,Math.hypot(x,y)),k=1-Math.exp(-dt*8);
  s.yaw=mix(s.yaw,x/max,k);s.pitch=mix(s.pitch,-y/max,k);
  const boosting=holding||s.boostTime>0;
  $('turbo').classList.toggle('active',boosting);
  s.boost=mix(s.boost,boosting?1:0,1-Math.exp(-dt*4));
  let cruise=rate[s.pace];
  if(s.auto&&s.pace===0)cruise=s.flyby?clamp(target.r*.34,65,125):
   clamp((dist-target.r)*.23,58,134)*clamp(dot(unit(to),s.front),.18,1);
  if(s.arrival)cruise=Math.min(cruise,42);
  s.speed=mix(s.speed,boosting?236:cruise,1-Math.exp(-dt*(s.pace===2?5:2.6)));
  if(s.speed<.05)s.speed=0;
  const turn=dt*(1.42-.41*s.boost);
  [s.front,s.right]=rotate(s.front,s.right,s.yaw*turn);
  [s.front,s.up]=rotate(s.front,s.up,s.pitch*turn);
  s.front=unit(s.front);s.right=unit(cross(s.up,s.front));s.up=cross(s.front,s.right);
  s.bank=mix(s.bank,-s.yaw*.23,k);
  let old=s.pos;s.pos=add(old,s.front,s.speed*dt);
  for(let w of worlds){
   let offset=sub(s.pos,w.pos),l=len(offset),min=w.r*1.09;
   if(l<w.r*1.5&&!s.visited.has(w.i)){
    s.visited.add(w.i);saveLog();setDestination();
    const all=s.log.reduce((n,z)=>n+z.size,0)===15;
    say(all?'全15惑星を発見！':w.name+' を発見　'+s.visited.size+' / 5',3);AudioFX.fx(all?'win':'ready')
   }
   if(l<min){
    const normal=unit(offset);
    s.pos=add(w.pos,normal,min);
    if(dot(s.front,normal)<0){
     let tangent=add(s.front,normal,-dot(s.front,normal));
     if(len(tangent)<.08)tangent=s.up;
     s.front=unit(add(s.front,unit(tangent),dt*3.4));
     s.right=unit(add(s.right,s.front,-dot(s.right,s.front)));s.up=cross(s.front,s.right)
    }
   }
  }
  if(s.flyby){
   const u=unit(to),v=unit(sub(target.pos,s.pos));
   if(dist<target.r*1.5)s.flyby.angle+=Math.atan2(len(cross(u,v)),dot(u,v))
  }
  const travel=sub(s.pos,old);s.distance+=len(travel);
  const outward=dot(s.pos,s.front)>0&&!s.auto;
  if(!s.auto&&len(s.pos)>1790&&outward){
   if(!s.edge)say('星域の境界　・　直進で'+systems[(s.region+1)%systems.length].name+'星域へ',3);
   s.edge=true;
   if(len(s.pos)>2330)jump((s.region+1)%systems.length,0)
  }else if(len(s.pos)<1700)s.edge=false;
  for(let i=0;i<s.dust.length;i++){
   let p=sub(s.dust[i],travel);if(len(p)>180)p=add(scale(sphere(),100),s.front,74);
   s.dust[i]=p
  }
  for(let a of gates){
   let v=sub(a.pos,s.pos),d=len(v);
   if(d>95)s.passed.delete(a.id);
   const finish=dot(v,a.normal),start=dot(sub(a.pos,old),a.normal);
   if(!s.auto&&d<36&&!s.passed.has(a.id)&&finish*start<=0&&start!==finish&&len(add(v,travel,finish/(finish-start)))<30){
    s.passed.add(a.id);s.rings++;s.boostTime=1.22;say('リング通過 × '+s.rings+'　加速！',1.6);AudioFX.fx('ready')
   }
  }
  setText($('knots'),String(Math.round(s.speed)).padStart(3,'0'));
  setText($('travel'),Math.floor(s.distance).toLocaleString('ja-JP')+' km')
 }
 // Equidistant angular projection keeps nearby planets continuous across wide turns.
 let focal,cx,cy,eye;
 function project(v){
  const x=dot(v,s.r),y=dot(v,s.u),z=dot(v,eye),h=Math.hypot(x,y);
  const angle=Math.atan2(h,z),k=focal*angle/(h||1);
  return {x:cx+x*k,y:cy-y*k,angle,z}
 }
 function visible(p,r=0){return p.angle<2.95&&p.x>-r&&p.x<W+r&&p.y>-r&&p.y<H+r}
 // Transport the camera basis towards a sky object. This avoids the old pole flip.
 function tilt(dir,pole=[0,1,0]){
  const d=unit(dir);
  const up=add(pole,add(d,eye),-((dot(pole,d)+dot(pole,eye))/(1+dot(d,eye)+1e-6)));
  return Math.atan2(dot(up,s.r),dot(up,s.u))
 }
 const mist=document.createElement('canvas'),mc=mist.getContext('2d',{alpha:false});
 let background=null;
 function fog(){
  const images=nebulae[s.region],size=Math.min(1,820/Math.max(W,H));
  const width=Math.ceil(W*size),height=Math.ceil(H*size);
  const ready=images.every(img=>img.naturalWidth||img.ready);
  if(!background||background.w!==W||background.h!==H||background.region!==s.region||background.ready!==ready||
   Math.abs(background.f-focal)>.25||dot(background.eye,eye)<.9999996||dot(background.up,s.u)<.9999996){
   if(mist.width!==width||mist.height!==height){mist.width=width;mist.height=height}
   mc.setTransform(size,0,0,size,0,0);mc.globalCompositeOperation='source-over';mc.globalAlpha=1;
   mc.fillStyle=systems[s.region].base;mc.fillRect(0,0,W+2,H+2);
   mc.globalCompositeOperation='lighter';
   clouds.forEach(({p,a,r},i)=>{
    let q=project(p),img=images[(i+(s.region===1?1:0))%2],w=r*focal;
    if(!(img.naturalWidth||img.ready)||!visible(q,w))return;
    mc.save();mc.translate(q.x,q.y);mc.globalAlpha=(s.region===2?.46:.66)*clamp(2.56-q.angle);
    mc.rotate(a+s.region*.91+tilt(p));mc.drawImage(img,-w,-w,w*2,w*2);mc.restore()
   });
   background={w:W,h:H,f:focal,region:s.region,eye,up:s.u,ready}
  }
  ctx.drawImage(mist,0,0,W,H)
 }
 function sun(dir,colour,r){
  const p=project(dir);if(!visible(p,r*12))return;
  const {x,y}=p;
  glow(x,y,r*17,r*17,colour,.86);glow(x,y,r*5,r*5,'#ffffe4');glow(x,y,r*16,r*.31,colour);
  glow(x,y,r*1.2,r*8,colour,.36);circle(x,y,r,'#fffef4')
 }
 // Layer a hot accretion disc and curved light bands on a cached transparent sprite.
 let eclipse;
 function horizon(){
  const at=[-.245,.16,1],p=project(at),r=focal*.15;
  if(!visible(p,r*4.5))return;
  if(!eclipse){
   eclipse=document.createElement('canvas');eclipse.width=1536;eclipse.height=1024;
   const c=eclipse.getContext('2d');c.translate(768,512);c.scale(160,160);
   const radial=c.createRadialGradient(0,0,.86,0,0,3.12);
   for(const [t,col] of [[0,'#fff5cb'],[.12,'#ff9947b8'],[.28,'#ff5b1872'],[.5,'#ff4c1d2c'],[1,'#ff201000']])radial.addColorStop(t,col);
   c.fillStyle=radial;c.fillRect(-4,-3.15,8,6.3);
   function arc(x,y,rx,ry,a,b,col,l){
    c.beginPath();c.ellipse(x,y,rx,ry,0,a,b);c.strokeStyle=col;c.lineWidth=l;c.stroke()
   }
   c.globalCompositeOperation='lighter';
   for(let i=0;i<165;i++){
    const k=i/165,a=1.05+k**1.42*3.32;
    c.globalAlpha=(1-k)*(.18+random()*.5);
    const hue=k<.28?'#fff5b2':k<.56?'#ff943e':'#fa5419';
    const h=a*.108;
    arc(0,0,a,h,Math.PI,TAU,hue,.008+random()*.019);
    arc(0,.02,1.005+k*.68,1.05+k*.35,Math.PI,TAU,hue,.008+random()*.012);
    arc(0,0,1.03+k*.19,1.01+k*.41,0,Math.PI,hue,.007);
   }
   c.globalCompositeOperation='source-over';c.globalAlpha=1;
   c.beginPath();c.arc(0,0,1.017,0,TAU);c.fillStyle='#030107';c.fill();
   arc(0,0,1,1,0,TAU,'#fff3b5',.02);arc(0,0,.978,.978,0,TAU,'#fd743e99',.009);
   c.globalCompositeOperation='lighter';
   for(let i=0;i<260;i++){
    const k=random(),a=1.02+k*3.3,b=a*.108;
    const start=random()*.9;
    c.globalAlpha=(1-k)*(.1+.68*random());
    arc(0,0,a,b,start,Math.PI-random()*.24,k<.27?'#ffc55c':k<.72?'#ff7215':'#bd2411',.004+.009*random());
   }
   c.globalAlpha=1;
   for(const [n,k] of [[.44,.11],[.26,.21],[.13,.58],[.054,.94]]){
    const colour='rgba(255,122,39,'+k+')';
    c.fillStyle=colour;c.beginPath();c.ellipse(-.05,.163,1.42+n,n*.42,0,0,TAU);c.fill()
   }
  }
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(tilt(at)-.22);
  ctx.drawImage(eclipse,-r*4.8,-r*3.2,r*9.6,r*6.4);
  glow(-r*1.21,.14*r,1.75*r,.31*r,'#ff6c22',.81);
  glow(-r*1.25,.14*r,2.8*r,.038*r,'#ff9237',.89);ctx.restore()
 }
 function drawSky(){
  fog();
  for(let star of stars){
   if(dot(star.p,eye)<s.cutoff)continue;
   const p=project(star.p);if(!visible(p))continue;
   const b=star.s;
   ctx.fillStyle=b>.91?'#e7f6ff':b>.52?'#badaffb0':'#a2c2ff8c';
   ctx.fillRect(p.x,p.y,b,b);
   if(b>1.55)glow(p.x,p.y,5,5,'#63bfff',.62)
  }
  if(s.region===0)sun([-.49,.25,1],'#ff965b',focal*.022);
  else if(s.region===1){
   sun([.17,.32,1],'#ffc568',focal*.032);
   sun([.42,.13,1],'#5deaff',focal*.018)
  }else horizon()
 }
 function planet(w,v,d,p){
  let r=focal*Math.asin(clamp(w.r/d)),angle=w.ring??.15;
  if(!visible(p,r*(w.ring!==undefined?2.1:1.2)))return;
  const rot=tilt(v);
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle+rot);
  let grad=ctx.createRadialGradient(0,0,r*.97,0,0,r*1.19);
  grad.addColorStop(0,w.color+'ff');grad.addColorStop(.19,w.color+'7b');grad.addColorStop(.41,w.color+'23');grad.addColorStop(1,w.color+'00');
  circle(0,0,r*1.2,grad);
  function rings(front){
   if(w.ring===undefined)return;
   const a=front?0:Math.PI;
   for(let i=0;i<69;i++){
    let k=1.21+i*.012;
    if(i===18||i===19||i>42&&i<48)continue;
    ctx.beginPath();ctx.ellipse(0,0,r*k,r*k*.245,0,a,a+Math.PI);
    ctx.strokeStyle=i%3?(s.region?w.color:'#ffcc96'):'#fff1d6';ctx.lineWidth=Math.max(.5,r*.013);
    ctx.globalAlpha=(i<8?.16:i<42?.62:.35)*(.79+.21*Math.sin(i*23));ctx.stroke()
   }ctx.globalAlpha=1
  }
  rings(false);
  if(w.img.naturalWidth||w.img.ready)ctx.drawImage(w.img,-r,-r,2*r,2*r);else circle(0,0,r,w.color);
  rings(true);ctx.restore()
 }
 function gate(a,v,d,p){
  if(d>1200||p.z<2)return;
  const rad=focal*30/d;if(!visible(p,rad*1.4))return;
  const n=a.normal,u=unit(cross(n,[0,1,0])),b=cross(n,u);
  ctx.save();ctx.globalAlpha=clamp((1200-d)/600)*clamp((p.z-2)/20);
  for(let i=0;i<12;i++){
   ctx.beginPath();
   for(let j=0;j<=5;j++){
    const y=TAU*(i+j/6)/12;
    let q=project(add(add(v,u,30*Math.cos(y)),b,30*Math.sin(y)));
    ctx.lineTo(q.x,q.y)
   }
   ctx.strokeStyle='#00aaff44';ctx.lineWidth=clamp(rad*.12,2,22);ctx.stroke();
   ctx.strokeStyle=i%3?'#61efff':'#ffffff';ctx.lineWidth=clamp(rad*.032,1,7);ctx.stroke()
  }
  ctx.restore()
 }
 function scenery(){
  const scene=[];
  for(let w of worlds){const v=sub(w.pos,s.pos);scene.push({w,v,d:len(v),fn:planet})}
  if(!s.auto)for(let a of gates){const v=sub(a.pos,s.pos);if(len(v)<1200)scene.push({w:a,v,d:len(v),fn:gate})}
  for(let a of stones){
   let v=sub(a.pos,s.pos),d=len(v);
   if(d>1450||d<a.size*1.7||dot(v,eye)<1||a.size*focal/d<1)continue;
   scene.push({w:a,v,d,fn:stone})
  }
  scene.sort((a,b)=>b.d-a.d);
  for(let q of scene)q.fn(q.w,q.v,q.d,project(q.v))
 }
 // Small asteroids reuse shaded views of the rock model.
 const smallRocks=[];
 function rockView(n){
  if(!smallRocks[n]){
   const cv=document.createElement('canvas');cv.width=cv.height=80;
   const c=cv.getContext('2d');c.translate(40-W*.5,40-H*.5);
   drawMesh({kind:'rock',u:.5,v:.5,scale:26/F,z:1,yaw:n*1.79,pitch:n*.74,roll:n*.31},0,c);
   smallRocks[n]=cv
  }
  return smallRocks[n]
 }
 function stone(a,v,d,p){
  if(!visible(p,focal*a.size/d*1.4))return;
  ctx.globalAlpha=clamp((1450-d)/320)*clamp((d/a.size-1.7)*.6);
  const size=focal*a.size/d;
  if(size<14){
   const b=rockView(Math.floor(a.phase*13)%16),r=40*size/26;
   ctx.drawImage(b,p.x-r,p.y-r,2*r,2*r)
  }else drawMesh({kind:'rock',u:p.x/W,v:p.y/H,scale:a.size*focal/F,z:d,yaw:a.phase+s.time*.14,roll:a.phase+s.time*.19,pitch:a.phase},s.time);
  ctx.globalAlpha=1
 }
 function hud(){
  const w=worlds[s.index],v=sub(w.pos,s.pos),d=len(v),p=project(v);
  const pad=clamp(W*.125,52,95),limX=cx-pad,limY=H*.5- Math.min(H*.28,105);
  const dx=p.x-cx,dy=p.y-cy,k=Math.max(1,Math.abs(dx)/limX,Math.abs(dy)/limY);
  let x=cx+dx/k,y=cy+dy/k;
  if(p.z<0&&Math.hypot(dx,dy)<1)x=W-pad;
  if(s.cam&&s.auto&&!stick)return;
  ctx.save();ctx.translate(x,y);ctx.strokeStyle='#a2faff';ctx.shadowColor='#001527';ctx.shadowBlur=5;ctx.lineWidth=1.6;
  ctx.beginPath();
  if(k>1||p.z<0){
   ctx.rotate(Math.atan2(dy,dx));ctx.moveTo(-6,-7);ctx.lineTo(5,0);ctx.lineTo(-6,7);ctx.stroke();ctx.rotate(-Math.atan2(dy,dx))
  }else{ctx.moveTo(0,-10);ctx.lineTo(10,0);ctx.lineTo(0,10);ctx.lineTo(-10,0);ctx.closePath();ctx.stroke()}
  ctx.font='bold 13px Sport, sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#071020';ctx.fillStyle='#eeffff';
  const label=Math.max(0,Math.round(d-w.r))+' km';
  ctx.strokeText(label,0,28);ctx.fillText(label,0,28);ctx.restore();
  if(stick){
   let r=clamp(D*.16,54,115);circle(stick.x,stick.y,r,'#b2eaff55',1.5);
   circle(stick.x+stick.dx*r,stick.y+stick.dy*r,14,'#b3f4ff64')
  }
 }
 const trails=Array.from({length:245},()=>({a:random()*TAU,t:random(),w:random()+.4}));
 function lightSpeed(){
  const t=clamp(s.jump.t),k=Math.sin(t*Math.PI)**2;
  ctx.save();ctx.globalAlpha=clamp(k*1.22);ctx.fillStyle='#081633';ctx.fillRect(0,0,W,H);ctx.restore();
  if(reduced)return;
  const hue=systems[s.jump.region].color;
  const far=Math.hypot(W,H)*.67;
  glow(cx,cy,far,far,'#115bff',k*.9);
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(const m of trails){
   const u=(m.t+t*2.3)%1,a=m.a+.08*t;
   const d=.025+u*u,tail=d*(1-k*.8);
   const x=far*Math.cos(a),y=far*Math.sin(a);
   ctx.globalAlpha=clamp((1-u)*5)*k*(.25+.33*m.w);
   line(cx+x*tail,cy+y*tail,cx+x*d,cy+y*d,m.w>1.2?'#ffffff':m.w>.73?hue:'#317aff',m.w*(1+u*2))
  }
  ctx.restore();glow(cx,cy,far*.45,far*.45,hue,k);glow(cx,cy,D*.24,D*.24,'#ffffff',k)
 }
 function view(dt){
  const w=worlds[s.index],v=sub(w.pos,s.pos);
  // During the arc, bank the camera inwards so the horizon stays in frame.
  const look=s.auto&&s.cam&&!reduced&&s.flyby ? .47 : 0;
  s.look=mix(s.look||0,look,1-Math.exp(-dt*(look?1.95:3.3)));
  if(!s.cam||s.jump)s.look=0;
  const aim=s.flyby?unit(v):s.focus||s.front;
  if(s.flyby)s.focus=aim;
  eye=unit(add(scale(s.front,1-s.look),aim,s.look));
  let right=unit(cross(s.up,eye)),up=cross(eye,right);
  [s.r,s.u]=rotate(right,up,reduced?0:s.bank);
  if(s.auto&&s.cam&&!stick&&accelerator===null&&!s.jump&&!keys.size){
   s.idle+=dt;
   if(s.idle>3.6&&!s.quiet){s.quiet=true;$('game').classList.add('quiet')}
  }else if(s.idle||s.quiet)wake()
 }
 function frame(dt){
  if(!s)return;
  AudioFX.ambient();
  let rem=dt;
  do{let step=Math.min(rem,1/45);move(step);rem-=step}while(rem>.00001);
  view(dt);
  cx=W*.5;cy=H*.46;focal=Math.min(W*.89,H*.93)*(1-(reduced?0:.19*s.boost));
  s.cutoff=Math.cos(Math.min(3,Math.hypot(cx,H-cy)/focal+.02));
  drawSky();scenery();
  for(let d of s.dust){
   let q=project(d);if(q.z<4||!visible(q))continue;
   let t=reduced?.003:clamp(s.speed*(.012+.034*s.boost)/(q.z+1),0,.39);
   line(q.x,q.y,q.x+(q.x-cx)*t,q.y+(q.y-cy)*t,'#b4eaffb0',1+.32*s.boost)
  }
  if(s.jump)lightSpeed();
  if(!s.cam){
   let a=1-s.roll/.77;
   drawMesh({kind:'player',u:.5+.068*s.yaw,v:.696-s.pitch*.058,scale:.96,z:18.5+3*s.boost,pitch:.32+s.pitch*.24,yaw:s.yaw*.32,roll:-.69*s.yaw+(s.roll&&!reduced?s.turn*TAU*a*a*(3-2*a):0),boost:s.boost*1.7},s.time)
  }
  if(!s.jump)hud()
 }
 return {start,frame,release,key,navigate,wake}
})();
