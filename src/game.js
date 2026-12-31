import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const $=id=>document.getElementById(id), canvas=$('scene');
const clamp=THREE.MathUtils.clamp, damp=THREE.MathUtils.damp, lerp=THREE.MathUtils.lerp;
const laneX=[-2.55,0,2.55], PLAYER_Z=2.6, SPAWN_Z=-87, SEG=15, SEGMENTS=11;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const isTouch=matchMedia('(pointer:coarse)').matches;
const rand=(a,b)=>a+Math.random()*(b-a);
const storage={get(k,d){try{return localStorage.getItem(k)??d}catch{return d}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const best=Number(storage.get('chaosRift04Best','0'))||0;
$('best').textContent=best.toLocaleString('es-CO');
$('quality').value=storage.get('chaosRiftQuality',isTouch?'mobile':'high');
$('sound').value=storage.get('chaosRiftSound','on');
const state={mode:'loading',lane:1,x:0,y:0,vy:0,slide:0,speed:20,distance:0,score:0,shards:0,health:3,energy:0,combo:0,comboT:0,inv:0,shield:0,magnet:0,drive:0,spawn:13,bonus:0,bonusDone:false,practice:false,sector:0,runTime:0};
let renderer,scene,camera,composer,bloom,reflector,sky,road,roadMap,hero,heroShadow,heroReflection,shieldFx,clock,ambient,key,fill;
let quality='high',rain,particles,particleMeta=[],roadTexture,heroMaps=[],objects=[],segments=[],lastTime=0,toastTimer=0,shake=0,flashTimer=0,audioCtx,ready=false;
const assets='./assets/cinematic/';
const texLoader=new THREE.TextureLoader();
const loadTexture=(file)=>texLoader.loadAsync(assets+file);
const src=Object.freeze({road:'road.webp',sky:'sky.webp',heroes:[0,1,2,3].map(i=>'hero-'+i+'.webp')});
const colors=[{name:'GOTHIC AVENUE',fog:0x25142e,light:0xe49fff,edge:0xff2b9c},{name:'OBSIDIAN BRIDGE',fog:0x152339,light:0x99beff,edge:0x47c9ff},{name:'ECLIPSE SANCTUM',fog:0x3b1826,light:0xffbd8c,edge:0xff4d56}];
const mat={}, geo={};
function basic(color,opts={}){return new THREE.MeshBasicMaterial({color,...opts})}
function standard(color,metalness=.35,roughness=.65,opts={}){return new THREE.MeshStandardMaterial({color,metalness,roughness,...opts})}
function mesh(g,m,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);return o}
function box(w,h,d,m,x=0,y=0,z=0){return mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z)}
function glow(color,intensity=2.0){return new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,roughness:.3,metalness:.25})}
function toast(s,seconds=1.8){$('toast').textContent=s;$('toast').classList.add('visible');toastTimer=seconds}
function flash(color='#ff327f'){const e=$('flash');e.style.background=color;e.style.opacity='.25';flashTimer=.13}
function sfx(kind){
 if($('sound').value==='off')return;
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return;audioCtx??=new AC();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
  const t=audioCtx.currentTime,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
  const settings={pickup:[630,1280,.115,'sine',.07],jump:[180,420,.14,'triangle',.07],slide:[320,75,.15,'triangle',.055],hit:[95,36,.28,'sawtooth',.085],boost:[95,530,.48,'triangle',.11],power:[450,1100,.3,'sine',.09],move:[165,220,.055,'sine',.035]};
  const [f1,f2,d,w,v]=settings[kind]||settings.move;
  osc.type=w;osc.frequency.setValueAtTime(f1,t);osc.frequency.exponentialRampToValueAtTime(f2,t+d);
  gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(v,t+.01);gain.gain.exponentialRampToValueAtTime(.001,t+d);osc.connect(gain).connect(audioCtx.destination);osc.start(t);osc.stop(t+d+.01);
 }catch{}
}
function makeShadow(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,63);g.addColorStop(0,'rgba(5,1,14,.9)');g.addColorStop(.35,'rgba(5,1,14,.6)');g.addColorStop(1,'rgba(5,1,14,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
 return new THREE.CanvasTexture(c);
}
function makeMaterials(){
 Object.assign(mat,{stone:standard(0x30293f,.35,.72,{map:roadTexture,bumpMap:roadTexture,bumpScale:.08}), trim:standard(0x675873,.65,.38),dark:standard(0x181420,.65,.54),metal:standard(0x57445a,.87,.3),gold:standard(0xaf7142,.82,.29),neon:glow(0xff2796,2.5),cool:glow(0xa14dff,2.3),amber:glow(0xff9c43,2.1),ice:glow(0x78eeff,2.5),danger:glow(0xff344f,2.4),crystal:standard(0xb336d7,.47,.22,{emissive:0x8514c4,emissiveIntensity:.8,flatShading:true}), shard:standard(0xeb5dff,.64,.17,{emissive:0xb11cff,emissiveIntensity:1.25,flatShading:true})});
 Object.assign(geo,{orb:new THREE.OctahedronGeometry(.37,0),spark:new THREE.TetrahedronGeometry(.10,0),ring:new THREE.TorusGeometry(.53,.065,8,32),smallRing:new THREE.TorusGeometry(.40,.022,6,24),crystal:new THREE.ConeGeometry(.38,1.25,5,1),cube:new THREE.BoxGeometry(1,1,1),sphere:new THREE.SphereGeometry(1,22,16)});
}
function createRoad(){
 roadMap=roadTexture.clone();roadMap.needsUpdate=true;roadMap.repeat.set(3.15,44);roadMap.wrapS=roadMap.wrapT=THREE.RepeatWrapping;
 const material=new THREE.MeshPhysicalMaterial({map:roadMap,bumpMap:roadMap,bumpScale:.035,color:0xe4d5ee,metalness:.43,roughness:.36,clearcoat:1,clearcoatRoughness:.21});
 road=mesh(new THREE.PlaneGeometry(10.4,190),material,0,-.018,-78);road.rotation.x=-Math.PI/2;road.receiveShadow=true;scene.add(road);
 // Reflect the actual scenery in the wet roadway (Ultra); this is planar raster reflection, not ray tracing.
 reflector=new Reflector(new THREE.PlaneGeometry(10.35,120),{clipBias:.003,textureWidth:768,textureHeight:512,color:0x7a6f85,multisample:0});
 reflector.rotation.x=-Math.PI/2;reflector.position.set(0,.007,-44);reflector.material.transparent=true;reflector.material.depthWrite=false;
 reflector.material.fragmentShader=reflector.material.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.a = 0.21;\n#include <tonemapping_fragment>');
 reflector.renderOrder=1;scene.add(reflector);
 // Fine vertical light streaks, visible even in mobile quality.
 for(const x of [-4.98,-1.275,1.275,4.98]){
  const m=x===-4.98||x===4.98?mat.neon:mat.cool;
  const line=box(Math.abs(x)>4?.075:.025,.025,185,m,x,.04,-75);scene.add(line);
 }
}
function createSky(texture){
 const material=new THREE.MeshBasicMaterial({map:texture,toneMapped:false,fog:false,depthWrite:false});
 sky=mesh(new THREE.PlaneGeometry(1,1),material,0,30,-164);sky.renderOrder=-10;scene.add(sky);
 layoutSky();
}
function layoutSky(){
 if(!sky||!camera)return;
 // Lock the backdrop to the distant horizon; landscape and portrait both retain the moon.
 const h=150,w=h*1.777;
 sky.scale.set(Math.max(w,h*camera.aspect),h,1);
 sky.position.set(0,4,-164);
}
function createSegment(index){
 const plan=new Map();
 function add(g,m,x,y,z,rx=0,ry=0,rz=0){
  const obj=mesh(g,m,x,y,z);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
  let gg=g.index?g.toNonIndexed():g.clone();gg.applyMatrix4(obj.matrix);
  if(!plan.has(m))plan.set(m,[]);plan.get(m).push(gg);
 }
 const b=(w,h,d,m,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(a,b,h,m,x,y,z,s=8)=>add(new THREE.CylinderGeometry(a,b,h,s),m,x,y,z);
 for(const side of [-1,1]){
  const x=side*5.65;
  // layered stone parapet, brass trim, lit insets and repeated buttresses
  b(.92,.62,SEG,mat.stone,x,.29,-SEG/2);b(1.18,.16,SEG,mat.trim,x,.67,-SEG/2);
  b(.94,.12,SEG,mat.dark,x,.04,-SEG/2);
  b(.12,.055,SEG,mat.golden??mat.gold,side*5.19,.76,-SEG/2);
  b(.07,.043,SEG,mat.neon,side*5.08,.19,-SEG/2);
  for(let z=-1.5;z>-SEG;z-=3){
   b(.13,.25,.58,mat.gold,side*5.17,.35,z);b(.05,.15,.43,mat.amber,side*5.09,.35,z);
   b(.31,.95,.37,mat.trim,x,.62,z);b(.48,.11,.52,mat.dark,x,1.12,z);
   b(.10,.035,1.16,mat.cool,side*4.73,.02,z);
  }
  const tx=side*(7.3+(index%3)*.63),z=-7.5, h=8.0+(index*7%5)*1.4;
  b(2.2,.48,2.5,mat.stone,tx,.24,z);b(1.55,h,1.8,mat.stone,tx,h/2,z);
  for(const zz of [-.84,.84]){b(.24,h+.28,.22,mat.trim,tx-side*.8,h/2,z+zz);b(.24,h+.28,.22,mat.trim,tx+side*.8,h/2,z+zz);}
  for(let y=2;y<h;y+=2.25){
   b(1.67,.14,1.92,mat.trim,tx,y,z);b(.06,.94,.33,mat.cool,tx-side*.79,y+.56,z);
   b(.09,.74,.07,mat.ice,tx-side*.85,y+.56,z);
  }
  b(1.94,.28,2.08,mat.trim,tx,h,z);
  add(new THREE.ConeGeometry(1.48,3.8,4),mat.dark,tx,h+1.88,z,0,Math.PI/4);
  cyl(.035,.11,.8,mat.gold,tx,h+4.1,z);
  add(new THREE.OctahedronGeometry(.22),mat.neon,tx,h+4.6,z);
  // Lantern pylons close to the track.
  for(const zz of [-3.2,-12.2]){
   const lx=side*6.05;
   cyl(.10,.17,2.5,mat.metal,lx,1.35,zz);
   b(.48,.18,.48,mat.gold,lx,2.63,zz);
   b(.33,.46,.34,mat.amber,lx,2.91,zz);
   for(const dx of [-.18,.18])for(const dz of [-.18,.18])b(.035,.53,.035,mat.gold,lx+dx,2.9,zz+dz);
   add(new THREE.ConeGeometry(.38,.36,4),mat.dark,lx,3.31,zz,0,Math.PI/4);
  }
  // jagged original basalt shards growing out of the abyss.
  for(let j=0;j<4;j++){
   const zz=-2-j*3.5,xx=side*(9+(j%2)*1.5),hh=1.4+(j*7%4)*.55;
   add(new THREE.ConeGeometry(.38+(j%2)*.27,hh,5),mat.crystal,xx,hh/2-.10,zz,0,j*.6,side*(.15+j*.1));
  }
 }
 // Repeating roadway joints give a real sense of velocity and scale.
 b(9.8,.008,.035,mat.dark,0,.003,-7.5);b(9.8,.008,.035,mat.dark,0,.003,-14.9);
 for(const x of [-3.83,3.83])for(let z=-1;z>-SEG;z-=3.7)b(.09,.018,.72,mat.amber,x,.021,z);
 // Gothic rib arches every third segment.
 if(index%3===1){
  const z=-9, curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-6,1,z),new THREE.Vector3(-5.9,5.8,z),new THREE.Vector3(-3.7,8.7,z),new THREE.Vector3(0,10.6,z),new THREE.Vector3(3.7,8.7,z),new THREE.Vector3(5.9,5.8,z),new THREE.Vector3(6,1,z)]);
  add(new THREE.TubeGeometry(curve,32,.42,8,false),mat.stone,0,0,0);
  add(new THREE.TubeGeometry(curve,32,.10,7,false),mat.cool,0,0,.35);
  for(const x of [-6,6]){b(1.32,1.3,1.4,mat.trim,x,.65,z);b(.8,.16,1.0,mat.gold,x,1.4,z);}
  add(new THREE.OctahedronGeometry(.5),mat.crystal,0,9.75,z);
 }
 const group=new THREE.Group();
 for(const[m,list]of plan){const combined=mergeGeometries(list,false);list.forEach(g=>g.dispose());const o=mesh(combined,m);o.castShadow=m===mat.stone||m===mat.dark;o.receiveShadow=true;group.add(o);}
 group.position.z=12-index*SEG;scene.add(group);return group;
}
function createHero(){
 const material=new THREE.SpriteMaterial({map:heroMaps[0],transparent:true,alphaTest:.065,depthWrite:false,toneMapped:false,fog:false});
 hero=new THREE.Sprite(material);hero.center.set(.56,.025);hero.position.set(0,.03,PLAYER_Z);hero.scale.set(1.55,3.05,1);hero.renderOrder=8;scene.add(hero);
 heroShadow=mesh(new THREE.PlaneGeometry(1.9,2.7),basic(0xffffff,{map:makeShadow(),transparent:true,depthWrite:false,opacity:.78}),0,.031,PLAYER_Z);heroShadow.rotation.x=-Math.PI/2;heroShadow.renderOrder=3;scene.add(heroShadow);
 heroReflection=mesh(new THREE.PlaneGeometry(1.55,3.05),basic(0xc3a7ff,{map:heroMaps[0],transparent:true,depthWrite:false,opacity:.12,side:THREE.DoubleSide,toneMapped:false}),0,.041,PLAYER_Z+1.5);heroReflection.rotation.x=-Math.PI/2;heroReflection.renderOrder=4;scene.add(heroReflection);
 shieldFx=mesh(new THREE.SphereGeometry(1.55,24,16),new THREE.MeshBasicMaterial({color:0x7ae8ff,wireframe:true,transparent:true,opacity:.18,depthWrite:false}),0,1.35,PLAYER_Z);shieldFx.visible=false;scene.add(shieldFx);
}
function createWeather(){
 const n=950,a=new Float32Array(n*6);
 for(let i=0;i<n;i++){let x=rand(-12,12),y=rand(.1,14),z=rand(-100,14);a.set([x,y,z,x+.045,y+.36,z-.13],i*6);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xcdb7ff,transparent:true,opacity:.23,depthWrite:false}));rain.frustumCulled=false;scene.add(rain);
 const n2=220,p=new Float32Array(n2*3),c=new Float32Array(n2*3);
 for(let i=0;i<n2;i++){p.set([0,-100,0],i*3);c.set([1,.18,.65],i*3);particleMeta.push({life:0,vx:0,vy:0,vz:0});}
 const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(p,3));pg.setAttribute('color',new THREE.BufferAttribute(c,3));
 particles=new THREE.Points(pg,new THREE.PointsMaterial({size:.13,vertexColors:true,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));particles.frustumCulled=false;scene.add(particles);
}
function emit(x,y,z,count=10,type='pink'){
 const a=particles.geometry.attributes.position.array,c=particles.geometry.attributes.color.array;
 let spawned=0;for(let i=0;i<particleMeta.length&&spawned<count;i++){const m=particleMeta[i];if(m.life>0)continue;m.life=rand(.25,.65);m.vx=rand(-2.1,2.1);m.vy=rand(.1,3.2);m.vz=rand(-1,4);a.set([x,y,z],i*3);c.set(type==='blue'?[.25,.7,1]:type==='gold'?[1,.68,.08]:[1,.13,.55],i*3);spawned++;}
 particles.geometry.attributes.position.needsUpdate=true;particles.geometry.attributes.color.needsUpdate=true;
}
function weather(dt,scroll){
 const a=rain.geometry.attributes.position.array;
 if(rain.visible)for(let i=0;i<a.length;i+=6){let x=a[i],y=a[i+1]-dt*11,z=a[i+2]+scroll*.8;if(y<.05||z>15){x=rand(-12,12);y=rand(8,14);z=rand(-100,3);}a.set([x,y,z,x+.04,y+.42,z-.20],i);}
 rain.geometry.attributes.position.needsUpdate=true;
 const p=particles.geometry.attributes.position.array;for(let i=0;i<particleMeta.length;i++){const m=particleMeta[i];if(m.life<=0)continue;m.life-=dt;let j=i*3;if(m.life<=0){p[j+1]=-100;continue;}p[j]+=m.vx*dt;p[j+1]+=m.vy*dt;p[j+2]+=(m.vz+scroll/Math.max(dt,.001)*.4)*dt;m.vy-=dt*6;}
 particles.geometry.attributes.position.needsUpdate=true;
}
function createPickup(type,lane,z){
 const o=new THREE.Group(),base=mesh(geo.orb,type==='shard'?mat.shard:type==='shield'?mat.ice:type==='magnet'?mat.amber:mat.neon);
 base.scale.set(.78,1.25,.78);o.add(base);const ring=mesh(geo.smallRing,type==='shard'?mat.cool:type==='shield'?mat.ice:mat.amber);ring.rotation.x=Math.PI/2;o.add(ring);
 if(type!=='shard'){const outer=mesh(geo.ring,type==='shield'?mat.ice:mat.amber);o.add(outer);}
 o.position.set(laneX[lane],1.05,z);o.userData={type,lane,phase:rand(0,6.28),checked:false};scene.add(o);objects.push(o);return o;
}
function createObstacle(type,lane,z){
 const o=new THREE.Group();
 const add=(g,m,x,y,z,rx=0,ry=0,rz=0)=>{const a=mesh(g,m,x,y,z);a.rotation.set(rx,ry,rz);a.castShadow=true;o.add(a);return a;};
 const b=(w,h,d,m,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
 if(type==='jump'){
  b(1.95,.16,1.3,mat.metal,0,.09,0);
  for(let i=0;i<5;i++){const x=-.77+i*.385;add(new THREE.ConeGeometry(.29,.84+(i%2)*.32,5),mat.crystal,x,.54+(i%2)*.12,0,0,i, (i-2)*.09);add(new THREE.ConeGeometry(.13,.4,4),mat.danger,x,.67,.10);}
  b(1.84,.06,.07,mat.danger,0,.20,.67);
 }else if(type==='slide'){
  for(const x of [-.93,.93]){b(.19,2.46,.31,mat.metal,x,1.23,0);b(.32,.24,.53,mat.gold,x,.16,0);}
  b(2.04,1.13,.39,mat.dark,0,2.03,0);b(2.08,.12,.43,mat.danger,0,1.43,0);b(2.05,.075,.44,mat.danger,0,2.58,0);
  for(let x=-.78;x<.9;x+=.38)add(new THREE.BoxGeometry(.12,.69,.035),mat.amber,x,2.02,.22,0,0,-.38);
 }else{
  b(1.85,2.65,1.05,mat.stone,0,1.35,0);b(1.99,.22,1.19,mat.trim,0,.13,0);
  b(.10,2.38,.045,mat.danger,-.81,1.35,.56);b(.10,2.38,.045,mat.danger,.81,1.35,.56);
  const diamond=add(new THREE.BoxGeometry(.67,.67,.07),mat.danger,0,1.4,.57,0,0,Math.PI/4);
  b(.32,.07,.10,mat.dark,0,1.4,.64);b(1.78,.10,1.12,mat.gold,0,2.57,0);
 }
 o.position.set(laneX[lane],0,z);o.userData={type,lane,checked:false};scene.add(o);objects.push(o);return o;
}
function row(z=SPAWN_Z,starter=false){
 const safe=Math.floor(rand(0,3));
 if(starter){for(let i=0;i<7;i++)createPickup('shard',1,z-i*3);return;}
 const blocked=[0,1,2].filter(l=>l!==safe);
 const first=blocked.splice(Math.floor(rand(0,blocked.length)),1)[0];
 const types=['jump','slide','block'];createObstacle(types[Math.floor(rand(0,3))],first,z);
 if(state.distance>180&&Math.random()<.37)createObstacle(types[Math.floor(rand(0,3))],blocked[0],z);
 // The safe lane is always clearly indicated by a straight collectible line.
 for(let i=0;i<5;i++)createPickup('shard',safe,z+5-i*2.3);
 if(Math.random()<.14)createPickup(Math.random()<.55?'shield':'magnet',safe,z-8);
}
function removeObject(o){scene.remove(o);o.traverse(c=>{if(c.isMesh&&!Object.values(geo).includes(c.geometry))c.geometry.dispose();});}
function clearObjects(){for(const o of objects)removeObject(o);objects.length=0;}
function changeSector(){
 const n=Math.floor(state.distance/700)%colors.length;if(n!==state.sector){state.sector=n;$('sector').textContent=colors[n].name;toast(colors[n].name,2.4);}
}
function start(){
 if(!ready)return;
 if(state.mode==='paused'){state.mode='playing';$('overlay').hidden=true;$('hud').hidden=false;$('controls').hidden=false;$('drive-ui').hidden=false;return;}
 clearObjects();Object.assign(state,{mode:'playing',lane:1,x:0,y:0,vy:0,slide:0,speed:20,distance:0,score:0,shards:0,health:3,energy:0,combo:0,comboT:0,inv:0,shield:0,magnet:0,drive:0,spawn:27,bonus:0,bonusDone:false,practice:$('practice').checked,sector:0,runTime:0});
 segments.forEach((s,i)=>s.position.z=12-i*SEG);roadMap.offset.set(0,0);$('overlay').hidden=true;$('hud').hidden=false;$('controls').hidden=false;$('drive-ui').hidden=false;$('sector').textContent=colors[0].name;
 row(-16,true);row(-44);row(-72);updateHUD();toast('¡CORRE!',1.3);sfx('power');
}
function overlay(mode){
 state.mode=mode;$('overlay').hidden=false;$('controls').hidden=true;$('drive-ui').hidden=true;
 if(mode==='paused'){$('menu-title').innerHTML='RIFT<br><em>PAUSA</em>';$('menu-description').textContent='La dimensión te espera.';$('start').innerHTML='CONTINUAR <span>›</span>';$('result').hidden=true;$('options').hidden=false;}
 else {
  const saved=Number(storage.get('chaosRift04Best','0'))||0;const record=!state.practice&&Math.floor(state.score)>saved;
  if(record)storage.set('chaosRift04Best',Math.floor(state.score));
  $('best').textContent=(record?Math.floor(state.score):saved).toLocaleString('es-CO');
  $('menu-title').innerHTML='RIFT<br><em>CAÍDO</em>';$('menu-description').textContent=record?'¡Nuevo récord personal! El eclipse no ha terminado.':'La fractura te ha alcanzado. Vuelve a abrir el portal.';
  $('result').innerHTML='<div>Puntos<strong>'+Math.floor(state.score).toLocaleString('es-CO')+'</strong></div><div>Distancia<strong>'+Math.floor(state.distance)+' m</strong></div><div>Fragmentos<strong>'+state.shards+'</strong></div>';
  $('result').hidden=false;$('start').innerHTML='REINTENTAR <span>›</span>';
 }
}
function action(a){
 if(a==='pause'){if(state.mode==='playing')overlay('paused');else if(state.mode==='paused')start();return;}
 if(state.mode!=='playing')return;
 if(a==='left'||a==='right'){const l=clamp(state.lane+(a==='left'?-1:1),0,2);if(l!==state.lane){state.lane=l;sfx('move');}}
 if(a==='jump'&&state.y<.02&&state.slide<=0){state.vy=9.5;state.y=.04;sfx('jump');emit(state.x,.15,PLAYER_Z,6);}
 if(a==='slide'&&state.y<.08){state.slide=.85;sfx('slide');}
 if(a==='drive'&&state.energy>=100&&state.drive<=0){state.energy=0;state.drive=5.5;state.inv=5.5;sfx('boost');toast('RIFT DRIVE ACTIVADO',2);flash('#a33dff');}
}
function updateHUD(){
 $('distance').textContent=Math.floor(state.distance).toLocaleString('es-CO');$('score').textContent=String(Math.floor(state.score)).padStart(6,'0');$('shards').textContent=state.shards;
 $('hearts').textContent='◆ '.repeat(state.health)+'◇ '.repeat(3-state.health);$('combo').textContent=state.combo>=4?'COMBO ×'+Math.min(5,1+Math.floor(state.combo/5)):'';
 $('energy').style.width=state.energy+'%';$('energy-text').textContent=Math.floor(state.energy)+'%';$('drive-button').classList.toggle('ready',state.energy>=100);
 $('power').textContent=state.drive>0?'✦ RIFT DRIVE '+state.drive.toFixed(1)+'s':state.bonus>0?'✧ ZONA SECRETA':state.shield>0?'◈ ESCUDO '+Math.ceil(state.shield)+'s':state.magnet>0?'◈ IMÁN '+Math.ceil(state.magnet)+'s':'';
}
function pickup(o){
 const t=o.userData.type;
 if(t==='shard'){state.shards++;state.combo++;state.comboT=2.5;state.score+=100*Math.min(5,1+Math.floor(state.combo/5));state.energy=Math.min(100,state.energy+6);emit(o.position.x,o.position.y,o.position.z,7);sfx('pickup');}
 else if(t==='shield'){state.shield=12;state.score+=400;toast('ESCUDO DE FRACTURA');sfx('power');emit(o.position.x,1,o.position.z,18,'blue');}
 else{state.magnet=9;state.score+=400;toast('IMÁN DE FRAGMENTOS');sfx('power');emit(o.position.x,1,o.position.z,18,'gold');}
}
function collide(o){
 if(state.practice||state.inv>0||state.drive>0||state.bonus>0)return;
 if(state.shield>0){state.shield=0;state.inv=1.0;toast('ESCUDO AGOTADO');sfx('power');emit(state.x,1,PLAYER_Z,20,'blue');return;}
 state.health--;state.combo=0;state.comboT=0;state.inv=1.65;shake=.26;flash();sfx('hit');emit(state.x,1,PLAYER_Z,24);
 if(state.health<=0){updateHUD();overlay('dead');}
 else toast('IMPACTO · '+state.health+' VIDAS',1.2);
}
function step(dt){
 const moving=state.mode==='playing';
 if(moving){
  state.runTime+=dt;state.speed=damp(state.speed,Math.min(36,20+state.distance/125)+(state.drive>0?14:0),2.5,dt);
  const scroll=state.speed*dt;
  state.distance+=scroll;state.score+=scroll*2;state.spawn-=scroll;
  for(const k of ['slide','comboT','inv','shield','magnet','drive','bonus'])state[k]=Math.max(0,state[k]-dt);
  if(state.comboT<=0)state.combo=0;
  state.x=damp(state.x,laneX[state.lane],14,dt);
  if(state.y>0){state.y+=state.vy*dt;state.vy-=23*dt;if(state.y<=0){state.y=0;state.vy=0;emit(state.x,.08,PLAYER_Z,7);}}
  if(state.spawn<=0){if(state.bonus>0){for(let i=0;i<3;i++)for(let j=0;j<3;j++)createPickup('shard',i,SPAWN_Z-j*3);}else row();state.spawn=state.bonus>0?18:Math.max(22,30-state.distance/240);}
  if(state.distance>=480&&!state.bonusDone){state.bonusDone=true;state.bonus=8;state.inv=8;state.energy=100;toast('✧ PORTAL SECRETO · LLUVIA DE FRAGMENTOS ✧',3);flash('#a93dff');sfx('boost');for(let i=0;i<objects.length;i++)if(objects[i].userData.type!=='shard'&&objects[i].userData.type!=='shield'&&objects[i].userData.type!=='magnet')objects[i].userData.checked=true;for(let i=0;i<3;i++)for(let j=0;j<8;j++)createPickup('shard',i,-12-j*4);}
  roadMap.offset.y-=scroll/4.32;
  for(const seg of segments){seg.position.z+=scroll;if(seg.position.z>12+SEG)seg.position.z-=SEG*SEGMENTS;}
  for(let i=objects.length-1;i>=0;i--){
   const o=objects[i],type=o.userData.type,pick=['shard','shield','magnet'].includes(type);
   let prev=o.position.z;o.position.z+=scroll;
   if(pick){
    o.rotation.y+=dt*2.4;o.position.y=1.1+.14*Math.sin(state.runTime*3.1+o.userData.phase);
    if(state.magnet>0&&type==='shard'&&o.position.z>-12){o.position.x=damp(o.position.x,state.x,5,dt);o.position.y=damp(o.position.y,1+state.y,5,dt);}
    if(Math.abs(o.position.x-state.x)<1.05&&Math.abs(o.position.z-PLAYER_Z)<1.5&&Math.abs(o.position.y-(.95+state.y))<1.35){pickup(o);removeObject(o);objects.splice(i,1);continue;}
   }else if(!o.userData.checked&&prev<PLAYER_Z&&o.position.z>=PLAYER_Z){
    o.userData.checked=true;
    if(Math.abs(o.position.x-state.x)<1.08){
     const safe=type==='jump'&&state.y>.70||type==='slide'&&state.slide>.05&&state.y<.15;
     if(!safe){collide(o);if(state.mode==='dead')break;}
     else{state.score+=125;state.energy=Math.min(100,state.energy+3);emit(state.x,.1,PLAYER_Z,9,'gold');}
    }
   }
   if(o.position.z>19){removeObject(o);objects.splice(i,1);}
  }
  changeSector();updateHUD();
  if(!reduced&&(Math.random()<.6||state.drive>0))emit(state.x+rand(-.28,.28),.10,PLAYER_Z+.2,state.drive>0?6:1,state.drive>0?'blue':'pink');
  weather(dt,scroll);
 }else weather(dt,0);
 const pose=state.y>.12?2:state.slide>0?3:Math.floor(state.runTime*7)%2;
 const h=pose===3?1.55:pose===2?2.65:3.05;
 const ratio=[.564,.564,.709,.873][pose];
 hero.material.map=heroMaps[pose];hero.scale.x=damp(hero.scale.x,h*ratio,25,dt);hero.scale.y=damp(hero.scale.y,h,25,dt);
 const bob=moving&&pose<2?Math.sin(state.runTime*14)*.035:0;
 hero.position.set(state.x,.035+state.y+bob,PLAYER_Z);
 hero.material.rotation=damp(hero.material.rotation,-(laneX[state.lane]-state.x)*.07,10,dt);
 hero.material.opacity=state.inv>0&&state.drive<=0&&state.bonus<=0?(.6+.4*Math.abs(Math.sin(state.runTime*20))):1;
 heroShadow.position.x=state.x;heroShadow.material.opacity=.72/(1+state.y);heroShadow.scale.setScalar(1+state.y*.25);
 heroReflection.position.set(state.x,.042,PLAYER_Z+1.32);heroReflection.material.map=heroMaps[pose];heroReflection.scale.set(1,h/3.05,1);heroReflection.material.opacity=.13/(1+state.y);
 shieldFx.visible=state.shield>0||state.drive>0;shieldFx.position.set(state.x,1.34+state.y,PLAYER_Z);shieldFx.rotation.y+=dt*1.1;shieldFx.material.color.setHex(state.drive>0?0xff60d6:0x70eaff);
 const c=colors[state.sector];scene.fog.color.lerp(new THREE.Color(c.fog),dt*.8);key.color.lerp(new THREE.Color(c.light),dt*.7);mat.neon.emissive.lerp(new THREE.Color(c.edge),dt*.6);
 shake=Math.max(0,shake-dt);
 const j=!reduced&&shake>0?rand(-shake,shake)*.55:0;
 camera.position.x=damp(camera.position.x,state.x*.34,4,dt)+j;
 const fov=innerWidth/innerHeight<.77?66:53;
 camera.position.y=damp(camera.position.y,4.55+state.y*.22,3,dt);camera.position.z=damp(camera.position.z,12.7+(state.drive>0?1.5:0),4,dt);
 camera.lookAt(state.x*.16,1.7,-24);camera.fov=damp(camera.fov,fov+(state.drive>0&&!reduced?7:0),4,dt);camera.updateProjectionMatrix();
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)$('toast').classList.remove('visible');}
 if(flashTimer>0){flashTimer-=dt;if(flashTimer<=0)$('flash').style.opacity='0';}
}
function render(t){
 requestAnimationFrame(render);const dt=Math.min(.05,Math.max(0,(t-lastTime)/1000));lastTime=t;if(!ready)return;
 step(dt);
 if(quality==='mobile')renderer.render(scene,camera);else composer.render();
}
function applyQuality(){
 if(!renderer)return;quality=$('quality').value;storage.set('chaosRiftQuality',quality);
 const pr=quality==='ultra'?Math.min(devicePixelRatio,2):quality==='high'?Math.min(devicePixelRatio,1.4):Math.min(devicePixelRatio,1.05);
 renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight);composer.setPixelRatio(pr);composer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=quality!=='mobile';key.castShadow=quality!=='mobile';reflector.visible=quality==='ultra';rain.visible=quality!=='mobile'&&!reduced;
 heroReflection.visible=quality!=='mobile';bloom.strength=quality==='ultra'?.65:.43;bloom.radius=.38;bloom.threshold=.72;renderer.toneMappingExposure=1.18;
}
function resize(){if(!camera)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();layoutSky();applyQuality();}
function bind(){
 $('start').addEventListener('click',start);$('pause').addEventListener('click',()=>action('pause'));
 $('quality').addEventListener('change',applyQuality);$('sound').addEventListener('change',()=>storage.set('chaosRiftSound',$('sound').value));
 document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();action(b.dataset.action);}));
 const keys={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',' ':'jump',ArrowDown:'slide',s:'slide',e:'drive',Shift:'drive',Escape:'pause',p:'pause'};
 addEventListener('keydown',e=>{if(e.target.matches('select,input,button'))return;const a=keys[e.key]||keys[e.key.toLowerCase()];if(a){e.preventDefault();if(!e.repeat)action(a);}});
 let pointer=null;canvas.addEventListener('pointerdown',e=>{pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);});
 canvas.addEventListener('pointerup',e=>{if(!pointer||pointer.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=null;if(Math.max(Math.abs(dx),Math.abs(dy))<22){action('jump');return;}action(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy<0?'jump':'slide');});
 canvas.addEventListener('pointercancel',()=>pointer=null);addEventListener('resize',resize);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.mode==='playing')overlay('paused');});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();state.mode='loading';$('overlay').hidden=false;$('start').disabled=true;$('loading-note').textContent='Se perdió el contexto gráfico. Recarga la página y usa gráficos Móvil.';});
}
async function init(){
 bind();
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0x11081c);scene.fog=new THREE.FogExp2(0x25142e,.012);
  camera=new THREE.PerspectiveCamera(53,innerWidth/innerHeight,.1,250);camera.position.set(0,4.55,12.7);camera.lookAt(0,1.7,-24);
  ambient=new THREE.HemisphereLight(0xc0caff,0x3b2152,2.3);scene.add(ambient);
  key=new THREE.DirectionalLight(0xffaddf,3.1);key.position.set(-7,13,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-12;key.shadow.camera.right=12;key.shadow.camera.top=14;key.shadow.camera.bottom=-14;key.shadow.normalBias=.065;key.shadow.bias=-.0003;scene.add(key,key.target);key.target.position.set(0,0,-5);
  fill=new THREE.PointLight(0xa763ff,50,35,2);fill.position.set(5,6,-11);scene.add(fill);
  const front=new THREE.PointLight(0xff437e,32,22,2);front.position.set(-5,3,2);scene.add(front);
  composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.5,.38,.72);composer.addPass(bloom);composer.addPass(new OutputPass());
  $('loading-note').textContent='Cargando entorno, iluminación y protagonista…';
  const [floor,back,...characters]=await Promise.all([loadTexture(src.road),loadTexture(src.sky),...src.heroes.map(loadTexture)]);
  roadTexture=floor;for(const t of [floor,back,...characters]){t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());}
  heroMaps=characters;makeMaterials();createSky(back);createRoad();for(let i=0;i<SEGMENTS;i++)segments.push(createSegment(i));createHero();createWeather();applyQuality();
  state.mode='menu';ready=true;$('start').disabled=false;$('start').innerHTML='ENTRAR AL RIFT <span>›</span>';$('loading-note').textContent='';$('loading-note').hidden=true;
  requestAnimationFrame(t=>{lastTime=t;render(t);});
 }catch(e){console.warn('WebGL no disponible; iniciando modo compatible',e);try{const f=await import('./fallback.js?v=crimson-04');await f.startFallback();}catch(err){console.error('Chaos Rift startup',err);$('loading-note').textContent='No fue posible cargar los recursos. Recarga la página.';$('start').textContent='REINTENTAR';$('start').disabled=false;$('start').onclick=()=>location.reload();}}
}
// Test hook: no state mutation, just diagnostics for version and gameplay.
window.chaosRiftDiagnostics=()=>({build:'04-crimson-eclipse',ready,mode:state.mode,health:state.health,distance:Math.floor(state.distance),score:Math.floor(state.score),quality,objects:objects.length,lane:state.lane,y:state.y,slide:state.slide,energy:state.energy});
init();
