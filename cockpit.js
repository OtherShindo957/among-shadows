const prefs={controller:"Off",music:.6,effects:.85,fps:60,quality:"High",motion:"Full",scale:1,debug:"Off",colors:"Standard",sensitivity:1,stick:4,buttons:3,locale:"English",bind:"wasdeqrm",...JSON.parse(localStorage.asOptions||"{}")}
const fresh={games:0,wins:0,crew:0,impostor:0,tasks:0,kills:0,votes:0,seconds:0}
let stats={...fresh,...JSON.parse(localStorage.asStats||"{}")},meetingDone=0,frames=0,hz=0,lastFrame=0,lastSample=0,gamepadMove=[0,0],pressed=[],previousPhase="",alarmTime=0
function observe(changed){
 if(s.phase==='intro')meetingDone=0
 if(s.phase==='meeting')meetingDone=s.done
 if(changed&&s.phase==='end'&&!player.spectator&&previousPhase){
 stats.games++
 if(s.reason.startsWith(player.bad?'Impostors':'Crew')){stats.wins++;stats[player.bad?'impostor':'crew']++}
 stats.tasks+=player.bad?0:s.settings.tasks-player.tasks.length
 stats.kills+=player.kills||0;stats.votes+=player.correct||0
 localStorage.asStats=JSON.stringify(stats)
 }
 previousPhase=s.phase
}
function keyMap(k){const i=prefs.bind.indexOf(k);return i<0?k:'wasdeqrm'[i]}
function settings(){
 const fields={controller:["Off","On"],quality:['Low','Balanced','High'],fps:[30,60,90,120,144,0],debug:['Off','FPS','Network'],motion:['Full','Reduced'],colors:['Standard','Numbered'],locale:['English','Español']}
 const ranges={music:[0,1,.05],effects:[0,1,.05],scale:[.8,1.25,.05],sensitivity:[.5,2,.1],stick:[1,28,1],buttons:[1,25,1]}
 const names={controller:"Controller",quality:'Graphics',fps:'Frame limit',debug:'Overlay',motion:'Motion',colors:'Pilot colors',locale:'Menu language',music:'Music',effects:'Effects',scale:'UI scale',sensitivity:'Joystick',stick:'Stick inset',buttons:'Action inset'}
 pop("Options",Object.entries(fields).map(([k,a])=>'<label>'+names[k]+'<select onchange="pref(\''+k+'\',this.value)">'+a.map(t=>'<option value="'+t+'" '+(prefs[k]==t?'selected':'')+'>'+(t||"Unlimited")+'</option>').join('')+'</select></label>').join('')+Object.entries(ranges).map(([k,[a,b,c]])=>'<label>'+names[k]+'<input style="width:55%" type=range min="'+a+'" max="'+b+'" step="'+c+'" value="'+prefs[k]+'" oninput="pref(\''+k+'\',+this.value)"></label>').join('')+'<p>Up, left, down, right, use, kill, report, map</p><input id=bind maxlength=8 value="'+esc(prefs.bind)+'" onchange="rebind(this)"><p>Controller · left stick to walk, A to use, B to eliminate, X to report, Y for map.</p>'+btn("Pilot record","record()","mint")+closeBtn)
}
function rebind(el){
 let value=el.value.toLowerCase()
 if(!/^[a-z0-9]{8}$/.test(value)||new Set(value).size!==8){el.value=prefs.bind;alert('Use eight different letters or digits.');return}
 pref("bind",value)
}
function pref(k,v){prefs[k]=k==="fps"?+v:v;localStorage.asOptions=JSON.stringify(prefs);applyPrefs();if(!view&&k==="locale"){home();translateMenu()}if(k==="locale")languageChanged()}
function translateMenu(){
 if(prefs.locale!=="Español"||!$("#home"))return
 $("#nick").placeholder="Nombre"
 document.querySelectorAll("#home button").forEach((b,i)=>b.textContent=["Traje","Crear partida","Partidas públicas","Unirse con código"][i])
}
function applyPrefs(){
 for(let k of ["stick","buttons","scale"])document.documentElement.style.setProperty('--'+k,prefs[k]+(k==='scale'?'':'%'))
 document.body.classList.toggle('reduced',prefs.motion==='Reduced')
}
function record(){
 const awards=[stats.games&&"First flight",stats.tasks>=10&&"Technician",stats.impostor&&"Double agent",stats.crew&&"Safe landing",stats.votes>=5&&"Detective"].filter(Boolean)
 pop("Pilot record","<p>"+stats.games+" games · "+stats.wins+" wins · "+Math.round(100*stats.wins/Math.max(1,stats.games))+"%<br>"+stats.crew+" crew wins · "+stats.impostor+" impostor wins<br>"+stats.tasks+" jobs · "+stats.kills+" eliminations<br>"+stats.votes+" correct votes · "+Math.floor(stats.seconds/60)+" min</p><h3>Achievements</h3><p>"+(awards.join(" · ")||"Complete a match to earn your first badge.")+"</p>"+btn("Export","exportSave()")+btn("Import","document.getElementById('restore').click()")+'<input hidden id=restore type=file accept=".json" onchange="importSave(this)">'+closeBtn)
}
function exportSave(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({stats,profile})],{type:'application/json'}));a.download='pilot.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function importSave(el){
 try{if(el.files[0].size>8192)throw Error()
 const data=JSON.parse(await el.files[0].text())
 let draft={}
 for(let k in fresh){let v=data.stats[k];if(!Number.isSafeInteger(v)||v<0)throw Error();draft[k]=v}
 if(!confirm("Replace your current local record and outfit?"))return
 const suit=data.profile
 for(let k of ['color','hat','pet','skin'])if(Number.isInteger(suit[k])&&suit[k]>=0&&suit[k]<({hat:4,pet:3,skin:3,color:15})[k])profile[k]=suit[k]
 profile.name=String(suit.name||'').slice(0,14);save();stats=draft;localStorage.asStats=JSON.stringify(stats);if(!view){home();translateMenu()}record()
 }catch{alert('Invalid pilot save.')}
}
function tickUI(){
 if($("#count"))$("#count").textContent=(view==="meeting"&&remaining(s.discuss)>0?"Discuss · "+remaining(s.discuss):remaining(s.until))+"s"
 if($("#launch"))$("#launch").textContent=s.countdown?"Launch · "+remaining(s.countdown):""
 if(view==='meeting'&&s.discuss&&remaining(s.discuss)===0&&!s.unlocked){s.unlocked=true;receive({...s,now:Date.now()+offset})}
 if(view==='play'){
 feed()
 if(s.alarm!=null&&Date.now()>alarmTime){alarmTime=Date.now()+2400;chime([195,247])}
 }
 const el=$('#telemetry')
 if(el)el.textContent=prefs.debug==="Off"?"":hz+" FPS"+(prefs.debug==="Network"?" · "+(host?"HOST":ping+" ms · "+missed+" pending · "+resyncCount+" resyncs")+" · "+(s?.backups?.length||0)+" backups":"")
}
function frameBudget(ms){
 if(prefs.fps&&ms-lastFrame<1000/prefs.fps-.7)return false
 lastFrame=ms;frames++
 if(ms-lastSample>=1000){hz=Math.round(frames*1000/(ms-lastSample));lastSample=ms;frames=0}
 return true
}
setInterval(()=>{
 if(prefs.controller!=="On"){gamepadMove=[0,0];return}
 let pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)
 if(!pad){gamepadMove=[0,0];return}
 if(modal.open||!s||!['play','lobby'].includes(view)){
  gamepadMove=[0,0]
  let nodes=[...(modal.open?modal:document).querySelectorAll('button,input,select')].filter(x=>x.offsetWidth&&!x.disabled)
  let el=document.activeElement,index=nodes.indexOf(el)
  for(let i of [0,1,12,13,14,15]){
   let down=pad.buttons[i]?.pressed
   if(down&&!pressed[i]){
    if(i===0&&index>=0)el.click()
    else if(i===1&&modal.open)modal.close()
    else if(i>=14&&el.tagName==='SELECT'){el.selectedIndex=Math.max(0,Math.min(el.length-1,el.selectedIndex+(i===14?-1:1)));el.dispatchEvent(new Event('change'))}
    else if(i>=14&&el.type==='range'){i===14?el.stepDown():el.stepUp();el.dispatchEvent(new Event('input'))}
    else nodes[(nodes.length+(index<0?0:index+(i===12||i===14?-1:1)))%nodes.length]?.focus()
   }
   pressed[i]=down
  }
  return
 }
 gamepadMove=[0,1].map(i=>Math.abs(pad.axes[i])>.18?pad.axes[i]:0)
 for(let i=0;i<4;i++){
 const down=pad.buttons[i]?.pressed
 if(down&&!pressed[i]&&!modal.open){const key=prefs.bind[4+i];onkeydown({key,target:document.body});onkeyup({key})}
 pressed[i]=down
 }
},50)
setInterval(()=>{if(view==='play'&&!player.spectator)stats.seconds++},1000)

