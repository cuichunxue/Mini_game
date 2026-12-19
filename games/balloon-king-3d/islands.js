'use strict';
// The local +X axis runs along the whale's spine. All terrain is built around an island's waterline.
function buildIslands({pole,box,globe,mesh,tri,quad,tint,rand,gl}){
 const T=Math.PI*2,{sin,cos}=Math,o={};
 function base(r,plant='pine'){
  let ice=plant==='ice',n=gl?22:14,prior;
  const palette=ice?[0x304679,0x488cbd,0x6cc5e3,0x9bf4ff,0xbceaff,0xffffff]:[0x342e57,0x493455,0x735370,0xbc7960,0x85be60,0xb0d664];
  let j=0;
  for(let [y,w] of [[-20,.08],[-11,.54],[-5,.83],[-1,1],[.2,.96],[1,.74],[1.3,0]]){
   let ring=[];
   for(let i=0;i<n;i++){
    let a=i*T/n,k=w*r*(.9+.16*rand());
    ring.push([k*cos(a),y+rand()*(y<-2?3.1:.32),k*sin(a)])
   }
   if(prior)for(let i=0;i<n;i++){
    let k=(i+1)%n;
    quad(prior[i],prior[k],ring[k],ring[i],tint(palette[j-1],.8+.4*rand()))
   }
   prior=ring;j++
  }
  for(let i=0;i<9;i++){
   let a=T*i/9,k=r*(.55+.35*rand());
   pole([k*cos(a),-1,k*sin(a)],[k*cos(a)*.8,-5-rand()*8,k*sin(a)*.8],.8+rand(),ice?0x4daacc:0x674565,5,.04)
  }
  if(ice)return;
  for(let i=0;i<(gl?17:11);i++){
   let a=2.4*i,w=r*(.63+rand()*.24),x=w*sin(a),z=w*cos(a),h=1.7+rand()*2.6;
   pole([x,.1,z],[x,h*.9,z],.15,0x673640,4,.11);
   if(plant==='sakura'&&i%4!==0){
    globe(x,h,z,1.89,1.45,1.71,i%2?0xff8bb9:0xffb7d8,7,4);
    globe(x+.76,h+.62,z,1.28,1.12,1.38,0xffc8db,6,4)
   }else{
    pole([x,h*.38,z],[x,h*1.4,z],h*.38,0x22645a,7,0);
    pole([x,h*.78,z],[x,h*1.67,z],h*.31,0x4f9e61,7,0)
   }
  }
 }
 base(9,'sakura');
 for(let j=0;j<5;j++){
  let w=3.85-.52*j,y=j*2.21+1.4;
  box(0,y+.9,0,w*1.32,1.94,w*1.32,0xcd3915);
  for(let i=0;i<4;i++){
   const rot=(x,y,z)=>[x*cos(i*T/4)-z*sin(i*T/4),y,z*cos(i*T/4)+x*sin(i*T/4)];
   for(let a=-2;a<=2;a++)pole(rot(w*a*.24,y+.43,-w*.664),rot(w*a*.24,y+1.41,-w*.664),.14,0xffd55c,4);
   const roof=(t,q)=>rot(w*t*q,y+2+(1-q)*1.65+.72*t**4*q,-w*q);
   for(let k=-1;k<1;k+=.25){
    quad(roof(k,1),roof(k+.25,1),roof(k+.25,.27),roof(k,.27),0x293556);
    pole(roof(k,1),roof(k+.25,1),.07,0xffb33d,4)
   }
  }
 }
 pole([0,12.2,0],[0,16.2,0],.22,0xffc13c,7,.03);o.temple=mesh();
 base(9);pole([0,.8,0],[0,9,0],3,0xffefbd,14,1.74);
 pole([0,8.9,0],[0,11.9,0],2.46,0xe24120,14,.12);
 pole([0,6.1,0],[0,6.4,0],2.46,0xae3920,14);
 for(let i of [-1,1])box(i,4.4,-2.25,.78,1.23,.24,0x294568);
 box(0,2,-2.72,1.2,2.1,.32,0x733524);o.mill=mesh();
 for(let d=0;d<4;d++){
  let point=(x,y)=>[x*cos(T*d/4)-y*sin(T*d/4),x*sin(T*d/4)+y*cos(T*d/4),0];
  pole([0,0,0],point(0,5.85),.14,0x884224,5);
  quad(point(.09,1.36),point(.09,5.7),point(1.29,5.7),point(.78,1.36),0xfff7cd);
  for(let k=0;k<5;k++)pole(point(.02,k+1.64),point(.76+k*.127,k+1.64),.045,0x87472c,4)
 }
 globe(0,0,-.15,.52,.52,.57,0xffbc15);o.rotor=mesh(.55);
 base(11);globe(0,1.15,0,6.5,.5,7,0x38d9ff);
 for(let x of [-6,6])pole([x,1,0],[x,6,0],1.83,0x8fa1ac,6,1.08);
 for(let i=0;i<20;i++){
  const v=a=>[6*cos(a),5.9+6*sin(a),0];
  pole(v(i*T/40),v((i+1)*T/40),1.2,0xbac7c0,7)
 }
 o.spring=mesh();
 for(let i=0;i<9;i++)pole([(i-4)*.41,1.32,0],[(i-4)*.63,-31,1.4],rand()*.35+.18,[0x83e9ff,0x38bde7,0xfcffff][i%3],5,.26);
 o.fall=mesh(.29);
 const spectrum=[0xff596b,0xff9834,0xffe449,0x7de889,0x35deff,0x6d90fa,0xc991ff];
 for(let i=0;i<7;i++)for(let j=0;j<36;j++){
  const at=(v,h)=>[cos(v*Math.PI/36)*(20-h*.73),sin(v*Math.PI/36)*(20-h*.73),0];
  quad(at(j,i),at(j,i+1),at(j+1,i+1),at(j+1,i),spectrum[i])
 }
 o.arc=mesh(.035);
 // A hollow, double-sided rainbow ring with bright rims and four beacons.
 for(let i=0;i<7;i++)for(let j=0;j<60;j++){
  const at=(v,h)=>[cos(v*T/60)*(9.65-h*.31),sin(v*T/60)*(9.65-h*.31),0];
  quad(at(j,i),at(j,i+1),at(j+1,i+1),at(j+1,i),spectrum[i]);
  if(i===0&&(j%15===0))globe(...at(j,3),.72,.72,.72,0xffffdd,7,5)
 }
 o.gate=mesh(0);
 function crystal(x,z,h,w,index){
  let pal=[0x459aec,0x7ce8ff,0xe4fbff,0x8095ff,0xc5c2ff,0x57bfcf];
  const v=(i,y)=>[x+cos(i*T/6)*w+y*x*.03,y,z+w*sin(i*T/6)];
  for(let i=0;i<6;i++){
   quad(v(i,0),v(i+1,0),v(i+1,.79*h),v(i,.79*h),pal[(i+index)%6]);
   tri(v(i,.79*h),v(i+1,.79*h),[x+x*h*.03,h,z],pal[(i+1+index)%6])
  }
 }
 base(10,'ice');crystal(0,0,16,2.4,2);
 for(let i=0;i<14;i++)crystal(6*sin(i*2.4),6*cos(i*2.4),3+rand()*10,1+rand(),i);
 o.ice=mesh(.41);
 base(11,'sakura');
 for(let j=-1;j<=1;j++){
  for(let i of [-1,1]){
   pole([i*4.2,.6,j*4],[i*3.9,9.6,j*4],.48,0xf03418,10,.37);
   pole([i*4.2,.5,j*4],[i*4.15,2.6,j*4],.52,0x3a293c,9)
  }
  box(0,7.6,j*4,10.2,.46,.54,0xe73618);box(0,9.6,j*4,11.7,.71,.74,0xff421d);
  box(0,10.05,j*4,12.5,.41,1.14,0x252340);box(0,8.42,j*4-.2,1.04,1.7,.41,0xffbd29)
 }
 o.shrine=mesh();
 base(13,'sakura');
 function spire(x,z,h,r){
  pole([x,.7,z],[x,h,z],r,0xffeac3,10,r*.87);
  pole([x,h-1,z],[x,h,z],r*1.1,0xffb534,10);
  pole([x,h,z],[x,h+r*2.25,z],r*1.24,0x3661c5,10,.1);
  let y=h+r*2.24+1.86;
  pole([x,y-1.9,z],[x,y,z],.071,0xffc02b,4);
  tri([x,y,z],[x,y-.98,z],[x+2.15,y-.5,z],0xfc3640);
  for(let i=0;i<8;i++){
   let a=T*i/8;
   pole([x+sin(a)*r*.92,h-2,z+cos(a)*r*.92],[x+sin(a)*r*.92,h-3.5,z+cos(a)*r*.92],.31,0x413359,6)
  }
 }
 box(0,4,0,13,7,11,0xffe5aa);box(0,7.5,0,13.6,.57,11.6,0xffbd33);box(0,3,-5.55,3,4,.28,0x6a3640);
 spire(0,.65,16,3.6);
 for(let x of [-5.8,5.8])for(let z of [-5,5])spire(x,z,z<0?9:12,2.15);
 o.castle=mesh();
 const profile=[[-7,.29,.08],[-5,.72,-.15],[-3,1.16,-.04],[0,1.77,.16],[2.7,2.05,.28],[4.4,1.86,.23],[5.7,1.24,.16],[6.22,.64,.12],[6.36,.05,.12]];
 const point=(i,j)=>{
  let [x,r,y]=profile[i],a=T*j/20;
  return [x,y+r*cos(a),r*1.02*sin(a),[0,cos(a),sin(a)]]
 };
 for(let i=0;i<profile.length-1;i++)for(let j=0;j<20;j++){
  let p=cos(T*(j+.5)/20),col=p<-.32?(j%2?0xd5f8ff:0xf6ffec):p<.04?0x4aaad3:p<.6?0x2372b7:0x195797;
  quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),col)
 }
 for(let side of [-1,1]){
  globe(3.4,.33,side*1.99,.265,.29,.13,0x13264c,10,6);
  globe(3.5,.45,side*2.09,.074,.074,.053,0xffffff,7,4);
  for(let j=0;j<10;j++){
   let x=-2+rand()*4,y=.5+rand()*.9;
   globe(x,y,side*(1.63+x*.124-(y-.52)*.38),.095,.084,.087,0xb2e6ff,5,3)
  }
 }
 tri([-4,1,0],[-3.6,2.1,0],[-2,.96,0],0x175aa0);o.whale=mesh(.53);
 for(let s of [-1,1]){
  let mid=[-.5,.08,s*1.25],edge=[[0,0,0],[-1.6,.1,0],[-2.2,.41,s*2.9],[-.95,.08,s*2.1],[.22,0,s*.55]];
  for(let i=0;i<edge.length;i++)tri(mid,edge[i],edge[(i+1)%5],0x2681bf)
 }
 o.tail=mesh(.55);
 for(let s of [-1,1]){
  let mid=[-1,-.6,s*1.3],edge=[[.7,0,0],[-.88,-.19,0],[-2.9,-1,s*2.65],[-1.2,-.51,s*2.16],[.14,-.26,s*1.21]];
  for(let i=0;i<edge.length;i++)tri(mid,edge[i],edge[(i+1)%5],0x2582bd)
 }
 o.fins=mesh(.6);
 globe(0,0,0,.42,.59,.42,0xff8b32,7,5);pole([0,.53,0],[0,.61,0],.27,0xffde8c,6);o.lantern=mesh(0);
 return o
}
