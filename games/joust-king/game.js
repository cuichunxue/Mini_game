"use strict";
// ===== 見せ方：カメラ・粒子・照準・試合とリプレイの進行 =====
const $=i=>document.getElementById(i),ov=$('ov'),X=ov.getContext('2d');
const G={state:'home',m:null,t:0,parts:[],cam:null,shake:0,ring:null,flash:0,hot:0,blur:0,slowF:0,cheer:.25,rec:[],pt:null,rep:null,shakeK:1,hud:{},fin:null};
let ME,FO,HM,HF,ST,meshes;
const PLAYER={c:[.60,.010,.016],m:[1,.72,.24],coat:[.80,.75,.66]};
const palOf=(s,l)=>{const L=l||LANCES[0],a=[[...s.coat,8],[s.coat[0]*.35,s.coat[1]*.3,s.coat[2]*.28,8],[.06,.05,.045,0],[...s.c,12],[...s.m,3],[.95,.62,.16,3],[Math.min(1,s.c[0]*1.5+.03),s.c[1]*1.5+.03,s.c[2]*1.5+.03,0],[0,0,0,9],[...L.c,L.ty],[...L.t,L.shape=='spring'?0:3],[...s.c,0],[.20,.09,.04,0],[...s.c,12],[.9,.9,.9,9],[.78,.48,.34,0],[.92,.92,.90,0]];return new Float32Array(a.flat())};
const FL={shape:'cone',L:4.4,r:.10,c:[.2,.2,.2],t:[.8,.8,.85],ty:11};
G.init=()=>{Rn.init();World.build();const big=new MeshBuf(3600);buildHorse(big,{ph:0,amp:0,t:0});HM=Rn.mesh(big);const b2=new MeshBuf(3600);buildHorse(b2,{ph:0,amp:0,t:0});HF=Rn.mesh(b2);const b3=new MeshBuf(3600);buildHorse(b3,{ph:0,amp:0,t:0});ST=Rn.mesh(b3);
  ME=Rn.mesh(new MeshBuf(3400));FO=Rn.mesh(new MeshBuf(3400));G.gb={};for(const m of['cyl','sph','box'])G.gb[m]=Rn.batch(m,new Float32Array(16*40),true);G.gibs=[]};
// 騎士＋長棒の網目は長棒の形で変わるので、そのつど作り直す
function knightMesh(g,J,k,l){const M=g.M;M.n=0;M.fixed=false;M.ix=[];buildKnight(M,J,k);if(l)buildLance(M,l.b,l.d,l.L,l.r,l.bend,l.shape);const key=(l?l.shape:'-')+(k.bare?1:0);if(g.key!=key){g.key=key;Rn.reix(g)}M.fixed=true}
function lanceOf(m,who,J){
  if(who=='me'){const h=J[8],T=[m.ex-m.effAim()[0]-.12*(1-m.thr),m.effAim()[1]-(.42+m.l.r)*(1-m.thr),h[2]+m.L*m.gr];if(m.strike&&m.ph!='charge'){T[0]=m.ex-m.strike.a[0];T[1]=m.strike.a[1]}const dn=norm(sub(T,h)),up=norm([.16,.62,.8]);let d=norm(lerp3(up,dn,sstep(0,1,m.up)));if(m.out&&(m.ph=='fly'||m.ph=='end'||m.ph=='pass'))d=norm(add(d,[0,Math.min(.5,m.tt*.4),0]));
    const bk=m.snapMe?.40:1;return{b:add(h,d,m.thr*.3),d,L:m.L*m.gr*bk,r:m.l.r*(m.c.giant?1.3:1)*mix(1,m.gr,.8),bend:{v:m.bv,a:m.bend},shape:m.l.shape}}
  const h=J[8],T=[m.px,2.45,m.pz+.2],up=norm([-.1,.5,-.86]),dn=norm(sub(T,h));const k=sstep(0,1,m.up);let d=norm(lerp3(up,m.d<26&&m.ph=='charge'||m.ph=='stop'||m.ph=='crush'?dn:norm([-.28,-.01,-1]),k));return{b:h,d,L:FL.L*m.sc*(m.snapFo?.42:1),r:.10*m.sc,bend:{v:m.bv,a:m.ebend},shape:'cone'}}
function build(m){const O=[];const t=m.t+G.idle;
  const hp={ph:m.pp,amp:clamp(m.v/16,0,1),t},he={ph:m.pe,amp:clamp(m.ve/16,0,1),t};
  HM.M.B=null;HM.M.O=[0,0,0];buildHorse(HM.M,hp);HF.M.B=yawB(Math.PI,m.sc);HF.M.O=[0,0,0];buildHorse(HF.M,he);
  O.push({g:HM,p:m.meO(),pal:G.pMe},{g:HF,p:m.foeO(),pal:G.pFo});
  const me=m.bodies.find(b=>b.who=='me'),fo=m.bodies.find(b=>b.who=='foe');
  const go=(g,b,who,k,pal)=>{const o=b?[b.c[0],0,b.c[2]]:(who=='me'?m.meO():m.foeO());const J=(b?b.p:m.pose(who)).map(p=>sub(p,o));let l=null;if(!b){l=lanceOf(m,who,J.map(p=>add(p,o)));l.b=sub(l.b,o)}knightMesh(g,J,k,l);O.push({g,p:o,pal,hot:b?G.hot:0})};
  go(ME,me,'me',{crest:0,wave:t*7,bare:m.bareMe},G.pMe);go(FO,fo,'foe',{crest:m.F.crest,wave:t*6,bare:m.bareFo},G.pFo);
  if(m.stray){const s=m.stray;ST.M.B=yawB(m.bodies[0].dir>0?0:Math.PI);buildHorse(ST.M,{ph:s.ph,amp:clamp(s.v/16,.1,1),t});O.push({g:ST,p:[s.x,0,s.z],pal:G.pSt})}
  return O}
// --- 粒子 ---
const rn=(a=1)=>(Math.random()-.5)*2*a;
function smoke(p,n,r,v,kind=0,l=1){for(let i=0;i<n;i++)G.parts.push({k:'s',p:add(p,[rn(r),rn(r*.4)+.2,rn(r)]),v:[rn(v),Math.random()*v*.8,rn(v)],r:r*(.5+Math.random()*.7),l:0,L:l*(.6+Math.random()*.7),kind,rot:Math.random()})}
function bits(p,n,v,c,w=.03,l=.8,g=14){for(let i=0;i<n;i++)G.parts.push({k:'b',p:p.slice(),v:[rn(v),rn(v)*.7+v*.45,rn(v)],w,c,l:0,L:l*(.5+Math.random()),g})}
function stepParts(dt){for(let i=G.parts.length;i--;){const q=G.parts[i];q.l+=dt;if(q.l>q.L){G.parts[i]=G.parts[G.parts.length-1];G.parts.pop();continue}for(let k=0;k<3;k++)q.p[k]+=q.v[k]*dt;if(q.k=='b'){q.v[1]-=q.g*dt;if(q.p[1]<.03){q.p[1]=.03;q.v[1]*=-.3}}else{const f=Math.exp(-dt*2.2);q.v[0]*=f;q.v[1]*=f;q.v[2]*=f}}if(G.parts.length>520)G.parts.splice(0,G.parts.length-520)}
function drawParts(){for(const q of G.parts){const a=1-q.l/q.L;if(q.k=='s')puff(q.p,q.r*(1+q.l/q.L*1.6),a*(q.kind==1?1:.55),q.kind,q.rot+q.l*.05);else streak(q.p,add(q.p,q.v,-.028),q.w,q.c,a*.9,1)}}
// --- 破片：砕けた長棒・脱げた兜（見た目だけ） ---
function gib(m,p,v,s,c,ty,o={}){if(G.gibs.length>58)G.gibs.shift();G.gibs.push({m,p:p.slice(),v,s,c,ty,q:o.q||Q0,w:o.w||[rn(12),rn(12),rn(12)],t:0,...o})}
function shatter(b,d,L,r,c,t,ty,push){for(let i=0;i<13;i++){const k=mix(.42,1,(i+.5)/13),p=add(b,d,L*k),l=.35+Math.random()*.75,ax=norm(cross([0,1,0],d)),an=Math.acos(clamp(d[1],-1,1));gib(i%3==2?'box':'cyl',add(p,[rn(.1),rn(.1),0]),add(push,[rn(6),2+Math.random()*8,rn(7)]),i%3==2?[r*.5,l,r*.35]:[r*(2.1-k),l,r*(2.1-k)],i==12?t:c,i==12?3:ty,{q:qa(ax[0],ax[1],ax[2],an)})}
  bits(add(b,d,L*.75),46,11,[.55,.36,.16],.035,1.3)}
function helmetOff(m,who){const b=m.bodies.find(x=>x.who==who);if(!b)return;const me=who=='me',F=me?PLAYER:m.F,h=b.p[2],V=mul(b.V,.62),v=[V[0]+rn(4),V[1]+9,V[2]],s=me?1:Math.min(1.5,m.sc),w=[9,3,2];m[me?'bareMe':'bareFo']=1;gib('sph',h,v,[.36*s,.44*s,.40*s],F.m,3,{w,q:Q0,big:1});gib('cyl',add(h,[0,.24*s,0]),v.slice(),[.10*s,.36*s,.10*s],F.c,0,{w,q:Q0,big:1})}
function stepGibs(dt){const n={cyl:0,sph:0,box:0};for(const e of G.gibs){e.t+=dt;const v=e.v;v[1]-=13*dt;for(let k=0;k<3;k++)e.p[k]+=v[k]*dt;const r=Math.min(...e.s)*.5+.02;if(e.p[1]<r){e.p[1]=r;v[1]=Math.abs(v[1])*.42;v[0]*=.72;v[2]*=.72;e.w=mul(e.w,.62);if(e.big&&v[1]>2)Snd.clang(.25)}const l=len(e.w);if(l>.05)e.q=qm(qa(e.w[0]/l,e.w[1]/l,e.w[2]/l,l*dt),e.q)}
  for(const k in G.gb)G.gb[k].data.fill(0);for(const e of G.gibs){const b=G.gb[e.m];if(n[e.m]>=40)continue;b.data.set([...e.p,e.ty,...e.s,.4,...e.q,...e.c,0],n[e.m]++*16)}for(const k in G.gb)G.gb[k].dirty=true}
// --- 出来事 → 音・粒子・文字 ---
const ZN={head:'兜に直撃',chest:'胸を直撃',saddle:'鞍を突いた',shield:'盾に当たった',graze:'かすった',clash:'長棒の根元を突いた'};
function onEv(n,d){const m=G.m,R=G.rep,S=Snd,H=UI;
  if(n=='strike'){S.whoosh(1);if(!R)H.msg(d.big?'巨大化！':d.q==2?'完璧！':d.q==1?'よし！':'早い！','',.7);if(d.big)S.shine()}
  else if(n=='soon'){if(!R)H.msg('まだ早い','もう一度押して、引きつける',1.1)}
  else if(n=='guard'){if(!R)S.tick(3)}
  else if(n=='hit'){const z=d.self?[m.px,2.4,m.pz]:[m.ex-(d.hx||0),m.strike?m.strike.a[1]:2.4,m.z0-.3];G.hitP=z;S.impact(1);S.cheer(.6);G.flash=.85;G.shake=1;G.ring={p:z,t:0};bits(z,60,13,[3,1.9,.7],.03,.7);bits(z,26,8,[1.2,.7,.3],.05,1.1);smoke(z,8,.7,4,0,.8);G.cheer=1.3}
  else if(n=='crush'){if(m.l.shape=='spring'||m.ch=='spring')S.boing()}
  else if(n=='launch'){const o2=d.o,sh=m.l.shape;if((o2.win||o2.both)&&(sh=='cone'||sh=='bamboo')){const L=lanceOf(m,'me',m.pose('me'));m.snapMe=1;shatter(L.b,L.d,L.L,L.r,m.l.c,m.l.t,m.l.ty,[0,2,14]);S.wood(1.2)}if(o2.self||o2.both){const L=lanceOf(m,'foe',m.pose('foe'));m.snapFo=1;shatter(L.b,L.d,L.L,L.r,m.F.c,[.8,.8,.85],11,[0,2,-12]);S.wood(1.2)}if(o2.win&&(o2.z=='head'||o2.H>.95))helmetOff(m,'foe');if(o2.self&&m.r&&(G.cfg.seed%3))helmetOff(m,'me');S.whoosh(1.6);S.boom(.5);S.scream();G.shake=.8;G.ring={p:m.bodies[0].c,t:0};smoke([m.bodies[0].c[0],.4,m.z0],12,1.2,5);const o=d.o;if(!R)H.msg(o.self?'うわあああ！':ZN[o.z]||'激突！',o.both?'両者そろって空へ':'',1.1);if(o.z=='saddle')S.neigh();if(!R)navigator.vibrate&&navigator.vibrate(60)}
  else if(n=='draw'){S.aww();if(!R)H.msg('耐えた！','両者、鞍に残った',1.2)}
  else if(n=='bang'){const st=/wall|tower|slab|house|mill/.test(d.k||'wall');G.shake=Math.max(G.shake,.55*d.v);if(st){S.rock(d.v);smoke(d.p,7,1.2,6*d.v,3,1.3);bits(d.p,10,9*d.v,[.3,.27,.22],.06,1.1)}else{S.wood(d.v);bits(d.p,16,10*d.v,[.5,.28,.1],.045,1);smoke(d.p,3,.8,3)}}
  else if(n=='boom'){S.boom(1);G.flash=.6;G.shake=1.1;G.ring={p:d.p,t:0};smoke(d.p,14,1.7,7,1,.7);smoke(d.p,10,2,6,3,2);bits(d.p,40,20,[3.2,1.4,.3],.05,1)}
  else if(n=='bell'){S.bell();G.shake=1;G.ring={p:d.p,t:0};G.flash=.5;bits(d.p,40,14,[3,2,.8],.04,1)}
  else if(n=='thud'){S.thud(clamp(d.v/22,.3,1));smoke([d.p[0],.2,d.p[2]],9,.9,4+d.v*.12,Math.abs(d.p[2])<100?0:0,1.1);G.shake=Math.max(G.shake,clamp(d.v/45,.1,.7))}
  else if(n=='splash'){S.splash(d.k);smoke(d.p,8*d.k,1.1*d.k,5*d.k,2,.9);bits(d.p,34,11*d.k,[1.1,1.5,1.8],.04,1)}
  else if(n=='hay'){S.hay();bits(d.p,70,9,[.7,.48,.12],.03,1.6,6);smoke(d.p,9,1.6,4,0,1.4)}
  else if(n=='clack'){S.clack(d.i);G.shake=Math.max(G.shake,.14)}else if(n=='slab'){smoke([d.p[0],.3,d.p[2]],3,1.3,2.5,3,1.1)}
  else if(n=='ride'||n=='buck'){S.neigh()}
  else if(n=='mile'){S.fanfare(0);G.cheer=1.5;if(!R){H.msg(d.m+'m 突破',['見事','驚異','伝説の一撃','神話の一撃','言葉を失う'][Math.min(4,d.m/100-1)],1.2);H.gold()}const c=m.bodies[0].c;bits(c,40,12,[3,2,.6],.05,1.3,5)}
  else if(n=='event'){if(!R){const f=!UI.sv.ev[d.k];G.newEv=G.newEv||{};if(f)G.newEv[d.k]=1;UI.sv.ev[d.k]=(UI.sv.ev[d.k]||0)+1;UI.save();setTimeout(()=>{if(G.m===m&&!G.rep){H.msg(EVENTS[d.k][0],f?'珍事件帳に新しく記録':'',1.4);S.tick(1)}},d.k=='horse'||d.k=='spring'||d.k=='clash'||d.k=='self'?650:60)}}
  else if(n=='end'){if(!R){G.endT=.9;G.fin=m.bodies[0]?m.bodies[0].c.slice():null;G.spot=G.fin?spotFor(G.fin,m.z0):null;if(m.out.win){S.fanfare(1);S.cheer(1)}else if(m.out.self)S.cheer(.8)}else G.rep.done=1}}
// --- カメラ ---
const look=(p,to,fov,roll=0)=>({p,to,fov,roll});
function camCharge(m){const d=m.d,k=1-sstep(4,19,d),f=[m.ex,2.5*Math.min(m.sc,1.5),m.ez],w=(innerWidth>innerHeight);const z=mix(-5.9,-5.0,k);
  const p=[mix(-.10,.32,k),mix(3.75,3.15,k),m.pz+z],a=[mix(-.35,f[0],k),mix(2.35,f[1],k),mix(m.pz+22,f[2],k)];return look(p,a,mix(w?.95:1.18+m.v*.004,w?.56:.68,k)*Math.sqrt(k>.5&&m.sc>1.5?1.5:1))}
function camHome(m){const s=Math.sin(G.t*.28)*.5,w=innerWidth>innerHeight;return w?look([m.px+3.4+s,1.35,m.pz+6.6],[m.px+1.9,2.35,m.pz],.82):look([m.px+2.5+s,1.05,m.pz+7.4],[m.px+.15,2.55,m.pz],1.0)}
function camera(m,dt){const R=G.rep,p=m.ph,w=innerWidth>innerHeight&&!Rn.force||Rn.force&&Rn.force[0]>Rn.force[1];let c,k=1e3;
  if(p=='ready')c=camHome(m);
  else if(p=='charge'&&!R){c=camCharge(m);G.sw=Math.min(1,(G.sw||0)+dt/.6);if(G.sw<1){const a=camHome(m),q=sstep(0,1,G.sw);c=look(lerp3(a.p,c.p,q),lerp3(a.to,c.to,q),mix(a.fov,c.fov,q))}}
  else if(p=='charge'){const mid=(m.pz+m.ez)/2;c=look([-9.5,1.7,G.cz-2.6],[0,2.1,mix(mid,G.cz,.5)],w?.62:1.12)}
  else if(p=='stop'||p=='crush'||p=='pass'||!m.bodies[0]){const s=p=='stop'?0:p=='crush'?m.tt/.3:p=='end'?Math.min(4,2.5+m.tt):1+m.tt,b=m.out.self?[m.px,2.4,m.pz]:[m.ex,2.5*Math.min(m.sc,1.4),m.ez];c=R?look([4.6,1.9+s*.3,b[2]-3.4+s*2],b,w?.7:.95):look([-3.3-s*.25,1.75,b[2]-4.2+s*.7],lerp3(b,[0,2.4,b[2]-2.5],.35),w?.72:.98)}
  else{const b=m.bodies[0],q=b.c,V=b.V,sp=len(V),D=b.dir,t=p=='fly'?m.tt:9;
    if(R&&G.fin){const far=len(sub(q,G.fin));if(t<.9)c=look(add(q,[2.6,.5,D*8.5]),add(q,[0,0,-D*1]),w?.75:1);else if(far<60){c=look(R.spot,add(q,[0,.3,0]),w?.6:.85)}else c=look(add(q,[D*7.5,1.5,-D*1.5]),add(q,[0,0,D*2.5]),w?.8:1.05);if(G.cut!=(t<.9?1:far<60?3:2)){G.cut=t<.9?1:far<60?3:2;G.cam=null}k=14}
    else if(p=='end'&&G.spot){const e=lerp3(q,G.spot,.82-Math.min(.2,m.tt*.05));c=look([e[0],Math.max(1.3,e[1]),e[2]],add(q,[0,.1,0]),w?.7:.9);k=3.2}
    else{const bk=8.2+Math.min(4,sp*.05);c=look(add(q,[-1.1,2.2+clamp(-V[1]*.05,0,1.6),-D*bk]),add(q,[0,-.1-clamp(-V[1]*.05,0,1.4),D*4]),(w?.86:1.12)+clamp(sp*.003,0,.2));k=t<.35?9:16}}
  c.p[1]=Math.max(.6,c.p[1]);if(!Rn.force){const ln=len(sub(c.to,c.p))*Math.tan(c.fov/2);if(w){const rt=norm(cross(sub(c.to,c.p),[0,1,0])),s=R&&!$('end').hidden?.42:p=='ready'?-.42:0;c.to=add(c.to,rt,ln*innerWidth/innerHeight*s)}else{const s=R?(p=='fly'||p=='end'?.36:.46):p=='ready'&&!$('set').hidden?.30:0;if(s)c.to=add(c.to,[0,-ln*s,0])}}let g=G.cam;if(!g)g=G.cam={p:c.p,to:c.to,fov:c.fov};else{const e=1-Math.exp(-k*dt);g.p=lerp3(g.p,c.p,e);g.to=lerp3(g.to,c.to,Math.min(1,e*1.5));g.fov=mix(g.fov,c.fov,Math.min(1,e))}
  const f=norm(sub(g.to,g.p)),r0=norm(cross(f,[0,1,0]));let sh=G.shake*G.shakeK*.16;if(p=='charge'&&!R)sh+=(m.v/36)*.022*G.shakeK*(1-sstep(12,4,m.d))+sstep(55,22,m.d)*.018*G.shakeK*(m.d>14?1:.2);
  const s=G.t,off=[Math.sin(s*61)*sh,Math.sin(s*73+1)*sh,0],rl=Math.sin(s*47)*sh*.12;const P=add(add(g.p,r0,off[0]),[0,off[1],0]),u0=cross(r0,f),r=norm(add(mul(r0,Math.cos(rl)),u0,Math.sin(rl)));return{p:P,f,r,u:cross(r,f),fov:g.fov}}
function focusOf(m,C){const p=m.ph,b=m.bodies[0];let t=null,k=0;if(p=='ready'){t=[m.px,2.2,m.pz+.8];k=.8}else if(p=='charge'&&G.rep){t=[0,2.3,C.p[2]];k=.7}else if(p=='stop'||p=='crush'){t=m.out.self?[m.px,2.4,m.pz]:[m.ex,2.4,m.ez];k=.9}else if(p=='end'&&b||G.rep&&b){t=b.c;k=.75}return{dof:k,foc:t?Math.max(1,dot(sub(t,C.p),C.f)):10}}
// --- 照準などの2D描画 ---
function proj(C,p,W,H){const d=sub(p,C.p),z=dot(d,C.f),t=Math.tan(C.fov/2);if(z<.2)return null;return[W/2+dot(d,C.r)/(z*t)*H/2,H/2-dot(d,C.u)/(z*t)*H/2,H/2/(z*t)]}
function reticle(m,C){const W=innerWidth,H=innerHeight,r=Math.min(devicePixelRatio||1,2);if(ov.width!=Math.round(W*r)||ov.height!=Math.round(H*r)){ov.width=Math.round(W*r);ov.height=Math.round(H*r)}X.setTransform(r,0,0,r,0,0);X.clearRect(0,0,W,H);if(m.ph!='charge'||G.rep||(G.sw||0)<.7)return;
  const cy=2.3*m.sc,o=proj(C,[m.ex,cy,m.ez],W,H);if(!o)return;const pp=Math.max(o[2],Math.min(W,H)*.13/m.sc);G.pp=pp;const at=(x,y)=>[o[0]+x*pp,o[1]-(y-cy)*pp],d=m.d,L=Math.max(3,Math.min(W,H)*.009);
  const txt=(s,x,y,c,z=15,al='left')=>{X.font='900 '+z+'px "Zen Kaku Gothic New",sans-serif';X.textAlign=al;X.lineWidth=5;X.lineJoin='round';X.strokeStyle='#1b0d12';X.strokeText(s,x,y);X.fillStyle=c;X.fillText(s,x,y)};
  if(d<34){X.globalAlpha=sstep(34,24,d);const s=m.sc,g=at(m.gp[0]*s,m.gp[1]*s);X.strokeStyle='#ff4a42';X.lineWidth=L;X.beginPath();X.arc(g[0],g[1],.31*s*pp,0,7);X.stroke();
    if(UI.sv.wins<4){const h=at(.36*s,3.02*s),e=at(.62*s,1.80*s),c=at(.50*s,2.46*s);txt('盾 ×',g[0]-.36*s*pp,g[1]+5,'#ff8a80',15,'right');if(m.gu!='high')txt('兜 特大',h[0],h[1],'#ffcd45');if(m.gu!='mid')txt('胸 大',c[0],c[1]+5,'#fff');if(m.gu!='low')txt('鞍 珍事',e[0],e[1]+5,'#9fd0ff')}X.globalAlpha=1}
  const a=m.strike?m.strike.a:m.effAim(),c=at(a[0],a[1]),ok=d<=4.3&&d>=.6,col=m.strike?'#fff':ok?'#ffcd45':'#fff',R0=Math.max(15,pp*.13);
  X.lineWidth=L+3;X.strokeStyle='#1b0d12aa';const cr=()=>{X.beginPath();X.arc(c[0],c[1],R0,0,7);for(const[x,y]of[[1,0],[-1,0],[0,1],[0,-1]]){X.moveTo(c[0]+x*R0*.6,c[1]+y*R0*.6);X.lineTo(c[0]+x*R0*1.55,c[1]+y*R0*1.55)}X.stroke()};cr();X.lineWidth=L;X.strokeStyle=col;cr();
  if(!m.strike&&d<22){const q=R0+Math.max(0,d-2.6)*Math.min(W,H)*.024;X.beginPath();X.arc(c[0],c[1],q,0,7);X.lineWidth=ok?L*2.2:L;X.strokeStyle=ok?'#ffcd45':'#ffffffcc';X.stroke();if(ok){X.save();X.translate(c[0],c[1]-R0*2.3-8);txt('離せ！',0,0,'#ffcd45',30,'center');X.restore()}}
}
// --- 1こま ---
G.idle=0;let acc=0,lastHoof=0,lastHeart=0;
G.begin=(cfg)=>{G.cfg=cfg;const m=G.m=new Match(cfg);m.on=onEv;G.rep=null;G.rec=[];G.parts=[];G.gibs=[];G.cam=null;G.sw=0;G.cut=0;G.hot=0;G.endT=0;G.newEv={};G.fin=null;acc=0;G.cheer=.35;G.hitP=null;
  G.pMe=palOf(PLAYER,cfg.lance);G.pFo=palOf(cfg.foe,{...FL,c:cfg.foe.c});G.pSt=palOf({c:[.12,.3,.5],m:[.6,.6,.62],coat:[.30,.17,.09]});G.pal=PAL[cfg.foe.pal]};
// 着地点がよく見える固定カメラの場所を、障害物を避けて選ぶ
function spotFor(f,z0){const D=Math.sign(f[2]-z0)||1,S=World.side[Math.sign(f[2])||1].filter(e=>e.vis&&Math.abs(e.p[2]-f[2])<14&&Math.abs(e.p[0]-f[0])<14);let best=null,bs=1e9;for(const[x,y,z]of[[6.5,2,-6],[-6.5,2,-6],[7,2.2,3],[-7,2.2,3],[4,2,8],[-4,2,8],[5,7,-7],[-5,7,-7],[0,10,-7]]){const p=[f[0]+x,y,f[2]+D*z];let n=y*.15;for(let i=0;i<=12;i++){const q=lerp3(p,add(f,[0,.6,0]),i/13);for(const e of S)if(len(sub(q,e.p))<Math.min(e.r*1.5,len(e.h))+.2&&len(sub(e.p,f))>.8){n+=i<3?6:1}}if(n<bs){bs=n;best=p}}return best}
G.replay=(opt={})=>{const rec=G.recSave;if(!rec)return;const m=G.m=new Match(rec.cfg);m.on=onEv;m.silent=true;G.parts=[];G.gibs=[];G.cam=null;G.cut=0;G.shake=0;G.cz=rec.z0-2;G.fin=rec.fin;m.start();let i=0;while(i<rec.in.length&&m.ph=='charge'&&m.d>(opt.d||20)){m.step(rec.in[i++])}m.silent=false;G.rep={spot:rec.spot||(G.fin?spotFor(G.fin,rec.z0):null),i,in:rec.in,t:0,done:0,...opt};acc=0};
function sound(m,dt){const p=m.ph,d=m.d,near=p=='charge',v=Math.max(m.v,0);
  if(!G.mute){if(near||p=='pass'||(p=='fly'&&m.tt<1)){const h=Math.floor(m.pp*4+.1);if(h!=lastHoof){lastHoof=h;if(near&&d<17&&!G.rep){if(h%4==0)Snd.hoof(.45)}else Snd.hoof(near?clamp(v/22,.2,1)*(h%4<2?1:.75):.35)}}
    if(near&&d<24&&!m.strike){if(G.t-lastHeart>(d<6?.42:.56)){lastHeart=G.t;Snd.heart()}}}
  const sp=m.bodies[0]?len(m.bodies[0].V):0;G.cheer+=((near?.45+sstep(110,40,d)*.6-sstep(20,8,d)*.75:p=='ready'?.32:p=='fly'?.6:.4)-G.cheer)*Math.min(1,dt*1.6);
  Snd.frame({crowd:clamp(G.cheer,.05,1.4),wind:near?sstep(60,18,d)*clamp(v/33,0,1)*(d<9?.4:1):p=='fly'?clamp(sp/60,0,.9):.03,mus:near&&d<24?.08:near?.34:p=='ready'?.40:.2,int:near?.8:p=='ready'?.3:.6})}
G.frame=(rdt)=>{let m=G.m;const dt=rdt;G.t+=dt;
  if(m.ph=='ready'){G.idle+=dt;m.up=0;m.world&&0}
  else{acc+=dt;let n=0;while(acc>0&&n<16){const T=DT/m.ts();if(acc<T)break;acc-=T;n++;let inp=null;const chg=m.ph=='charge';
      if(chg){if(G.rep)inp=G.rep.in[G.rep.i++]||[m.aim[0],m.aim[1],0];else{const q=G.pt||{};const k=G.pp||60;if(q.dx||q.dy){m.aim[0]+=q.dx/k;m.aim[1]-=q.dy/k;q.dx=q.dy=0}if(G.keys){const s=2.1*DT/m.ts();m.aim[0]+=((G.keys.ArrowRight?1:0)-(G.keys.ArrowLeft?1:0))*s;m.aim[1]+=((G.keys.ArrowUp?1:0)-(G.keys.ArrowDown?1:0))*s}if(G.bot)G.bot(m);inp=[m.aim[0],m.aim[1],G.hold?1:0];G.rec.push(inp)}}
      m.step(inp)}if(n>=16)acc=0}
  // 土煙
  if(m.ph=='charge'||m.ph=='pass'){if(Math.random()<dt*40*clamp(m.v/18,0,1)&&m.d>9)smoke([m.px+rn(.3),.15,m.pz-.9],1,.5,1.6,0,1.1);if(Math.random()<dt*46*clamp(m.ve/18,0,1)&&m.d>7)smoke([m.ex+rn(.3),.15,m.ez+1],1,.6,1.8,0,1.5)}
  const b=m.bodies[0];if(b&&m.ph=='fly'){const sp=len(b.V);G.hot=clamp((sp-42)/70,0,.3);if(sp>16)for(let i=0;i<2;i++)G.parts.push({k:'b',p:add(b.p[Math.random()*15|0],b.V,-Math.random()*dt),v:add(mul(b.V,.12),[rn(1),rn(1),rn(1)]),w:.035,c:[1.1,.7,.25],l:0,L:.4,g:2})}else G.hot=0;
  const ps=m.ph=='charge'&&m.d<17?Math.max(.12,m.ts()):m.slow>0?.25:m.ph=='stop'?.1:1;stepParts(dt*ps);stepGibs(dt*(m.ph=='fly'||m.ph=='end'?m.ts():ps));
  G.shake*=Math.exp(-dt*4.2);G.flash*=Math.exp(-dt*9);if(G.ring){G.ring.t+=dt*(m.ph=='stop'?.6:1.5);if(G.ring.t>1)G.ring=null}
  const near=m.ph=='charge'?sstep(15,4,m.d):0;G.slowF+=((near>.3&&!G.rep?near*.55:m.slow>0?.5:0)-G.slowF)*Math.min(1,dt*9);const bl=m.ph=='charge'&&!G.rep?sstep(45,20,m.d)*(1-near)*.12+clamp(m.v/33,0,1)*.03:b&&m.ph=='fly'?clamp(len(b.V)/60,0,1)*.07:0;G.blur+=(bl-G.blur)*Math.min(1,dt*8);
  const C=camera(m,dt);CAMP=C.p;Rn.sn=Rn.pn=0;const W=innerWidth,H=innerHeight;drawParts();
  if(m.ph=='charge'&&!G.rep&&m.d>13)for(let i=0;i<16;i++){const k=(G.t*(1.4+i%5*.2)+i*.618)%1,a=i*2.4,q=2.1+i%4*.6,z=mix(26,-2,k);streak([m.px+Math.cos(a)*q*1.4,2.2+Math.sin(a)*q,m.pz+z],[m.px+Math.cos(a)*q*1.4,2.2+Math.sin(a)*q,m.pz+z+3.5],.012,[1,.95,.85],clamp(m.v/30,0,1)*.35*Math.sin(k*3.14),1)}
  let ring=null;if(G.ring){const q=proj(C,G.ring.p,1,1);if(q)ring=[q[0],1-q[1],G.ring.t*1.3,(1-G.ring.t)*.9]}
  const f=b?b.c:m.ph=='ready'?[m.px,1,m.pz+2]:m.ph=='charge'?[0,1,m.pz+Math.min(16,m.d*.5+4)]:[0,1,m.z0];
  render({cam:C,pal:G.pal,t:G.t,flash:0,meshes:build(m),props:[...World.batches,...Object.values(G.gb)],stat:World.stat,focus:f,shR:b?34:m.ph=='ready'?13:24,cheer:clamp(G.cheer,.15,1.5),blur:G.blur,slowF:G.slowF,ring,hitF:0,goldF:clamp(G.flash,0,1),near:m.ph=='fly'||m.ph=='end'?6.2:0,...focusOf(m,C)});
  G.C=C;sound(m,dt);reticle(m,C);UI.frame(m,dt)};
