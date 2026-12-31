/* The track and props share a perspective projection. Animation is drawn
   frame by frame with separate painted poses for jumps, slides and rails. */
(function(){
'use strict';
const pi=Math.PI, TAU=pi*2, {sin,cos,min,max,abs,floor}=Math;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const wrap=(v,n)=>((v%n)+n)%n;
const media={};
for(const f of ['sky','dusk','night','run','actions','deck']){
 const i=new Image();i.src=f+'.webp';media[f]=i;
}
const ready=Promise.all(Object.values(media).map(i=>i.decode?i.decode():new Promise((resolve,reject)=>{i.onload=resolve;i.onerror=reject})));
function poly(c,color,...v){
 c.fillStyle=color;c.beginPath();c.moveTo(v[0],v[1]);
 for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
 c.closePath();c.fill();
}
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(c,color,w,...v){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(v[0],v[1]);
 for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.stroke();
}
function circle(c,color,x,y,r){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function halo(c,x,y,r,color,alpha=.8){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');
 c.save();c.globalAlpha*=alpha;rect(c,g,x-r,y-r,r*2,r*2);c.restore();
}
function fade(c,h,colors,horizontal=false){
 const g=c.createLinearGradient(0,0,horizontal?h:0,horizontal?0:h);
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
}
function buffer(w,h,painter){
 const b=document.createElement('canvas');b.width=w;b.height=h;
 painter(b.getContext('2d'));return b;
}
const glass=['#283873','#5b94d9','#163574','#0b2050'];
const steel=['#eaf9ff','#fff','#afd6f5','#7085c6'];
const fx={};
function cache(){
 fx.gem=buffer(144,168,c=>{
   halo(c,72,84,71,'#ffbf08',.87);
   poly(c,'#fff682',72,13,127,74,72,155,17,74);
   poly(c,'#ff9413',72,24,116,74,72,143,27,74);
   poly(c,'#fffadd',72,24,53,75,27,74);
   poly(c,'#ffeb00',72,24,94,73,53,75);
   poly(c,'#fff875',94,73,116,74,72,24);
   poly(c,'#ffbc00',53,75,94,73,72,143);
   poly(c,'#ff7a04',72,143,94,73,116,74);
   poly(c,'#fff7a0',27,74,53,75,72,143);
   poly(c,'#fff',57,33,60,57,83,61,59,64,55,91,52,64,27,60,52,57);
 });
 for(const k of ['guard','magnet','heart']){
  fx[k]=buffer(196,196,c=>{
   const col=k==='guard'?'#36fbff':k==='heart'?'#ff526e':'#e483ff';
   halo(c,98,98,98,col);
   circle(c,'#f9feff',98,98,70);circle(c,col,98,98,64);circle(c,'#162267',98,98,56);
   if(k==='guard'){
    poly(c,col,98,56,137,73,130,113,98,140,66,113,59,73);
    poly(c,'#fff',98,65,98,129,73,108,68,78);
   }else if(k==='heart'){
    circle(c,col,80,87,22);circle(c,col,116,87,22);
    poly(c,col,62,100,98,76,134,100,98,137);
    circle(c,'#fff',76,79,6);
   }else{
    c.lineWidth=19;c.strokeStyle=col;c.beginPath();c.moveTo(69,62);c.lineTo(69,98);c.arc(98,98,29,pi,0,true);c.lineTo(127,62);c.stroke();
    rect(c,'#fff',59,62,20,18);rect(c,'#fff',117,62,20,18);
   }
  });
 }
 fx.low=buffer(400,190,c=>{
  poly(c,'#0e1b39',2,38,28,4,372,4,398,38,398,182,2,182);
  poly(c,'#ff9058',8,39,33,10,367,10,392,39);rect(c,'#ad1538',13,38,374,120);
  rect(c,fade(c,175,['#ffcf4e','#ff4039','#de1344','#570a35']),32,38,336,111);
  for(let k=0;k<2;k++){
   const u=k*323;rect(c,'#ffe2ad',11+u,40,12,103);rect(c,'#fee2b4',54+u,40,12,103);
   rect(c,'#15183c',21+u,38,34,121);
   for(let j=0;j<4;j++)poly(c,'#ffb719',21+u,42+j*27,55+u,52+j*27,55+u,66+j*27,21+u,56+j*27);
  }
  for(let x=113;x<=290;x+=86)poly(c,'#fff9d7',x-43,100,x,54,x+43,100,x+43,129,x,92,x-43,129);
  rect(c,'#ff594b',46,153,308,12);rect(c,'#ffefb5',66,153,268,4);rect(c,'#c3e8fc',26,29,348,7);
 });
 fx.tower=buffer(340,410,c=>{
   poly(c,'#0e1944',1,405,1,35,24,3,316,3,339,35,339,405);
   poly(c,'#ffa052',9,39,27,11,313,11,331,39);
   rect(c,fade(c,340,['#6f1346','#2d2050','#741234'],true),15,42,310,338);
   for(let x of [12,282]){
     rect(c,'#132345',x,41,46,348);
     for(let y=48;y<360;y+=46)poly(c,'#ff3f52',x,y,x+46,y+14,x+46,y+34,x,y+20);
     rect(c,'#fff3df',x+13,39,6,345);
   }
   rect(c,'#f83e4e',62,43,216,7);rect(c,'#fe344c',62,367,216,10);
   for(let y=66;y<360;y+=32)rect(c,'#ff245324',61,y,218,10);
   c.shadowColor='#ff2f5a';c.shadowBlur=20;
   for(let w of [36,16]){
     const col=w===36?'#ff354f':'#fff3c7';
     line(c,col,w,99,124,241,273);line(c,col,w,99,273,241,124);
   }
 });
 fx.gate=buffer(400,270,c=>{
   rect(c,'#0d1c4c',3,12,394,116);rect(c,'#f34790',8,4,384,12);
   rect(c,'#772395',11,22,378,89);
   for(let x=65;x<385;x+=90)poly(c,'#ffdbf4',x-41,33,x,67,x+41,33,x+41,64,x,99,x-41,64);
   rect(c,'#ff6ecc',0,120,400,19);rect(c,'#fff',0,123,400,8);
   for(let x of [0,374]){
     rect(c,'#132153',x,14,26,255);rect(c,'#f15ad8',x+6,28,13,234);rect(c,'#fff',x+8,37,5,217);
   }
 });
 fx.pylon=buffer(124,510,c=>{
  poly(c,'#0a2051',5,510,17,82,60,9,102,9,119,510);
  poly(c,fade(c,124,steel,true),13,510,24,93,56,34,72,509);
  poly(c,'#4070ad',72,509,56,34,97,17,109,509);
  poly(c,'#0b1e4b',33,391,38,105,57,65,63,391);line(c,'#48fbff',10,46,351,50,104);
  rect(c,'#ff3e69',21,408,89,18);rect(c,'#fff',10,436,108,17);
  circle(c,'#ff4779',78,22,18);circle(c,'#fff',77,21,9);
 });
 fx.arch=buffer(1100,580,c=>{
   for(const [col,w] of [['#142456',80],['#799bcc',63],['#f4ffff',50],['#264786',31],['#22edff',15],['#f9ffff',4]]){
    line(c,col,w,48,580,50,185,196,44,904,44,1050,185,1052,580);
   }
   for(const x of [57,1043]){rect(c,'#143479',x-36,392,72,151);rect(c,'#fd2465',x-38,395,76,18);rect(c,'#fff',x-38,425,76,10)}
   poly(c,'#08184d',344,8,756,8,692,95,408,95);
   for(const x of [458,550,642])poly(c,'#ffee20',x-35,60,x,24,x+35,60,x+35,81,x,48,x-35,81);
 });
 fx.pennant=buffer(170,540,c=>{
   poly(c,'#f8244c',4,6,164,6,161,428,5,518);
   poly(c,'#940e4a',135,4,166,4,161,428,135,445);
   for(let y of [104,181,258])poly(c,'#fff',12,y,139,y-70,139,y-21,12,y+52);
   rect(c,'#072254',0,0,170,14);rect(c,'#ffce0a',15,344,123,12);
 });
}
cache();
class Scene {
 constructor(canvas){
  this.canvas=canvas;this.c=canvas.getContext('2d',{alpha:false});this.parts=[];this.flash=0;this.shake=0;
  this.scale=1;this.lateFrames=0;this.samples=0;this.motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;this.ready=ready;this.resize();
 }
 resize(){
  const el=this.canvas,w=el.clientWidth||innerWidth,h=el.clientHeight||innerHeight;
  const d=min(2,devicePixelRatio||1,Math.sqrt(2300000/(w*h)))*this.scale;
  el.width=Math.round(w*d);el.height=Math.round(h*d);this.w=w;this.h=h;
  this.c.setTransform(el.width/w,0,0,el.height/h,0,0);this.portrait=w<h;
  this.c.imageSmoothingEnabled=true;
 }
 setup(s){
  const {w,h}=this;
  const boost=clamp((s.speed/s.base-1)*1.1);
  this.zoom=1-boost*.115;
  this.foot=h*((this.portrait?.741:.804)-.024*boost);
  this.hor=h*((this.portrait?.318:.346)+.038*sin(s.d*.014)+.008*cos(s.d*.031));
  this.unit=min(w*.299,h*.342)*this.zoom;
  this.focus=(this.portrait?13.8:10.5)*this.zoom;
  this.playerH=min(h*.292,w*.435)*this.zoom;
  this.up=this.playerH/1.98;
  this.bend=min(w*.29,h*.47)*(.79*sin(s.d*.0175)+.22*sin(s.d*.048));
  this.wave=min(w*.18,h*.14)*cos(s.d*.018);
  this.follow=s.x*this.unit*.17;
  this.center=w*.5;
 }
 point(q){
  const t=max(0,1-q);
  return {x:this.center-this.follow*q+this.bend*t*t+this.wave*t*t*(1-q*3),y:this.hor+(this.foot-this.hor)*q,u:this.unit*q,v:this.up*q,q};
 }
 at(z){return this.point(this.focus/(this.focus+z))}
 event(name){
  if(name==='boost'||name==='break'||name==='hurt'||name==='block'){
   this.shake=name==='hurt'?12:6;this.flash=name==='hurt'?.44:.23;this.flashColor=name==='hurt'?'#ff1549':'#a7ffff';
  }
  const count=({gem:7,guard:24,heart:24,jump:10,land:14,break:26,hurt:18,boost:34,rail:17,magnet:23,block:27})[name]||0;
  for(let i=0;i<count;i++){
   const a=Math.random()*TAU,r=.17+Math.random()*.67;
   this.parts.push({x:0,y:name==='land'||name==='jump'?0:-.42,vx:cos(a)*r*2,vy:sin(a)*r*2-.42,
    life:.26+Math.random()*.35,k:name==='gem'?'#ffe948':name==='hurt'||name==='break'?'#ff6746':'#6effff'});
  }
 }
 sky(s){
  const {w,h,c,bend}=this;
  const wide=max(w*1.18,h*2.1),high=wide/2;
  const bgx=(w-wide)*.5-bend*.26, bgy=clamp(this.hor-high*.435,h-high,0);
  const phase=s.d%1800;
  const dusk=clamp((phase-517)/100)*clamp((1220-phase)/100);
  const night=clamp((phase-1120)/100)*clamp((1800-phase)/118);
  const paint=(bg,alpha=1)=>{c.globalAlpha=alpha;c.drawImage(bg,bgx,bgy,wide,high)};
  if(phase<617||phase>1682)paint(media.sky);
  if(dusk>0)paint(media.dusk,phase>=617?1:dusk);
  if(night>0)paint(media.night,night);
  c.globalAlpha=1;
  if(night>0){
   c.globalAlpha=night;
   for(let i=0;i<58;i++){
    const x=wrap(i*1381-s.d*(1+i%4)*.26,w),y=(i*2197%449)/449*h*.58;
    const l=(i%3+1)*(1+sin(i+s.t*3));
    rect(c,'#fffce1',x,y,l,.8);rect(c,'#fff',x+l*.5,y-l*.5,1,l);
   }
   c.globalAlpha=1;
  }
 }
 track(s){
  const {c,w,h}=this;
  const q0=this.focus/(this.focus+152),qEnd=(h*1.06-this.hor)/(this.foot-this.hor);
  const steps=Math.ceil(clamp(h*.27*this.scale,112,290));
  let p=this.point(q0);
  const img=media.deck,dim=img.height,period=16;
  const parts=[];let rail=false;
  for(let j=1;j<=steps;j++){
   const q=q0+(qEnd-q0)*(j/steps),b=this.point(q);
   const far=s.d+this.focus*(1/p.q-1),near=s.d+this.focus*(1/q-1);
   const x=(b.x+p.x)*.5,y=p.y,width=1.56*(b.u+p.u),dy=b.y-p.y+.8;
   const isRail=Race.railAt((far+near)*.5);
   if(!isRail){
    const v=min(dim-3,wrap(-far,period)/period*dim),srcH=max(2,min(dim-v,(far-near)/period*dim));
    c.drawImage(img,0,v,dim,srcH,x-width*.5,y-.28,width,dy+.5);
    if(s.zone!==0)rect(c,s.zone===1?'#f271642c':'#5515cf40',x-width*.5,y,width,dy);
   }
   if(isRail!==rail||j===1||j%10===0||j===steps)parts.push({a:p,b:b,rail:isRail});
   else parts[parts.length-1].b=b;
   rail=isRail;p=b;
  }
  for(const section of parts){
   const {a,b,rail}=section;
   const strip=(n,wd,color,dy=0)=>{
    poly(c,color,a.x+(n-wd)*a.u,a.y+dy*a.v,a.x+(n+wd)*a.u,a.y+dy*a.v,
     b.x+(n+wd)*b.u,b.y+dy*b.v+.75,b.x+(n-wd)*b.u,b.y+dy*b.v+.75);
   };
   if(rail){
    for(let n=-1;n<=1;n++){
     strip(n,.13,'#182352',.06);strip(n,.115,'#039acb');
     strip(n,.082,'#2beaff');strip(n,.033,'#efffff',-.02);
    }
   }else{
    for(let k of [-1,1]){
     strip(k*1.565,.061,'#102550');strip(k*1.56,.054,'#568dd1',-.04);strip(k*1.565,.047,'#e5faff',-.078);
     strip(k*1.54,.012,'#3bfaff',-.09);
     strip(k*1.569,.026,'#22e7ff30',-.205);
     strip(k*1.57,.023,'#254081',-.307);strip(k*1.57,.018,'#daffff',-.335);
    }
   }
  }
  const horizon=this.at(142);halo(c,horizon.x,horizon.y,min(w,h)*.215,s.zone?'#ffdcbb':'#d6fcff',.52);
 }
 architecture(s){
  const {c,w}=this;
  for(let i=Math.floor((s.d+128)/8);i>=Math.floor((s.d-9)/8);i--){
   const z=i*8-s.d;
   if(z<-this.focus*.52||i<0||Race.railAt(i*8))continue;
   let p=this.at(z),u=p.u,v=p.v;
   if(z<0)c.globalAlpha=clamp(1+z/(this.focus*.51));
   if(i%9===3){
    c.drawImage(fx.arch,p.x-u*1.733,p.y-v*3.74,u*3.466,v*3.74);
   }
   for(let k of [-1,1]){
    const x=p.x+k*1.57*u;
    if(x<-u*.94||x>w+u*.94)continue;
    if(i%4===0){
     c.drawImage(fx.pylon,x-u*.119,p.y-v*2.52,u*.238,v*2.52);
     if(i%8===4)c.drawImage(fx.pennant,x+(k===1?.065:-.42)*u,p.y-v*2.45,u*.355,v*1.63);
    }else{
     rect(c,'#233d71',x-u*.026,p.y-v*.38,u*.052,v*.38);
     rect(c,i%2?'#ff4d5b':'#edf9ff',x-u*.024,p.y-v*.36,u*.048,v*.14);
    }
   }
   c.globalAlpha=1;
  }
 }
 objects(s){
  const {c,w}=this;
  for(let j=s.items.length-1;j>=0;j--){
   const a=s.items[j],z=a.d-s.d;
   if(z>115||z<-4||a.used)continue;
   const p=this.at(z),x=p.x+p.u*a.l,v=p.v,u=p.u,k=a.k;
   if(x<-u||x>w+u)continue;
   const pickup=k==='gem'||k==='guard'||k==='magnet'||k==='heart';
   if(z<-.3&&!pickup)continue;
   c.globalAlpha=clamp((115-z)/32);
   if(pickup){
    let gem=k==='gem',spin=sin(s.t*4+a.d*.12);
    let wd=gem?min(u*.49,v*.68)*(1+.16*spin):min(u*.91,v*1.33);
    const ht=gem?min(u*.72,v*.78):wd;
    let tx=x,ty=p.y-v*((a.h||1.1)+.076*spin);
    if((s.magnet||s.boost)&&gem&&z<14){
     const f=clamp((14-z)/10);tx+=(this.center-this.follow+s.x*this.unit-tx)*f;
     ty+=(this.foot-this.up*(s.jump+1)-ty)*f;
    }
    this.shadow(x,p.y,u*.124,v*.042,.33);
    c.drawImage(fx[k],tx-wd/2,ty-ht/2,wd,ht);
   }else{
    const wd=u*(k==='tower'?.895:.99),ht=v*(k==='low'?.99:k==='tower'?2.53:2.72);
    this.shadow(x,p.y,wd*.61,v*.11,.45);
    c.drawImage(fx[k],x-wd*.5,p.y-ht,wd,ht);
   }
  }
  c.globalAlpha=1;
 }
 shadow(x,y,rx,ry,a){
  const c=this.c;
  c.fillStyle='rgba(5,9,42,'+a+')';c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();
 }
 player(s,dt){
   const {c,unit,up,playerH,foot}=this;
   const x=this.center-this.follow+s.x*unit,y=foot-s.jump*up*.76;
   this.shadow(x,foot,playerH*.32,playerH*.068,.39);
   const glow=s.boost?'#fff98e':'#08f7ff';
   const slide=s.slide>0,rail=s.rail&&!s.air&&!slide,fly=s.boost>0&&!s.air&&!slide;
   if(!s.air&&!slide){
    c.save();c.globalCompositeOperation='lighter';
    for(const k of [-1,1]){
      const sx=x+playerH*k*.076;
      const dx=sx+playerH*k*(rail?.08:.21)-(s.target-s.x)*playerH*.38;
      const len=playerH*(fly?.91:.56);
      const color=c.createLinearGradient(0,y-8,0,y+len);
      color.addColorStop(0,glow);color.addColorStop(1,glow+'00');
      poly(c,color,sx-playerH*.038,y-playerH*.05,sx+playerH*.038,y-playerH*.05,dx+playerH*.095,y+len,dx-playerH*.095,y+len);
      line(c,color,playerH*.011,sx,y,dx,y+len);
      halo(c,sx,y,playerH*.18,glow,.73);
    }
    c.restore();
   }
   c.save();c.translate(x,y);c.rotate((s.target-s.x)*.24+s.bend/this.w*.13);
   if(s.safe>0&&s.hit>0&&sin(s.t*33)<0)c.globalAlpha=.48;
   if(s.guard||fly){
    const r=playerH*.625;
    halo(c,0,-playerH*.49,r*1.32,glow,.4);
    c.beginPath();c.arc(0,-playerH*.49,r,0,TAU);
    c.strokeStyle=fly?'#fff8ad':'#70fbff';c.lineWidth=3;c.stroke();
    c.strokeStyle='#e4ffffb3';c.lineWidth=1.8;c.beginPath();c.arc(0,-playerH*.49,r*.93,pi,pi*1.54);c.stroke();
   }
   if(s.air||slide||s.rail||fly){
    const k=s.air?0:slide?1:fly?2:3;
    const img=media.actions,sw=img.width/2,sh=img.height/2;
    const a=playerH*[1.03,.96,1.06,1.08][k];
    const dx=[.524,.505,.55,.478][k],dy=[.982,.872,.933,.919][k];
    if(s.air===2&&this.motion)c.rotate(sin(clamp((8.6-s.vy)/17.2)*pi)*-.27);
    c.drawImage(img,k%2*sw+1,floor(k/2)*sh+1,sw-2,sh-2,-a*dx,-a*dy-(fly?.18*up:0),a,a);
   }else{
    const k=floor(s.phase)%8,img=media.run,sw=img.width/4,sh=img.height/2;
    const ox=[.545,.543,.553,.559,.559,.55,.546,.545][k];
    c.drawImage(img,Math.round(k%4*sw)+1,Math.round(floor(k/4)*sh)+1,floor(sw)-2,floor(sh)-2,-playerH*ox,-playerH*(.978+.011*cos(s.phase*pi*.5)),playerH,playerH);
   }
   c.restore();
   for(let j=this.parts.length-1;j>=0;j--){
     const a=this.parts[j];a.life-=dt;
     if(a.life<=0){this.parts.splice(j,1);continue}
     a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy+=2.5*dt;
     let l=playerH*.066*min(.65,a.life*3);
     let ax=x+a.x*playerH,ay=y+a.y*playerH;
     poly(c,a.k,ax-l*.42,ay,ax,ay-l,ax+l*.42,ay,ax,ay+l);
   }
 }
 motionLines(s){
   if(!this.motion)return;
   const {w,h,c}=this,fly=!!s.boost;
   const n=fly?70:s.rail?38:18;
   c.save();c.lineCap='round';
   for(let j=0;j<n;j++){
     const dd=wrap(j*1.13+s.d*.044,1);
     const a=j*2.382,dx=cos(a)*w,dy=sin(a)*h;
     const r=(fly?.23:.414)+dd*.39;
     const len=fly?.22:.089;
     line(c,j%4===0?'#51efff8c':'#ffffff77',1+dd*2,this.center+dx*r,h*.49+dy*r,this.center+dx*(r+len),h*.49+dy*(r+len));
   }
   c.restore();
 }
 render(s,dt){
  if(dt>0){
   this.samples++;if(dt>.034)this.lateFrames++;
   if(this.samples>=48){
    const previous=this.scale;
    if(this.lateFrames>15)this.scale=max(.72,this.scale-.14);
    if(this.lateFrames===0&&this.scale<1)this.scale=min(1,this.scale+.035);
    if(abs(previous-this.scale)>.001)this.resize();
    this.samples=0;this.lateFrames=0;
   }
  }
  const {c,w,h}=this;this.setup(s);
  c.save();
  if(this.shake&&this.motion)c.translate(sin(s.t*83)*this.shake,cos(s.t*124)*this.shake*.4);
  this.sky(s);this.track(s);this.architecture(s);this.objects(s);this.motionLines(s);this.player(s,dt);
  c.restore();
  if(this.flash>0&&this.motion){
   c.globalAlpha=this.flash;rect(c,this.flashColor,0,0,w,h);c.globalAlpha=1;
  }
  this.flash=max(0,this.flash-dt*1.94);this.shake=max(0,this.shake-dt*45);
 }
}
window.Scene=Scene;
})();
