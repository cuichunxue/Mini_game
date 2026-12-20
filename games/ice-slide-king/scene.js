(function(scope){
'use strict'
const {min,max,sin,cos,sqrt,PI,floor,abs}=Math,clamp=(v,a=0,b=1)=>max(a,min(v,b))
const rand=i=>{const f=sin(i*42.82613+31.1)*23294;return f-floor(f)}
function sprite(w,h,fn){
 const el=document.createElement('canvas');el.width=w;el.height=h;const c=el.getContext('2d')
 c.lineJoin='round';c.lineCap='round';fn(c,w,h);return el
}
function poly(c,col,...v){c.fillStyle=col;c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();c.fill()}
function line(c,col,r,...v){c.strokeStyle=col;c.lineWidth=r;c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.stroke()}
function oval(c,col,x,y,w,h){c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill()}
function rect(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function grad(c,y,h,...colors){let g=c.createLinearGradient(0,y,0,h);colors.forEach((p,i)=>g.addColorStop(i/(colors.length-1),p));return g}
function pine(id){
 return sprite(300,520,c=>{
  const b=id*77;rect(c,'#3c425c',141,324,17,186)
  for(let j=0;j<10;j++){
   let y=429-j*37,w=132-j*11+rand(b+j)*7
   let shade=grad(c,y-112,y+19,'#7aa0c6','#234e75','#102d51')
   poly(c,shade,150,max(2,y-124),150-w,y+8,150,y-13,150+w,y+4)
   for(let i=-5;i<6;i++){
    let u=i/5,x=150+w*u,Y=y-32+rand(i+b+j*12)*42-abs(u)*1.6
    let s=(j<8?1:.68),dx=i===0?1:Math.sign(i)
    poly(c,shade,150,max(3,Y-94*s),x+dx*8,Y,x+dx*2,Y-5,x-dx*7,Y+8,x-dx*12,Y-12,x-dx*22,Y-4)
    let xx=x-dx*6,yy=Y-13
    poly(c,u<0?'#89b5df':'#c2ddf6',150,max(3,yy-86*s),xx+dx*8,yy,xx,yy-1,xx-dx*9,yy+5,xx-dx*13,yy-7,xx-dx*24,yy-8)
    poly(c,u<-.2?'#d3eafd':'#ffffff',150,max(3,yy-87*s),xx+dx*9,yy-6,xx-dx*8,yy-8,xx-dx*16,yy-18)
   }
  }
  poly(c,'#e8f8ff',150,0,130,68,151,50,176,72)
  poly(c,'#fff',150,0,151,50,176,72)
 })
}
function cabin(id){
 return sprite(410,310,c=>{
  const wall=id?'#994834':'#86553a',beam='#4b2f2d'
  rect(c,beam,45,36,31,90);rect(c,'#fff',40,29,41,13)
  poly(c,wall,34,142,127,47,230,147,230,292,34,292)
  rect(c,'#5a3a31',225,136,155,156)
  for(let k=145;k<295;k+=12)line(c,'#3d233466',2,36,k,374,k)
  for(let u of [62,147,255,320]){
   for(let v of [149,227]){
    rect(c,beam,u-6,v-6,49,55);rect(c,'#ffba4e',u,v,37,44);rect(c,'#fff1a8',u+2,v+2,33,20)
    rect(c,beam,u+16,v,5,44);rect(c,beam,u,v+20,37,5)
    rect(c,'#eafaff',u-6,v+42,49,6)
   }
  }
  for(let x=24;x<385;x+=15)rect(c,beam,x,181,5,29)
  rect(c,'#6a3724',14,174,378,10);rect(c,'#fff',12,171,380,6)
  rect(c,beam,11,204,379,12)
  poly(c,'#391f28',0,152,126,21,293,21,410,152,228,152,125,59,16,158)
  poly(c,'#b2d2f4',0,134,126,7,289,7,410,134,236,134,125,40,0,152)
  poly(c,'#fff',2,129,125,6,295,6,407,126,237,125,125,25)
  oval(c,'#f9ffff',206,290,196,19)
 })
}
function snowPal(){
 return sprite(180,240,c=>{
  for(let u of [-1,1])line(c,'#784730',6,90,160,90+u*76,105,90+u*83,80)
  for(let [y,r] of [[169,63],[81,47]]){
   let g=c.createRadialGradient(109,y-14,6,92,y,r);g.addColorStop(0,'white');g.addColorStop(.65,'#ebf9ff');g.addColorStop(1,'#8ebee4')
   oval(c,g,90,y,r,r)
  }
  rect(c,'#dc2740',46,112,88,19);rect(c,'#ed3248',104,125,18,52)
  rect(c,'#132846',32,35,116,14);rect(c,'#1d3b62',57,0,66,41);rect(c,'#ff4338',57,24,66,11)
  for(let x of [73,107])oval(c,'#15335b',x,75,5,6)
  poly(c,'#ff832c',85,82,128,91,85,94);for(let y of [151,175,199])oval(c,'#354e75',89,y,5,5)
 })
}
function sign(str,goal=false){
 return sprite(512,136,(c,w,h)=>{
  rect(c,'#fff',0,0,w,h);rect(c,goal?'#e13129':'#12569d',5,6,w-10,h-12)
  for(let j=0;j<6;j++)for(let i=0;i<2;i++){
   rect(c,(i+j)%2?'#fff':'#193061',8+i*20,8+j*20,20,20);rect(c,(i+j)%2?'#fff':'#193061',464+i*20,8+j*20,20,20)
  }
  c.fillStyle='white';c.font='italic 1000 89px Arial,sans-serif';c.textAlign='center';c.fillText(str,256,100,381)
 })
}
function makeTextures(){
 const t=[pine(3),pine(7),pine(1),cabin(1),cabin(0),snowPal()]
 for(let i=1;i<=10;i++)t.push(sign(i===10?'GOAL':i*100+' m',i===10))
 return t
}
class Rink{
 constructor(surface,lake){
  this.el=surface;this.c=surface.getContext('2d',{alpha:false});this.lake=lake
  this.textures=makeTextures();this.small=this.textures.map(o=>sprite(Math.round(o.width/3),Math.round(o.height/3),(c,w,h)=>c.drawImage(o,0,0,w,h)));this.hero=new Skater();this.low=false;this.resize()
 }
 resize(){
  const w=this.el.clientWidth,h=this.el.clientHeight
  const scale=min(this.low?1:1.8,globalThis.devicePixelRatio||1,sqrt((this.low?720000:1610000)/(w*h)))
  this.w=this.el.width=Math.max(1,Math.round(w*scale));this.h=this.el.height=Math.max(1,Math.round(h*scale))
  this.hero.resize(Math.round(clamp(min(this.w*1.06,this.h*.77),256,this.low?370:590)))
  this.back=null
 }
 paintBack(){
  const H=this.h,W=this.w,l=this.lake,V=this.horizon
  const bw=max(W*1.035,V*2.46),bh=bw*941/1672
  this.back=sprite(W,H,c=>{
   rect(c,grad(c,0,H,'#0472cf','#abdfff','#fff','#3697e8','#0370dc'),0,0,W,H)
   if(l.width)c.drawImage(l,W/2-bw/2,V-bh*.738,bw,bh*1.008)
   rect(c,grad(c,V,H,'#dbf3ff14','#2d92e67e','#0664d8da','#0056ce'),0,V,W,H-V)
   for(let j=0;j<400;j++){
    let y=rand(j+11)**1.7*(H-V)
    rect(c,'#f4fcff2b',rand(j+9)*W,V+y,rand(j*7)*W*.1,.2+rand(j+1)*H*.001)
   }
  })
  this.bgReady=!!l.width
 }
 draw(s,clock,input,fall,win,still=false){
  const c=this.c,W=this.w,H=this.h,t=clock,hero=this.hero
  const dir=Math.sign(s.angle)||1,ending=fall||win
  const D=s.d+(ending?s.v*.5*(1-Math.exp(-ending*2)):0),speed=s.v*(ending?Math.exp(-ending*2):1)
  const rush=still?0:clamp(speed/61),launch=still?0:Math.exp(-t*3)
  const V=this.horizon=H*(W>H?.418:.424),f=H*(.92-.255*rush+.15*launch)
  const cam=s.x*.68+sin(D*.009)*.21,ox=W*.5-s.x*.016*H
  const viewY=2.13-.51*rush,depth=f*viewY/(H*.785-V)
  const X=(x,scale)=>ox+(x-cam)*scale
  const ground=z=>f/max(.01,z-D+depth)
  if(!this.back||!this.bgReady&&this.lake.width)this.paintBack()
  c.drawImage(this.back,0,0)
  c.save()
  if(fall>.78&&fall<1.12&&!still)c.translate(0,H*.016*sin(70*fall)*(1.12-fall)*3)
  // Lake glints, skate scratches and hairline cracks, all locked to world coordinates.
  c.lineCap='round'
  for(let j=0;j<(this.low?180:360);j++){
   let z=((rand(j)*77-D%77+77)%77)+1.46,sc=f/z,sc2=f/(z+rand(j+98)*5+.21)
   if(sc>H*.42)continue
   let x=(rand(7+j)-.5)*10.2,y=V+viewY*sc,px=X(x,sc)
   if(px<-W*.15||px>W*1.15)continue
   if(j%5===0){
    let h=.41*sc
    line(c,'#ffffff50',max(.5,sc*.006),px,y,px+.24*h,y-.08*h,px+.16*h,y-.16*h,px+h*.83,y-.25*h,px+1.2*h,y-.29*h)
    line(c,'#83e6ff88',max(.4,sc*.005),px+.16*h,y-.16*h,px-.1*h,y-.2*h)
   }else if(j%7===0){
    let r=sc*(.06+.06*sin(j+t*7))
    line(c,'#ffffffae',max(1,sc*.01),px-r,y,px+r,y)
    line(c,'#ffffffb0',max(1,sc*.008),px,y-r*.56,px,y+r*.56)
   }else line(c,j%3?'#d5faff71':'#074bb54a',max(.55,sc*(j%4===0?.017:.008)),px,y,X(x+.03,sc2),V+sc2*viewY)
  }
  // Pairs of markers at fixed intervals provide foreground parallax on narrow screens.
  for(let j=0;j<9;j++){
   const z=(floor(D/9)+j)*9,r=ground(z),q=ground(z+1.45)
   if(z<D-depth+1.15)continue
   for(let side of [-1,1]){
    let x=side*1.32
    poly(c,'#c6faff80',X(x,r),V+viewY*r,X(x+.108*side,r),V+viewY*r,X(x+.108*side,q),V+viewY*q,X(x,q),V+viewY*q)
   }
  }
  // Snowbanks on each shore
  for(let u of [-1,1]){
   let a=[ox,V,ox+u*W,V,ox+u*W,H]
   for(let j=0;j<34;j++){
    const z=floor(D/5)*5+j*5,sc=ground(z)
    a.push(X(u*(5.34+.6*rand(z+u)),sc),V+viewY*sc)
   }
   poly(c,grad(c,V,V+.17*H,'#b9dbf6','#e5f5ff','#ffffff'),...a)
  }
  // Static objects are sorted from the distant vista to the camera.
  const objects=[]
  const put=(x,z,h,tex,base=0)=>{let r=ground(z),l=X(x,r),hh=h*r,ww=hh*tex.width/tex.height
   if(z>D-depth+1.17&&l>=-ww*.58&&l<=W+.58*ww)objects.push({z,l,y:V+(viewY-base)*r,w:ww,h:hh,tex:hh<155?this.small[this.textures.indexOf(tex)]:tex,base})}
  let end=Math.floor((D+143)/4)
  for(let j=this.low?end-13:end;j>=end-38;j--){
   for(let u of [-1,1]){
    let id=2*j+u*.31,z=j*4+rand(id+3)*2
    let cluster=(j+(u>0?3:0))%8; if(cluster===4)put(11.3*u,z,5.9,this.textures[3+Math.round(rand(id))])
    else if(cluster!==5&&cluster!==3)put((6.65+rand(id)*5.4)*u,z,4+rand(id+20)*7,this.textures[Math.abs(j)%3])
    if(j%16===7)put(5.72*u,z,1.8,this.textures[5])
    if(j%2===0&&(!this.low||z-D<54))put(u*(16+rand(id+8)*8),z,10+rand(id+7)*6,this.textures[Math.abs(j+1)%3])
   }
  }
  for(let o of objects){
   c.globalAlpha=clamp(1.18-(o.z-D)/172,.18,1)
   oval(c,'#548cc044',o.l-.12*o.w,o.y-.006*o.h,.78*o.w,.05*o.h)
   c.drawImage(o.tex,o.l-o.w*.5,o.y-o.h,o.w,o.h)
   if(o.z-D<(this.low?28:55)){
    c.save();c.translate(o.l,o.y);c.scale(1,-.87);c.globalAlpha*=.18
    c.drawImage(o.tex,-o.w*.5,-o.h,o.w,o.h);c.restore()
   }
  }
  c.globalAlpha=1
  for(let u of [-1,1]){
   const m=u*4.16
   for(let j=end-4;j>=end-38;j--){
    const z=j*4,r=ground(z),q=ground(z+4),a=X(m,r),b=X(m,q),y=V+viewY*r,yy=V+viewY*q
    if(z<D-depth+1||min(a,b)>W+r||max(a,b)<-r)continue
    c.globalAlpha=clamp(1.17-(z-D)/128,.1,1)
    line(c,'#d3f6ff',max(1,r*.034),a,y,b,yy)
    if(j%3!==1)line(c,'#fff4a7',max(.7,r*.037),X(u*3.68,r),y,X(u*3.68,q),yy)
    for(let hh of [.32,.72]){
     poly(c,'#775044',a,y-hh*r,b,yy-hh*q,b,yy-(hh+.142)*q,a,y-(hh+.142)*r)
     line(c,'#f1fbff',max(1,.056*r),a,y-(hh+.142)*r,b,yy-(hh+.142)*q)
    }
    rect(c,'#704034',a-.075*r,y-1.01*r,.15*r,1.01*r)
    rect(c,'#b4724a',a-.061*r,y-.992*r,.067*r,.974*r)
    oval(c,'#fff',a,y-r,.107*r,.06*r)
    if(j%3===0){
     let color=j%6===0?'#f42333':'#1159e2',h=2.18
     line(c,'#fcfeff',max(1,r*.046),a,y-r,a,y-r*h)
     let str=sin(t*4+j)*.08,ex=a-u*.64*r
     poly(c,color,a,y-h*r,ex,y-(h+str)*r,ex+u*.16*r,y-(h-.24+str)*r,ex,y-(h-.48+str)*r,a,y-(h-.48)*r)
     oval(c,'#ffde38',a,y-h*r,.061*r,.061*r)
     rect(c,'#dcfaff38',a-.056*r,y,.11*r,1.3*r)
     poly(c,j%6===0?'#ff494132':'#3a79ee38',a,y+r*1.35,a-u*r*.56,y+r*1.46,a-u*r*.55,y+r*1.75,a,y+r*1.69)
    }
   }
  }
  c.globalAlpha=1
  for(let j=10;j>0;j--){
   let z=100*j,r=ground(z),x=X(0,r),y=V+viewY*r
   if(z<D-depth+1||z>D+124)continue
   c.globalAlpha=clamp(1.5-(z-D)/90,.25,1)
   if(j===5||j===10){
    for(let u of [-1,1]){
     rect(c,'#f9fdff',x+(u*3.64-.15)*r,y-5*r,.3*r,5*r)
     for(let e=0;e<5;e++)rect(c,j===10?'#e52d21':'#184f98',x+(u*3.64-.15)*r,y-(.5+e)*r,.3*r,.5*r)
    }
    c.drawImage(this.textures[j+5],x-3.82*r,y-5.64*r,r*7.64,1.64*r)
    line(c,'#ffffff',.14*r,x-3.68*r,y,x+3.68*r,y)
   }else{
    let sx=x+(j%2?-3.05:3.05)*r
    rect(c,'#d8f1ff',sx-.05*r,y-1.36*r,.1*r,1.36*r)
    c.drawImage(this.textures[j+5],sx-.897*r,y-1.7*r,1.794*r,.54*r)
   }
   c.globalAlpha=1
  }
  const anxiety=abs(s.angle),px=W<=H?W*(.5-.035*s.angle+.013*s.x):clamp(X(s.x,f/depth),W*.35,W*.65),py=H*(W>H?.788:.742)
  let size=min(H*.775,W*1.13)*(1+.025*sin(3*t)+.11*clamp(ending*2))
  if(W<=H)size=min(H*.706,W*(1.14-.095*anxiety))*(1+.028*clamp(ending*2))
  size*=1-.095*rush+.075*launch
  const u=size/3.88
  const sx=px-size*.5,sy=py-size*.732
  for(let j of [-1,1]){
   let a=px+u*j*(.31+.51*anxiety)
   let x=a+(a-ox)*1.15
   if(rush>.25){
    line(c,'#07dfff44',u*.15*rush,a,py,x,H*1.18)
    line(c,'#62faffaa',u*.073*rush,a,py,x,H*1.18)
   }
   line(c,'#cffaff61',u*.06,a,py,x,H*1.18)
   line(c,'#fff',u*.011,a,py,x,H*1.18)
  }
  const fig=hero.draw(t,s.angle,input,fall,win,dir)
  c.save();c.globalAlpha=.29;c.translate(0,2*py);c.scale(1,-1)
  c.drawImage(fig,sx,sy,size,size);c.restore()
  oval(c,'#003d895e',px-u*.075,py,u*.82,u*.118)
  oval(c,'#00307545',px,py,u*.61,u*.068)
  c.drawImage(fig,sx,sy,size,size)
  for(let j=0;j<72;j++){
   let a=(rand(j+9)+D*.092)%1,b=j%2===0?-1:1
   const x=px+u*b*((.32+.48*anxiety)+a*rand(j+9)*(.56+anxiety*.33+rush*.48))
   const y=py+u*((.14+.25*rush)*a-(.16+anxiety*.31+.22*rush)*sin(a*PI)*rand(j))
   c.globalAlpha=1-a
   if(rush>.3&&j%2===0)line(c,'#eafcffb8',.012*u,x,y,x+b*u*rush*.15,y+u*.09*rush)
   oval(c,'#faffff',x,y,.022*u*rand(j+11)+.5,.014*u+.5)
  }
  c.globalAlpha=1
  if(fall)this.fumble(c,fall,px,py,u,dir)
  if(win)this.confetti(c,win,W,H)
  this.weather(c,t,s.wind,speed,W,H,ox,V,still,D)
  c.restore()
 }
 fumble(c,a,X,Y,u,d){
  for(let i=0;i<22;i++){
   let side=i%2?-1:1,v=(2.25+rand(i)*1.93),vx=side*(.45+rand(3*i)*1.47)
   const t=max(0,a-i*.008),h=max(.025,1.21+t*v-2.55*t*t)
   const r=clamp(t/(1.6+rand(i)*.41)),hover=sin(t*5+i)*.133
   let q=i<2?h:max(.012,1.24+sin(PI*r)*(v-.9)-r*1.21+hover),x=X+u*(vx*t+.44*sin(i)-.2*d),y=Y-u*q
   if(i===0){x=X+u*(.88-1.38*t);y=Y-u*(max(.145,h))}
   if(i===1){x=X+u*d*1.08*t;y=Y-u*max(.054,h+.28)}
   c.save();c.translate(x,y);c.rotate((i===0?min(t,1.7):t)*(i===1?-7:5)+i*1.2);c.scale(u,u)
   if(i===0){
    rect(c,'#31202d',-.27,-.157,.54,.314);rect(c,'#74412e',-.25,-.142,.5,.14)
    for(let j of [-1,1])rect(c,'#ffce45',.168*j-.025,-.02,.05,.067)
    line(c,'#382335',.028,-.09,-.157,-.09,-.23,.09,-.23,.09,-.157)
   }else if(i===1){
    line(c,'#151a2d',.024,-.238,0,.238,0)
    for(let j of [-1,1]){c.lineWidth=.023;c.strokeStyle='#101528';c.strokeRect(j*.16-.139,-.091,.278,.182)}
   }else{
    c.scale(1,.15+.85*abs(sin(t*6+i)))
    rect(c,'#fefeff',-.1,-.15,.2,.3)
    for(let j=0;j<4;j++)rect(c,'#8faed5',-.07,-.09+j*.036,.14,.009)
    if(i%3===0)rect(c,'#e33035',.02,.067,.042,.045)
   }
   c.restore()
  }
  let p=clamp((a-.76)*1.56)
  if(p>0&&p<1){
   c.globalAlpha=1-p
   for(let i=0;i<80;i++){
    const k=i*2.4,h=p*(.6+rand(i)*2)
    oval(c,'#efffff',X+u*h*cos(k),Y-u*(h*abs(sin(k))-.38*p*p),u*(.02+.074*rand(i)),u*.033)
   }
   c.globalAlpha=1
  }
 }
 confetti(c,t,W,H){
  for(let i=0;i<135;i++){
   let p=(rand(i+2)*.63+t*.51)%1,x=rand(i+74)*W+sin(t*4+i)*42,y=H*(p*1.38-.37)
   c.save();c.translate(x,y);c.rotate(i+t*5)
   rect(c,['#ff404c','#ffe310','#fcfcfa','#1be291'][i%4],0,0,W*.009,H*.017);c.restore()
  }
 }
 weather(c,t,gust,speed,W,H,x,y,still,D){
  if(still)return
  const w=abs(gust)>0
  for(let i=0;i<68;i++){
   const k=(rand(i)+t*(.25+rand(i+50)*.55))%1
   let a=((rand(i+17)+k*(w?Math.sign(gust):.08)+1)%1)*W
   let b=w?rand(i+31)*H:k*H
   if(w)line(c,'#ffffffb0',H*.0025,a,b,a+H*.081,b+H*.003)
   else oval(c,'#fff9',a,b,1+rand(i)*H*.0024,1+rand(i)*H*.0024)
  }
  const v=clamp((speed-7)/54)
  if(!v)return
  // Snow rushes out from the vanishing point. Leave the face and HUD clear.
  for(let j=0;j<(this.low?52:92);j++){
   let t=(rand(j*8)+D*(.032+.025*rand(j+12)))%1
   let a=(j%2?1:-1),side=j%5!==0
   const tx=side?a*.55*W:(rand(j+14)-.5)*W,ty=side?(rand(j+35)*1.18-.47)*H:a*.63*H
   let near=.49+.56*t*t,far=near+(.05+.30*v)*(.27+rand(j+9))*near
   c.globalAlpha=(.22+.53*v)*sin(t*PI)*(.38+.62*rand(j+6))
   line(c,j%3?'#ffffff':'#80edff',max(1,H*.004*rand(j*5)*near),x+tx*near,y+ty*near,x+tx*far,y+ty*far)
  }
  c.globalAlpha=1
 }
}
scope.Rink=Rink
})(globalThis)
