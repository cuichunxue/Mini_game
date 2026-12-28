import {createPress} from './press.js'

import * as T from '../sneeze-king/vendor/three.module.min.js'
const $=id=>document.getElementById(id), V=T.Vector3, R=Math.random, clamp=(v,m=0,M=1)=>Math.min(M,Math.max(m,v)),money=n=>'¥'+Math.round(n).toLocaleString('ja-JP'),show=(h)=>{press.cancel();$('content').innerHTML=h;$('dialog').showModal()},bind=(id,f)=>$(id).onclick=f
let ac,on=false,noise,vol
function ping(f=640,d=.2){if(!on)return;let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.value=.09;g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.start();o.stop(ac.currentTime+d)}
function sound(){ $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3Z M17 8'+(on?'q4 4 0 8M20 5q6 7 0 14':'l5 8M22 8l-5 8')+'"/></svg>'}
sound();bind('sound',()=>{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();noise=ac.createBufferSource();let b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=R()-.5;noise.buffer=b;noise.loop=true;vol=ac.createGain();vol.gain.value=0;noise.connect(vol);vol.connect(ac.destination);noise.start()}on=!on;ac.resume?.();sound();ping()})
// 電話や画面切り替えで止まった音を戻す
addEventListener('pointerdown',()=>{if(on&&ac&&ac.state!=='running')ac.resume?.()},true)
bind('close',()=>$('dialog').close())
bind('help',()=>show('<h2>遊び方</h2><p>① 樹脂を長押し。昆虫が中央に来る少し前に離し、捕まえたら「樹脂で覆う」を押します。チャンスは3回。外れた滴をそのまま固めることもできます。</p><p>② 化石化と水洗いは自動。石を回して下側の厚さを確認。切断すると仕上げが12%進み、厚さは1.44mm減ります。</p><p>③ 長押しで研磨、離すと冷却。熱が100％になるか残り厚さがなくなると破損します。危ないときは石を回して別の面に。好きな所で鑑定できます。</p><p>④ 図鑑で成功と失敗を見比べよう。記録はこのブラウザに直近60件まで保存されます。</p><small>年代・価格・寸法はゲーム内の設定です。</small>'))
let log=[];try{log=JSON.parse(localStorage.amberLog||'[]')}catch{}
bind('album',()=>{
const board=[['琥珀の神','鑑定額',e=>e.cost,v=>money(v)],['大損王','失った額',e=>e.lost,v=>money(v)],['空気王','気泡の直径',e=>e.bubble,v=>v.toFixed(2)+' mm'],['欲張り王','破損時の仕上げ',e=>e.broken?e.percent:0,v=>v+'%'],['奇跡の職人','成功時の最小厚さ',e=>!e.bad?e.mm:0,v=>v.toFixed(2)+' mm']]
show('<h2>琥珀図鑑</h2><p>最高点 '+Math.max(0,...log.map(e=>e.score))+' 点　·　最近の '+log.length+' 件</p><h3>自分のランキング</h3>'+board.map(([name,what,fn,fmt],i)=>{
let entries=log.filter(e=>fn(e)>0).sort((a,b)=>(i===4?-1:1)*(fn(b)-fn(a))).slice(0,3)
return '<details><summary>'+name+' <b>'+(entries.length?fmt(fn(entries[0])):'未達成')+'</b></summary><small>'+what+'</small>'+entries.map((e,j)=>'<div>'+(j+1)+'位　'+e.name+'　'+fmt(fn(e))+'</div>').join('')+'</details>'}).join('')+
(log.length?['成功標本','珍しい失敗'].map((h,i)=>'<h3>'+h+'</h3><section>'+log.filter(e=>+e.bad===i).map(e=>'<article><img src="'+e.img+'">'+e.name+'<br>'+money(e.cost)+' · '+e.score+'点<br>'+e.line+(e.lost?'<br><small>損失 '+money(e.lost)+'</small>':'')+'</article>').join('')+'</section>').join(''):'<p>最初の琥珀を作ると、ここに記録されます。</p>'))})
let scene=new T.Scene(),cam=new T.OrthographicCamera(-2,2,2,-2,.1,50),renderer,stone,rock,base,mat,back,bugs,disc,water,fly,drop,frag,extra,limits,lights
cam.position.z=9
function resize(){if(!renderer)return;let w=innerWidth,h=innerHeight,k=Math.max(2.65,1.52*h/w)*(h<430&&h>w?1.24:1);Object.assign(cam,{top:k,bottom:-k,left:-k*w/h,right:k*w/h});cam.updateProjectionMatrix();renderer.setSize(w,h);scene.position.y=.02*k}
addEventListener('resize',resize)
function group(parent){let g=new T.Group();parent.add(g);return g}
function mesh(p,g,m,x=0,y=0,z=0){let a=new T.Mesh(g,m);p.add(a);a.position.set(x,y,z);return a}
const sphere=new T.SphereGeometry(1,18,14),dark=new T.MeshStandardMaterial({color:0x362011,metalness:.5,roughness:.32}),gold=new T.MeshStandardMaterial({color:0xca7720,metalness:.6,roughness:.24}),wing=new T.MeshPhongMaterial({color:0xeab556,transparent:true,opacity:.49,side:T.DoubleSide,shininess:70,depthWrite:false})
function oval(p,m,x,y,z,a,b,c){let o=mesh(p,sphere,m,x,y,z);o.scale.set(a,b,c);return o}
function line(p,points,m=dark,r=.009){let path=new T.CatmullRomCurve3(points.map(v=>new V(...v)));return mesh(p,new T.TubeGeometry(path,Math.max(4,points.length*2),r,4,false),m)}
const species=['トンボ','甲虫','アリ','ハチ','クモ','蚊']
function insect(p,t){
let g=group(p),wings=[];g.userData.wings=wings
let beet=t===1,sp=t===4,ant=t===2,bee=t===3
oval(g,dark,0,.17,0,.105,.155,.094);oval(g,dark,0,.34,0,.104,.093,.088)
for(let s of [-1,1]){
oval(g,beet?gold:dark,s*.077,.36,.04,.058,.063,.057)
if(t)line(g,[[s*.04,.39,0],[s*.12,.5,.035],[s*.2,.56,.02]],dark,.008)
for(let j=0;j<(sp?4:3);j++){let y=.24-j*.095,h=(sp?.42:.32)-j*(sp?.27:.32);line(g,[[s*.07,y,0],[s*.19,y+.018,-.04],[s*(sp?.45:.29),h,-.08],[s*(sp?.58:.37),h-.096,-.02]],dark,.012)}
if(!beet&&!ant&&!sp)for(let k=0;k<(t===5?1:2);k++){
let a=group(g);a.position.set(s*.06,.22-k*.09,.055);a.rotation.z=s*(k?-.26:.26);wings.push(a)
let L=(bee?.48:.78)*(k?.87:1),W=k?.105:.092
oval(a,wing,s*L/2,0,0,L/2,W,.014).renderOrder=1
let pt=(f,v)=>[s*L*f,W*Math.sqrt(Math.max(0,1-(2*f-1)**2))*v,.013]
for(let v of [-1,-.38,.35,1])line(a,Array.from({length:11},(_,i)=>pt(i/10,v)),dark,.004)
for(let j=1;j<12;j++)line(a,[pt(j/13,-1),pt((j+.6)/13,.1),pt(j/13,1)],dark,.0024)
}}
if(!t||t===5){for(let i=0;i<11;i++)oval(g,i%3?dark:gold,0,.037-i*.066,0,.052-i*.002,.05,.046-i*.001)}
else{oval(g,dark,0,-.16,0,ant?.127:.2,.26,.155);if(beet)for(let s of [-1,1])oval(g,gold,s*.106,-.135,.064,.102,.27,.103)
if(bee)for(let j=0;j<3;j++)oval(g,gold,0,-.055-j*.106,0,.204-Math.abs(j-1)*.016,.041,.164)}
return g}
function makeStone(){
stone=group(scene);bugs=group(stone);limits=[]
let seed=R()*6;let geom=new T.SphereGeometry(1,112,80),pos=geom.attributes.position
for(let i=0;i<pos.count;i++){let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),n=1+.043*Math.sin(5*x+2*y+seed)*Math.cos(4*z)+.03*Math.sin(y*6+z*2)+.013*Math.sin(x*11+z*6);pos.setXYZ(i,x*n*(1-.14*y),y*n*1.13,z*n*.85)}
geom.computeVertexNormals();base=pos.array.slice()
mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{worn:{value:Array.from({length:8},()=>new T.Vector4(0,0,0,0))},rough:{value:0},lit:{value:0},crack:{value:0}},vertexShader:'varying vec3 n,p;void main(){n=normalMatrix*normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec3 n,p;uniform float rough,lit,crack;uniform vec4 worn[8];
float hash(vec3 x){return fract(sin(dot(x,vec3(17.3,33.1,75.7)))*43758.54);}
void main(){vec3 N=normalize(n);float rim=pow(1.-abs(N.z),1.8);float noise=hash(floor(p*280.));float v=sin(14.*p.y+5.*sin(p.x*4.+p.z)+sin(p.z*19.));
float glint=pow(max(0.,dot(N,normalize(vec3(-.46,.62,.65)))),55.)+pow(max(0.,dot(N,normalize(vec3(.66,.32,.53)))),110.);
float scratch=pow(max(0.,sin(p.y*810.+4.*p.x+noise)),22.);
vec3 honey=mix(vec3(1.,.52,.035),vec3(1.,.87,.33),rim+v*.18);
float a=rough*(1.-lit*.76);for(int i=0;i<8;i++){a*=1.-worn[i].w*.78*smoothstep(.42,.93,dot(normalize(p),-worn[i].xyz));}vec3 c=mix(honey,vec3(.42,.24,.11)+noise*.24+v*.08+scratch*.23,a);
float split=crack*step(abs(p.x-.23*p.y-.055*sin(p.y*15.)-.015*sin(p.y*52.)),.019);
gl_FragColor=vec4(c+glint*(1.5-a)+rim*.33+split,clamp(.13+rim*.79+glint+a*.9+split,0.,1.));}`})
back=new T.ShaderMaterial({side:T.BackSide,vertexShader:mat.vertexShader,fragmentShader:`varying vec3 n,p;void main(){float z=abs(normalize(n).z);float f=sin(p.x*12.+sin(p.y*9.)+p.z*9.);float b=pow(abs(f),16.)*.105;gl_FragColor=vec4(1.-.37*pow(1.-z,3.),.31+.46*z-.13*n.y+b,.025+.18*z+b,1.);}`})
mesh(stone,geom,back);rock=mesh(stone,geom,mat);rock.renderOrder=4
for(let i=0;i<90;i++){let v=new V().randomDirection().multiplyScalar(.43+R()*.38),r=.003+R()**4*.024;oval(stone,gold,v.x,v.y,v.z*.82,r,r,r)}
}
function setup(){
if(!renderer){renderer=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})?new T.WebGLRenderer({canvas:$('view'),alpha:true,antialias:true,preserveDrawingBuffer:true}):software();renderer.setPixelRatio(Math.min(2,devicePixelRatio));resize()}
mat?.dispose();back?.dispose();scene.traverse(o=>{if(o.geometry&&o.geometry!==sphere)o.geometry.dispose()});scene.clear()
scene.add(new T.HemisphereLight(0xfff8e5,0xb87941,2));let a=new T.DirectionalLight(0xfff9dc,3);a.position.set(-4,6,4);scene.add(a)
makeStone();stone.visible=false;fly=insect(scene,type);fly.scale.setScalar(.85);fly.rotation.z=-.46
drop=group(scene);let resin=new T.MeshPhysicalMaterial({color:0xff9b0a,clearcoat:1,roughness:.13,transparent:true,opacity:.91,metalness:.26})
oval(drop,resin,0,0,0,1,1,1);oval(drop,resin,0,.72,0,.42,.73,.42)
disc=group(scene);let metal=new T.MeshStandardMaterial({color:0x626566,metalness:.68,roughness:.42})
mesh(disc,new T.CylinderGeometry(1.41,1.4,.16,96),metal)
for(let i=1;i<=19;i++)mesh(disc,new T.TorusGeometry(.072*i,.005,4,90),i%5?dark:gold,0,.082,0).rotation.x=1.571
disc.rotation.x=.17;disc.visible=false
water=group(scene);for(let i=0;i<50;i++)oval(water,wing,R()*1.8-.9,R()*2-1,.93,.013,.069,.014);water.visible=false
}
let stage=-1,t=0,held=false,type,size,caught,count,quality,heat,peak,cost,depth,loss,risk,drag,light,record=[],card,fail,score,elapsed=0,paintTime=0
const controls=$('controls'),bar='<div id="bar"><span id="info"></span><div id="meter"><div id="fill"></div></div></div>'
function phase(i,h,tip,b){press.cancel();stage=i;t=0;drag=null;$('step').textContent=['01　/　07　 樹脂','02　/　07　 封入','03　/　07　 化石化','04　/　07　 洗浄','05　/　07　 観察','06　/　07　 研磨','07　/　07　 鑑定'][i];$('title').textContent=h;$('hint').textContent=tip;$('metrics').textContent=$('memo').textContent='';controls.innerHTML=b;ping(360+i*60)}
function gauge(q,s){$('info').textContent=s;$('fill').style.width=100*clamp(q)+'%';$('fill').style.background=q>.85?'#ff774a':'#ecb945'}
let pressedAt=0
const press=createPress(window,document,down=>{
  held=down
  if(down){pressedAt=performance.now();drag=null}
  else if(vol)vol.gain.value=0
  if(stage===5 && $('hold')){
    $('hold').textContent=down?'研磨中（離すと停止）':'長押しで研磨'
    $('hold').setAttribute('aria-pressed',String(down))
    if(!down)$('memo').textContent=heat>0?'研磨停止 · 冷却中':'研磨停止'
  }
})
function hold(f){press.bind($('hold'),f,stage===5)}
let falling=0,attempt=1,bubble=0,fracture=null,lastBeat=0,finalFrame,frameCost=0,gritIndex=0,marks=[],filmToken=0
function cast(){
size=.13;falling=0;elapsed=0;caught=false
phase(0,'樹脂を落とそう','中央に来る少し前に離そう　·　残り'+(4-attempt)+'回',bar+'<button class="gold" id="hold">長押しで膨らませる</button>')
hold(()=>{if(!falling)falling=.001})
}
function start(){
type=log.length?Math.floor(R()*6):0
try{setup()}catch(e){console.error(e);show('<h2>3D表示を開始できません</h2>WebGL 2 が利用できるブラウザで開いてください。');return}
$('home').hidden=true;$('game').hidden=false;document.querySelector('main').classList.add('playing')
falling=quality=heat=peak=cost=loss=elapsed=count=0;size=.13;light=false;record=[];fail='';caught=false;canvas.style.opacity=1;last=performance.now()
attempt=1;bubble=0;fracture=null;marks=[];finalFrame=null;cast()

}
bind('start',start)
function home(){press.cancel();stage=-1;fracture=null;fx.clearRect(0,0,600,600);held=false;drag=null;canvas.style.opacity=1;renderer?.clear();$('home').hidden=false;$('game').hidden=true;document.querySelector('main').classList.remove('playing')}
bind('back',()=>{if(stage===6)return home();show('<h2>ホームに戻る？</h2><p>制作中の琥珀は保存されません。</p><button id="yes">戻る</button><button id="no">続ける</button>');bind('yes',()=>{$('dialog').close();home()});bind('no',()=>$('dialog').close())})
function cover(){
caught=Math.abs(fly.position.x)<size*.78+.18
phase(1,caught?'捕まえた！':'すり抜けた！',caught?'逃げる前に樹脂で包もう':'気泡や葉っぱも図鑑に残せます', (caught?bar:'')+'<button id="seal" class="'+(caught||attempt===3?'gold':'')+'">'+(caught?'樹脂で覆う':'このまま固める')+'</button>'+(!caught&&attempt<3?'<button class="gold" id="retry">再挑戦（残り'+(3-attempt)+'回）</button>':''))
if($('retry'))bind('retry',()=>{attempt++;cast()});ping(caught?1060:160)
bind('seal',()=>seal(caught))}
function coverMiss(){fly.position.x=1.26;cover();$('title').textContent='逃げられた！'}
function seal(hit){
drop.visible=fly.visible=false;stone.visible=true;stone.scale.setScalar(.84+size*.14)
if(hit){count=1;if(size>.73&&R()<.45)count=R()<.16?10:2
fly.position.set(clamp(fly.position.x*.45,-.25,.25),-.04,.08);fly.scale.setScalar(count===1?.78:.55);bugs.add(fly);fly.visible=true
for(let i=1;i<count;i++){let a=i/count*6.28,o=insect(bugs,2);o.scale.setScalar(.22);o.position.set(.62*Math.sin(a),.67*Math.cos(a),-.04);o.rotation.z=a}
}else{type=R()<.5?6:7;if(type===6){let leaf=oval(bugs,new T.MeshStandardMaterial({color:0x755520}),0,0,0,.23,.48,.04);leaf.rotation.z=-.6;line(bugs,[[-.35,-.52,.05],[0,0,.05],[.26,.4,.05]])}else{let r=.17+.29*size;bubble=r*16;oval(bugs,wing,0,0,0,r,r,r);mesh(bugs,new T.TorusGeometry(r,.012,8,64),gold)}}
bugs.updateWorldMatrix(true,true);let inv=stone.matrixWorld.clone().invert();bugs.traverse(o=>{if(o.geometry){let a=o.geometry.attributes.position,m=inv.clone().multiply(o.matrixWorld);for(let j=0;j<a.count;j++)limits.push(new V().fromBufferAttribute(a,j).applyMatrix4(m))}})
phase(2,'地中で眠る琥珀','堆積物に埋もれ、樹脂が化石へ変わる','<button id="skip">早送り</button>');bind('skip',wash)}
function wash(){phase(3,'原石を洗浄中','泥を落とすと、何が見える？',bar);mat.uniforms.rough.value=1;water.visible=true}
function observe(){phase(4,'光に透かして観察','ドラッグで回転。下側の厚い面を探そう','<button id="lamp">透過光 ON</button><button id="cut">切断 −1.44mm</button><button class="gold" id="go">研磨へ</button>');light=true;water.visible=false;mat.uniforms.lit.value=1;bind('lamp',()=>{light=!light;mat.uniforms.lit.value=+light;$('lamp').textContent='透過光 '+(light?'ON':'OFF')});bind('cut',()=>{cut(.18);$('cut').disabled=true;$('cut').textContent='切断済み';quality=.12;ping(220);if(depth<=0)finish('cut')});bind('go',grind)}
let axis=new V(),low
function measure(){axis.set(0,1,0).applyQuaternion(stone.quaternion.clone().invert());low=10;let p=rock.geometry.attributes.position.array;for(let i=0;i<p.length;i+=3)low=Math.min(low,p[i]*axis.x+p[i+1]*axis.y+p[i+2]*axis.z);let l=10;for(let v of limits)l=Math.min(l,v.dot(axis));depth=l-low;disc.position.y=(low-.085)*stone.scale.y}
function cut(d){measure();let a=rock.geometry.attributes.position,p=a.array
for(let i=0;i<p.length;i+=3){let q=low+d-p[i]*axis.x-p[i+1]*axis.y-p[i+2]*axis.z;if(q>0){p[i]+=q*axis.x;p[i+1]+=q*axis.y;p[i+2]+=q*axis.z}}
a.needsUpdate=true;rock.geometry.computeVertexNormals();loss+=d;depth-=d;measure()}
function grind(){gritIndex=0;phase(5,'磨いて価値を高めよう','ドラッグで面を変え、指を離して冷却',bar+'<button id="hold" class="gold">長押しで研磨</button><button id="end">鑑定する</button>');hold();bind('end',()=>finish(''));disc.visible=true;mat.uniforms.lit.value=0;measure()}
let canvas=$('view')
const overlay=$('effects'),fx=overlay.getContext('2d')
function crystal(g,src,q){
g.save();g.translate(300,300)
for(let i=0;i<13;i++){
let a=i*2*Math.PI/13,b=(i+1)*2*Math.PI/13,dir=(a+b)/2,d=q*(44+45*Math.sin(i*19)**2)
g.save();g.translate(Math.cos(dir)*d,Math.sin(dir)*d+q*q*18);g.rotate(q*Math.cos(i*3)*.14);g.beginPath();g.moveTo(0,0)
for(let j=1;j<=5;j++)g.lineTo(Math.cos(a)*j*90+Math.sin(i%13*9+j*7)*14,Math.sin(a)*j*90)
for(let j=5;j>0;j--)g.lineTo(Math.cos(b)*j*90+Math.sin((i+1)%13*9+j*7)*14,Math.sin(b)*j*90)
g.closePath();g.clip();g.drawImage(src,-266,-266,532,532);g.globalCompositeOperation='source-atop';g.lineWidth=5;g.strokeStyle='#fff1b2';g.stroke();g.restore()
}g.restore()}
function brokenImage(src,w,q=.53){let c=document.createElement('canvas');c.width=c.height=w;let g=c.getContext('2d');g.scale(w/600,w/600);crystal(g,src,q);return c}
function shatter(reason){
press.cancel();drag=null;disc.visible=false;renderer.render(scene,cam);fracture={reason,time:0,img:photo(490)}
canvas.style.opacity=0;controls.innerHTML='';$('title').textContent=reason==='heat'?'過熱でひびが…！':'化石に届いた！';$('hint').textContent='最高到達額 '+money(peak);$('memo').textContent='';ping(93,.55)
}
function animateBreak(dt){let f=fracture;f.time+=dt;let q=clamp((f.time-.22)/1.1)
if(q>0&&!f.bang){f.bang=true;for(let i=0;i<6;i++)ping(150+R()*2300,.2+R()*.6)}
crystal(fx,f.img,.018+q*q*.94);$('metrics').textContent=money(peak*(1-q)**3)
if(f.time>1.55){fracture=null;canvas.style.opacity=1;finish(f.reason)}}
function effects(){
let k=600/.49/(cam.top*2)
if(stage===0||stage===1){
let good=Math.abs(fly.position.x)<size*.78+.18
fx.save();fx.translate(300,300+k*.49);fx.strokeStyle=good?'#fff4ac':'#ffffff8a';fx.setLineDash([7,7]);fx.lineWidth=2;fx.beginPath();fx.ellipse(0,0,(size*.78+.18)*k,42,0,0,Math.PI*2);fx.stroke();fx.restore()
}
if(stage===5&&held){
let y=300-low*k*stone.scale.y
for(let i=0;i<65;i++){let f=(elapsed*(1.4+i%3*.3)+i*.618)%1
fx.fillStyle=i%4?'#ffdf86':'#c0edff';fx.globalAlpha=1-f;fx.beginPath();fx.arc(300+(i%2?1:-1)*(f*238+14*Math.cos(i)),y-135*f*(1-f)*(1+Math.sin(i*3))+f*f*70,1+(i%4)*.65,0,Math.PI*2);fx.fill()}
fx.globalAlpha=1}
if(stage===6&&fail){canvas.style.opacity=0;crystal(fx,finalFrame,.53)}
if(stage===6&&!fail&&t<1.25){let a=fx.createLinearGradient(0,0,600,0);a.addColorStop(0,'#ffae1900');a.addColorStop(.5,'#ffefba88');a.addColorStop(1,'#ffae1900');fx.fillStyle=a;fx.fillRect(0,60+t*420,600,12)}
}
canvas.onpointerdown=e=>{if(!fracture&&!fail&&stage>=4&&!held){drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}}
canvas.onpointermove=e=>{if(drag&&!held){stone.rotateOnWorldAxis(new V(0,1,0),(e.clientX-drag[0])*.009);stone.rotateOnWorldAxis(new V(1,0,0),(e.clientY-drag[1])*.009);drag=[e.clientX,e.clientY];measure()}}
canvas.onlostpointercapture=()=>drag=null
function evaluate(){
let n=[1050000,240000,65000,330000,440000,150000,80,Math.round(80*bubble**2)][type]*Math.max(1,count)
cost=Math.round(n*(.01+.99*quality**2)*Math.max(.72,1-loss*.038))
peak=Math.max(peak,cost)}
function update(dt){
t+=dt;elapsed+=dt
if(stage===0){
fly.position.set(Math.min(1.14,cam.right*.65)*Math.sin(elapsed*1.66),-.49+.12*Math.sin(t*3),0);fly.rotation.z=-.38+.28*Math.sin(t*2)
fly.userData.wings.forEach((a,i)=>a.rotation.y=Math.sign(a.position.x)*Math.sin(t*35)*.45)
if(held&&!falling)size=clamp(size+dt*.39)
if(size>=1&&!falling)falling=.001
if(falling)falling+=dt
drop.scale.set(.17+.38*size,.23+.43*size,.18+.37*size);drop.position.set(0,.91-size*.31-1.14*clamp(falling/.32)**2,.28)
gauge(size,'樹脂量　'+Math.round(size*100)+' %');if(falling>=.32)cover()
}else if(stage===1){if(caught){let q=t/2.6;gauge(1-q,'残り '+Math.max(0,2.6-t).toFixed(1)+' 秒');fly.position.x+=dt*(fly.position.x<0?-1:1)*.045;fly.rotation.z+=dt*Math.sin(t*16);if(q>=1){caught=false;coverMiss()}}else fly.position.x+=dt*(fly.position.x<0?-1:1)*.9}
else if(stage===2){stone.rotation.y=2*Math.PI*t/2;mat.uniforms.rough.value=clamp(t/2);$('metrics').textContent=Math.floor(5000*clamp(t/2))+' 万年経過';if(t>=2)wash()}
else if(stage===3){stone.rotation.y=t*1.5;mat.uniforms.rough.value=1-clamp(t)*.26;gauge(t,'自動洗浄　'+Math.floor(clamp(t)*100)+'%');if(t>=1){stone.rotation.set(0,0,0);observe()}}
else if(stage===4||stage===5){
measure()
if(stage===5){
if(held){
dt=Math.min(dt,Math.max(0,(last-pressedAt)/1000),.18)
disc.rotation.y+=dt*6
const d=dt*(.088-.052*quality);cut(d);quality=clamp(quality+dt*.112);heat+=dt*.238
if(!marks.length||marks.at(-1).dir.dot(axis)<.96)marks.push({dir:axis.clone(),strength:0})
marks.at(-1).strength=clamp(marks.at(-1).strength+dt*.75)
if(marks.length>24)marks.shift()
}else heat=clamp(heat-dt*.97)
mat.uniforms.rough.value=.74*(1-quality);evaluate();mat.uniforms.worn.value.forEach((v,i)=>{let a=marks.at(-1-i);if(a)v.set(a.dir.x,a.dir.y,a.dir.z,a.strength)})
let grit=[320,600,800,1200,2400,4000][Math.min(5,Math.floor(quality*6))]
gauge(heat,'#'+grit+'　仕上げ '+Math.round(quality*100)+'%　熱 '+Math.round(clamp(heat)*100)+'%')
if(grit!==gritIndex){gritIndex=grit;ping(570+grit*.15)}
if(held&&(heat>.69||depth<.09)){if(elapsed-lastBeat>.42){ping(84,.25);lastBeat=elapsed}}
$('metrics').textContent='推定 '+money(cost);$('memo').textContent=!held&&heat>0?'研磨停止 · 冷却中':heat>.78?'過熱注意！ 指を離して冷却':depth<.09?'危険！ 面を変えるか鑑定しよう':quality===1?'研磨完了！ 鑑定しよう':''
if(held&&(depth<=0||heat>=1)){shatter(depth<=0?'hit':'heat');return}
}
let msg='下側の残り厚さ '+Math.max(0,depth*8).toFixed(2)+' mm'
if(stage===4)$('metrics').textContent=msg;else $('hint').textContent=msg+'　·　ドラッグで回転'
}else if(stage===6&&!drag&&!fail)stone.rotation.y+=dt*.24
if(water.visible)for(let a of water.children){a.position.y-=dt*3;if(a.position.y<-1)a.position.y=1}
}
function photo(w){let c=document.createElement('canvas');c.width=c.height=w;let s=Math.min(canvas.width,canvas.height*.49);c.getContext('2d').drawImage(canvas,(canvas.width-s)/2,(canvas.height-s)/2,s,s,0,0,w,w);return c}
function thumb(src){let u=src.toDataURL('image/webp',.8);if(u.startsWith('data:image/webp'))return u
let c=document.createElement('canvas');c.width=c.height=200;let g=c.getContext('2d');g.fillStyle='#071611';g.fillRect(0,0,200,200);g.drawImage(src,0,0);return c.toDataURL('image/jpeg',.72)}
function save(){for(let n=log.length;n>=0;n=n>10?n-10:n-1){try{localStorage.amberLog=JSON.stringify(log.slice(0,n));return}catch{}}}
const URL_='https://cuichunxue.github.io/Mini_game/#/play/amber-king'
function copy(s){const ok=()=>$('toast').textContent='コピーしました',old=()=>{let a=document.createElement('textarea');a.value=s;$('content').append(a);a.select();let y=false;try{y=document.execCommand('copy')}catch{}a.remove();y?ok():$('toast').textContent='コピーできませんでした'}
navigator.clipboard?.writeText?navigator.clipboard.writeText(s).then(ok,old):old()}
function finish(reason){
evaluate();fail=reason;disc.visible=false;water.visible=false;mat.uniforms.lit.value=0
let bad=!!reason||!count||quality<.6
let labels=reason==='heat'?(quality>.85?['欲張り王','あと一回だけ。そう思ったら割れました。']:['熱血研磨師','熱くなったのは私と琥珀でした。']):reason==='cut'?['一刀両断','切る場所を間違えました。']:reason?['化石すれすれ','5000万年守られた化石を、たった今削りました。']:type===6?['葉っぱの王','5000万年待って、葉っぱ。']:type===7?['空気コレクター','5000万年前の空気を手に入れた。']:quality<.15?['原石主義','ほぼ掘りたてのまま鑑定しました。']:quality<.6?['曇りガラス職人','磨き足りず、まだ霧の中。']:count>=10?['古代の動物園','5000万年前の満員電車。']:count>1?['奇跡の出会い','一つの琥珀に、二つの命。']:depth<.05?['神の指先','あと少しで化石に届くところでした。']:quality>.97?['琥珀の神','5000万年の奇跡を磨き上げた。']:['琥珀職人','この輝き、いくらに見える？']
if(reason==='heat'){
if(!count)labels=type===7?['空気まで過熱','中身は空気。外側はひびだらけ。']:['焼き葉職人','せっかくの葉っぱに、熱を加えすぎました。']
else if(count>1)labels=['全員サウナ行き','全員まとめて熱しすぎました。']
else if(quality>.96)labels=['最後の一秒','完成目前。もう指を離すだけだった。']
else if(quality>.67&&quality<=.85)labels=['冷却忘れ','磨くことに夢中で、冷ますのを忘れた。']
else if(type===0&&quality<.6)labels=['幻のトンボ','トンボを捕まえた。熱は止められなかった。']
}else if(reason==='hit'){
labels=[['羽先の悲劇','トンボの端に研磨盤が届きました。'],['甲虫の限界','硬そうな甲虫も研磨盤には勝てません。'],['小さな大失敗','小さなアリまで削ってしまった。'],['ハチ合わせ','ハチと研磨盤が出会いました。'],['クモの糸頼み','クモまであと少し。そこで止めたかった。'],['蚊の一撃','蚊を仕留めたのは研磨盤でした。'],['落ち葉粉砕','葉っぱを削るゲームだったかな。'],['空気開封','5000万年ぶりに空気を放ちました。']][type]
if(count>1)labels=['満員御礼','詰め込みすぎて、削る余白がありません。']
}else if(!reason){
if(!count&&quality>.95)labels=type===6?['黄金の押し葉','全力で磨き上げた、ただの葉っぱ。']:['極上の空気','透明度を極めた結果、空気がよく見えます。']
else if(!count&&caught)labels=['脱出成功','おめでとう。逃げ切ったのは昆虫のほう。']
else if(count&&quality>.49&&quality<.6)labels=['半分だけ職人','続きを未来の職人に託しました。']
else if(count&&quality>.25&&quality<=.49)labels=['早すぎた鑑定','まだ磨けるのに、値段が気になりました。']
}
if(reason){cost=0;mat.uniforms.crack.value=1;ping(90,.55)}else ping(1100,.55)
score=Math.round((reason?0:count?35:5)+quality*(reason?15:45)+(count?Math.min(15,5+count*3+(type===0?7:0)):0)+5*clamp(1-loss*.15))
let [name,line]=labels
const lost=peak-cost,percent=Math.round(quality*100),mm=Math.max(.001,depth*8)
phase(6,name,line,'<button id="share">画像を共有</button><button id="movie">リプレイ</button><button class="gold" id="again">もう一度</button>')
$('metrics').textContent=money(cost)+'　／　'+score+' 点'
$('memo').textContent=(species[type]||['葉','気泡'][type-6])+(count?' × '+count:'')+'　·　最高到達額 '+money(peak);if(reason)$('memo').textContent='最高 '+money(peak)+'　▶　'+money(0)+'　·　'+(reason==='heat'?'過熱':'削りすぎ')
stone.rotation.set(.05,-.12,0);renderer.render(scene,cam)
finalFrame=photo(420);let img=thumb(reason?brokenImage(finalFrame,200):photo(200))
log.unshift({name,line,bad,cost,score,img,mm,lost,bubble,percent,broken:!!reason});log=log.slice(0,60);save()
let c=document.createElement('canvas');c.width=900;c.height=1120;let g=c.getContext('2d');let grad=g.createRadialGradient(450,425,30,450,425,720);grad.addColorStop(0,'#5c3716');grad.addColorStop(1,'#06150f');g.fillStyle=grad;g.fillRect(0,0,900,1120);g.strokeStyle='#d2a864';g.lineWidth=2;g.strokeRect(27,27,846,1066);g.textAlign='center'
function txt(s,y,n,col='#ffdd91'){g.fillStyle=col;g.font='bold '+n+'px serif';g.fillText(s,450,y,805)}
txt('AMBER KING',112,60);g.drawImage(reason?brokenImage(finalFrame,635):photo(635),133,110);txt(name,780,57);txt(reason?money(peak)+' → ¥0':money(cost),875,reason?65:78,bad?'#ff9671':'#fff');txt(reason?((reason==='heat'?'過熱':'削りすぎ')+'　·　仕上げ '+percent+'%　·　'+(species[type]||'琥珀')):$('memo').textContent,951,31);txt(line,1030,34,'#fff')
card=c.toDataURL();bind('again',start);bind('share',()=>{show('<h2>鑑定カード</h2><img src="'+card+'"><button id="save">画像を保存</button><button id="copy">文をコピー</button><button class="gold" id="send">共有する</button><div id="toast"></div>');const said='AMBER KINGで「'+name+'」'+(reason?money(peak)+' → ¥0':money(cost))+'。'+line+' #AMBERKING\n'+URL_;bind('copy',()=>copy(said));bind('save',()=>download(card,'amber.png'));let file=new File([Uint8Array.from(atob(card.split(',')[1]),x=>x.charCodeAt(0))],'amber.png',{type:'image/png'});$('send').hidden=!navigator.canShare?.({files:[file]});bind('send',()=>navigator.share({files:[file],text:said}).catch(()=>{}))});bind('movie',movie)}
function download(h,n){let a=document.createElement('a');a.href=h;a.download=n;a.click()}
function movie(){
let token=++filmToken
show('<h2>最後のひと磨き</h2><canvas id="replay" width="600" height="750" style="width:100%;max-height:52dvh;object-fit:contain"></canvas><div id="export">リプレイを再生中…</div>')
let c=$('replay'),g=c.getContext('2d'),chunks=[],m,stream,box=$('export'),name=$('title').textContent
let frames=record.length?record:[{img:finalFrame,price:peak,heat,depth,quality}]
let bg=g.createRadialGradient(300,340,50,300,340,480);bg.addColorStop(0,'#513714');bg.addColorStop(1,'#06140f')
function typeLine(s,y,n,col='#ffde92'){g.fillStyle=col;g.textAlign='center';g.font='bold '+n+'px serif';g.fillText(s,300,y,555)}
function draw(u){
let q=clamp((u-2.65)/1.15),end=u>=3.8,f=frames[Math.min(frames.length-1,Math.floor(u/2.65*frames.length))],danger=f.heat>.72||f.depth<.105
g.fillStyle=bg;g.fillRect(0,0,600,750)
typeLine('AMBER KING',53,30)
typeLine(end?name:u>=2.65&&fail?(fail==='heat'?'過熱で破損！':'削りすぎ！'):((species[type]||['葉っぱ','気泡'][type-6])+'　·　仕上げ '+Math.round(f.quality*100)+'%'),108,33,'#fff')
g.save();g.translate(60,110);g.scale(.8,.8)
if(u<2.65)g.drawImage(f.img,0,0,600,600)
else if(fail)g.drawImage(brokenImage(finalFrame,600,Math.min(.85,q*q*1.2)),0,0)
else g.drawImage(finalFrame,0,0,600,600)
g.restore()
typeLine(end&&fail?money(peak)+' → ¥0':money(u<2.65?f.price:fail?peak*(1-q)**3:cost),629,54,fail&&u>=2.65?'#ff9e73':'#ffda79')
typeLine(end?$('hint').textContent:u>=2.65&&fail?'最高到達額 '+money(peak):'熱 '+Math.round(clamp(f.heat)*100)+'%　残り '+Math.max(0,f.depth*8).toFixed(2)+' mm',699,25,danger?'#ff9973':'#fff')
}
draw(0)
try{
stream=c.captureStream(24)
const format=['video/mp4','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
m=new MediaRecorder(stream,format?{mimeType:format}:{})
m.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
m.onstop=()=>{
stream.getTracks().forEach(t=>t.stop())
if(!box.isConnected||token!==filmToken||!chunks.length)return
let mime=m.mimeType.split(';')[0],file=new File(chunks,'amber.'+(mime==='video/mp4'?'mp4':'webm'),{type:mime})
box.innerHTML='<button id="video">動画を保存</button><button id="redo">再生</button>'
bind('video',()=>{let url=URL.createObjectURL(file);download(url,file.name);setTimeout(()=>URL.revokeObjectURL(url),45000)})
bind('redo',movie)
if(navigator.canShare?.({files:[file]})){let b=document.createElement('button');b.textContent='動画を共有';b.onclick=()=>navigator.share({files:[file],text:name+' #AMBERKING\n'+URL_}).catch(()=>{});box.append(b)}
};m.start()
}catch{stream?.getTracks().forEach(t=>t.stop())}
const since=performance.now()
function film(now){
let u=(now-since)/1000
if(!$('dialog').open||!box.isConnected||token!==filmToken){if(m?.state==='recording')m.stop();return}
draw(u)
if(u<5)requestAnimationFrame(film)
else{box.innerHTML='<button id="redo">もう一度再生</button>';bind('redo',movie);if(m?.state==='recording')m.stop();else box.append('この端末では動画保存に対応していません。')}
}requestAnimationFrame(film)
}




let last=0
function loop(ms){requestAnimationFrame(loop);let dt=clamp((ms-last)/1000,0,.6);last=ms
if(vol)vol.gain.value=on&&held&&stage>=3&&!$("dialog").open? .025:0
if(stage<0||$('dialog').open||document.hidden)return
fx.clearRect(0,0,600,600)
if(fracture){animateBreak(dt);return}
update(dt);if(fracture)return;renderer.render(scene,cam);effects()
if(stage===5&&(held||!record.length)&&ms-paintTime>96){
let c=photo(340);c.getContext('2d').drawImage(overlay,0,0,340,340)
record.push({img:c,price:cost,heat,depth,quality});if(record.length>30)record.shift();paintTime=ms}}
document.addEventListener('visibilitychange',()=>{drag=null;last=performance.now()})
requestAnimationFrame(loop)
function software(){
const c=$('view'),g=c.getContext('2d'),dpi=Math.min(devicePixelRatio,2)
function clear(){g.resetTransform();g.clearRect(0,0,c.width,c.height)}
function ellipse(x,y,a,b,col,rot=0){g.beginPath();g.ellipse(x,y,a,b,rot,0,Math.PI*2);g.fillStyle=col;g.fill()}
function honey(r){let grad=g.createRadialGradient(-r*.18,-r*.03,.03,0,0,r);['#fff6a8','#ffcf40','#f58a0a','#a44602','#ffb318','#6a2501'].forEach((v,i)=>grad.addColorStop([0,.43,.73,.88,.95,1][i],v));return grad}
function gloss(){g.save();g.shadowColor='#fffadc';g.shadowBlur=0;ellipse(-.53,-.72,.23,.032,'#fffcead9',-.67);ellipse(-.32,-.84,.045,.023,'white');ellipse(.65,.44,.13,.012,'#ffefbc',-1.03);g.restore()}
function drawObj(p){p.traverseVisible(o=>{
if(!o.geometry)return
let m=o.matrixWorld.elements,x=m[12],y=-m[13]+scene.position.y
if(o.geometry===sphere){let a=Math.hypot(m[0],m[1]),b=Math.hypot(m[4],m[5]),angle=Math.atan2(-m[1],m[0])
let col=o.material===dark?'#271304':o.material===gold?'#bf6e0a':o.material===wing?'#98521855':'#755210'
ellipse(x,y,Math.max(.003,a),Math.max(.004,b),col,angle);if(o.material!==wing)ellipse(x-a*.17,y-b*.4,a*.45,b*.1,'#ffce7e66',angle)}
else if(o.geometry.parameters.path){let pts=o.geometry.parameters.path.getPoints(12);g.beginPath();for(let v of pts){v.applyMatrix4(o.matrixWorld);g.lineTo(v.x,-v.y+scene.position.y)}g.lineWidth=o.geometry.parameters.radius*1.8;g.strokeStyle='#351900';g.stroke()}else{g.beginPath();g.arc(x,y,bubble/16*.91,0,Math.PI*2);g.lineWidth=.014;g.strokeStyle='#fff8c1';g.stroke()}
})}
function render(){
clear();scene.updateMatrixWorld();let k=c.height/(cam.top*2);g.translate(c.width/2,c.height*.49);g.scale(k,k)
if(disc.visible){let y=-disc.position.y;ellipse(0,y+.13,1.41,.24,'#44494a');ellipse(0,y,1.41,.24,'#a3a7a4');for(let j=1;j<22;j++){g.beginPath();g.ellipse(0,y,j*.064,j*.011,0,0,Math.PI*2);g.strokeStyle=j%4?'#545755':'#dfbd76';g.lineWidth=.007;g.stroke()}}
if(!stone.visible){
g.save();g.translate(fly.position.x,-fly.position.y);let grad=g.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'#ffd37899');grad.addColorStop(1,'#ffcb5400');ellipse(0,0,1,1,grad);g.restore()
drawObj(fly);g.save();g.translate(0,-drop.position.y);g.scale(drop.scale.x,drop.scale.y);g.beginPath();g.moveTo(0,-1.6);g.bezierCurveTo(-.15,-1,-1,-.6,-1,0);g.bezierCurveTo(-1,1.34,1,1.34,1,0);g.bezierCurveTo(1,-.6,.15,-1,0,-1.6);g.fillStyle=honey(1.1);g.fill();gloss();g.restore();return}
let pts=[],p=rock.geometry.attributes.position,v=new V()
for(let i=0;i<p.count;i+=7){v.fromBufferAttribute(p,i).applyMatrix4(stone.matrixWorld);pts.push([v.x,scene.position.y-v.y])}
pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
function half(arr){let q=[];for(let d of arr){while(q.length>1){let a=q.at(-2),b=q.at(-1);if((b[0]-a[0])*(d[1]-a[1])>(b[1]-a[1])*(d[0]-a[0]))break;q.pop()}q.push(d)}q.pop();return q}
let hull=half(pts).concat(half(pts.reverse()))
g.save();g.beginPath();for(let a of hull)g.lineTo(...a);g.closePath();g.fillStyle=honey(stone.scale.x*1.08);g.shadowColor='#ffac1a77';g.shadowBlur=0;g.fill();g.shadowBlur=0;g.lineWidth=.028;g.strokeStyle='#ffd975';g.stroke();g.clip()
for(let a of stone.children)if(a.geometry===sphere&&a.position.z<.6){v.setFromMatrixPosition(a.matrixWorld);ellipse(v.x,-v.y,a.scale.x,a.scale.x,'#fff8c188')}
drawObj(bugs);let rough=mat.uniforms.rough.value*(1-.8*mat.uniforms.lit.value)
let coat=g.createLinearGradient(0,-1,0,1),clearance=0
for(let m of marks)clearance=Math.max(clearance,clamp(m.dir.dot(axis))*m.strength)
coat.addColorStop(0,'rgba(87,53,23,'+rough+')');coat.addColorStop(.55,'rgba(87,53,23,'+rough+')');coat.addColorStop(1,'rgba(87,53,23,'+rough*(1-clearance*.86)+')');g.fillStyle=coat;g.fillRect(-2,-2,4,4)
for(let j=0;j<170&&rough>.02;j++)ellipse(Math.sin(j*726)*1.08,Math.sin(j*51)*1.1,.05,.013,'rgba(245,214,163,'+rough*.26+')',j)
g.globalAlpha=1-rough;gloss();g.globalAlpha=1
if(fail){g.beginPath();for(let i=-14;i<=14;i++)g.lineTo(i*.031+Math.cos(i*6.71)*.09+Math.sin(i*23)*.05,i/10);g.lineWidth=.036;g.strokeStyle='#431909';g.stroke();g.lineWidth=.012;g.strokeStyle='#fff4cb';g.stroke()}
g.restore();if(water.visible)for(let a of water.children)ellipse(a.position.x,a.position.y,.012,.064,'#bcf4ffbf')
}
return {clear,render,setPixelRatio(){},setSize(w,h){c.width=w*dpi;c.height=h*dpi;c.style.width=w+'px';c.style.height=h+'px'}}}

