'use strict';
// ===== 社員 =====
const NM='田中 佐藤 鈴木 高橋 伊藤 渡辺 山本 中村 小林 加藤 吉田 山田 佐々木 山口 松本 井上 木村 林 清水 斎藤 阿部 森 池田 橋本 石川 前田 藤田 小川 岡田 後藤 長谷川 村上 近藤 石井 坂本 遠藤 青木 藤井 西村 福田 太田 三浦 岡本 松田 中島 原田 小野 竹内 金子 和田 中山 石田 上田 森田 原 柴田 酒井 工藤 横山 宮崎'.split(' '),DP=['営業部','総務部','経理部','開発部','人事部','企画部'];
const LINE={alarm:['寝てません！','はいっ！起きてます！','目を閉じて考えてました','今の、議事録に書かないで','会議、終わった？','まぶたの裏を見てました'],water:['冷たっ！！','雨漏り！？','シャワー浴びてる夢が…','目が覚めました、物理的に'],sonic:['鼓膜が出社した！','髪が…残業代出ますか','今ので白髪増えた'],wind:['書類が！締切が！','台風で休みですか！？','ハンコ飛んだ！'],tickle:['あはははは！やめ、やめて！','わはは！仕事します！','ひぃー！降参です！'],bomb:['地震！？','全員起立！？','休憩終わり！？'],chain:['うわっ、押すな！','なになに！？','えっ、もう朝？','起きてた、起きてたよ'],
 miss:['仕事してます！！','起きてるわ！','始末書を書きなさい','今いいところだったのに！'],again:['もう起きてます！'],yawn:['危なかった…','今、意識が…','セーフです、セーフ！'],boss:['部長だって人間だ！','これは…瞑想だ','決裁は夢の中で済ませた'],fake:['なぜバレた…','演技には自信があったのに'],paint:['この目、力作だったのに','描くのに30分かけたのに！'],hide:['資料の裏は安全だと…','この資料、枕にちょうどよくて'],floor:['机の下は圏外のはず…','床、ひんやりしてて']};
const CLUE={type:['指が動いている','まばたきしている'],phone:['口が動いている','うなずいているだけ'],write:['ペンが動いている','下を向いて書いている'],think:['目は開いている','天井を見て考え中'],drop:['目薬をさしている','目は開いている'],read:['目が文字を追っている','資料を読んでいる'],chin:['目は開いている','ほおづえ中だが起きている'],present:['熱弁中','本人だけ元気'],deep:['いびきとよだれ','まったく動かない'],back:['いびきをかいている','口が開いたまま'],nod:['手が止まっている','頭が舟をこいでいる'],lean:['体がかたむいている','目を閉じている'],hide:['ページが進んでいない','目を閉じている'],fakeS:['手が止まっている','目を閉じている'],fakeA:['急に打ち始めた…？','汗をかいている'],paint:['まばたきを1回もしない','目が…絵？'],floor:['そもそも机の下にいる','寝息が聞こえる'],hallA:['メモを取っている','ただ1人、起きている'],yawnN:['大あくび。もうすぐ寝る','まだ起きている'],yawn:['大あくび。もうすぐ寝る','今起こせば、寝落ちを防げる'],done:['ハチマキ姿で仕事中','もう起こした']};
const SKIN=['#f3c9a5','#eab98f','#f7d6b8','#d9a077','#c98d63'].map(hex),HAIR=['#1a1413','#2a1c17','#3b261b','#141414','#5a3a24'].map(hex),SUIT=['#2c3550','#3a3f48','#5a4a42','#26303a','#6b7078','#7d3040','#2f5a66'].map(hex),TIE=['#d8341f','#1f55c4','#f0b429','#2aa59a','#8a3a9a'].map(hex),WH=hex('#ffffff');
let P=[];
function person(s,kind,act){const fem=rnd()<.42,old=!!s.big;return{s,kind,act,big:!!s.big,pres:!!s.pres,skin:pick(SKIN),hc:s.pres?hex('#e8e6e2'):old?hex(pick(['#6a6a6c','#8c8c8c','#2a2220'])):pick(HAIR),hair:s.pres?4:old?pick([0,4]):fem?pick([2,3,5]):pick([0,1,1,3]),suit:s.pres?hex('#1d1d24'):rnd()<.25?hex('#dfe6ee'):pick(SUIT),tie:pick(TIE),pant:pick(['#23262e','#2e3038','#3a3230'].map(hex)),gl:rnd()<(old?.6:.3),nm:s.pres?'社長':(old?'':pick(DP)+' ')+pick(NM)+(old?'部長':''),state:kind,t:0,sd:rnd(100),bl:rnd(3),fake:0,push:0,sq:0,hp:s.pres?5:1,cover:act=='hide'||act=='read'?pick([C.file,C.news,C.file]):0,al:0,L:[],hpos:[s.x,1.2,s.z],cpos:[s.x,.8,s.z],fc:0}}
const asleep=p=>p.state=='sleep';
function clueOf(p){return CLUE[p.state=='yawn'?(sav.adv?'yawn':'yawnN'):p.state=='done'?'done':p.state=='sleep'?(p.fake>0?'fakeA':p.act=='fake'?'fakeS':p.act):p.act]||CLUE.type}
const ease=x=>1-(1-x)*(1-x);
// 姿勢を計算して描く。full=falseなら頭の位置だけ
function pose(p,T,full,I){const s=p.s,t=T+p.sd,st=p.state,a=p.act;let lean=.08,sway=0,hx=.12,hy=0,hz=0,face=F.open,L=[-.15,.79,.42],Rr=[.15,.79,.42],up=0,spin=0,tw=0,pop=0,hair=p.hair,cup=0,pen=0,fl=0,bt=0,cov=p.cover,drop=0,seatY=0,spk=0,hsc=1,floor=0;
 const bl=(t*.37+p.bl)%1<.045;const n=(f,k=0)=>Math.sin(t*f+k);
 if(st=='work'||st=='yawn'||st=='sleep'){
  if(st=='yawn'){face=F.yawn;hx=-.25;L=[-.32,1.25,.05];Rr=[.32,1.35,.02];lean=-.12}
  else switch(p.fake>0&&st=='sleep'?(cov=0,'fake'):a){
  case'type':L[1]+=Math.max(0,n(17))*.03;Rr[1]+=Math.max(0,n(21,1))*.03;L[0]+=n(5)*.03;Rr[0]+=n(6,2)*.03;hy=n(.5)*.12;hx=.1+.05*n(1.1);face=bl?F.blink:F.open;break;
  case'phone':Rr=[.15,1.22,.06];hx=.12+.13*Math.max(0,n(3.2));hz=-.15;face=(n(9)+n(5.3))>.2?F.talk:bl?F.blink:F.open;L=[-.15,.77,.45];break;
  case'write':lean=.3;hx=.42;Rr=[.12+n(6)*.04,.76,.46+n(9)*.02];pen=1;face=bl?F.blink:F.open;L=[-.18,.76,.46];break;
  case'think':lean=-.1;hx=-.28+.05*n(.7);hy=.25*n(.4);L=[.09,.88,.22];Rr=[-.09,.9,.2];face=bl?F.blink:F.open;break;
  case'drop':{const k=(t*.12)%1;if(k<.6){lean=-.18;hx=-.85;Rr=[.05,1.62,.12];bt=1;face=F.open;if(k>.2&&k<.5)drop=((k-.2)/.1)%1}else{L[1]+=Math.max(0,n(17))*.03;Rr[1]+=Math.max(0,n(21))*.03;face=n(6)>.3?F.blink:F.open}break}
  case'read':lean=.12;hx=.15+.05*n(1.3);hy=n(1.6)*.14;L=[-.21,.98,.36];Rr=[.21,.98,.36];face=bl?F.blink:F.open;break;
  case'chin':lean=.22;hx=.02;hz=.2;Rr=[.09,1.03,.27];L=[-.18,.76,.45];hy=.1*n(.6);face=bl?F.blink:F.open;break;
  case'present':seatY=.36;hy=.4*n(.9);hx=-.05;L=[-.35,1.15+.15*n(3.1),.3];Rr=[.42,1.45+.1*n(2.2),.1];face=n(11)>-.2?F.talk:F.open;break;
  case'walk':seatY=.36;hy=.75*n(1.7);hx=.06;hz=.05*n(5);up=Math.abs(n(5))*.03;L=[-.12,.86,-.2];Rr=[.12,.86,-.2];face=F.angry;break;
  case'hallA':lean=.16;hx=.3+.28*n(.8);Rr=[.08+n(7)*.03,.68,.26];L=[-.1,.62,.28];pen=1;face=bl?F.blink:F.open;break;
  case'deep':{const b=n(1.5)*.02;lean=.95+b*.5;hx=.2;hy=0;hz=1.25*(p.sd%2>1?1:-1);L=[-.26,.76,.55];Rr=[.24,.76,.62];face=F.deep;if(s.hall){lean=.75;hx=.55;hz=.1;L=[-.1,.55,.3];Rr=[.1,.55,.3]}break}
  case'back':lean=-.3+n(1.4)*.03;hx=-.62+n(1.4)*.05;hz=.12*n(.3);L=[-.3,.36,.0];Rr=[.3,.36,.02];face=F.deep;break;
  case'nod':case'fake':{const k=(t*.28)%1,q=k<.82?k/.82:1-(k-.82)/.18;lean=.1+.1*q;hx=.05+.5*q*q;hz=.12*n(.8);face=F.sleep;if(p.fake>0){lean=.12;hx=.05;hz=0;face=F.fake;L[1]+=Math.max(0,n(34))*.05;Rr[1]+=Math.max(0,n(38,1))*.05;L[0]+=n(9)*.06;Rr[0]+=n(8,2)*.06}break}
  case'hide':lean=.14;hx=.3+.04*n(1.2);hz=.1;L=[-.21,.98,.36];Rr=[.21,.98,.36];face=F.sleep;break;
  case'paint':hx=.02+.03*n(1.2);hz=.08*n(.5);face=F.paint;L[1]=Rr[1]=.765;break;
  case'floor':floor=1;face=F.deep;L=[-.1,1.0,.3];Rr=[.1,.95,.3];lean=.35;hx=.3;break}
  if(a=='lean'){lean=.05;hz=.75*(p.sd%2>1?1:-1);hx=.2;sway=.12*(p.sd%2>1?1:-1);face=F.sleep;L=[-.1,.55,.25];Rr=[.1,.55,.25]}
  if(s.hall&&st=='sleep'&&a!='deep'&&a!='back'){L=[-.1,.58,.26];Rr=[.1,.58,.26]}
  if(p.pre>0&&st=='work'){lean=-.12;hx=-.35;face=F.pre;L=[-.12,1.15,.2]}if(p.sz>0&&st!='sleep'){lean=.4;hx=.45;face=F.sneeze}
 }else if(st=='react'){const u=p.t,w=p.w,h=u<.62?Math.sin(u/.62*Math.PI):0,b=u>.62&&u<.9?Math.sin((u-.62)/.28*Math.PI)*.18:0,k=Math.max(0,1-u/2.2),W=Math.sin(u*34);cov=0;up=(h*(p.cr?1.25:.62)+b)*(w=='chain'?.8:1);face=F.shock;pop=u<1.1?ease(Math.min(1,u*7))*(1-Math.max(0,(u-.8)/.3)):0;lean=-.15*h+.05;hx=-.2*h;
  L=[-.5-.08*W,1.35+up*.2+.2*Math.sin(u*27),.1];Rr=[.5+.08*W,1.4+up*.2+.2*Math.sin(u*31+1),.1];sway=.12*W*k;p.dx=(p.push||0)*Math.min(1,u*3)*Math.max(0,1-Math.max(0,u-.9)/.7)*.34;
  if(w=='water'){face=u<.25?F.shock:F.wet;hy=u>.5?Math.sin(u*26)*.55*k:0;up*=.7;pop*=.4}
  if(w=='sonic'){face=F.zap;spk=1;hx+=.12*Math.sin(u*70)*k;hz=.14*Math.sin(u*61)*k;pop=0;up*=.6}
  if(w=='wind'){lean=-.42*Math.max(0,1-u/1.4);hx=-.3;hsc=1+.09*Math.sin(u*60)*k;face=u<1.3?F.sneeze:F.shock;up*=.5;pop=0;L=[-.45,1.2+.15*W,-.2];Rr=[.45,1.2-.15*W,-.2];spk=u<1.4?.6:0}
  if(w=='tickle'){face=F.laugh;up=.05*Math.abs(Math.sin(u*14));pop=0;sway=.4*Math.sin(u*11)*Math.min(1,k*2);hx=-.35+.15*Math.sin(u*22);L=[-.12,.75+.05*W,.17];Rr=[.12,.78-.05*W,.17]}
  if(w=='bomb'){spin=ease(Math.min(1,u/.62))*6.283;up*=1.25}
  if(p.pres&&p.hp>0){face=F.pre;up=.05*h;L=[-.4,.9,.2];Rr=[.4,.9,.2];pop=0}
 }else if(st=='angry'){const u=p.t;face=F.angry;seatY=Math.min(.34,u*2);if(u>2)seatY=Math.max(0,.34-(u-2)*1.6);hx=.02;lean=.12;hz=.08*Math.sin(u*30);Rr=[.32,1.55+seatY+.12*Math.sin(u*24),.22];L=[-.2,.95+seatY,.15]}
 else{face=(t*.37+p.bl)%1<.03?F.blink:F.done;L[1]+=Math.max(0,n(30))*.045;Rr[1]+=Math.max(0,n(33,1))*.045;hx=.06;if(s.hall){L=[-.12,.95+.12*Math.abs(n(9)),.3];Rr=[.12,.95+.12*Math.abs(n(9)),.3]}if(p.zz){hz=.7;hx=.35;face=F.deep;L=[-.1,.58,.26];Rr=[.1,.58,.26]}cov=0}
 if(st!='react')p.dx=(p.dx||0)*.8;
 const bs=p.pres||p.big?1.08:1;let root=mt(s.x,s.y,s.z,s.d+(p.turn||0),bs);
 if(p.dx)root=m4.mul(root,mt(p.dx,0,0));if(floor)root=m4.mul(m4.mul(root,mt(.62,.17,.42)),m4.rot('z',Math.PI/2));
 let body=m4.mul(root,mt(0,up+seatY,0,spin));const tor=m4.mul(m4.mul(body,m4.rot('x',lean,[0,.5,0])),m4.rot('z',sway));
 const hd=m4.mul(m4.mul(m4.mul(tor,m4.rot('y',hy,[0,.52,.015])),m4.rot('x',hx)),m4.mul(m4.rot('z',hz),mt(0,.165,.01,0,hsc,2-hsc,hsc)));
 p.hpos=[hd[12],hd[13],hd[14]];p.cpos=m4.pt(tor,[0,.25,0]);p.hm=hd;p.face=face;p.cv=cov&&!(p.blown);
 if(p.cv){const c=m4.pt(body,[0,1.12,.43]);p.cb=c}
 if(!full)return;const f=p.fl||0;
 R.put(g.torso,tor,p.suit,0,f);R.put(g.shirt,tor,p.tie,0,f);R.put(g.head,hd,p.skin,face,f);R.put(p.zz||!spk?g['h'+hair]:g['h'+hair],hd,p.hc,0,f);if(spk)R.put(g.spk,m4.mul(hd,mt(0,0,0,0,1,spk,1)),p.hc,0,f);if(p.gl&&pop<.2&&st!='react')R.put(g.glass,hd,WHT,0,f);if(st=='done'&&!p.zz||p.keep)R.put(g.band,hd,WHT,0,f);
 if(p.flop>0)p.flop-=.016;if(!(st=='work'&&(a=='present'||a=='walk')))R.put(g.legs,m4.mul(body,mt(0,.52,.02)),p.pant,0,f);else for(const x of[-.09,.09]){const w=a=='walk'?Math.sin(t*5)*Math.sign(x)*.26:0;lim(m4.pt(body,[x,.5,0]),m4.pt(root,[x,.05+Math.max(0,w)*.2,w]),.07,p.pant,f);R.put(g.sph,m4.mul(root,mt(x,.04+Math.max(0,w)*.2,w+.05,0,.05,.04,.11)),hex('#1b1b1e'))};
 for(const[q,H]of[[-1,L],[1,Rr]]){const S=m4.pt(tor,[q*.165,.41,0]),h0=m4.pt(floor||st=='work'&&(a=='present'||a=='walk')?root:st=='react'?body:root,H);let d=V.sub(h0,S),l=V.len(d),A=.285*bs,B=.26*bs;const D=Math.min(l,(A+B)*.98);d=V.mul(d,1/(l||1));const hh=V.mad(S,d,D),cs=clamp((A*A+D*D-B*B)/(2*A*D),-1,1),out=m4.dir(root,[q*.5,-1,-.3]);let pl=V.norm(V.mad(out,d,-V.dot(out,d)));const e=V.add(S,V.add(V.mul(d,A*cs),V.mul(pl,A*Math.sqrt(1-cs*cs))));lim(S,e,.052*bs,p.suit,f);lim(e,hh,.044*bs,p.suit,f);R.put(g.sph,mt(...hh,0,.046*bs),p.skin,0,f);
  if(q>0){if(pen)lim(hh,V.add(hh,[.02,.1,-.03]),.007,TIE[1],0);if(bt)R.put(g.sph,mt(hh[0],hh[1]-.03,hh[2],0,.016,.035,.016),TIE[3])
   if(a=='phone'&&st=='work'){const u=m4.mul(hd,mt(.15,-.02,.03));R.put(g.cube,m4.mul(u,mt(0,0,0,0,.03,.17,.05)),hex('#22262c'))}}}
 if(pop>.05)for(const x of[-1,1]){const e=m4.pt(hd,[x*.05,.02,.13+.09*pop]);lim(m4.pt(hd,[x*.045,.02,.1]),e,.02,hex('#e8b0a0'),0);R.put(g.sph,mt(...e,0,.03+.018*pop),WH);const i=m4.pt(hd,[x*.05,.02,.13+.09*pop+.03+.012*pop]);R.put(g.sph,mt(...i,0,.014),hex('#111111'))}
 if(p.cv){R.put(g.card,m4.mul(body,mt(0,1.12,.44,0,.46,.36,1)),WHT,p.cover);R.put(g.cube,m4.mul(body,mt(0,1.12,.43,0,.455,.355,.012)),hex(p.cover==C.news?'#d8d6cc':'#d99e1c'))}
 if(drop)R.spr(V.add(p.hpos,[0,.33-drop*.18,.0]),.014,[1,1,1],1,C.drop);
}
function lim(a,b,r,c,f){let d=V.sub(b,a),l=V.len(d)||1e-4;d=V.mul(d,1/l);const x=V.norm(V.cross(Math.abs(d[1])>.95?[1,0,0]:[0,1,0],d)),y=V.cross(d,x);R.put(g.limb,new Float32Array([x[0]*r,x[1]*r,x[2]*r,0,y[0]*r,y[1]*r,y[2]*r,0,d[0]*l,d[1]*l,d[2]*l,0,a[0],a[1],a[2],1]),c,0,f)}
function chairs(p){const s=p.s;if(s.stand)return;const G=s.big?g.boss:s.hall?g.seat:g.chair;R.put(G,mt(s.x,s.y,s.z,s.d+(p.turn||0)+(p.act=='floor'&&p.state=='sleep'?.9:0)),s.ch||WHT)}
// 配役
function cast(lv){P=[];const seats=SEATS.filter(s=>!s.pres&&!s.stand),big=shuf(seats.filter(s=>s.big)),reg=shuf(seats.filter(s=>!s.big));
 if(lv.all){const aw=reg[Math.random()*reg.length|0];for(const s of reg)P.push(person(s,s==aw?'work':'sleep',s==aw?'hallA':pick(['nod','nod','back','deep','lean','lean','paint'])))}
 else{const m=lv.mix;for(const s of big.slice(0,lv.bosses))P.push(person(s,'sleep',pick(['back','back','paint'])));const free=reg.slice();for(const k in m)for(let i=0;i<m[k];i++){let j=free.findIndex(s=>k!='floor'||!s.big);const s=free.splice(j,1)[0];if(s)P.push(person(s,'sleep',k))}
  let i=0;const W=['type','phone','type','read','type','write','think','type','drop','chin'];for(const s of[...free,...big.slice(lv.bosses)])P.push(person(s,'work',W[i++%W.length]))}
 for(const s of SEATS)if(s.pres){const p=person(s,'sleep','back');p.wait=1;p.turn=Math.PI;P.push(p)}else if(s.stand)P.push(person(s,'work','present'));
 for(const p of P)p.nb=P.filter(q=>q!=p&&!q.pres&&q.act!='present'&&Math.hypot(q.s.x-p.s.x,q.s.z-p.s.z)<1.36);}
