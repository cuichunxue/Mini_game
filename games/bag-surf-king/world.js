/* ===== コース（中心線・街・障害物） 住宅街→商店街→ビル街→大渓谷→オフィス街 ===== */
const GOAL=5000,LEN=5400,DS=2,G0=3360,G1=3920,DEEP=-50;
/* [開始m, 終了m, 曲率]。正=右カーブ */
const CURVES=[[190,310,-1/420],[390,520,1/380],[620,740,-1/320],[900,1050,1/420],[1200,1340,-1/400],[1480,1640,1/450],[1800,1960,-1/500],[2200,2380,1/520],[2560,2740,-1/520],[3000,3160,1/600],[3480,3700,-1/800],[4020,4180,1/520],[4380,4540,-1/520]];
const PITCH=[[0,11],[600,9],[800,6],[1600,7],[2000,9],[3000,9],[3250,5],[3350,8],[3900,6],[4000,5],[4600,4],[4850,1.5],[5000,0],[5400,0]];
const curv=s=>{let k=0;for(const[a,b,c]of CURVES)k+=c*smooth(a-12,a+12,s)*(1-smooth(b-12,b+12,s));return k};
const pitch=s=>{for(let i=1;i<PITCH.length;i++)if(s<PITCH[i][0]){const a=PITCH[i-1],b=PITCH[i];return mix(a[1],b[1],smooth(a[0],b[0],s))*PI/180}return 0};
const TR=[];{let p=[0,0,0],h=0;const N=LEN/DS+30;for(let i=-20;i<=N;i++){const s=i*DS,k=curv(s),t=pitch(max(s,0));TR.push({p,h,k,t});h+=k*DS;p=V.add(p,[sin(h)*cos(t),-sin(t),-cos(h)*cos(t)],DS)}}
function trk(s){const q=clamp(s/DS+20,0,TR.length-1.01),i=floor(q),f=q-i,a=TR[i],b=TR[i+1],h=mix(a.h,b.h,f),t=mix(a.t,b.t,f),F=[sin(h)*cos(t),-sin(t),-cos(h)*cos(t)],R=[cos(h),0,sin(h)];return{p:V.mix(a.p,b.p,f),f:F,r:R,u:V.cross(R,F),h,t,k:mix(a.k,b.k,f)}}
const at=(s,x,h=0)=>{const f=trk(s);return V.add(V.add(f.p,f.r,x),f.u,h)};
const inGap=s=>s>=G0&&s<G1;
/* 看板 */
const SG=['株式会社 定刻','隣の会社','コーヒー','ラーメン','パン','書店','そば処','カバン修理'],SV=['居酒屋 始発','歯科','カラオケ','ホテル','喫茶 朝霧','質','学習塾','革靴みがき'];
{const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),col=['#0c2430','#5b4a68','#7a3b20','#c62a20','#c98a1a','#23508f','#4b3427','#ff8a2b'],cv2=['#c62a20','#f2f5f7','#7b2a78','#23508f','#7a3b20','#0c2430','#1d7a55','#ff8a2b'];x.textAlign='center';x.textBaseline='middle';
SG.forEach((t,i)=>{const X=i%2*512,Y=(i>>1)*128;x.fillStyle=col[i];x.fillRect(X,Y,512,128);x.fillStyle=i===7?'#0c2430':'#fff';x.font='800 84px "Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",sans-serif';x.fillText(t,X+256,Y+68,470)});
SV.forEach((t,i)=>{const X=i*128;x.fillStyle=cv2[i];x.fillRect(X,512,128,512);x.fillStyle=i===1||i===7?'#0c2430':'#fff';const ch=[...t.replace(' ','')],g=min(92,480/ch.length);x.font=`800 ${min(82,g*.92)}px "Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",sans-serif`;ch.forEach((k,j)=>x.fillText(k,X+64,768+(j-(ch.length-1)/2)*g))});
atlas=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,atlas);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
const suv=i=>{const x=i%2/2,y=(i>>1)/8;return[[x,y+.125],[x+.5,y+.125],[x+.5,y],[x,y]]},suvV=i=>[[i/8,1],[i/8+.125,1],[i/8+.125,.5],[i/8,.5]];
const SNOW=[.95,.96,1],chunks=[],CH=100;for(let i=0;i<LEN/CH;i++)chunks.push(new MB);
const mbAt=s=>chunks[clamp(floor(s/CH),0,chunks.length-1)];
/* 建物: コースの向きに合わせて鉛直に建てる。base=地下への深さ */
function bld(s,x,w,d,h,col,mat=3,kind,base=0){const f=trk(s),R=f.r,F=V.norm([f.f[0],0,f.f[2]]),b=at(s,x),mb=mbAt(s),low=8+d*.35+base;
 const B=(ox,oy,oz,bw,bh,bd,c,m,t)=>mb.box(V.add(V.add(V.add(b,R,ox),[0,1,0],oy),F,oz),V.mul(R,bw/2),[0,bh/2,0],V.mul(F,-bd/2),c,m,t);
 if(kind==='house'){B(0,(h-low)/2,0,w,h+low,d,col,0);const rh=w*.3,y=h,P=(i,j,k)=>V.add(V.add(V.add(b,R,i),[0,1,0],y+j),F,k),e=.7;for(const g of[-1,1]){mb.quad(P(g*(w/2+e),-.35,-d/2-e),P(g*(w/2+e),-.35,d/2+e),P(0,rh,d/2+e),P(0,rh,-d/2-e),SNOW,1);mb.quad(P(g*(w/2+e),-.75,-d/2-e),P(g*(w/2+e),-.75,d/2+e),P(g*(w/2+e),-.35,d/2+e),P(g*(w/2+e),-.35,-d/2-e),SNOW,1);mb.tri([P(-w/2,0,g*d/2),P(w/2,0,g*d/2),P(0,rh,g*d/2)],Array(3).fill(V.mul(F,g)),col,0)}
  const sd=-Math.sign(x);for(const oz of[-d*.25,d*.25])for(const oy of[1.6,h-1.6])B(sd*w/2,oy,oz,.1,1.3,1.7,rnd()<.6?[1,.82,.5]:[.2,.3,.4],4);for(const ox of[-w*.22,w*.22])B(ox,h-1.6,-d/2,1.5,1.3,.1,rnd()<.65?[1,.82,.5]:[.2,.3,.4],4)}
 else{B(0,(h-low)/2,0,w,h+low,d,col,mat,SNOW);B(0,h+.35,0,w+.5,.7,d+.5,V.mul(col,.8),0,SNOW);if(h>9){B(w*.18,h+1.8,d*.1,w*.3,2.6,d*.3,[.6,.64,.68],0,SNOW);if(rnd()<.5){B(-w*.25,h+3.5,-d*.2,.18,6,.18,[.35,.38,.42],0);B(-w*.25,h+6.6,-d*.2,.35,.35,.35,[1,.2,.12],4)}}}}
function sign(s,x,y,w,h,uv,mb=mbAt(s)){const f=trk(s),R=f.r,c=V.add(at(s,x),[0,y,0]),P=(i,j,k=0)=>V.add(V.add(V.add(c,R,i*w/2),[0,1,0],j*h/2),f.f,k);mb.quad(P(-1,-1),P(1,-1),P(1,1),P(-1,1),[1,1,1],8,uv);mb.quad(P(1,-1,.25),P(-1,-1,.25),P(-1,1,.25),P(1,1,.25),[1,1,1],8,uv);for(const g of[-1,1])mb.quad(P(g,-1),P(g,-1,.25),P(g,1,.25),P(g,1),[.3,.33,.38],0)}
function tree(s,x,h){const mb=mbAt(s),o=at(s,x);mb.lathe([[.22,-1],[.18,h*.3]],6,[.30,.22,.18],0,o);for(let i=0;i<3;i++){const y=h*(.2+i*.24),r=h*(.27-i*.065);mb.lathe([[r,y],[r*.45,y+h*.2]],8,[.13,.27,.27],0,o);mb.lathe([[r*.72,y+h*.11],[0,y+h*.36]],8,SNOW,1,o)}}
function pole(s,x,lamp){const mb=mbAt(s),o=at(s,x),f=trk(s);mb.lathe([[.17,-1],[.13,9]],7,[.40,.42,.46],0,o);if(lamp){const g=-Math.sign(x);mb.box(V.add(V.add(o,[0,8.9,0]),f.r,g*1.2),V.mul(f.r,1.3),[0,.07,0],V.mul(f.f,-.07),[.35,.38,.42]);mb.box(V.add(V.add(o,[0,8.75,0]),f.r,g*2.2),V.mul(f.r,.5),[0,.08,0],V.mul(f.f,-.2),[1,.85,.55],4);return}
 for(const y of[8.4,7.7])mb.box(V.add(o,[0,y,0]),V.mul(f.r,1),[0,.07,0],V.mul(f.f,-.07),[.42,.40,.38]);mb.box(V.add(o,[0,7,0]),V.mul(f.r,.28),[0,.45,0],V.mul(f.f,-.28),[.58,.60,.62],0,SNOW);return[V.add(o,f.r,.8),V.add(o,f.r,-.8)].map(p=>V.add(p,[0,8.55,0]))}
function wire(mb,a,b){let p=a;for(let i=1;i<=6;i++){const t=i/6,q=V.mix(a,b,t);q[1]-=sin(t*PI)*.9;const e=[0,.035,0];mb.quad(V.sub(p,e),V.sub(q,e),V.add(q,e),V.add(p,e),[.16,.18,.22]);p=q}}
const XS=[-120,-60,-34,-20,-15,-13,-11.6,-9,-3,3,9,11.6,13,15,20,34,60,120];
const bankH=(s,x)=>{const q=abs(x);if(inGap(s))return DEEP;if(s>=4860)return 0;return q>11&&q<=13.1?1.15:q>9.5?.25:0};
/* ランプ {s,x,w半幅,H} */
const RAMPS=[{s:560,x:0,w:4,H:1.7},{s:1120,x:-3,w:3,H:1.7},{s:1690,x:3,w:3,H:1.7},{s:2440,x:0,w:3.5,H:2},{s:2900,x:-4,w:3,H:2},{s:3353,x:0,w:9,H:2.6},{s:4240,x:3,w:3.5,H:1.8},{s:4800,x:-5.4,w:2.8,H:3,fin:1}];
const rampH=(s,x)=>{for(const r of RAMPS)if(abs(s-r.s)<6&&abs(x-r.x)<r.w)return(s-r.s+6)/12*r.H;return 0};
/* 追い風の帯 */
const WINDS=[[700,850,3],[1360,1470,-3],[2060,2180,0],[2780,2890,4],[3180,3320,0],[4290,4380,-3]];
const windAt=(s,x)=>WINDS.some(w=>s>w[0]&&s<w[1]&&abs(x-w[2])<3);
const OBS=[],GC=[[.40,.46,.56],[.58,.60,.68],[.28,.33,.44],[.66,.60,.62],[.46,.50,.58]];
{for(let s=-32;s<LEN-4;s+=4){const mb=mbAt(max(s,0)),A=trk(s),B=trk(s+4),gap=inGap(s+2);for(let i=0;i<XS.length-1;i++){const a=XS[i],b=XS[i+1],mid=(a+b)/2,P=(f,x,q)=>V.add(V.add(f.p,f.r,x),f.u,bankH(q,x)),ice=abs(mid)<9,ri=gap&&abs(mid)<20;mb.quad(P(A,a,s),P(A,b,s),P(B,b,s+4),P(B,a,s+4),ri?[.34,.60,.70]:ice?[.17,.20,.28]:SNOW,ri?6:ice&&!inGap(s+4)&&!gap?2:1,[[a,s],[b,s],[b,s+4],[a,s+4]])}}
 seed=11;const HC=[[.86,.80,.70],[.62,.70,.74],[.80,.62,.52],[.90,.90,.87],[.52,.58,.62],[.72,.66,.62]],TC=[[.70,.62,.58],[.56,.58,.66],[.76,.70,.68],[.60,.46,.42],[.48,.53,.62],[.82,.80,.80]];
 for(const g of[-1,1]){let pp=null;for(let s=30;s<890;s+=18){if(rnd()<.8)bld(s+8,g*rr(21,23),rr(9,11),rr(10,12.5),rr(5.4,7),HC[floor(rnd()*6)],0,'house');else tree(s+8,g*rr(17,22),rr(7,12));if(rnd()<.55)bld(s+8,g*rr(41,48),11,11,rr(6,8),HC[floor(rnd()*6)],0,'house');else tree(s+3,g*rr(34,50),rr(8,15))}
  for(let s=10;s<2000;s+=36){const p=pole(s,g*13.9);if(pp)for(let j=0;j<2;j++)wire(mbAt(s-18),pp[j],p[j]);pp=p}
  for(let s=2020;s<4860;s+=60)if(s<G0-10||s>G1+10)pole(s,g*13.9,1);
  for(let s=905;s<1990;){const d=rr(12,20),c=s+d/2;const h=rr(9,26),w=rr(11,15);bld(c,g*(16+w/2),w,d-1.2,h,TC[floor(rnd()*6)]);if(rnd()<.75)sign(c-d*.25,g*15.2,rr(5.5,8.5),1.5,6,suvV(floor(rnd()*8)));else sign(c-d*.42,g*18.4,4.2,4.6,1.15,suv(2+floor(rnd()*6)));bld(c,g*rr(42,46),16,d,rr(16,40),TC[floor(rnd()*6)]);s+=d}
  for(let s=2000;s<4840;){const gap=s>G0-32&&s<G1+2;if(s>G0-32&&s<G0){s=G0+4;continue}if(gap&&s>G1-26){s=G1+4;continue}const d=rr(20,32),c=s+d/2,h=gap?rr(25,80):rr(22,s>3900?62:84),w=rr(15,20);bld(c,g*((gap?30:16.5)+w/2),w,d-2,h,GC[floor(rnd()*5)],3,'',gap?50:0);if(!gap&&rnd()<.6)sign(c-d*.3,g*15.3,rr(8,16),1.9,7.6,suvV(floor(rnd()*8)));bld(c+6,g*rr(58,64),22,d,rr(50,125),GC[floor(rnd()*5)],3,'',gap?50:0);s+=d}}
 // 自動販売機
 for(const[s,x]of[[160,14.6],[430,-14.6],[760,14.6],[1010,-14.6],[1330,14.6],[1700,-14.6]]){const f=trk(s),o=at(s,x,.25),mb=mbAt(s),z=V.mul(f.f,-.55);mb.box(V.add(o,[0,1,0]),V.mul(f.r,.5),[0,1,0],z,[.82,.16,.13],5,SNOW);mb.box(V.add(V.add(o,[0,1.25,0]),f.r,-Math.sign(x)*.5),V.mul(f.r,.03),[0,.5,0],V.mul(z,.8),[.9,.97,1],4)}
 // 渓谷に立つビル。間をすり抜ける
 for(const[s,x,w,h]of[[3500,-10,9,52],[3500,13,8,30],[3600,6,9,60],[3600,-17,8,42],[3700,-8,10,34],[3700,15,8,58],[3790,8,9,50]]){bld(s,x,w,11,h,GC[floor(rnd()*5)],3,'',50);OBS.push({k:'tower',s,x,d:[w/2,5.5,DEEP,h+.7,1],hide:1,c:[1,1,1],yaw:0})}
 // 会社（1階は開いたロビー）と隣の会社
 {const f=trk(GOAL+10),mb=mbAt(GOAL+10),o=at(GOAL+10,0),F=V.norm([f.f[0],0,f.f[2]]),B=(x,y,z,w,h,d,c,m,t)=>mb.box(V.add(V.add(V.add(o,f.r,x),[0,y,0]),F,z),V.mul(f.r,w/2),[0,h/2,0],V.mul(F,-d/2),c,m,t),wall=[.84,.84,.90];
  for(const g of[-1,1])B(g*11,23,10,8,46,20,wall,3);B(0,26.7,9,14,38.6,18,wall,3);B(0,23,19,14,46,2,[.70,.62,.55],0);B(0,46.3,10,31,.7,21,[.6,.65,.7],0,SNOW);
  B(0,.05,9,14,.3,18,[.55,.48,.44]);B(0,7.3,8,11,.12,.6,[1,.93,.78],4);B(0,7.3,14,11,.12,.6,[1,.93,.78],4);
  B(0,.75,14,5,1.15,1.4,[.42,.22,.12],5);B(0,1.36,14,5.3,.1,1.7,[.62,.36,.20],5);for(const g of[-1,1]){B(g*5.6,.6,4,.9,.9,.9,[.85,.85,.88]);mb.sphere(.9,V.add(V.add(V.add(o,f.r,g*5.6),[0,1.7,0]),F,4),[.12,.34,.28],0,9,1.3)}
  sign(GOAL+9.2,0,9,13,3.2,suv(0),mb);for(const g of[-1,1]){bld(GOAL+21,g*32,22,20,g>0?34:28,[.62,.56,.60]);sign(GOAL+10.4,g*32,6.2,10,2.5,suv(1),mb)}
  for(const g of[-1,1])for(let s=4870;s<4990;s+=24)tree(s,g*46,rr(6,9));for(const g of[-1,1])for(let s=5050;s<5380;s+=34)bld(s+15,g*rr(24,30),20,28,rr(20,70),GC[floor(rnd()*5)])}
}
const CHM=chunks.map(c=>c.mesh());
/* ===== 部品 ===== */
const T={},LE=[.56,.25,.08],LD=[.40,.17,.055],BR=[.95,.76,.32];
{const mk=(n,f)=>{const b=new MB;f(b);T[n]=b.mesh()};
 const wheels=(b,w,zs,r=.34)=>{for(const z of zs)for(const g of[-1,1]){const pf=[];for(let i=0;i<12;i++){const a=i/12*2*PI;pf.push([z+cos(a)*r,r+sin(a)*r])}const c=new MB;c.extrude(pf,.12,[.09,.10,.12],0,[.45,.48,.52]);for(let i=0;i<c.a.length;i+=12)c.a[i]+=g*w;for(const v of c.a)b.a.push(v)}};
 mk('car',b=>{b.extrude([[2.1,.35],[2.15,.85],[1.75,.98],[-1.2,.98],[-2.1,.80],[-2.15,.35]],.88,[1,1,1],5);b.extrude([[1.7,.97],[1.15,1.48],[-.35,1.48],[-1.15,.97]],.76,[.14,.19,.25],5);b.b(0,1.55,.4,1.45,.13,1.5,SNOW,1);b.b(0,1.02,-1.6,1.4,.08,.7,SNOW,1);for(const g of[-1,1]){b.b(g*.62,.72,2.15,.4,.2,.05,[1,.12,.08],4);b.b(g*.62,.68,-2.13,.36,.17,.05,[1,.95,.75],4)}b.b(0,.6,2.17,.5,.16,.03,[.95,.95,.9]);wheels(b,.82,[1.35,-1.35])});
 mk('truck',b=>{b.b(0,1.95,.9,2.2,2.5,5,[.93,.94,.95],5,SNOW);b.extrude([[-1.7,.5],[-1.7,2.3],[-2.6,2.3],[-3.2,1.4],[-3.25,.5]],1.05,[1,1,1],5);b.b(0,1.75,-2.98,1.8,.7,.05,[.14,.19,.25],5);b.b(0,.6,0,1.9,.3,6.2,[.18,.2,.23]);for(const g of[-1,1])b.b(g*.8,.75,3.42,.4,.22,.05,[1,.12,.08],4);b.b(0,2.2,3.43,1.7,.5,.04,[1,1,1],5);wheels(b,1,[2.3,-2.1],.45)});
 mk('bus',b=>{b.b(0,1.8,0,2.4,2.7,9,[1,1,1],5,SNOW);b.b(0,2.2,0,2.44,.9,8.2,[.14,.19,.25],5);b.b(0,2.25,4.52,1.9,.9,.05,[.16,.22,.28],5);b.b(0,2.95,4.53,1.3,.3,.05,[1,.75,.3],4);for(const g of[-1,1])b.b(g*.9,.9,4.53,.3,.35,.05,[1,.12,.08],4);wheels(b,1.1,[2.8,-2.8],.5)});
 mk('cone',b=>{b.b(0,.04,0,.6,.08,.6,[.9,.25,.1]);b.lathe([[.22,.08],[.15,.35,[.97,.97,.97]],[.10,.55],[.03,.85],[0,.86]],10,[.95,.32,.10])});
 mk('snowman',b=>{b.sphere(.62,[0,.55,0],SNOW,1);b.sphere(.43,[0,1.38,0],SNOW,1);b.lathe([[.30,1.70],[.34,1.72],[.22,2.1],[.24,2.12],[0,2.13]],10,[.16,.34,.62]);for(const g of[-1,1])b.sphere(.05,[g*.15,1.45,.41],[.1,.1,.1],0,6);b.sphere(.07,[0,1.36,.45],[.95,.45,.1],0,6)});
 mk('pile',b=>{b.sphere(2.3,[0,-.1,0],SNOW,1,18,.85);b.sphere(1.5,[1.5,0,.5],SNOW,1,14,.8);b.sphere(1.4,[-1.6,0,-.2],SNOW,1,14,.75)});
 mk('ice',b=>{for(const[x,z,h,r]of[[0,0,2.4,.9],[.9,.4,1.5,.6],[-.9,-.2,1.8,.7]])b.lathe([[r,0],[r*.85,h*.6],[0,h]],5,[.62,.86,.95],5,[x,0,z])});
 mk('ramp',b=>{b.extrude([[6,0],[-6,0],[-6,1]],1,SNOW,1);for(const x of[-.5,.5])b.box([x,.54,0],[.05,0,0],[0,.012,0],[0,-.5,-5.8],[1,.48,.12],4);b.b(0,.5,-6.02,2,1,.05,[.55,.75,.85],5)});
 mk('barrier',b=>{b.b(0,.62,0,2,.34,.14,[1,.82,.1],5,SNOW);for(let i=-2;i<=2;i++)b.b(i*.4,.62,.08,.17,.34,.02,[.1,.1,.12]);for(const g of[-1,1])b.b(g*.8,.3,0,.1,.6,.5,[.4,.43,.47])});
 mk('chev',b=>{for(const g of[-1,1])b.quad([0,.06,-1.6],[g*2,.06,0],[g*2,.06,1.1],[0,.06,-.5],[.45,.95,1],4)});
 mk('earth',b=>{b.sphere(1,[0,0,0],[.16,.42,.78],5,40);b.sphere(1.012,[0,0,0],[.6,.8,1],5,4)});
 // カバン本体: x幅.62 高さ.42 厚さ.15
 mk('bag',b=>{b.extrude([[-.31,-.17],[-.27,-.21],[.27,-.21],[.31,-.17],[.31,.17],[.27,.21],[-.27,.21],[-.31,.17]],.075,[1,1,1],5);b.turn();b.b(0,.075,.079,.60,.25,.012,[.80,.74,.68],5);b.b(0,-.055,.082,.60,.014,.012,[.45,.36,.30],5);for(const g of[-1,1]){b.b(g*.17,.0,.088,.05,.40,.012,[.48,.40,.34],5);b.b(g*.17,-.06,.098,.075,.07,.014,[1.45,2.5,3.1],5);b.b(g*.17,-.06,.106,.035,.03,.01,[.4,.36,.3],0);b.b(g*.10,.235,0,.025,.06,.03,[1.45,2.5,3.1],5)}b.b(0,.27,0,.24,.032,.04,[.40,.32,.28],5);for(const x of[-.30,.30])for(const y of[-.20,.20])b.b(x,y,0,.045,.045,.162,[1.45,2.5,3.1],5)});
 mk('wheel',b=>{const pf=(r,n=26)=>Array.from({length:n},(_,i)=>[cos(i/n*2*PI)*r,sin(i/n*2*PI)*r]);b.extrude(pf(.52),.15,[1,1,1],5,[.7,.62,.56]);b.extrude(pf(.47,20),.165,[.5,.42,.36],5);b.extrude(pf(.13,12),.19,[1.45,2.5,3.1],5);for(let i=0;i<8;i++){const a=i/8*2*PI,y=[0,cos(a),sin(a)],z=[0,-sin(a),cos(a)];b.box(V.mul(y,.30),[.175,0,0],V.mul(y,.16),V.mul(z,.028),[1,1,1],5);b.box(V.mul(y,.525),[.155,0,0],V.mul(y,.014),V.mul(z,.03),[1.45,2.5,3.1],5)}});
 for(const g of[1,-1])mk(g>0?'wing':'wingL',b=>{const n=5,P=(i,f)=>{const u=i/n;return[g*(.10+u*1.75),.10*sin(u*2.2)+(f?0:-.015),mix(-.42,.16,u*u)+f*mix(.95,.42,u)]};for(let i=0;i<n;i++){b.quad(P(i,0),P(i+1,0),P(i+1,1),P(i,1),i%2?[1,1,1]:[.86,.80,.74],5);const a=P(i+1,0),c=P(i+1,1),m=V.mix(a,c,.5),z=V.mul(V.sub(c,a),.5);b.box(m,[.016,0,0],[0,.016,0],z,[.45,.38,.32],5)}for(let i=0;i<n;i++){const a=P(i,0),c=P(i+1,0),d=V.sub(c,a);b.box(V.mix(a,c,.5),V.mul(d,.5),[0,.028,0],[0,0,.03],[1.45,2.5,3.1],5)}});
 // 中身
 mk('pc',b=>{b.b(0,0,0,.5,.035,.34,[.72,.76,.80],5);b.box([0,.17,-.2],[.25,0,0],[0,.165,-.04],[0,.004,.012],[.72,.76,.80],5);b.box([0,.17,-.186],[.225,0,0],[0,.145,-.035],[0,.003,.006],[.35,.75,1],4)});
 mk('doc',b=>{for(let i=0;i<5;i++)b.b((i%2)*.02,i*.03-.06,(i%3)*.02,.36,.022,.48,i%2?[.86,.89,.92]:[1,1,1])});
 mk('sheet',b=>{b.b(0,0,0,.42,.008,.58,[1,1,1]);for(let i=0;i<5;i++)b.b(0,.006,-.2+i*.09,.3,.004,.02,[.45,.52,.6])});
 mk('bottle',b=>{b.lathe([[0,-.24],[.10,-.24],[.10,.12],[.07,.17]],14,[.10,.62,.66],5);b.lathe([[.08,.16],[.08,.27],[0,.28]],14,[.9,.93,.95],5)});
 mk('bento',b=>{b.b(0,0,0,.5,.16,.34,[.78,.12,.10],5);b.b(-.10,.085,0,.26,.03,.29,[1,1,.98]);b.sphere(.035,[-.10,.105,0],[.85,.1,.12],0,7);b.b(.13,.085,-.07,.17,.05,.12,[1,.80,.22]);b.b(.13,.085,.08,.17,.05,.11,[.55,.27,.12])});
 mk('umb',b=>{b.lathe([[0,-.3],[.04,-.28],[.065,.05],[.02,.24]],10,[.13,.22,.50],0);b.lathe([[.025,.22],[.025,.34],[0,.35]],8,[.1,.1,.12],5)});
 mk('batt',b=>{b.b(0,0,0,.30,.10,.44,[.13,.15,.18],5);for(let i=0;i<4;i++)b.b(-.09+i*.06,.053,.14,.04,.01,.05,[.35,1,.55],4);b.b(0,.053,-.05,.09,.01,.16,[1,.85,.2],4)});
 mk('stack',b=>{for(let i=0;i<14;i++)b.b(sin(i*2.1)*.05,.05+i*.09,cos(i*1.7)*.05,.72,.075,.95,i%3?[1,1,1]:[.98,.72,.35]);b.b(0,.66,0,.10,1.3,1.02,[.85,.2,.15])});
 mk('halo',b=>{const n=28;for(let i=0;i<n;i++){const a=i/n*2*PI,c=(i+1)/n*2*PI,P=(t,r)=>[cos(t)*r,sin(t)*r,0];b.quad(P(a,1),P(c,1),P(c,1.13),P(a,1.13),[1,.62,.18],4)}});
 mk('cyl',b=>b.lathe([[1,0],[1,1]],10,[1,1,1]));mk('ball',b=>b.sphere(1,[0,0,0],[1,1,1],0,14));mk('cube',b=>b.b(0,0,0,2,2,2,[1,1,1]));
 for(const k of['cyl','ball','cube','bag','wheel','wing','wingL','sheet','halo','pc','doc','bottle','bento','umb','batt','chev'])instance(T[k])}
/* 当たり: 半幅 半奥行き 高さ下 高さ上 種類(0軽い 1硬い 3雪山) */
const KD={car:[.95,2.15,0,1.55,1],truck:[1.15,3.3,0,3.2,1],bus:[1.25,4.5,0,3.15,1],cone:[.3,.3,0,.8,0],snowman:[.55,.55,0,2,0],pile:[2.4,2,0,1.9,3],ice:[1.1,.8,0,2.2,1],barrier:[1,.25,0,.85,0]};
const CC=[[.80,.13,.11],[.92,.93,.94],[.16,.30,.52],[.55,.58,.62],[.13,.15,.18],[.88,.62,.12]];
/* 拾い物: k='stack'は巨大化、'lost'は落とし物 */
const PICK=[];
{const L=[-6.4,-2.2,2.2,6.4],put=(k,s,x,o={})=>OBS.push({k,s,x,d:KD[k],c:CC[floor(rnd()*6)],yaw:k==='car'||k==='truck'?rr(-.09,.09):0,...o});seed=88;
 let open=1;const row=(s,n,ks)=>{if(RAMPS.some(r=>s>r.s-34&&s<r.s+60))return;open=clamp(open+(rnd()<.5?-1:1),0,3);const id=[0,1,2,3].filter(i=>i!==open).map(i=>[rnd(),i]).sort((a,b)=>a[0]-b[0]).slice(0,n);for(const[,i]of id)put(ks[floor(rnd()*ks.length)],s+rr(-5,5),L[i])};
 for(let s=230;s<890;s+=60)row(s,s<420?1:2,s<420?['cone','snowman']:['cone','snowman','barrier','car']);
 for(let s=950;s<2000;s+=66)row(s,2,['car','car','truck','barrier','cone']);
 for(let s=2050;s<3330;s+=74)row(s,s>2600?3:2,['car','truck','bus','car']);
 for(let s=3960;s<4640;s+=76)row(s,s>4200?3:2,['car','bus','truck','ice']);
 put('truck',1420,44,{cross:-14,yaw:PI/2});put('bus',2320,-46,{cross:15,yaw:-PI/2});put('car',4090,-40,{cross:15,yaw:-PI/2,c:CC[0]});
 put('pile',1880,-5);put('pile',2680,5.5);put('pile',4460,-5.5);put('snowman',4700,3);put('cone',4740,-1);put('barrier',4760,6);
 for(const[s,x]of[[1240,2],[2520,-2],[4130,-2]])PICK.push({k:'stack',s,x,h:0});
 for(const[s,x,h]of[[520,-5],[1000,5],[1590,-5],[2130,5],[2980,1],[3440,0,14],[3560,-2,10],[3660,3,16],[3760,-3,8],[4340,5]])PICK.push({k:'lost',s,x,h:h||0})}
