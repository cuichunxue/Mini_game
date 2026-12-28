'use strict';
const AudioFX=(()=>{
 let ac,master,noise,muted=false,next=0,beat=0;
 try{muted=localStorage.novaMute==='yes'}catch{}
 function unlock(){
  if(!ac){
   try{
    ac=new (window.AudioContext||window.webkitAudioContext)();
    master=ac.createGain();master.gain.value=muted?0:.57;
    const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-14;limiter.ratio.value=6;
    master.connect(limiter).connect(ac.destination);
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   }catch{ac=null;return}
  }
  if(ac.state!=='running')ac.resume().catch(()=>{});
 }
 function toggle(){
  unlock();muted=!muted;
  if(ac)master.gain.setTargetAtTime(muted?0:.57,ac.currentTime,.02);
  try{localStorage.novaMute=muted?'yes':'no'}catch{}
  if(!muted)fx('ui');
 }
 function note(kind,hz,end,t,dur,vol,cut=0){
  let o=kind==='noise'?ac.createBufferSource():ac.createOscillator(),g=ac.createGain();
  if(kind==='noise')o.buffer=noise;
  else{o.type=kind;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+dur)}
  if(cut){
   const f=ac.createBiquadFilter();f.type=cut>0?'lowpass':'highpass';f.frequency.value=Math.abs(cut);o.connect(f).connect(g);
  }else o.connect(g);
  g.connect(master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.start(t);o.stop(t+dur+.01);
 }
 const hz=n=>440*Math.pow(2,(n-69)/12);
 function music(wave){
  if(!ac||muted)return;
  let length=60/(wave===3?173:154)/4;
  if(next<ac.currentTime-.15)next=ac.currentTime;
  while(next<=ac.currentTime+.12){
   let i=beat%16,bar=(beat>>4)%8;
   const bass=[40,36,43,38,40,36,38,35][bar]-(wave===3?2:0),root=hz(bass);
   if(i%4===0||i===11||i===14&&bar%2===1)note('sine',151,41,next,.25,.41);
   if(i%8===4){note('noise',0,0,next,.21,.125,-1550);note('triangle',225,94,next,.14,.16)}
   if(i%2===0||bar>3)note('noise',0,0,next,i%4===2?.095:.042,i%2===0?.055:.027,-7100);
   if(i%2===0||i===7||i===13){let f=root*(i===2||i===10?2:1);note('sawtooth',f,f,next,length*2.9,.157,630)}
   if([0,6,10].includes(i))for(let ratio of [2,3,4])note('sawtooth',root*ratio,root*ratio,next,.54,.037,1100);
   if(beat%2===0||wave===3){
    let m=[0,7,12,7,14,12,7,12,0,7,15,12,14,7,12,7][(i+(bar%2)*4)%16];
    if(m===15&&[1,2,3,5,6].includes(bar))m=16;
    const f=hz(bass+12+m);
    note('triangle',f,f,next,.32,.087);note('sine',f*2,f*2,next+.14,.18,.019)
   }
   beat++;next+=length;
  }
 }
 function fx(type){
  if(!ac||muted)return;
  let t=ac.currentTime;
  const tone=(f,e,d,v,k='sine',delay=0)=>note(k,f,e,t+delay,d,v);
  const crash=(d,v,c)=>note('noise',0,0,t,d,v,c);
  switch(type){
   case 'warp':
    tone(68,660,.96,.18,'sine');tone(110,920,1.1,.088,'triangle');crash(1.2,.09,2200);
    tone(260,35,1.1,.22,'sine',.95);tone(528,132,1.1,.064,'triangle',1.07);break;
   case 'roll':tone(142,910,.32,.16,'triangle');crash(.34,.11,1500);break;
   case 'shoot':tone(1210,180,.106,.06,'triangle');tone(650,190,.08,.037);break;
   case 'boom':crash(.59,.24,1400);tone(129,28,.49,.31);break;
   case 'damage':crash(.42,.32,2200);tone(158,48,.36,.2,'sawtooth');tone(86,39,.44,.2);break;
   case 'warning':for(let n=0;n<3;n++)tone(360,643,.25,.07,'square',n*.35);break;
   case 'laser':tone(710,60,.56,.15,'sawtooth');crash(.41,.21,2200);break;
   case 'burst':tone(122,1337,.34,.19,'triangle');tone(260,31,.99,.45,'sine',.09);crash(.98,.45,2930);break;
   case 'start':case 'ready':case 'win':
    (type==='win'?[64,67,71,76,79,83,88]:[64,71,76,83]).forEach((m,i)=>tone(hz(m),hz(m),.41,.14,'triangle',i*(type==='win'?.115:.056)));break;
   case 'loss':tone(252,46,.95,.16,'sawtooth');crash(.8,.23,1400);break;
   default:tone(740,1220,.09,.094,'triangle');
  }
 }
 function play(reset=false){unlock();if(reset)beat=0;next=ac?.currentTime||0}
 function ambient(){
  if(!ac||muted)return;
  if(next<ac.currentTime-.1)next=ac.currentTime;
  while(next<ac.currentTime+.1){
   let n=beat%8,r=[38,34,41,36,38,34,43,36][(beat>>3)%8];
   if(!n)for(let m of [0,7,12,19])note('sine',hz(r+m),hz(r+m)*1.005,next,4.6,.074);
   if(n!==3&&n!==6)for(let i=0;i<3;i++){
    let v=r+[24,31,38,36,31,36,38,43][n];note('sine',hz(v),hz(v),next+.33*i,2.7,.046/(i+1))
   }
   beat++;next+=.54
  }
 }
 return {ambient,fx,play,music,toggle,unlock,get muted(){return muted}};
})();
