import R from './vendor/rapier.js'
import {makeCity,V,cap,S,zone} from './world.js'
import {Quaternion} from './vendor/three.module.min.js'
export const H=1/90,MAX=3000/3.6,init=R.init()
const vec=(x=0,y=0,z=0)=>new V(x,y,z),rand=()=>Math.random()*2-1
const bounds=(p,o,r)=>Math.abs(p.x-o.x)<o.w*.5+r&&Math.abs(p.y-o.y)<o.h*.5+r&&Math.abs(p.z-o.z)<o.l*.5+r
// Slab test along the entire path for sub-frame impacts.
function sweep(a,d,o,r){
 let lo=0,hi=1,axis='y'
 for(const k of ['x','y','z']){
  let w=o[k==='x'?'w':k==='y'?'h':'l']*.5+r,m=a[k]-o[k]
  if(!d[k]){if(Math.abs(m)>w)return;continue}
  let t=(-w-m)/d[k],u=(w-m)/d[k]
  if(t>u)[t,u]=[u,t]
  if(t>lo){lo=t;axis=k} hi=Math.min(hi,u)
  if(hi<lo)return
 }
 return {axis,t:lo}
}
// 建物：この速さ(m/s)を超えると突き破れる。届かなければ壁ではね返る。塔・橋・山は壊れない
export const isBuilding=o=>o.kind==='glass'||o.kind==='shop'||o.kind==='home'
export const breakSpeed=o=>o.kind==='home'?105:o.kind==='shop'?145:o.kind==='glass'?265:o.mass>=400?Infinity:0
const pierceLoss={home:.9,shop:.85,glass:.74}
export class Game {
 constructor(notify){
  this.notify=notify;this.map=makeCity();this.world=new R.World({x:0,y:-9.81,z:0});this.world.timestep=H
  this.world.createCollider(R.ColliderDesc.cuboid(180000,1,180000).setTranslation(0,-1,0))
  this.hero=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,2.7,0).setAdditionalMass(60).lockRotations())
  this.pool=Array.from({length:58},()=>{
   let b=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setEnabled(false).setAngularDamping(.33))
   let c=this.world.createCollider(R.ColliderDesc.cuboid(.6,.6,.6).setRestitution(.45),b)
   return {b,c,alive:0}
  })
  this.cursor=0;this.doll=[];this.reset()
 }
 reset(){
  for(let d of this.doll)this.world.removeRigidBody(d.b)
  this.doll=[];for(let f of this.pool){f.b.setEnabled(false);f.alive=0}
  this.map.gone.clear();this.broken=new Map();this.dust=[];this.stop=0;this.lastStop=-5;this.p=vec(0,2.7,0);this.v=vec();this.hero.setEnabled(true);this.hero.setTranslation(this.p,true);this.hero.setLinvel(this.v,true)
  Object.assign(this,{time:0,dist:0,peak:0,height:0,air:0,breaks:0,combo:0,maxCombo:0,lastHit:-5,bonus:0,yaw:0,tilt:0,pitch:0,turn:0,spin:0,hit:0,cd:0,shock:0,zoom:0,roll:0,rollV:0,done:false,slide:0,bounce:0,sonic:false,boosts:0,groundGrace:0,impactGrace:0,zone:0,steps:0})
 }
 launch(q,wild){
  this.yaw=wild?rand()*1.7:0;this.pitch=wild?.17+Math.random()*.35:.275+.061*(1-q)
  let speed=wild?146:((q>=.95?857+(q-.95)*860:230+633*q)/3.6)
  this.v.set(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch)).multiplyScalar(speed)
  this.peak=speed*3.6;this.cd=.9;this.zoom=1;this.shock=1;this.exhaust=this.v.clone().normalize().negate();this.wave(7+25*q)
 }
 sneeze(ax,ay){
  if(this.cd>0||this.slide||this.done||this.time>174)return false
  const yaw=this.yaw+ax*.21,pitch=cap(this.pitch*.38+.125+ay*.34,-1.38,1.38)
  const n=vec(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
  // Nose vents along -n. Apply equal and opposite impulse to the 60 kg body.
  this.exhaust=n.clone().negate()
  this.hero.setLinvel(this.v,true);this.hero.applyImpulse(n.multiplyScalar(60*127),true)
  this.v.copy(this.hero.linvel()).clampLength(0,MAX)
  this.yaw=Math.atan2(this.v.x,-this.v.z);this.pitch=Math.asin(this.v.y/this.v.length())
  this.boosts++;this.cd=1.62;this.shock=1;this.zoom=1;this.wave(29)
  this.notify('boost');this.speedCheck();return true
 }
 speedCheck(){
  const speed=this.v.length();this.peak=Math.max(this.peak,speed*3.6)
  if(speed>=343&&!this.sonic){this.sonic=true;this.notify('sonic');this.shock=1}
  if(speed<315)this.sonic=false
 }
 wave(radius){
  let list=[]
  this.map.neighborhood(this.p,1,t=>{
   for(let o of t.items)if(!this.map.gone.has(o.id)&&o.mass<160&&!isBuilding(o)&&bounds(this.p,o,radius))list.push(o)
  })
  for(let o of list)this.smash(o,1)
 }
 fragment(o,k){
  let f=this.pool[this.cursor++%this.pool.length],b=f.b,s=isBuilding(o)?.7+Math.random()**2*2.3:cap(Math.cbrt(o.mass)*(.3+Math.random()*.43),.42,5)
  let dx=rand()*Math.min(8,o.w*.5),dz=rand()*Math.min(8,o.l*.5),m=Math.max(.6,Math.sqrt(o.mass)),v=this.v.length()
  f.x=cap(this.p.x,o.x-o.w*.5,o.x+o.w*.5)+dx;f.y=Math.max(1,Math.min(this.p.y+rand()*4+1,o.y+o.h/2));f.z=cap(this.p.z,o.z-o.l*.5,o.z+o.l*.5)+dz
  f.w=s;f.h=s*.63;f.l=s*.88;f.color=isBuilding(o)?['#cfd3d6','#8d959c',o.kind==='glass'?'#8fc4ea':'#c9b8a4'][(Math.random()*3)|0]:k%3===1?'#ffcf48':k%3===2?'#ebfeff':o.color;f.kind='chip'
  b.setEnabled(true);b.setTranslation(f,true);f.c.setHalfExtents({x:.5*s,y:.315*s,z:.44*s});f.c.setMass(1+o.mass*.15)
  let boost=Math.min(62,170/m)
  b.setLinvel(vec(rand()*boost+this.v.x*.4,9+Math.random()*boost,rand()*boost+this.v.z*.4),true)
  b.setAngvel(vec(rand()*13,rand()*12,rand()*6),true);f.alive=1.4+Math.random()*.65;f.check=k===0
 }
 smash(o,depth=0){
  if(this.map.gone.has(o.id)||o.mass>1000)return
  this.map.gone.add(o.id);this.breaks++;this.combo=this.time-this.lastHit<1.65?this.combo+1:1;this.lastHit=this.time
  this.maxCombo=Math.max(this.maxCombo,this.combo);this.bonus+=Math.floor((o.mass+120)*(1+Math.min(this.combo,24)*.1))
  for(let k=0;k<(o.mass>90?12:5);k++)this.fragment(o,k)
  if(!depth)this.notify('crash',o.mass)
  if(depth<2){
   let radius=cap(this.v.length()*.07+o.w*.37,6,36)/(1+depth*.52)
   this.map.neighborhood(o,1,t=>{for(let other of t.items)if(other.mass<155&&!isBuilding(other)&&!this.map.gone.has(other.id)&&bounds(o,other,radius))this.smash(other,depth+1)})
  }
 }
 puff(x,y,z,r,n,spread,color='#d9d2c6'){
  for(let i=0;i<n&&this.dust.length<70;i++)this.dust.push({x:x+rand()*spread,y:Math.max(1,y+rand()*spread*.45),z:z+rand()*spread,r:r*(.55+Math.random()*.7),t:0,life:.55+Math.random()*.6,u:rand()*9,v:3+Math.random()*7,s:rand()*9,color:i%3?color:'#f4efe6'})
 }
 // 建物を突き破る。当たった階は吹き飛び、下の階は残り、上の階は倒れて落ちる
 pierce(o){
  const top=o.y+o.h/2,force=this.v.length(),grow=Math.min(6,force*.012)
  const low=Math.max(3,Math.min(this.p.y-6-grow,top-3)),high=this.p.y+7+grow
  const [i,j]=o.id.split(':'),stump=[],upper=[]
  for(const q of this.map.cell(+i,+j).parts){
   if(q!==o&&q.owner!==o)continue
   const a=q.y-q.h/2,b=q.y+q.h/2
   const piece=(from,to)=>({...q,owner:null,y:(from+to)/2,h:to-from,roof:q===o?'roof':q.roof})
   if(q.h<5){if(b<=low+1)stump.push(piece(a,b));else if(a>=high)upper.push(piece(a,b))}
   else{if(a<low-.5)stump.push(piece(a,Math.min(b,low)));if(b>high+2)upper.push(piece(Math.max(a,high),b))}
  }
  const h=Math.hypot(this.v.x,this.v.z)||1
  this.broken.set(o.id,{o,low,high,stump,upper,t:0,body:{x:o.x,y:low/2,z:o.z,w:o.w,h:low,l:o.l},axis:vec(this.v.z/h,0,-this.v.x/h),q:new Quaternion(),drop:0})
  this.smash(o)
  for(let k=0;k<14;k++)this.fragment(o,k*3)
  this.puff(this.p.x,this.p.y,this.p.z,5,14,Math.min(o.w,o.l)*.5)
  this.v.multiplyScalar(pierceLoss[o.kind])
  this.rollV=rand()*9;this.hit=.5
  if(this.time-this.lastStop>.7){this.stop=o.kind==='glass'?.1:.06;this.lastStop=this.time}
  this.notify('pierce',o.mass)
 }
 collapse(dt){
  for(const b of this.broken.values()){
   if(!b.upper.length)continue
   b.t+=dt
   const t=Math.max(0,b.t-.12)
   b.drop=t*t*13;b.q.setFromAxisAngle(b.axis,Math.min(1.45,t*t*.42))
   if(b.drop>b.high-2){
    b.upper=[];this.puff(b.o.x,4,b.o.z,13,14,b.o.w*.8)
    const area={x:b.o.x,y:5,z:b.o.z}
    this.map.neighborhood(area,1,tile=>{for(const o of tile.items)if(o.mass<100&&!isBuilding(o)&&!this.map.gone.has(o.id)&&bounds(area,o,b.o.w*.75+6))this.smash(o,2)})
   }
  }
  for(let i=this.dust.length-1;i>=0;i--){const d=this.dust[i];d.t+=dt;d.x+=d.u*dt;d.y+=d.v*dt;d.z+=d.s*dt;if(d.t>=d.life)this.dust.splice(i,1)}
 }
 // 壊れない面に当たったとき。必ず外側で止め、壁に沿う向きへはね返す
 rebound(o,hit,next,delta){
  const {p,v}=this,R0=2.1,force=v.length(),half={x:o.w*.5+R0,y:o.h*.5+R0,z:o.l*.5+R0}
  let a=hit.axis
  if(bounds(p,o,R0-.001)){
   // すでに中にいる：いちばん近い面から外へ出す（下へは出さない）
   let bestD=Infinity
   for(const k of ['x','y','z']){const d=k==='y'?o.y+half.y-p.y:half[k]-Math.abs(p[k]-o[k]);if(d<bestD){bestD=d;a=k}}
   next.copy(p);next[a]=o[a]+(a==='y'||p[a]>=o[a]?1:-1)*(half[a]+.02)
  }else next.copy(p).addScaledVector(delta,Math.max(0,hit.t-.004))
  const out=next[a]>=o[a]?1:-1
  if(a==='y'){
   v.y=out>0?Math.max(11,Math.abs(v.y)*.5):-Math.abs(v.y)*.4
   v.x*=.9;v.z*=.9
   const h=Math.hypot(v.x,v.z)
   if(out>0&&h<17){v.x=Math.sin(this.yaw)*17;v.z=-Math.cos(this.yaw)*17} // 屋上で止まらず、端まで跳ねて落ちる
  }else{
   const s=a==='x'?'z':'x',push=Math.abs(v[a])
   const side=Math.abs(v[s])>push*.12?Math.sign(v[s]):Math.sign(p[s]-o[s])||1
   v[a]=out*Math.max(9,push*.3);v[s]=v[s]*.92+side*push*.45
   v.y=Math.max(v.y,Math.min(46,12+push*.14))
  }
  this.yaw=Math.atan2(v.x,-v.z)
  if(!this.impactGrace&&force>14){
   this.rollV=(Math.random()<.5?-1:1)*(8+Math.min(12,force*.05));this.hit=.56;this.impactGrace=.27;this.notify('bounce')
   if(isBuilding(o)){for(let k=0;k<6;k++)this.fragment(o,k*3);this.puff(next.x,next.y,next.z,2.6,6,4)}
  }
 }
 // A linked set of rigid bodies takes over when the last bounce becomes a slide.
 ragdoll(){
  this.slide=.001;this.hero.setEnabled(false);this.notify('land')
  let body=(n,p,r,parent,anchor)=>{
   let b=this.world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setLinearDamping(1.8).setAngularDamping(2).setCcdEnabled(true))
   this.world.createCollider(R.ColliderDesc.ball(r).setFriction(.9).setRestitution(.27),b)
   b.setLinvel(vec(this.v.x*.28+rand()*3,3+rand()*2,this.v.z*.28+rand()*3),true);b.setAngvel(vec(rand()*11,rand()*9,rand()*8),true)
   if(parent){
    let a=anchor.clone().sub(parent.p),c=anchor.clone().sub(p)
    this.world.createImpulseJoint(R.JointData.spherical(a,c),parent.b,b,true).setContactsEnabled(false)
   }
   let d={n,p,b,r};this.doll.push(d);return d
  }
  let root=this.p.clone();root.y=1.48
  const pos=(x,y)=>root.clone().add(vec(Math.cos(this.yaw)*x,y,Math.sin(this.yaw)*x))
  let core=body('Chest',root,.48)
  body('Head',pos(0,1.25),.86,core,pos(0,.49))
  for(let s of [-1,1]){
   let n=s===1?'R':'L'
   let a=body('Arm'+n,pos(.63*s,.08),.2,core,pos(.42*s,.17))
   body('Elbow'+n,pos(1.1*s,-.04),.19,a,pos(.84*s,0))
   let leg=body('Thigh'+n,pos(.3*s,-.53),.23,core,pos(.25*s,-.31))
   body('Knee'+n,pos(.41*s,-1.04),.22,leg,pos(.36*s,-.79))
  }
 }
 step(ax=0,ay=0){
  if(this.done)return
  const dt=H,{p,v,map}=this
  this.time+=dt;this.steps++
  for(let k of ['cd','hit','groundGrace','impactGrace'])this[k]=Math.max(0,this[k]-dt)
  this.shock=Math.max(0,this.shock-dt*1.66);this.zoom*=.957
  if(!this.slide){
   let speed=v.length(),horiz=Math.hypot(v.x,v.z)
   this.turn+=(ax-this.turn)*.088
   this.yaw+=this.turn*dt*(1.62-speed*.00086)
   this.tilt+=(this.turn-this.tilt)*.07
   // Lift is purchased with horizontal speed. Gravity still acts with the stick released.
   let pitch=Math.atan2(v.y,horiz)
   pitch=cap(pitch+ay*dt*1.12,-1.569,1.569)
   speed*=Math.exp(-dt*(.025+.045*Math.abs(ay)+.015*Math.abs(ax)))
   horiz=Math.cos(pitch)*speed
   v.set(Math.sin(this.yaw)*horiz,Math.sin(pitch)*speed,-Math.cos(this.yaw)*horiz)
   if(p.y>345)v.y-=Math.max(0,v.y)*dt*2.8+(p.y-345)*dt*.86
   if(this.time>174){v.y=Math.min(v.y,-(this.time-174)*131);v.x*=.96;v.z*=.96}
   v.clampLength(0,MAX);this.hero.setLinvel(v,true)
  }
  this.world.step();this.collapse(dt)
  for(let f of this.pool)if(f.alive>0){
   f.alive-=dt
   if(f.alive<=0){f.b.setEnabled(false);continue}
   let m=f.b.translation();f.x=m.x;f.y=m.y;f.z=m.z
   if(f.check&&this.steps%6===0&&f.y<22&&Math.abs(f.x-p.x)+Math.abs(f.z-p.z)<230){
    let tile=map.cell(Math.round(f.x/S),Math.round(f.z/S))
    for(let o of tile.items)if(o.mass<80&&!map.gone.has(o.id)&&bounds(f,o,1.6)){f.check=false;this.smash(o,2);break}
   }
  }
  if(this.slide){
   this.slide+=dt;this.p.copy(this.doll[0].b.translation());this.v.copy(this.doll[0].b.linvel())
   if(this.slide>1.9)this.done=true
   return
  }
  const next=vec().copy(this.hero.translation()),delta=next.clone().sub(p)
  const inHill=o=>((next.x-o.x)/(o.w*.5+2))**2+((next.y-o.y)/(o.h*.5+2))**2+((next.z-o.z)/(o.l*.5+2))**2<1
  v.copy(this.hero.linvel()).clampLength(0,MAX)
  this.pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));this.speedCheck()
  this.air+=dt
  this.rollV*=.978;this.roll+=this.rollV*dt
  if(Math.abs(this.rollV)<1){this.roll-=Math.round(this.roll/(Math.PI*2))*2*Math.PI;this.roll*=.93}
  map.neighborhood(p,1,t=>{
   for(const o of t.items){
    if(o.hidden||Math.abs(o.x-p.x)>o.w*.5+14||Math.abs(o.z-p.z)>o.l*.5+14)continue
    const rest=this.broken.get(o.id)
    if(!rest&&map.gone.has(o.id))continue
    const body=rest?rest.body:o
    const hit=sweep(p,delta,body,2.1)
    if(!hit||o.kind==='hill'&&!inHill(o))continue
    if(!rest&&v.length()>=breakSpeed(o)){
     if(isBuilding(o))this.pierce(o)
     else{
      this.smash(o);v.multiplyScalar(1-cap(o.mass*.00045,.004,.165))
      if(o.mass>90){v.y+=6;this.rollV=rand()*11;this.hit=.33}
     }
    }else{this.rebound(body===o?o:{...body,kind:o.kind,color:o.color,mass:o.mass},hit,next,delta);delta.copy(next).sub(p)}
   }
  },this.time)
  p.copy(next);this.zone=zone(Math.round(p.x/S),Math.round(p.z/S))
  this.height=Math.max(p.y,this.height);this.dist=Math.max(this.dist,Math.hypot(p.x,p.z))
  if(this.time>178.1){this.ragdoll();return}
  if(p.y<=1.65&&v.y<=0){
   p.y=1.65;let water=this.zone===6
   if(this.time>174||Math.abs(v.y)<10||v.length()<24||this.bounce>=4){this.ragdoll();return}
   v.y=Math.max(7,-v.y*(water?.72:.56));v.x*=.84;v.z*=.84
   this.bounce++;this.hit=.48;this.rollV=(Math.random()<.5?-1:1)*14;this.notify(water?'water':'bounce')
  }
  this.hero.setTranslation(p,true);this.v.clampLength(0,MAX)
 }
 get score(){return Math.floor(this.dist*2+this.peak+this.height*2+this.air*12+this.bonus)}
}
