// The signaling service arbitrates ownership of the six-letter room ID.
// Two standbys receive private state. This is a trust-based game.
const latencies=[];let resyncCount=0,leader=0,backup=null,quitting=false,recovering=false,recoveryStart=0,
lastSeen=0,ping=0,missed=0,pings=0,watch=0,preferred=null,retries=0
const ticket=sessionStorage.flightTicket||=crypto.randomUUID()
function cloaked(p){return p.bad&&p.invisible&&!p.dead&&p.cloakUntil>Date.now()}
function standbys(){
 return world.players.filter(p=>p.id!==leader&&!p.offline&&!p.spectator)
 .sort((a,b)=>score(a)-score(b)||a.id-b.id).slice(0,2).map(p=>p.id)
}
function score(p){return Math.round((p.rtt??120)/50)*50+(p.drops||0)*300+(p.background?1000:0)}
function enrich(m,p){
 const w=world
 m.radio=[]
 if(p.voice&&w.settings.voice!=="Disabled"&&!p.spectator){
  for(let q of w.players){
   if(q===p||!q.voice||q.offline||q.spectator)continue
   let gain=0,pan=0
   if(w.phase==="lobby"||w.phase==="end"||w.phase==="meeting"&&!!p.dead===!!q.dead)gain=1
   if(w.phase==="play"&&!!p.dead===!!q.dead&&!cloaked(q)&&!cloaked(p)&&!q.inside&&!p.inside){
    gain=Math.max(0,1-dist(p,q)/420)
    if(!p.dead&&!sight(p,q,w.settings.map))gain*=.18
    if(gain>0)pan=Math.max(-1,Math.min(1,(q.x-p.x)/350))
   }
   m.radio.push({id:q.id,key:q.voice,gain:+gain.toFixed(2),pan:+pan.toFixed(2)})
  }
 }
 if(m.backups.includes(p.id)&&(Date.now()-(p.saved||0)>480||!["play","lobby"].includes(w.phase)||p.savedCount!==w.players.length||p.savedPhase!==w.phase)){
  p.savedCount=w.players.length;p.saved=Date.now();p.savedPhase=w.phase
  m.recovery={state:structuredClone(w),time:Date.now(),seq}
 }
 if(w.phase==='meeting'&&w.settings.anonymous==='No')m.ballots=w.players.map(q=>q.vote)
 if(w.phase==='play'&&w.alarm!==5&&inRoom(p,9)&&!p.dead){
 const crew=w.players.filter(q=>!q.spectator&&!q.inside&&!q.offline&&!cloaked(q))
 m.monitor={bodies:w.bodies.filter(b=>[1,4,6,10].some(i=>inRoom(b,i))),logs:w.logs,vitals:w.players.filter(q=>!q.spectator).map(q=>[q.name,q.dead,q.color,q.id]),counts:rooms.map((_,i)=>crew.filter(q=>!q.dead&&inRoom(q,i)).length),cameras:crew.filter(q=>!q.dead&&[1,4,6,10].some(i=>inRoom(q,i))).map(q=>({name:q.name,color:q.color,x:q.x,y:q.y,skin:q.skin,hat:q.hat,pet:q.pet,face:q.face,walk:q.walk}))}
 }
 if(p.spectator){let q=w.players.find(q=>q.id===p.target&&!q.spectator)||w.players.find(q=>!q.spectator)
 if(q)Object.assign(m.players.find(a=>a.id===p.id),{x:q.x,y:q.y,inside:true})}
}
function networkPacket(m){
 if(m.error){quitting=true;fail(m.error);return true}
 lastSeen=Date.now()
 if(m.pong){ping=Math.max(0,lastSeen-m.pong);missed=Math.max(0,missed-1);latencies.push(ping);if(latencies.length>20)latencies.shift();send("quality",ping);return true}
 if(m.transfer!=null){preferred=m.transfer;backup=m.recovery||backup;setTimeout(recover,100);return true}
 if(!m.settings)return true
 if(m.recovery){backup=m.recovery;delete m.recovery}
 else if(!m.backups.includes(m.me))backup=null
 if(recovering){note("Ship connection restored");recovering=false;modal.close();lobbyKey=""}
 leader=m.leader;preferred=null;retries=0
 return false
}
function handoff(id,exit=false){
 const next=id??standbys()[0]
 if(next==null||!clients[next])return
 const state=structuredClone(world)
 if(exit)state.players=state.players.filter(p=>p.id!==leader)
 for(let [key,c] of Object.entries(clients))c.send({transfer:next,recovery:+key===next?{state,time:Date.now(),seq}:null})
 if(exit)return
 backup=null;preferred=next
 setTimeout(()=>{host=false;clients={};listing?.destroy();listing=null;peer?.destroy();peer=null;localBus&&(localBus.onmessage=null);recover()},250)
}
function recover(){
 if(quitting||host||recovering)return
 if(!s)return fail("Lost the room connection.")
 recovering=true;recoveryStart=Date.now();retries=0
 const old=link;link=null;old?.close();peer?.destroy();peer=null
 note("Reconnecting to "+code+"…");retryRoom()
}
function retryRoom(){
 if(!recovering||quitting)return
 if(Date.now()-recoveryStart>59000){recovering=false;quitting=true;fail("Could not recover this room.");return}
 const rank=s.backups.indexOf(me),priority=preferred===me?0:preferred!=null?2:rank
 const claim=backup&&(preferred==null||preferred===me||retries>1)&&priority>=0&&retries%2===0
 retries++
 setTimeout(()=>{
 if(!recovering||quitting||link||host||peer)return
 if(claim)bindRoom(true)
 else connect(code)
 },claim?350+priority*1900:1200)
}
function restoreRoom(){
 const b=backup;world=b.state;seq=b.seq;leader=world.leader=me;clients={}
 const now=Date.now(),delta=now-b.time
 for(let k of ['until','sabotage','emergencyAt','discuss','countdown','pairUntil'])if(world[k])world[k]+=delta
 for(let p of world.players){
 for(let k of ["ready","cloakUntil","cloakReady","glow","chat","moved"])if(p[k])p[k]+=delta
 if(p.offline)p.offline+=delta
 p.saved=0;p.walk=false;p.dx=p.dy=0;p.last=now;p.offline=p.id===me?0:p.offline||now+60000
 }
 world.countdown=0;backup=null;preferred=null;lobbyKey="";setDeck(world.settings.map);sync();note("You are the new host")
}
function reserve(id){
 let p=world.players.find(x=>x.id===id)
 if(!p)return
 p.drops=(p.drops||0)+1;p.offline=Date.now()+60000;p.walk=false;p.prepared=false;world.countdown=0;sync()
}
function drop(id,reason){
 const c=clients[id];delete clients[id]
 if(reason)c?.send({error:reason})
 world.players=world.players.filter(p=>p.id!==id);world.countdown=0
 check();sync();setTimeout(()=>c?.close(),350)
}
function maintain(w,n){
 for(let p of w.players){
 if(p.id===leader)continue
 if(p.offline&&n>p.offline){drop(p.id);return true}
 if(!p.offline&&n-p.last>(p.background?60000:15000)){delete clients[p.id];reserve(p.id);return true}
 }
 if(w.phase!=="lobby"&&w.phase!=="play"&&n-lastSnapshot>=2500){
 lastSnapshot=n;for(let c of Object.values(clients))c.send({keepalive:true})}
 if(w.phase==='lobby'&&w.countdown&&n>=w.countdown){w.countdown=0;act(leader,'launch');return true}
 if(w.phase==='play'&&[9,11,12].includes(w.alarm)&&n>=w.until){w.alarm=null;w.lock=null;sync()}
 if(w.phase==='play'&&w.alarm===10&&w.repairs?.length&&n>w.pairUntil){w.repairs=[];sync()}
 return false
}
setInterval(()=>{
 if(!s||host||recovering||quitting)return
 if(Date.now()-lastSeen>12000)return recover()
 pings++;missed++;send("ping",Date.now())
},2000)
function extraAction(p,a,v){
 let w=world,admin=p.id===leader,q=w.players.find(x=>x.id===v),bay=w.phase==='lobby'
 if(a==="presence"){p.background=!!v;return true}
 if(a==="voice"){
   p.voice=w.settings.voice!=="Disabled"&&typeof v==="string"&&/^asvoice-[a-f0-9-]{36}$/.test(v)?v:null
   sync();return true
 }
 if(a==='watch'&&p.spectator&&q&&!q.spectator){p.target=v;sync();return true}
 if(p.spectator&&!bay&&w.phase!=='end')return true
 if(a==='rematch'&&w.phase==='end'){
 p.rematch=true
 if(w.players.filter(x=>x.rematch).length>w.players.length/2)act(leader,'again')
 else sync()
 return true}
 if(!bay)return false
 if(a==='prepare'){p.prepared=!p.prepared;w.countdown=0}
 else if(a==='start'&&admin){
 if(w.players.some(x=>x.offline||x.id!==leader&&!x.prepared))return note("Waiting for pilots to ready up")
 w.countdown=w.countdown?0:Date.now()+5000
 }else if(a==='suit'&&v){
 for(let k of ['hat','pet','skin','color'])if(Number.isInteger(v[k])&&v[k]>=0&&v[k]<({hat:4,pet:3,skin:3,color:15})[k]&&(k!=='color'||!w.players.some(x=>x.color===v[k])))p[k]=v[k]
 }else if(a==='kickvote'&&q&&q.id!==leader&&q!==p){
 p.kick=v
 if(w.players.filter(x=>x.kick===v).length>w.players.length/2)drop(v,'Removed by vote')
 }else return false
 sync();return true
}
function filterShips(t){for(let p of document.querySelectorAll('#ships p'))p.hidden=!p.textContent.toLowerCase().includes(t.toLowerCase())}
function saveSettings(){
 if(!host)return
 let cap=+$("#capacity").value
 if(cap<world.players.length||cap<=2*Number($("#traitors").value))return alert("Increase capacity or reduce impostors.")
 for(let k in opts)world.settings[k]=opts[k][$("#"+k).selectedIndex]
 world.pub=!!$("#privacy").selectedIndex;world.title=$("#shipname").value.trim()||"Night shift"
 if(!world.pub){listing?.destroy();listing=null}else if(!listing)advertise(0)
 world.countdown=0;world.players.forEach(p=>p.prepared=false)
 setDeck(world.settings.map);modal.close();sync()
}
function lobbyBar(){
 if(!$("#crew"))$(".dock").insertAdjacentHTML("afterend",'<button id=crew onclick="crewMenu()">Crew</button><div id=launch></div>')
 $("#crew").textContent="Crew "+s.players.filter(p=>p.prepared||p.id===leader).length+"/"+s.players.length
}
function lobbyControls(min){
 return btn("Copy link","invite()")+(host?s.players.length>=min?btn(s.countdown?"Cancel":"Start","send('start')","mint"):"<span>Need "+min+" pilots</span>":btn(player.prepared?"Unready":"Ready","send('prepare')","mint"))
}
function crewMenu(){
 pop("Flight roster",'<p>'+esc(s.title)+' · '+(s.pub?"Public":"Private")+'</p>'+s.players.map(q=>'<div class=member><b style="color:'+colors[q.color]+'">'+esc(q.name)+(q.offline?" · away":q.id===leader?" ★":q.prepared?" ✓":"")+'</b>'+(q.id!==me&&q.id!==leader?(host?btn("Host","manage("+q.id+",0)")+btn("Kick","manage("+q.id+",1)")+btn("Ban","manage("+q.id+",2)"):btn("Vote kick","send(\'kickvote\',"+q.id+");modal.close()")):"")+'</div>').join("")+"<p></p>"+(host?btn("Room settings","setup(true)"):"")+btn("Suit up","suit()")+btn("Practice","practice()")+closeBtn)
}
function manage(id,mode){
 if(!host)return
 let p=world.players.find(q=>q.id===id)
 if(!p)return
 if(!confirm(["Transfer host to ","Kick ","Ban "][mode]+p.name+"?"))return
 modal.close()
 if(!mode)return handoff(id)
 if(mode===2)world.ban.push(p.ticket)
 drop(id,mode===2?"Room ban":"Removed from room")
}
function watchNext(){let a=s.players.filter(p=>!p.spectator);if(a.length)send("watch",a[++watch%a.length].id)}

// Reliable channels carry movement deltas between full keyframes.
function transmit(c,m){
 m.serial=c.serial=(c.serial||0)+1
 if(!m.recovery&&m.phase==="play"&&m.now-c.fullAt<1000&&c.phase==="play"&&!m.monitor&&!c.monitor){
  let delta={now:m.now,delta:true,serial:m.serial,flight:m.flight,players:m.players}
  for(let k of Object.keys(m)){
   if(["now","players","recovery"].includes(k))continue
   if(JSON.stringify(c.base[k])!==JSON.stringify(m[k]))delta[k]=m[k]
  }
  c.send(delta)
 }else{c.send(m);c.fullAt=m.now}
 c.phase=m.phase;c.monitor=!!m.monitor
 c.base={...m,players:null,recovery:null,bodies:m.bodies.slice(),repairs:m.repairs?.slice()}
}
