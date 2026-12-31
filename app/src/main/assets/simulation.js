/* Fixed-step arcade simulation. Distances and elevations are in metres. */
(function(root){
'use strict';
const lanes=[-1,0,1], clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const zones=['BAHÍA CELESTE','CUMBRES DE ÁMBAR','ÓRBITA PRISMA'];
class Race {
  constructor(emit=()=>{},seed=1){
    this.emit=emit; this.seed=seed>>>0;
    this.d=0; this.t=0; this.speed=20; this.base=20;
    this.x=0; this.target=0; this.jump=0; this.vy=0; this.air=0;
    this.slide=0; this.boost=0; this.energy=25; this.guard=false; this.magnet=0;
    this.hearts=3; this.hit=0; this.safe=0; this.combo=0; this.prisms=0; this.streak=0;
    this.broken=0; this.lap=0; this.sector=0; this.zone=0; this.over=false;
    this.rail=false; this.phase=0; this.items=[]; this.next=0; this.lastLane=0;
    this.nextSection();
  }
  rnd(){this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;return this.seed/4294967296}
  get title(){return zones[this.zone]}
  get mult(){return 1+Math.min(3,Math.floor(this.combo/12))}
  get railD(){return this.d%600}
  static railAt(d){return d>=0 && d%600>=440 && d%600<553}
  nextSection(){
    const s=this.next++,o=s*600;
    const add=(z,l,k,h=0)=>this.items.push({d:o+z,l,k,h,used:false});
    const gems=(z,l,n,step=5)=>{for(let i=0;i<n;i++)add(z+i*step,l,'gem',.88)};
    const row=(z,k)=>lanes.forEach(l=>add(z,l,k));
    const vault=z=>{row(z,'low');for(let j=-2;j<=2;j++)add(z+j*4,0,'gem',2.25-.28*j*j)};
    if(!s){
      gems(13,0,9,5); vault(78);
      gems(99,0,4);add(140,0,'tower');gems(123,-1,7);gems(123,1,7);
      row(197,'gate');gems(212,0,6);add(232,1,'guard');add(232,-1,'guard');
      add(260,1,'low');add(260,-1,'low');add(260,0,'tower');gems(272,-1,6);
      add(305,-1,'magnet');add(305,1,'magnet');add(320,0,'tower');gems(330,1,5);
      row(370,'low');gems(390,0,7);add(412,-1,'guard');
    }else{
      const count=Math.min(11,7+Math.floor(s/2)),gap=365/(count-1);
      let lane=this.lastLane;
      for(let j=0;j<count;j++){
        const z=46+gap*j;
        let next=clamp(lane+(this.rnd()>.5?1:-1),-1,1);
        if(next===lane)next=0;
        if(j===1||j===count-2)row(z,j===1?'low':'gate');
        else{
          const roll=this.rnd();
          for(const l of lanes)if(l!==next)add(z,l,roll<.32?'tower':this.rnd()<.48?'tower':this.rnd()<.5?'gate':'low');
        }
        gems(z-14,next,5,5);
        if(j===0||j===Math.floor(count/2))add(z+12,next, j===0?'magnet':'guard');
        lane=next;
      }
      this.lastLane=lane;
    }
    for(const l of lanes)gems(444,l,4,6);
    gems(467,-1,5);gems(493,0,5);gems(519,1,5);
    if(s>0){add(483,1,'tower');add(511,-1,'tower');add(534,0,'tower')}
    add(570,0,'heart');gems(579,0,4);
    this.items.sort((a,b)=>a.d-b.d);
  }
  input(key){
    if(this.over)return;
    if(key==='left'||key==='right'){
      const old=this.target;
      this.target=clamp(this.target+(key==='left'?-1:1),-1,1);
      if(old!==this.target)this.emit('lane');return;
    }
    if(key==='up'&&this.air<2){
      this.slide=0;this.vy=this.air===0?9.8:8.6; this.air++;this.emit('jump',this.air);
    }
    if(key==='down'){
      this.jump=0;this.air=0;this.vy=0;this.slide=.86;this.emit('slide');
    }
    if(key==='boost'&&this.energy>=100&&this.boost<=0){
      this.boost=4.3;this.energy=0;this.slide=0;this.emit('boost');
    }
  }
  fill(amount){
    if(this.boost>0||this.energy>=100)return;
    this.energy=Math.min(100,this.energy+amount);
    if(this.energy===100)this.emit('ready');
  }
  collect(a){
    a.used=true;
    if(a.k==='gem'){
      this.combo++;this.prisms+=this.mult;this.streak=Math.max(this.streak,this.combo);
      this.fill(5);this.emit('gem',a);
    }else{
      if(a.k==='guard')this.guard=true;
      else if(a.k==='magnet')this.magnet=8;
      else if(a.k==='heart'){if(this.hearts===3){this.fill(25);this.emit('bonus');return}this.hearts++}
      this.emit(a.k,a);
    }
  }
  check(a){
    if(a.used)return;
    const z=a.d-this.d,side=Math.abs(this.x-a.l),k=a.k;
    if(k==='gem'||k==='guard'||k==='heart'||k==='magnet'){
      const attract=k==='gem'&&(this.boost>0||this.magnet>0)&&z<5;
      if(z> -1.7&&(attract||(z<1.6&&side<.58&&(k!=='gem'||Math.abs(this.jump+.86-a.h)<1.38))))this.collect(a);
      return;
    }
    if(z>.58||z<-.35||side>=.54)return;
    if(this.boost>0){a.used=true;this.broken++;this.emit('break',a);return}
    if((k==='low'&&this.jump>.76)||(k==='gate'&&this.slide>0)){a.used=true;this.fill(4);return}
    if(this.safe>0)return;
    a.used=true;this.safe=1.7;
    if(this.guard){this.guard=false;this.emit('block');return}
    this.hearts--;this.hit=.68;this.combo=0;this.speed*=.56;this.emit('hurt');
    if(!this.hearts){this.over=true;this.emit('end')}
  }
  step(dt){
    if(this.over)return;
    this.t+=dt;
    for(const k of ['slide','magnet','boost','safe','hit']){
      if(k==='boost'&&this[k]>0&&this[k]<=dt)this.safe=Math.max(this.safe,.9);
      this[k]=Math.max(0,this[k]-dt);
    }
    this.base=Math.min(40,20+this.d*.0075);
    const desired=this.base*(this.boost?1.94:this.rail?1.35:1);
    this.speed+=(desired-this.speed)*(1-Math.exp(-dt*(this.hit?1.3:5)));
    this.d+=this.speed*dt; this.phase+=dt*Math.min(23,15+this.speed*.18);
    if(this.d+240>this.next*600)this.nextSection();
    if(Math.floor(this.d/600)!==this.sector){
      this.sector++;this.zone=this.sector%3;this.lap=Math.floor(this.sector/3);this.emit('zone',this.zone);
    }
    if(Race.railAt(this.d)!==this.rail){this.rail=!this.rail;if(this.rail)this.emit('rail')}
    this.x+=clamp(this.target-this.x,-dt*7.65,dt*7.65);
    if(this.air){
      this.vy-=22.5*dt;this.jump=Math.max(0,Math.min(3.7,this.jump+this.vy*dt));
      if(this.jump===0){this.air=0;this.vy=0;this.emit('land')}
    }
    while(this.items.length&&this.items[0].d<this.d-9)this.items.shift();
    for(const a of this.items){if(a.d-this.d>7||this.over)break;this.check(a)}
  }
  cue(){
    if(this.boost>0||this.hit>0)return '';
    if(this.d<9)return '';
    if(this.d<42)return 'RECOGE LOS PRISMAS';
    if(this.d>=53&&this.d<79)return this.d>64?'¡SALTA!':'PREPARA EL SALTO';
    if(this.d>108&&this.d<139&&this.target===0)return 'CAMBIA DE CARRIL';
    if(this.d>166&&this.d<198)return this.d>180?'¡DESLÍZATE!':'PREPÁRATE PARA BAJAR';
    if(this.energy>=100&&this.d<307&&this.d>202)return '¡ACTIVA EL IMPULSO!';
    if(this.d>535&&this.d<564&&this.hearts<3)return 'VIDA EN EL CENTRO';
    return '';
  }
}
root.Race=Race;
})(typeof window!=='undefined'?window:globalThis);
