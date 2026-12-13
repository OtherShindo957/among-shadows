"use strict";
const $ = (s) => document.querySelector(s),
  ui = $("#ui"),
  modal = $("dialog"),
  colors = [
    "#ff684b",
    "#63ded7",
    "#fabc41",
    "#a985fc",
    "#6a99ff",
    "#ff93c8",
    "#85d953",
    "#ebeffa",
    "#995440",
    "#db334b",
    "#328783",
    "#b9b84e",
    "#577297",
    "#ff973d",
    "#9255ca",
  ],
  opts = {
    map: ["Kestrel", "Firefly", "Drifter"],
    traitors: [1, 2, 3],
    impostors: ["Mixed", "Classic", "Invisible"],
    cloak: [6, 4, 8, 10],
    recharge: [30, 20, 40, 60],
    voice: ["Optional", "Disabled"],
    speed: [1, 1.25, 1.5, 2],
    vision: [1, 0.75, 1.5, 2],
    cooldown: [20, 10, 15, 25, 30],
    tasks: [4, 2, 6, 8],
    vote:[60,30,90,120],capacity:[15,4,5,6,7,8,9,10,11,12,13,14],discussion:[10,0,20,30,60],distance:[89,65,115],emergency:[15,0,30,45],anonymous:["Yes","No"],reveal:["No","Yes"],visual:["On","Off"],progress:["Live","Meetings","Hidden"],spectators:["Off","On"],
  },
  deckNames=["Engine","Bridge","Lab","Power","Mess","Comms","Cargo","Oxygen","Medbay","Security","Reactor","Dock","Nav","Archives","Gardens","Coolant","Radar","Workshop","Storage","Quarters","Vault","Hangar"];
const rooms=[],coords=[],cells=new Map()
let deck=""
function setDeck(map){
 if(deck===map)return
 deck=map;cells.clear();coords.length=0
 const rows={Kestrel:[".1C..","03B25","64A78",".9D.."],Firefly:["F1G2.","3.5.9","04678","B.A.D","C.EH."],Drifter:["C1A2G","03.5H","B4678","9.EDJ","FKIL."]}[map]
 rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
 const i=parseInt(ch,36)
 if(Number.isFinite(i)){cells.set((y-2)*10+x-2,i);coords[i]={x:(x-2)*480,y:(y-2)*360}}
 }))
 rooms.splice(0,rooms.length,...deckNames.slice(0,cells.size))
}
const pos=i=>coords[i],station=i=>({x:pos(i).x+88,y:pos(i).y-48}),vent=i=>({x:pos(i).x-95,y:pos(i).y+62}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
setDeck("Kestrel")
function floor(x,y,map){
 const col=Math.round(x/480),row=Math.round(y/360),k=row*10+col
 if(Math.abs(col)>2||Math.abs(row)>2||!cells.has(k))return false
 const u=x-col*480,v=y-row*360
 return Math.abs(u)<158&&Math.abs(v)<112||Math.abs(v)<46&&cells.has(k+Math.sign(u))||Math.abs(u)<49&&cells.has(k+10*Math.sign(v))
}
// Test the footprint along each axis so a pilot can slide along a bulkhead.
function canStand(x,y){
 return floor(x-11,y-7,deck)&&floor(x+11,y-7,deck)&&floor(x-11,y+7,deck)&&floor(x+11,y+7,deck)
}
function berth(i) {
  return {
    x: ((i % 5) - 2) * 87,
    y: (Math.floor(i / 5) - 1) * 84 + 22,
    walk: false,
    dx: 0,
    dy: 0,
    inside: false,
  };
}
function sight(a, b, map) {
  for (let t = 0; t <= 1; t += 0.035)
    if (!floor(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, map)) return false;
  return true;
}
let me = 0,
  host = false,
  code = "",
  peer,
  listing,
  link,
  clients = {},
  world,
  s,
  player,
  view = "",
  timer,
  seq = 0,
  keys = {},
  joy = [0, 0],
  audio,
  muted = false,
  layout,
  opened = -1,
  anim = 0;
const profile = JSON.parse(
  localStorage.shadowSuit || '{"name":"","color":0,"hat":0,"pet":0,"skin":0}',
);
const btn = (label, fn, c = "") =>
    '<button class="' + c + '" onclick="' + fn + '">' + label + "</button>",
  closeBtn = btn("Back", "modal.close()"),
  esc = (t) =>
    String(t).replace(/[&<>"]/g, (a) => "&#" + a.charCodeAt(0) + ";");
let beat = 0,
  nextBeat = 0;
function tone(f, delay, length, volume, type = "sine", pan=0) {
  if (!audio || muted) return;
  if(!(length>=.7?prefs.music:prefs.effects))return;const at = audio.currentTime + delay,
    o = audio.createOscillator(),
    g = audio.createGain();
  o.type = type;
  o.frequency.value = f;
  o.connect(g);
  if(pan&&audio.createStereoPanner){let spatial=audio.createStereoPanner();spatial.pan.value=pan;g.connect(spatial);spatial.connect(audio.destination)}else g.connect(audio.destination);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(volume*(length>=.7?prefs.music:prefs.effects), at + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.start(at);
  o.stop(at + length + 0.02);
}
function chime(notes) {
  notes.forEach((n, i) => tone(n, i * 0.12, 0.37, 0.075, "triangle"));
}
setInterval(() => {
  if (!audio || muted || document.hidden || audio.state !== "running") return;
  const active = view === "play",
    now = audio.currentTime;
  if (now < nextBeat) return;
  nextBeat = now + (active ? 0.34 : 0.26);
  const bass = (view==="lobby"?[48,43,45,41]:active?[33,32,36,31]:[45,41,48,43])[(beat >> 3) % 4],
    hz = (m) => 440 * 2 ** ((m - 69) / 12);
  if (beat % 4 === 0) tone(hz(bass), 0, 1.65, 0.055);
  if (!active || beat % 2 === 0)
    tone(
      hz(bass + [12, 19, 24, 19, 15, 19, 26, 24][beat % 8]),
      0,
      0.78,
      active ? 0.014 : 0.03,
      "triangle",
    );
  if (player?.walk && !player.dead && ["play", "lobby"].includes(view))
    tone((view==="play"&&rooms.some((_,i)=>inRoom(player,i))?85:138) + (beat % 2)*21,0,.081,.048)
  if(active){
    if(beat%4===0)tone(55,0,1.3,.012)
    let nearby=s.players.find(q=>q.id!==me&&q.walk&&!q.hidden&&!q.dead&&dist(q,player)<280)
    if(nearby)tone(116,0,.09,.024,"triangle",(nearby.x-player.x)/300)
  }
  beat++;
}, 40);
function beep(f = 500) {
  if (muted || !audio||!prefs.effects) return;
  let o = audio.createOscillator(),
    g = audio.createGain();
  o.frequency.value = f;
  o.connect(g);
  g.connect(audio.destination);
  g.gain.value = 0.07*prefs.effects;
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.26);
  o.start();
  o.stop(audio.currentTime + 0.28);
}
document.addEventListener(
  "click",
  (e) => {
    audio ??= new AudioContext();
    audio.resume();
    if (e.target.closest("button")) beep();
  },
  true,
);
$("#sound").onclick = () => {
  $("#sound").textContent = (muted = !muted) ? "×" : "♫";
};
$("#sound").textContent = "♫";
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen?.() ||
      note("Use your browser’s fullscreen control");
$("#help").onclick = () =>
  pop(
    "Flight manual",
    "<p>Gather 4–15 players. Share a room code or find a public ship. Keep the host tab active.</p><p>Move with WASD, arrows or the thumbstick. Press E at yellow consoles to finish jobs. Ghosts still have work to do. Report fallen pilots with R or call a meeting in Mess.</p><p>Invisible Impostors can press F or tap Invisible to vanish. Cloaking blocks elimination, venting and voice. Use Voice to opt in and hold V or Talk to speak.</p><p>Impostors can eliminate nearby crew with Q, travel through grates and sabotage ship systems. Fix alarms at the marked console before time runs out. Vote the impostors out before they equal the crew.</p>" +
      closeBtn,
  );
function pop(title, body) {
  modal.innerHTML = "<h2>" + title + "</h2>" + body;
  modal.showModal();
  modal.scrollTop=0;
}
function note(t) {
  let el = $("output");
  el.hidden = false;
  el.textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 3400);
}
modal.onclose = () => (opened = -1);
function home() {
  ui.innerHTML = `<section id=home><h1>AMONG<span>SHADOWS</span></h1><div class=stack><div class=row><input id=nick maxlength=14 placeholder="Pilot name" aria-label="Pilot name" value="${esc(profile.name)}">${btn("Suit up", "suit()")}</div>${btn("Host game", "setup()", "hot")}${btn("Find public game", "browse()", "mint")}${btn("Join with code", "join()")}</div></section><footer>V 0.3 &nbsp; / &nbsp; ONLINE MULTIPLAYER</footer>`;
  $("#nick").oninput = (e) => {
    profile.name = e.target.value;
    save();
  };
}
function save() {
  localStorage.shadowSuit = JSON.stringify(profile);
}
function suit() {
  pop(
    "Suit up",
    '<canvas width=150 height=128 id=look></canvas><div class=grid style="grid-template-columns:repeat(5,1fr)">' +
      colors
        .map(
          (c, i) =>
            '<button aria-label="Color ' +
            (i + 1) +
            '" style="background:' +
            c +
            ';height:32px" onclick="profile.color=' +
            i +
            ';suit()"></button>',
        )
        .join("") +
      "</div>" +
      ["hat", "skin", "pet"]
        .map(
          (k, i) =>
            "<label>" +
            ["Helmet", "Suit", "Pet"][i] +
            '<select onchange="profile.' +
            k +
            '=this.selectedIndex;suit()">' +
            [
              ["Plain", "Crown", "Sprout", "Beacon"],
              ["Standard", "Racing", "Rescue"],
              ["None", "Orb", "Moon"],
            ][i]
              .map(
                (t, j) =>
                  "<option " +
                  (profile[k] === j ? "selected" : "") +
                  ">" +
                  t +
                  "</option>",
              )
              .join("") +
            "</select></label>",
        )
        .join("") +
      btn("Done", "if(view==='lobby')send('suit',profile);modal.close()", "mint"),
  );
  save();
  pilot($("#look").getContext("2d"), 75, 77, 1.45, profile, 0);
}
function setup(edit=false) {
  pop(
    "Host game",
    "<input id=shipname maxlength=22 placeholder=Ship-name><label>Room<select id=privacy><option>Private</option><option>Public</option></select></label>" +
      Object.entries(opts)
        .map(
          ([k, v]) =>
            '<label style="text-transform:capitalize">' +
            k +
            '<select id="' +
            k +
            '">' +
            v.map((a) => "<option>" + a + "</option>").join("") +
            "</select></label>",
        )
        .join("") +
      "<div class=row>" +
      closeBtn +
      btn(edit?"Apply":"Create",edit?"saveSettings()":"create()","hot") +
      "</div>",
  );
 if(edit){for(let k in opts)$("#"+k).value=s.settings[k];$("#privacy").selectedIndex=+s.pub;$("#shipname").value=s.title}
}
function join() {
  pop(
    "Join game",
    '<input placeholder="Room code" id=pin maxlength=6 style="text-transform:uppercase"><p></p>' +
      closeBtn +
      btn("Join", "connect()", "mint"),
  );
  $("#pin").focus();
  $("#pin").onkeydown = (e) => {
    if (e.key === "Enter") connect();
  };
}
function leave() {
  sessionStorage.removeItem("activeShip");voiceOff();
  quitting=true; if(host)handoff(null,true);else link?.send({a:"quit"}); location.href = location.href.split("#")[0];
  location.reload();
}
function waiting(t) {
  pop(t, "<p>Connecting to the flight network…</p>" + btn("Cancel", "leave()"));
  setTimeout(() => {
    if (!s && code)
      fail("Connection timed out. Check your network or room code.");
  }, 39500);
}
function fail(t) {
  sessionStorage.removeItem("activeShip");voiceOff();
  if (!s) code = "";
  pop("Disconnected", "<p>" + esc(t) + "</p>" + btn("Main menu", "leave()"));
}
modal.oncancel = (e) => {
  if (code && !s) e.preventDefault();
};
const prefix = "as957-v3-",
  net = (id, relay = false) => {
    // Use an explicit guest ID so joining does not need a separate HTTP ID request.
    const options = window.PEER_OPTIONS || {};
    const config = options.config || {
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        {
          urls: ["eu-0", "us-0"].flatMap((region) =>
            ["udp", "tcp"].map(
              (protocol) =>
                "turn:" +
                region +
                ".turn.peerjs.com:3478?transport=" +
                protocol,
            ),
          ),
          username: "peerjs",
          credential: "peerjsp",
        },
      ],
    };
    const node = new Peer(id || prefix + crypto.randomUUID(), {
      ...options,
      config: relay ? { ...config, iceTransportPolicy: "relay" } : config,
    });
    node.on("disconnected", () => {
      if (!node.destroyed && s && node.disconnected)
        setTimeout(() => {
          if (!node.destroyed && node.disconnected) node.reconnect();
        }, 1200);
    });
    return node;
  },
  rand = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
// A per-guest channel keeps role snapshots separate in same-browser rooms.
function tabLink(id) {
  const bus = new BroadcastChannel(prefix + id),
    handlers = {};
  let last = Date.now(),
    closed = false;
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(heartbeat);
    removeEventListener("pagehide", exit);
    bus.close();
    handlers.close?.();
  }
  function exit() {
    bus.postMessage("bye");
    close();
  }
  const heartbeat = setInterval(() => {
    if (Date.now() - last > 30000) close();
    else bus.postMessage("ping");
  }, 3000);
  addEventListener("pagehide", exit);
  bus.onmessage = ({ data }) => {
    last = Date.now();
    if (data === "bye") close();
    else if (data === "ready") handlers.open?.();
    else if (data !== "ping") handlers.data?.(data);
  };
  return {
    on: (k, f) => (handlers[k] = f),
    send: (m) => {
      if (!closed) bus.postMessage(m);
    },
    close,
  };
}
const localBus =
  typeof BroadcastChannel === "function"
    ? new BroadcastChannel(prefix + "rooms")
    : null;

function create() {
  let settings = {};
  for (let k in opts) settings[k] = opts[k][$("#" + k).selectedIndex];
  if(settings.capacity<=2*settings.traitors)return alert("Raise capacity for that many impostors.");let pub=!!$("#privacy").selectedIndex,title=$("#shipname").value.trim()||"Night shift";setDeck(settings.map)
  host = true;
  code = Array.from(
    { length: 6 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[rand(24)],
  ).join("");
  waiting("Opening " + code);
  leader=me=0;
  world = {
    flight:crypto.randomUUID(),settings,leader:0,pub,title,ban:[],logs:[],round:0,
    phase: "lobby",
    players: [],
    log: [],
    bodies: [],
    alarm: null,
    reason: "",
    until: 0,
  };
  bindRoom(false)
}
function bindRoom(restore){
 const node=peer=net(prefix+code)
 node.on("open",()=>{
 if(peer!==node||host&&world?.players.length)return
 host=true;recovering=false
 if(restore)restoreRoom()
 else add(0,{...profile,ticket})
 if(world.pub)advertise(0)
 })
 node.on("error",e=>{
 if(node!==peer)return
 if(restore&&!host){peer=null;node.destroy();retryRoom();return}
 if(s)note(e.type);else fail(e.type)
 })
  peer.on("connection", accept);
  if (localBus)
    localBus.onmessage = ({ data }) => {
      if (!host||!world?.players.length) return;
      if (
        data === "list" &&
        world.pub &&
        world.phase === "lobby" &&
        world.players.length < world.settings.capacity
      )
        localBus.postMessage({
          code,title:world.title,limit:world.settings.capacity,
          count: world.players.length,
          map: world.settings.map,
        });
      if (data?.join !== code || typeof data.id !== "string") return;
      const c = tabLink(data.id);
      accept(c);
      c.send("ready");
    };
  function accept(c) {
    let id = ++seq,
      last = 0;
    c.on("data", (m) => {
      if (!host||!m || typeof m !== "object") return;
      if (m.a === "hello" && !clients[id]) {
        const v=m.v||{}
        if(typeof v.ticket!=="string"||world.ban.includes(v.ticket))return c.send({error:"Access denied"})
        const old=world.players.find(p=>p.ticket===v.ticket)
        if(old&&old.id!==leader){
         id=old.id;let stale=clients[id];clients[id]=c;stale?.close();old.offline=0;old.background=false;old.voice=null;old.saved=0;old.last=Date.now();sync();return
        }
        if(old||world.countdown||world.players.length>=world.settings.capacity||world.phase!=="lobby"&&world.settings.spectators!=="On")return c.send({error:"Room full or already playing"})
        clients[id]=c;add(id,v);return
      }
      if(clients[id]!==c)return
      const user=world.players.find(p=>p.id===id)
      if(!user)return
      user.last=Date.now()
      if(m.a==="ping"){c.send({pong:m.v});return}
      if(m.a==="quality"){if(Number.isFinite(m.v))user.rtt=Math.min(5000,Math.max(0,m.v));return}
      if(m.a==="resync"){c.fullAt=0;user.saved=0;sync();return}
      if(m.a==="quit"){drop(id);return}
      if(m.a!=="move"&&Date.now()-last<12)return
      if(m.a!=="move")last=Date.now()
      act(id,m.a,m.v)
    })
    c.on("close",()=>{
      if(clients[id]!==c||!host)return
      delete clients[id];reserve(id)
    });
  }
}
function advertise(i) {
  if (i === 8) {
    note("Public slots full. Share your private code.");
    return;
  }
  listing = net(prefix + "slot" + i);
  listing.on("error", (e) => {
    if (!host||!world.pub)return; if (e.type === "unavailable-id") advertise(i + 1);
    else note("Listing offline. Share the code.");
  });
  listing.on("open", () => note("Listed in public games"));
  listing.on("connection", (c) =>
    c.on("open", () => {
      if (world.pub && world.phase === "lobby" && world.players.length < world.settings.capacity)
        c.send({ code,title:world.title,limit:world.settings.capacity, count: world.players.length, map: world.settings.map });
      setTimeout(() => c.close(), 800);
    }),
  );
}
function browse() {
  pop(
    "Public games",
    "<input placeholder=Filter-ships oninput=filterShips(this.value)><div id=ships>Searching…</div><p></p>" +
      closeBtn +
      btn("Refresh", "browse()", "mint"),
  );
  let target = $("#ships"),
    p = net(),
    found = false;
  const seen = new Set();
  function display(m) {
    if (seen.has(m?.code)) return;
    seen.add(m?.code);
    if (!/^[A-Z]{6}$/.test(m?.code)) return;
    if (!found) target.innerHTML = "";
    found = true;
    target.innerHTML +=
      "<p>" +
      btn(
        esc(m.title)+" · "+esc(m.map) + " · " + esc(m.count) + "/"+esc(m.limit)+" · " + m.code,
        "connect('" + m.code + "')",
      ) +
      "</p>";
  }
  if (localBus) {
    localBus.onmessage = ({ data }) => display(data);
    localBus.postMessage("list");
  }
  p.on("error", (e) => {
    if (!found && e.type !== "peer-unavailable")
      target.textContent = "Directory unavailable";
  });
  p.on("open", () => {
    for (let i = 0; i < 8; i++) {
      let c = p.connect(prefix + "slot" + i, { reliable: true });
      c.on("data", display);
    }
  });
  setTimeout(() => {
    p.destroy();
    if (!found && target.textContent === "Searching…")
      target.textContent = "No open ships found. Host a game or try again.";
  }, 7000);
}
function connect(pin) {
  code = (pin || $("#pin").value).trim().toUpperCase();
  if (!/^[A-Z]{6}$/.test(code)) {
    $("#pin").placeholder = "Six letters required";
    $("#pin").value = "";
    return;
  }
  if(!recovering)waiting("Joining " + code);
  if (localBus) {
    const id = crypto.randomUUID(),
      channel = tabLink(id);
    channel.on("open", () => {
      if (link||host||quitting) return;
      link = channel;
      channel.on("data", receive);
      channel.on("close",()=>{if(link===channel)recover()});
      send("hello",{...profile,ticket});
    });
    localBus.postMessage({ join: code, id });
    setTimeout(() => {
      if (!link&&!host&&!quitting&&code) {
        channel.close();
        connectRemote();
      }
    }, 700);
  } else connectRemote();
}
function connectRemote(relay = false, retryDirect = true) {
  const node = (peer = net(undefined, relay));
  let established = false;
  function retry(reason) {
    if (node !== peer || !code || established) return;
    peer = null;
    link = null;
    node.destroy();
    if(recovering){if(!relay&&reason!=="peer-unavailable")connectRemote(true);else retryRoom();return}
    if(retryDirect&&!relay&&["Join timed out.","Channel failed.","peer-unavailable"].includes(reason)){
      modal.querySelector("p").textContent="Retrying the room connection…";
      setTimeout(()=>{if(!quitting&&!peer&&!link&&code)connectRemote(false,false)},700)
      return
    }
    if (relay) {
      fail(
        "Unable to reach this ship. Check the room code and try another network. " +
          reason,
      );
      return;
    }
    modal.querySelector("p").textContent = "Trying a relay connection…";
    connectRemote(true);
  }
  const timeout = setTimeout(
    () => retry("Join timed out."),
    relay ? 15000 : 9500,
  );
  node.on("error", (e) => {
    if (!established) retry(e.type);
  });
  node.on("open", () => {
    if (node !== peer || link || !code||quitting) return;
    const channel = (link = node.connect(prefix + code, {
      reliable: true,
      serialization: "json",
    }));
    channel.on("open", () => {
      if (channel === link) send("hello",{...profile,ticket});
    });
    channel.on("data", (m) => {
      if (channel !== link || !code) return;
      established = true;
      clearTimeout(timeout);
      receive(m);
    });
    channel.on("error", () => retry("Channel failed."));
    channel.on("close", () => {
      if (channel !== link) return;
      if (established) recover();
      else retry("Channel closed.");
    });
  });
}
function add(id, v) {
  let list = world.players,
    color = Number.isInteger(v.color) && colors[v.color] ? v.color : 0;
  while (list.some((p) => p.color === color))
    color = (color + 1) % colors.length;
  let name =
    String(v.name || "")
      .trim()
      .slice(0, 14) || "Pilot " + (id + 1);
  while (list.some((p) => p.name === name)) name += "*";
  list.push({
    id,ticket:v.ticket,last:Date.now(),prepared:false,spectator:world.phase!=="lobby",dead:world.phase!=="lobby",
    name,
    color,
    hat: +v.hat || 0,
    skin: +v.skin || 0,
    pet: +v.pet || 0,
    invisible:false,cloakUntil:0,cloakReady:0, ...berth(list.length),
    tasks: [],
  });
  sync();
}
function send(a, v) {
  if(recovering&&a!=="hello")return;if (host) act(leader, a, v);
  else link?.send({ a, v });
}
const alive = () => world.players.filter((p) => !p.dead);
function sync() {
  let w = world,
    crew = w.players.filter((p) => !p.bad&&!p.spectator),
    total = crew.length * w.settings.tasks;
  for (let self of w.players) {
    if(self.offline)continue
    let msg = {
      ...w,ban:undefined,logs:undefined,backups:standbys(),
      bodies: w.bodies.filter((b) => self.dead || visible(self, b, w)),
      now: Date.now(),
      me: self.id,
      total,
      done: total - crew.reduce((n, p) => n + p.tasks.length, 0),
      players: w.players.map((p) =>
        p === self
          ? {...p,ticket:undefined}
          : {rematch:p.rematch,prepared:p.prepared,offline:p.offline,spectator:p.spectator,
              id:p.id,glow:p.glow,
              invisible:w.phase==="end"||self.bad||self.dead?p.invisible:undefined,
              cloakUntil:self.bad||self.dead?p.cloakUntil:undefined,
              name: p.name,
              hat: p.hat,
              pet: p.pet,
              skin: p.skin,
              color: p.color,
              dead: p.dead,
              bad: self.bad || self.dead || w.phase === "end" ? p.bad : false,
              vote: p.vote != null ? true : null,
              ...(w.phase === "play" &&
              (p.inside || (cloaked(p)&&!self.dead&&!self.bad) ||
                (p.dead && !self.dead) ||
                (!self.dead && !visible(self, p, w)))
                ? { hidden: true }
                : { x: p.x, y: p.y, face: p.face, walk: p.walk }),
            },
      ),
    };
    enrich(msg,self);if (self.id!==leader) {
      const c = clients[self.id];
      if (
        c &&
        (w.phase !== "play" ||
          !c.dataChannel ||
          c.dataChannel.bufferedAmount < 65536)
      )
        transmit(c,msg);
    } else receive(structuredClone(msg));
  }
}
function visible(p, b, w) {
  return (
    dist(p, b) < (w.alarm === 3 && !p.bad ? 112 : 410 * w.settings.vision) &&
    sight(p, b, w.settings.map)
  );
}
function resetPositions() {
  world.players.forEach((p, i) => {
    let a = (i * 6.28) / world.players.length;
    Object.assign(p, {
      x: pos(4).x+Math.cos(a) * 65,
      y: pos(4).y+Math.sin(a) * 56,
      dx: 0,
      dy: 0,
      walk: false,
      inside: false,
      vote: null,
      cloakUntil:0,cloakReady:Date.now()+5000,ready: Date.now() + world.settings.cooldown * 1000,
    });
  });
  Object.assign(world, {
    phase: "play",
    bodies: [],
    alarm: null,
    log: [],
    until: 0,
    sabotage: Date.now() + 12000,emergencyAt:Date.now()+(world.settings.emergency||0)*1000,repairs:[],lock:null,
  });
}
function check() {
  let w = world;
  if (!["play", "meeting", "verdict"].includes(w.phase)) return;
  let b = alive().filter((p) => p.bad).length;
  let result = !b
    ? "Crew wins · impostors out"
    : b * 2 >= alive().length
      ? "Impostors win · crew outnumbered"
      : w.players.every((p) => p.bad || !p.tasks.length)
        ? "Crew wins · all jobs done"
        : [7,10].includes(w.alarm) && Date.now() >= w.until
          ? w.alarm===7?"Impostors win · oxygen lost":"Impostors win · reactor failure"
          : "";
  if (result) {
    w.phase = "end";
    w.reason = result;
  }
}
function verdict() {
  let w = world,
    t = new Map();
  for (let p of alive())
    if (p.vote != null) t.set(p.vote, (t.get(p.vote) || 0) + 1);
  let ranks = [...t].sort((a, b) => b[1] - a[1]),
    victim = alive().find(
      (p) => p.id === ranks[0]?.[0] && ranks[0][1] !== ranks[1]?.[1],
    );
  for(let p of alive())if(w.players.some(q=>q.bad&&q.id===p.vote))p.correct++
  if (victim) victim.dead = true;
  Object.assign(w, {
    phase: "verdict",
    reason: victim ? victim.name + " was ejected."+(w.settings.reveal==="Yes"?(victim.bad?" Impostor.":" Crew."):"") : "Nobody was ejected.",
    ejected: victim?.id,
    until: Date.now() + 4000,
  });
}
function act(id, a, v) {
  let w = world,
    p = w.players.find((p) => p.id === id),
    now = Date.now();
  if (!p||p.offline) return;
  if(extraAction(p,a,v))return;
  if (
    a === "chat" &&
    (w.phase === "lobby" || (w.phase === "meeting" && !p.dead)) &&
    typeof v === "string" &&
    v.trim() &&
    now - (p.chat || 0) > 400
  ) {
    p.chat = now;
    w.log.push(p.name + " · " + v.slice(0, 130));
    w.log = w.log.slice(-40);
  }
  if (w.phase === "end" && id===leader && a === "again") {
    w.phase = "lobby";
    w.log = [];w.alarm=null;w.lock=null;w.bodies=[];
    w.players.forEach((p, i) =>
      Object.assign(p, { ...berth(i),invisible:false,cloakUntil:0,cloakReady:0,prepared:false,rematch:false,spectator:false,bad: false, dead: false, tasks: [] }),
    );
  }
  if (
    w.phase === "lobby" &&
    id===leader &&
    a === "launch" &&
    w.players.length >= Math.max(4, 2 * w.settings.traitors + 1)
  ) {
    w.round++;w.countdown=0;w.logs=[];w.seed=rand(25);let pool = [...w.players];
    for (let p of pool) {
      let ar = rooms.map((_, i) => i);
      Object.assign(p, {
        bad: false,
        dead: false,
        calls: 1,correct:0,kills:0,prepared:false,
        tasks: Array.from(
          { length: w.settings.tasks },
          (_,j) => ar.splice(j?rand(ar.length):w.seed%ar.length, 1)[0],
        ),
      });
    }
    for (let i = 0; i < w.settings.traitors; i++)
      pool.splice(rand(pool.length), 1)[0].bad = true;
    const evil=w.players.filter(p=>p.bad)
    const chosen=evil[rand(evil.length)]
    for(const q of w.players){
      q.invisible=q.bad&&(w.settings.impostors==="Invisible"||
       (w.settings.impostors==="Mixed"&&q===chosen&&(evil.length>1||rand(2)===1)))
    }
    resetPositions();
    w.phase = "intro";
    w.until = now + 4000;
  } else if (
    w.phase === "meeting" &&
    a === "vote" &&now>=w.discuss &&
    !p.dead &&
    p.vote == null &&
    (v === -1 || alive().some((q) => q.id === v))
  )
    p.vote = v;
  else if (w.phase === "play" || w.phase === "lobby") {
    if(a==="move"){
      if (Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)) {
        let d = Math.max(1, Math.hypot(...v));
        p.dx = v[0] / d;
        p.dy = v[1] / d;
        p.moved = now;
      }
      return;
    }
    if (w.phase === "lobby") {
      sync();
      return;
    }
    let near = (b) =>
        dist(p, b) < 89 && (p.dead || sight(p, b, w.settings.map)),
      idx = rooms.findIndex((_, i) => near(station(i))),
      grate = rooms.findIndex((_, i) => near(vent(i)));
    if(a==="job"&&idx===v&&!p.bad&&p.tasks.includes(v)){p.tasks=p.tasks.filter(i=>i!==v);if(w.settings.visual==="On")p.glow=now+1400}
    if (!p.dead) {
      if(a==="cloak"&&p.bad&&p.invisible&&!p.inside&&now>=p.cloakReady){
        p.cloakUntil=now+w.settings.cloak*1000
        p.cloakReady=p.cloakUntil+w.settings.recharge*1000
        p.saved=0
      }
      if(cloaked(p)&&["vent","kill","call","report","fix"].includes(a))return
      if (a === "vent" && p.bad && grate >= 0) {
        if (p.inside && Number.isInteger(v) && v >= 0 && v < rooms.length&&ventTargets(grate).includes(v))
          Object.assign(p, vent(v));
        p.inside = !p.inside;
      } else if (!p.inside) {
        if (a === "kill" && p.bad && now >= p.ready) {
          let q = alive().find(
            (q) => !q.bad && dist(p,q)<w.settings.distance && !q.inside && visible(p, q, w),
          );
          if (q) {
            q.dead = true;p.kills++;
            w.bodies.push({ x: q.x, y: q.y, color: q.color });
            p.ready = now + w.settings.cooldown * 1000;
          }
        }
        sabotage(p,a,v,idx)
        let report = w.bodies.some(near);
        if (
          (a === "report" && report) ||
          (a === "call" && p.calls && now>=w.emergencyAt && near(pos(4)) && w.alarm == null)
        ) {
          if (a === "call") p.calls--;for(let q of w.players)q.cloakUntil=0;
          Object.assign(w, {
            phase: "meeting",
            reason:
              p.name +
              (a === "call" ? " called a meeting" : " reported a body"),
            log: [],
            alarm: null,
            discuss:now+w.settings.discussion*1000,until: now + (w.settings.vote+w.settings.discussion)*1000,
          });
        }
      }
    }
    check();
  }
  sync();
}
let lastSnapshot = 0;
setInterval(() => {
  if (!host || !s||!world) return;
  let w = world,
    n = Date.now();
  if(maintain(w,n))return; if (w.phase === "intro" && n >= w.until) {
    resetPositions();
    check();
    sync();
  } else if (
    w.phase === "meeting" &&
    (alive().every((p) => p.vote != null) || n >= w.until)
  ) {
    verdict();
    sync();
  } else if (w.phase === "verdict" && n >= w.until) {
    resetPositions();
    check();
    sync();
  } else if (w.phase === "play" || w.phase === "lobby") {
    let dirty = false;
    const lobby = w.phase === "lobby";
    for (let p of w.players) {
      if(p.offline||p.spectator)continue; if(p.cloakUntil&&n>=p.cloakUntil){p.cloakUntil=0;dirty=true}
      if(p.inside)p.ready+=50
      let step = 9 * w.settings.speed*(w.alarm===9?.55:1);
      if (p.walk) dirty = true;
      p.walk = !p.inside && n - p.moved < 500 && !!(p.dx || p.dy);
      if (!p.walk) continue;
      dirty = true;
      if (p.dx) p.face = Math.sign(p.dx);
      let x = p.x + p.dx * step,
        y = p.y + p.dy * step;
      if (lobby) {
        p.x = Math.max(-244, Math.min(244, x));
        p.y = Math.max(-105, Math.min(135, y));
        continue;
      }
      if(!p.dead&&w.lock!=null&&inRoom(p,w.lock)!==inRoom({x,y},w.lock))continue;recordRoom(p);if (canStand(x,p.y) || (p.dead && Math.abs(x) < 1130))
        p.x = x;
      if (canStand(p.x,y) || (p.dead && Math.abs(y) < 840))
        p.y = y;
    }
    if (!lobby) check();
    if (dirty || n - lastSnapshot >= 1000 || w.phase === "end") {
      lastSnapshot = n;
      sync();
    }
  }
}, 50);
let lobbyKey = "",
  offset = 0,
  lastMove = "",
  flash = 0;
function remaining(t) {
  return Math.max(0, Math.ceil((t - Date.now() - offset) / 1000));
}
function receive(m) {
  if(m.delta){
    if(!s||s.flight!==m.flight||m.serial!==s.serial+1){resyncCount++;send("resync");return}
    m={...s,...m};delete m.delta
  }
  if(networkPacket(m))return;setDeck(m.settings.map);
  let changed = view !== m.phase,
    old = player;
  if (!changed && view === "play") {
    if (s.alarm !== m.alarm)
      chime(m.alarm == null ? [440, 660, 880] : [195, 146, 195]);
    if (s.done < m.done) chime([523, 659, 784]);
    if (s.bodies.length < m.bodies.length) chime([170, 104, 65]);
  }
  s = m;
  me = s.me;
  player = s.players.find((p) => p.id === me);
  offset = m.now - Date.now();observe(changed);
  if(sessionStorage.activeShip!==code)sessionStorage.activeShip=code;
  if(!changed&&s.phase==="play"&&player.cloakUntil!==old?.cloakUntil)chime(player.cloakUntil?[440,330,220]:[220,330,440]);
  if (changed) {
    modal.close();
    view = s.phase;
    anim = Date.now();
    opened = -1;
    joy = [0, 0];
    keys = {};
    chime(
      {
        meeting: [330, 165, 330],
        intro: [262, 392, 523],
        verdict: [294, 220, 147],
        end: [330, 392, 494, 659],
        lobby: [523, 784],
      }[view] || [690],
    );
  }
  if (view === "lobby") {
    let key = JSON.stringify([s.players.map(p=>[p.id,p.prepared,p.offline]),s.log,s.settings,s.title,s.pub,s.countdown,leader]);
    if (!changed && lobbyKey === key) return;
    lobbyKey = key;
  }
  if (view === "play") {
    if (changed)
      ui.innerHTML =
        "<div id=hud></div><div id=actions></div><div id=stick><i></i></div>";
    if (modal.open && opened >= 0 && dist(player, station(opened)) >= 89)
      modal.close();
    if (!old?.dead && player.dead) {
      flash = Date.now();
      modal.close();
      beep(100);
    }
    if (old?.inside && !player.inside) modal.close();if(old?.inside!==player.inside)chime([148,93]);
    hud();
    return;
  }
  let p = player,
    roster = s.players
      .map(
        (q) =>
          '<button style="border-color:' +
          colors[q.color] +
          '" ' +
          (view === "meeting" && !p.dead && !q.dead && p.vote == null && !remaining(s.discuss)
            ? "onclick=\"send('vote'," + q.id + ')"'
            : "disabled") +
          ">" +
          esc(q.name) +
          (q.dead
            ? " †"
            : q.vote != null
              ? " ✓"
              : q.id === leader && view === "lobby"
                ? " ★"
                : "") +
          "</button>",
      )
      .join("");
  if (view === "lobby" || view === "meeting") {
    let meeting = view === "meeting",
      min = Math.max(4, s.settings.traitors * 2 + 1);
    if (changed)
      ui.innerHTML =
        '<section class=panel><h2 id=title></h2><div id=info></div><div class=grid id=list></div><div id=log></div><form class=row onsubmit="event.preventDefault();send(\'chat\',this.elements[0].value);this.reset()"><input maxlength=130 placeholder="Chat"><button>Send</button></form><p></p><div class=row id=controls></div></section>';
    if (changed && !meeting) {
      $(".panel").className = "dock";
      ui.insertAdjacentHTML(
        "beforeend",
        '<div id=stick><i></i></div><button id=talk onclick="toggleChat()">Chat</button>',
      );
    }
    $("#title").textContent = meeting ? s.reason : "Room " + code;
    $("#info").innerHTML = meeting
      ? "<span id=count></span> · " +
        (p.dead
          ? "Spectating"
          : p.vote != null
            ? "Vote recorded"
            : "Select a pilot to vote")
      : esc(s.title)+" · "+s.settings.map +
        " · " +
        s.players.length +
        "/"+s.settings.capacity+" · " +
        s.settings.traitors +
        " impostor(s)";
    $("#list").innerHTML = roster;
    if(meeting&&s.ballots)Array.from($("#list").children).forEach((b,i)=>{let vote=s.ballots[i];if(vote!=null)b.textContent+=" → "+(s.players.find(p=>p.id===vote)?.name||"Skip")});if(!meeting)lobbyBar();
    $("#log").innerHTML = s.log.map(esc).join("<br>");
    $("#log").scrollTop = 99999;
    if (!meeting && s.log.length && !$(".talking"))
      $("#talk").textContent = "Chat •";
    $("form").hidden = meeting && p.dead;
    $("form").style.display = meeting && p.dead ? "none" : "flex";
    $("#controls").innerHTML =
      btn("Leave", "leave()") +
      (meeting
        ? p.dead || p.vote != null
          ? ""
          : remaining(s.discuss)?"Discuss":btn("Skip", "send('vote',-1)", "hot")
        : lobbyControls(min));
  } else {
    let intro = view === "intro",
      end = view === "end";
    ui.innerHTML =
      (view === "verdict"
        ? "<section class='panel verdict'><h2>"
        : "<section class=panel><h2>") +
      (intro ? (p.bad ? (p.invisible?"Invisible Impostor":"Classic Impostor") : "Crew") : esc(s.reason)) +
      "</h2>" +
      (intro
        ? "<p>" +
          (p.bad
            ? (p.invisible?"Press Invisible or F to vanish. You cannot eliminate or vent while hidden.":"Blend in. Sabotage the ship.")
            : "Finish your tasks. Find the impostors.") +
          "</p>"
        : "") +
      ((intro && p.bad) || end
        ? "Impostors · " +
          s.players
            .filter((q) => q.bad)
            .map((q) => esc(q.name))
            .join(", ")
        : "") +
      (end
        ? "<p></p>" +
          btn("Leave", "leave()") +
          (host ? btn("Play again", "send('again')", "mint") : btn("Rematch · "+s.players.filter(p=>p.rematch).length,"send('rematch')","mint"))
        : "<p id=count></p>") +
      "</section>";
  }
}
function invite() {
  navigator.clipboard.writeText(location.href.split("#")[0] + "#" + code).then(
    () => note("Invite copied"),
    () => note("Room " + code),
  );
}
function update(el, t) {
  if (el.dataset.prev !== t) {
    el.dataset.prev = t;
    el.innerHTML = t;
  }
}
function hud() {
  let p = player,
    near = (b) => dist(p, b) < 89 && (p.dead || sight(p, b, s.settings.map)),
    i = rooms.findIndex((_, i) => near(station(i))),
    g = rooms.findIndex((_, i) => near(vent(i))),
    a = btn("Map", "mapView()");
  update($("#hud"),taskLine(p));
  if(!p.dead&&p.bad&&p.invisible&&!p.inside){
    const hidden=remaining(p.cloakUntil),wait=remaining(p.cloakReady)
    a+=hidden?'<button disabled>Hidden '+hidden+'s</button>':wait?'<button disabled>Invisible '+wait+'s</button>':btn("Invisible","send(&quot;cloak&quot;)","mint")
    if(hidden){update($("#actions"),a);return}
  }
  if (p.inside)
    a = btn("Travel", "vents()", "mint") + btn("Exit", "send('vent')");
  else {
    if (!p.bad && p.tasks.includes(i)) a += btn("Use", "job(" + i + ")", "hot");
    if (!p.dead) {
      if (repairHere(i)) a += btn("Repair", "send('fix')", "hot");
      if (s.bodies.some(near)) a += btn("Report", "send('report')", "red");
      else if (near(pos(4)) && p.calls && s.alarm == null)
        a += remaining(s.emergencyAt)?"<button disabled>Meet "+remaining(s.emergencyAt)+"</button>":btn("Meeting", "callMeeting()");
      if (p.bad) {
        if (g >= 0) a += btn("Vent", "send('vent')", "mint");
        let cd = remaining(p.ready),
          sd = remaining(s.sabotage);
        a += cd
          ? "<button disabled>Kill " + cd + "</button>"
          : btn("Kill", "send('kill')", "red");
        if (s.alarm == null)
          a += sd
            ? "<button disabled>Sab " + sd + "</button>"
            : btn("Sabotage", "alarm()", "hot");
      }
    }
  }
  update($("#actions"),p.spectator?btn("Watch","watchNext()")+btn("Leave","leave()"):a);
}
function callMeeting() {
  pop(
    "Call a meeting?",
    closeBtn + btn("Call", "send('call');modal.close()", "red"),
  );
}
function toggleChat() {
  const opened = $(".dock").classList.toggle("talking");
  $("#talk").textContent = opened ? "Close" : "Chat";
  keys = {};
  motion();
  if (opened) {
    $("form input").focus();
    $("#log").scrollTop = 99999;
  }
}
function motion() {
  if (view !== "play" && view !== "lobby") return;
  let x =
      gamepadMove[0]+joy[0] +
      (keys.d || keys.arrowright || 0) -
      (keys.a || keys.arrowleft || 0),
    y =
      gamepadMove[1]+joy[1] + (keys.s || keys.arrowdown || 0) - (keys.w || keys.arrowup || 0);
  let v =
    modal.open || document.activeElement?.tagName === "INPUT" ? [0, 0] : [x, y];
  if (v.join() != lastMove || v.some(Boolean)) {
    lastMove = v.join();
    send("move", v);
  }
}
onkeydown = (e) => {
  if ((view !== "play" && view !== "lobby") || modal.open || e.repeat) return;
  if (e.key === "Escape" && $(".talking")) {
    toggleChat();
    return;
  }
  if (e.target.tagName === "INPUT") return;
  if (view === "lobby" && e.key === "Enter" && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    toggleChat();
    return;
  }
  if(e.key.toLowerCase()==="f"&&player?.invisible&&view==="play"){send("cloak");return}
  let k = keyMap(e.key.toLowerCase());
  keys[k] = 1;
  let action = {
    e: "Use|Repair|Meeting|Vent|Exit",
    q: "Kill",
    r: "Report",
    m: "Map",
  }[k];
  if (action)
    [...document.querySelectorAll("#actions button")]
      .find((b) => new RegExp("^(" + action + ")$").test(b.dataset.action||b.textContent))
      ?.click();
  motion();
};
onkeyup = (e) => {
  delete keys[keyMap(e.key.toLowerCase())];
  motion();
};
onblur = () => {
  keys = {};
  joy = [0, 0];
  motion();
};
ui.onpointerdown = (e) => {
  let b = e.target;
  if (b.id !== "stick") return;
  b.setPointerCapture(e.pointerId);
  b.onpointermove = (f) => {
    let r = b.getBoundingClientRect(),
      x = f.clientX - r.left - 54,
      y = f.clientY - r.top - 54,
      d = Math.max(36/prefs.sensitivity, Math.hypot(x, y));
    joy = [x / d, y / d];
    b.firstChild.style.transform =
      "translate(" + (36 * x) / d + "px," + (36 * y) / d + "px)";
    motion();
  };
  b.onpointermove(e);
  b.onlostpointercapture = () => {
    b.onpointermove = null;
    joy = [0, 0];
    b.firstChild.style.transform = "";
    motion();
  };
};
setInterval(() => {
  motion();
  if (view === "play") hud();
  tickUI();
}, 120);
home();applyPrefs();translateMenu();
const resumeCode=sessionStorage.activeShip
if(/^[A-Z]{6}$/.test(resumeCode)&&performance.getEntriesByType("navigation")[0]?.type==="reload"){
  sessionStorage.removeItem("activeShip");connect(resumeCode)
}else
if (/^#[A-Za-z]{6}$/.test(location.hash)) {
  let pin = location.hash.slice(1);
  join();
  $("#pin").value = pin;
  $("#pin").insertAdjacentHTML(
    "beforebegin",
    '<input id=guest placeholder="Pilot name" maxlength=14><p></p>',
  );
  $("#guest").value = profile.name;
  $("#guest").oninput = (e) => {
    profile.name = e.target.value;
    $("#nick").value = profile.name;
    save();
  };
}
