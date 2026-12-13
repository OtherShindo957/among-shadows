// Four isolated JS contexts, deterministic in-memory channels and a virtual clock.
// No external service, real browser or WebRTC is involved.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
let now=100000,queue=[],peers=new Map(),blocked=0
function run(ms){
 const end=now+ms
 while(true){
  queue.sort((a,b)=>a.t-b.t);let q=queue[0]
  if(!q||q.t>end)break
  queue.shift();now=q.t
  if(!q.dead&&!q.env.closed){q.f();if(q.period){q.t+=q.period;queue.push(q)}}
 }
 now=end
}
function client(){
 let env={console,crypto,structuredClone,sessionStorage:{},localStorage:{},location:{hash:''},navigator:{},Date:class extends Date{static now(){return now}},requestAnimationFrame(){},innerWidth:1100,innerHeight:690,devicePixelRatio:1,addEventListener(){},removeEventListener(){},window:{},alert:console.log}
 function defer(f,ms=1,period=0){const q={t:now+ms,f,period,env};queue.push(q);return q}
 env.setInterval=(f,ms)=>defer(f,ms,ms);env.setTimeout=defer;env.clearInterval=env.clearTimeout=q=>{if(q)q.dead=true}
 const canvas=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})
 env.Path2D=class{}
 const el=()=>({dataset:{},style:{setProperty(){}},getContext:()=>canvas,children:[],classList:{toggle(){}},value:'',selectedIndex:0,querySelector:()=>el(),querySelectorAll:()=>[],insertAdjacentHTML(){},append(){},showModal(){this.open=true},close(){this.open=false},focus(){}})
 const nodes=new Map()
 env.document={body:el(),documentElement:el(),createElement:el,addEventListener(){},querySelectorAll:()=>[],querySelector:k=>{
 if(['#feed','#launch','#count','.talking'].includes(k))return null
 if(!nodes.has(k))nodes.set(k,el())
 return nodes.get(k)
 }}
 class Event{constructor(){this.h={}}on(k,f){this.h[k]=f}emit(k,v){this.h[k]?.(v)}}
 class Channel extends Event{
 send(m){let data=JSON.parse(JSON.stringify(m));defer(()=>{if(!this.closed)this.other.emit('data',data)})}
 close(){if(this.closed)return;this.closed=this.other.closed=true;this.emit('close');this.other.emit('close')}
 }
 env.Peer=class extends Event{
 constructor(id){super();this.id=id;this.links=[];defer(()=>{if(this.destroyed)return;if(peers.has(id))return this.emit('error',{type:'unavailable-id'});peers.set(id,this);this.emit('open')})}
 connect(id){const a=new Channel(),b=new Channel();a.other=b;b.other=a;this.links.push(a)
 defer(()=>{let p=peers.get(id);if(!p)return this.emit('error',{type:'peer-unavailable'});p.links.push(b);p.emit('connection',b);b.emit('open');a.emit('open')});return a}
 destroy(){this.destroyed=true;if(peers.get(this.id)===this)peers.delete(this.id);for(let c of this.links)c.close()}
 }
 vm.createContext(env)
 for(let f of ['shadow.js','systems.js','cockpit.js','game.js','hull.js','art.js'])vm.runInContext(fs.readFileSync(f,'utf8'),env,{filename:f})
 return cmd=>vm.runInContext(cmd,env)
}
const all=Array.from({length:4},client),[a,b,c,d]=all
for(let [map,count] of [['Kestrel',14],['Firefly',18],['Drifter',22]]){
 assert.equal(a('setDeck("'+map+'");rooms.length'),count)
 assert(a('rooms.every((_,i)=>[station(i),vent(i),pos(i)].every(p=>canStand(p.x,p.y)))'))
 assert.equal(a(`(()=>{let visited=new Set([4]);for(let i of visited){for(let j=0;j<rooms.length;j++)if(sight(pos(i),pos(j),deck))visited.add(j)}return visited.size})()`),count)
}
a("create()");run(100)
for(const f of [b,c,d]){f('connect("'+a('code')+'")');run(80)}
assert.equal(a('world.players.length'),4)
for(const f of all)f('frame(200)')
b("send('move',[1,0])");run(230);assert(a('world.players[1].x')>-87)
b("send('chat','ready')");run(100);assert(d('s.log.at(-1)').includes('ready'))
for(let f of [b,c,d])f("send('prepare')")
a("world.settings.impostors='Invisible';world.settings.voice='Optional';world.settings.cloak=6;world.settings.recharge=30")
run(200);a("send('start')");run(9400)
for(let f of all){assert.equal(f("view"),"play");f("frame(500)")}
run(5800)
a("world.players.forEach(q=>Object.assign(q,pos(4),{voice:'asvoice-'+crypto.randomUUID(),dx:0,dy:0}));sync()")
run(120)
const imp=a("world.players.find(p=>p.bad).id"),crewmate=(imp+1)%4
const gain=()=>all[crewmate]("s.radio.find(q=>q.id==="+imp+").gain")
assert.equal(all[imp]("player.invisible"),true)
assert(gain()>.9)
all[crewmate]("send('cloak')");all[imp]("send('cloak')");run(230)
assert(!all[crewmate]("player.cloakUntil"))
assert.equal(gain(),0)
assert(all[crewmate]("s.players.find(q=>q.id==="+imp+").hidden"))
for(let i=0;i<25;i++)a('job(-1,'+i+')')
a('modal.close()')
let roles=a('JSON.stringify(world.players.map(p=>p.bad))')
a('handoff(1)');run(5400)
assert.equal(b('host'),true)
assert(b("world.players.find(q=>q.bad).cloakReady>Date.now()"))
// Reconnected voice nodes announce their fresh IDs after migration.
for(let f of all)f("send('voice','asvoice-'+crypto.randomUUID())")
run(6600)
assert(!b("cloaked(world.players.find(q=>q.bad))"))
all[imp]("send('cloak')");run(100)
assert(!b("cloaked(world.players.find(q=>q.bad))"))
assert(gain()>.9)
assert.equal(b('JSON.stringify(world.players.map(p=>p.bad))'),roles)
for(let f of all)assert.equal(f('leader'),1)
assert.equal(b('world.players.some(p=>p.offline)'),false)
b('world.emergencyAt=0;world.players.forEach(p=>Object.assign(p,pos(4)))')
c("send('call')");run(10500)
for(let f of all)assert.equal(f('view'),'meeting')
for(let f of all)f("send('vote',"+b('world.players.find(p=>p.bad).id')+")")
run(4400);assert.equal(a('view'),'end')
b("send('again')");run(300)
b('quitting=true;peer.destroy();globalThis.closed=true');run(4400)
assert.equal([a,c,d].filter(f=>f('host')).length,1)
assert.equal(c('s.players.length'),4)
run(61000);assert.equal(c('s.players.length'),3)
console.log("Passed invisibility, voice gating, cooldown migration, 3 connected maps, 25 task openings, 4 simulated clients, movement, chat, launch, transfer, vote, rematch, crash recovery, seat expiry")
