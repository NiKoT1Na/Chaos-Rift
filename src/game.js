import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const canvas=document.querySelector('#scene');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.3;

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x090613);
scene.fog=new THREE.FogExp2(0x10091c,.018);
const camera=new THREE.PerspectiveCamera(57,innerWidth/innerHeight,.1,180);
camera.position.set(0,5.0,10.8);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.85,.7,.2);composer.addPass(bloom);
const hemi=new THREE.HemisphereLight(0x9c8cff,0x130718,2.0);scene.add(hemi);
const key=new THREE.DirectionalLight(0xffd6fa,3.0);key.position.set(-5,10,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);scene.add(key);
const magenta=new THREE.PointLight(0xe52cff,45,28);magenta.position.set(0,5,-12);scene.add(magenta);
const red=new THREE.PointLight(0xff244e,28,22);red.position.set(7,3,-20);scene.add(red);

const loader=new GLTFLoader();
const asset=(n)=>`./assets/models/${n}.glb`;
const loaded={};
async function loadModel(name){if(loaded[name])return loaded[name];const g=await loader.loadAsync(asset(name));loaded[name]=g.scene;return g.scene;}
function cloneModel(name){return loaded[name].clone(true)}
const lanes=[-2.2,0,2.2];
const floorCanvas=document.createElement('canvas');floorCanvas.width=512;floorCanvas.height=512;const fx=floorCanvas.getContext('2d');fx.fillStyle='#17131f';fx.fillRect(0,0,512,512);let fs=721;const fr=()=>{fs=(fs*1664525+1013904223)>>>0;return fs/4294967296};for(let i=0;i<26000;i++){const a=.025+fr()*.12;fx.fillStyle=fr()>.5?'rgba(190,170,220,'+a+')':'rgba(0,0,0,'+(a*2)+')';fx.fillRect(fr()*512,fr()*512,1+fr()*3,1+fr()*2)}for(let i=0;i<75;i++){let px=fr()*512,py=fr()*512;fx.strokeStyle=i%3?'rgba(115,55,145,.22)':'rgba(255,35,105,.3)';fx.lineWidth=1+fr()*2;fx.beginPath();fx.moveTo(px,py);for(let j=0;j<5;j++){px+=(fr()-.5)*55;py+=fr()*30;fx.lineTo(px,py)}fx.stroke()}const wetTexture=new THREE.CanvasTexture(floorCanvas);wetTexture.wrapS=wetTexture.wrapT=THREE.RepeatWrapping;wetTexture.repeat.set(2,12);wetTexture.colorSpace=THREE.SRGBColorSpace;wetTexture.anisotropy=8;const floorMat=new THREE.MeshPhysicalMaterial({map:wetTexture,color:0xb5a9c9,metalness:.68,roughness:.23,clearcoat:1,clearcoatRoughness:.12});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(16,190),floorMat);floor.rotation.x=-Math.PI/2;floor.position.set(0,-.1,-65);floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(16,32,0x9e2bd4,0x392044);grid.position.set(0,-.075,-65);grid.scale.z=12;scene.add(grid);
const laneLines=[];
for(const x of [-1.1,1.1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.025,.02,190),new THREE.MeshBasicMaterial({color:0x8e2bba}));m.position.set(x,-.04,-65);scene.add(m);laneLines.push(m)}
const world=[];
function addAtmosphere(){const moon=new THREE.Mesh(new THREE.SphereGeometry(8,40,28),new THREE.MeshBasicMaterial({color:0x8d163e}));moon.position.set(0,13,-105);scene.add(moon);const halo=new THREE.Mesh(new THREE.SphereGeometry(9,40,28),new THREE.MeshBasicMaterial({color:0xe52b74,transparent:true,opacity:.13,side:THREE.BackSide}));halo.position.copy(moon.position);scene.add(halo);const ml=new THREE.PointLight(0xff315e,75,100);ml.position.set(0,12,-90);scene.add(ml);const dark=new THREE.MeshStandardMaterial({color:0x17101f,metalness:.72,roughness:.3,emissive:0x260b35,emissiveIntensity:.5});const neon=new THREE.MeshStandardMaterial({color:0x32133f,metalness:.8,roughness:.2,emissive:0xa51cbd,emissiveIntensity:1.5});for(const side of [-1,1])for(let i=0;i<9;i++){const z=-18-i*17,h=8+(i%3)*3,w=1.8+(i%2);const t=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),dark);t.position.set(side*(8.5+(i%2)*2),h/2-.1,z);scene.add(t);const roof=new THREE.Mesh(new THREE.ConeGeometry(w*.82,4,4),dark);roof.position.set(t.position.x,h+1.8,z);roof.rotation.y=Math.PI/4;scene.add(roof);const stripe=new THREE.Mesh(new THREE.BoxGeometry(.08,h*.72,.1),neon);stripe.position.set(t.position.x-side*(w/2+.05),h*.55,z);scene.add(stripe)}}
function addWorld(o){scene.add(o);world.push(o);return o}
let hero=null, heroBaseY=0, lane=1, jumping=false, sliding=false, jumpV=0, slideT=0, alive=false, distance=0, shards=0, speed=17, spawnT=0, shieldT=0, spearT=0;
const hudDist=document.querySelector('#distance'),hudScore=document.querySelector('#score'),status=document.querySelector('#status'),power=document.querySelector('#power');
const overlay=document.querySelector('#overlay');
const matGlow=new THREE.MeshStandardMaterial({color:0x9b2aff,emissive:0x6b0cff,emissiveIntensity:2.2,metalness:.3,roughness:.25});

function createAnimeHero(){
 const g=new THREE.Group();
 function makePattern(kind){
  const c=document.createElement('canvas');c.width=512;c.height=512;const q=c.getContext('2d');
  if(kind==='fabric'){
   q.fillStyle='#211a38';q.fillRect(0,0,512,512);
   for(let y=0;y<512;y+=4)for(let x=0;x<512;x+=4){const v=((x*17+y*31)%13);q.fillStyle=v>6?'rgba(220,190,255,.10)':'rgba(0,0,0,.13)';q.fillRect(x,y,2,2)}
   q.strokeStyle='rgba(237,95,205,.23)';q.lineWidth=2;for(let x=-512;x<1024;x+=32){q.beginPath();q.moveTo(x,0);q.lineTo(x+512,512);q.stroke()}
  }else if(kind==='hair'){
   const grad=q.createLinearGradient(0,0,512,0);grad.addColorStop(0,'#493267');grad.addColorStop(.3,'#c8b0f4');grad.addColorStop(.55,'#8870c3');grad.addColorStop(.8,'#e0c9ff');grad.addColorStop(1,'#4a2c68');q.fillStyle=grad;q.fillRect(0,0,512,512);
   for(let x=0;x<512;x+=5){q.strokeStyle=x%3?'rgba(255,238,255,.18)':'rgba(40,15,65,.2)';q.lineWidth=1;q.beginPath();q.moveTo(x,0);q.bezierCurveTo(x+18,160,x-16,340,x+4,512);q.stroke()}
  }else{
   q.fillStyle='#ffd0c8';q.fillRect(0,0,512,512);for(let i=0;i<18000;i++){const v=Math.random();q.fillStyle=v>.5?'rgba(255,255,255,.035)':'rgba(120,55,65,.025)';q.fillRect(Math.random()*512,Math.random()*512,2,2)}
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;
 }
 const skinMap=makePattern('skin'),hairMap=makePattern('hair'),fabricMap=makePattern('fabric');
 const skin=new THREE.MeshStandardMaterial({map:skinMap,color:0xffd8d0,roughness:.76});
 const hair=new THREE.MeshStandardMaterial({map:hairMap,color:0xffffff,roughness:.32,metalness:.06,emissive:0x251039,emissiveIntensity:.18});
 const hairDark=new THREE.MeshStandardMaterial({color:0x39204f,roughness:.38});
 const uniform=new THREE.MeshStandardMaterial({map:fabricMap,color:0xffffff,roughness:.48,metalness:.12});
 const trim=new THREE.MeshStandardMaterial({color:0xe94dba,metalness:.55,roughness:.24,emissive:0x8c1a80,emissiveIntensity:.8});
 const white=new THREE.MeshStandardMaterial({color:0xfff2f7,roughness:.4});
 const iris=new THREE.MeshStandardMaterial({color:0x9d48e8,roughness:.25,emissive:0x45118a,emissiveIntensity:.35});
 const black=new THREE.MeshStandardMaterial({color:0x160f25,roughness:.4});
 function mesh(geo,mat,x,y,z,rx=0,ry=0,rz=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;g.add(m);return m}
 function limb(a,b,r1,r2,mat){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=new THREE.Vector3().subVectors(B,A);const m=mesh(new THREE.CylinderGeometry(r2,r1,d.length(),24,1),mat,...A.clone().add(B).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return m}
 // legs and tall boots
 for(const x of [-.19,.19]){
  limb([x,.22,0],[x,.82,0],.105,.09,skin);
  mesh(new THREE.CapsuleGeometry(.105,.43,10,20),uniform,x,.34,.035);
  mesh(new THREE.BoxGeometry(.25,.12,.38),hairDark,x,.12,.10);
  mesh(new THREE.BoxGeometry(.23,.07,.12),trim,x,.51,.10);
 }
 // flared pleated skirt
 mesh(new THREE.CylinderGeometry(.43,.31,.38,48,4,true),uniform,0,1.03,0);
 mesh(new THREE.TorusGeometry(.33,.025,16,48),trim,0,.84,0);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;mesh(new THREE.BoxGeometry(.025,.28,.025),trim,Math.sin(a)*.34,1.02,Math.cos(a)*.34,0,a,0)}
 // torso, collar and tie
 mesh(new THREE.CapsuleGeometry(.22,.42,12,24),uniform,0,1.43,0);
 mesh(new THREE.ConeGeometry(.13,.2,4),white,0,1.68,.04,0,Math.PI/4,0);
 mesh(new THREE.ConeGeometry(.055,.25,4),trim,0,1.48,.19,Math.PI,0,0);
 // arms with cuffs
 limb([-.22,1.58,0],[-.43,1.12,.04],.09,.065,uniform);
 limb([.22,1.58,0],[.43,1.12,.04],.09,.065,uniform);
 mesh(new THREE.SphereGeometry(.085,24,20),skin,-.43,1.08,.05);
 mesh(new THREE.SphereGeometry(.085,12,10),skin,.43,1.08,.05);
 mesh(new THREE.TorusGeometry(.085,.018,6,14),trim,-.34,1.28,.05,Math.PI/2,0,0);
 mesh(new THREE.TorusGeometry(.085,.018,6,14),trim,.34,1.28,.05,Math.PI/2,0,0);
 // neck and face, facing camera (+Z)
 mesh(new THREE.CylinderGeometry(.09,.1,.16,24),skin,0,1.78,0);
 mesh(new THREE.SphereGeometry(.31,48,36),skin,0,2.08,.035);
 // hair cap, side locks and long twin tails
 mesh(new THREE.SphereGeometry(.325,48,32,0,Math.PI*2,0,Math.PI*.62),hair,0,2.18,-.005);
 mesh(new THREE.SphereGeometry(.19,32,24),hair,-.27,2.02,-.015);
 mesh(new THREE.SphereGeometry(.19,16,12),hair,.27,2.02,-.015);
 for(const side of [-1,1]){
  limb([side*.24,2.15,-.05],[side*.38,1.75,-.13],.13,.07,hair);
  limb([side*.38,1.75,-.13],[side*.43,1.42,-.12],.07,.025,hair);
 }
 // fringe locks over forehead
 for(let i=0;i<5;i++){const x=-.22+i*.11;const b=mesh(new THREE.ConeGeometry(.075,.25,24),hair,x,2.24,.235,0,0,(i-2)*-.13);b.scale.y=1.2}
 // eyes, brows, nose and mouth
 for(const x of [-.12,.12]){
  mesh(new THREE.SphereGeometry(.067,16,12),white,x,2.09,.294);
  mesh(new THREE.SphereGeometry(.039,14,10),iris,x,2.085,.35);
  mesh(new THREE.SphereGeometry(.018,10,8),black,x,2.085,.379);
  mesh(new THREE.SphereGeometry(.012,8,6),white,x-.012,2.105,.392);
  mesh(new THREE.BoxGeometry(.10,.018,.025),hairDark,x,2.19,.29,0,0,x<0?.12:-.12);
 }
 mesh(new THREE.SphereGeometry(.022,8,6),skin,0,2.02,.31);
 mesh(new THREE.TorusGeometry(.035,.008,6,12,Math.PI),hairDark,0,1.98,.30,Math.PI,0,0);

 // A single flowing back-hair mantle gives the silhouette a clear feminine anime read.
 const backHair=mesh(new THREE.SphereGeometry(1,48,32),hair,0,1.93,-.19);
 backHair.scale.set(.34,.62,.22);
 for(let side of [-1,1]){
  const lock=mesh(new THREE.CapsuleGeometry(.105,.72,12,20),hair,side*.25,1.52,-.20,side*.10,0,side*-.12);
  lock.scale.set(.82,1.12,.8);
  const ribbon=mesh(new THREE.CapsuleGeometry(.018,.55,8,12),trim,side*.30,1.50,-.095,side*.08,0,side*-.12);
  ribbon.scale.set(.7,1,.7);
 }
 // Rounded shoulder silhouette and tailored jacket panels.
 mesh(new THREE.SphereGeometry(.19,32,24),uniform,-.19,1.58,0,0,0,-.2).scale.set(1,.78,.82);
 mesh(new THREE.SphereGeometry(.19,32,24),uniform,.19,1.58,0,0,0,.2).scale.set(1,.78,.82);
 mesh(new THREE.BoxGeometry(.035,.34,.025),trim,0,1.42,.218);

 // beret and luminous hair ornament
 mesh(new THREE.CylinderGeometry(.23,.28,.10,40),hairDark,0,2.43,-.01);
 mesh(new THREE.SphereGeometry(.27,40,24,0,Math.PI*2,0,Math.PI/2),hairDark,0,2.45,-.01);
 mesh(new THREE.SphereGeometry(.055,12,10),trim,.20,2.42,.13);
 // shoulders and jacket details
 mesh(new THREE.SphereGeometry(.105,12,10),trim,-.2,1.61,.02);
 mesh(new THREE.SphereGeometry(.105,12,10),trim,.2,1.61,.02);
 g.scale.setScalar(1);return g;
}

function addFallbackHero(){const group=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.9,5,10),new THREE.MeshStandardMaterial({color:0x25213d,metalness:.25,roughness:.45}));body.position.y=1.25;group.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),new THREE.MeshStandardMaterial({color:0xffd5c8}));head.position.y=2.15;group.add(head);return group}
function fitModel(obj,height){const box=new THREE.Box3().setFromObject(obj);const size=box.getSize(new THREE.Vector3());const s=height/Math.max(size.y,.001);obj.scale.setScalar(s);const b2=new THREE.Box3().setFromObject(obj);obj.position.y-=b2.min.y;return obj}
function setHeroPose(){if(!hero)return;hero.position.x=THREE.MathUtils.damp(hero.position.x,lanes[lane],12,clock.getDelta());if(sliding){hero.scale.y=THREE.MathUtils.damp(hero.scale.y,.58,16,clock.getDelta())}else{hero.scale.y=THREE.MathUtils.damp(hero.scale.y,1,12,clock.getDelta())}}
function placeModel(name,x,y,z,scale=1){const o=cloneModel(name);o.position.set(x,y,z);o.scale.multiplyScalar(scale);return addWorld(o)}
function clearWorld(){for(const o of world)scene.remove(o);world.length=0}
function spawnObstacle(){const laneIdx=Math.floor(Math.random()*3),x=lanes[laneIdx],r=Math.random();let name=r<.38?'obstacle_jump_crystal':r<.72?'obstacle_slide_barrier':'obstacle_lane_spikes';const o=placeModel(name,x,0,-48,1);o.userData={kind:'obstacle',lane:laneIdx,passed:false};}
function spawnPickup(){const laneIdx=Math.floor(Math.random()*3),x=lanes[laneIdx];const isPower=Math.random()<.22;const name=isPower?(Math.random()<.5?'powerup_energy_shield':'powerup_chaos_spear'):'collectible_chaos_ring';const o=placeModel(name,x,1.2,-48,1);o.userData={kind:isPower?'power': 'shard',lane:laneIdx,power:name};}
function hitTest(o){return o.userData.lane===lane&&Math.abs(o.position.z-1.0)<1.35}
function endGame(){alive=false;overlay.style.display='grid';document.querySelector('.panel h1').innerHTML='RIFT <em>COLLAPSED</em>';document.querySelector('.panel p').textContent=`Distancia: ${Math.floor(distance)} m · Rift Shards: ${shards}. Vuelve a intentarlo.`;document.querySelector('#start').textContent='REINTENTAR';}
function action(a){if(!alive)return;if(a==='left')lane=Math.max(0,lane-1);if(a==='right')lane=Math.min(2,lane+1);if(a==='jump'&&!jumping&&!sliding){jumping=true;jumpV=9.2}if(a==='slide'&&!jumping){sliding=true;slideT=.72}}
const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);if(alive){distance+=speed*dt;hudDist.textContent=String(Math.floor(distance)).padStart(4,'0');spawnT-=dt;if(spawnT<=0){spawnObstacle();if(Math.random()<.9)spawnPickup();spawnT=Math.max(.52,1.12-distance/1400)}speed=Math.min(29,17+distance/180);
 if(jumping){hero.position.y+=jumpV*dt;jumpV-=24*dt;if(hero.position.y<=heroBaseY){hero.position.y=heroBaseY;jumping=false}}
 if(sliding){slideT-=dt;if(slideT<=0)sliding=false;hero.scale.y=THREE.MathUtils.damp(hero.scale.y,.55,18,dt)}else hero.scale.y=THREE.MathUtils.damp(hero.scale.y,1,12,dt);
 hero.position.x=THREE.MathUtils.damp(hero.position.x,lanes[lane],13,dt);hero.rotation.z=THREE.MathUtils.damp(hero.rotation.z,(lanes[lane]-1)*-.09,9,dt);
 for(let i=world.length-1;i>=0;i--){const o=world[i];o.position.z+=speed*dt;if(o.userData.kind==='shard'||o.userData.kind==='power')o.rotation.y+=dt*2.8;
 if(o.position.z>3){scene.remove(o);world.splice(i,1);continue}
 if(!o.userData.passed&&hitTest(o)){o.userData.passed=true;if(o.userData.kind==='shard'){shards++;hudScore.textContent=shards;scene.remove(o);world.splice(i,1)}else if(o.userData.kind==='power'){if(o.userData.power==='powerup_energy_shield')shieldT=6;else spearT=6;power.textContent=shieldT>0?'ENERGY SHIELD ACTIVE':'CHAOS SPEAR ACTIVE';scene.remove(o);world.splice(i,1)}else if(o.userData.kind==='obstacle'){if(shieldT>0){shieldT=0;power.textContent='SHIELD CONSUMED'}else if(spearT>0){spearT=0;power.textContent='RIFT SPEAR: IMPACT NEGATED'}else endGame()}}}
 if(shieldT>0)shieldT-=dt;if(spearT>0)spearT-=dt;if(shieldT<=0&&spearT<=0)power.textContent='';
 }
 composer.render()}
async function init(){status.textContent='CARGANDO MODELOS 3D…';addAtmosphere();try{
 const names=['dimension_01_gothic_avenue','dimension_portal_gate','collectible_chaos_ring','obstacle_jump_crystal','obstacle_slide_barrier','obstacle_lane_spikes','powerup_energy_shield','powerup_chaos_spear','gothic_rift_arch','gothic_tower_module','rift_crystal','basalt_energy_obstacle'];
 await Promise.all(names.map(loadModel));
 const avenue=cloneModel('dimension_01_gothic_avenue');avenue.position.set(0,0,-48);avenue.scale.setScalar(1);addWorld(avenue);
 for(let i=0;i<5;i++){const tower=cloneModel('gothic_tower_module');tower.position.set(i%2?8:-8,0,-12-i*25);tower.scale.setScalar(1.1);addWorld(tower)}
 for(let i=0;i<3;i++){const arch=cloneModel('gothic_rift_arch');arch.position.set(0,0,-20-i*45);addWorld(arch)}
 const gate=cloneModel('dimension_portal_gate');gate.position.set(0,0,-30);addWorld(gate);
 hero=createAnimeHero();hero.position.set(0,0,1.2);heroBaseY=hero.position.y;hero.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(hero);
 }catch(e){console.error(e);hero=fitModel(addFallbackHero(),2.65);hero.position.set(0,0,1.2);scene.add(hero);status.textContent='MODO DE RESPALDO · REVISA LA CONSOLA'} 
 status.textContent='RIFT ESTABLE · PREPARADA';}
function start(){distance=0;shards=0;speed=17;spawnT=.2;lane=1;shieldT=0;spearT=0;hudDist.textContent='0000';hudScore.textContent='0';power.textContent='';for(let i=world.length-1;i>=0;i--){const o=world[i];if(o.userData && o.userData.kind){scene.remove(o);world.splice(i,1)}}alive=true;overlay.style.display='none';}
document.querySelector('#start').addEventListener('click',start);
document.querySelectorAll('[data-action]').forEach(b=>{const a=b.dataset.action;b.addEventListener('pointerdown',e=>{e.preventDefault();action(a)})});
addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')action('left');if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')action('right');if(e.key===' '||e.key==='ArrowUp'||e.key.toLowerCase()==='w')action('jump');if(e.key==='ArrowDown'||e.key.toLowerCase()==='s')action('slide')});
let sx=0,sy=0;canvas.addEventListener('touchstart',e=>{sx=e.changedTouches[0].clientX;sy=e.changedTouches[0].clientY},{passive:true});canvas.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;if(Math.abs(dx)>Math.abs(dy))action(dx>0?'right':'left');else action(dy<0?'jump':'slide')},{passive:true});
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))});
init();animate();
