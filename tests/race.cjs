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
