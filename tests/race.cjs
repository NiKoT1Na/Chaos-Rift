const assert = require('node:assert/strict');
require(process.env.GAME_JS || '../app/src/main/assets/simulation.js');
function reach(g,d) {
 while(!g.over && g.d<d)g.step(1/120);
}
let g=new Race();
reach(g,310);assert(g.over&&g.hearts===0&&Math.abs(g.d-197)<1);
g=new Race();reach(g,70);g.input('up');reach(g,126);g.input('right');reach(g,187);g.input('down');reach(g,204);
assert.equal(g.hearts,3);assert.equal(g.energy,100);g.input('boost');
assert(g.boost>4);reach(g,282);assert.equal(g.hearts,3);assert(g.broken>=1);
let t=new Race();t.input('up');for(let i=0;i<40;i++)t.step(1/120);t.input('up');t.input('up');assert.equal(t.air,2);t.input('down');assert(t.slide>0&&!t.air);
t=new Race();t.guard=true;reach(t,82);assert(!t.guard&&t.hearts===3);reach(t,151);assert.equal(t.hearts,2);
t=new Race();t.hearts=2;t.d=566;reach(t,580);assert.equal(t.hearts,3);
t=new Race();t.input('left');t.input('left');reach(t,10);assert.equal(t.x,-1);
for(let seed=1;seed<=60;seed++){
 const runner=new Race(()=>{},seed);
 for(let i=0;i<12;i++)runner.nextSection();
 const rows=new Map();
 for(const a of runner.items){
   if(!['tower','low','gate'].includes(a.k))continue;
   if(!rows.has(a.d))rows.set(a.d,[]);
   rows.get(a.d).push(a);
 }
 let last=-100;
 for(const [d,row] of rows){
   assert(d-last>=20,'Reaction gap '+d);
   assert(row.length<3||row.some(a=>a.k!=='tower'));
   last=d;
 }
}
console.log('Passed: intro, collisions, double jump, slide, lanes, guard, health, boost and generated tracks.');
const fs=require('node:fs'),path=require('node:path');
const root=path.dirname(process.env.GAME_JS || require.resolve('../app/src/main/assets/simulation.js'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length, new Set(ids).size,'Every HTML and SVG id must be unique');
for(const [,file] of html.matchAll(/(?:src|href)="(?!#)([^"]+)"/g))assert(fs.existsSync(path.join(root,file)),file);
for(const key of ['night','run','dusk','mika','actions','deck','sky'])assert(fs.statSync(path.join(root,key+'.webp')).size>50000,key);
// Simulate eight sectors without modifying the physical state of the runner.
for(let seed=1;seed<=8;seed++){
 let zones=new Set(),rails=0;
 const s=new Race(name=>{if(name==='rail')rails++},seed);
 for(let n=0;n<35000&&s.d<4800&&!s.over;n++){
   zones.add(s.zone);
   const hazards=s.items.filter(a=>!a.used&&a.d>s.d&&['tower','low','gate'].includes(a.k));
   if(hazards.length){
     const z=hazards[0].d, row=hazards.filter(a=>a.d===z), ahead=(z-s.d)/s.speed;
     if(ahead<.75&&ahead>.20){
      const clear=[-1,0,1].filter(l=>!row.some(a=>a.l===l)).sort((a,b)=>Math.abs(a-s.x)-Math.abs(b-s.x));
      let aim=clear.length?clear[0]:row.find(a=>a.k!=='tower').l;
      if(s.target!==aim)s.input(s.target>aim?'left':'right');
      if(!clear.length&&ahead<.40){
       if(row.find(a=>a.l===aim).k==='low'&&!s.air)s.input('up');
       if(row.find(a=>a.l===aim).k==='gate'&&!s.slide)s.input('down');
      }
     }
   }
   s.step(1/120);
 }
 assert(s.d>=4800&&!s.over,'Full run '+seed+' stopped at '+s.d);
 assert.equal(rails,8);assert.equal(zones.size,3);
}
console.log('Passed: UI identifiers, local assets, eight 4.8 km playthroughs and all three settings.');
