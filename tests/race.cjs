const fs=require('fs'),assert=require('assert/strict'),path=require('path');
const base=path.resolve(process.env.WEB||'app/src/main/assets');
global.window=global;require(base+'/three.js');const T=global.THREE;
T.WebGLRenderer=class {setClearColor(){}setSize(){}setPixelRatio(){}render(){}};
T.TextureLoader.prototype.load=()=>new T.Texture();
const el={focus(){},blur(){},style:{},dataset:{},firstElementChild:{style:{}},pause(){},async play(){},getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}};
Object.assign(global,{window:global,location:{},document:{documentElement:{},activeElement:el,getElementById:()=>el,createElement:()=>el},innerWidth:900,innerHeight:480,devicePixelRatio:1,onresize:null,onkeydown:null,onkeyup:null,requestAnimationFrame(){}});
const read=n=>fs.readFileSync(base+'/'+n+'.js','utf8');
eval(read('hero')+'\n'+read('game').replace('menu();let last=', 'menu();('+test.toString()+')();let last='));
function test(){
 render(.016);start();for(let i=0;i<180;i++)tick(1/120);assert.equal(p.d,0);
 moveY=1;for(let i=0;i<48;i++)tick(1/120);stopInput();for(let i=0;i<120;i++)tick(1/120);assert(Math.abs(p.v)<.01);
 action('jump');tick(.1);action('jump');assert.equal(p.jumps,2);
 menu();
 for(let i=0;i<3;i++){
 start();assert.equal(stage,i);const u=(i===1?-1:1)*(5+i);
 moveY=1;const jumps=[21,44,73,96,172,197,229,253],dash=[12,109,157,243];
 for(let f=0;f<5000&&state==='run';f++){
 const d=p.d,tx=d<14?0:d<32?u:d<39?u+Math.sign(u)*2.5:d<62?0:d<91?u:d<164?0:d<190?u:i<2||d<218?0:d<248?-6:0;
 moveX=clamp((tx-p.x)*.42,-1,1);
 if(d>=jumps[0]){action('jump');jumps.shift()}
 if(d>=dash[0]){action('dash');dash.shift()}
 tick(1/120);if(f%120===0)render(.016);
 if(p.hp<3)throw Error(JSON.stringify({i,d,p}));
 }
 console.log(i,state,p.d,combo);assert.equal(combo,3);assert.equal(state,'won')
 }
}
