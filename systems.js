const alarms={3:'Lights',5:'Communications',7:'Oxygen',9:'Gravity',10:'Reactor',11:'Doors',12:'Navigation'}
function inRoom(p,i){return Math.abs(p.x-pos(i).x)<158&&Math.abs(p.y-pos(i).y)<112}
function recordRoom(p){
 if(p.dead||p.inside)return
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
 let head=p.spectator?"Spectator":p.dead?"Ghost":p.bad?"Impostor":"Crew"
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
function security(){pop("Security",'<div id=feed></div>'+closeBtn);feed()}
function feed(){
 if(!$('#feed'))return
 let m=s.monitor
 if(!m){modal.close();return}
 update($('#feed'),'<div class=cameras>'+[1,4,6,10].map(i=>'<div>'+rooms[i]+m.cameras.filter(([n,col,x,y])=>inRoom({x,y},i)).map(([n,col,x,y])=>'<span style="left:'+(50+(x-pos(i).x)/4)+'%;top:'+(53+(y-pos(i).y)/4)+'%;color:'+colors[col]+'">● '+esc(n)+'</span>').join('')+'</div>').join('')+'</div><h3>Vitals</h3>'+m.vitals.map(([n,d])=>esc(n)+(d?' ×':' ♥')).join(' · ')+'<h3>Occupancy</h3>'+m.counts.map((n,i)=>rooms[i]+' '+n).join(' · ')+'<h3>Door log</h3>'+m.logs.map(esc).join('<br>'))
}
const jobNames=['Prime pump','Align dish','Sort samples','Connect grid','Scan pass','Tune radio','Sort crates','Purge filters','Match pulse','Unlock terminal','Cool reactor','Dock shuttle','Plot route','Index files','Water plants','Mix coolant','Radar sweep','Replace fuse','Balance load','Set clocks','Open vault','Fuel tanks','Patch hull','Clear static','Sync orbit']
function assignment(i){return (i+s.seed+['Kestrel','Firefly','Drifter'].indexOf(deck)*7)%25}
function practice(){pop('Practice','<div class=grid>'+jobNames.map((n,i)=>btn(n,'job(-1,'+i+')')).join('')+'</div>'+closeBtn)}
function job(i,k=assignment(i)){
 opened=i
 const challenge=i<0,category=k%3===0?'Short':k%3===1?'Common':'Long'
 pop(jobNames[k],'<small>'+category+(challenge?' · Practice':' · '+rooms[i])+'</small><p id=hint></p><div id=puzzle class=grid></div>'+closeBtn)
 const grid=$("#puzzle"),hint=$("#hint"),range=n=>Array.from({length:n},(_,j)=>j),scramble=a=>{for(let j=a.length-1;j>0;j--){let l=rand(j+1);[a[l],a[j]]=[a[j],a[l]]}return a}
 function done(){if(!grid.isConnected)return;chime([440,660,880]);if(challenge){note("Practice complete");practice()}else{send("job",i);modal.close()}}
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
 case 0:return tap(7,'Pump until pressure stabilizes')
 case 1:return slider('Set angle',0,180,10+rand(16)*10,5)
 case 2:return sequence(['A','B','C','D','E'],'Alphabetical order')
 case 3:return switches(6,'Light every circuit. Adjacent circuits toggle too.')
 case 4:{show('Hold the ID for two seconds');let b=button('Hold ID',()=>{}),start;b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);start=setTimeout(done,2000)};b.onlostpointercapture=()=>clearTimeout(start);return}
 case 5:return slider('Tune MHz',80,110,83+rand(24))
 case 6:return sequence([9,7,5,3,1],'Heaviest first')
 case 7:case 22:{let left=5;show(k===7?'Remove dark filters':'Seal five leaks');for(let x of scramble([1,1,1,1,1,0,0,0,0]))button(x?k===7?'■':'≈':'○',b=>{if(x){b.disabled=true;b.textContent='✓';if(!--left)done()}});return}
 case 8:return gauge(70,2,true)
 case 9:case 20:{let pin=range(k===9?4:6).map(()=>rand(9)+1).join(''),a='';show('Enter '+pin);for(let x of range(9))button(x+1,()=>{a+=x+1;if(!pin.startsWith(a))a='';show('Enter '+pin+' · '+a);if(a===pin)done()});return}
 case 10:return slider('Reduce to °C',-50,50,-10+rand(14))
 case 11:case 24:{let x=rand(3)-5,y=k===11?3:-4;function draw(){show('Center on zero · X '+x+' Y '+y);if(!x&&!y)done()}for(let [n,u,v] of [['←',-1,0],['→',1,0],['↑',0,1],['↓',0,-1]])button(n,()=>{x+=u;y+=v;draw()});draw();return}
 case 12:return sequence(scramble(['N','S','W','E','NE','NW']),'Follow coordinates')
 case 13:return pair(['A','B','C','D'])
 case 14:return distribute(9,3)
 case 15:return slider('Set coolant %',0,100,25+rand(11)*5,5)
 case 16:return gauge(45,3,false)
 case 17:{let target=3+rand(7);show('Insert '+target+'A fuse');for(let x of scramble(range(9)))button((x+3)+'A',()=>x+3===target?done():beep(140));return}
 case 18:return distribute(12,4)
 case 19:{show('Match all clocks to 12');let a=[7,9,5];a.forEach((x,j)=>button(x,b=>{a[j]=a[j]%12+1;b.textContent=a[j];if(a.every(t=>t===12))done()}));return}
 case 21:return gauge(90,1,false)
 case 23:return switches(9,'Turn all channels on. Neighbors toggle together.')
 }
}
