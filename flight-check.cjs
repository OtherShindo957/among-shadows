// One independent Chromium process on each runner, fake audio only.
// A run-specific signaling namespace keeps these sessions out of the game directory.
const {chromium}=require("playwright-core"),crypto=require("node:crypto"),assert=require("node:assert/strict")
const touch=process.env.DEVICE==="touch"
const tag=crypto.createHash("sha256").update(process.env.GITHUB_RUN_ID+"-"+process.env.GITHUB_RUN_ATTEMPT).digest("hex").slice(0,24)
const url='http://127.0.0.1:8111/index.html'
async function test(touch){
 const b=await chromium.launch({channel:"chrome",args:["--use-fake-ui-for-media-stream","--use-fake-device-for-media-stream","--autoplay-policy=no-user-gesture-required"]})
 try{
 const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch,isMobile:touch})
 if(process.env.LOCAL)await p.addInitScript(()=>window.PEER_OPTIONS={host:'127.0.0.1',port:9000,path:'/',secure:false,config:{iceServers:[]}})
 p.on("pageerror" ,e=>console.error("Page error",e.message))
 await p.route("**/game.js*",async route=>{
 const src=await route.fetch()
 await route.fulfill({response:src,body:(await src.text()).replace('as957-v3-', 'test-'+tag+'-').replace('waiting("Opening " + code)','code="SKYLAB";waiting("Opening " + code)')})
 })
 p.setDefaultTimeout(25000)
 const click=name=>p.getByRole("button",{name,exact:true}).click()
 for(let attempt=0;attempt<3;attempt++){
 await p.goto(url)
 await p.fill('#nick',touch?'Touch':'Desktop')
 if(touch){await click("Join with code");await p.fill("#pin","SKYLAB");await click("Join")}
 else{await click("Host game");await click("Create")}
 await p.locator("#info,dialog h2:text-is('Disconnected')").first().waitFor({timeout:45000})
 if(await p.locator('#info').count())break
 if(attempt===2)throw Error(await p.locator("dialog").innerText())
 console.log("Retry",await p.locator('dialog').innerText())
 await p.waitForTimeout(4500)
 }
 console.log('Attempt',touch,await p.locator('body').innerText().then(t=>t.slice(0,160)))
 await p.waitForFunction(()=>document.querySelector('#info')?.textContent.includes('2/15'),null,{timeout:115000})
 console.log("Connected via",await p.evaluate(()=>host?clients[1]?.type:link?.type))
 await click('Voice');await click('Enable microphone')
 await p.waitForFunction(()=>[...radio.links.values()].some(v=>v.receiver),null,{timeout:65000})
 assert(await p.evaluate(()=>radio.mode==="Push to talk"&&!radio.stream.getAudioTracks()[0].enabled))
 await p.selectOption('dialog select',{label:'Open mic'})
 await click("Back")
 await p.waitForFunction(async()=>{
 const slot=[...radio.links.values()][0]
 if(!slot)return false
 return [...(await slot.call.peerConnection.getStats()).values()].some(v=>v.type==='inbound-rtp'&&v.kind==='audio'&&v.totalAudioEnergy>0)
 },null,{timeout:30000})
 console.log("Received synthetic audio from the other runner")
 if(touch){await p.getByRole("button",{name:"Ready",exact:true}).click();await p.waitForFunction(()=>s.log.some(t=>t.endsWith("confirmed")));await p.waitForTimeout(2000)}
 else{await p.waitForFunction(()=>s.players[1]?.prepared);await p.click("#talk");await p.fill("form input","confirmed");await click("Send");await p.waitForTimeout(2000)}
 console.log("Peer ready and lobby chat verified")
 }finally{await b.close()}
}
(process.env.LOCAL?Promise.all([test(false),new Promise(r=>setTimeout(r,2200)).then(()=>test(true))]):test(touch)).catch(e=>{console.error(e);process.exitCode=1})
