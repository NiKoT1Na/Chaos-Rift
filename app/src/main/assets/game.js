(function(){
'use strict';
const $=id=>document.getElementById(id);
const img=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
const show=(id,on)=>{$(id).hidden=!on};
const set=(id,value)=>{if($(id).textContent!==String(value))$(id).textContent=value};
const format=n=>Math.floor(n).toLocaleString('es-CO');
const get=k=>{try{return localStorage.getItem('prisma.'+k)}catch(e){return null}};
const store=(k,v)=>{try{localStorage.setItem('prisma.'+k,v)}catch(e){}};
const scene=new Scene($('world')),music=$('music'),muter=$('audio');
let state='menu',sim=null,last=0,acc=0,notice=0,ctx,muted=get('sound')==='off';
let best=Number(get('record'))||0,finger=null,frame=0,seed=0;
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
music.volume=.45;
for(let i=0;i<15;i++){
  const leaf=document.createElement('i');
  leaf.style.cssText='--x:'+(i*19%141+13)+'%;--s:'+(i%6+4)+'px;--c:'+(i%3?'#ff4940':'#ffdc1a')+';--a:-'+(i*1.587)+'s;--d:'+(5+i%6)+'s';
  $('leaves').appendChild(leaf);
}
function soundIcon(){
 muter.innerHTML=img(muted?'mute':'sound');
 muter.setAttribute('aria-label',muted?'Activar sonido':'Silenciar');
 muter.setAttribute('aria-pressed',String(!muted));
}
function unlock(){
 if(muted)return;
 try{
  if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }catch(e){}
}
function fx(from,to,duration=.14,type='sine',v=.045){
 if(!ctx||muted||ctx.state!=='running')return;
 const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
 osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(v,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(t+duration+.01);
}
function musicOn(){if(!muted&&!document.hidden)music.play().catch(()=>{})}
muter.onclick=()=>{
 muted=!muted;store('sound',muted?'off':'on');soundIcon();unlock();
 if(muted)music.pause();else{fx(640,1350);if(state==='menu'||state==='run')musicOn()}
};
const full=$('expand');
if(location.protocol==='file:'||!document.documentElement.requestFullscreen)full.hidden=true;
full.onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){full.hidden=true}
};
document.addEventListener('fullscreenchange',()=>{
 full.innerHTML=img(document.fullscreenElement?'exit':'full');
 full.setAttribute('aria-label',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa');
});
function record(){if(sim&&Math.floor(sim.d)>best){best=Math.floor(sim.d);store('record',best)}}
function menu(){
 $('cover').inert=false;
 cancelAnimationFrame(frame);record();state='menu';sim=null;
 show('hud',false);show('cover',true);show('modal',false);show('tools',true);
 set('best',format(best)+' m');music.pause();finger=null;
}
function dialog(mode){
 $('cover').inert=true;
 state=mode;finger=null;cancelAnimationFrame(frame);music.pause();
 show('modal',true);show('tools',mode==='paused'&&(innerWidth>700||innerHeight>540));show('hud',false);
 show('instructions',mode==='help');show('score',mode!=='help');show('x',mode!=='end');show('homeBtn',mode!=='help');
 let label='JUGAR',title='Controles';
 if(mode!=='help'){
  const ended=mode==='end',pb=ended&&Math.floor(sim.d)>best;
  title=ended?pb?'¡Nuevo récord!':'Fin de carrera':'Pausa';label=ended?'REINTENTAR':'CONTINUAR';
  set('last',format(sim.d)+' m');
  $('stats').innerHTML=format(sim.prisms)+' prismas &nbsp; · &nbsp; Racha de '+sim.streak+'<br>Récord &nbsp; '+format(Math.max(best,sim.d))+' m';
  if(ended)record();
 }
 set('heading',title);$('go').querySelector('span').innerHTML=img(mode==='end'?'again':'play')+label;
 $('go').focus({preventScroll:true});
}
function announce(msg,duration=1.1){set('banner',msg);notice=duration}
function event(name,obj){
 scene.event(name);
 switch(name){
 case 'jump':fx(obj===2?540:300,1190,.21,'triangle',.09);break;
 case 'slide':fx(560,75,.14,'triangle');break;
 case 'lane':fx(220,130,.09,'triangle');break;
 case 'hurt':fx(184,31,.32,'sawtooth',.095);announce('¡CUIDADO!',.64);break;
 case 'gem':fx(1200,1820,.1,'sine',.048);break;
 case 'break':fx(200,45,.22,'square',.033);break;
 case 'boost':fx(46,790,.68,'sawtooth',.055);announce('¡PRISMA RUSH!');break;
 case 'rail':fx(250,1080,.5,'triangle');announce('¡SOBRE RIELES!');break;
 case 'zone':announce(sim.zone===0?'VUELTA '+(sim.lap+1):sim.title,1.8);fx(443,1772,.43);break;
 case 'end':fx(375,48,.73,'triangle',.1);break;
 default:{
  const msg={ready:'¡IMPULSO LISTO!',guard:'ESCUDO',magnet:'IMÁN',heart:'+1 VIDA',bonus:'+25% DE ENERGÍA',block:'¡BLOQUEO!'}[name];
  if(msg){announce(msg);fx(630,1720,.4,'sine',.09)}
 }
 }
}
function hud(){
 const s=sim;
 if($('life').dataset.n!==String(s.hearts)){
  $('life').dataset.n=s.hearts;$('life').innerHTML=img('heartIcon').repeat(3);
  [...$('life').children].forEach((e,i)=>e.classList.toggle('off',i>=s.hearts));
  $('life').setAttribute('aria-label',s.hearts+(s.hearts===1?' vida':' vidas'));
 }
 const metres=Math.floor(s.d);
 if($('meters').dataset.n!==String(metres)){
  $('meters').dataset.n=metres;$('meters').innerHTML=format(metres)+' <em>m</em>';
 }
 set('count',format(s.prisms));set('multi',s.mult>1?'×'+s.mult:'');set('sector',s.title);
 $('line').firstElementChild.style.width=(s.railD/6)+'%';
 const speed=Math.round(s.speed*3.6);if(Number($('speed').firstElementChild.textContent)!==speed)$('speed').firstElementChild.textContent=speed;
 let buffs=[];if(s.guard)buffs.push('ESCUDO');if(s.magnet)buffs.push('IMÁN '+Math.ceil(s.magnet)+' s');
 set('buff',buffs.join('\n'));
 $('charge').style.setProperty('--fill',(s.boost?s.boost/4.3*100:s.energy)+'%');
 $('rush').classList.toggle('ready',s.energy>=100);
 const power=s.boost?'RUSH':s.energy===100?(touch?'¡TOCA!':'ESPACIO'):Math.round(s.energy)+'%';
 if($('rush').lastElementChild.textContent!==power)$('rush').lastElementChild.textContent=power;
 set('cue',s.cue());if(notice<=0)set('banner','');
}
function draw(now){
 if(state!=='run')return;
 const dt=Math.max(0,Math.min((now-last)/1000,.08));last=now;acc+=dt;notice-=dt;
 while(acc>=1/120&&!sim.over){sim.step(1/120);acc-=1/120}
 scene.render(sim,dt);hud();
 if(sim.over){dialog('end');return}
 frame=requestAnimationFrame(draw);
}
function resume(){
 unlock();musicOn();state='run';finger=null;last=performance.now();acc=0;
 show('hud',true);show('cover',false);show('modal',false);show('tools',false);
 document.activeElement.blur();scene.resize();cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
}
let loaded=false;
scene.ready.then(()=>{loaded=true}).catch(()=>{set('start','VOLVER A CARGAR');$('start').onclick=()=>location.reload()});
async function start(){
 if(state==='loading'||state==='run')return;
 unlock();fx(390,1150,.23,'triangle',.1);music.currentTime=0;musicOn();
 if(!loaded){
  state='loading';$('start').querySelector('span').textContent='CARGANDO…';
  try{await scene.ready}catch{menu();return}
  $('start').querySelector('span').innerHTML=img('play')+'JUGAR';
 }
 seed=(Date.now()^Math.round(performance.now()))>>>0;
 sim=new Race(event,seed);scene.parts.length=0;scene.flash=scene.shake=0;
 announce('¡VAMOS!',.85);resume();
}
function pause(){if(state==='run')dialog('paused')}
window.pauseRace=pause;
function back(){if(state==='help')menu();else if(state==='paused')resume();else if(state==='run')pause();else if(state==='end')menu()}
$('start').onclick=start;
$('how').onclick=()=>{unlock();fx(740,400);dialog('help')};
$('pause').onclick=pause;
$('x').onclick=back;
$('homeBtn').onclick=menu;
$('go').onclick=()=>state==='paused'?resume():start();
function act(k){
 if(state!=='run')return;
 if(k==='boost'&&sim.energy<100){if(!sim.boost)announce('FALTAN PRISMAS',.62);return}
 sim.input(k);
}
$('rush').onclick=()=>act('boost');
const mapping={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'boost',ShiftLeft:'boost',ShiftRight:'boost'};
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Escape'||e.code==='KeyP'){back();e.preventDefault();return}
 if(e.code==='KeyM'){muter.click();return}
 if(state==='run'&&mapping[e.code]){e.preventDefault();act(mapping[e.code]);return}
 if((e.code==='Enter'||e.code==='Space')&&e.target.tagName!=='BUTTON'&&state!=='run'){
  e.preventDefault();if(state==='paused')resume();else start();
 }
});
const world=$('world');
world.addEventListener('pointerdown',e=>{
 if(state!=='run'||finger||e.button>0)return;
 finger={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};world.setPointerCapture(e.pointerId);
});
function gesture(e,release){
 if(!finger||finger.id!==e.pointerId||state!=='run')return;
 const dx=e.clientX-finger.x,dy=e.clientY-finger.y;
 if(!finger.moved&&Math.max(Math.abs(dx),Math.abs(dy))>Math.max(17,Math.min(40,innerWidth*.046))){
  finger.moved=true;act(Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down');
 }
 if(release){if(!finger.moved)act('up');finger=null}
}
world.onpointermove=e=>gesture(e,false);world.onpointerup=e=>gesture(e,true);
world.onpointercancel=()=>{finger=null};world.oncontextmenu=e=>e.preventDefault();
window.addEventListener('resize',()=>{scene.resize();if(sim&&state!=='run'&&loaded)scene.render(sim,0)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();music.pause()}});
window.addEventListener('pagehide',()=>{pause();record()});
soundIcon();menu();
})();
