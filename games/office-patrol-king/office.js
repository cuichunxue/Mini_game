'use strict';
// ===== 絵（表情・画面・ポスター）を1枚のテクスチャに描く =====
const F={open:0,blink:1,sleep:2,deep:3,paint:4,talk:5,yawn:6,shock:7,wet:8,angry:9,laugh:10,pre:11,sneeze:12,done:13,fake:14,zap:15};
const C={sheet:16,mail:17,code:18,chart:19,slide:20,saver:21,slide2:22,video:23,Z:24,bang:25,ang:26,drop:27,note:28,star:29,paper:30,glow:31,ring:32,clock:33,p1:34,p2:35,p3:36,wb:37,file:38,cal:39,puff:40,ban:41,band:42,news:43,line:44,books:45};
const atlasCv=document.createElement('canvas');atlasCv.width=atlasCv.height=2048;
function drawAtlas(){const c=atlasCv.getContext('2d');c.clearRect(0,0,2048,2048);const FT='"Dela Gothic One","Hiragino Kaku Gothic StdN","Noto Sans CJK JP",sans-serif',FB='800 {}px "M PLUS 1p","Hiragino Sans","Noto Sans CJK JP",sans-serif';
 const cell=(i,f,ax=1)=>{c.save();c.translate(i%8*256,(i>>3)*256);c.beginPath();c.rect(0,0,256,256);c.clip();if(ax>1)c.scale(1/ax,1);else if(ax<1)c.scale(1,ax);c.lineCap=c.lineJoin='round';f();c.restore()};
 const L=(w,col,...p)=>{c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=4)c.quadraticCurveTo(p[i],p[i+1],p[i+2],p[i+3]);c.stroke()};
 const O=(x,y,rx,ry,f,s,w=5)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke()}};
 const K='#2a1a16',two=f=>{for(const s of[-1,1]){c.save();c.translate(128,0);c.scale(s,1);f(s);c.restore()}};
 const brow=(a,b,y=88)=>two(()=>L(9,K,24,y+a,46,y-8,70,y+b));
 const eye=(rx,ry,px=0,py=0,pr=9,y=122)=>two(s=>{O(46,y,rx,ry,'#fff',K,5);O(46+px*s,y+py,pr,pr*1.15,K);O(43+px*s,y+py-4,3,3,'#fff')});
 const lid=(y=126,d=12)=>two(()=>{L(8,K,24,y-4,46,y+d,68,y-4);L(4,K,30,y+4,28,y+9,26,y+12);L(4,K,62,y+4,64,y+9,66,y+12)});
 const mouth=(w,h,y=196,t=1)=>{O(128,y,w,h,'#7a1f22',K,5);if(t){c.fillStyle='#fff';c.fillRect(128-w*.6,y-h*.86,w*1.2,Math.min(9,h*.4))}O(128,y+h*.55,w*.55,h*.32,'#e8736f')};
 const drool=()=>{c.fillStyle='#bfe6ffdd';c.strokeStyle='#5aa9dc';c.lineWidth=3;c.beginPath();c.moveTo(146,202);c.quadraticCurveTo(162,214,158,240);c.quadraticCurveTo(150,254,143,240);c.quadraticCurveTo(145,216,138,206);c.fill();c.stroke()};
 cell(0,()=>{brow(0,0);eye(17,15);L(6,K,108,196,128,204,148,196)});
 cell(1,()=>{brow(0,0);two(()=>L(7,K,28,124,46,130,64,124));L(6,K,108,196,128,204,148,196)});
 cell(2,()=>{brow(-3,4,84);lid();O(128,198,9,7,'#7a1f22',K,4);drool()});
 cell(3,()=>{brow(-6,6,82);lid(126,15);mouth(22,24,200,0);drool()});
 cell(4,()=>{brow(0,0);two(s=>{L(5,'#8c5a48',22,140,46,150,70,140);O(46,122,21,17,'#fff','#111',7);O(46+(s<0?7:-9),122+(s<0?-4:3),9,9,'#111');for(let i=0;i<4;i++)L(4,'#111',30+i*10,104-(i%3?3:0),30+i*10,100,29+i*11,95)});L(6,K,108,198,128,200,148,198)});
 cell(5,()=>{brow(-2,-2);eye(17,16);mouth(18,13,198)});
 cell(6,()=>{brow(8,-6,84);two(()=>L(8,K,26,128,46,116,66,128));mouth(26,34,204,0);O(200,140,6,9,'#8fd0ff')});
 cell(7,()=>{brow(-20,-20,80);eye(30,32,0,0,7,118);mouth(28,36,206);two(()=>L(4,'#5a8ad0',92,60,96,80,92,100))});
 cell(8,()=>{brow(-14,6,84);eye(24,20,0,3,7);mouth(26,18,202);c.globalAlpha=.75;for(const[x,y,r]of[[60,70,12],[190,64,14],[128,52,9],[42,150,11],[214,160,13],[90,236,10],[172,238,12],[150,160,7]]){O(x,y,r*.8,r*1.2,'#a8e0ff','#4aa0da',3)}});
 cell(9,()=>{brow(-18,14,94);eye(17,13,-5,2,7,128);c.fillStyle='#fff';c.strokeStyle=K;c.lineWidth=6;c.beginPath();c.roundRect(92,184,72,34,12);c.fill();c.stroke();for(const x of[110,128,146])L(4,K,x,184,x,200,x,218);L(4,K,92,201,128,201,164,201)});
 cell(10,()=>{brow(-6,-6,82);two(()=>L(9,K,24,134,46,104,68,134));mouth(40,30,196);two(()=>O(82,142,9,13,'#8fd0ff','#4aa0da',3))});
 cell(11,()=>{brow(10,-10,84);two(()=>L(8,K,26,120,46,130,66,118));mouth(15,20,200,0);O(128,158,16,9,'#f08a78')});
 cell(12,()=>{brow(12,-12,96);two(()=>{L(8,K,28,114,46,126,64,126);L(8,K,28,138,46,128,64,126)});mouth(36,26,200)});
 cell(13,()=>{brow(-6,-10,84);eye(22,22,0,0,11);c.fillStyle='#fff';c.strokeStyle=K;c.lineWidth=5;c.beginPath();c.moveTo(94,184);c.quadraticCurveTo(128,196,162,184);c.quadraticCurveTo(150,222,128,222);c.quadraticCurveTo(106,222,94,184);c.fill();c.stroke()});
 cell(14,()=>{brow(-10,2,86);two(s=>{O(46,122,20,18,'#fff',K,5);O(46+9*s,120,8,9,K)});L(6,K,106,200,118,192,128,200,138,208,150,198);for(const[x,y]of[[214,90],[40,96],[222,130]])O(x,y,7,11,'#a8e0ff','#4aa0da',3)});
 cell(15,()=>{brow(-14,-4,80);two(()=>{O(46,120,28,28,'#fff',K,5);c.lineWidth=4;c.strokeStyle=K;c.beginPath();for(let a=0;a<15;a+=.3)c.lineTo(46+Math.cos(a)*a*1.6,120+Math.sin(a)*a*1.6);c.stroke()});c.lineWidth=7;c.beginPath();for(let i=0;i<9;i++)c.lineTo(92+i*9,200+(i%2?9:-9));c.stroke()});
 const bg=(a,b=256,h=160)=>{c.fillStyle=a;c.fillRect(0,0,b,h)};const T=(s,x,y,z,col,f=1,al='center')=>{c.font=f?z+'px '+FT:FB.replace('{}',z);c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y)};
 // 画面 256x160 を正方形に
 const scr=(i,f)=>cell(i,()=>{c.scale(1,1.6);f()});
 scr(16,()=>{bg('#fff');c.fillStyle='#157a45';c.fillRect(0,0,256,18);for(let y=0;y<9;y++)for(let x=0;x<6;x++){c.fillStyle=y?x==3&&y%3==0?'#ffd2cc':'#fff':'#dcefe3';c.fillRect(x*43,20+y*16,42,15);c.fillStyle='#5a6672';c.fillRect(x*43+6,25+y*16,14+(x*7+y*11)%20,5)}});
 scr(17,()=>{bg('#fff');c.fillStyle='#4a2250';c.fillRect(0,0,64,160);for(let i=0;i<7;i++){c.fillStyle='#b99bc0';c.fillRect(8,14+i*18,30+i*5%17,6);c.fillStyle=['#f2a33a','#3aa0f2','#e2557a'][i%3];c.fillRect(74,8+i*22,14,14);c.fillStyle='#48505a';c.fillRect(94,10+i*22,60+i*31%80,5);c.fillStyle='#b4bcc6';c.fillRect(94,18+i*22,40+i*47%90,4)}});
 scr(18,()=>{bg('#1c2128');for(let i=0;i<13;i++){let x=10+(i*3%4)*12;for(let j=0;j<3+i%2;j++){const w=16+(i*13+j*29)%36;c.fillStyle=['#7ee0b0','#ff9d7a','#8ab8ff','#e6e6e6'][(i+j)%4];c.fillRect(x,8+i*11.5,w,5);x+=w+7}}});
 scr(19,()=>{bg('#fff');T('売上推移',50,16,15,'#333');[60,72,50,90,40,30,22].forEach((h,i)=>{c.fillStyle=i>3?'#e0402c':'#3a7be0';c.fillRect(20+i*32,140-h,22,h)});L(4,'#f0a020',20,60,100,40,240,120)});
 scr(20,()=>{bg('#f6f7fb');c.fillStyle='#1f55c4';c.fillRect(0,0,256,34);T('第3四半期 進捗報告',128,18,19,'#fff');T('（全128ページ中 7ページ目）',128,52,12,'#555',0);[40,55,48,62].forEach((h,i)=>{c.fillStyle='#8fb2ee';c.fillRect(26+i*28,146-h,18,h)});for(let i=0;i<6;i++){c.fillStyle='#8a92a0';c.fillRect(150,74+i*13,90-i*9%31,5)}});
 scr(21,()=>{bg('#0f3b78');T('12:58',128,66,46,'#fff');T('ロック中',128,108,16,'#bcd4f5',0)});
 scr(22,()=>{bg('#fff');c.fillStyle='#d8341f';c.fillRect(0,0,256,160);T('全社会議',128,50,44,'#fff');T('〜眠くならない組織へ〜',128,96,17,'#ffe08a');T('社長あいさつ',128,130,17,'#fff')});
 scr(23,()=>{bg('#222');O(128,84,44,38,'#e8a050');two(()=>{c.fillStyle='#e8a050';c.beginPath();c.moveTo(14,56);c.lineTo(40,34);c.lineTo(42,70);c.fill();O(16,82,6,8,'#111')});L(4,'#111',116,98,128,106,140,98);c.fillStyle='#e02020';c.fillRect(0,150,90,5)});
 cell(24,()=>{c.lineWidth=26;c.strokeStyle='#1d3fae';c.lineJoin='round';c.font='190px '+FT;c.textAlign='center';c.textBaseline='middle';c.strokeText('Z',128,136);T('Z',128,136,190,'#fff')});
 cell(25,()=>{c.lineWidth=26;c.strokeStyle='#c81a10';c.font='200px '+FT;c.textAlign='center';c.textBaseline='middle';c.strokeText('!',128,136);T('!',128,136,200,'#ffe23a')});
 cell(26,()=>{for(let i=0;i<4;i++){c.save();c.translate(128,128);c.rotate(i*Math.PI/2);L(24,'#d81e10',22,100,24,24,100,22);c.restore()}});
 cell(27,()=>{c.fillStyle='#8fd6ff';c.strokeStyle='#fff';c.lineWidth=10;c.beginPath();c.moveTo(128,20);c.bezierCurveTo(230,150,200,236,128,236);c.bezierCurveTo(56,236,26,150,128,20);c.fill();c.stroke();O(100,170,14,22,'#fff')});
 cell(28,()=>{T('♪',128,132,210,'#ff4f8a')});
 cell(29,()=>{c.fillStyle='#fff';c.beginPath();for(let i=0;i<10;i++){const r=i%2?46:116,a=i*.6283-1.57;c.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r)}c.fill()});
 cell(30,()=>{c.fillStyle='#fff';c.fillRect(46,20,164,216);for(let i=0;i<9;i++){c.fillStyle=i?'#a8b0ba':'#333';c.fillRect(62,38+i*21,i?90+i*37%40:70,8)}});
 const rg=(i,a)=>cell(i,()=>{const g=c.createRadialGradient(128,128,0,128,128,122);a.forEach(([t,x])=>g.addColorStop(t,`rgba(255,255,255,${x})`));c.fillStyle=g;c.fillRect(0,0,256,256)});
 rg(31,[[0,1],[.15,.75],[.45,.2],[1,0]]);rg(32,[[0,0],[.72,0],[.9,1],[1,0]]);rg(40,[[0,.95],[.55,.7],[1,0]]);
 cell(33,()=>{O(128,128,118,118,'#fff','#222',14);for(let i=0;i<12;i++){const a=i*.5236;L(i%3?6:13,'#222',128+Math.cos(a)*84,128+Math.sin(a)*84,128+Math.cos(a)*90,128+Math.sin(a)*90,128+Math.cos(a)*98,128+Math.sin(a)*98)}L(13,'#222',128,128,146,96,160,72);L(8,'#222',128,128,90,110,54,94);O(128,128,11,11,'#d8341f')});
 const pos=(i,b,f)=>cell(i,()=>{c.scale(1,256/360);bg(b,256,360);f()});
 pos(34,'#ffd400',()=>{T('居眠り',128,70,64,'#111');T('厳禁',128,150,86,'#d8341f');lidP();T('見ています',128,322,30,'#111')});
 function lidP(){c.save();c.translate(0,120);two(()=>{O(50,122,36,24,'#fff','#111',8);O(50,122,13,15,'#111')});c.restore()}
 pos(35,'#1f55c4',()=>{T('報',128,80,96,'#fff');T('連',128,180,96,'#fff');T('相',128,280,96,'#ffd400')});
 pos(36,'#fff',()=>{bg('#e8583a',256,110);T('働き方改革',128,56,42,'#fff');T('まずは',128,170,40,'#222');T('起きよう',128,230,52,'#e8583a');T('総務部',200,330,22,'#555',0)});
 cell(37,()=>{c.scale(.5,1);bg('#fbfcfd',512,256);T('今月の目標',90,34,30,'#1f55c4',0);T('起きる',150,104,62,'#d8341f');L(5,'#222',270,210,300,80,480,60);L(5,'#222',270,210,400,214,490,212);T('眠気',452,40,22,'#222',0);T('13時',330,236,20,'#222',0);for(let i=0;i<4;i++){c.fillStyle='#8a94a0';c.fillRect(30,160+i*20,150-i*22,6)}});
 cell(38,()=>{c.scale(1,.86);bg('#f0b429',256,300);c.fillStyle='#fff';c.fillRect(34,40,188,120);T('重要',128,78,46,'#d8341f');T('仕事中の資料',128,130,25,'#222',0);for(let i=0;i<3;i++){c.fillStyle='#c08a10';c.fillRect(40,200+i*26,176,6)}});
 cell(39,()=>{bg('#fff',256,256);c.fillStyle='#d8341f';c.fillRect(0,0,256,60);T('12月',128,32,40,'#fff');for(let y=0;y<5;y++)for(let x=0;x<7;x++)T(y*7+x+1>31?'':y*7+x+1,24+x*35,86+y*36,20,x?x==6?'#1f55c4':'#333':'#d8341f',0)});
 cell(41,()=>{c.scale(.25,1);bg('#d8341f',1024,256);T('第58回 全社会議',512,136,118,'#fff')});
 cell(42,()=>{c.scale(.25,1);bg('#fff',1024,256);O(512,128,92,92,'#d8341f');T('起',330,132,150,'#d8341f');T('床',694,132,150,'#d8341f')});
 cell(43,()=>{c.scale(1,.8);bg('#ecebe4',256,320);T('経済新報',128,36,42,'#222');for(let i=0;i<10;i++)for(let j=0;j<3;j++){c.fillStyle='#8a8a84';c.fillRect(16+j*78,80+i*22,64,7)}c.fillStyle='#777';c.fillRect(94,80,68,72)});
 cell(44,()=>{const g=c.createLinearGradient(0,0,256,0);[[0,0],[.35,.2],[.5,1],[.65,.2],[1,0]].forEach(([t,x])=>g.addColorStop(t,`rgba(255,255,255,${x})`));c.fillStyle=g;c.fillRect(0,0,256,256)});
 cell(45,()=>{bg('#5a6068',256,256);let x=6;for(let i=0;x<246;i++){const w=16+i*7%13;c.fillStyle=['#d8341f','#1f55c4','#f0b429','#2a8a7a','#e8e4da','#7a4a9a','#333'][i*3%7];c.fillRect(x,18+i*5%11,w-2,232);c.fillStyle='#fff';c.fillRect(x+3,60,w-8,46);x+=w}});
}

// ===== 部品の形 =====
const g={};
function buildGeo(){
 const N=(f,max,ns)=>{const m=new Mesh();f(m);return R.geo(m,max,ns)};
 g.shell=N(m=>m.quad([0,0,0],[0,0,0],[0,0,0],[0,0,0],[0,1,0],[1,1,1],0),1,true);
 g.cube=N(m=>m.box(-.5,-.5,-.5,.5,.5,.5,[1,1,1],12,.02),900);
 g.gcube=N(m=>m.box(-.5,-.5,-.5,.5,.5,.5,[1,1,1],14,.03),500);
 g.lamp=N(m=>m.box(-.5,-.5,-.5,.5,.5,.5,[1,1,1],13,.02),60,true);
 g.wood=N(m=>m.box(-.5,-.5,-.5,.5,.5,.5,[.62,.42,.25],1,.01),260);
 g.sph=N(m=>m.ell(0,0,0,1,1,1,[1,1,1],12,12),1400);
 g.gsph=N(m=>m.ell(0,0,0,1,1,1,[1,1,1],13,10),200,true);
 g.scr=N(m=>m.quad([-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0],[0,0,1],[1,1,1],21),260,true);
 g.card=N(m=>m.quad([-.5,-.5,0],[.5,-.5,0],[.5,.5,0],[-.5,.5,0],[0,0,1],[1,1,1],22),400);
 g.beam=N(m=>m.limb([0,0,0],[0,0,1],1,[1,1,1],13,1,8),80,true);
 // 机
 g.desk=N(m=>{m.box(-.6,.69,-.35,.6,.72,.35,'#e9e2d4',0);for(const x of[-.57,.57])m.box(x-.02,0,-.32,x+.02,.69,.32,'#b9bdc2',0);m.box(.25,.12,-.28,.53,.66,.3,'#d5d9de',0);for(const y of[.3,.48])m.box(.3,y,-.295,.48,y+.015,-.28,'#7a8088',0)},130);
 g.mon=N(m=>{m.box(-.27,-.17,-.02,.27,.17,.015,'#23262b',6);m.box(-.03,-.3,-.03,.03,-.1,0,'#3a3e45',6);m.box(-.11,-.31,-.09,.11,-.295,.07,'#3a3e45',6)},130);
 g.lap=N(m=>{m.box(-.17,0,-.12,.17,.014,.12,'#c4c8ce',6)},160);
 g.key=N(m=>{m.box(-.2,0,-.065,.2,.018,.065,'#2e3238',0);for(let j=0;j<4;j++)m.box(-.185,.018,-.052+j*.028,.185,.024,-.032+j*.028,'#e6e8ea',0,.002)},130);
 g.cup=N(m=>{m.lathe(0,0,0,[[.034,0],[.04,.09]],[1,1,1],12,10,false);m.lathe(0,.07,0,[[.0,0],[.037,.001]],'#4a2a18',6,10,false);m.limb([.04,.02,0],[.06,.05,0],.008,[1,1,1],12);m.limb([.06,.05,0],[.04,.075,0],.008,[1,1,1],12)},160);
 g.chair=N(m=>{m.box(-.23,.42,-.22,.23,.49,.22,[1,1,1],12,.03);m.box(-.21,.55,-.29,.21,1.0,-.23,[1,1,1],12,.03);m.limb([0,.1,0],[0,.42,0],.03,'#3a3d42',6);m.limb([0,.5,-.25],[0,.6,-.27],.03,'#3a3d42',6);for(let i=0;i<5;i++){const a=i*1.2566;m.limb([0,.1,0],[Math.sin(a)*.25,.05,Math.cos(a)*.25],.02,'#3a3d42',6,.014,5);m.ell(Math.sin(a)*.25,.03,Math.cos(a)*.25,.03,.03,.03,'#222',0,6)}},130);
 g.boss=N(m=>{m.box(-.29,.4,-.26,.29,.5,.26,'#2b1b17',6,.05);m.box(-.29,.5,-.36,.29,1.42,-.25,'#2b1b17',6,.06);for(const x of[-.33,.33]){m.box(x-.04,.66,-.2,x+.04,.72,.18,'#2b1b17',6,.02);m.box(x-.02,.45,-.05,x+.02,.68,0,'#c9a24a',6)}m.limb([0,.08,0],[0,.4,0],.04,'#c9a24a',6);for(let i=0;i<5;i++){const a=i*1.2566;m.limb([0,.08,0],[Math.sin(a)*.3,.05,Math.cos(a)*.3],.026,'#c9a24a',6,.018,5)}},8);
 g.seat=N(m=>{m.box(-.23,.4,-.2,.23,.47,.22,[1,1,1],12,.03);m.box(-.23,.5,-.27,.23,.95,-.21,[1,1,1],12,.03);for(const x of[-.2,.2])for(const z of[-.16,.18])m.limb([x,0,z],[x,.42,z],.014,'#c8ccd0',6);for(const x of[-.2,.2])m.limb([x,.42,-.2],[x,.6,-.24],.014,'#c8ccd0',6)},130);
 // 人
 g.torso=N(m=>{const pr=[[.13,-.02],[.155,.04],[.15,.2],[.165,.34],[.15,.44],[.09,.5],[.055,.52]];const b=new Mesh();b.lathe(0,0,0,pr,[1,1,1],12,14);for(let i=0;i<b.v.length;i+=10){b.v[i+2]*=.72;}m.v=b.v;
  m.plate([[.3,.0],[.5,.055],[.51,.0],[.5,-.055]],2,.108,.006,'#ffffff',0)},130);
 g.shirt=N(m=>{m.v=[];const z=y=>.119-(y-.3)*(y-.3)*.9;const A=(y,x)=>[x,y,(y>.46?.085:z(y))+.004];m.quad(A(.24,0),A(.36,.045),A(.49,.055),A(.49,0),[0,0,1],hex('#ffffff'),0);m.quad(A(.24,0),A(.36,-.045),A(.49,-.055),A(.49,0),[0,0,1],hex('#ffffff'),0);const B=(y,x)=>{const p=A(y,x);p[2]+=.006;return p};m.quad(B(.26,0),B(.3,.024),B(.46,.013),B(.46,-.013),[0,0,1],[1,1,1],12);m.quad(B(.26,0),B(.3,-.024),B(.46,-.013),B(.46,0),[0,0,1],[1,1,1],12)},130);
 g.head=N(m=>{m.ell(0,0,0,.125,.15,.13,[1,1,1],20,18);m.ell(0,-.012,.128,.018,.022,.02,[1.0,1,1],12,8);for(const x of[-1,1])m.ell(x*.125,-.01,-.005,.02,.034,.026,[1,1,1],12,8);m.limb([0,-.21,-.01],[0,-.1,-.01],.05,[1,1,1],12,.05,8)},130);
 const H=(f)=>N(m=>{f(m)},130);
 const cap=(m,s=1,cut=.5,z=-.012)=>m.ell(0,.012,z,.134*s,.152*s,.137*s,[1,1,1],12,14,cut);
 g.h0=H(m=>{cap(m,1,.42);m.ell(0,-.0,-.045,.13,.12,.105,[1,1,1],12,12);m.ell(-.03,.108,.05,.1,.04,.09,[1,1,1],12,12);m.ell(.07,.1,.03,.055,.03,.08,[1,1,1],12,10)});
 g.h1=H(m=>{cap(m,1.03,.4);m.ell(0,-.0,-.045,.132,.125,.108,[1,1,1],12,12);m.ell(.03,.12,.045,.1,.042,.095,[1,1,1],12,12);m.ell(-.075,.095,.035,.045,.035,.08,[1,1,1],12,10)});
 g.h2=H(m=>{cap(m,1.08,.42);m.ell(0,-.03,-.062,.14,.16,.09,[1,1,1],12,14);for(const x of[-1,1])m.ell(x*.125,-.04,.03,.028,.12,.05,[1,1,1],12,10);m.ell(0,.105,.052,.112,.042,.092,[1,1,1],12,14)});
 g.h3=H(m=>{cap(m,1.04,.44);m.ell(0,-.0,-.045,.132,.13,.11,[1,1,1],12,12);m.ell(0,.13,-.1,.06,.06,.06,[1,1,1],12,10);m.ell(0,.1,.06,.11,.045,.07,[1,1,1],12,12)});
 g.h4=H(m=>{for(let i=0;i<6;i++)m.limb([-.115,.06,-.05+i*.02],[.1,.1+.02*Math.sin(i),-.02+i*.018],.006,[1,1,1],12,.005,5);for(const x of[-1,1])m.ell(x*.112,.0,-.03,.026,.06,.085,[1,1,1],12,10);m.ell(0,-.02,-.085,.11,.075,.055,[1,1,1],12,12)});
 g.h5=H(m=>{cap(m,1.07,.42);m.ell(0,-.12,-.07,.13,.25,.085,[1,1,1],12,14);for(const x of[-1,1])m.ell(x*.128,-.1,.0,.026,.2,.05,[1,1,1],12,10);m.ell(.05,.1,.075,.075,.045,.06,[1,1,1],12,10)});
 g.spk=H(m=>{for(let i=0;i<26;i++){const a=i*2.4,y=.15+.85*(i/26),r=Math.sqrt(1-y*y);const d=[Math.cos(a)*r,y,Math.sin(a)*r];m.limb([d[0]*.1,.02+d[1]*.11,d[2]*.1],[d[0]*.17,.02+d[1]*.34,d[2]*.17],.03,[1,1,1],12,.002,5)}m.ell(0,.02,-.02,.13,.145,.125,[1,1,1],12,10,.5)});
 g.glass=H(m=>{for(const x of[-1,1]){m.torus(x*.046,.006,.133,.032,.004,'#1a1a1a',6,14,5);m.limb([x*.078,.01,.125],[x*.127,.01,0],.004,'#1a1a1a',6)}m.limb([-.014,.01,.14],[.014,.01,.14],.004,'#1a1a1a',6)});
 g.band=H(m=>{m.lathe(0,.06,-.004,[[.133,0],[.131,.03]],'#ffffff',0,20,false);m.lathe(0,.088,-.004,[[.132,0],[.131,.008]],'#d8341f',0,20,false);m.lathe(0,.055,-.004,[[.134,0],[.134,.008]],'#d8341f',0,20,false);m.limb([0,.075,-.135],[.05,.02,-.18],.012,'#ffffff',0);m.limb([0,.075,-.135],[-.04,.0,-.17],.012,'#ffffff',0);m.ell(0,.076,.136,.016,.016,.006,'#d8341f',0,10)});
 g.limb=N(m=>m.limb([0,0,0],[0,0,1],1,[1,1,1],12,.86,8),560);
 g.legs=N(m=>{for(const x of[-.085,.085]){m.limb([x,.0,0],[x,.0,.36],.075,[1,1,1],12,.062,8);m.ell(x,0,.37,.063,.063,.063,[1,1,1],12,8);m.limb([x,0,.37],[x,-.4,.34],.055,[1,1,1],12,.04,8);m.ell(x,-.44,.4,.045,.035,.1,'#1b1b1e',6,8)}m.ell(0,0,.0,.15,.09,.12,[1,1,1],12,10)},130);
 // 巡回ヘリ（機首が+z）
 g.jet=N(m=>{const w='#f7f7f2',y='#ffd400',d='#e02a1a',k='#20242b';m.loft([[.125,.006,.006,-.008],[.11,.034,.03,-.006],[.07,.054,.05,0],[.01,.062,.06,.004],[-.05,.05,.052,.008],[-.09,.028,.03,.014],[-.13,.014,.016,.018],[-.27,.008,.009,.026]],(j,i)=>j>=5?w:i>=8&&i<=12?w:j<2?w:y,6,16);
  m.ell(0,.016,.062,.047,.042,.06,'#2b7fb8',6,16);m.ell(-.014,.04,.075,.012,.008,.02,'#d6f1ff',6,8);
  m.box(-.02,.05,-.05,.02,.074,.03,k,6,.008);m.limb([0,.07,-.005],[0,.098,-.005],.006,k,6);
  m.plate([[.02,-.24],[.02,-.285],[.1,-.31],[.1,-.28]],0,0,.004,d,6);m.box(-.06,.022,-.265,.06,.028,-.235,d,6,.002);
  for(const s of[-1,1]){m.limb([s*.05,-.088,-.09],[s*.05,-.088,.09],.005,k,6);m.limb([s*.05,-.088,.09],[s*.05,-.074,.112],.005,k,6);for(const z of[-.045,.05])m.limb([s*.03,-.04,z],[s*.05,-.088,z],.004,k,6)}
  m.ell(0,-.052,.045,.02,.016,.022,k,6,10)},2);
 g.rotor=N(m=>{for(let i=0;i<1;i++){const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a);m.box(-.19,-.002,-.009,.19,.002,.009,'#4a4f58',6,.001);for(const q of[-1,1])m.ell(q*c*.18,0,q*s*.18,.013,.004,.011,'#ffd400',6,6)}m.ell(0,0,0,.016,.011,.016,'#2a2e35',6,8)},6);
}

// ===== オフィスの組み立て =====
let COL=[],SEATS=[];const RM=[14,3,10];
const mt=(x,y,z,ry=0,sx=1,sy=sx,sz=sx)=>{const c=Math.cos(ry),s=Math.sin(ry);return new Float32Array([c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1])};
const loc=(x,z,d,p)=>{const c=Math.cos(d),s=Math.sin(d);return[x+c*p[0]+s*p[2],p[1],z-s*p[0]+c*p[2]]};
const col=(x,z,d,a,b,nm)=>{const p=loc(x,z,d,a),q=loc(x,z,d,b);COL.push([Math.min(p[0],q[0]),Math.min(a[1],b[1]),Math.min(p[2],q[2]),Math.max(p[0],q[0]),Math.max(a[1],b[1]),Math.max(p[2],q[2])])};
const pick=a=>a[Math.random()*a.length|0],shuf=a=>{for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const CH=['#2d6fd2','#2d6fd2','#e0572e','#3a4048'].map(hex),CUP=['#ffffff','#d8341f','#1f55c4','#f0b429','#2aa59a'].map(hex);
function cbox(G,x,z,d,p,s,c,solid=1){const q=loc(x,z,d,p);R.put(G,mt(q[0],q[1],q[2],d,...s),c);if(solid)col(x,z,d,[p[0]-s[0]/2,p[1]-s[1]/2,p[2]-s[2]/2],[p[0]+s[0]/2,p[1]+s[1]/2,p[2]+s[2]/2])}
function card(x,y,z,d,w,h,cell,G=g.card){R.put(G,mt(x,y,z,d,w,h,1),WHT,cell)}
function deskSeat(x,z,d,o={}){ // x,z=椅子の位置
 const p=loc(x,z,d,[0,0,.68]);R.put(g.desk,mt(p[0],0,p[2],d));col(x,z,d,[-.6,.67,.33],[.6,.73,1.03]);
 const m=loc(x,z,d,[0,1.03,.86]);R.put(g.mon,mt(m[0],1.03,m[2],d+Math.PI));col(x,z,d,[-.27,.86,.83],[.27,1.2,.89]);const f=loc(x,z,d,[0,1.035,.84]);R.put(g.scr,mt(f[0],1.035,f[2],d+Math.PI,.5,.3,1),WHT,pick([16,16,17,18,19,o.lunch?23:17]));
 const k=loc(x,z,d,[0,0,.5]);R.put(g.key,mt(k[0],.722,k[2],d));
 const c=loc(x,z,d,[.42,0,.55]);if(rnd()<.6)R.put(g.cup,mt(c[0],.722,c[2],rnd(6)),pick(CUP));
 if(rnd()<.65){let y=.72;for(let i=0;i<1+rnd(4);i++){const h=rnd(.02,.05);cbox(g.cube,x,z,d,[-.45,y+h/2,.8],[.22,h,.3],hex(pick(['#fff','#f0ede4','#d8341f','#1f55c4','#f0b429'])),0);y+=h}}
 if(rnd()<.3){cbox(g.cube,x,z,d,[.45,.8,.88],[.012,.16,.2],hex('#8a9098'),0)}
 if(o.lunch&&rnd()<.6){cbox(g.gcube,x,z,d,[-.33,.745,.5],[.2,.05,.14],hex('#b3202a'),0);cbox(g.cube,x,z,d,[-.33,.771,.5],[.18,.006,.12],hex('#f7f4ea'),0)}
 SEATS.push({x,y:0,z,d,desk:1,ch:pick(CH)})}
function bossSeat(x,z,d){const p=loc(x,z,d,[0,.36,.75]);R.put(g.wood,mt(p[0],.36,p[2],d,1.7,.72,.75));col(x,z,d,[-.85,0,.38],[.85,.73,1.12]);const l=loc(x,z,d,[.5,0,.6]);R.put(g.lap,mt(l[0],.722,l[2],d));const n=loc(x,z,d,[0,.79,1.0]);cbox(g.gcube,x,z,d,[0,.78,1.02],[.4,.1,.05],hex('#c9a24a'),0);cbox(g.cube,x,z,d,[-.55,.86,.8],[.26,.28,.3],hex('#fff'));SEATS.push({x,y:0,z,d,desk:1,big:1})}
function plant(x,z,s=1){R.put(g.cube,mt(x,.18*s,z,0,.32*s,.36*s,.32*s),hex('#f4f2ec'));for(let i=0;i<14;i++){const a=i*2.4,h=.5+(i%5)*.17,r=.12+.1*(i%3);R.put(g.sph,mt(x+Math.cos(a)*r*s,h*s,z+Math.sin(a)*r*s,-a,.16*s,.035*s,.08*s),hex(['#2f8a3c','#3fa54a','#256e34'][i%3]))}R.put(g.cube,mt(x,.55*s,z,0,.03,.5*s,.03),hex('#6a4a2a'));COL.push([x-.18*s,0,z-.18*s,x+.18*s,1.1*s,z+.18*s])}
function shelf(x,z,d,n=1){for(let i=0;i<n;i++){const ox=i*.95;cbox(g.cube,x,z,d,[ox,.95,0],[.92,1.9,.36],hex('#c6cbd1'));for(let k=0;k<4;k++){const q=loc(x,z,d,[ox,.3+k*.43,.186]);R.put(g.card,mt(q[0],q[1],q[2],d,.84,.36,1),WHT,45)}}}
function shell(lv){const[w,h,d]=RM,X=w/2,Z=d/2,m=new Mesh();m.solid=false;const wc=hex(lv.wall||'#f1ece2'),q=(a,b,c,e,n,cl,mm)=>m.quad(a,b,c,e,n,cl,mm);
 q([-X,0,-Z],[X,0,-Z],[X,0,Z],[-X,0,Z],[0,1,0],hex(lv.floor||'#7189a8'),3);q([-X,h,-Z],[X,h,-Z],[X,h,Z],[-X,h,Z],[0,-1,0],hex('#eceae6'),8);
 q([-X,0,Z],[X,0,Z],[X,h,Z],[-X,h,Z],[0,0,-1],wc,4);q([-X,0,-Z],[-X,0,Z],[-X,h,Z],[-X,h,-Z],[1,0,0],wc,4);q([X,0,-Z],[X,0,Z],[X,h,Z],[X,h,-Z],[-1,0,0],wc,4);
 if(lv.win){const y0=.9,y1=h-.35;q([-X,0,-Z],[X,0,-Z],[X,y0,-Z],[-X,y0,-Z],[0,0,1],wc,4);q([-X,y1,-Z],[X,y1,-Z],[X,h,-Z],[-X,h,-Z],[0,0,1],wc,4);q([-X,y0,-Z],[X,y0,-Z],[X,y1,-Z],[-X,y1,-Z],[0,0,1],wc,10);
  for(let i=0;i<=w/2;i++){const x=-X+i*2;m.box(x-.05,y0,-Z,x+.05,y1,-Z+.07,'#e6e7e8',6)}m.box(-X,y0-.05,-Z,X,y0,-Z+.16,'#dddfe0',6)}
 else q([-X,0,-Z],[X,0,-Z],[X,h,-Z],[-X,h,-Z],[0,0,1],wc,4);
 R.remesh(g.shell,m);R.put(g.shell,m4.id())}
function deco(lv){const[w,h,d]=RM,X=w/2,Z=d/2;shelf(-X+.8,Z-.2,Math.PI,1);shelf(-X+2.7,Z-.2,Math.PI,2);card(-X+.02,1.65,Z-2,Math.PI/2,.7,.98,34);card(-X+.02,1.65,Z-3.1,Math.PI/2,.7,.98,36);card(X-.02,1.65,-Z+2,-Math.PI/2,.7,.98,35);card(X-.02,2.3,0,-Math.PI/2,.5,.5,33);card(X-.02,1.5,1.4,-Math.PI/2,.5,.5,39);card(1.5,1.55,Z-.02,Math.PI,2.4,1.1,37);
 cbox(g.cube,X-.45,Z-1.1,-Math.PI/2,[0,.5,0],[.7,1,.6],hex('#e8eaec'));cbox(g.gcube,X-.45,Z-1.1,-Math.PI/2,[0,1.04,0],[.66,.08,.56],hex('#3a3f46'),0);cbox(g.lamp,X-.45,Z-1.1,-Math.PI/2,[.2,1.09,.2],[.12,.02,.06],hex('#38e08a'),0);
 plant(X-.5,-Z+.6,1.25);plant(-X+.5,-Z+.6,1.1);cbox(g.wood,3.6,Z-.03,Math.PI,[0,1.05,0],[.95,2.1,.05],WHT,0);R.put(g.gsph,mt(3.2,1,Z-.09,0,.03),hex('#c9a24a'))}
function island(cx,cz,n,o){for(let i=0;i<n;i++){const x=cx+(i-(n-1)/2)*1.22;deskSeat(x,cz-1.04,0,o);deskSeat(x,cz+1.04,Math.PI,o)}}
const KEYL={day:{uKey:[1.25,1.18,1.05],uUp:[.78,.8,.84],uDn:[.42,.4,.38],uWin:0,uPan:1},noon:{uKey:[1.5,1.25,.9],uUp:[.8,.76,.7],uDn:[.46,.38,.32],uWin:0,uPan:.75},dim:{uKey:[.62,.6,.66],uUp:[.5,.5,.6],uDn:[.3,.28,.34],uWin:2,uPan:.35},night:{uKey:[.85,.86,.95],uUp:[.5,.53,.68],uDn:[.26,.27,.36],uWin:2,uPan:.5},hall:{uKey:[1.1,.98,.85],uUp:[.62,.58,.6],uDn:[.38,.32,.32],uWin:2,uPan:.8}};
const LV=[
 {nm:'一般事務所',st:1,room:[14.5,4,9.5],lt:'day',win:1,note:'まずは基本。目を閉じている人だけを撃つ。',late:2,chain:2,mix:{deep:3,back:1,nod:2,hide:1},bosses:1,start:[6.2,1.7,3.6,-2.3],
  build(){for(const x of[-3.4,3.3])island(x,-.8,5);bossSeat(0,3.2,Math.PI)},build2(){}},
 {nm:'昼食後のオフィス',st:2,room:[16,4,11],lt:'noon',win:1,note:'13時、いちばん危険な時間。机の下にもいる。',late:4,inf:2,path:[[7.2,-4.4],[-7.2,-4.4]],chain:2,mix:{deep:5,back:3,nod:4,hide:2,fake:2,floor:2},bosses:1,start:[6.8,1.7,4.2,-2.3],
  build(){const o={lunch:1};island(-4.2,-1.2,5,o);island(3.9,-1.2,5,o);island(-3.6,2.9,3,o);bossSeat(1.6,3.9,Math.PI)}},
 {nm:'退屈な会議室',st:3,room:[13,4.2,11],lt:'dim',wall:'#d9d6e2',floor:'#5c5a78',note:'暗い部屋。まぶたに目を描いている社員に注意。',late:3,inf:3,path:[[5.3,4.3],[5.3,-4.2]],chain:3,mix:{deep:2,back:2,nod:4,hide:3,fake:3,paint:4},bosses:1,start:[0,1.9,4.6,Math.PI],
  build(){const Z=-RM[2]/2;card(0,1.85,Z+.03,0,3.6,2.1,20,g.scr);cbox(g.cube,0,Z+.02,0,[0,1.85,-.01],[3.72,2.22,.02],hex('#222'),0);
   for(const s of[-1,1]){for(let i=0;i<3;i++){R.put(g.wood,mt(s*2.2,.7,-1.6+i*1.9,Math.PI/2,1.88,.05,.8))}col(s*2.2,.3,0,[-.4,.67,-2.85],[.4,.73,2.85]);for(const z of[-2.3,-.4,1.5,2.9])cbox(g.cube,s*2.2,z,0,[0,.34,0],[.1,.68,.1],hex('#555b66'),0)}
   R.put(g.wood,mt(0,.7,3.0,0,3.6,.05,.8));col(0,3.0,0,[-1.8,.67,-.4],[1.8,.73,.4]);
   for(let i=0;i<6;i++)for(const s of[-1,1])for(const e of[-1,1]){const d=e>0?-Math.PI/2:Math.PI/2;if(i==5&&e*s<0)continue;SEATS.push({x:s*2.2+e*.82,y:0,z:-2.2+i*.98,d,desk:1,ch:CH[3]});const q=loc(s*2.2+e*.82,-2.2+i*.98,d,[0,0,.55]);if((i+e)&1){R.put(g.lap,mt(q[0],.727,q[2],d));const r=loc(s*2.2+e*.82,-2.2+i*.98,d,[0,0,.68]);R.put(g.scr,mt(r[0],.84,r[2],d+Math.PI,.32,.21,1),WHT,pick([16,17,19]));R.put(g.cube,mt(r[0]+Math.sin(d)*.006,.84,r[2]+Math.cos(d)*.006,d,.34,.23,.01),hex('#aeb3ba'))}else{R.put(g.cube,mt(q[0],.732,q[2],d+rnd(-.2,.2),.21,.006,.3),hex('#fff'));}if(rnd()<.6){const u=loc(s*2.2+e*.82,-2.2+i*.98,d,[.3,0,.5]);R.put(g.cup,mt(u[0],.727,u[2],1),pick(CUP))}}
   for(const x of[-.75,.75])SEATS.push({x,y:0,z:3.85,d:Math.PI,desk:1,big:x>0,ch:CH[3]});plant(5.6,-4.6,1.2);plant(-5.6,-4.6,1.2);card(-6.48,1.7,0,Math.PI/2,.7,.98,34);card(6.48,1.9,1,-Math.PI/2,.55,.55,33);SEATS.push({x:-2.6,y:0,z:Z+1.1,d:.5,stand:1})}},
 {nm:'残業中の大規模オフィス',st:4,room:[21,4.2,16],lt:'night',win:1,floor:'#56657f',note:'60人のフロア。いびきレーダーを頼りに飛べ。',late:8,inf:4,path:[[9.6,-7],[-9.6,-7]],chain:3,mix:{deep:8,back:4,nod:7,hide:5,fake:5,paint:3,floor:3},bosses:2,start:[9.4,1.9,6.6,-2.3],
  build(){for(const z of[-4.6,.1])for(const x of[-6.4,0,6.4])island(x,z,4);island(-6.4,4.9,4);bossSeat(1.4,6.3,Math.PI);bossSeat(4.6,6.3,Math.PI)}},
 {nm:'社長参加の全社会議',st:5,room:[13,5.6,16],lt:'hall',wall:'#e9d9c4',floor:'#8a2f38',note:'100人中99人が寝ている。起きている1人を撃つな。',late:0,chain:4,all:1,start:[0,2.5,-3.2,0],bosses:0,
  build(){const Z=-RM[2]/2;for(let j=0;j<9;j++){const y=0;for(let i=0;i<11;i++){const x=(i-5)*.8+(i<3?-.5:i>7?.5:0);SEATS.push({x,y,z:-2.6+j*1.08,d:Math.PI,ch:hex('#b3202a'),hall:1})}}
   cbox(g.wood,0,Z+1.5,0,[0,.2,0],[9,.4,3],WHT);card(0,2.35,Z+.03,0,4.4,2.5,22,g.scr);cbox(g.cube,0,Z+.02,0,[0,2.35,-.01],[4.55,2.65,.02],hex('#222'),0);for(const s of[-1,1])cbox(g.cube,s*4.9,Z+.3,0,[0,2.8,0],[1.6,5.6,.3],hex('#7d1c24'),0);
   R.put(g.card,mt(0,4.35,Z+.35,0,7.4,.6,1),WHT,41);const z=Z+1.3;R.put(g.wood,mt(0,.76,z+.85,0,2,.72,.6));col(0,z+.85,0,[-1,.4,-.3],[1,1.13,.3]);cbox(g.gcube,0,z,0,[0,1.18,1.0],[.6,.12,.05],hex('#c9a24a'),0);SEATS.push({x:0,y:.4,z:z-.02,d:0,big:1,desk:1,pres:1});plant(-3.6,Z+2.3,1.3);plant(3.6,Z+2.3,1.3);card(-6.48,1.8,1,Math.PI/2,.8,1.12,34);card(6.48,1.8,1,-Math.PI/2,.8,1.12,36);card(6.48,2.6,4,-Math.PI/2,.6,.6,33)}}];
function buildLevel(i){const lv=LV[i];RM[0]=lv.room[0];RM[1]=lv.room[1];RM[2]=lv.room[2];for(const G of R.G)G.c=G.s=0;COL=[];SEATS=[];shell(lv);lv.build();if(i==0||i==1||i==3)deco(lv);R.freeze();
 const e=Math.hypot(RM[0],RM[2])/2+.4;R.SM=m4.mul(m4.ortho(e,e,1,40),m4.look(V.mul(R.sun,18),[0,0,0]));return lv}
