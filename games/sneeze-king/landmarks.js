import {Vector3,Quaternion} from './vendor/three.module.min.js'

const up=new Vector3(0,1,0)
const vermilion='#ef421c', ivory='#fff9ef', steel='#c7d2dc'
const directions=[-1,1]

// A beam stores the endpoints for Canvas and a single rotation for the instance buffer.
export function beam(part,owner,a,b,width,color,detail=0) {
 const delta=new Vector3().subVectors(b,a)
 const length=delta.length()
 const o=part('beam',(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,length,width,color,detail,owner)
 o.from=new Vector3(o.x-delta.x/2,a.y,o.z-delta.z/2)
 o.to=o.from.clone().add(delta)
 o.rotation=new Quaternion().setFromUnitVectors(up,delta.normalize())
 o.span=Math.hypot(delta.x,delta.z)
}

export function broadcastTower(part,item,east) {
 const x=east?-20:-25
 const point=(a,y,b)=>new Vector3(x+a,y,b)
 const stations=east?
  [[0,34],[54,30],[104,25],[155,21],[205,18],[252,16],[295,14],[337,12],[367,11],[400,10],[445,9],[477,7],[494,5]]:
  [[0,34],[24,25],[46,20],[66,16],[84,13],[102,11],[120,10],[144,9],[165,8],[184,7],[204,6],[224,5],[246,4],[261,3]]
 const core=item('tower',x,4,0,41,8,41,east?steel:'#f2e8da',720)
 const box=(y,w,h,color,l=w)=>part('box',x,y,0,w,h,l,color,0,core)
 function band(y,w,h,color){
  const deck=box(y,w,h,color)
  if(color==='#356187')deck.texture='glass'
  return deck
 }
 function collider(y,w,h){
  // Hidden collision volumes follow the tapered shaft and share the same destruction ID.
  const c=item('volume',x,y,0,w,h,w,core.color,core.mass)
  c.id=core.id
 }
 for(let i=1;i<stations.length;i++){
  const [y0,r0]=stations[i-1],[y1,r1]=stations[i]
  const col=east?steel:((y0>=165&&y0<204)||y0>=246?ivory:vermilion)
  const width=east?2.6:Math.max(1.28,3.4-i*.18)
  collider((y0+y1)/2,r0+r1,y1-y0)
  for(const a of directions)for(const b of directions){
   const start=point(a*r0,y0,b*r0),end=point(a*r1,y1,b*r1)
   const opposite=a===b?point(-a*r0,y0,b*r0):point(a*r0,y0,-b*r0)
   const high=a===b?point(-a*r1,y1,b*r1):point(a*r1,y1,-b*r1)
   beam(part,core,start,end,width,col)
   beam(part,core,end,high,width*.58,col)
   beam(part,core,start,high,width*.51,col)
   beam(part,core,opposite,end,width*.51,col)
   if(!east&&i<8){
    const middle=start.clone().lerp(high,.5)
    beam(part,core,middle,end.clone().lerp(high,.5),.63,col,1)
    beam(part,core,middle,start.clone().lerp(opposite,.5),.63,col,1)
   }
  }
 }
 if(east){
  box(239,10,478,steel)
  for(const [h,w] of [[345,45],[450,29]]){
   band(h-9,w*.76,6,steel);band(h-3,w*.9,6,'#356187')
   band(h+3,w,6,ivory);band(h+9,w*1.05,6,'#356187')
   band(h+13,w*1.08,2,ivory)
   collider(h,w,23)
  }
  for(let i=0;i<7;i++)box(504+i*20,6-i*.68,20,ivory)
  collider(564,5,140)
 }else{
  box(74,5.4,137,'#c7381b')
  for(const [y,w,h,color] of [
   [140,32,5,vermilion],[145,36,5,ivory],[151,39,7,'#356187'],[156,40,3,ivory],
   [159,31,3,vermilion],[248,17,4,ivory],[252,18,4,'#356187'],[256,16,4,ivory]
  ])band(y,w,h,color)
  collider(150,38,20);collider(252,18,12)
  for(let i=0;i<8;i++){
   const width=5.1-i*.52
   box(265.5+i*9,width,9,i%2?ivory:vermilion)
   if(i<5)box(268+i*9,width+1.8,1.4,vermilion)
  }
  collider(297,4,72)
 }
}

export function viaduct(part,item){
 const deck=item('bridge',0,13,0,120,2.5,10,'#9aa6ac',2000)
 for(const side of directions){
  part('box',0,14.5,side*4.7,120,1.32,.45,'#d2d4d3',0,deck)
  part('box',0,13.2,side*5,120,.6,.14,'#5b7676',1,deck)
  for(const rail of directions)part('box',0,14.43,side*2.25+rail*.75,120,.35,.14,'#5f5d59',1,deck)
 }
 for(let x of [-45,-15,15,45]){
  item('pillar',x,6,0,2,12,4,'#b8b7b2',1800)
  part('box',x,11,0,3.5,2,8,'#b8b7b2',1,deck)
  part('box',x,17.4,-4.6,.2,6.5,.2,'#5a626b',2,deck)
  part('box',x,20.5,0,.2,.2,9.4,'#5a626b',2,deck)
 }
}

// A train belongs to the cell containing its carriage centre, even across a tile seam.
export function trainCars(x,z){
 const cars=[]
 for(let i=0;i<6;i++){
  cars.push({kind:'train',texture:'coach',x,y:16.54,z:z+2.25,w:19.6,h:3.72,l:3.32,
   color:'#dfe4e7',mass:2000,detail:1,id:'train:'+z+':'+x+':'+i})
 }
 return cars
}

export function updateTrain(tile,time){
 const first=20*time+40
 const pass=Math.round((tile.x-first+50)/720)
 const engine=first+pass*720
 for(let i=0;i<tile.cars.length;i++){
  const car=tile.cars[i]
  car.x=engine-i*20
  car.hidden=car.x<tile.x-60||car.x>=tile.x+60
 }
}
