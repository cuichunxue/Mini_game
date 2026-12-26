// ===== ゲームの中身: 馬の挙動・群れ・オオカミ・雷・記録 =====
const G={ph:'title',t:0,run:0,p:0,free:0,stress:0,msgq:[]},IN={x:0,y:0,m:0,jump:0,boost:0,neigh:0};
let P,H=[],BD=[],WV=[],BOLT=[],SLOT=[],TR=[],REC=[],best=null,uid=1;const EV=[];const ev=(k,...a)=>EV.push([k,...a]);
const AB=[[5,'追い風','スタミナの回復が速くなる'],[20,'いななき','オオカミを追い払い、迷い馬を呼び戻す'],[50,'大跳躍','ジャンプが大きくのびる'],[100,'黄金覚醒','スタミナ無限で最高速へ']];
{for(let i=0;SLOT.length<170;i++){const r=2.75*Math.sqrt(i+1.8),a=i*2.39996,x=Math.cos(a)*r*1.05,z=Math.sin(a)*r*.82;if(Math.abs(x)<2.1&&Math.abs(z)<3.4)continue;if(Math.abs(x)<3.4-z*.14&&z<-1&&z>-17)continue;if(Math.abs(x)<1.5&&z>0&&z<10)continue;SLOT.push([x,z])}}
const mkHorse=(x,z,st,band)=>({id:uid++,x,y:gh(x,z),z,yaw:rnd(TAU),v:0,vy:0,air:0,ab:0,ph:rnd(),coat:rnd()<.13?6:[0,0,1,1,2,3,4,5,7][rnd(9)|0],sd:rnd(),s:rnd(.90,1.06),st,band,far:0,gz:rnd()<.7?1:0,pit:0,lean:0,t:rnd(50),gold:0});
const BANDS=[[14,215,4],[-34,390,6],[42,545,9],[-52,690,10],[48,840,12],[-18,1065,12],[78,1215,14],[-84,1330,16],[24,1655,16],[-46,1985,18],[52,2150,20]];
function resetGame(o){srnd((Date.now()&65535)+3);G.ph=o.ph||'intro';G.t=0;G.run=0;G.free=o.free||0;G.p=o.free?.12:0;G.stress=0;G.max=1;G.top=0;G.jump=0;G.lost=0;G.lv=0;G.gold=0;G.neCd=0;G.stop=0;G.hint=0;G.wv=0;G.thT=2;G.over=0;G.fade=0;G.safe=[START[0],START[1],0];G.cheer=0;G.shake=0;
 P={x:START[0],z:START[1],y:gh(START[0],START[1]),yaw:0,v:0,vy:0,air:0,ab:0,st:100,ph:0,lean:0,bend:0,pit:0,brake:0,tired:0,crouch:0,neigh:0,rear:0,jx:0,jz:0,coat:o.coat??0,sd:.41,tail:0,swim:0,hy:0,land:0,stum:0,jcd:0,t:0};
 H=[];BD=[];WV=[];BOLT=[];TR=[];REC=[];best=null;for(const[x,z,n]of BANDS){const b={x,z,n,g:0,on:0,run:0,yaw:0};b.m=[];for(let i=0;i<n;i++){const a=i*2.4,r=2.6*Math.sqrt(i+.5);const h=mkHorse(x+Math.cos(a)*r,z+Math.sin(a)*r,'wild',b);h.ox=Math.cos(a)*r;h.oz=Math.sin(a)*r;H.push(h);b.m.push(h)}BD.push(b)}
 CAM.yaw=0;CAM.y=P.y;herdN()}
let hn=1;const herdN=()=>{hn=1;for(const h of H)if(h.st=='herd')hn++;return hn};
function assign(){let i=0;for(const h of H)if(h.st=='herd')h.sl=SLOT[i++%SLOT.length]}
function lose(h,why){if(h.st!='herd')return;h.st='lost';h.band=null;h.lt=0;h.lg=0;h.lyaw=h.yaw+rnd(-1,1);G.lost++;G.lnew=(G.lnew||0)+1;G.lwhy=why;G.lT=.35}
function join(list){for(const h of list){h.st='herd';h.far=0;h.gz=0}const a=hn;herdN();assign();G.max=Math.max(G.max,hn);ev('join',list.length,hn);G.cheer=1.6;for(let i=0;i<AB.length;i++)if(a<AB[i][0]&&hn>=AB[i][0]&&G.lv<=i){G.lv=i+1;ev('ability',i);if(i==3){G.gold=1;P.st=100;for(let k=0;k<60;k++)PT.add(P.x+rnd(-14,14),P.y+rnd(0,3),P.z+rnd(-14,14),0,rnd(1,4),0,rnd(.05,.13),0,rnd(1,2.4),[1,.75,.25],-.9)}}}
function respawn(why){if(G.over)return;G.over=1.5;ev('fall',why);const n=H.filter(h=>h.st=='herd').sort(()=>Math.random()-.5).slice(0,Math.floor((hn-1)*.1));n.forEach(h=>lose(h,'落下'))}
const slopeAlong=(x,z,yaw)=>{const s=Math.sin(yaw),c=Math.cos(yaw);return(gh(x+s*1.6,z+c*1.6)-gh(x-s*1.6,z-c*1.6))/3.2};
const ANG={v:0};
// ムチ: 馬の尻に入れると1.5秒加速。拍に合わせると楽に続き、連打は逆効果。左右に弾くと決まった角度だけ向きを変える
const WB=[.80,1.42];function whip(d=0){const p=P,s=p.t-(p.wt??-9);if(G.ph!='run'||G.over)return;
 if(d){p.wr=(p.wr||0)*0-d*30*PI/180;p.wsd=d;p.wa=.42;p.wk=.5;ev('crack',1);return}
 p.wsd=0;if(s<.38){p.st=Math.max(0,p.st-6);p.cb=0;p.wt=p.t;p.wa=.42;ev('mash');return}
 const good=s>=WB[0]&&s<=WB[1];p.cb=good?(p.cb||0)+1:0;p.wt=p.t;p.wa=.42;p.wk=.5;if(p.tired&&!G.gold){ev('crack',0);return}
 p.wb=1.5;if(!G.gold)p.st=Math.max(0,p.st-(good?6:16));ev('crack',1);if(good)ev('beat',p.cb);
 for(const w of WV)if(Math.hypot(w.x-p.x,w.z-p.z)<8){w.flee=1.6;w.cd=3;w.yaw=Math.atan2(w.x-p.x,w.z-p.z)}}
function stepPlayer(dt){const p=P;p.t+=dt;p.jcd-=dt;p.land=Math.max(0,p.land-dt*2.6);p.stum=Math.max(0,p.stum-dt);p.neigh=Math.max(0,p.neigh-dt);p.wb=Math.max(0,(p.wb||0)-dt);p.wa=Math.max(0,(p.wa||0)-dt);p.wk=Math.max(0,(p.wk||0)-dt);const wh=p.wb>0;
 // 方向入力: 手ぶれをならし、正面±8度は直進、小さな傾きほど緩やかに曲げる
 const m=IN.m,sn=G.sens??1,k0=1-Math.exp(-13*dt);p.ix=m>.06?mix(p.ix||0,IN.x/m,(p.im||0)<.06?1:k0):0;p.iy=m>.06?mix(p.iy||0,IN.y/m,(p.im||0)<.06?1:k0):0;p.im=m;let want=p.yaw;if(m>.06){const a=Math.atan2(p.ix,p.iy),A=Math.abs(a),h=PI/2;want=CAM.yaw-(A<h?Math.sign(a)*h*Math.pow(clamp((A-.14)/(h-.14)),[1.9,1.6,1.25][sn])*smooth(.08,.42,m):a)}
 const dy=wrap(want-p.yaw),wet=ENV.uWet||0;
 const boost=(IN.boost||wh)&&(p.st>2||G.gold)&&m>.2&&!p.swim&&(!p.tired||G.gold);const sl=p.ab?0:slopeAlong(p.x,p.z,p.yaw);let vm=m<.06?0:17.4*Math.pow(clamp((m-.05)/.9),1.25)+.6;if(boost)vm=G.gold?29.5:wh?24.4+Math.min(4,p.cb||0)*.8:25.6;if(p.tired)vm=Math.min(vm,13.2);if(vm>5)vm*=clamp(1-sl*.75,.58,1.30);if(p.swim)vm=Math.min(vm,6.2);if(p.stum>0)vm*=.6;
 const rev=m>.06&&Math.abs(dy)>2.1&&p.v>5;p.brake=damp(p.brake,(rev||(m<.06&&p.v>9&&0))&&!p.ab?1:0,9,dt);if(rev)vm=Math.min(vm,3.5);
 const ac=p.ab?.6:vm>p.v?(boost?9.5:p.v<9?7.5:5):(rev?17:5);p.v+=clamp(vm-p.v,-ac*dt,ac*dt);
 const tr=(p.ab?.5:mix(2.5,G.gold?1.25:1.15,smooth(3,18,p.v))*[.8,1,1.3][sn]*(1-wet*.28)*(boost?.86:1))*(p.swim?.7:1);const dw=clamp(dy*2.6,-tr,tr);ANG.v=damp(ANG.v,m>.06?dw:0,p.ab?3:6.5,dt);p.yaw=wrap(p.yaw+ANG.v*dt);let wq=0;if(p.wr){wq=clamp(p.wr,-1.5*dt,1.5*dt);p.wr=Math.abs(p.wr)<=1.5*dt?0:p.wr-wq;p.yaw=wrap(p.yaw+wq);CAM.yaw+=wq}
 p.lean=damp(p.lean,clamp((ANG.v+wq/dt*.8)*p.v*.017,-.36,.36),6,dt);p.bend=damp(p.bend,clamp(ANG.v*.55,-1,1),6,dt);
 if(boost&&!G.gold){p.st-=(wh?6:19)*dt}else p.st+=(p.swim?-6:(G.lv>0?17:11)*(p.v<8?1.35:1))*dt;p.st=clamp(p.st,0,100);if(p.st<=1)p.tired=1;if(p.st>30)p.tired=0;p.bo=boost;p.crouch=damp(p.crouch,smooth(6,16,p.v)*.8+(boost?.25:0),5,dt);
 // ジャンプ
 if(IN.jump>0&&!p.ab&&p.jcd<=0&&!p.swim){IN.jump=0;p.vy=(G.lv>2?9.0:7.3)+Math.max(0,sl)*p.v*.45;p.ab=1;p.jx=p.x;p.jz=p.z;p.jy=p.y;p.jcd=.35;p.top=p.y;ev('jump')}
 IN.jump=Math.max(0,IN.jump-dt);
 const s=Math.sin(p.yaw),c=Math.cos(p.yaw);let nx=p.x+s*p.v*dt,nz=p.z+c*p.v*dt;const L=waterAt(nx,nz);if(p.swim||(L>-50&&p.y<L-.35))nx+=3.6*dt;
 nx=clamp(nx,-690,690);nz=clamp(nz,-110,2770);let g=gh(nx,nz);const lim=p.ab?1.0:.35+p.v*dt*1.5;
 if(g-p.y>lim){const a=gh(nx,p.z),b=gh(p.x,nz);if(a-p.y<=lim){nz=p.z}else if(b-p.y<=lim){nx=p.x}else{nx=p.x;nz=p.z}g=gh(nx,nz);if(p.v>9){G.shake=.5;ev('bump')}p.v*=.55}
 // 岩と木
 for(const o of nearObs(nx,nz)){const dx=nx-o[0],dz=nz-o[1],d=Math.hypot(dx,dz),r=o[2]+.55;if(d<r&&p.y<o[3]){const k=(r-d)/(d+.01);nx+=dx*k;nz+=dz*k;const hd=-(dx*s+dz*c)/(d+.01);if(hd>.55&&p.v>7){p.v*=.45;G.shake=.7;p.stum=.5;ev('bump')}}}
 for(const l of LOGS){const dx=nx-l[0],dz=nz-l[1];if(dx*dx+dz*dz>16)continue;const cy=Math.cos(l[2]),sy=Math.sin(l[2]),u=dx*cy-dz*sy,w=dx*sy+dz*cy;if(Math.abs(u)<3.5&&Math.abs(w)<.75&&p.y-gh(nx,nz)<.75&&p.stum<=0&&p.v>3){p.v*=.5;p.stum=.7;p.st=Math.max(0,p.st-12);G.shake=.6;ev('bump')}}
 const wL=waterAt(nx,nz),deep=wL-g;p.x=nx;p.z=nz;
 if(p.ab){p.vy-=15.5*dt;p.y+=p.vy*dt;p.top=Math.max(p.top,p.y);const fl=deep>1.35?wL-1.2:g;if(p.y<=fl&&p.vy<=0){p.y=fl;p.ab=0;const d=Math.hypot(p.x-p.jx,p.z-p.jz),drop=p.top-p.y;p.land=1;G.shake=Math.min(1,.25+drop*.06);if(d>5&&deep<1.35&&!G.over&&p.y>-5){if(d>G.jump){G.jump=d;if(d>11)G.saveIn=.75}ev('land',d,p.y<p.jy-3)}if(drop>14){p.v*=.6;p.stum=.6}if(deep>.2)splash(p.x,wL,p.z,14);else dust(p.x,p.y,p.z,10,p.v)}}
 else{if(deep>1.35){if(!p.swim){ev('swim');splash(p.x,wL,p.z,14)}p.swim=1;p.y=damp(p.y,wL-1.2,8,dt);if(Math.random()<.4)splash(p.x+s,wL,p.z+c,1)}else{p.swim=0;if(p.y-g>.30+p.v*dt*.75&&p.v>5){p.ab=1;p.vy=clamp(sl,-1,1)*p.v*.55;p.jx=p.x;p.jz=p.z;p.jy=p.y;p.top=p.y}else p.y=g}}
 p.air=damp(p.air,p.ab?1:0,p.ab?14:11,dt);
 const kph=p.v*3.6;G.top=Math.max(G.top,kph);
 const gp=p.ab||p.swim?0:Math.atan(clamp(slopeAlong(p.x,p.z,p.yaw),-1.2,1.2));p.pit=damp(p.pit,-gp,8,dt);
 const f0=p.ph;gaitAt(p.v,_g);const f=p.swim?1.1:_g[1];if(!p.ab)p.ph=(p.ph+f*dt)%1;else p.ph=(p.ph+f*dt*.12)%1;
 if(!p.ab&&p.v>.6)for(let k=0;k<4;k++){const h=_g[7+k]%1,a=(h-f0+1)%1,b=(p.ph-f0+1)%1;if(a<b){const w=deep>.05;SND.hoof(mix(.35,.9,clamp(p.v/18)),w);if(w)splash(p.x+rnd(-.3,.3),wL,p.z+rnd(-.5,.5),3);else if(p.v>8)dust(p.x+rnd(-.3,.3),p.y,p.z+rnd(-.6,.2),1,p.v)}}
 // 奈落・滝
 if(!G.over){if(p.y<-7&&Math.abs(p.z-canyonZ(p.x))<16)respawn('峡谷に落ちた');else if(p.swim&&p.x>FALL-4)respawn('滝に流された');else if(!p.ab&&!p.swim&&deep<.2&&gn(p.x,p.z)[1]>.8&&Math.abs(p.z-canyonZ(p.x))>canyonW(p.x)+7&&(G.sT=(G.sT||0)+dt)>.4){G.sT=0;G.safe=[p.x,p.z,p.yaw]}}
 // 急旋回で群れが乱れる
 if(hn>8&&Math.abs(ANG.v)*p.v>19.5&&!p.ab){G.stress+=dt;if(G.stress>.35&&!G.wrn){G.wrn=1;ev('warn')}if(G.stress>.95){G.stress=.45;const k=Math.max(1,Math.round(hn*.035));H.filter(h=>h.st=='herd').sort((a,b)=>Math.hypot(b.x-p.x,b.z-p.z)-Math.hypot(a.x-p.x,a.z-p.z)).slice(0,k).forEach(h=>lose(h,'急旋回'))}}else{G.stress=Math.max(0,G.stress-dt*.8);if(G.stress==0)G.wrn=0}
 // いななき
 G.neCd=Math.max(0,G.neCd-dt);if(IN.neigh){IN.neigh=0;if(G.lv>1&&G.neCd<=0){G.neCd=9;p.neigh=1.1;if(p.v<1.5)p.rear=1.4;ev('neigh');for(const w of WV)if(Math.hypot(w.x-p.x,w.z-p.z)<80){w.flee=5;w.yaw=Math.atan2(w.x-p.x,w.z-p.z)}const b=H.filter(h=>h.st=='lost'&&Math.hypot(h.x-p.x,h.z-p.z)<130);if(b.length)join(b);for(let i=0;i<40;i++){const a=i/40*TAU;PT.add(p.x+Math.cos(a)*2,p.y+1,p.z+Math.sin(a)*2,Math.cos(a)*22,.5,Math.sin(a)*22,.35,1.2,.9,[.95,.9,.7],.35)}}}
 p.rear=Math.max(0,p.rear-dt)}
const dust=(x,y,z,n,v)=>{if(ENV.uWet>.5)return;for(let i=0;i<n;i++)PT.add(x+rnd(-.4,.4),y+.1,z+rnd(-.4,.4),rnd(-1,1),rnd(.4,1.6),rnd(-1,1),rnd(.2,.4),rnd(.9,1.9),rnd(.5,1.0),[.40,.31,.18],.26)};
const splash=(x,y,z,n)=>{for(let i=0;i<n;i++)PT.add(x+rnd(-.6,.6),y+.05,z+rnd(-.6,.6),rnd(-2.4,2.4),rnd(1.5,5),rnd(-2.4,2.4),rnd(.06,.16),.35,rnd(.35,.8),[.8,.88,.92],.65,11)};
function moveHorse(h,wy,wv,dt,tr=2.3,ac=10){const d=wrap(wy-h.yaw),w=clamp(d*4,-tr,tr);if(!h.ab){h.yaw=wrap(h.yaw+w*dt);h.v+=clamp(wv-h.v,-ac*1.2*dt,ac*dt)}h.lean=damp(h.lean,clamp(w*h.v*.014,-.3,.3),5,dt);
 const s=Math.sin(h.yaw),c=Math.cos(h.yaw);let nx=h.x+s*h.v*dt,nz=h.z+c*h.v*dt;if(!h.ab)for(const o of nearObs(nx,nz)){const dx=nx-o[0],dz=nz-o[1],r=o[2]+.7,D=dx*dx+dz*dz;if(D<r*r){const q=Math.sqrt(D),k=(r-q)/(q+.01);nx+=dx*k;nz+=dz*k}else if(D<70&&h.v>5){const ah=-(dx*s+dz*c),la=dx*c-dz*s;if(ah>0&&Math.abs(la)<r+.9){const k=(la>0?1:-1)*(1-ah/9)*5*dt;nx+=c*k;nz-=s*k}}}
 let g=gh(nx,nz);if(!h.ab&&g-h.y>.5+h.v*dt*2.2){nx=h.x;nz=h.z;g=gh(nx,nz);h.v*=.6;h.yaw+=dt*2}if(h.ab&&g-h.y>1.6){g=h.y;}
 h.x=nx;h.z=nz;const L=waterAt(nx,nz),dp=L-g;h.wd=dp;
 if(h.ab){h.vy-=15.5*dt;h.y+=h.vy*dt;if(h.y<=g&&h.vy<0){h.y=g;h.ab=0}}else{const y=dp>1.35?L-1.2:g;if(h.y-y>.45+h.v*dt&&h.v>4&&dp<.5){h.ab=1;h.vy=.5}else{h.y=h.y-y>.6?damp(h.y,y,10,dt):y;if(dp>1.35)h.x+=1.8*dt}
  if(h.v>4){const q=gh(nx+s*3.2,nz+c*3.2);if(q<g-6&&dp<0){if(h.st!='herd'||(P.z-canyonZ(P.x))*(nz-canyonZ(nx))<0||P.ab||P.v>12){h.ab=1;h.vy=rnd(7.6,8.8);h.v=Math.max(h.v,rnd(17,20))}else h.v=0}}
  if(h.v>4)for(const l of LOGS){const dx=l[0]-nx,dz=l[1]-nz;if(dx*dx+dz*dz<20&&dx*s+dz*c>1.4){h.ab=1;h.vy=5.4;break}}}
 h.air=damp(h.air,h.ab?1:0,11,dt);gaitAt(h.v/(h.w?.62:1),_g);h.ph=(h.ph+_g[1]*(h.w?1.25:1)*dt*(h.ab?.15:1))%1;h.t+=dt;h.pit=h.ab?damp(h.pit,0,5,dt):damp(h.pit,-Math.atan(clamp(slopeAlong(nx,nz,h.yaw),-1,1)),6,dt);h.gs=damp(h.gs||0,h.v<.3&&h.gz&&Math.sin(h.t*.21+h.sd*9)>-.3?1:0,2,dt);h.br=0}
const GR=new Map();
function stepHerd(dt){const p=P,s=Math.sin(G.hy=dampA(G.hy??p.yaw,p.yaw,2.4,dt)),c=Math.cos(G.hy),gN=hn;
 GR.clear();for(const h of H){const k=Math.floor(h.x/3)*8192+Math.floor(h.z/3);const l=GR.get(k);l?l.push(h):GR.set(k,[h])}
 for(const h of H){const pd=Math.hypot(h.x-p.x,h.z-p.z);if(pd>330&&h.st!='herd')continue;
  if(h.st=='herd'){const[lx,lz]=h.sl||SLOT[0],fw=lz+2+gN*.05,tx=p.x+c*lx+s*fw,tz=p.z-s*lx+c*fw,dx=tx-h.x,dz=tz-h.z,d=Math.hypot(dx,dz);let vx=s*p.v+dx*.85,vz=c*p.v+dz*.85,v=Math.hypot(vx,vz),mx=Math.max(p.v*1.24+4.5,d>12?15:5);if(p.v<1.2&&d<3.5)v=0;v=Math.min(v,mx);const y=v>.3?Math.atan2(vx,vz):h.yaw;h.gz=1;moveHorse(h,y,v,dt,2.5,12);
   if(h.wd>1.35&&Math.random()<dt*.030)lose(h,'激流');if(h.y<-6&&Math.abs(h.z-canyonZ(h.x))<14){lose(h,'落下');h.st='gone'}
   h.far=pd>58+gN*.12?h.far+dt:0;if(h.far>3.2)lose(h,'はぐれ');h.gold=damp(h.gold,G.gold?1:0,1.2,dt);if(h.v>9&&!h.ab&&Math.random()<dt*2.2&&pd<45)h.wd>.05?splash(h.x,waterAt(h.x,h.z),h.z,2):dust(h.x,h.y,h.z,1,9)}
  else if(h.st=='wild'){const b=h.band;let v=0,y=h.yaw;if(b.run){const tx=b.x+h.ox*1.15,tz=b.z+h.oz*1.15,vx=Math.sin(b.yaw)*b.v+(tx-h.x)*.8,vz=Math.cos(b.yaw)*b.v+(tz-h.z)*.8;v=Math.min(16,Math.hypot(vx,vz));y=Math.atan2(vx,vz);if(v<.5)v=0}moveHorse(h,y,v,dt)}
  else if(h.st=='lost'){h.lt+=dt;h.gold=0;moveHorse(h,h.lyaw,h.lt<3?11:h.lt<4.5?4:0,dt);if(pd<9&&h.lt>1.6&&p.v>2){h.lg+=dt;if(h.lg>.45)join([h])}else h.lg=0}
  const kx=Math.floor(h.x/3),kz=Math.floor(h.z/3);if(pd<75)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const l=GR.get((kx+i)*8192+kz+j);if(l)for(const o of l)if(o!==h){const dx=h.x-o.x,dz=h.z-o.z,D=dx*dx+dz*dz;if(D<4.4&&D>1e-4){const q=Math.sqrt(D),k=(2.1-q)*3*dt/q;h.x+=dx*k;h.z+=dz*k}}}
  if(pd<3&&h.st!='gone'){const k=(3-pd)*6*dt/(pd+.01);h.x+=(h.x-p.x)*k;h.z+=(h.z-p.z)*k}}
 if(H.some(h=>h.st=='gone'))H=H.filter(h=>h.st!='gone');
 // 野生馬の一団
 for(const b of BD){if(b.on)continue;let md=1e9,cx=0,cz=0;for(const h of b.m){md=Math.min(md,Math.hypot(h.x-p.x,h.z-p.z));cx+=h.x;cz+=h.z}cx/=b.n;cz/=b.n;b.cx=cx;b.cz=cz;b.md=md;
  if(md<34&&!b.run){b.run=1;b.yaw=p.yaw;b.v=6;b.x=cx;b.z=cz;ev('band',b.n)}if(b.run&&md>100){b.run=0;b.g=0}
  if(b.run){let y=p.yaw;const nz=b.z+Math.cos(y)*30,nx=b.x+Math.sin(y)*30;if(Math.abs(nz-riverZ(nx))<riverW(nx)+12||Math.abs(nz-canyonZ(nx))<canyonW(nx)+14||Math.abs(nx)>560)y=b.yaw+1.2;b.yaw=dampA(b.yaw,y,.9,dt);b.v=damp(b.v,md<34?12.2:3,1.2,dt);b.x+=Math.sin(b.yaw)*b.v*dt;b.z+=Math.cos(b.yaw)*b.v*dt;b.x=mix(b.x,cx,.6*dt);b.z=mix(b.z,cz,.6*dt)}
  if(md<12&&p.v>4){b.g+=dt/(1.0+b.n*.028)}else b.g=Math.max(0,b.g-dt*.35);if(b.g>=1){b.on=1;for(const h of b.m)h.band=null;join(b.m)}}
 G.lT-=dt;if(G.lnew&&G.lT<=0){herdN();assign();ev('lost',G.lnew,G.lwhy);G.lnew=0}}
function spawnWolves(n){const p=P;for(let i=0;i<n;i++){const a=p.yaw+PI+(i/(n-1)-.5)*2.1,r=rnd(44,58),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r,w=mkHorse(x,z,'wolf');w.w=1;w.s=rnd(1.02,1.25);w.yaw=p.yaw;w.flee=0;w.cd=rnd(1,3);w.a=rnd(-1,1);w.life=0;WV.push(w)}ev('wolves')}
function stepWolves(dt){const p=P;if(!G.free&&G.ph=='run'){if(G.wv==0&&p.z>1000&&p.z<1420){G.wv=1;spawnWolves(7)}if(G.wv<2&&p.z>1950&&p.z<2250){G.wv=2;spawnWolves(9)}}
 for(const w of WV){w.life+=dt;w.cd-=dt;const d=Math.hypot(w.x-p.x,w.z-p.z);if(w.life>34||d>150||p.z>2380){w.flee=9}if(w.flee>0){w.flee-=dt;moveHorse(w,w.yaw,17,dt,2.5);if(d>110)w.dead=1;continue}
  if(!w.tg||w.tg.st!='herd'||(w.rt-=dt)<0){w.rt=1.2;w.tg=null;let m=1e9;for(const h of H)if(h.st=='herd'){const q=Math.hypot(h.x-w.x,h.z-w.z)+Math.sin(h.id*7+w.id)*5;if(q<m){m=q;w.tg=h}}}
  const t=w.tg||p,dx=t.x-w.x,dz=t.z-w.z,q=Math.hypot(dx,dz),of=q>7?w.a*.45:0;moveHorse(w,Math.atan2(dx,dz)+of,q<1.6?t.v:w.cd>0&&q<9?t.v*.96:20.4,dt,3.2,14);
  if(q<2.4&&w.cd<=0&&!t.ab){w.cd=rnd(3,4.6);if(t===p){p.st=Math.max(0,p.st-18);p.v*=.72;G.shake=.6;ev('bite')}else lose(t,'オオカミ')}
  if(d<1.7&&p.v>14&&!w.kd){w.kd=1;w.flee=6;w.yaw=Math.atan2(w.x-p.x,w.z-p.z);w.ab=1;w.vy=5;w.v=14;G.shake=.4;ev('trample');dust(w.x,w.y,w.z,8,9)}
  for(const o of WV)if(o!==w){const a=w.x-o.x,b=w.z-o.z,D=a*a+b*b;if(D<5&&D>1e-3){w.x+=a*dt*1.6;w.z+=b*dt*1.6}}}
 WV=WV.filter(w=>!w.dead)}
function stepStorm(dt){for(const b of BOLT)b.t-=dt;BOLT=BOLT.filter(b=>b.t>-.45);for(const b of BOLT)if(!b.hit&&b.t<=0){b.hit=1;ENV.uFlash=b.far?.45:1.1;SND.thunder(b.far?.8:.05);if(!b.far){G.shake=.9;for(let i=0;i<26;i++)PT.add(b.x,gh(b.x,b.z)+.3,b.z,rnd(-6,6),rnd(3,10),rnd(-6,6),rnd(.05,.12),0,rnd(.4,.9),[1,.85,.5],-.95,14);if(Math.hypot(b.x-P.x,b.z-P.z)<5&&!P.ab){P.st=Math.max(0,P.st-35);P.v*=.5;P.stum=.6;ev('zap')}let k=0;for(const h of H)if(h.st=='herd'&&k<2&&Math.hypot(b.x-h.x,b.z-h.z)<5){lose(h,'落雷');k++}}}
 ENV.uFlash=Math.max(0,(ENV.uFlash||0)-dt*4.5);if(CLK.st>.5&&G.ph=='run'){G.thT-=dt;if(G.thT<=0){G.thT=rnd(1.4,2.8);const far=rnd()<.4,s=Math.sin(P.yaw),c=Math.cos(P.yaw),a=far?rnd(120,240):P.v*1.35+rnd(-4,16),l=far?rnd(-150,150):rnd(-13,13);BOLT.push({x:P.x+s*a+c*l,z:P.z+c*a-s*l,t:far?0:1.25,far,sd:rnd(1e6)|0})}}}
const CAM={yaw:0,y:0,d:7,h:3,fov:1.05,roll:0,sx:0,sy:0,eye:[0,60,0],at:[0,50,10]};
function camRun(dt){const p=P,st=IN.m>.06?Math.abs(wrap(p.yaw-CAM.yaw)):0,fol=(p.v>.5?mix(1.2,2.9,smooth(2,14,p.v)):.0)*(st>1.5?smooth(2.9,1.5,st):1);CAM.yaw=dampA(CAM.yaw,p.yaw,fol,dt);CAM.y=damp(CAM.y,p.y,p.ab?5:9,dt);const port=innerHeight>innerWidth,hk=Math.min(1,(hn-1)/95),bo=p.bo?1:0;
 CAM.d=damp(CAM.d,(port?7.4:6.4)+hk*4.6+bo*.6+(p.ab?1.6:0),2,dt);CAM.h=damp(CAM.h,(port?3.0:2.55)+hk*2.7-bo*.35,2,dt);CAM.fov=damp(CAM.fov,(port?1.10:.92)+smooth(8,17,p.v)*.08+bo*.20+(G.gold&&bo?.08:0),3.5,dt);CAM.roll=damp(CAM.roll,-p.lean*.16,4,dt);
 const s=Math.sin(CAM.yaw),c=Math.cos(CAM.yaw),bob=Math.cos(TAU*(p.ph-.1))*smooth(6,17,p.v)*(p.ab?0:.035);G.shake=Math.max(0,G.shake-dt*1.8);const k=G.shake*G.shake*.35*(G.noshake?.2:1);let e=[p.x-s*CAM.d+rnd(-k,k),CAM.y+CAM.h+bob+rnd(-k,k),p.z-c*CAM.d];e[1]=Math.max(e[1],gh(e[0],e[2])+1.1,gh(e[0]+s*2,e[2]+c*2)+.8);CAM.eye=e;CAM.at=[p.x+s*7,CAM.y+1.75+hk*.4,p.z+c*7]}
function camIntro(t){const p=P,u=smooth(0,1,t/3.6),a=mix(-2.45,-PI*2,u)+PI,r=mix(3.4,8.2,u),h=mix(1.7,3.1,u);const fy=p.y;CAM.eye=[p.x+Math.sin(a)*r,Math.max(fy+h,gh(p.x+Math.sin(a)*r,p.z+Math.cos(a)*r)+1),p.z+Math.cos(a)*r];CAM.at=[p.x,fy+mix(1.9,1.9,u),p.z+mix(.3,7,smooth(.72,1,u))];CAM.fov=mix(.85,innerHeight>innerWidth?1.1:.92,u);CAM.roll=0;CAM.y=p.y;CAM.yaw=0}
function camTitle(t){const p=P,port=innerHeight>innerWidth,a=2.62+Math.sin(t*.16)*.16,r=port?6.6:5.6;CAM.eye=[p.x+Math.sin(a)*r,p.y+1.35,p.z+Math.cos(a)*r];CAM.eye[1]=Math.max(CAM.eye[1],gh(CAM.eye[0],CAM.eye[2])+.9);CAM.at=port?[p.x+.2,p.y+1.25,p.z+1.0]:[p.x+2.1,p.y+1.7,p.z+1.0];CAM.fov=port?.98:.78;CAM.roll=0}
function camEnd(t){const p=P,a=p.yaw+PI-.5+t*.13,r=13+Math.min(9,t*1.4)+hn*.05;CAM.eye=[p.x+Math.sin(a)*r,0,p.z+Math.cos(a)*r];CAM.eye[1]=Math.max(p.y+4+hn*.03,gh(CAM.eye[0],CAM.eye[2])+2);CAM.at=[p.x,p.y+2.6,p.z];CAM.fov=1.0;CAM.roll=0}
function tick(dt){G.t+=dt;ENV.uTime=(ENV.uTime||0)+dt;
 if(G.ph=='intro'){IN.jump=IN.neigh=0;P.t+=dt;if(G.t>1.5&&!G.nd){G.nd=1;P.neigh=1.1;P.rear=1.5;ev('neigh0')}P.rear=Math.max(0,P.rear-dt);P.neigh=Math.max(0,P.neigh-dt);for(const h of H)h.t+=dt;camIntro(G.t);if(G.t>3.6||(G.t>.6&&IN.m>.3)){G.ph='run';G.t=0;G.nd=0;ev('go')}}
 else if(G.ph=='title'){P.t+=dt;camTitle(G.t);for(const h of H)h.t+=dt}
 else if(G.ph=='run'){G.run+=dt;G.cheer=Math.max(0,G.cheer-dt);
  if(G.over){G.over-=dt;G.fade=smooth(1.5,1.0,G.over);if(G.over<=.45&&!G.rs){G.rs=1;[P.x,P.z,P.yaw]=G.safe;P.y=gh(P.x,P.z);P.v=0;P.vy=0;P.ab=0;P.air=0;P.swim=0;P.st=Math.max(P.st,50);CAM.yaw=P.yaw;CAM.y=P.y;for(const h of H)if(h.st=='herd'){const[lx,lz]=h.sl||SLOT[0],s=Math.sin(P.yaw),c=Math.cos(P.yaw),b=lz-8;h.x=P.x+c*lx+s*b;h.z=P.z-s*lx+c*b;h.y=gh(h.x,h.z);h.ab=0;h.v=0}WV=[]}if(G.over<=0){G.over=0;G.rs=0}if(G.over<.45)G.fade=smooth(0,.45,G.over);if(G.over>.45)stepPlayer(dt)}
  else{G.fade=0;stepPlayer(dt)}
  stepHerd(dt);stepWolves(dt);if(!G.free)stepStorm(dt);if(!G.free&&!G.done)G.p=Math.max(G.p,clamp((P.z-40)/(GOAL[1]-40)));if(!G.done&&!G.free&&Math.hypot(P.x-GOAL[0],P.z-GOAL[1])<30){G.done=1;G.p=1;G.ph='end';G.t=0;G.time=G.run;G.fin=herdN();WV=[];ev('goal')}
  camRun(dt);record(dt)}
 else if(G.ph=='end'){P.v=damp(P.v,0,1.6,dt);const y=P.yaw;P.x+=Math.sin(y)*P.v*dt;P.z+=Math.cos(y)*P.v*dt;if(P.ab||P.y>gh(P.x,P.z)+.1){P.y=damp(P.y,gh(P.x,P.z),6,dt)}else P.y=gh(P.x,P.z);P.ab=0;P.air=damp(P.air,0,9,dt);P.t+=dt;P.crouch=damp(P.crouch,0,2,dt);P.lean*=.95;P.bend*=.95;P.pit=damp(P.pit,-Math.atan(slopeAlong(P.x,P.z,P.yaw)),4,dt);gaitAt(P.v,_g);P.ph=(P.ph+_g[1]*dt)%1;if(G.t>1.8&&!G.nd){G.nd=1;P.rear=2.2;P.neigh=1.2;ev('neigh0')}P.rear=Math.max(0,P.rear-dt);P.neigh=Math.max(0,P.neigh-dt);G.cheer=G.t>1&&G.t<6?1:0;stepHerd(dt);camEnd(G.t)}
 else if(G.ph=='replay')stepReplay(dt);
 if(G.gold&&G.ph!='replay'&&Math.random()<dt*40)PT.add(P.x+rnd(-12,12),P.y+rnd(.2,2.5),P.z+rnd(-12,12),0,rnd(.4,1.4),0,rnd(.03,.08),0,rnd(.8,1.6),[1,.72,.22],-.85);
 setMood(G.p);PT.step(dt)}
// --- リプレイ: 直近の全頭の姿勢を記録し、最長ジャンプの前後を保存 ---
const F=13;function snap(){const l=[[0,P.x,P.y,P.z,P.yaw,P.pit,P.v,P.ph,P.air,P.vy,P.lean,G.gold,P.crouch]];for(const h of H)if(h.st=='herd'&&Math.hypot(h.x-P.x,h.z-P.z)<60)l.push([h.id,h.x,h.y,h.z,h.yaw,h.pit,h.v,h.ph,h.air,h.vy,h.lean,h.gold,0]);return l}
let recT=0;function record(dt){recT+=dt;if(G.saveIn>0){G.saveIn-=dt;if(G.saveIn<=0){best={f:REC.slice(-52),p:G.p,d:G.jump,st:H.filter(h=>1).reduce((m,h)=>(m[h.id]=[h.coat,h.sd,h.s],m),{})}}}if(recT<.0666)return;recT-=.0666;REC.push(snap());if(REC.length>60)REC.shift()}
function startReplay(){if(!best)return;G.ph='replay';G.rt=0;G.cheer=0;G.fade=0;G.keep=G.p}
function stepReplay(dt){G.rt+=dt*(G.rt/ .0666>best.f.length*.32&&G.rt/.0666<best.f.length*.80?.42:.9);const n=best.f.length-1.01;let u=G.rt/.0666;if(u>=n){G.rt=0;u=0}const i=u|0,t=u-i,A=best.f[i],B=new Map(best.f[i+1].map(q=>[q[0],q]));RP.length=0;for(const a of A){const b=B.get(a[0])||a,o=a.slice();for(const k of[1,2,3,5,6,8,9,10,12])o[k]=mix(a[k],b[k],t);o[4]=a[4]+wrap(b[4]-a[4])*t;let dp=b[7]-a[7];if(dp<0)dp+=1;o[7]=(a[7]+dp*t)%1;RP.push(o)}
 const p=RP[0],s=Math.sin(p[4]),c=Math.cos(p[4]),q=u/n,sd=mix(9.5,7,q),fw=mix(5,-3,q);CAM.eye=[p[1]+c*sd+s*fw,p[2]+.9,p[3]-s*sd+c*fw];CAM.eye[1]=Math.max(Math.min(p[2]+.6,gh(p[1],p[3])+3),gh(CAM.eye[0],CAM.eye[2])+.7);CAM.at=[p[1],p[2]+1.3,p[3]];CAM.fov=innerHeight>innerWidth?1.05:.75;CAM.roll=0;G.p=best.p}
const RP=[];
