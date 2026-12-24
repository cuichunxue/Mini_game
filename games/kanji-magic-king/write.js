// 手書き: 200字すべて、書き順のとおりに一画ずつ判定
const SP={}; // 正規化した書き順 (0..1, 下が+)
for(const k in STROKES)SP[k]=STROKES[k].map(s=>s.map(([x,y])=>[x/1000,y/1000]));
const plen=p=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l;};
function resamp(p,n){if(p.length<2)return Array.from({length:n},()=>p[0]);const L=plen(p)||1e-6,o=[p[0]];let d=0,k=1;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],s=Math.hypot(b[0]-a[0],b[1]-a[1]);while(k<n-1&&d+s>=L*k/(n-1)){const t=(L*k/(n-1)-d)/(s||1);o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);k++;}d+=s;}while(o.length<n)o.push(p[p.length-1]);return o;}
function strokeDist(u,m){const a=resamp(u,14),b=resamp(m,14);let f=0,r=0;for(let i=0;i<14;i++){f+=Math.hypot(a[i][0]-b[i][0],a[i][1]-b[i][1]);r+=Math.hypot(a[i][0]-b[13-i][0],a[i][1]-b[13-i][1]);}return {f:f/14,r:r/14};}
// 場所のずれは少し大目に見て、形のちがいを見る
function shapeDist(u,m){const a=resamp(u,14),b=resamp(m,14);let x=0,y=0,d=0;for(let i=0;i<14;i++){x+=(a[i][0]-b[i][0])/14;y+=(a[i][1]-b[i][1])/14;}for(let i=0;i<14;i++)d+=Math.hypot(a[i][0]-b[i][0]-x,a[i][1]-b[i][1]-y)/14;return {d,o:Math.hypot(x,y)};}
// 一画の判定
function judgeStroke(u,k,idx){const S=SP[k],T=.105,d=strokeDist(u,S[idx]),L=plen(u),Lm=plen(S[idx]);if(L<.02)return {tap:1};
  const e=[u[u.length-1][0]-u[0][0],u[u.length-1][1]-u[0][1]],m=S[idx],me=[m[m.length-1][0]-m[0][0],m[m.length-1][1]-m[0][1]],dir=(e[0]*me[0]+e[1]*me[1])/((Math.hypot(...e)*Math.hypot(...me))||1);
  const h=shapeDist(u,S[idx]),near=h.o<.16&&h.d<.03+Lm*.12&&dir>.55;
  if((d.f<T&&(d.f<=d.r+.01||dir>.3)&&dir>-.2||near)&&L>Lm*.4&&L<Lm*2+.12){let best=d.f;for(let i=idx+1;i<S.length;i++)best=Math.min(best,strokeDist(u,S[i]).f);if(best<d.f*.5&&d.f>.045)return {msg:`先に ${idx+1}画目を 書こう`};return {ok:1,q:clamp(1-(d.f-.02)/.1)};}
  if(d.r<T&&dir<-.3)return {msg:'むきが ぎゃくだよ'};
  for(let i=idx+1;i<S.length;i++){const e2=strokeDist(u,S[i]);if(Math.min(e2.f,e2.r)<T*.62)return {msg:`先に ${idx+1}画目を 書こう`};}
  return {msg:L<Lm*.4?'もうすこし 長く':'おしい！ もういちど'};}
const gCells={};
function glyphCells(k){if(gCells[k])return gCells[k];const N=40,f=glyphField(k,N,600),o=[];for(let y=0;y<=N;y++)for(let x=0;x<=N;x++)if(f[y*(N+1)+x]>.45)o.push([x/N,y/N]);return gCells[k]=norm(o);}
function norm(p){let a=9,b=9,c=-9,d=-9;for(const [x,y] of p){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y);}const s=Math.max(c-a,d-b,.05),w=Math.max(c-a,s*.5),h=Math.max(d-b,s*.5),mx=(a+c)/2,my=(b+d)/2;return p.map(([x,y])=>[(x-mx)/w,(y-my)/h]);}
// 7×7のます目に、線がどれくらい入っているかをくらべる
function dens(P){const N=7,g=new Float32Array(N*N);for(const [x,y] of P){const u=clamp((x+.5)*(N-1),0,N-1.001),v=clamp((y+.5)*(N-1),0,N-1.001),i=u|0,j=v|0,a=u-i,b=v-j;g[j*N+i]+=(1-a)*(1-b);g[j*N+i+1]+=a*(1-b);g[j*N+N+i]+=(1-a)*b;g[j*N+N+i+1]+=a*b;}return g;}
function cosc(a,b){let ma=0,mb=0;const n=a.length;for(let i=0;i<n;i++){ma+=a[i]/n;mb+=b[i]/n;}let x=0,y=0,z=0;for(let i=0;i<n;i++){const p=a[i]-ma,q=b[i]-mb;x+=p*q;y+=p*p;z+=q*q;}return x/(Math.sqrt(y*z)||1);}
function shapeScore(strokes,k){const G=glyphCells(k),I=norm(strokes.flatMap(s=>resamp(s,Math.max(4,Math.round(plen(s)/.022)))));let rec=0,pre=0;const near=(p,Q,r)=>{for(const q of Q)if(Math.abs(p[0]-q[0])<r&&Math.abs(p[1]-q[1])<r&&Math.hypot(p[0]-q[0],p[1]-q[1])<r)return 1;return 0;};
  for(const g of G)rec+=near(g,I,.085);for(const i of I)pre+=near(i,G,.05);rec/=G.length||1;pre/=I.length||1;const f=2*rec*pre/((rec+pre)||1),c=cosc(dens(G),dens(I));return {rec,pre,f,c,s:f*.55+Math.max(0,c)*.45};}
function recognize(strokes,cands){const nm=S=>{let a=9,b=9,c=-9,d=-9;for(const s of S)for(const [x,y] of s){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y);}const w=Math.max(c-a,(d-b)*.4,.05),h=Math.max(d-b,(c-a)*.4,.05);return S.map(s=>s.map(([x,y])=>[(x-(a+c)/2)/w,(y-(b+d)/2)/h]));};const I=nm(strokes);
  return cands.map(k=>{const M=nm(SP[k]);if(M.length!==I.length)return {k,s:0};
    let e=0;I.forEach((s,i)=>e+=Math.min(.4,strokeDist(s,M[i]).f));return {k,s:clamp(1-e/I.length*2.6)};}).sort((a,b)=>b.s-a.s);}

/* 書く画面。o:{k?,assist(0なぞる 1うすい 2見ないで),title,cands(自由書き),done({k,q,miss}),cancel} */
function openWrite(o){
  const scn=SC,free=!o.k,ob=free?null:K[o.k],data=!free&&SP[o.k];let assist=o.assist||0,idx=0,ink=[],cur=null,miss=0,mrow=0,qs=[],hintT=0,over=false,raf=0,flash=[];
  const el=$('#sheet');el.innerHTML=`<div class="ws wr"><div class="wh">${free?`<div><div class="y">魔法の漢字を 自由に書こう</div><div class="m">おぼえた漢字なら どれでも ためせるよ</div></div>`:`<div><div class="y">${[...ob.kun.map(kunSplit),...ob.on].slice(0,3).join('・')}</div><div class="m">${ob.mean}</div></div><div class="wn"><b id="wc">0/${ob.n}</b>画</div>`}</div>
   <div class="pad"><canvas id="wcv" aria-label="漢字を書くところ"></canvas></div><div class="wm" id="wmsg">${free?'書けたら「まほう発動」':data?(assist<2?'光る点から 書いてみよう':'思い出して 書いてみよう'):assist<2?'うすい字を なぞってみよう':'思い出して 書いてみよう'}</div>
   <div class="row"><button class="btn" id="wx">やめる</button><button class="btn" id="wu">${free||!data?'消す':'はじめから'}</button>${free?'<button class="btn r" id="wd">まほう発動</button>':'<button class="btn y" id="wh">お手本</button>'}</div></div>`;
  const cv=$('#wcv'),g=cv.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2.5);let R=cv.getBoundingClientRect().width||300;cv.width=cv.height=R*dpr;const msg=(t,c='')=>{const m=$('#wmsg');if(m){m.textContent=t;m.className='wm '+c;}};
  const line=(p,w,c,part=1)=>{if(p.length<2)return;g.strokeStyle=c;g.lineWidth=w*R;g.lineCap=g.lineJoin='round';const q=part<1?resamp(p,40).slice(0,Math.max(2,Math.round(40*part))):p;g.beginPath();g.moveTo(q[0][0]*R,q[0][1]*R);for(let i=1;i<q.length-1;i++){const mx=(q[i][0]+q[i+1][0])/2,my=(q[i][1]+q[i+1][1])/2;if(p===cur||!data)g.quadraticCurveTo(q[i][0]*R,q[i][1]*R,mx*R,my*R);else g.lineTo(q[i][0]*R,q[i][1]*R);}const e=q[q.length-1];g.lineTo(e[0]*R,e[1]*R);g.stroke();};
  const draw=()=>{if(!cv.isConnected)return;raf=requestAnimationFrame(draw);const t=performance.now()/1000;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,R,R);g.strokeStyle='#f0b9b3';g.lineWidth=1.5;g.setLineDash([6,6]);g.beginPath();g.moveTo(R/2,0);g.lineTo(R/2,R);g.moveTo(0,R/2);g.lineTo(R,R/2);g.stroke();g.setLineDash([]);
    if(data){const S=SP[o.k];if(assist<2)S.forEach((s,i)=>i>=idx&&line(s,.062,assist?'#efedf0':'#dcd8e0'));for(let i=0;i<idx;i++)line(S[i],.062,'#1d1a24');
      if(idx<S.length&&(assist<1||hintT>t)){const s=S[idx],p=(t*.75)%1.25;line(s,.062,'#ffc9c2');line(s,.034,'#d8362a',Math.min(1,p+.03));g.fillStyle='#d8362a';g.beginPath();g.arc(s[0][0]*R,s[0][1]*R,11+Math.sin(t*6)*2,0,7);g.fill();g.fillStyle='#fff';g.font='900 13px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(idx+1,s[0][0]*R,s[0][1]*R+1);}}
    else{if(!free&&(assist<2||hintT>t)){g.fillStyle=assist?'#eae7ed':'#d9d4de';g.font=`600 ${R*.86}px ${KFONT}`;g.textAlign='center';g.textBaseline='middle';g.fillText(o.k,R/2,R*.525);}for(const s of ink)line(s,.05,'#1d1a24');}
    if(cur)line(cur,.055,'#2b4fa8');for(const f of flash){f.t-=.05;line(f.p,.055,`rgba(216,54,42,${Math.max(0,f.t)})`);}flash=flash.filter(f=>f.t>0);};draw();
  const cnt=()=>{const c=$('#wc');if(c)c.textContent=(data?idx:ink.length)+'/'+ob.n;};
  const finish=(k,q)=>{over=true;SFX.good();const pr=cv.getBoundingClientRect();if(q>.6)maru();setTimeout(()=>{cancelAnimationFrame(raf);if(SC!==scn)return;el.innerHTML='';o.done({k,q,miss:free?miss:miss*Math.min(1,7/ob.n),noGuide:assist>=2});},free?250:750);msg(q>.82&&!miss?'はなまる！ すばらしい！':q>.6?'よく できました！':'できた！','good');};
  const evalShape=()=>{const s=shapeScore(ink,o.k),d=Math.abs(ink.length-ob.n);if(s.s>(assist<2?.70:.66)&&d<=1){finish(o.k,clamp((s.s-.6)/.24));if(d)msg(`正しい画数は ${ob.n}画だよ`,'good');}else{miss++;mrow++;SFX.bad();msg(d>1?`${ob.n}画で 書く字だよ`:'形が すこしちがうよ もういちど','bad');const old=ink;ink=[];old.forEach(p=>flash.push({p,t:1.6}));cnt();if(mrow>1){if(assist>=2)assist=1;hintT=performance.now()/1000+4;}}};
  const pos=e=>{const r=cv.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)];};let pid=null;
  cv.onpointerdown=e=>{if(over||pid!==null)return;e.preventDefault();pid=e.pointerId;try{cv.setPointerCapture(pid);}catch(_){ }cur=[pos(e)];SFX.brush();};
  cv.onpointermove=e=>{if(e.pointerId!==pid||!cur)return;const evs=e.getCoalescedEvents?e.getCoalescedEvents():[];for(const q of evs.length?evs:[e]){const p=pos(q),l=cur[cur.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])>.006)cur.push(p);}};
  const up=e=>{if(e.pointerId!==pid)return;pid=null;const s=cur;cur=null;if(!s||over)return;if(data){const j=judgeStroke(s,o.k,idx);if(j.tap)return;if(j.ok){qs.push(j.q);idx++;mrow=0;hintT=0;SFX.ink(idx);cnt();msg(idx<ob.n?(j.q>.75?'いいね！':'その ちょうし'):'','good');if(idx===ob.n)finish(o.k,clamp(qs.reduce((a,b)=>a+b)/qs.length*1.15-miss*.06));}else{miss++;mrow++;flash.push({p:s,t:1.3});SFX.bad();msg(j.msg,'bad');if(mrow>1)hintT=performance.now()/1000+5;}}
    else{if(plen(s)<.012)s.push([s[0][0]+.02,s[0][1]+.02]);ink.push(s);SFX.ink(ink.length);if(!free){cnt();if(ink.length>=ob.n)evalShape();}}};
  cv.onpointerup=cv.onpointercancel=up;
  $('#wx').onclick=()=>{cancelAnimationFrame(raf);el.innerHTML='';SFX.tap();o.cancel&&o.cancel();};
  $('#wu').onclick=()=>{SFX.tap();if(data){idx=0;qs=[];}ink=[];if(ob)cnt();};
  if($('#wh'))$('#wh').onclick=()=>{SFX.tap();miss+=assist>1?.5:0;if(data)hintT=performance.now()/1000+5;else{hintT=performance.now()/1000+4;}};
  if($('#wd'))$('#wd').onclick=()=>{if(!ink.length)return;const r=recognize(ink,o.cands);if(r[0]&&r[0].s>.62)finish(r[0].k,clamp((r[0].s-.55)/.28));else{SFX.bad();msg('読み取れなかった… ゆっくり 大きく書こう','bad');const old=ink;ink=[];old.forEach(p=>flash.push({p,t:1.4}));}};
}
function maru(){const a=[];for(let i=0;i<=90;i++){const t=i/90*TAU*2.6,r=8+i*.62;a.push((100+Math.cos(t-1.5)*r).toFixed(1)+' '+(100+Math.sin(t-1.5)*r).toFixed(1));}const b=[];for(let i=0;i<=120;i++){const t=i/120*TAU,r=78+13*Math.abs(Math.sin(t*4));b.push((100+Math.cos(t)*r).toFixed(1)+' '+(100+Math.sin(t)*r).toFixed(1));}const e=document.createElement('div');e.innerHTML=`<svg class="maru" viewBox="0 0 200 200"><path d="M${a.join('L')}"/><path class="p2" d="M${b.join('L')}"/></svg>`;const s=e.firstChild;$('#pop').append(s);setTimeout(()=>s.remove(),1350);}
