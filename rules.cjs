const fs = require("fs"),
  vm = require("vm"),
  assert = require("assert");
let src = fs.readFileSync("game.js", "utf8");
let ctx = {
  crypto,
  console,
  assert,
  structuredClone,
  localStorage: {},
  document: { querySelector: () => ({}), addEventListener() {} },
  setInterval: (f) => (ctx.tick = f),
};
vm.runInNewContext(
  src.slice(0, src.indexOf("let lobbyKey")) +
    `
sync=()=>{};
host=true;s={};
function start(){
world={settings:{map:'Kestrel',speed:1,vision:1,traitors:1,tasks:4,cooldown:10,vote:30},phase:'lobby',players:[],log:[],bodies:[],alarm:null}
for(let i=0;i<4;i++)add(i,{})
act(0,'start');resetPositions()
return world.players.find(p=>p.bad)
}
let q=start()
Object.assign(q,vent(0));act(q.id,'vent');assert(q.inside);act(q.id,'vent',5);assert(dist(q,vent(5))===0)
for(let j=0;j<2;j++){q.ready=0;Object.assign(q,alive().find(p=>!p.bad) ? pos(4):{});act(q.id,'kill')}
assert(world.reason.includes('outnumbered'))
q=start();world.sabotage=0;act(q.id,'alarm',7);world.until=1;check();assert(world.reason.includes('oxygen'))
q=start();world.sabotage=0;act(q.id,'alarm',3);Object.assign(q,station(3));act(q.id,'fix');assert.equal(world.alarm,null)
for(let p of world.players.filter(p=>!p.bad))for(let i of p.tasks){Object.assign(p,station(i));act(p.id,'job',i)}
assert(world.reason.includes('jobs'))
console.log('rules passed')
`,
  ctx,
);
