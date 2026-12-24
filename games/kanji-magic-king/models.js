// キャラクター・自然・たてもの・ステージ生成
const BIOMES=[
 {n:'はじまりの草原',sun:[-.45,.62,.35],sunC:[2.7,2.35,1.85],skyA:lin(0x2f86dd),skyB:lin(0xc4ecff),gnd:lin(0x5f7a4a),fogC:lin(0xc2e6f5),fog:.0085,wA:lin(0x0b5f9a),wB:lin(0x35c4c4),g1:0x58a048,g2:0x86bd5c,dirt:0xe0bd84,rock:0x9b7d5e,tree:'round',leaf:[0x3f9a3c,0x8fd04c],fl:[0xffffff,0xffd23e,0xff7a9a],pt:'seed'},
 {n:'さくらの里',sun:[-.6,.42,.2],sunC:[2.8,2.0,1.6],skyA:lin(0x6f8fe0),skyB:lin(0xffd9e0),gnd:lin(0x7b6a5a),fogC:lin(0xffdbe0),fog:.0095,wA:lin(0x2a5f9e),wB:lin(0x6cc7cf),g1:0x6fa850,g2:0xa3c46c,dirt:0xe6cba6,rock:0x9a7a6c,tree:'round',leaf:[0xf08aae,0xffd3e2],fl:[0xffc0d6,0xffffff,0xff8fb4],pt:'petal'},
 {n:'南の しま',sun:[.35,.8,.25],sunC:[2.9,2.6,2.1],skyA:lin(0x1577d6),skyB:lin(0xaeeaff),gnd:lin(0x8a7f5a),fogC:lin(0xb8ecfa),fog:.0075,wA:lin(0x0277a8),wB:lin(0x46e0cf),g1:0x7ab552,g2:0xc4c470,dirt:0xf7e2ac,rock:0xc4a06e,tree:'palm',leaf:[0x2f9a4a,0x9adb4a],fl:[0xff5a4a,0xffc23a,0xff8ad0],pt:'spark'},
 {n:'もみじの山',sun:[.62,.36,.25],sunC:[3.0,1.95,1.15],skyA:lin(0x4a78c4),skyB:lin(0xffdfae),gnd:lin(0x7a5a3a),fogC:lin(0xffd9a4),fog:.010,wA:lin(0x1f4f7e),wB:lin(0x5aa9a4),g1:0xa7a33a,g2:0xd9b545,dirt:0xd9ae78,rock:0x8a6650,tree:'round',leaf:[0xd2451e,0xffb02e],fl:[0xffd04a,0xff7a3a,0xffffff],pt:'leaf'},
 {n:'雪の国',sun:[-.4,.4,.45],sunC:[2.3,2.15,2.1],skyA:lin(0x5a96d8),skyB:lin(0xe9f4ff),gnd:lin(0x8fa3b8),fogC:lin(0xe2f0fb),fog:.011,wA:lin(0x1d5c8c),wB:lin(0x7fcfe0),g1:0xe6f1fa,g2:0xffffff,dirt:0xc3d6e6,rock:0x7f90a4,tree:'pine',leaf:[0x2f6f5e,0xf4fbff],fl:[0x9fd8ff,0xffffff,0xb8c8ff],pt:'snow'},
 {n:'星ふる夜',sun:[.4,.6,.3],sunC:[.62,.78,1.25],skyA:lin(0x0c1446),skyB:lin(0x2d4d8f),gnd:lin(0x26305c),fogC:lin(0x2a478a),fog:.0095,wA:lin(0x0a2560),wB:lin(0x2f7fb0),g1:0x3f8a6a,g2:0x5fb07a,dirt:0x9c94b8,rock:0x5d5a80,tree:'glow',leaf:[0x2f7f8a,0x6fe0c0],fl:[0x9ffcff,0xffe07a,0xd0a0ff],pt:'fire',night:1}
];
for(const B of BIOMES)if(!B.night){B.skyA=B.skyA.map((v,i)=>v*[.7,.85,1][i]);B.skyB=B.skyB.map((v,i)=>v*[.72,.86,.98][i]);B.fogC=B.fogC.map((v,i)=>v*[.72,.88,1][i]);}
const WATER_Y=-1.3;
const mc={}; // メッシュの使い回し
const M=(k,f)=>{if(!mc[k]){const g=new Geo();f(g);mc[k]=g.mesh();mc[k].keep=true;}return mc[k];};

/* ---------- キャラクター ---------- */
class Actor{
  constructor(parts,o={}){Object.assign(this,{x:0,y:0,z:0,ry:0,rx:0,rz:0,s:1,sy:1,t:Math.random()*9,mv:0,parts},o);this.ents=Object.values(parts);for(const p of this.ents){p.rx=p.ry=p.rz=0;p.ps=1;p.dx=p.dy=p.dz=0;}}
  upd(){const R=M4.trs(this.x,this.y,this.z,this.rx,this.ry,this.rz,this.s*(this.sx||1),this.s*this.sy,this.s*(this.sx||1));const get=p=>p._w||(p._w=M4.mul(p.par?get(this.parts[p.par]):R,M4.trs(p.o[0]+p.dx,p.o[1]+p.dy,p.o[2]+p.dz,p.rx,p.ry,p.rz,p.ps)));
    for(const p of this.ents)p._w=null;for(const p of this.ents){p.m=get(p);p.tint=this.tint;p.em=this.em||0;p.dis=this.dis||0;p.hide=this.hide;p.alpha=this.alpha;}}
}
function eyes(g,x,y,z,r=.055,c=0x1c1526){for(const s of [-1,1]){g.sph(s*x,y,z,r,c,{sy:1.45,sz:.5,n:10,k:7});g.em=1;g.sph(s*x-r*.3,y+r*.6,z+r*.45,r*.36,0xffffff,{n:6,k:5});g.em=0;}}
function hero(){
  const skin=0xffd9b8,robe=0x2b50a8,trim=0xffc94a,hair=0x4a2c1e,ver=0xd8392b;
  const P={
    body:{o:[0,.42,0],mesh:M('h.body',g=>{g.cyl(0,-.12,0,.36,.17,.62,robe,{n:16});g.cyl(0,-.14,0,.375,.36,.07,trim,{n:16});g.cyl(0,.12,0,.265,.25,.07,ver,{n:16});g.rbox(0,.1,.24,.13,.11,.06,trim,.02);g.cyl(0,.42,0,.21,.15,.09,0xffffff,{n:14});})},
    cape:{par:'body',o:[0,.46,-.12],mesh:M('h.cape',g=>{const c=lin(ver),c2=lin(0xa8231c),N=7;for(let i=0;i<N;i++)for(let j=0;j<5;j++){const p=(a,b)=>{const u=a/N*2-1,v=b/5;return [u*(.2+v*.22),-v*.66,-.08-v*.2-Math.cos(u*1.4)*.07+Math.sin(u*9)*.02*v];};g.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c,c,c2,c2);}})},
    head:{par:'body',o:[0,.62,0],mesh:M('h.head',g=>{g.sph(0,.2,0,.33,skin,{sy:.93,n:20,k:14});eyes(g,.125,.17,.285,.05);for(const s of [-1,1]){g.sph(s*.21,.08,.25,.05,0xff9f90,{sy:.6,sz:.4,n:8,k:6});g.sph(s*.32,.18,0,.06,skin,{n:8,k:6});}g.sph(0,.06,.315,.035,0x9a3328,{sy:.45,sz:.4,n:8,k:6});
      g.sph(0,.27,-.05,.345,hair,{sy:.92,sz:.98,n:18,k:12});for(let i=0;i<6;i++){const a=(i-2.5)*.4;g.sph(Math.sin(a)*.27,.35-Math.abs(a)*.06,Math.cos(a)*.24,.1,hair,{sy:.8,n:8,k:6});}})},
    hat:{par:'head',o:[0,.4,-.02],mesh:M('h.hat',g=>{g.cyl(0,0,0,.52,.5,.035,robe,{n:22});g.cyl(0,.03,0,.31,.29,.07,trim,{n:18});g.tube([[0,.08,0],[0,.24,-.01],[.02,.42,-.05],[.05,.58,-.14],[.06,.68,-.27]],t=>.29*(1-t)+.02,robe,14);g.sph(.06,.68,-.29,.065,trim,{n:10,k:7});g.em=.5;g.at(0,.2,.255,0,.09,-.3);for(let i=0;i<5;i++){const a=i/5*TAU+Math.PI/2,b=a+TAU/10,e=a-TAU/10,c=lin(0xffe37a);g.tri([Math.cos(a),Math.sin(a),.1],[Math.cos(e)*.45,Math.sin(e)*.45,.1],[0,0,.3],c);g.tri([Math.cos(a),Math.sin(a),.1],[0,0,.3],[Math.cos(b)*.45,Math.sin(b)*.45,.1],c);}g.em=0;g.base();})},
    armL:{par:'body',o:[.2,.36,0],mesh:M('h.arm',g=>{g.tube([[0,0,0],[.06,-.12,0],[.09,-.25,.02]],t=>.075+.03*t,robe,10);g.cyl(.09,-.28,.02,.105,.105,.04,trim,{n:10});g.sph(.095,-.32,.02,.07,skin,{n:10,k:7});})},
    armR:{par:'body',o:[-.2,.36,0],mesh:M('h.armr',g=>{g.tube([[0,0,0],[-.06,-.12,0],[-.09,-.25,.02]],t=>.075+.03*t,robe,10);g.cyl(-.09,-.28,.02,.105,.105,.04,trim,{n:10});g.sph(-.095,-.32,.02,.07,skin,{n:10,k:7});})},
    // 魔法の大筆
    brush:{par:'armR',o:[-.1,-.32,.06],mesh:M('h.brush',g=>{g.cyl(0,-.45,0,.03,.035,1.05,0xb8763a,{n:9});g.cyl(0,-.47,0,.045,.04,.05,ver,{n:9});g.cyl(0,.58,0,.055,.06,.09,trim,{n:10});g.sph(0,.74,0,.09,0xfff6e2,{sy:1.35,n:12,k:8,c2:0xfff6e2});g.em=.6;g.cyl(0,.8,0,.075,.0,.18,0x3fd0ff,{n:12});g.em=0;})},
    legL:{o:[.11,.28,0],mesh:M('h.leg',g=>{g.cyl(0,-.2,0,.06,.07,.2,0x3a2c4a,{n:8});g.sph(0,-.21,.04,.1,0x7a3b22,{sy:.7,sz:1.35,n:10,k:7});})},
    legR:{o:[-.11,.28,0],mesh:mc['h.leg']}
  };
  return new Actor(P,{s:1.15,cast:0});
}
function poseHero(a,dt){a.t+=dt*(1+a.mv*1.4);const p=a.parts,w=a.t*8.5,m=a.mv,b=Math.sin(a.t*2.4);
  p.legL.rx=Math.sin(w)*.95*m;p.legR.rx=-Math.sin(w)*.95*m;p.armL.rx=-Math.sin(w)*.8*m;p.armR.rx=lerp(Math.sin(w)*.35*m-.25,-2.5+Math.sin(a.t*22)*.12,a.cast);p.armR.rz=lerp(0,.25,a.cast);
  p.body.dy=Math.abs(Math.sin(w))*.07*m+b*.008;p.body.rx=.13*m;p.body.rz=Math.sin(w)*.04*m;p.head.rx=-.08*m+b*.02;p.hat.rz=Math.sin(w*.5)*.04*m;p.cape.rx=.25+.75*m+Math.sin(a.t*7)*.08*(m+.3);p.brush.rx=lerp(.35,.9,a.cast);
  if(a.swim){p.legL.rx=Math.sin(w)*.7;p.legR.rx=-Math.sin(w)*.7;p.armL.rx=-2.6+Math.sin(w*.7)*1.2;p.armR.rx=-2.6-Math.sin(w*.7)*1.2;}
  if(a.fly){p.armL.rz=1.2;p.armR.rz=-1.2;p.legL.rx=.4;p.legR.rx=.2;}else p.armL.rz=0;a.upd();}

// すみの精霊ペット。lv 0..4 で姿がかわる
function pet(lv=0){const cols=[[0x3a3f63,0x6d79b8],[0x3f6fd0,0x9fd0ff],[0x2fa58a,0xa8f0c0],[0xe0852a,0xffe08a],[0xb84ae0,0xffc0f0]][lv],[c,c2]=cols,k='p'+lv+'.';
  const P={body:{o:[0,.34,0],mesh:M(k+'body',g=>{g.sph(0,0,0,.34,c,{sy:.92,n:20,k:14,c2:c2});g.sph(0,-.07,.13,.25,0xfffaf0,{sy:.85,sz:.9,n:16,k:10});eyes(g,.115,.07,.30,.055);for(const s of [-1,1])g.sph(s*.2,-.02,.28,.05,0xff9db0,{sy:.6,sz:.4,n:8,k:6});g.sph(0,.0,.355,.03,0x33202c,{sy:.7,n:8,k:6});
      if(lv>1){g.em=.8;g.sph(0,.22,.27,.05,0xffe98a,{n:8,k:6});g.em=0;}if(lv>3){g.cyl(0,.29,0,.17,.2,.1,0xffc93a,{n:12});for(let i=0;i<5;i++){const a=i/5*TAU;g.cyl(Math.cos(a)*.18,.38,Math.sin(a)*.18,.04,0,.1,0xffc93a,{n:6});}}})},
    earL:{par:'body',o:[.18,.24,0],mesh:M(k+'ear',g=>{g.cyl(0,-.04,0,.11,.0,.3,c,{n:10,c2:c2});g.cyl(0,-.03,.03,.07,0,.22,0xffb8c8,{n:8});})},earR:{par:'body',o:[-.18,.24,0],mesh:mc[k+'ear']},
    tail:{par:'body',o:[0,-.1,-.28],mesh:M(k+'tail',g=>{g.tube([[0,0,0],[0,.08,-.16],[0,.25,-.26],[.03,.4,-.22]],t=>.05+.07*Math.sin(t*3),c,9);g.sph(.03,.42,-.21,.08,c2,{sy:1.4,n:10,k:7});})},
    fL:{o:[.14,.07,.08],mesh:M(k+'ft',g=>g.sph(0,0,0,.09,c,{sy:.7,sz:1.2,n:10,k:7}))},fR:{o:[-.14,.07,.08],mesh:mc[k+'ft']}};
  if(lv>0){P.wL={par:'body',o:[.27,.08,-.1],mesh:M(k+'w',g=>{for(let i=0;i<3+Math.min(lv,3);i++){const a=.9-i*.38;g.sph(Math.cos(a)*.2,Math.sin(a)*.2,-.02*i,.12,c2,{sx:1.5,sy:.55,sz:.3,n:9,k:6});}})};P.wR={par:'body',o:[-.27,.08,-.1],mesh:M(k+'wr',g=>{for(let i=0;i<3+Math.min(lv,3);i++){const a=.9-i*.38;g.sph(-Math.cos(a)*.2,Math.sin(a)*.2,-.02*i,.12,c2,{sx:1.5,sy:.55,sz:.3,n:9,k:6});}})};}
  return new Actor(P,{s:.95+lv*.07,hop:0,lv});}
function posePet(a,dt){a.t+=dt;const p=a.parts,h=Math.abs(Math.sin(a.t*7))*a.mv;p.body.dy=h*.18+Math.sin(a.t*2.6)*.015+(a.hop||0);p.earL.rz=-.3-h*.3+Math.sin(a.t*2)*.05;p.earR.rz=.3+h*.3-Math.sin(a.t*2)*.05;p.tail.rz=Math.sin(a.t*5)*.35;p.fL.rx=Math.sin(a.t*14)*a.mv;p.fR.rx=-Math.sin(a.t*14)*a.mv;p.fL.dy=p.fR.dy=h*.1+(a.hop||0);if(p.wL){const f=Math.sin(a.t*9)*.5;p.wL.rz=f;p.wR.rz=-f;}a.upd();}

const FOES=[{n:'すみスライム',w:'w'},{n:'いわ鬼',w:'a'},{n:'おばけがさ',w:'f'},{n:'こおり竜',w:'f'},{n:'まぼろしキノコ',w:'s'},{n:'もじくい大王',w:'l'}];
function foe(i){let P;const k='f'+i+'.';
  if(i==0)P={body:{o:[0,0,0],mesh:M(k+'b',g=>{g.sph(0,.7,0,1,0x2b2440,{sy:.78,n:24,k:16,c2:0x6a58a8});g.cyl(0,0,0,1.15,.8,.25,0x2b2440,{n:20});for(let j=0;j<7;j++){const a=j*.9+.2;g.sph(Math.cos(a)*1.1,.08,Math.sin(a)*1.05,.25,0x2b2440,{sy:.5,n:10,k:7});}for(const s of [-1,1]){g.sph(s*.32,.9,.82,.24,0xffffff,{sz:.4,n:14,k:10});g.sph(s*.3,.88,.93,.1,0x14101e,{n:10,k:8});}g.sph(0,.52,.95,.18,0xd8392b,{sy:.6,sz:.3,n:12,k:8});})}};
  else if(i==1)P={body:{o:[0,.75,0],mesh:M(k+'b',g=>{g.sph(0,.55,0,.95,0x8a7466,{sy:.95,flat:1,j:.16,n:10,k:7});g.sph(0,.5,.2,.6,0x5c8f3e,{sy:.2,flat:1,n:8,k:5});g.rbox(0,-.15,0,1.5,.35,1.2,0xffb52e,.1);})},
    head:{par:'body',o:[0,1.35,.1],mesh:M(k+'h',g=>{g.sph(0,.35,0,.62,0xa38a78,{flat:1,j:.12,n:10,k:7});for(const s of [-1,1]){g.cyl(s*.33,.72,0,.14,0,.45,0xfff0c8,{n:8});g.em=1;g.sph(s*.22,.42,.55,.1,0xffd23a,{n:8,k:6,sy:.8});g.em=0;g.at(s*.22,.58,.58,0,1,0,-s*.35).box(0,0,0,.3,.07,.08,0x4a3a32).base();g.cyl(s*.17,.12,.55,.05,0,.18,0xffffff,{n:6});}g.box(0,.1,.52,.5,.07,.1,0x4a3a32);})},
    armL:{par:'body',o:[.95,.9,0],mesh:M(k+'a',g=>{g.sph(0,0,0,.3,0x8a7466,{flat:1,n:8,k:6});g.sph(.12,-.45,.1,.27,0x7d685b,{flat:1,j:.2,n:8,k:6});g.sph(.15,-.9,.2,.38,0x9b8373,{flat:1,j:.2,n:8,k:6});})},armR:{par:'body',o:[-.95,.9,0],mesh:mc[k+'a']},
    lL:{o:[.42,.4,0],mesh:M(k+'l',g=>{g.sph(0,0,0,.36,0x7d685b,{flat:1,j:.2,n:8,k:6});g.sph(0,-.25,.12,.36,0x6b594e,{flat:1,sy:.6,n:8,k:6});})},lR:{o:[-.42,.4,0],mesh:mc[k+'l']}};
  else if(i==2)P={body:{o:[0,.5,0],mesh:M(k+'b',g=>{const n=12;for(let j=0;j<n;j++){const c=lin(j&1?0xd8392b:0x8f1f2e);for(let v=0;v<6;v++){const q=(jj,vv)=>{const a=jj/n*TAU,r=Math.sin(vv/6*1.45)*1.02+.02;return [Math.cos(a)*r,2.3-vv*.33-(jj%1),Math.sin(a)*r];};g.quad(q(j,v),q(j+1,v),q(j+1,v+1),q(j,v+1),c);}}g.cyl(0,2.25,0,.06,.05,.3,0x3a2418);g.cyl(0,-.1,0,.12,.12,.7,0xffd9b8,{n:10});g.rbox(0,-.5,.15,.4,.14,.8,0x3a2418,.04);g.cyl(0,-.4,0,.1,.12,.35,0xffd9b8,{n:10});
      g.sph(0,1.25,.82,.34,0xffffff,{sz:.45,n:16,k:12});g.sph(0,1.24,.97,.15,0x16101c,{n:12,k:8});g.sph(0,.72,.98,.17,0xff7a8a,{sy:1.7,sz:.35,n:12,k:8});})}};
  else if(i==3)P={body:{o:[0,.5,0],mesh:M(k+'b',g=>{g.sph(0,.45,0,.8,0x5fb4e6,{sy:.9,n:20,k:14,c2:0xc8f2ff});g.sph(0,.35,.3,.6,0xeafaff,{sy:.85,n:16,k:10});for(let j=0;j<5;j++)g.at(0,1.15-j*.2,-.35-j*.13,0,1,-.6).cyl(0,0,0,.14,0,.35,0xffffff,{n:6,flat:1}).base();g.tube([[0,.1,-.6],[0,0,-1.1],[.3,.05,-1.5],[.6,.2,-1.6]],t=>.3*(1-t)+.04,0x5fb4e6,10);for(const s of [-1,1]){g.sph(s*.45,-.3,.15,.26,0x4a9ad0,{sy:.8,sz:1.3,n:10,k:7});}})},
    head:{par:'body',o:[0,1.2,.25],mesh:M(k+'h',g=>{g.sph(0,.25,0,.55,0x6fc2f0,{n:18,k:12,c2:0xd8f7ff});g.sph(0,.12,.42,.33,0xd8f7ff,{sy:.7,n:14,k:9});eyes(g,.24,.35,.46,.09);for(const s of [-1,1]){g.at(s*.25,.65,-.1,0,1,-.4,-s*.3).cyl(0,0,0,.1,0,.5,0xffffff,{n:6,flat:1}).base();g.sph(s*.1,.2,.73,.03,0x23405a,{n:6,k:5});}})},
    wL:{par:'body',o:[.6,.8,-.2],mesh:M(k+'w',g=>{const c=lin(0x9fe0ff),d=lin(0x4a9ad0);g.tri([0,0,0],[1.3,.8,-.2],[1,-.1,-.2],d,c,c);g.tri([0,0,0],[1,-.1,-.2],[.5,-.5,-.1],d,c,c);})},wR:{par:'body',o:[-.6,.8,-.2],mesh:M(k+'wr',g=>{const c=lin(0x9fe0ff),d=lin(0x4a9ad0);g.tri([0,0,0],[-1,-.1,-.2],[-1.3,.8,-.2],d,c,c);g.tri([0,0,0],[-.5,-.5,-.1],[-1,-.1,-.2],d,c,c);})}};
  else if(i==4)P={body:{o:[0,0,0],mesh:M(k+'b',g=>{g.cyl(0,0,0,.62,.5,1.1,0xfff0d8,{n:18});eyes(g,.2,.75,.5,.085);g.sph(0,.5,.54,.09,0xa8443a,{sy:.6,sz:.5,n:10,k:7});for(const s of [-1,1]){g.sph(s*.38,.55,.42,.09,0xff9db0,{sy:.6,sz:.4,n:8,k:6});g.sph(s*.62,.6,.1,.17,0xfff0d8,{sx:1.5,n:10,k:7});}})},
    cap:{par:'body',o:[0,1.05,0],mesh:M(k+'c',g=>{g.sph(0,.05,0,1.15,0x8a3fc4,{sy:.72,n:24,k:16,c2:0xd86ae0});g.em=.5;for(let j=0;j<9;j++){const a=j*2.4,r=.3+j*.085;g.sph(Math.cos(a)*r*1.05,.05+Math.sqrt(Math.max(0,1-r*r*.8))*.78,Math.sin(a)*r*1.05,.13,0xfff3b0,{sy:.6,n:9,k:6});}g.em=0;})}};
  else P={body:{o:[0,0,0],mesh:M(k+'b',g=>{g.sph(0,1.3,0,1.5,0x1d1730,{sy:.95,n:28,k:18,c2:0x503a94});g.cyl(0,0,0,1.7,1.2,.4,0x1d1730,{n:22});for(let j=0;j<9;j++){const a=j*.7;g.sph(Math.cos(a)*1.6,.1,Math.sin(a)*1.55,.34,0x1d1730,{sy:.5,n:10,k:7});}for(const s of [-1,1]){g.em=.7;g.sph(s*.5,1.7,1.2,.32,0xffd84a,{sz:.4,n:16,k:10});g.em=0;g.sph(s*.46,1.66,1.35,.12,0x14101e,{sy:1.5,n:10,k:8});g.at(s*.5,2.08,1.22,0,1,0,-s*.4).rbox(0,0,0,.6,.12,.15,0x0c0914,.04).base();}g.sph(0,.95,1.36,.5,0x7a1420,{sy:.45,sz:.3,n:16,k:10});for(let j=-2;j<3;j++)g.cyl(j*.17,1.0,1.47,.07,0,-.18,0xffffff,{n:6});})},
    head:{par:'body',o:[0,2.55,0],mesh:M(k+'h',g=>{g.cyl(0,0,0,.75,.85,.4,0xffc23a,{n:20});for(let j=0;j<7;j++){const a=j/7*TAU;g.cyl(Math.cos(a)*.78,.38,Math.sin(a)*.78,.16,0,.45,0xffc23a,{n:8});g.em=.6;g.sph(Math.cos(a)*.83,.18,Math.sin(a)*.83,.1,j&1?0xff4a5a:0x4ac8ff,{n:8,k:6});g.em=0;}})}};
  return new Actor(P,{s:i==5?.85:1,kind:i});}
function poseFoe(a,dt){a.t+=dt;const p=a.parts,b=Math.sin(a.t*3);a.sy=1+b*.035+(a.sq||0);a.sx=1-b*.025-(a.sq||0)*.5;if(p.head)p.head.rz=Math.sin(a.t*1.7)*.06;if(p.armL){p.armL.rx=b*.25-(a.atk||0)*2;p.armR.rx=-b*.25-(a.atk||0)*2;}if(p.wL){p.wL.rz=Math.sin(a.t*5)*.5;p.wR.rz=-Math.sin(a.t*5)*.5;}if(p.cap)p.cap.rz=Math.sin(a.t*2.2)*.07;if(a.kind==2)a.parts.body.dy=Math.abs(b)*.35;a.upd();}

/* ---------- 自然 ---------- */
function tree(g,x,y,z,s,B,R,far){const Q=far?[7,5]:[10,7];const [c,c2]=B.leaf,sn=B.tree;
  if(sn=='pine'){g.at(x,y,z,R()*6,s);g.cyl(0,0,0,.16,.12,.8,0x6a4a36,{n:7});for(let i=0;i<4;i++){const r=.95-i*.21,yy=.55+i*.5;g.cyl(0,yy,0,r,.08,.78,c,{n:10,flat:1});g.cyl(0,yy+.24,0,r*.66,.05,.58,c2,{n:10,flat:1});}}
  else if(sn=='palm'){const b=(R()-.5)*1.2;g.at(x,y,z,R()*6,s);const top=[b,2.7,0];g.tube([[0,-.1,0],[b*.15,.9,0],[b*.5,1.9,0],top],t=>.17-.07*t,0xb08a5a,8);g.sw=.2;for(let i=0,F=far?5:8;i<F;i++){const a=i/F*TAU+R()*.3,A=lin(c),C=lin(c2),d=[Math.cos(a),Math.sin(a)];let p=[...top],w=.05;for(let j=1;j<=5;j++){const t=j/5,q=[top[0]+d[0]*1.6*t,top[1]+.45*Math.sin(t*2.6)-t*t*.75,d[1]*1.6*t],w2=.3*Math.sin(t*2.7+.3)*(j==5?.1:1),n=[-d[1],d[0]];g.quad([p[0]+n[0]*w,p[1]-.08,p[2]+n[1]*w],[q[0]+n[0]*w2,q[1]-.12,q[2]+n[1]*w2],q,p,A,C,C,A);g.quad(p,q,[q[0]-n[0]*w2,q[1]-.12,q[2]-n[1]*w2],[p[0]-n[0]*w,p[1]-.08,p[2]-n[1]*w],A,C,C,A);p=q;w=w2;}}g.sw=0;for(let i=0;i<3;i++)g.sph(top[0]+Math.cos(i*2.1)*.15,top[1]-.12,Math.sin(i*2.1)*.15,.12,0x7a4a26,{n:8,k:6});}
  else{g.at(x,y,z,R()*6,s);g.tube([[0,-.1,0],[.04,.5,.02],[-.03,1.1,0],[0,1.6,0]],t=>.2-.1*t,0x7a5238,8);g.tube([[0,.9,0],[.35,1.3,.1],[.5,1.6,.15]],t=>.08-.04*t,0x7a5238,6);
    const N=far?4:5+(R()*2|0);g.sw=.06;for(let i=0;i<N;i++){const a=i/N*TAU+R(),r=i?.55+R()*.2:0,rr=.55+R()*.25;g.sph(Math.cos(a)*r,1.95+(i?R()*.45-.15:.55),Math.sin(a)*r,rr,c,{c2:c2,n:Q[0],k:Q[1],sy:.86,j:.05});}
    if(B.night){g.em=1.1;for(let i=0;i<7;i++){const a=R()*TAU,b=R()*.9;g.sph(Math.cos(a)*.95,1.6+b*1.1,Math.sin(a)*.95,.06,B.fl[i%3],{n:6,k:5});}g.em=0;}g.sw=0;}
  g.base();}
function rock(g,x,y,z,s,c,R,moss){g.at(x,y,z,R()*6,[s*(1+R()*.4),s*(.7+R()*.4),s]);g.sph(0,.25,0,.6,c,{flat:1,j:.35,n:8,k:6});if(moss)g.sph(0,.5,0,.44,moss,{flat:1,sy:.45,j:.25,n:8,k:5});g.base();}
function tuft(g,x,y,z,s,c,c2,R){const A=lin(c),C=lin(c2);g.sw=1.2;const sy=y;for(let i=0;i<4;i++){const a=R()*TAU,w=.05*s,h=(.22+R()*.22)*s,dx=Math.cos(a),dz=Math.sin(a),ox=x+(R()-.5)*.24,oz=z+(R()-.5)*.24;const n=[0,1,0];g.sw=0;const q0=g.d.length;g.v([ox-dx*w,y,oz-dz*w],n,A);g.v([ox+dx*w,y,oz+dz*w],n,A);g.d[q0+10]=g.d[q0+21]=.002;const q=g.d.length;g.v([ox+dz*.12*s,y+h,oz-dx*.12*s],n,C);g.d[q+10]=h*3;}g.sw=0;}
function flower(g,x,y,z,s,c,R){const h=.26*s+R()*.14;g.box(x,y,z,.025,h,.025,0x4a8f3a);const C=lin(c),n=5,a0=R()*6;for(let i=0;i<n;i++){const a=a0+i/n*TAU,b=a+TAU/n*.5,e=a-TAU/n*.5,r=.12*s;g.tri([x,y+h,z],[x+Math.cos(b)*r*.7,y+h+.03,z+Math.sin(b)*r*.7],[x+Math.cos(a)*r,y+h+.045,z+Math.sin(a)*r],C);g.tri([x,y+h,z],[x+Math.cos(a)*r,y+h+.045,z+Math.sin(a)*r],[x+Math.cos(e)*r*.7,y+h+.03,z+Math.sin(e)*r*.7],C);}g.sph(x,y+h+.02,z,.04*s,0xffc93a,{n:6,k:4});}
function lantern(g,x,y,z,s=1){g.at(x,y,z,0,s);g.rbox(0,0,0,.5,.15,.5,0xa8a296,.03);g.cyl(0,.15,0,.12,.1,.6,0xb8b2a4,{n:8});g.rbox(0,.72,0,.42,.1,.42,0xa8a296,.02);g.em=1.2;g.rbox(0,.82,0,.28,.26,.28,0xffc86a,.03);g.em=0;g.cyl(0,1.08,0,.4,.05,.24,0x8f897c,{n:4,flat:1});g.base();}
function torii(g,x,y,z,s=1,ry=0){g.at(x,y,z,ry,s);const r=0xdb3a26;for(const q of [-1,1]){g.cyl(q*1.5,0,0,.19,.15,3.1,r,{n:12});g.cyl(q*1.5,0,0,.24,.23,.3,0x2a2430,{n:12});}g.rbox(0,2.4,0,3.5,.2,.18,r,.04);for(let i=-4;i<4;i++){const Y=u=>3.1+Math.pow(Math.abs(u/4),2.2)*.28;const a=i*.55,b=(i+1)*.55,c=lin(r),k=lin(0x2a2430);for(const [d,h,hh,cc] of [[.2,0,.24,c],[.27,.24,.14,k]]){const A=[a,Y(i)+h,d],B=[b,Y(i+1)+h,d];const up=p=>[p[0],p[1]+hh,p[2]],bk=p=>[p[0],p[1],-p[2]];g.quad(A,B,up(B),up(A),cc);g.quad(bk(B),bk(A),up(bk(A)),up(bk(B)),cc);g.quad(up(A),up(B),up(bk(B)),up(bk(A)),cc);g.quad(bk(A),bk(B),B,A,cc);}}g.rbox(0,2.6,.0,.4,.5,.22,0x2a2430,.03);g.base();}
function house(g,x,y,z,ry,s,o={}){const wall=o.wall||0xfff1d6,roof=o.roof||0x3f6fb0;g.at(x,y,z,ry,s);g.rbox(0,0,0,2,.2,1.7,0x9a948a,.04);g.rbox(0,.18,0,1.8,1.15,1.5,wall,.04);for(const a of [-.88,.88])for(const b of [-.73,.73])g.rbox(a,.18,b,.12,1.15,.12,0x7a4a2c,.02);
  const L=lin(roof),D=lin(roof).map(v=>v*.6),H=1.32,T=.95;for(const q of [1,-1]){for(let i=0;i<5;i++){const t0=i/5,t1=(i+1)/5,yy=t=>H-.12+T*Math.pow(1-t,.8),zz=t=>q*(1.12*t);const c=i&1?L:L.map(v=>v*.84);g.quad([-1.25,yy(t0),zz(t0)],[1.25,yy(t0),zz(t0)],[1.25,yy(t1)-.04,zz(t1)],[-1.25,yy(t1)-.04,zz(t1)],c);g.quad([-1.25,yy(t1)-.04,zz(t1)],[1.25,yy(t1)-.04,zz(t1)],[1.25,yy(t1)-.12,zz(t1)],[-1.25,yy(t1)-.12,zz(t1)],D);}}
  g.tri([-.9,H,.75],[-.9,H,-.75],[-.9,H+.72,0],lin(wall));g.tri([.9,H,.75],[.9,H+.72,0],[.9,H,-.75],lin(wall));g.rbox(0,H+T-.14,0,2.56,.13,.2,0xf2ead8,.04);
  g.rbox(0,.18,.74,.5,.8,.08,0x8a5230,.02);g.sph(.16,.55,.8,.035,0xffc93a,{n:6,k:5});g.em=.55;for(const q of [-.6,.6]){g.rbox(q,.62,.74,.36,.36,.06,0xffe39a,.02);}g.em=0;for(const q of [-.6,.6]){g.box(q,.62,.78,.03,.36,.02,0x7a4a2c);g.box(q,.79,.78,.36,.03,.02,0x7a4a2c);}
  g.base();}

/* ---------- 地面 ---------- */
const edgeN=(z,s,sd)=>(vnoise(z*.35+sd,s*13+sd)-.5)*1.9;
function strip(g,S,B,sd,cx){const z0=S.z0,z1=S.z1,w=S.w,y=S.y,N=Math.max(6,Math.round((z0-z1)/.8)),Mx=16,g1=lin(B.g1),g2=lin(B.g2),dt=lin(B.dirt),rk=lin(B.rock);
  const px=(i,j)=>{const v=i/N,u=j/Mx*2-1,z=lerp(z0,z1,v),e=w/2+edgeN(z,Math.sign(u),sd)*Math.min(1,Math.min(v,1-v)*8+.3);let zz=z;if(i==0)zz+=(vnoise(u*2.4+sd,3)-.4)*.7;if(i==N)zz-=(vnoise(u*2.4+sd,7)-.4)*.7;const E=ss(.78,1,Math.abs(u));return [u*e,y+(vnoise(z*.5,u*3+sd)-.5)*.4*E*(1-ss(.94,1,Math.abs(u)))-ss(.93,1,Math.abs(u))*.07,zz];};
  const col=p=>{const n=vnoise(p[0]*.33+sd,p[2]*.33),m=vnoise(p[0]*1.7,p[2]*1.7+sd);let c=g1.map((a,i)=>lerp(a,g2[i],clamp(n*1.1+m*.3-.2)));const d=Math.abs(p[0]-cx(p[2]))-1.05-(m-.5)*.7,k=1-ss(-.15,.25,d);return c.map((a,i)=>lerp(a,dt[i]*(.86+m*.28),k));};
  for(let i=0;i<N;i++)for(let j=0;j<Mx;j++){const a=px(i,j),b=px(i+1,j),c=px(i+1,j+1),d=px(i,j+1);for(const q of [a,d,c,a,c,b])g.v(q,[0,1,0],col(q));}
  const per=[];for(let i=0;i<=N;i++)per.push([px(i,Mx),1,0]);for(let j=Mx-1;j>=0;j--)per.push([px(N,j),0,-1]);for(let i=N-1;i>=0;i--)per.push([px(i,0),-1,0]);for(let j=1;j<=Mx;j++)per.push([px(0,j),0,1]);
  wall(g,per,y,S.b!=null?S.b:-2.4,g1,rk,sd);}
function wall(g,per,y,bot,gc,rk,sd){const H=y-bot,L=[[0,0],[.16,.12],[.42,.02],[Math.min(1.3,H*.35),-.12],[H*.7,.05],[H,-.3]];const rings=L.map(([d,o],k)=>per.map(([p,nx,nz],i)=>{const j=(hash2(i%(per.length-1)*3.1+sd,k*5.3)-.5)*(k>1?.45:.06);return [p[0]+nx*(o+j),p[1]-d,p[2]+nz*(o+j)];}));
  const cs=[gc,gc.map(v=>v*.7),rk.map(v=>v*1.25),rk,rk.map(v=>v*.72),rk.map(v=>v*.5)];
  for(let k=0;k<5;k++)for(let i=0;i<per.length-1;i++){const q=.85+hash2(i*1.7,k*3+sd)*.3,m=c=>c.map(v=>v*q);g.quad(rings[k][i],rings[k][i+1],rings[k+1][i+1],rings[k+1][i],m(cs[k]),m(cs[k]),m(cs[k+1]),m(cs[k+1]));}}
function isle(g,x,z,r,B,sd,y=0,o={}){const N=Math.round(20+r*3),K=Math.max(4,Math.round(r*1.1)),g1=lin(o.g1||B.g1),g2=lin(o.g2||B.g2),rk=lin(B.rock),dt=lin(B.dirt);const rr=a=>r*(1+(o.round?0:(vnoise(Math.cos(a)*1.6+sd,Math.sin(a)*1.6+sd)-.5)*.35));
  const P=(k,i)=>{const a=i/N*TAU,q=k/K*rr(a);return [x+Math.cos(a)*q,y-(k==K?.07:0)+(o.hill?o.hill*Math.pow(Math.cos(k/K*Math.PI/2),2):0),z+Math.sin(a)*q];},col=(p,k)=>{const n=clamp(vnoise(p[0]*.4+sd,p[2]*.4)*1.2);let c=g1.map((v,i)=>lerp(v,g2[i],n));if(o.sand&&k>=K-1)c=c.map((v,i)=>lerp(v,dt[i],.85));return c;};
  for(let k=0;k<K;k++)for(let i=0;i<N;i++){const a=P(k,i),b=P(k,i+1),c=P(k+1,i+1),d=P(k+1,i);for(const [q,kk] of [[a,k],[b,k],[c,k+1],[a,k],[c,k+1],[d,k+1]])g.v(q,[0,1,0],col(q,kk));}
  const per=[];for(let i=0;i<=N;i++){const a=-i/N*TAU;const q=rr(a);per.push([[x+Math.cos(a)*q,y-.07,z+Math.sin(a)*q],Math.cos(a),Math.sin(a)]);}wall(g,per,y,o.b!=null?o.b:-2.4,g1,rk,sd);}
// 岸からの距離を海シェーダーに渡す
function shoreMap(rect,segs,isles,holes=[],sd=0){const [x0,z0,w,h]=rect,W=128,H=Math.min(512,Math.round(W*h/w)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),I=g.createImageData(W,H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const x=x0+(i+.5)/W*w,z=z0+(j+.5)/H*h;let d=9;for(const s of segs){const hw=s.w/2+edgeN(z,Math.sign(x),sd)*.8;const dx=Math.max(Math.abs(x)-hw,0),dz=Math.max(z-s.z0,s.z1-z,0);d=Math.min(d,Math.hypot(dx,dz));}for(const s of isles)d=Math.min(d,Math.max(0,Math.hypot(x-s[0],z-s[1])-s[2]));const o=(j*W+i)*4;I.data[o]=clamp(1-d/4.5)*255;for(const q of holes)if(z<q.z0+.6&&z>q.z1-.6&&Math.abs(x)<q.w)I.data[o+1]=255;I.data[o+3]=255;}
  g.putImageData(I,0,0);GX.setShore(c,rect);}

function scatter(g,S,B,sd,cx,R,dens=1){const L=S.z0-S.z1,w=S.w;
  for(let i=0;i<L*w*.62*dens;i++){const z=S.z1+R()*L,x=(R()-.5)*(w-1.2);if(Math.abs(x-cx(z))<1.25)continue;R()<.86?tuft(g,x,S.y,z,.8+R()*.6,B.g1,B.g2,R):flower(g,x,S.y,z,1+R()*.5,B.fl[R()*3|0],R);}
  for(let i=0;i<L*.62*dens;i++){const z=S.z1+1.4+R()*(L-2.8),q=R()<.5?-1:1,x=q*(w/2-.7-R()*1.7);if(Math.abs(x-cx(z))<2)continue;const k=R();if(k<.6)tree(g,x,S.y,z,.95+R()*.75,B,R);else if(k<.86)rock(g,x,S.y-.08,z,.7+R()*.8,B.rock,R,B.g1);else if(k<.93)lantern(g,x*.9,S.y,z,.95);else{g.at(x,S.y,z,R()*6,1+R()*.6);g.cyl(0,0,0,.12,.09,.35,0xfff0dc,{n:9});g.sph(0,.36,0,.28,B.fl[2],{sy:.65,n:12,k:8});g.base();}}}
function backdrop(g,B,sd,z0,z1,R){const isl=[];for(let i=0;i<16;i++){const s=i&1?1:-1,z=lerp(z0+10,z1-50,i/15)+R()*8,x=s*(19+R()*22),r=3+R()*5,hh=R()<.5?0:2+R()*4;isle(g,x,z,r,B,sd+i*3,.4+R()*1.6,{hill:hh});isl.push([x,z,r]);for(let j=0;j<r*.8;j++){const a=R()*TAU,q=R()*r*.65,y=.4+(hh?0:.6);tree(g,x+Math.cos(a)*q,y+hh*Math.pow(Math.cos(q/r*Math.PI/2),2)*.98,z+Math.sin(a)*q,1.4+R(),B,R,1);}if(R()<.35)house(g,x,y0(hh),z,R()*6,1.3,{roof:[0x3f6fb0,0xc8502e,0x3f8a6a][R()*3|0]});}
  // 遠くの山
  for(let i=0;i<13;i++){const a=(i/12-.5)*3.0,d=135+R()*45,x=Math.sin(a)*d,z=(z0+z1)/2-Math.cos(a)*d*1.05-30,h=20+R()*34,c=lin(B.night?0x2a356e:B.tree=='pine'?0xa9bfd6:0x6f93a8);g.at(x,-3,z,R()*6,[h*1.3,h,h*1.3]);const n=9;for(let k=0;k<n;k++){const p=(kk,t,rr)=>{const b=kk%n/n*TAU,j=.8+hash2(kk%n,i+t*7)*.45;return [Math.cos(b)*rr*j,t,Math.sin(b)*rr*j];},sn=lin(0xffffff);const A=p(k,0,1),C=p(k+1,0,1),D=p(k+1,.55,.42),E=p(k,.55,.42),T=[0,1,0];g.quad(C,A,E,D,c);g.tri(D,E,T,B.night?c:sn);}g.base();}
  return isl;function y0(h){return .5+h;}}

/* ---------- ステージ ---------- */
function planStage(n){ // n: 1..100
  const R=RNG(n*77+5),new2=[LEARN_ORDER[(n-1)*2],LEARN_ORDER[(n-1)*2+1]],have=n==1?['氷','橋']:LEARN_ORDER.slice(0,(n-1)*2),types=Object.keys(OBST);
  const can=(t,ks)=>ks.some(k=>MAGIC[k]&&OBST[t].fx.includes(MAGIC[k].fx));let ob=[];
  if(n==1)ob=['river','valley'];else if(n==2)ob=['rock','gate','river'];else{const cnt=n<6?3:n<40?4:5;let pool=types.filter(t=>can(t,have));let last='';const cnts={};for(let i=0;i<cnt;i++){let c=pool.filter(t=>t!=last&&(cnts[t]||0)<1);if(!c.length)c=pool.filter(t=>t!=last);const t=c[R()*c.length|0];ob.push(t);cnts[t]=1;last=t;}
    const nf=new2.filter(k=>MAGIC[k]);if(nf.length){const t=types.find(t=>can(t,nf)&&!ob.includes(t));if(t)ob[ob.length-1]=t;}}
  return {n,new2,ob,biome:Math.floor((n-1)/3)%6,name:BIOMES[Math.floor((n-1)/3)%6].n};}
function buildStage(n){const P=planStage(n),B=BIOMES[P.biome],R=RNG(n*131+9),sd=n*3.7,segs=[],obs=[],holes=[];let z=6,y=0;const W=11.5;
  P.ob.forEach((t,i)=>{const L=i?13+R()*3:14;const g={z0:z,z1:z-L,y,w:W};segs.push(g);z-=L;const gap={river:7.5,valley:7.5,cliff:0}[t]||0;
    if(gap){obs.push({t,z,z2:z-gap,y,i});if(t=='valley')holes.push({z0:z,z1:z-gap,w:5.2,y});z-=gap;}
    else if(t=='cliff'){obs.push({t,z,z2:z-.4,y,y2:y+3.4,i});y+=3.4;}
    else{g.z1-=5;obs.push({t,z:z-1.5,z2:z-4,y,i});z-=5;}});
  segs.push({z0:z,z1:z-13,y,w:W+1});const end=z-13;
  const ph=R()*6,near=z=>Math.min(1,...segs.map(s=>Math.max(0,Math.min(Math.abs(z-s.z0),Math.abs(z-s.z1))/4)),...obs.map(o=>Math.max(0,Math.abs(z-o.z)/4)));const cx=z=>Math.sin(z*.16+ph)*1.5*near(z);
  const parts=segs.map(s=>{const q=new Geo();strip(q,s,B,sd,cx);scatter(q,s,B,sd,cx,R,1);return {mesh:q.mesh(),zf:s.z1,zn:s.z0};});const g=new Geo();
  for(const h of holes){ // 深い谷: 両がわの岩棚と光る底
    for(const q of [-1,1]){const S=[];for(let i=0;i<=8;i++){const zz=lerp(h.z0+.4,h.z1-.4,i/8);S.push([q*(4.6+hash2(i,sd)*.5),h.y,zz]);}const c=lin(B.rock);for(let i=0;i<8;i++){const a=S[i],b=S[i+1],o=[a[0]+q*1.7,h.y+.5+hash2(i,2)*.6,a[2]],p=[b[0]+q*1.7,h.y+.5+hash2(i+1,2)*.6,b[2]];g.quad(a,b,p,o,lin(B.g1));g.quad([a[0]-q*.6,-11,a[2]],[b[0]-q*.6,-11,b[2]],b,a,c.map(v=>v*.12),c.map(v=>v*.12),c,c);const oo=v=>[v[0]+q*.4,-2.4,v[2]];g.quad(o,p,oo(p),oo(o),c,c,c.map(v=>v*.6),c.map(v=>v*.6));}}
    for(const zz of [h.z0,h.z1]){const c=lin(B.rock);g.quad([-5.2,h.y-1.2,zz],[5.2,h.y-1.2,zz],[5,-11,zz],[-5,-11,zz],c.map(v=>v*.8),c.map(v=>v*.8),c.map(v=>v*.1),c.map(v=>v*.1));}
    g.em=.5;for(let i=0;i<10;i++)g.at((R()-.5)*7,-10,lerp(h.z0-1,h.z1+1,R()),R()*6,1,R()*.5,R()*.5).cyl(0,0,0,.3,0,2+R()*2.5,[0x6a4aff,0x38c8ff,0xd04aff][i%3],{n:6,flat:1}).base();g.em=0;}
  // ゴールの鳥居
  const gz=end+4.2;torii(g,0,y,gz,1.35);lantern(g,-3.4,y,gz+.6,1.2);lantern(g,3.4,y,gz+.6,1.2);
  const bg=new Geo(),isl=backdrop(bg,B,sd,6,end,R);const ents=[{mesh:g.mesh()},{mesh:bg.mesh(),noSh:1},...parts];
  shoreMap([-34,end-40,68,70-end],segs.map(s=>({...s})),isl,holes,sd);
  const s1=segs[0],s2=segs[Math.min(n==2?0:1,segs.length-1)];
  const stones=P.new2.map((k,i)=>{const s=i&&n!=2?s2:s1;const zz=n==1?(i?s.z0-6.5:-2.5):n==2?(i?-5.5:0):s.z0-(i?6:8);return {k,x:cx(zz)+(n==1?0:0),z:zz,y:s.y,got:false};});
  const coins=[];segs.forEach((s,i)=>{for(let q=0;q<5;q++){const zz=s.z0-3-q*1.5;if(zz<s.z1+3||stones.some(t=>Math.abs(t.z-zz)<1.6))continue;coins.push({x:cx(zz)+Math.sin(q*1.3+i)*1.1,z:zz,y:s.y});}});
  return {n,P,B,segs,obs,ents,stones,coins,gz,end,cx,y1:y,W};}
