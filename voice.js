// Per-peer Web Audio destinations send silence outside the authorized mix.
// Only the explicit Enable button can request microphone access.
const radio={node:null,stream:null,input:null,links:new Map(),muted:new Set(),
 mode:'Push to talk',pressed:false,level:1,busy:false,key:'',message:'',epoch:0}
function radioOpen(){
 return !!(radio.stream&&s&&!recovering&&!quitting&&!document.hidden&&!player.spectator&&
  s.settings.voice==='Optional'&&(host||Date.now()-lastSeen<4500)&&
  (radio.mode==='Open mic'||radio.mode==='Push to talk'&&radio.pressed))
}
function voiceMenu(){
 const online=!!radio.stream
 const list=(s?.radio||[]).map(q=>{
  const p=s.players.find(x=>x.id===q.id)
  return '<div class=member><b>'+esc(p?.name||'Pilot')+'</b>'+btn(radio.muted.has(q.id)?'Unmute':'Mute','mutePilot('+q.id+')')+'</div>'
 }).join('')
 pop('Proximity voice','<p>Nearby pilots hear you. Walls soften voices. Meetings connect living pilots. Ghosts have a separate channel. No recording by the game.</p>'+
 (online?'<label>Microphone<select onchange="radio.mode=this.value;radio.pressed=false;mixRadio()">'+['Push to talk','Open mic','Muted'].map(v=>'<option '+(v===radio.mode?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Voice volume<input style="width:54%" type=range min=0 max=1 step=.05 value="'+radio.level+'" oninput="radio.level=+this.value;mixRadio()"></label><p>Hold V or the Talk button to transmit. Hidden tabs go silent.</p>'+list+btn('Disconnect','voiceOff();voiceMenu()','red'):
 '<p>Starts in push-to-talk mode. WebRTC connects opted-in players directly.</p>'+btn('Enable microphone','voiceOn()','mint'))+'<p id=radioStatus>'+esc(radio.message)+'</p>'+closeBtn)
}
function mutePilot(id){
 if(!radio.muted.delete(id))radio.muted.add(id)
 mixRadio();voiceMenu()
}
async function voiceOn(){
 if(radio.busy||radio.stream||!s||s.settings.voice!=='Optional'||player.spectator)return
 const epoch=++radio.epoch
 radio.busy=true
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error("Microphone access requires HTTPS and browser support.")
  await audio.resume()
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
  if(epoch!==radio.epoch||!modal.open||!$('#radioStatus')){stream.getTracks().forEach(t=>t.stop());return}
  radio.stream=stream
  stream.getAudioTracks().forEach(t=>{t.enabled=false;t.onended=()=>voiceOff('Microphone disconnected')})
  radio.input=audio.createMediaStreamSource(stream)
  const node=radio.node=net('asvoice-'+crypto.randomUUID())
  radio.message='Connecting…'
  node.on('open',id=>{
   if(radio.node!==node)return
   radio.key=id||node.id;send('voice',radio.key);radio.message='Connected';mixRadio()
  })
  node.on('call',call=>{
   const q=s?.radio?.find(o=>o.key===call.peer&&o.id<me)
   if(!q||radio.node!==node){call.close();return}
   attachRadio(q,call)
  })
  node.on('error',e=>{
   if(node!==radio.node)return
   if(e.type==='peer-unavailable')radio.message='Waiting for a pilot to reconnect'
   else voiceOff('Voice connection lost. Enable to retry.')
  })
  voiceMenu()
 }catch(e){
  voiceOff(e.name==='NotAllowedError'?'Microphone permission denied. Text chat still works.':e.message)
  if(modal.open&&$('#radioStatus'))voiceMenu()
 }finally{radio.busy=false}
}
function releaseCall(slot){
 if(radio.links.get(slot.id)!==slot)return
 radio.links.delete(slot.id)
 slot.call?.close()
 if(slot.out)try{radio.input?.disconnect(slot.out)}catch{}
 for(const x of [slot.out,slot.receiver,slot.volume,slot.pan])x?.disconnect()
 slot.dest.stream.getTracks().forEach(t=>t.stop())
 if(slot.sink)slot.sink.srcObject=null
}
function attachRadio(q,incoming){
 const old=radio.links.get(q.id)
 if(old)releaseCall(old)
 const dest=audio.createMediaStreamDestination(),out=audio.createGain()
 out.gain.value=0
 radio.input.connect(out);out.connect(dest)
 const slot={id:q.id,key:q.key,dest,out,started:Date.now()}
 radio.links.set(q.id,slot)
 const call=slot.call=incoming||radio.node.call(q.key,dest.stream)
 if(!call){releaseCall(slot);return}
 call.on('close',()=>releaseCall(slot));call.on('error',()=>releaseCall(slot))
 call.on('stream',stream=>{
  if(slot.receiver||radio.links.get(q.id)!==slot)return
  // A muted media element keeps the remote track active in Chromium.
  slot.sink=new Audio();slot.sink.muted=true;slot.sink.srcObject=stream;slot.sink.play().catch(()=>{})
  slot.receiver=audio.createMediaStreamSource(stream)
  slot.volume=audio.createGain();slot.volume.gain.value=0
  slot.pan=audio.createStereoPanner()
  slot.receiver.connect(slot.volume).connect(slot.pan).connect(audio.destination)
  mixRadio()
 })
 if(incoming)call.answer(dest.stream)
}
function mixRadio(){
 if(!radio.stream)return
 const live=radioOpen()
 for(const t of radio.stream.getAudioTracks())t.enabled=live
 for(const slot of radio.links.values()){
  const q=s?.radio?.find(o=>o.id===slot.id&&o.key===slot.key)
  const allowed=q&&q.gain>0&&!recovering&&!quitting&&!document.hidden&&(host||Date.now()-lastSeen<4500)
  slot.out.gain.value=allowed&&live?q.gain:0
  if(slot.volume){
   slot.volume.gain.value=allowed&&!radio.muted.has(q.id)?radio.level:0
   if(q)slot.pan.pan.value=q.pan
  }
 }
}
function voiceOff(reason=''){
 ++radio.epoch;radio.pressed=false;radio.mode='Push to talk'
 if(radio.stream&&!quitting&&!recovering)send('voice',null)
 for(const t of radio.stream?.getTracks()||[]){t.onended=null;t.stop()}
 for(const slot of radio.links.values())releaseCall(slot)
 const node=radio.node
 radio.node=null;radio.input=null;radio.key='';radio.stream=null;radio.message=reason
 node?.destroy()
 if(reason)note(reason)
}
function voiceTick(){
 const allowed=s&&s.settings.voice==='Optional'&&!player?.spectator&&!quitting
 const control=$('#voiceControl'),hold=$('#holdVoice')
 if(!control||!hold)return
 control.hidden=!allowed;hold.hidden=!allowed||!radio.stream||radio.mode!=='Push to talk'
 if(!allowed){if(radio.stream)voiceOff();return}
 if(radio.stream&&radio.key&&!recovering){
  if(player.voice!==radio.key&&Date.now()-(radio.announced||0)>2000){send('voice',radio.key);radio.announced=Date.now()}
  for(const slot of radio.links.values())if(!s.radio.some(o=>o.id===slot.id&&o.key===slot.key)||!slot.receiver&&Date.now()-slot.started>15000)releaseCall(slot)
  for(const q of s.radio)if(q.id>me&&!radio.links.has(q.id))attachRadio(q)
 }
 mixRadio()
 const count=[...radio.links.values()].filter(o=>o.receiver).length
 const live=radioOpen()
 control.textContent=live?'Mic live':radio.stream?'Mic · '+count:'Voice'
 control.classList.toggle('red',live)
 if($('#radioStatus'))$('#radioStatus').textContent=radio.message+(radio.stream?' · '+count+' links':'')
}
function talk(active){radio.pressed=active;mixRadio()}
function installRadio(){
 const b=$('#holdVoice')
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);talk(true)}
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>talk(false)
 addEventListener('keydown',e=>{if(!e.repeat&&e.code==='KeyV'&&!modal.open&&e.target.tagName!=='INPUT')talk(true)})
 addEventListener('keyup',e=>{if(e.code==='KeyV')talk(false)})
 addEventListener('blur',()=>talk(false))
 addEventListener('pagehide',()=>voiceOff())
 document.addEventListener('visibilitychange',()=>{talk(false);if(s&&!recovering)send('presence',document.hidden)})
 setInterval(voiceTick,200)
}
