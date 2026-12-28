'use strict';
const canvas=document.getElementById('field'),ctx=canvas.getContext('2d'),sky=new Image();
sky.src='orbit.webp';
const TAU=Math.PI*2,rand=(lo,hi)=>lo+(hi-lo)*Math.random(),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(x,y,t)=>x+(y-x)*t;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W,H,D,F;
function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight;D=Math.min(W,H);F=Math.min(H*1.16,W*.98);
 const dpr=Math.min(2,devicePixelRatio||1,Math.sqrt(2900000/(W*H)));
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineJoin="round";ctx.lineCap="round";
}
window.addEventListener("resize",resize);resize();
const sprites={};
function glow(x,y,rx,ry,col,alpha=1,angle=0){
 if(rx<=0||ry<=0||alpha<=0)return;
 let pic=sprites[col];
 if(!pic){
  pic=sprites[col]=document.createElement('canvas');pic.width=pic.height=128;
  let c=pic.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
  for(let [s,a] of [[0,'ff'],[.12,'ce'],[.24,'8a'],[.5,'33'],[.78,'0a'],[1,'00']])g.addColorStop(s,col+a);
  c.fillStyle=g;c.fillRect(0,0,128,128);
 }
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(alpha);ctx.translate(x,y);if(angle)ctx.rotate(angle);ctx.drawImage(pic,-rx,-ry,2*rx,2*ry);ctx.restore();
}
function circle(x,y,r,c,line=0){
 ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,TAU);
 if(line){ctx.strokeStyle=c;ctx.lineWidth=line;ctx.stroke()}else{ctx.fillStyle=c;ctx.fill()}
}
function line(x,y,X,Y,col,k=1){
 ctx.strokeStyle=col;ctx.lineWidth=k;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke();
}
function ray(x,y,X,Y,red,k){
 const color=red?'#ff220c':'#00aaff';
 line(x,y,X,Y,color+'33',k*5);line(x,y,X,Y,color+'ac',k*2);line(x,y,X,Y,red?'#ffdec3':'#e1ffff',k);
 glow(X,Y,k*6,k*6,color,.95);
}
function lamp(x,y,r,col,roll,boost,t){
 const blue=col==='cyan'||col==='thrust',c=blue?'#008aff':'#ff1e09';
 if(col==='thrust'){
  const len=r*(7.8+Math.sin(49*t)*.44+boost*4);
  ctx.save();ctx.translate(x,y);ctx.rotate(roll*.23);
  glow(0,len*.38,r*2.2,len,c,.94);
  ctx.globalCompositeOperation="lighter";
  let g=ctx.createLinearGradient(0,0,0,len);
  g.addColorStop(0,'#d8ffff');g.addColorStop(.2,'#14cfff');g.addColorStop(.47,'#0077ff88');g.addColorStop(1,'#003cff00');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-r*.88,0);ctx.lineTo(-r*.83,len*.21);ctx.lineTo(.1*r,len);ctx.lineTo(r*.83,len*.21);ctx.lineTo(r*.88,0);ctx.fill();ctx.restore();
 }
 glow(x,y,r*4.4,r*4.4,c);glow(x,y,r*6.8,r*.68,c,.8,-roll);
 circle(x,y,r,blue?'#3ce9ff':'#ff5418');circle(x,y,r*.67,'#fff9de');
 if(col==='core'){circle(x,y,r*1.15,'#ff941b',2);glow(x,y,r*3,r*3,'#ff660d',.8+Math.sin(10*t)*.2)}
}
const palette=new Map();
function tint(c,l,f){
 const v=Math.round(l*24),key=c*512+v+64*f;
 if(!palette.has(key)){
  let ch=x=>Math.min(255,(x&255)*v/24+f*64+4)|0;
  palette.set(key,'rgb('+ch(c>>16)+','+ch(c>>8)+','+ch(c)+')')
 }
 return palette.get(key)
}
// Camera projection, depth ordering, normal lighting
const sceneCanvas=ctx;
function drawMesh(obj,t,ctx=sceneCanvas){
 const {kind,u,v,z,scale=1,yaw=0,pitch=0,roll=0}=obj,model=Fleet[kind];
 const cs=Math.cos(roll),sn=Math.sin(roll),ca=Math.cos(pitch),sa=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
 const a=cy*cs+sy*sa*sn,b=-cy*sn+sy*sa*cs,c=sy*ca,d=ca*sn,e=ca*cs,f=sa,g=-sy*cs+cy*sa*sn,h=sy*sn+cy*sa*cs,j=cy*ca;
 const ox=u*W,oy=v*H,skewX=(.5-u)*W/F*.18,skewY=(v-.39)*H/F*.28;
 function project(pt){
  let x=pt[0],y=pt[1],q=pt[2],dz=g*x+h*y+j*q,zoom=F*scale/Math.max(.5,z+scale*dz);
  pt.x=ox+(a*x+b*y+c*q+dz*skewX)*zoom;
  pt.y=oy-(d*x+e*y+f*q+dz*skewY)*zoom;
  pt.z=dz;pt.zoom=zoom;
 }
 for(let pt of model.verts)project(pt);
 for(let fc of model.faces){let sum=0;for(let pt of fc.points)sum+=pt.z;fc.z=sum/fc.points.length+fc.bias}
 model.faces.sort((a,b)=>b.z-a.z);
 const flash=Math.ceil(clamp((obj.flash||0)*16,0,2));ctx.lineWidth=kind==='player'?.65:.47;
 for(const face of model.faces){
  const [x,y,n]=face.n;
  let nx=a*x+b*y+c*n,ny=d*x+e*y+f*n,nz=g*x+h*y+j*n;
  if(nz>0){nx=-nx;ny=-ny;nz=-nz}
  const l=.58+Math.max(0,-nx*.29+ny*.78-nz*.38)*.76+Math.max(0,nx*.66+ny*.27+nz*.22)*.21;
  ctx.fillStyle=ctx.strokeStyle=tint(face.c,l,flash);
  ctx.beginPath();for(let co of face.points)ctx.lineTo(co.x,co.y);
  ctx.closePath();ctx.fill();ctx.stroke();
 }
 for(let {p,r,color} of model.lights){project(p);lamp(p.x,p.y,Math.max(.92,r*p.zoom),color,roll,obj.boost||0,t)}
}
const stars=Array.from({length:315},()=>({x:rand(-1,1),y:rand(-1,1),z:rand(.03,1),l:rand(.25,1)}));
function homeFX(t){
 ctx.clearRect(0,0,W,H);if(reduced)return;
 for(let i=0;i<68;i++){
  let p=stars[i],z=p.l,a=.5+.5*Math.sin(t*(1+z)+p.x*90),r=.5+z*.8;
  if(p.x>.1&&p.y>.05){
   let x=((p.x+1-t*.035*(z+.3)%1)%1)*W,y=((p.y+t*.022*(z+.3))%1)*H;
   glow(x,y,7*r,3*r,'#ff4a0b',a,-.53);line(x-3*r,y+1.65*r,x,y,'rgba(255,176,93,'+a+')',r);
  }else{let x=(p.x+.99)%1*W,y=(p.y+.99)%1*H;glow(x,y,5*r,5*r,'#69bcff',a*.55);circle(x,y,r*.75,'rgba(214,245,255,'+a+')')}
 }
}
function makeRocks(){return Array.from({length:22},()=>({kind:'rock',scale:rand(.2,1.65),x:rand(.29,.6)*(Math.random()<.5?-1:1),y:rand(-.44,.57),z:rand(8,180),rot:rand(-1.45,1.45),pitch:rand(0,TAU),roll:rand(0,TAU),yaw:rand(0,TAU)}))}
function space(g,dt){
 const {p,time:t}=g,sw=Math.max(W,H*1.777)*(1.26-.045*(p.spin>0?Math.sin(Math.PI*p.spin/.46):0)),sh=sw/1.777;
 if(sky.naturalWidth){
  ctx.save();ctx.translate(W/2,H/2);ctx.rotate(g.tilt);
  ctx.drawImage(sky,-sw*.5-g.camX*D*.43,-sh*.51-g.camY*D*.4,sw,sh);ctx.restore()
 }
 else{ctx.fillStyle='#010615';ctx.fillRect(-32,-32,W+64,H+64)}
 const x0=W*(.5-g.camX*.86),y0=H*(.39-g.camY*.8);
 let speed=p.boost*.63+(1-p.v)*.25+(g.burst>0?.93:.31)+Math.max(0,1.8-t)*.56;
 if(reduced)speed*=.35;
 for(const s of stars){
  s.z-=dt*speed*.64;
  if(s.z<.02){s.x=rand(-.8,.8);s.y=rand(-.71,.71);s.z=1}
  let x=s.x*W/s.z,y=s.y*H/s.z;
  if(x+x0<0||x+x0>W||y+y0<0||y+y0>H)continue;
  let k=1+speed*.023/s.z;
  line(x+x0,y+y0,x*k+x0,y*k+y0,s.l>.77?'#a1e1ffd9':'#609dca88',s.l*(1.45-s.z*.7));
 }
 for(let r of g.rocks){
  r.z-=dt*(g.burst>0?85:30+29*p.boost);
  if(r.z<6){r.z=rand(132,191);r.x=rand(.24,.56)*Math.sign(Math.random()-.5);r.y=rand(-.44,.55)}
  r.roll+=dt*r.rot;r.yaw+=dt*r.rot*.63;r.u=.5+r.x*84/r.z-g.camX*1.4;r.v=.4+r.y*84/r.z-g.camY*1.4;
  if(r.u>-.1&&r.u<1.1&&r.v>-.12&&r.v<1.12)drawMesh(r,t)
 }
}
function drawRing(a,t){
 const x=a.u*W,y=a.v*H,r=a.r*D;
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=clamp((4.65-a.age)*2);
 circle(0,0,r,'#18ffa516');circle(0,0,r,'#16ffc43b',10);
 circle(0,0,r,'#85ffcf',2.1);circle(0,0,r*.86,'#23ffbc9e',1.2);
 for(let k=0;k<6;k++){
  let w=k*TAU/6+t*.84;
  ctx.beginPath();ctx.arc(0,0,r*1.08,w,w+.54);ctx.lineWidth=3;ctx.strokeStyle='#00ffc3';ctx.stroke();
  glow(Math.cos(w)*r,Math.sin(w)*r,r*.42,r*.42,'#12ffa9',.8)
 }
 ctx.fillStyle='#90ffdf';ctx.strokeStyle='#001829';ctx.lineWidth=3;
 ctx.font='italic bold '+clamp(D*.019,12,16)+'px Sport, sans-serif';ctx.textAlign='center';
 ctx.strokeText('BOOST',0,-r*1.2-4);ctx.fillText('BOOST',0,-r*1.2-4);
 ctx.restore()
}
function drawTrail(p){
 for(let side of [-1,1]){
  let prev;
  for(let q of p.trail){
   let k=1-q.age/.23,s=F*.405/q.z;
   let x=q.u*W+side*s*Math.cos(q.roll),y=q.v*H-side*s*Math.sin(q.roll)+s*1.18+q.age*D*.56;
   if(prev){ctx.globalAlpha=k*.52;line(...prev,x,y,'#028bff',k*s*.92);line(...prev,x,y,'#82ffff',k*s*.28)}
   prev=[x,y]
  }
 }
 ctx.globalAlpha=1;
}
function render(g,dt){
 const {p,time:t}=g;
 ctx.save();if(g.shake>0&&!reduced)ctx.translate(rand(-1,1)*g.shake,rand(-1,1)*g.shake);
 space(g,dt);
 for(let e of g.enemies.slice().sort((a,b)=>b.z-a.z)){
  let r=e.scale*F/e.z,x=e.u*W,y=e.v*H;
  glow(x,y,r*3,r*1.6,'#325dd2',.6);drawMesh(e,t);
  if(e.kind!=='boss'){
   if(e.hp<e.max&&e.hp>0){line(x-r,y-r-6,x+r,y-r-6,'#481221',3);line(x-r,y-r-6,x-r+r*2*e.hp/e.max,y-r-6,'#ff5d34',2)}
   if(e.cool<.48&&e.cool>0)glow(x,y,r*2.75,r*2.75,'#ff2b0a',.85);
  }
  if(e===g.target){
   let k=Math.max(21,r*(e.kind==='boss'?1.18:2.28));
   for(let a of [-1,1])for(let b of [-1,1]){
    line(x+a*k*.9,y+b*k*.3,x+a*k*.9,y+b*k*.54,'#67f9ff',1.6);
    line(x+a*k*.6,y+b*k*.54,x+a*k*.9,y+b*k*.54,'#67f9ff',1.6)
   }
   circle(x,y,Math.max(6,k*.22),'#67f9ff',1)
  }
 }
 if(g.gate&&!g.ending)drawRing(g.gate,t);
 if(g.laser){
  let L=g.laser,fire=L.ttl<.45,ratio=clamp(1-(L.ttl-.45)/1.35);
  const x=L.x*W,y=L.y*H,r=L.rad*D,sx=L.boss.u*W,sy=L.boss.v*H;
  ctx.save();ctx.globalAlpha=fire?1:.72+.18*Math.sin(22*t);
  if(fire){ray(sx,sy,x,y,true,r*.54);glow(x,y,r*2,r*2,'#ff380b');circle(x,y,r,'#ff713caa');circle(x,y,r*.7,'#fff9dc')}
  else{
   ctx.setLineDash([12,6]);line(sx,sy,x,y,'#ff492c',2);ctx.setLineDash([]);
   circle(x,y,r,'#ff331832');circle(x,y,r,'#ff603c',3);circle(x,y,(2-ratio)*r,'#ff9761',2);glow(sx,sy,r*1.4,r*1.4,'#ff280d',ratio)
  }ctx.restore()
 }
 for(const b of g.shots){
  let v=clamp(b.t/b.life),q=clamp(v-.24);const at=m=>m*b.z/((1-m)*p.z+m*b.z);
  const tx=b.enemy.u*W,ty=b.enemy.v*H;
  for(let side of [-1,1]){
   let x=b.x*W+side*F*b.span*Math.cos(b.roll),y=b.y*H-side*F*b.span*Math.sin(b.roll);
   ray(mix(x,tx,at(q)),mix(y,ty,at(q)),mix(x,tx,at(v)),mix(y,ty,at(v)),false,Math.max(1.35,D*.004)*(1-v*.45)*(b.rapid?1.65:1))
  }
 }
 if(p.hp>0){
  drawTrail(p);
  ctx.save();if(p.inv>0&&g.burst<=0)ctx.globalAlpha=.7+Math.sin(t*34)*.25;
  drawMesh(p,t);ctx.restore();
  if(p.inv>0){circle(p.u*W,p.v*H,F*1.95/p.z,'#38cfff18');circle(p.u*W,p.v*H,F*1.95/p.z,'#65dbff9d',1.5)}
 }
 for(const b of g.bullets){
  let l=clamp(b.t/b.life),r=clamp(D*.015,6,16)*(.48+l*.8),x=mix(b.sx,b.tx,l)*W,y=mix(b.sy,b.ty,l)*H;
  if(l<.82&&b.aimed)circle(b.tx*W,b.ty*H,(1-l)*D*.035+9,'rgba(255,86,31,'+(.3+l*.6)+')',1.25);
  ray(mix(b.sx,b.tx,clamp(l-.1))*W,mix(b.sy,b.ty,clamp(l-.1))*H,x,y,true,r*.59);
  glow(x,y,r*3.4,r*3.4,'#ff1502');circle(x,y,r*.88,'#fd3215');circle(x,y,r*.59,'#fff5b0');circle(x,y,r*1.15,'#ff6038',1.2);
 }
 if(g.burst>0){
  let k=1-g.burst/1.4,r=(.02+1.9*k)*Math.max(W,H);
  ctx.globalAlpha=clamp(1-k);circle(p.u*W,p.v*H,r,'#00b3ff18');circle(p.u*W,p.v*H,r,'#acfaff',5);
  circle(p.u*W,p.v*H,r*.9,'#219aff',3);glow(p.u*W,p.v*H,r,r,'#007aff',.8);ctx.globalAlpha=1
 }
 for(let a of g.fx){
  let k=a.t/a.life,x=a.x*W,y=a.y*H,r=a.r*D;
  if(a.type==='flash'){
   glow(x,y,r*(1+k*1.5),r*(1+k*1.5),a.c,1-k);glow(x,y,r*2.4,r*.23,'#ff9009',1-k);
   if(k<.46)circle(x,y,r*(.35-k*.6),'#fff1b9');
   ctx.globalAlpha=(1-k)*.7;circle(x,y,r*(.36+k),a.c,2.5*(1-k));ctx.globalAlpha=1;
  }else if(a.type==='points'){
   ctx.fillStyle='#fff7bf';ctx.globalAlpha=clamp((1-k)*2);
   ctx.font='italic bold '+clamp(.025*D,14,23)+'px Sport, sans-serif';ctx.textAlign='center';ctx.strokeStyle='#060c21';ctx.lineWidth=3.4;
   ctx.strokeText(a.label,x,y);ctx.fillText(a.label,x,y);ctx.globalAlpha=1;
  }else{
   ctx.globalAlpha=1-k;line(x,y,x-a.vx*D*.035,y-a.vy*D*.035,a.c,r*(1-k)+.4);ctx.globalAlpha=1;
   if(r>1.5)glow(x,y,r*5,r*5,a.c,.58*(1-k))
  }
 }
 ctx.restore();
 if(g.hurt>0){
  const v=ctx.createRadialGradient(.5*W,.5*H,D*.21,.5*W,.5*H,Math.max(W,H)*.6);
  v.addColorStop(0,'#ff180000');v.addColorStop(1,'rgba(255,25,0,'+clamp(g.hurt*2.25)+')');ctx.fillStyle=v;ctx.fillRect(0,0,W,H)
 }
}
