const fs = require("fs"),
  vm = require("vm"),
  assert = require("assert");
let src = ["shadow.js","systems.js","cockpit.js"].map(f=>fs.readFileSync(f,"utf8")).join("\n")+"\n"+ fs.readFileSync("game.js", "utf8");
let ctx = {
  crypto,
  console,
  assert,
  structuredClone,
  sessionStorage:{},localStorage: {},
  document: { querySelector: () => ({}), addEventListener() {} },
  setInterval: (f) => (ctx.tick = f),
};
vm.runInNewContext(
  src.slice(0, src.indexOf("let lobbyKey")) +
    `
sync=()=>{};
host=true;s={};
function start(){
world={settings:{map:'Kestrel',speed:1,vision:1,traitors:1,distance:89,tasks:4,cooldown:10,vote:30},phase:'lobby',players:[],log:[],bodies:[],alarm:null}
for(let i=0;i<4;i++)add(i,{})
act(0,'launch');resetPositions()
return world.players.find(p=>p.bad)
}
let q=start()
Object.assign(q,vent(0));act(q.id,'vent');assert(q.inside);act(q.id,'vent',3);assert(dist(q,vent(3))===0)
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
vm.runInNewContext(`
q=start()
world.sabotage=0;act(q.id,'alarm',7)
Object.assign(q,station(7));act(q.id,'fix')
assert.equal(world.alarm,7)
Object.assign(q,station(1));act(q.id,'fix')
assert.equal(world.alarm,null)
world.sabotage=0;act(q.id,'alarm',10)
Object.assign(q,station(10));act(q.id,'fix')
Object.assign(q,station(3));act(q.id,'fix')
assert.equal(world.alarm,10)
let partner=world.players.find(x=>x.id!==q.id)
Object.assign(partner,station(3));act(partner.id,'fix');assert.equal(world.alarm,null)
world.sabotage=0;act(q.id,'doors',4);assert.equal(world.lock,4)
maintain(world,world.until+1);assert.equal(world.lock,null)
for(let i of [5,9,12]){
 world.sabotage=0;act(q.id,"alarm",i);assert.equal(world.alarm,i)
 Object.assign(q,station(i));act(q.id,'fix');assert.equal(world.alarm,null)
}
console.log('Sabotage checks passed')
`,ctx)
