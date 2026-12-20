// A compact software 3D renderer keeps the articulated character available on non-WebGL browsers.
(function(scope){
'use strict'
const {cos,sin,abs,sqrt,pow,PI,min,max}=Math
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a,x)=>[a[0]*x,a[1]*x,a[2]*x]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>mul(a,1/(Math.hypot(...a)||1))
const vec=(a,x,y,z)=>[a[0][0]*x+a[1][0]*y+a[2][0]*z,a[0][1]*x+a[1][1]*y+a[2][1]*z,a[0][2]*x+a[1][2]*y+a[2][2]*z]
function rot(z=0,y=0,x=0){
 let c=cos(z),s=sin(z),C=cos(y),S=sin(y),a=cos(x),b=sin(x)
 return [[c*C,s*C,-S],[c*S*b-s*a,s*S*b+c*a,C*b],[c*S*a+s*b,s*S*a-c*b,C*a]]
}
const combo=(a,b)=>b.map(k=>vec(a,...k)),I=rot()
const power=(v,n)=>Math.sign(v)*pow(abs(v),n)
function mesh(n,k=1){
 const v=[],f=[],m=Math.ceil(n*.6)
 for(let j=0;j<=m;j++){
  let p=PI*(j/m-.5)
  for(let i=0;i<n;i++){
   let t=i*2*PI/n
   v.push([power(cos(t)*cos(p),k),power(sin(p),k),power(sin(t)*cos(p),k)])
   if(j<m){
    let a=j*n+i,b=j*n+(i+1)%n
    f.push(a,b,a+n,a+n,b,b+n)
   }
  }
 }
 return {v,f,k}
}
const round=mesh(16),tiny=mesh(8),medium=mesh(12),square=mesh(12,.28),soft=mesh(16,.65),block=mesh(12,.13)
class Skater{
 constructor(){
  this.canvas=document.createElement('canvas')
  this.tmp=new Float32Array(2048)
  this.resize(420)
 }
 resize(n){
  if(this.n===n)return
  this.n=n;this.canvas.width=this.canvas.height=n
  this.c=this.canvas.getContext('2d');this.image=this.c.createImageData(n,n)
  this.color=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(n*n)
 }
 draw(t,tilt,input,fall,win,dir){
  const n=this.n,color=this.color,depth=this.depth,tmp=this.tmp
  color.fill(0);depth.fill(-20)
  const k=n/3.88,turn=fall?dir*min(1,fall*1.05)*2*PI:0
  const roll=rot(0,turn),camera=rot(0,0,.105)
  const world=combo(camera,roll),dis=Math.min(fall/.84,1),flop=dis*dis*(3-2*dis)
  function projection(point){let p=vec(world,...point),q=6.8/(6.8-p[2]);return [n*.5+p[0]*q*k,n*.732-(p[1]-.39)*q*k-.39*k,p[2]]}
  function part(p,rx,ry,rz,col,axes=I,shape=null,gloss=0){
   const mat=combo(world,axes),pos=vec(world,...p),r=col>>16,g=(col>>8)&255,b=col&255
   const sx=mat[0],sy=mat[1],sz=mat[2]
   let {v,f,k:s}=shape||(max(rx,ry,rz)>.23?round:max(rx,ry,rz)<.08?tiny:medium)
   for(let i=0,h=0;i<v.length;i++,h+=4){
    let u=v[i],x=u[0]*rx,y=u[1]*ry,z=u[2]*rz
    let Z=pos[2]+sx[2]*x+sy[2]*y+sz[2]*z,M=6.8/(6.8-Z)*k
    tmp[h]=n*.5+(pos[0]+sx[0]*x+sy[0]*y+sz[0]*z)*M
    tmp[h+1]=n*.732-(pos[1]-.39+sx[1]*x+sy[1]*y+sz[1]*z)*M-.39*k
    tmp[h+2]=Z
    x=u[0]/rx;y=u[1]/ry;z=u[2]/rz
    if(s!==1){x*=u[0]*u[0];y*=u[1]*u[1];z*=u[2]*u[2]}
    const a=1/sqrt(x*x+y*y+z*z+1e-15),nx=(sx[0]*x+sy[0]*y+sz[0]*z)*a,ny=(sx[1]*x+sy[1]*y+sz[1]*z)*a,nz=(sx[2]*x+sy[2]*y+sz[2]*z)*a
    const light=nx*.47+ny*.68+nz*.57,edge=max(0,-nx*.85+ny*.32-nz*.24)
    let sp=max(0,nx*.26+ny*.38+nz*.88);sp*=sp;sp*=sp;sp*=sp
    tmp[h+3]=.51+.59*max(0,light+.12)+edge*edge*.36+gloss*sp*sp
   }
   for(let j=0;j<f.length;j+=3){
    const a=f[j]*4,h=f[j+1]*4,l=f[j+2]*4,ax=tmp[a],ay=tmp[a+1],bx=tmp[h],by=tmp[h+1],cx=tmp[l],cy=tmp[l+1]
    const e=bx-ax,d=by-ay,m=cx-ax,o=cy-ay,ar=e*o-d*m
    if(ar<.000001)continue
    const x0=max(0,Math.ceil(min(ax,bx,cx))),x1=min(n-1,max(ax,bx,cx)|0),y0=max(0,Math.ceil(min(ay,by,cy))),y1=min(n-1,max(ay,by,cy)|0)
    const uz=tmp[h+2]-tmp[a+2],vz=tmp[l+2]-tmp[a+2],us=tmp[h+3]-tmp[a+3],vs=tmp[l+3]-tmp[a+3]
    const dx=o/ar,dy=-m/ar,ex=-d/ar,ey=e/ar
    for(let Y=y0;Y<=y1;Y++){
     let u=dx*(x0-ax)+dy*(Y-ay),v1=ex*(x0-ax)+ey*(Y-ay),index=n*Y+x0
     for(let X=x0;X<=x1;X++,index++,u+=dx,v1+=ex){
      if(u<-.0001||v1<-.0001||u+v1>1.0001)continue
      let z=tmp[a+2]+u*uz+v1*vz
      if(z<depth[index])continue
      depth[index]=z
      const L=tmp[a+3]+u*us+v1*vs,shine=max(0,L-1.09)*136
      color[index]=0xff000000|(min(255,b*L+shine+max(0,1-L)*14)<<16)|(min(255,g*L+shine)<<8)|min(255,r*L+shine)|0
     }
    }
   }
  }
  function bone(a,b,r,color,sh=soft,rz=r){
   let d=sub(b,a),Y=unit(d),X=unit(cross(Y,abs(Y[2])>.98?[0,1,0]:[0,0,1])),Z=cross(X,Y)
   part(mul(add(a,b),.5),r,Math.hypot(...d)*.53+r*.34,rz,color,[X,Y,Z],sh)
  }
  const skin=0xffae75,hair=0x241a28,suit=0x233b73,pants=0x1d2d55,white=0xf6f8ff,black=0x121524,red=0xf32524
  let lean=tilt*(1-flop),wob=sin(7*t),panic=abs(lean),victory=win?min(win*2,1):0
  let pop=fall?.48*sin(PI*dis):victory*.15*abs(sin(6*t))
  const hip=[lean*.24+dir*flop*.19,.865-.12*panic+.018*wob-.67*flop+pop,0]
  const torso=rot(-lean*.91-.05*sin(4*t)-dir*flop*.88,-lean*.23+.09*sin(t*2),-.065-flop*.53)
  const body=(x,y,z)=>add(hip,vec(torso,x,y,z))
  for(let sign of [-1,1]){
   let u=sign,slip=max(0,-u*lean),kick=slip*slip*.33
   let foot=[u*(.305+.12*sin(t*3.45+u)+.56*panic+.24*flop),.109+kick+pop+flop*(.56+u*.21+.14*sin(t*10)),.065+.16*sin(t*3+u*1.3)+flop*.64]
   let knee=[u*(.24+.28*panic+.17*flop)+lean*.18,.535-.1*panic+pop-.15*flop+.7*kick,.176+.13*sin(t*3+u)+.28*flop]
   bone(body(.125*u,.04,0),knee,.128,pants)
   bone(knee,foot,.101,0x263761)
   part(knee,.108,.113,.12,0x23345f)
   let shoe=rot(-u*(slip*.7+.15),u*(.35+panic*.4),-.12-.96*flop-.7*slip)
   let toe=(x,y,z)=>add(foot,vec(shoe,x,y,z))
   part(toe(0,-.062,.05),.123,.04,.236,0x101321,shoe,square)
   part(toe(0,0,.07),.12,.095,.21,0x252332,shoe,soft,.78)
   for(let j=0;j<3;j++)part(toe(0,.085-j*.006,.06+j*.027),.071,.009,.009,0x504958,shoe,tiny)
   if(fall||kick>.11)for(let j=0;j<6;j++)part(toe(0,-.105,-.111+j*.066),.103,.01,.016,0x383641,shoe,square)
  }
  part(body(0,.055,0),.246,.17,.158,pants,torso,soft)
  part(body(0,.352,0),.268,.39,.177,suit,torso,soft)
  part(body(0,.488,.125),.179,.25,.081,white,torso,soft)
  for(let u of [-1,1]){
   bone(body(.225*u,.652,.09),body(.045*u,.156,.145),.085,0x34518f,soft,.054)
   bone(body(.096*u,.705,.143),body(.05*u,.562,.19),.054,white)
   part(body(u*.211,.212,.117),.069,.018,.022,0x172a57,torso,square)
   const shoulder=body(u*.252,.59,0)
   let a=.035+sin(t*5+u*2)*.14+u*lean*.56+.32*panic+flop*.92+victory*1.03-input*u*.09
   const elbow=add(shoulder,[u*.366*cos(a),.368*sin(a),-.06+.08*sin(t*3+u)])
   const b=a+.275+sin(6*t+u)*.25+.18*panic
   const wrist=add(elbow,[u*.342*cos(b),.354*sin(b),.107])
   bone(shoulder,elbow,.116,suit);part(shoulder,.133,.123,.132,suit)
   part(elbow,.097,.099,.102,suit);bone(elbow,wrist,.092,0x28427a)
   const basis=rot(b*u,0,0),hand=(x,y,z)=>add(wrist,vec(basis,x*u,y,z))
   part(wrist,.047,.09,.095,white,basis,square)
   const palm=hand(.099,0,0)
   part(palm,.102,.093,.058,skin,basis,soft)
   for(let j=-1;j<=2;j++){
    let y=(j-.5)*.041
    bone(hand(.14,y,0),hand(.259-abs(y)*.69,y*1.68,.023),.023,skin)
   }
   bone(hand(.075,.041,.023),hand(.124,.144,.065),.032,skin)
   if(u===1&&!fall){
    let bag=rot(.23*sin(6*t)+lean*.48,.36*sin(t*3.4))
    let bp=(x,y,z)=>add(palm,vec(bag,x,y,z))
    for(let j of [-1,1])bone(bp(.072*j,.0,0),bp(.072*j,-.135,0),.016,0x342737)
    bone(bp(-.08,0,0),bp(.08,0,0),.02,0x382533)
    part(bp(0,-.277,0),.24,.17,.07,0x472b2b,bag,block,.2)
    part(bp(0,-.196,.056),.24,.09,.028,0x653c2a,bag,block)
    for(let j of [-1,1])part(bp(.132*j,-.269,.084),.023,.036,.012,0xffbc35,bag,square)
   }
  }
  for(let j=0;j<2;j++)part(body(0,.1+.117*j,.175),.019,.019,.012,black)
  part(body(0,.606,.218),.062,.065,.045,red,torso,square)
  let tp=body(0,.606,.215),swing=-.17-.1*sin(t*5)-.33*lean
  for(let i=1;i<=6;i++){
   const q=i/6
   let p=body(swing*q+.055*sin(t*7-q*6)*q,.606-.41*q+.12*q*sin(t*4+q),.23+.208*q)
   bone(tp,p,.034+q*.021,red,square,.019);tp=p
  }
  const neck=body(0,.97,.02),head=combo(torso,rot(lean*.44+.048*sin(4*t),lean*.36+.16*sin(3*t),.035+.08*panic))
  const H=(x,y,z)=>add(neck,vec(head,x,y,z))
  part(H(0,.071,-.053),.392,.398,.335,hair,head,round,.27)
  part(neck,.355,.387,.322,skin,head,soft)
  for(let u of [-1,1]){
   part(H(.356*u,-.04,0),.082,.103,.066,skin,head)
   part(H(.384*u,-.04,.055),.041,.062,.021,0xeb7950,head)
   part(H(.322*u,.13,.07),.053,.174,.107,hair,combo(head,rot(-.2*u)))
   part(H(.229*u,-.115,.264),.083,.037,.032,0xf87d62,head)
   part(H(.145*u,.042,.299),.124,.113,.046,0xffffff,head,round)
   let gaze=.145*u+lean*.04,blink=(t%3.6)<.1&&!fall?.007:.052
   part(H(gaze,.026,.344),.039,blink,.015,black,head)
   part(H(gaze+.012,.04,.359),.012,.014,.006,white,head)
   part(H(.156*u,.189,.266),.118,.029,.024,hair,combo(head,rot(-.24*u)),soft)
   if(fall<.28){
    const R=combo(head,rot(u*.05)),c=H(.15*u,.032,.361)
    for(let v of [-1,1]){
     part(add(c,vec(R,0,.106*v,0)),.147,.016,.018,black,R,square)
     part(add(c,vec(R,.134*v,0,0)),.016,.11,.018,black,R,square)
    }
    bone(H(.282*u,.068,.357),H(.382*u,.03,.083),.015,black)
   }
  }
  if(fall<.28)part(H(0,.048,.364),.041,.014,.013,black,head)
  part(H(0,-.063,.344),.057,.052,.048,0xff9566,head)
  let open=fall?.115:win?.068:.043+.061*panic+.011*(1+sin(5*t))
  part(H(0,-.202,.283),.134,open,.033,0x5d1a29,head,soft)
  part(H(0,-.202+open*.54,.311),.109,open*.24,.012,white,head,soft)
  part(H(0,-.202-open*.5,.31),.07,open*.27,.009,0xf35564,head,soft)
  for(let j=-3;j<=3;j++){
   let q=j/3,r=combo(head,rot(-.57+q*.44+.1*sin(t*6+j),.34*q,.27))
   part(H(.298*q,.355-.113*q*q,.132+.036*cos(j*4)),.101+.028*cos(j*1.4),.184+.018*sin(j*8),.14,0x281e2a,r,medium,.36)
   part(H(.29*q-.068,.303-.06*q*q,.237),.074,.119,.065,0x30202c,r,medium,.44)
  }
  this.c.putImageData(this.image,0,0)
  this.head=projection(neck)
  return this.canvas
 }
}
scope.Skater=Skater
})(globalThis)
