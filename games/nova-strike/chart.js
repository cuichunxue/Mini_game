'use strict';
// Coordinates are in kilometres in each system's local navigation frame.
const Atlas=(()=>{
 const textures=Array.from({length:5},(_,i)=>{const img=new Image();img.src='p'+i+'.webp';return img});
 const systems=[
  {name:'ソル',feature:'環の惑星',base:'#020510',color:'#80dcff',bodies:[
   ['クロノス',[345,167,1260],241,0,'#ffb76e',-.29],
   ['アクア',[-130,-855,310],591,1,'#279aff'],
   ['イグニス',[-1160,260,730],214,2,'#ff5d32'],
   ['グレイシア',[-620,630,-680],198,3,'#6af5ff'],
   ['ネビュラ',[1150,-165,-680],308,4,'#b68aff']
  ]},
  {name:'ジェミニ',feature:'双子の太陽',base:'#010e1a',color:'#78ffe2',bodies:[
   ['セレネ',[-385,120,990],269,3,'#71ffe4'],
   ['ヴェスタ',[505,479,1150],186,2,'#ffc24d',.56],
   ['カリスト',[1120,-320,-286],376,4,'#52eadd'],
   ['エオス',[-135,-465,-1200],277,1,'#69f4bc'],
   ['テティス',[-1120,-245,-270],332,0,'#ffa54a',-.15]
  ]},
  {name:'アビス',feature:'ブラックホール',base:'#0e0317',color:'#f5a7ff',bodies:[
   ['ルビア',[459,-143,960],257,2,'#ff4c67'],
   ['ノクス',[1044,513,-23],223,3,'#e853ff',-.8],
   ['エクリプス',[410,-303,-1210],378,0,'#ac78ff',.24],
   ['オルクス',[-1080,317,-481],293,4,'#ed7b9f'],
   ['リュミエール',[-480,-782,768],384,1,'#9499ff']
  ]}
 ];
 // Recolour the texture once on load, leaving frame rendering to the GPU.
 const channels=[
  [[1,0,0],[0,1,0],[0,0,1]],
  [[1,0,0],[.43,.13,.64],[0,.83,.15]],
  [[.88,0,.51],[0,.57,0],[.57,.04,.71]]
 ];
 function texture(img,region){
  if(!region)return img;
  const cv=document.createElement('canvas');
  function paint(){
   const size=768;
   cv.width=cv.height=size;
   const c=cv.getContext('2d');c.drawImage(img,0,0,size,size);
   const pixels=c.getImageData(0,0,size,size),p=pixels.data;
   const [u,v,w]=channels[region];
   for(let i=0;i<p.length;i+=4){
    const r=p[i],g=p[i+1],b=p[i+2];
    p[i]=u[0]*r+u[1]*g+u[2]*b;p[i+1]=v[0]*r+v[1]*g+v[2]*b;p[i+2]=w[0]*r+w[1]*g+w[2]*b
   }
   c.putImageData(pixels,0,0);cv.ready=true
  }
  if(img.naturalWidth)paint();else img.addEventListener('load',paint,{once:true});
  return cv
 }
 systems.forEach((sys,j)=>{
  sys.worlds=sys.bodies.map(([name,pos,r,tex,color,ring],i)=>({name,pos,r,color,ring,i,img:texture(textures[tex],j),tex}));
 });
 return {systems,texture}
})();

const Chart=(()=>{
 const systems=Atlas.systems;
 let region,selected;
 const overlay=$('chart'),regions=$('regions'),list=$('destinations');
 function render(){
  const sys=systems[region],here=region===g.region;
  for(let i=0;i<systems.length;i++){
   const b=regions.children[i];b.setAttribute('aria-pressed',String(i===region));
   b.querySelector('small').textContent=(i===g.region?'現在地　':'')+g.log[i].size+'/5'
  }
  $('phenomenon').textContent=sys.feature;
  $('discoveries').textContent='発見済み　'+g.log.reduce((n,a)=>n+a.size,0)+' / 15';
  for(const w of sys.worlds){
   const el=list.children[w.i],pic=el.querySelector('canvas'),c=pic.getContext('2d');
   el.setAttribute('aria-pressed',String(w.i===selected));pic.style.color=w.color;
   c.clearRect(0,0,96,96);c.save();c.translate(48,48);
   if(w.img.naturalWidth||w.img.ready)c.drawImage(w.img,-36,-36,72,72);
   else{c.fillStyle=w.color;c.beginPath();c.arc(0,0,36,0,Math.PI*2);c.fill()}
   if(w.ring!==undefined){
    c.rotate(w.ring);c.strokeStyle=w.color;c.lineWidth=5;c.beginPath();c.ellipse(0,0,47,12,0,0,Math.PI);c.stroke()
   }
   c.restore();
   el.querySelector('b').textContent=w.name;
   el.querySelector('em').textContent=g.log[region].has(w.i)?'発見済み':'';
   const distance=Math.hypot(...w.pos.map((v,i)=>v-g.pos[i]))-w.r;
   el.querySelector('small').textContent=here?Math.round(distance).toLocaleString('ja-JP')+' km':'別星域'
  }
  $('plot').hidden=!here;
  $('depart').textContent=here?'自動飛行':'ワープして自動飛行';
  $('depart').title=sys.worlds[selected].name+'へ'
 }
 function button(parent,html,fn){
  const el=document.createElement('button');el.innerHTML=html;el.onclick=fn;parent.appendChild(el);return el
 }
 systems.forEach((sys,i)=>{
  const el=button(regions,'<b>'+sys.name+'</b><small></small>',()=>{
   if(region===i)return;
   region=i;selected=region===g.region?g.index:0;AudioFX.fx('ui');render()
  });
  el.style.setProperty('--accent',sys.color)
 });
 systems[0].worlds.forEach((_,i)=>button(list,'<canvas width="96" height="96" aria-hidden="true"></canvas><b></b><em></em><small></small>',()=>{
  selected=i;render();AudioFX.fx('ui')
 }));
 function open(){
  if(!g?.free||mode!=='play'||g.jump)return;
  clearInput();region=g.region;selected=g.index;mode='chart';render();
  $('game').inert=true;overlay.showModal();$('chartPanel').scrollTop=0;
  list.children[selected].focus({preventScroll:true});AudioFX.fx('ui')
 }
 function close(){
  if(mode!=='chart')return;
  $('game').inert=false;overlay.close();resume();Flight.wake()
 }
 function depart(auto){
  if(mode!=='chart')return;
  close();Flight.navigate(region,selected,auto)
 }
 $('chartClose').onclick=close;$('plot').onclick=()=>depart(false);$('depart').onclick=()=>depart(true);
 overlay.oncancel=e=>{e.preventDefault();close()};
 overlay.onclick=e=>{if(e.target===overlay)close()};
 overlay.onkeydown=e=>{if(e.code==='KeyM'){e.stopPropagation();e.preventDefault();if(!e.repeat)close()}};
 return {open,close}
})();
