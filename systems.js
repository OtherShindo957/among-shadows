const alarms={3:'Lights',5:'Communications',7:'Oxygen',9:'Gravity',10:'Reactor',11:'Doors',12:'Navigation'}
function inRoom(p,i){return Math.abs(p.x-pos(i).x)<158&&Math.abs(p.y-pos(i).y)<112}
function recordRoom(p){
 if(p.dead||p.inside||cloaked(p))return
 let i=rooms.findIndex((_,k)=>inRoom(p,k))
 if(i>=0&&p.room!==i){p.room=i;world.logs.push(p.name+' → '+rooms[i]);world.logs=world.logs.slice(-10)}
}
function ventTargets(g){
 const step={Kestrel:3,Firefly:5,Drifter:7}[deck]
 return [1,-1,step,-step].map(x=>(g+x+rooms.length)%rooms.length)
}
function vents(){
 let g=rooms.findIndex((_,i)=>dist(player,vent(i))<89)
 pop("Vent routes",ventTargets(g).map(i=>btn(rooms[i],"send('vent',"+i+");modal.close()")).join("")+closeBtn)
}
function alarm(){
 pop("Sabotage",'<div class=grid>'+Object.entries(alarms).map(([k,n])=>btn(n,k==11?"lockMenu()":"send('alarm',"+k+");modal.close()","red")).join("")+'</div>'+closeBtn)
}
function lockMenu(){pop("Seal for 12s",'<div class=grid>'+rooms.map((r,i)=>btn(r,"send('doors',"+i+");modal.close()")).join("")+'</div>'+closeBtn)}
function sites(w){return w.alarm===7?[7,1]:w.alarm===10?[10,3]:w.alarm==null||w.alarm===11?[]:[w.alarm]}
function repairHere(i){return sites(s).includes(i)&&!s.repairs?.some(r=>r.i===i)}
function sabotage(p,a,v,i){
 let w=world,n=Date.now()
 if(p.bad&&n>=w.sabotage&&w.alarm==null){
 if(a==='doors'&&Number.isInteger(v)&&rooms[v]){w.lock=v;v=11;a='alarm'}
 if(a==='alarm'&&Number.isInteger(v)&&alarms[v]&&(v!==11||w.lock!=null)){
 w.alarm=v;w.repairs=[];w.until=n+(v===11?12000:v===9||v===12?22000:60000);w.sabotage=n+35000
 }}
 if(a!=='fix'||!sites(w).includes(i)||w.repairs.some(x=>x.i===i))return
 if(w.alarm===10){if(w.repairs.some(x=>x.id===p.id))return;w.pairUntil=n+3500}
 w.repairs.push({i,id:p.id})
 if(w.repairs.length===sites(w).length){w.alarm=null;w.repairs=[];w.sabotage=n+25000}
}
function taskLine(p){
 let head=p.spectator?"Spectator":p.dead?"Ghost":p.bad?(p.invisible?"Invisible Impostor":"Classic Impostor"):"Crew"
 if(s.alarm!==5&&s.settings.progress!=='Hidden')head+=' · '+(s.settings.progress==='Live'?s.done:meetingDone)+'/'+s.total+' jobs'
 if(!p.bad&&!p.spectator&&s.alarm!==5)head+='<br>'+p.tasks.map(i=>rooms[i]).join(' · ')
 if(s.alarm!=null)head+='<br>⚠ '+alarms[s.alarm]+' · '+(s.alarm===11?rooms[s.lock]:sites(s).filter(repairHere).map(i=>rooms[i]).join(' + '))+(s.alarm===10?' · pair within 3.5s':'')+([3,5].includes(s.alarm)?'':' · '+remaining(s.until)+'s')
 return head
}
function mapView(){
 if(s.alarm===12)return note("Navigation offline")
 let tiles=coords.map(({x,y},i)=>'<button class="'+(repairHere(i)||s.lock===i?'red':!player.bad&&s.alarm!==5&&player.tasks.includes(i)?'hot':'')+'" style="grid-column:'+(x/480+3)+';grid-row:'+(y/360+3)+'" onclick="roomInfo('+i+')">'+rooms[i]+(inRoom(player,i)?' ●':'')+'</button>')
 pop(deck,'<div class=atlas>'+tiles.join('')+'</div><p>● You · Gold jobs · Red alarms<br>Security has cameras, vitals and door logs.</p><p id=readout>Select a room for details.</p>'+(s.monitor?btn("Security","security()","mint"):"")+closeBtn)
}
function roomInfo(i){$("#readout").textContent=rooms[i]+' · '+(repairHere(i)?'Repair console':player.tasks.includes(i)&&s.alarm!==5?jobNames[assignment(i)]:i===9?'Monitoring station':'No open jobs')+' · '+Math.round(dist(player,pos(i))/180)+'s straight-line distance'}
function security(){
 pop("Security",'<canvas id=camScreen width=800 height=528></canvas><h3>Telemetry</h3><canvas id=medical width=800 height="'+s.players.length*50+'"></canvas><div id=feed></div>'+closeBtn)
 feed()
}
function feed(){
 const display=$('#camScreen')
 if(!display||!modal.open)return
 let m=s?.monitor
 if(!m||view!=="play"){modal.close();return}
 if(!layout?.can)return
 const c=display.getContext('2d'),t=performance.now()/1000
 c.fillStyle=ink;c.fillRect(0,0,800,528)
 for(let [k,i] of [1,4,6,10].entries()){
  const {x,y}=pos(i)
  c.save();c.translate(400*(k%2),264*Math.floor(k/2))
  c.beginPath();c.rect(3,3,394,258);c.clip()
  c.drawImage(layout.can,1200+x-200,900+y-132,400,264,0,0,400,264)
  for(let b of m.bodies||[])if(inRoom(b,i)){c.fillStyle=colors[b.color];c.fillRect(b.x-x+181,b.y-y+126,38,14)}
  for(let q of m.cameras)if(inRoom(q,i))pilot(c,200+q.x-x,116+q.y-y,.63,q,t)
  c.fillStyle='#0a233a30';for(let j=0;j<264;j+=4)c.fillRect(0,j,400,2)
  c.fillStyle='#11162ade';c.fillRect(0,0,400,32)
  c.font="22px Lilita";c.fillStyle="#84f1cb";c.fillText('●  0'+(k+1)+'   '+rooms[i],14,24)
  c.restore()
 }
 let ecg=$('#medical'),g=ecg.getContext("2d")
 if(ecg.height!==m.vitals.length*50)ecg.height=m.vitals.length*50
 g.fillStyle="#101a31";g.fillRect(0,0,800,ecg.height)
 m.vitals.forEach(([name,dead,col,id],j)=>{
  const y=25+50*j
  g.fillStyle=colors[col];g.fillRect(12,y-13,12,26)
  g.fillStyle="#e3eeff";g.font='24px Lilita';g.fillText(name,34,y+9,218)
  g.beginPath();g.strokeStyle=dead?'#ff7364':'#70efcd';g.lineWidth=3
  for(let x=265;x<647;x++){
   const k=Math.floor((x+Math.floor(t*136)+id*22)%117)
   g.lineTo(x,y+(dead?0:([1,3,6,0,-9,-16,-18,-8,6,12,5,1][k]||Math.sin(k*.15)*1.2)))
  }
  g.stroke();g.fillStyle=g.strokeStyle;g.fillText(dead?'OFFLINE':'ACTIVE',670,y+9)
 })
 update($('#feed'),'<h3>Occupancy</h3>'+m.counts.map((n,i)=>rooms[i]+' '+n).join(' · ')+'<h3>Door log</h3>'+m.logs.map(esc).join('<br>'))
}
const jobNames=['Prime pump','Align dish','Sort samples','Connect grid','Scan pass','Tune radio','Sort crates','Purge filters','Match pulse','Unlock terminal','Cool reactor','Dock shuttle','Plot route','Index files','Water plants','Mix coolant','Radar sweep','Replace fuse','Balance load','Set clocks','Open vault','Fuel tanks','Patch hull','Clear static','Sync orbit']
function assignment(i){return (i+s.seed+['Kestrel','Firefly','Drifter'].indexOf(deck)*7)%25}
function practice(){pop('Practice','<div class=grid>'+jobNames.map((n,i)=>btn(n,'job(-1,'+i+')')).join('')+'</div>'+closeBtn)}
function job(i,k=assignment(i)){
 opened=i
 const challenge=i<0,category=k%3===0?'Short':k%3===1?'Common':'Long'
 pop(jobNames[k],'<small>'+category+(challenge?' · Practice':' · '+rooms[i])+'</small><p id=hint></p><div id=puzzle class=grid></div>'+closeBtn)
 const grid=$("#puzzle"),hint=$("#hint"),range=n=>Array.from({length:n},(_,j)=>j),scramble=a=>{for(let j=a.length-1;j>0;j--){let l=rand(j+1);[a[l],a[j]]=[a[j],a[l]]}return a}
 function done(){if(!grid.isConnected||!modal.open)return;chime([440,660,880]);if(challenge){note("Practice complete");practice()}else{send("job",i);modal.close()}}
 function button(label,click){let b=document.createElement("button");b.textContent=label;b.onclick=()=>click(b);grid.append(b);return b}
 function show(t){hint.textContent=t}
 function slider(title,lo,hi,target,step=1){
 show(title+' · '+target);grid.style.display="block"
 let x=document.createElement("input");Object.assign(x,{type:"range",min:lo,max:hi,value:lo,step});grid.append(x)
 let b=button(lo,()=>+x.value===target?done():beep(100));x.oninput=()=>{b.textContent=x.value+' · Confirm';b.className=+x.value===target?'mint':''}
 }
 function sequence(a,title){
 let j=0;show(title+' · '+a.join(' → '))
 for(let n of scramble([...a]))button(n,b=>{if(n!==a[j]){beep(110);return}b.disabled=true;b.className="mint";if(++j===a.length)done()})
 }
 function gauge(goal,rate,loop){
 let x=0,dir=1
 let meter=document.createElement('progress');meter.max=100;grid.style.display='block';grid.append(meter)
 show('Stop within 7 of '+goal+'%')
 let stop=button('Stop',()=>{if(Math.abs(x-goal)<=7)done();else{x=0;dir=1}})
 let timer=setInterval(()=>{if(!grid.isConnected||!modal.open){clearInterval(timer);return}x+=rate*dir;if(x>=100){if(loop)dir=-1;else x=0}if(x<=0)dir=1;meter.value=x;stop.textContent='Stop · '+x+'%'},65)
 }
 function switches(n,title){show(title);let a=range(n).map(()=>0),bs=a.map((_,j)=>button("Off",()=>{for(let l of [j-1,j,j+1])if(l>=0&&l<n){a[l]^=1;bs[l].textContent=a[l]?'On':'Off';bs[l].className=a[l]?'mint':''}if(a.every(Boolean))done()}))}
 function tap(n,t){show(t);button(n,b=>{b.textContent=--n;if(!n)done()})}
 function pair(a){let first=null;show('Find matching pairs');scramble([...a,...a]).forEach(v=>{let b=button('?',()=>{if(b===first)return;b.textContent=v;if(!first){first=b;return}let old=first;first=null;if(v===old.textContent){b.disabled=old.disabled=true;if(!grid.querySelector('button:enabled'))done()}else{grid.style.pointerEvents='none';setTimeout(()=>{b.textContent=old.textContent='?';grid.style.pointerEvents=''},500)}})})}
 function distribute(total,n){show('Distribute equally · '+total+' units');let a=Array(n).fill(0);a.forEach((_,j)=>button('0',b=>{a[j]=(a[j]+1)%(total/n+2);b.textContent=a[j];if(a.every(x=>x===total/n))done()}))}
 switch(k){
 case 0:{
 let count=0;show('Alternate intake and exhaust to prime the pump.')
 for(const [j,name] of ['Intake','Exhaust'].entries())button(name,b=>{
 if(count%2!==j){beep(100);return}
 show('Pressure · '+(++count*10)+'%');if(count===10)done()})
 return}
 case 1:{
 let angle=0,target=45*(rand(6)+1)
 function aim(){show('Dish '+angle+'° · Satellite '+target+'°');if(angle===target)done()}
 button('↶ 45°',()=>{angle=(angle+315)%360;aim()});button('↷ 90°',()=>{angle=(angle+90)%360;aim()});aim();return}
 case 2:{
 let data=scramble([2,4,7,8,11,15])
 function classify(){if(!data.length)return done();show('Sample '+data[0]+' · even or odd?')}
 for(let j of [0,1])button(j?'Odd':'Even',()=>{if(data[0]%2!==j)return beep(100);data.shift();classify()})
 classify();return}
 case 3:{
 show('Connect each marked input to its matching output.')
 let wire=null,completed=0
 for(let n of ['A','B','C'])button('IN '+n,b=>{wire={n,b};show('Connect '+n)})
 for(let n of scramble(['A','B','C']))button('OUT '+n,b=>{if(wire?.n!==n)return beep(80);wire.b.disabled=b.disabled=true;wire=null;if(++completed===3)done()})
 return}
 case 4:{
 show('Hold the ID against the reader for two seconds.')
 const b=button('Hold ID',()=>{});let timer
 function hold(){clearTimeout(timer);timer=setTimeout(()=>{if(grid.isConnected&&modal.open)done()},2000)}
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);hold()}
 b.onkeydown=e=>{if([' ','Enter'].includes(e.key)&&!e.repeat)hold()}
 b.onkeyup=b.onlostpointercapture=b.onblur=()=>clearTimeout(timer);return}
 case 5:return slider('Tune MHz',80,110,83+rand(24))
 case 6:return sequence([9,7,5,3,1],'Heaviest first')
 case 7:{
 show('Remove all clogged filters. Leave clear filters in place.')
 let n=5
 for(let x of scramble([1,1,1,1,1,0,0,0,0]))button(x?'■':'○',b=>{if(!x)return beep(110);b.disabled=true;b.textContent='○';if(!--n)done()})
 return}
 case 8:return gauge(70,2,true)
 case 9:{
 let pin=range(4).map(()=>rand(9)+1).join(''),a=''
 show('Enter '+pin)
 for(let x of range(9))button(x+1,()=>{a+=x+1;if(!pin.startsWith(a))a='';show('Enter '+pin+' · '+a);if(a===pin)done()})
 return}
 case 10:{
 let temp=47;show('Cool to 0°C · '+temp+'°C')
 for(let n of [-10,-3,2])button((n>0?'+':'')+n+'°',()=>{temp+=n;show('Cool to 0°C · '+temp+'°C');if(!temp)done()})
 return}
 case 11:{
 let x=rand(3)-5,y=3
 function draw(){show('Center on zero · X '+x+' Y '+y);if(!x&&!y)done()}
 for(let [n,u,v] of [['←',-1,0],['→',1,0],['↑',0,1],['↓',0,-1]])button(n,()=>{x+=u;y+=v;draw()})
 draw();return}
 case 12:{
 let n=0,route=scramble(['N','S','W','E'])
 function flash(){show('Memorize · '+route.join(' → '));setTimeout(()=>{if(grid.isConnected)show('Repeat the course')},2000)}
 for(let x of ['N','E','S','W'])button(x,()=>{if(x!==route[n]){n=0;flash();return}if(++n===4)done();else show('Waypoint '+n+' / 4')})
 flash();return}
 case 13:return pair(['A','B','C','D'])
 case 14:return distribute(9,3)
 case 15:{
 let a=0,b=0
 function draw(){show('Mix 2 blue for 1 red · Fill 9 units · '+a+' blue + '+b+' red');if(a===6&&b===3)done()}
 button('Blue',()=>{if(a+b<9)a++;draw()});button('Red',()=>{if(a+b<9)b++;draw()});button('Drain',()=>{a=b=0;draw()});draw();return}
 case 16:{
 let n=0;show('Locate three moving signals.')
 const pads=range(9).map(()=>button('·',b=>{if(b.textContent!=='◉')return;b.textContent='·';if(++n===3)done()}))
 function pulse(){if(!modal.open||!grid.isConnected)return;for(let b of pads)b.textContent='·';pads[rand(9)].textContent='◉';setTimeout(pulse,1150)}
 pulse();return}
 case 17:{let target=3+rand(7);show('Insert '+target+'A fuse');for(let x of scramble(range(9)))button((x+3)+'A',()=>x+3===target?done():beep(140));return}
 case 18:{
 let left=0,loads=scramble([1,2,3,4,5,7]),right=0
 function draw(){if(!loads.length){if(left===right)return done();left=right=0;loads=[7,5,4,3,2,1]}
 show('Balance 22 kg · port '+left+' / starboard '+right+' · next '+loads[0]+' kg')}
 button('Port',()=>{left+=loads.shift();draw()});button('Starboard',()=>{right+=loads.shift();draw()});draw();return}
 case 19:{show('Match all clocks to 12');let a=[7,9,5];a.forEach((x,j)=>button(x,b=>{a[j]=a[j]%12+1;b.textContent=a[j];if(a.every(t=>t===12))done()}));return}
 case 20:{
 let dial=0,n=0
 function draw(){show('Turn dial to '+[4,1,6][n]+' then lock · '+dial)}
 button('−',()=>{dial=(dial+9)%10;draw()});button('Lock',()=>{if(dial===[4,1,6][n])n++;else n=0;if(n===3)done();else draw()});button('+',()=>{dial=(dial+1)%10;draw()});draw();return}
 case 21:{
 let tank=0;function fill(){show('Fill exactly 17 L · '+tank+' L');if(tank===17)done();if(tank>17){show('Overflow · tank drained');tank=0}}
 for(let n of [3,5])button('+'+n+' L',()=>{tank+=n;fill()});button('Drain',()=>{tank=0;fill()});fill();return}
 case 22:{
 let tools=0,repairs=0;show('Take one patch for each leak.')
 button('Take patch',()=>{tools=1;show('Select a leak')})
 for(let n of range(5))button('≈',b=>{if(!tools)return beep(120);b.disabled=true;b.textContent='✓';tools=0;show('Take another patch');if(++repairs===5)done()})
 return}
 case 23:return switches(9,'Turn all channels on. Neighbors toggle together.')
 case 24:{
 let speed=1,phase=0
 function draw(){show('Reach speed 3 and phase 0 · Speed '+speed+' / phase '+phase);if(speed===3&&phase===0)done()}
 button('Thrust',()=>{speed=speed%4+1;phase=(phase+speed)%8;draw()})
 button('Coast',()=>{phase=(phase+speed)%8;draw()})
 draw();return}

 }
}
