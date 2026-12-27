// Texture sheets are shared by the WebGL and Canvas renderers.
function canvas(w,h=w) {
 const el=document.createElement('canvas')
 el.width=w; el.height=h
 return el.getContext('2d')
}
function grain(ctx,amount,seed=76) {
 const {width,height}=ctx.canvas
 const img=ctx.getImageData(0,0,width,height)
 for(let i=0;i<img.data.length;i+=4) {
  seed=(Math.imul(1664525,seed)+1013904223)>>>0
  const delta=amount*(seed/4294967296-.5)
  for(let k=i;k<i+3;k++)img.data[k]+=delta
 }
 ctx.putImageData(img,0,0)
}
function rect(c,color,x,y,w,h) {
 c.fillStyle=color
 c.fillRect(x,y,w,h)
}
function canopy(seed){
 const c=canvas(160)
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const clusters=[]
 for(let i=0;i<58;i++){
  const a=rand()*Math.PI*2,r=Math.sqrt(rand())
  const x=78+Math.cos(a)*r*54,y=81+Math.sin(a)*r*55
  clusters.push({x,y,r:10+rand()*14})
 }
 clusters.sort((a,b)=>b.y-a.y)
 for(const {x,y,r} of clusters){
  c.fillStyle=y>95?'#214728':'#427131'
  c.beginPath();c.arc(x,y,r*.83,0,7);c.fill()
  for(let k=0;k<105;k++){
   const a=rand()*Math.PI*2,t=Math.sqrt(rand())*r
   const u=Math.cos(a)*t,v=Math.sin(a)*t
   const light=42-(y-70)*.26-(u+v)*.56+rand()*22
   c.fillStyle='hsl('+(110-light*.39)+' 51% '+light+'%)'
   c.fillRect(x+u,y+v,1+rand()*3,1+rand()*3)
  }
 }
 return c.canvas
}
export const leaves=[canopy(27),canopy(42),canopy(85)]
function road() {
 const c=canvas(1024)
 c.scale(1024/120,1024/120)
 c.translate(60,60)
 rect(c,'#515865',-60,-60,120,120)
 for(let i=0;i<4;i++){
  // Each corner includes a curb, a service alley and a strip of tactile paving.
  rect(c,'#d7d4ce',10,10,50,50)
  rect(c,'#aaa79e',14,14,46,46)
  for(let x=10;x<=60;x+=1.65) {
   rect(c,'#67574025',10,x,50,.087)
   rect(c,'#67574025',x,10,.087,50)
  }
  for(const n of [0,1]){
   c.save()
   if(n)c.transform(0,1,1,0,0,0)
   rect(c,'#303442',9.48,10,.53,50)
   rect(c,'#f8f9e6',10,10,.25,50)
   rect(c,'#e1af41',11.8,11.8,.44,49)
   rect(c,'#e3c057',10,15,2,.46)
   rect(c,'#eee8d9',8.89,12,.16,48)
   for(let y=23;y<60;y+=8)rect(c,'#1e2635',9.58,y,.35,1.3)
   c.restore()
  }
  rect(c,'#efb559',-.14,11,.28,49)
  for(let y=22;y<60;y+=7) {
   for(const x of [-4.6,4.6])rect(c,'#fffdf5',x,y,.19,3.4)
  }
  for(let x=-8.6;x<9;x+=1.07)rect(c,'#f4f3ec',x,12,.62,5.2)
  rect(c,'#fffefb',0,18.6,8.9,.48)
  for(let x of [2.3,6.75]){
   rect(c,'#f8f8f2',x-.14,26,.28,5)
   c.beginPath();c.moveTo(x-1,27.2);c.lineTo(x,24);c.lineTo(x+1,27.2);c.closePath();c.fill()
   if(x===6.75){rect(c,'#f8f8f2',x,28,1.05,.31);rect(c,'#f8f8f2',x+.9,27.5,.31,1.3)}
  }
  for(let x of [-7.8,-6,-3.2,-1.5,1.5,3.2,6,7.8])rect(c,'#1a233313',x,20,.4,40)
  c.rotate(Math.PI/2)
 }
 grain(c,20)
 return c.canvas
}
function roof(helipad=false){
 const c=canvas(512)
 rect(c,'#b5babe',0,0,512,512)
 for(let x=0;x<=512;x+=32) {
  rect(c,'#68727766',x,0,1,512)
  rect(c,'#68727766',0,x,512,1)
 }
 for(let i=0;i<4;i++) {
  rect(c,'#e9e8df',0,0,512,6)
  rect(c,'#34405086',7,6,498,5)
  rect(c,'#858d94',15,25,483,4)
  rect(c,'#f2f2f3',14,22,483,3)
  c.translate(512,0);c.rotate(Math.PI/2)
 }
 if(helipad) {
  c.fillStyle='#606f73';c.beginPath();c.arc(256,256,179,0,7);c.fill()
  c.lineWidth=7;c.strokeStyle='#fff5c8';c.stroke()
  c.font='bold 200px sans-serif';c.fillStyle='#ffdf49';c.textAlign='center';c.fillText('H',256,326)
 }else{
  for(let y of [54,118])for(let x=55;x<405;x+=63) {
   rect(c,'#4b5562',x+7,y-8,48,48)
   rect(c,'#e6e6de',x,y,48,48)
   c.fillStyle='#3e4447';c.beginPath();c.arc(x+24,y+24,18,0,7);c.fill()
   for(let k=0;k<16;k++)rect(c,'#999b9777',x+5,y+7+2*k,38,1)
  }
  rect(c,'#656970',68,163,10,244);rect(c,'#f4f2ee',66,163,8,244)
  rect(c,'#656970',68,404,339,10);rect(c,'#ebe9e6',66,405,338,8)
  rect(c,'#f3eeee',397,382,57,54)
 }
 grain(c,13)
 return c.canvas
}
function landscape(park){
 const c=canvas(512)
 if(park){
  rect(c,'#7e9e52',0,0,512,512)
  c.strokeStyle='#e5d5b1';c.lineWidth=26;c.beginPath()
  c.moveTo(342,0);c.bezierCurveTo(302,215,154,216,0,250)
  c.moveTo(300,116);c.bezierCurveTo(281,326,400,318,512,394)
  c.moveTo(302,220);c.lineTo(214,512);c.stroke()
 }else{
  rect(c,'#dabc9e',0,0,512,512)
  for(let j=0;j<512;j+=16){
   rect(c,'#907b6e',0,j,512,.82)
   rect(c,'#907b6e',j,0,.82,512)
  }
 }
 grain(c,park?48:19)
 return c.canvas
}
function water(){
 const c=canvas(512)
 rect(c,'#368b9e',0,0,512,512)
 for(let i=0;i<5500;i++){
  let x=(i*217.72)%512,y=(i*93.21+17*Math.cos(i))%512
  rect(c,i%4?'#10496721':'#c4f4ff65',x,y,4+16*Math.sin(i*3.13),1.1)
 }
 grain(c,8)
 return c.canvas
}
function sign(text,subtitle,color,ink='#fff'){
 const c=canvas(512,160)
 rect(c,color,0,0,512,160)
 rect(c,ink,8,8,496,3);rect(c,ink,8,149,496,3)
 c.fillStyle=ink;c.textAlign='center'
 c.font='900 76px "Hiragino Kaku Gothic ProN",sans-serif'
 c.fillText(text,256,94,456)
 c.font='bold 31px sans-serif';c.fillText(subtitle,256,134,456)
 return c.canvas
}
function storefront() {
 const c=canvas(512,128)
 rect(c,'#212d3b',0,0,512,128)
 for(let x=0;x<510;x+=64) {
  rect(c,'#78959d',x,0,4,128)
  rect(c,'#fff3bd',x+10,12,43,4)
  rect(c,'#395466',x+5,27,58,82)
  rect(c,'#b8d7e4',x+5,66,58,3)
  for(let i=0;i<8;i++)
   rect(c,['#e9b564','#c79c65','#bc5d41','#ebb781'][i%4],x+7+i*7,84+(i%3)*4,5,14)
  rect(c,'#ffe3a8',x+5,100,58,3)
 }
 return c.canvas
}
function coach(){
 const c=canvas(512,96)
 rect(c,'#dfdfdc',0,0,512,96)
 rect(c,'#51a637',0,66,512,11)
 rect(c,'#677984',0,88,512,8)
 for(let i=0;i<4;i++) {
  let x=i*128+6
  rect(c,'#848889',x,7,35,80)
  rect(c,'#d1d6d8',x+1,9,33,77)
  rect(c,'#737982',x+17,9,1,77)
  for(let k of [3,20])rect(c,'#213b4c',x+k,19,12,34)
  rect(c,'#4e9a28',x+1,66,33,11)
  rect(c,'#213746',x+42,16,77,42)
  for(let k=0;k<3;k++)rect(c,'#365466',x+45+k*25,19,21,28)
  rect(c,'#f9ebbc',x+47,20,65,2)
 }
 return c.canvas
}
export const facades={
 glass:[4,8,570,514,18,4],
 office:[631,15,621,515,18,4],
 flats:[3,632,621,469,11,3],
 brick:[633,638,596,429,15,3]
}
export const signs=[
 ['芝公園','SHIBA PARK','#136998'],['東京駅','TOKYO STATION','#1c699b'],
 ['東京珈琲','TOKYO COFFEE','#874132'],['さくら薬局','SAKURA PHARMACY','#078b79'],
 ['中華そば','自 家 製 麺','#c73829'],['星野書店','HOSHINO BOOKS','#173d6c'],
 ['青空百貨店','AOZORA','#f4bd3d','#222c50'],['スカイホテル','SKY HOTEL','#323b54'],
 ['東京電機','TOKYO DENKI','#dc3723'],['緑町商店街','MIDORICHO','#13736d']
]
export const textures={
 street:road(),park:landscape(true),square:landscape(false),roof:roof(),pad:roof(true),water:water(),shopfront:storefront(),coach:coach()
}
signs.forEach((args,i)=>textures['sign'+i]=sign(...args))
const atlas=new Image()
const contexts={}
for(let [key,[,,,height]] of Object.entries(facades)){
 let c=contexts[key]=canvas(512,height)
 textures[key]=c.canvas
 rect(c,'#6c869a',0,0,512,height)
}
export const ready=loadAtlas()
function loadAtlas(){
 atlas.src='facades.webp'
 return atlas.decode().then(()=>{
  for(let [key,[x,y,w,h]] of Object.entries(facades))contexts[key].drawImage(atlas,x,y,w,h,0,0,512,h)
 }).catch(()=>{})
}
export const sky=new Image()
sky.src='sky.webp'
