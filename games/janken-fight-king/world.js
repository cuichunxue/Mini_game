// 日本の商店街ステージ：建物・道路・歩道・看板・電柱・電線をすべて手続き生成
function makeAtlas(){
  const c=document.createElement('canvas');c.width=c.height=2048;const x=c.getContext('2d');let sd=7;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const F='"Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif';
  x.fillStyle='#fff';x.fillRect(0,0,2048,2048);
  const cell=(i,j,fn)=>{x.save();x.beginPath();x.rect(i*512,j*512,512,512);x.clip();x.translate(i*512,j*512);fn();x.restore()};
  const grime=(a=.1)=>{for(let k=0;k<70;k++){x.fillStyle=`rgba(40,30,20,${R()*a*.5})`;x.fillRect(R()*512,0,1+R()*5,R()*420)}const g=x.createLinearGradient(0,0,0,512);g.addColorStop(0,'rgba(0,0,0,.16)');g.addColorStop(.12,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.08)');x.fillStyle=g;x.fillRect(0,0,512,512)};
  const glass=(X,Y,W,H,curt)=>{x.fillStyle='#d9d6cf';x.fillRect(X-10,Y-10,W+20,H+22);const g=x.createLinearGradient(X,Y,X+W,Y+H);g.addColorStop(0,'#2a3845');g.addColorStop(1,'#141c25');x.fillStyle=g;x.fillRect(X,Y,W,H);
    if(curt){x.fillStyle=curt;x.fillRect(X,Y,W*.3,H);x.fillRect(X+W*.78,Y,W*.22,H);x.fillStyle='rgba(0,0,0,.15)';for(let i=0;i<6;i++)x.fillRect(X+i*W*.05,Y,W*.015,H)}
    x.fillStyle='#b8b6b0';x.fillRect(X+W/2-5,Y,10,H);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(X,Y,W,8)};
  // 0段目：上階の外壁
  cell(0,0,()=>{x.fillStyle='#d8cfc0';x.fillRect(0,0,512,512);x.strokeStyle='rgba(90,70,50,.22)';x.lineWidth=2;for(let j=0;j<16;j++){x.beginPath();x.moveTo(0,j*32);x.lineTo(512,j*32);x.stroke();for(let i=0;i<8;i++){x.beginPath();x.moveTo(i*64+(j%2)*32,j*32);x.lineTo(i*64+(j%2)*32,j*32+32);x.stroke()}}glass(110,120,292,230,'#e8dfd0');x.fillStyle='#a59c8c';x.fillRect(88,366,336,18);grime()});
  cell(1,0,()=>{x.fillStyle='#b9b4ad';x.fillRect(0,0,512,512);glass(60,60,392,300,'#c9d3dc');x.fillStyle='#8f8a84';x.fillRect(0,360,512,152);x.fillStyle='#a7a29b';for(let i=0;i<20;i++)x.fillRect(i*26+4,372,16,128);x.fillStyle='#77736e';x.fillRect(0,356,512,14);x.fillStyle='#e9e6e0';x.fillRect(330,390,120,90);x.fillStyle='#9a9791';x.beginPath();x.arc(382,436,34,0,7);x.fill();grime(.14)});
  cell(2,0,()=>{x.fillStyle='#9c5a44';x.fillRect(0,0,512,512);for(let j=0;j<32;j++)for(let i=0;i<17;i++){x.fillStyle=`hsl(${12+R()*8},${34+R()*12}%,${36+R()*12}%)`;x.fillRect(i*32+(j%2)*16-16+1,j*16+1,30,14)}glass(70,110,150,270);glass(292,110,150,270);grime()});
  cell(3,0,()=>{x.fillStyle='#c7ccd0';x.fillRect(0,0,512,512);x.fillStyle='#aab1b7';x.fillRect(0,0,512,26);glass(24,80,464,290);x.fillStyle='#b8b6b0';x.fillRect(170,80,8,290);x.fillRect(334,80,8,290);if(1){x.fillStyle='rgba(255,226,160,.5)';x.fillRect(36,100,120,60)}grime(.08)});
  // 1段目：1階の店構え
  const shop=(base,fn)=>()=>{x.fillStyle=base;x.fillRect(0,0,512,512);fn();grime(.12)};
  const inside=(X,Y,W,H)=>{const g=x.createLinearGradient(0,Y,0,Y+H);g.addColorStop(0,'#ffdf9e');g.addColorStop(.5,'#c98f4e');g.addColorStop(1,'#5a3a22');x.fillStyle=g;x.fillRect(X,Y,W,H);for(let i=0;i<26;i++){x.fillStyle=`hsla(${R()*360},45%,${35+R()*30}%,.75)`;const w=12+R()*30,h=18+R()*40;x.fillRect(X+R()*(W-w),Y+H*.35+R()*(H*.6-h),w,h)}x.strokeStyle='#4b4640';x.lineWidth=9;x.strokeRect(X,Y,W,H);x.beginPath();x.moveTo(X+W/2,Y);x.lineTo(X+W/2,Y+H);x.stroke()};
  cell(0,1,shop('#6b4a33',()=>{inside(40,110,432,380);x.fillStyle='#1d2f57';for(let i=0;i<4;i++){x.fillRect(52+i*104,100,98,120)}x.fillStyle='#fff';x.font='900 74px '+F;x.textAlign='center';[...'営業中！'].forEach((t,i)=>x.fillText(t,101+i*104,190))}));
  cell(1,1,shop('#e6e1d6',()=>{inside(30,70,452,420);x.fillStyle='rgba(255,255,255,.88)';x.fillRect(60,330,110,130);x.fillStyle='#c8241f';x.font='900 50px '+F;x.textAlign='center';x.fillText('特価',115,385);x.fillStyle='#222';x.font='700 36px '+F;x.fillText('本日限り',115,435,100)}));
  cell(2,1,shop('#8e9498',()=>{x.fillStyle='#a9b0b4';x.fillRect(24,60,464,452);for(let j=0;j<26;j++){x.fillStyle=j%2?'#8f979c':'#b7bec2';x.fillRect(24,60+j*17.5,464,9)}x.fillStyle='#f3efe2';x.save();x.translate(250,280);x.rotate(-.03);x.fillRect(-80,-52,160,104);x.fillStyle='#333';x.font='700 34px '+F;x.textAlign='center';x.fillText('定休日',0,12);x.restore()}));
  cell(3,1,shop('#3b5b52',()=>{inside(40,100,190,380);x.fillStyle='#2c443e';x.fillRect(262,90,210,422);inside(282,112,170,260)}));
  // 2段目：縦看板 8枚
  const vs=[['ラーメン','#d4231c','#fff'],['喫茶','#5b3a21','#f7e6c0'],['くすり','#fff','#118a4e'],['居酒屋','#151515','#ffcf3a'],['理容','#fff','#1a49b8'],['カラオケ','#7a1fa0','#fff06a'],['焼き鳥','#f3efe0','#b3201b'],['歯科','#e8f4fb','#17639f']];
  vs.forEach(([t,b,f],i)=>{x.fillStyle=b;x.fillRect(i*256,1024,256,512);x.strokeStyle=f;x.lineWidth=10;x.strokeRect(i*256+14,1038,228,484);x.fillStyle=f;x.textAlign='center';x.textBaseline='middle';const n=[...t].length,s=Math.min(190,440/n);x.font=`900 ${s}px ${F}`;[...t].forEach((ch,k)=>{const y=1024+256+(k-(n-1)/2)*(450/n);if(ch==='ー'){x.save();x.translate(i*256+128,y);x.rotate(Math.PI/2);x.fillText(ch,0,0);x.restore()}else x.fillText(ch,i*256+128,y)})});
  // 3段目：横看板
  [['中華そば 大盛軒','#c5201a','#fff3c8'],['純喫茶 ひだまり','#4a2f1c','#f3dcae'],['くすりのミナト','#fff','#0d8a4a'],['居酒屋 とまり木','#1a1a1c','#ffd24a'],['青果 まるはち','#1e8a3c','#fff'],['クリーニング白波','#1b57c4','#fff'],['ヘアサロン ソラ','#f4f0e8','#222'],['文具と本 あおば','#f2b21c','#2a1a05']].forEach(([t,b,f],i)=>{const X=(i%4)*512,Y=1536+(i>>2)*128;x.fillStyle=b;x.fillRect(X,Y,512,128);x.fillStyle='rgba(255,255,255,.14)';x.fillRect(X,Y,512,16);x.fillStyle=f;x.textAlign='center';x.textBaseline='middle';x.font='900 62px '+F;x.fillText(t,X+256,Y+68,480)});
  // 自動販売機・白地
  const vend=(X,b)=>{x.fillStyle=b;x.fillRect(X,1792,128,256);x.fillStyle='#f4f7fa';x.fillRect(X+12,1806,104,120);for(let j=0;j<3;j++)for(let i=0;i<6;i++){x.fillStyle=`hsl(${R()*360},75%,48%)`;x.fillRect(X+17+i*16,1812+j*38,11,26)}x.fillStyle='#222';x.fillRect(X+14,1990,100,34);x.fillStyle='#ddd';x.fillRect(X+86,1938,24,40)};vend(0,'#d01f22');vend(128,'#e9edf0');
  x.fillStyle='#fff';x.fillRect(512,1792,1536,256);
  return c;
}
function buildWorld(G){
  const g=G.g,d=[],parts=[],bays=[];let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;const W=[.6,.95,.6,.95];
  const quad=(p,n,uv,c,m,ao=[1,1,1,1])=>{const t=[[uv[0],uv[3]],[uv[2],uv[3]],[uv[2],uv[1]],[uv[0],uv[1]]];for(const i of [0,1,2,0,2,3])d.push(...p[i],...n,...t[i],c[0]*ao[i],c[1]*ao[i],c[2]*ao[i],m)};
  const box=(x,y,z,w,h,e,c,m=0,uv=W,faces='xXzZY')=>{const a=x-w/2,b=x+w/2,l=z-e/2,k=z+e/2,t=y+h;
    if(faces.includes('Z'))quad([[a,y,k],[b,y,k],[b,t,k],[a,t,k]],[0,0,1],uv,c,m);
    if(faces.includes('z'))quad([[b,y,l],[a,y,l],[a,t,l],[b,t,l]],[0,0,-1],uv,c,m);
    if(faces.includes('X'))quad([[b,y,k],[b,y,l],[b,t,l],[b,t,k]],[1,0,0],uv,c,m);
    if(faces.includes('x'))quad([[a,y,l],[a,y,k],[a,t,k],[a,t,l]],[-1,0,0],uv,c,m);
    if(faces.includes('Y'))quad([[a,t,k],[b,t,k],[b,t,l],[a,t,l]],[0,1,0],W,m===1?[.45,.44,.43]:c,0)};
  // 壊れて動く部品。別に描けるように、頂点を切り分けておく（k:種類 out:外れる向き axis/hinge:片側だけ外れたときの軸 lie:倒れた姿勢）
  const part=(k,c,o,fn)=>{const st=d.length;fn();parts.push({k,c,data:d.splice(st),yen:60,axis:0,hinge:null,lie:[1.57,0,0],rest:.3,half:.4,...o})};
  const uvc=(i,j,w=1,h=1)=>[(i*512+3)/2048,(j*512+3)/2048,((i+w)*512-3)/2048,((j+h)*512-3)/2048];
  // 地面
  quad([[-7,0,30],[7,0,30],[7,0,-95],[-7,0,-95]],[0,1,0],W,[1,1,1],2);
  for(const s of [-1,1]){const a=s<0?-60:7,b=s<0?-7:60;quad([[a,0,30],[b,0,30],[b,0,-3.2],[a,0,-3.2]],[0,1,0],W,[1,1,1],2);
    quad([[a,.14,-3.2],[b,.14,-3.2],[b,.14,-95],[a,.14,-95]],[0,1,0],W,[1,1,1],4);
    box((a+b)/2,0,-3.2,53,.14,.16,[.8,.79,.76],0,W,'ZY');box(s*7,0,-49,.16,.14,91.6,[.8,.79,.76],0,W,'xXY')}
  // 建物
  const FH=4.1;
  const wall=(p0,dir,len,floors,tex,nrm,shopI,signI,tint)=>{ // p0から右へ
    const nb=Math.max(1,Math.round(len/4.4)),bw=len/nb;
    for(let f=0;f<floors;f++)for(let b=0;b<nb;b++){const a=V.mad(p0,dir,b*bw),e=V.mad(p0,dir,(b+1)*bw),y0=.14+f*FH,y1=y0+FH;
      const uv=f===0?uvc((shopI+b)%4,1):uvc(tex,0);const k=f===0?.72:1;quad([[a[0],y0,a[2]],[e[0],y0,e[2]],[e[0],y1,e[2]],[a[0],y1,a[2]]],nrm,uv,tint,10+bays.length,[k,k,1,1]);bays.push({id:bays.length,f,n:nrm,c:[(a[0]+e[0])/2,(y0+y1)/2,(a[2]+e[2])/2],s:0})}
  };
  for(const s of [-1,1]){let z=-5,i=0;while(z>-86){
    const w=6+R()*3.2,fl=i===0?(s<0?4:3):2+Math.floor(R()*4.4),tex=(i*3+(s<0?1:2)+Math.floor(R()*2))%4,H=fl*FH,t=.86+R()*.2,tint=[t,t*(.96+R()*.05),t*(.92+R()*.08)],x=s*9.2,shopI=Math.floor(R()*4),si=(i*3+(s<0?0:5))%8;
    if(s<0)wall([x,0,z],[0,0,-1],w,fl,tex,[1,0,0],shopI,si,tint);else wall([x,0,z-w],[0,0,1],w,fl,tex,[-1,0,0],shopI,si,tint);
    if(i===0){if(s<0)wall([x-20,0,z],[1,0,0],20,fl,tex,[0,0,1],shopI+1,si,tint);else wall([x,0,z],[1,0,0],20,fl,tex,[0,0,1],shopI+2,si,tint)}
    else box(x+s*10,0,z-w/2,20,H,w,[t*.72,t*.7,t*.67],0,W,'Z');
    box(x+s*9.9,H+.14,z-w/2,20.2,.5,w,[t*.8,t*.78,t*.75],0,W,'xXZY');
    // 庇と横看板
    const sx=(si%4)*512,sy=1536+(si>>2)*128,uv=[(sx+2)/2048,(sy+2)/2048,(sx+510)/2048,(sy+126)/2048];
    part('sign',[x-s*.28,3.9,z-w/2],{out:[-s,0,0],axis:0,hinge:[0,0,w*.42],lie:[0,0,-s*1.57],rest:.32,half:.6},()=>{box(x-s*.28,3.35,z-w/2,.56,1.1,Math.min(w*.86,6.4),[1,1,1],3,uv,s<0?'X':'x');box(x-s*.28,3.36,z-w/2,.54,1.08,Math.min(w*.86,6.4)-.01,[.3,.3,.32],0,W,s<0?'xzZ':'XzZ');box(x-s*.28,3.3,z-w/2,.62,.08,w*.9,[.3,.3,.32],0,W);box(x-s*.28,4.42,z-w/2,.62,.08,w*.9,[.3,.3,.32],0,W)});
    if(i===0){const uv2=uv;const cx=x+s*5;part('sign',[cx,3.9,z+.28],{out:[0,0,1],axis:2,hinge:[3.6,0,0],lie:[-1.57,0,0],rest:.32,half:.6,yen:85},()=>{box(cx,3.35,z+.28,7.2,1.1,.56,[1,1,1],3,uv2,'Z');box(cx,3.36,z+.28,7.19,1.08,.54,[.3,.3,.32],0,W,'xXz');box(cx,4.42,z+.28,7.4,.08,.62,[.3,.3,.32]);box(cx,3.28,z+.28,7.4,.08,.62,[.3,.3,.32])});}
    // 袖看板
    const vi=(i*5+(s<0?0:3))%8,vuv=[(vi*256+2)/2048,1026/2048,(vi*256+254)/2048,1534/2048],vh=Math.min(5.6,H-5.2);
    if(vh>2)part('tall',[x-s*.95,5.2+vh/2,z-w*.3],{out:[-s,0,.25],axis:2,hinge:null,lie:[1.57,0,0],rest:.15,half:vh/2},()=>{box(x-s*.95,5.2,z-w*.3,1.5,vh,.28,[1,1,1],3,vuv,'zZ');box(x-s*.95,5.2,z-w*.3,1.52,vh,.26,[.75,.75,.75],0,W,'xXY')});
    if(R()<.7){const y=5.4+Math.floor(R()*2)*FH;part('ac',[x-s*.3,y+.4,z-w*.75],{out:[-s,0,0],lie:[1.57,0,1.57],rest:.45,half:.4,yen:14},()=>box(x-s*.3,y,z-w*.75,.6,.8,1.1,[.86,.86,.83]))}
    if(R()<.6&&i>0){box(x-s*.7,.14,z-w*.55,.5,.9,.7,[.35+R()*.4,.3,.25],0);box(x-s*.7,1,z-w*.55,.75,.6,.95,[.2,.42,.16],5)}
    z-=w+(R()<.25?.9:.12);i++}}
  for(const s of [-1,1])for(let i=0;i<4;i++){const H=10+R()*14;box(s*(34+i*9.5),0,-12,9.2,H,14,[.6+R()*.15,.57,.53],0,W,'xXZ');quad([[s*(34+i*9.5)-4,.2,-4.96],[s*(34+i*9.5)+4,.2,-4.96],[s*(34+i*9.5)+4,4.3,-4.96],[s*(34+i*9.5)-4,4.3,-4.96]],[0,0,1],uvc((i+1)%4,1),[.9,.9,.9],1)}
  // 奥のビル群
  for(let i=0;i<16;i++){const x=-40+i*5.4+R()*2,h=14+R()*26;box(x,0,-100-R()*14,5+R()*3,h,5,[.62,.62,.66],0,W,'xXZ')}
  // 自動販売機
  const vu=k=>[(k*128+1)/2048,1793/2048,(k*128+127)/2048,2047/2048];
  part('vend',[-10.6,1.4,-4.4],{out:[0,0,1],lie:[1.57,0,0],rest:.6,half:1.39,yen:90},()=>{box(-10.6,.14,-4.4,1.35,2.5,.9,[1,1,1],3,vu(0),'Z');box(-10.6,.14,-4.42,1.36,2.52,.9,[.72,.1,.1],0,W,'xXzY')});part('vend',[-12.05,1.4,-4.4],{out:[0,0,1],lie:[1.57,0,0],rest:.6,half:1.39,yen:90},()=>{box(-12.05,.14,-4.4,1.35,2.5,.9,[1,1,1],3,vu(1),'Z');box(-12.05,.14,-4.42,1.36,2.52,.9,[.8,.83,.86],0,W,'xXzY')});
  // 円柱（電柱など）と線
  const tube=(a,b,r0,r1,c,n=7,m=0)=>{const t=V.norm(V.sub(b,a)),u=V.norm(V.cross(Math.abs(t[1])>.9?[1,0,0]:[0,1,0],t)),v=V.cross(t,u);
    for(let i=0;i<n;i++){const q=k=>{const an=k/n*6.2832;return V.add(V.mul(u,Math.cos(an)),V.mul(v,Math.sin(an)))},A=q(i),B=q(i+1);const P=[V.mad(a,A,r0),V.mad(a,B,r0),V.mad(b,B,r1),V.mad(b,A,r1)],N=V.norm(V.add(A,B));quad(P,N,W,c,m)}};
  const poles=[];for(const s of [-1,1])for(let k=0;k<6;k++){const z=-4.4-k*14-(s>0?5:0),x=s*7.7;poles.push([s,x,z]);
    tube([x,0,z],[x,12.4,z],.2,.14,[.60,.58,.55],9);box(x,11.2,z,2.1,.14,.14,[.45,.45,.45]);box(x,10.3,z,1.7,.14,.14,[.45,.45,.45]);
    if(k%2===0)tube([x+s*-.45,8.7,z],[x-s*.45,9.8,z],.3,.3,[.56,.58,.6],9);
    for(let q=0;q<5;q++)box(x,.5+q*.42,z,.43,.21,.43,q%2?[.95,.76,.05]:[.1,.1,.1],0,W,'xXzZ')}
  const wire=(a,b,sag,r=.022)=>{let p=a;for(let i=1;i<=9;i++){const t=i/9,q=V.mix(a,b,t);q[1]-=sag*4*t*(1-t);tube(p,q,r,r,[.09,.09,.1],3);p=q}};
  for(const s of [-1,1]){const P=poles.filter(p=>p[0]===s);for(let i=0;i<P.length-1;i++)for(const [o,y,g] of [[-.9,11.35,.6],[0,11.35,.65],[.9,11.35,.7],[-.7,10.45,.7],[.7,10.45,.8],[0,8.2,.9]])wire([P[i][1]+o,y,P[i][2]],[P[i+1][1]+o,y,P[i+1][2]],g,y<9?.04:.022);
    for(const o of [-.9,.9])wire([P[0][1]+o,11.35,P[0][2]],[P[0][1]+o,11.6,30],.8)}
  {const A=poles.filter(p=>p[0]<0),B=poles.filter(p=>p[0]>0);for(let i=0;i<4;i++)wire([A[i][1],10.45,A[i][2]],[B[i][1],10.45,B[i][2]],.9)}
  // 信号機
  tube([7.4,0,-3.9],[7.4,6.6,-3.9],.11,.09,[.82,.82,.8],9);tube([7.4,6.3,-3.9],[4.1,6.5,-3.9],.06,.05,[.82,.82,.8],6);
  box(4.2,6.1,-3.8,2.1,.72,.3,[.86,.87,.85]);[[.1,.75,.55],[.35,.28,.05],[.35,.06,.05]].forEach((c,i)=>{for(let k=0;k<12;k++){const a=k/12*6.2832,b=(k+1)/12*6.2832,X=3.55+i*.65,Y=6.46,Z=-3.63;for(const p of [[X,Y,Z],[X+Math.cos(a)*.24,Y+Math.sin(a)*.24,Z],[X+Math.cos(b)*.24,Y+Math.sin(b)*.24,Z]])d.push(...p,0,0,1,W[0],W[1],...c.map(v=>v*1.6),3)}});
  // ガードパイプ
  for(const s of [-1,1])for(let k=0;k<5;k++){const z=-7-k*3.4;if(k===2)continue;tube([s*7.25,.14,z],[s*7.25,1,z],.05,.05,[.93,.93,.9],6);tube([s*7.25,.14,z-2.4],[s*7.25,1,z-2.4],.05,.05,[.93,.93,.9],6);tube([s*7.25,1,z],[s*7.25,1,z-2.4],.05,.05,[.93,.93,.9],6);tube([s*7.25,.6,z],[s*7.25,.6,z-2.4],.04,.04,[.93,.93,.9],6)}
  // 軽トラック
  part('truck',[4.9,1.35,-27],{out:[0,0,.5],lie:[0,0,3.14],rest:1.36,half:1.35,yen:180},()=>{const X=4.9,Z=-27,c=[.93,.94,.92],k=[.07,.08,.1];box(X,.5,Z,2,.5,4.6,[.55,.56,.56]);box(X,.95,Z+1.45,2,1,1.65,c);box(X,1.9,Z+1.3,1.86,.75,1.25,[.12,.16,.2],1);box(X,2.62,Z+1.3,1.9,.1,1.3,c);box(X,1,Z-.9,2,.55,2.8,c);
    box(X-.7,1.15,Z+2.3,.34,.2,.04,[1.6,1.5,1.2],3);box(X+.7,1.15,Z+2.3,.34,.2,.04,[1.6,1.5,1.2],3);box(X,.72,Z+2.3,.6,.22,.05,[.95,.8,.2]);
    for(const a of [-.95,.95])for(const b of [-1.5,1.5])tube([X+a-.12,.42,Z+b],[X+a+.12,.42,Z+b],.42,.42,k,12),tube([X+a-.13,.42,Z+b],[X+a+.13,.42,Z+b],.42,0,[.2,.2,.21],12)});
  const main=d.length/12;for(const p of parts){p.first=d.length/12;p.n=p.data.length/12;for(let i=0;i<p.data.length;i++)d.push(p.data[i]);delete p.data}
  const bt=g.createTexture();g.bindTexture(g.TEXTURE_2D,bt);g.texImage2D(g.TEXTURE_2D,0,g.R8,512,1,0,g.RED,g.UNSIGNED_BYTE,new Uint8Array(512));g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
  const mesh=G.mesh(new Float32Array(d),[[0,3],[1,3],[2,2],[3,3],[4,1]]);
  const tx=g.createTexture();g.bindTexture(g.TEXTURE_2D,tx);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,makeAtlas());g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LOD,4);
  const af=g.getExtension('EXT_texture_filter_anisotropic');if(af)g.texParameterf(g.TEXTURE_2D,af.TEXTURE_MAX_ANISOTROPY_EXT,4);
  G.prog('world',`layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec2 aT;layout(location=3)in vec3 aC;layout(location=4)in float aM;uniform mat4 uM;uniform float uQk;out vec3 P,N,C;out vec2 T;flat out float M;void main(){P=(uM*vec4(aP,1.)).xyz;if(abs(P.x)>8.2)P.xz+=vec2(sin(uTime*41.+aP.z*.25),cos(uTime*33.+aP.z*.2))*uQk*P.y*.017;N=mat3(uM)*aN;T=aT;C=aC;M=aM;gl_Position=uVP*vec4(P,1.);}`,
  `in vec3 P,N,C;in vec2 T;flat in float M;uniform sampler2D uT,uBay;uniform vec3 uPulse;uniform vec4 uH[12];uniform int uHn;out vec4 o;
  // 直線で割れた破片：x=割れ目までの距離 yz=破片ごとの乱数
  vec3 shat(vec2 p){vec2 i=floor(p),f=fract(p),mb=vec2(0),mr=vec2(0);float md=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 b=vec2(x,y),r=b+vec2(hash(i+b),hash(i+b+17.3))-f;float d=dot(r,r);if(d<md){md=d;mr=r;mb=b;}}
   float e=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 b=mb+vec2(x,y),r=b+vec2(hash(i+b),hash(i+b+17.3))-f,v=r-mr;if(dot(v,v)>1e-5)e=min(e,dot(.5*(mr+r),normalize(v)));}
   return vec3(e,hash(i+mb+3.1),hash(i+mb+8.7));}
  float jag(float a,float n,float s){float t=a/6.2832*n+n,i=floor(t);return mix(hash(vec2(mod(i,n),s)),hash(vec2(mod(i+1.,n),s)),t-i);}
  void main(){vec3 n=normalize(N),c=texture(uT,T).rgb;c=pow(c,vec3(2.1))*C;vec3 Vw=normalize(uEye-P);float spec=0.,em=0.,gl=0.;int m=int(M+.5),bay=-1;float brk=0.;if(m>=10){bay=m-10;m=1;brk=texelFetch(uBay,ivec2(bay,0),0).r;}
   if(m==2){vec2 q=P.xz;float far=smoothstep(60.,14.,length(P-uEye));float f=fbm(q*.7);float gr=mix(.5,noise(q*34.)*.6+noise(q*71.)*.4,far);
     c=vec3(.105,.105,.115)*(.72+.45*f)*(.65+.7*gr);float cr=abs(noise(q*.55+9.)-.5);c*=mix(.55,1.,smoothstep(0.,.012,cr)*1.);
     float w=0.;if(abs(q.x)<6.7&&abs(q.y)<2.35){float s=abs(fract(q.x/1.7+.25)-.5);w=smoothstep(.255,.245,s);}
     if(q.y<-4.15&&q.y>-4.7&&q.x<-.1&&q.x>-6.6)w=1.;if(q.y<-6.&&abs(q.x)<.08&&fract(q.y/4.)<.6)w=1.;if(q.y<-3.6&&abs(abs(q.x)-6.45)<.07)w=1.;if(abs(q.y-4.6)<.09||abs(q.y-9.6)<.09&&fract(q.x/3.)<.6)w=1.;
     float wear=smoothstep(.30,.62,fbm(q*2.3)+.25*gr);c=mix(c,vec3(.70,.69,.66)*(.8+.3*gr),w*(.55+.45*wear));
     float mh=length(q-vec2(2.6,-9.));if(mh<.62){c=vec3(.13,.13,.12)*(.7+.5*step(.5,fract(q.x*5.))*step(.5,fract(q.y*5.)))*step(.04,abs(mh-.56));}
     spec=.10*gr;}
   if(m==4){vec2 q=P.xz*vec2(1.1,1.1);vec2 i=floor(vec2(q.x+floor(q.y)*.5,q.y)),f=fract(vec2(q.x+floor(q.y)*.5,q.y));float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y));c=mix(vec3(.42,.36,.31),vec3(.50,.46,.42),hash(i))*(.85+.25*fbm(P.xz*2.));c*=mix(.62,1.,smoothstep(.0,.045,e));if(abs(abs(P.x)-7.85)<.26&&P.z<-4.6)c=vec3(.75,.55,.07)*(.8+.3*step(.5,fract(P.z*2.)));}
   if(m==5){float k=noise(P.xz*9.+P.y*7.);c*=.5+1.1*k;n=normalize(n+vec3(noise(P.yz*11.)-.5,.2,noise(P.xy*13.)-.5)*1.4);}
   if(m==1){float l=dot(c,vec3(.33));gl=smoothstep(.09,.02,l)*step(.001,l);
     if(brk>.01){vec2 q=vec2(abs(n.x)>.5?P.z:P.x,P.y)+float(bay)*3.7;vec3 sv=shat(q*vec2(1.9,1.45)+(noise(q*.7)-.5));float k=sv.x,e=sv.y*.75+.25*noise(q*.8);
       float pane=max(gl,P.y<4.2&&P.y>.5?.85:0.),th=mix(-.1,.8,brk),h=step(e,th)*pane; // 割れて抜けた所
       c*=1.+(sv.z-.5)*.5*pane*min(1.,brk*2.);c=mix(c,vec3(.9,.95,1.),smoothstep(.035,.008,k)*(pane-h)*min(1.,brk*3.)*.6);                                  // ひび
       c=mix(c,vec3(.022,.018,.016)*(1.+noise(q*.9)),h);gl*=1.-h;
       c*=1.-.35*brk*smoothstep(.45,.8,noise(q*.8+2.))*(1.-pane);}}
   if(m==3)em=.55;
   for(int i=0;i<uHn;i++){vec4 h=uH[i];vec3 D=P-h.xyz;float dd=dot(D,D),R=h.w;if(dd>R*R*14.)continue;
     vec2 q=abs(n.y)>.5?D.xz:abs(n.x)>.5?D.zy:D.xy;float l=length(q),a=atan(q.y,q.x),s=float(i)*7.3+h.x;float j1=jag(a,9.,s),j2=jag(a,23.,s+2.),rg=l/(.62+.42*j1+.16*j2);
     float an=fract((a/6.2832+.02*sin(l*3./R+s)+.008*sin(l*11./R+s*2.))*11.+s),ck=abs(an-.5)*l*.57;float cr=smoothstep(.045*R+.012,.01,ck+l*.004)*step(l,R*(1.5+2.*hash(vec2(floor((a/6.2832+.02*sin(l*3./R+s)+.008*sin(l*11./R+s*2.))*11.+s),s))));
     bool fl=n.y>.5;c=mix(c,fl?vec3(.02):vec3(.09,.075,.06),cr*.9);
     float rim=smoothstep(R*1.2,R*1.18,l/(.62+.42*j1+.2*jag(a,17.,s+5.)));c=mix(c,(fl?vec3(.17,.165,.16):vec3(.40,.35,.31))*(.45+.5*noise(q*16.)+.35*noise(q*41.))*(1.-.35*q.y/(l+.01)),rim);
     float ho=smoothstep(R,R*.93,rg);vec3 inn=fl?vec3(.045,.038,.032)*(.6+noise(q*7.)):mix(vec3(.03,.024,.02),vec3(.16,.11,.075),smoothstep(-.2,1.,q.y/R+.45*noise(q*4.+s)))*(.55+.6*smoothstep(.0,1.,l/R));
     if(!fl){float bar=min(abs(fract(q.x*2.6+s)-.5),abs(fract(q.y*2.1+s)-.5));inn=mix(inn,vec3(.16,.09,.06),smoothstep(.045,.02,bar)*step(R*.5,rg));}
     c=mix(c,inn,ho);gl*=1.-max(rim,ho);em*=1.-ho;}
   float sh=shadow(P,n);float nl=max(dot(n,uSun),0.);
   float ao=1.;if(m<2||m==3)ao=mix(.62,1.,smoothstep(0.,2.4,P.y));if(m==4)ao=mix(.6,1.,smoothstep(9.3,8.2,abs(P.x)));
   vec3 L=c*(amb(n)*ao+SUNC*nl*sh);
   if(gl>0.){vec3 r=reflect(-Vw,n);r.y=abs(r.y)+.06;L=mix(L,skyc(r)*.62,gl*(.35+.6*pow(1.-max(dot(Vw,n),0.),3.)));}
   vec3 H=normalize(Vw+uSun);L+=SUNC*spec*pow(max(dot(n,H),0.),24.)*sh;L+=c*em;
   if(m==2){float dd=length(P.xz-uPulse.xy);L+=vec3(1.,.8,.4)*uPulse.z*exp(-dd*dd*.12);}
   o=vec4(tone(fog(L,P)),1.);}`);
  G.prog('worldD',`layout(location=0)in vec3 aP;uniform mat4 uM;void main(){gl_Position=uVP*uM*vec4(aP,1.);}`,`void main(){}`,false);
  G.prog('sky',`layout(location=0)in vec2 aP;uniform mat4 uIV;out vec3 D;void main(){vec4 a=uIV*vec4(aP,1.,1.);D=a.xyz/a.w;gl_Position=vec4(aP,.99999,1.);}`,
  `in vec3 D;out vec4 o;void main(){vec3 d=normalize(D-uEye);vec3 c=skyc(d);if(d.y>.0){vec2 q=d.xz/(d.y+.16)*1.25;float f=fbm(q+vec2(uTime*.008,0.));float k=smoothstep(.46,.78,f);float s=fbm(q*1.0+vec2(-.18,.12));c=mix(c,mix(vec3(1.25,.66,.46),vec3(.52,.30,.46),smoothstep(.4,.75,s)),k*smoothstep(0.,.14,d.y)*.9);}
   o=vec4(tone(c*.92),1.);}`);
  const tri=G.mesh(new Float32Array([-1,-1,3,-1,-1,3]),[[0,2]]);
  const ID=M4.trs([0,0,0],0,0,0,1);let up=null;
  // 街の本体 → 部品の順に描く（T:その瞬間の被害）
  const draw=(u,T,full)=>{g.uniformMatrix4fv(u.uM,false,ID);if(full){g.uniform1f(u.uQk,T.q||0);g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,bt);if(up!==T.b){up=T.b;g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texSubImage2D(g.TEXTURE_2D,0,0,0,512,1,g.RED,g.UNSIGNED_BYTE,T.b);g.pixelStorei(g.UNPACK_ALIGNMENT,4)}g.uniform1i(u.uBay,2);g.uniform1i(u.uHn,T.h.length);if(T.h.length)g.uniform4fv(u.uH,new Float32Array(T.h.flat()))}
    g.bindVertexArray(mesh.vao);g.drawArrays(g.TRIANGLES,0,main);if(full)g.uniform1i(u.uHn,0);parts.forEach((p,i)=>{g.uniformMatrix4fv(u.uM,false,T.m[i]||ID);g.drawArrays(g.TRIANGLES,p.first,p.n)})};
  return{mesh,tx,tri,parts,bays,draw};
}
