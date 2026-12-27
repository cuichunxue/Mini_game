// Coordinates are metres. North is -Z. Tiles are deterministic, even when revisited.
import * as T from './vendor/three.module.min.js'
import {broadcastTower,beam,viaduct,trainCars,updateTrain} from './landmarks.js'
export const S=120, V=T.Vector3, cap=(x,a,b)=>Math.max(a,Math.min(x,b))
export const names=['東京・芝公園','港区・商店街','東京・住宅街','首都高速','都心・ビル街','隅田公園','隅田川','東京・丘陵地']
export const skyTree={i:-2,j:-27}
const palette=['#f75b46','#ffd448','#158cdb','#f9fbff','#fc9450','#38d2c3']
export function zone(i,j){
 const row=Math.abs(j)%49
 if(row===6)return 2
 if(row===19)return 4
 let k=Math.abs(j)+Math.floor(Math.abs(i)*.78)
 if(!k && !i)return 0
 if(row>=28&&row<31)return 6
 if(row===27)return 5
 if(row===31||row===32)return 4
 if(Math.abs(j)%49===15||Math.abs(i)%35===12)return 3
 k=k%49
 return k<5?1:k<11?2:k<24?4:k<28?5:k<33?2:k<39?7:k<41?5:k<46?4:1
}
const paint=['#e2e4e7','#f4f2ed','#263141','#bbc6cd','#94a7b0','#af3728','#f1b334','#254f68']
export function makeCity(){
 const cache=new Map(),gone=new Set()
 function cell(i,j){
  const id=i+':'+j
  if(cache.has(id))return cache.get(id)
  let seed=(Math.imul(i+3551,562473)^Math.imul(j+497,134781))>>>0
  function r(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const pick=a=>a[Math.floor(r()*a.length)],x=i*S,z=j*S,d=zone(i,j),parts=[],items=[],land=[]
  const rail=Math.abs(j)%49===6||Math.abs(j)%49===19
  const cars=rail?trainCars(x,z):null
  function part(kind,X,y,Z,w,h,l,color,detail=0,bind=null){
   let p={kind,x:X+x,y,z:Z+z,w,h,l,color,detail,owner:bind}
   if(kind==='land')land.push(p);else parts.push(p)
   return p
  }
  function item(kind,X,y,Z,w,h,l,color,mass,detail=0){
   let o=part(kind,X,y,Z,w,h,l,color,detail)
   o.mass=mass;o.id=id+':'+items.length;items.push(o);return o
  }
  function small(o,X,y,Z,w,h,l,c,detail=1,kind='box'){return part(kind,o.x-x+X,o.y+y,o.z-z+Z,w,h,l,c,detail,o)}
  function tree(a,b,h){
   const o=item('leaf',a,h*.74,b,h*.72,h*.76,h*.72,pick(['#47853a','#68953f','#377955','#578d39']),32,1)
   small(o,0,-h*.42,0,h*.063,h*.62,h*.063,'#735543')
   small(o,h*.16,h*.1,h*.075,h*.4,h*.45,h*.46,'#7dac43',2,'leaf')
  }
  function car(a,b,truck,y=0){
   const c=pick(paint),w=truck?2.8:2.17,l=truck?8.7:4.8
   const o=item('car',a,y+.85,b,w,1.13,l,c,truck?120:65,1)
   if(truck){
    small(o,0,1.52,.92,w,2.8,6.67,'#e8e9e4')
    small(o,0,1.14,-3.42,2.68,1.13,1.74,'#294355')
    small(o,0,1.73,-3.42,2.8,.22,1.82,c)
   }else{
    small(o,0,.9,.17,1.95,.76,2.83,'#284054')
    small(o,0,1.32,.17,1.98,.13,2.7,c)
    small(o,0,.91,.23,1.99,.82,.14,c,2)
   }
   for(const s of [-1,1]){
    for(const t of [-1,1])small(o,s*(w/2-.07),-.43,t*l*.315,.32,.74,.84,'#262932',2)
    small(o,s*w*.31,.14,l*.503,.55,.24,.08,'#d62226',2)
    small(o,s*w*.31,.14,-l*.503,.55,.24,.08,'#fffbda',2)
   }
   small(o,0,-.13,l*.505,.55,.27,.09,'#fcf5e2',2)
  }
  function sign(a,b,height,number,width=9){
   const o=item('sign',a,height,b,width,width*.31,.46,'#215a85',12,1)
   o.texture='sign'+number
   small(o,0,0,-.45,20.8,.32,.32,'#6c7781')
   for(const side of [-1,1])small(o,side*10.3,-height/2,-.25,.29,height,.29,'#768693')
  }
  function building(a,b,w,l,floors,type,s,t){
   const high=floors>18,home=type==='flats',store=d===1
   const height=floors*3.65
   const tint=pick(['#fffaff','#edf3fc','#d6e3f4','#fff4de','#e4e5e6','#f4f9ff'])
   const o=item(high?'glass':home?'home':'shop',a,height/2,b,w,height,l,tint,high?570:home?110:180)
   o.texture=high&&Math.abs(Math.floor(o.x+o.z))%3===1?'office':type
   const pad=high&&height>140&&r()<.32
   o.roof=pad?'pad':'roof'
   if(!pad){
    const capH=high?4+r()*7:2+r()*2
    const capW=w*(high?.6:.37),capL=l*.35
    small(o,w*.1,height/2+capH/2,l*.12,capW,capH,capL,high?'#8296a1':'#a4a6a2',1)
    small(o,w*.1,height/2+capH,l*.12,capW+.23,.36,capL+.23,'#d3d7d7',1)
    if(high&&r()<.45){
     small(o,0,height/2+capH+6,0,.68,12,.68,'#f8f5e5',1)
     small(o,0,height/2+capH+12,0,.82,2,.82,'#e55736',1)
    }
    for(let m=-1;m<=1;m++)small(o,m*w*.23,height/2+.66,-l*.29,w*.18,1.32,l*.16,'#d8d9da',2)
   }
   if(high){
    for(let dx of [-1,1])for(let dz of [-1,1])
     small(o,dx*w*.49,.3,dz*l*.49,1.1,height+.6,1.1,'#bfcad2',1)
    const step=3.65*(r()>.5?6:10)
    for(let y=step;y<height;y+=step)small(o,0,y-height/2,0,w+.4,.94,l+.4,'#748c9c',1)
   }
   if(store||high){
    const front=small(o,0,2.02-height/2,0,w+.12,4.04,l+.12,'#344750',1)
    front.texture='shopfront'
    small(o,0,4.18-height/2,0,w+.92,.46,l+.92,'#dadbda',1)
   }
   if(store){
    const number=2+Math.floor(r()*8),width=Math.min(14,w*.92)
    const board=small(o,0,6.43-height/2,-t*(l/2+.29),width,3.9,.55,'#e6e5e4',1)
    board.texture='sign'+number
    const side=small(o,-s*(w/2+.29),6.43-height/2,0,.55,3.9,Math.min(14,l*.92),'#f2eeeb',1)
    side.texture=board.texture
    const trim=pick(['#c44839','#1c6b58','#bf8541','#264669'])
    small(o,-s*(w/2+.82),4.3-height/2,0,1.82,.45,l,trim,2)
    if(r()<.39){
     const hoarding=small(o,0,height/2+3.3,0,width,4.7,.67,'#efe7e0',1)
     hoarding.texture='sign'+(2+Math.floor(r()*8))
     for(let k of [-1,1])small(o,k*width*.35,height/2+1,0,.24,2,.25,'#485364',1)
    }
   }
  }
  function junction(s,t){
   const o=item('signal',s*10.6,3.9,t*10.6,.32,7.8,.32,'#525c60',16,2)
   small(o,-s*2.5,2.6,0,5,.17,.17,'#647274',2)
   small(o,-s*4,2.6,.2,2.26,.84,.46,'#212f35',2)
   small(o,-s*4.66,2.6,.44,.48,.48,.1,'#3affb4',2)
   small(o,-s*3.28,2.6,.44,.48,.48,.1,'#a94633',2)
  }
  function bench(a,b){
   let o=item('seat',a,.98,b,6,.5,2.4,'#f7903c',12,1)
   small(o,0,.9,-1,6,1.48,.42,'#ffc058');for(let s of [-1,1])small(o,2*s,-.6,0,.38,1.1,1.88,'#324754')
  }
  function ground(a,b,w,l,c,y=.06){return part('land',a,y-.06,b,w,.12,l,c)}
  const base=ground(0,0,S,S,d===6?'#368b9e':d===7?'#65945a':d===0?'#dcba97':'#636872',0)
  if(d===6)base.texture='water'
  else if(d===0)base.texture='square'
  else if(d!==7&&d!==0)base.texture='street'
  if((i===1&&j===-4)||(i===skyTree.i&&j===skyTree.j)){
   ground(0,0,110,110,'#7fa353',.13)
   ground(0,0,72,72,'#bbb8aa',.18)
   for(let k=0;k<16;k++)tree(48*Math.cos(k*.3927),48*Math.sin(k*.3927),11+4*r())
   broadcastTower(part,item,i===skyTree.i)
  }else if(d===6){
   if(Math.abs(j)%49!==29){
    const bankSide=Math.sign(j)*(Math.abs(j)%49===28?-1:1)
    for(let side of [-1,1]){
     const width=(i%4===0?44:60)
     const center=side*(60-width/2)
     part('box',center,1,bankSide*53,width,3,14,'#858e95')
     part('box',center,2.6,bankSide*53,width,.2,13,'#cfbfaa')
     for(let k=0;k<3;k++)tree(center+width*(k-1)/3,bankSide*55,8+r()*5)
    }
   }
   if(i%4===0){
    if(Math.abs(j)%49!==29){
     const side=Math.sign(j)*(Math.abs(j)%49===28?-1:1)
     part('box',0,2.5,side*55,25,5,10,'#858e95')
    }
    const deck=item('bridge',0,4.8,0,25,3.4,S,'#5a6169',2000)
    part('box',0,6.55,0,.24,.1,S,'#e9b658',1)
    for(let s of [-1,1]){
     part('box',s*9.8,6.55,0,.24,.1,S,'#e4e7e5',1)
     part('box',s*11.8,7.1,0,.45,1.2,S,'#d1d7d9')
     for(let k=0;k<12;k++)part('box',s*4.5,6.55,k*10-55,.27,.1,5,'#f2efe5',1)
     item('pillar',s*11.8,29,0,2.2,58,3.6,'#e5e6e6',1500)
     for(let t of [-1,1])for(let k=1;k<=6;k++)
      beam(part,deck,new V(s*11.8,56-k*1.2,0),new V(s*11.8,7,t*k*9),.37,'#f3f4ef')
    }
    part('box',0,52,0,24,3,3.4,'#e8e7e6')
    part('box',0,28,0,24,1.4,3.4,'#dfe4e6')
    car(6,15,false,6.5)
   }
  }else if(d===7){
   for(let m=0;m<16;m++)tree(r()*108-54,r()*108-54,7+r()*15)
   if(r()<.47&&i!==0)item('hill',0,0,0,111,30+r()*60,110,pick(['#457960','#557c5b','#659358']),3000)
  }else{
   if(d!==0){
    for(let s of [-1,1])for(let t of [-1,1]){
     if(d===5){
      if(r()<.32){
       building(36*s,36*t,24+12*r(),26+10*r(),6+Math.floor(13*r()),pick(['office','flats']),s,t)
       for(let k=0;k<3;k++)tree(15*s,t*(23+k*13),9+r()*5)
      }else{
       ground(36*s,t*36,48,48,'#7ca358',.15).texture='park'
       bench(21*s,18*t)
       for(let k=0;k<9;k++)tree((17+39*r())*s,(20+36*r())*t,9+8*r())
       if(s===t&&r()<.38){
        const pond=item('pool',35*s,.38,35*t,17,.6,13,'#c4c3b8',70)
        small(pond,0,.38,0,16,.24,12,'#51a4af',0).texture='water'
        small(pond,0,2.4,0,.56,4,.56,'#d2f6ff')
       }
      }
      continue
     }
     if(d===3){
      tree(33*s,33*t,15)
      building(43*s,36*t,22,34,5+Math.floor(r()*5),'office',s,t)
      continue
     }
     const tower=d===4,home=d===2
     const twin=home||(!tower&&r()<.64)||(tower&&r()<.25)
     const parcels=twin?2:1
     for(let k=0;k<parcels;k++){
      const w=twin?15+r()*5:30+r()*12
      const l=(home?20:27)+r()*13
      const floors=tower?9+Math.floor(Math.pow(r(),2)* (twin?22:61)):
       home?3+Math.floor(r()*7):4+Math.floor(r()*8)
      const type=tower&&floors>18?'glass':home?'flats':pick(['office','brick','office','glass','flats'])
      const a=s*(twin?25+k*22:36),b=t*(35+(r()-.5)*(42-l))
      building(a,b,w,l,floors,type,s,t)
     }
     junction(s,t)
     tree(14*s,t*17,8+r()*3)
     tree(13*s,t*49,7+r()*4)
     if(home){
      item('wall',s*33,1,14*t,31,2,.54,'#c8bfb6',25,1)
      bench(s*15,t*23)
     }else if(!tower){
      item('table',s*12,1.2,t*32,2,.31,4,'#9f633e',8,2)
      for(let q=-1;q<2;q++)item('goods',s*12,1.9,t*32+q*1.3,1.1,1.1,1.1,pick(palette),2,2)
     }
    }
    if(d===3){
     for(let k=-2;k<=2;k++){
      car((r()>.5?-1:1)*(2.3+r()*4),k*20,r()>.45)
      car(k*3.8,52,r()>.6)
     }
    }else if(d!==5){
     car(6.8,23+r()*25,r()<.2)
     car(-6.8,-22-r()*26,false)
     car(2.25,-32,false)
    }
    if(d===1&&j%2===-1)sign(0,11,-12,1,15)
   }else{
    for(let s of [-1,1])for(let m=-2;m<=2;m++){tree(s*25,23*m,13);bench(s*18,23*m+3)}
    for(let k=-2;k<=2;k++)item('goods',k*3,1.4,-18,2.75,2.8,2.74,pick(palette),4)
    sign(0,8,-29,0,16)
   }
  }
  if(cars){
   viaduct(part,item)
   items.push(...cars)
   parts.push(...cars)
  }
  const medium=parts.filter(o=>o.detail<=1&&o.kind!=='volume')
  const coarse=medium.filter(o=>o.detail===0)
  const tile={id,x,z,d,items,parts:parts.filter(o=>o.kind!=='volume'),land,cars,medium,coarse}
  cache.set(id,tile)
  return tile
 }
 function neighborhood(p,range,fn,time,include=null){
  let i=Math.round(p.x/S),j=Math.round(p.z/S)
  for(let x=i-range;x<=i+range;x++)for(let z=j-range;z<=j+range;z++){
   if(include&&!include(x*S,z*S))continue
   const tile=cell(x,z)
   if(tile.cars&&time!==undefined)updateTrain(tile,time)
   fn(tile)
  }
 }
 function refresh(p){if(cache.size>1480)for(const [key,t] of cache)if(Math.abs(t.x-p.x)>S*16||Math.abs(t.z-p.z)>S*16)cache.delete(key)}
 return {cell,neighborhood,gone,refresh}
}
