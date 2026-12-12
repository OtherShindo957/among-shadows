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
    speed: [1, 1.25, 1.5, 2],
    vision: [1, 0.75, 1.5, 2],
    cooldown: [20, 10, 15, 25, 30],
    tasks: [4, 2, 6, 8],
    vote: [60, 30, 90, 120],
  },
  rooms = [
    "Engine",
    "Bridge",
    "Lab",
    "Power",
    "Mess",
    "Comms",
    "Cargo",
    "Oxygen",
    "Medbay",
  ],
  jobs = [
    "Prime pump",
    "Align dish",
    "Sort samples",
    "Connect grid",
    "Scan pass",
    "Tune radio",
    "Sort crates",
    "Purge filter",
    "Test pulse",
  ];
const pos = (i) => ({
    x: ((i % 3) - 1) * 480,
    y: (Math.floor(i / 3) - 1) * 360,
  }),
  station = (i) => ({ x: pos(i).x + 88, y: pos(i).y - 48 }),
  vent = (i) => ({ x: pos(i).x - 95, y: pos(i).y + 62 }),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function floor(x, y, map) {
  // Nearest grid centre gives the only possible room or corridor.
  const col = Math.round(x / 480),
    row = Math.round(y / 360);
  if (Math.abs(col) > 1 || Math.abs(row) > 1) return false;
  const u = Math.abs(x - col * 480),
    v = Math.abs(y - row * 360);
  return (
    (u < 158 && v < 112) ||
    (Math.abs(x) <= 480 && v < 46 && !(map === "Firefly" && row === 0)) ||
    (Math.abs(y) <= 360 && u < 49 && !(map === "Drifter" && col === 0))
  );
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
function tone(f, delay, length, volume, type = "sine") {
  if (!audio || muted) return;
  const at = audio.currentTime + delay,
    o = audio.createOscillator(),
    g = audio.createGain();
  o.type = type;
  o.frequency.value = f;
  o.connect(g);
  g.connect(audio.destination);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(volume, at + 0.015);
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
  const bass = [45, 41, 48, 43][(beat >> 3) % 4],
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
    tone(85 + (beat % 2) * 21, 0, 0.081, 0.048);
  beat++;
}, 40);
function beep(f = 500) {
  if (muted || !audio) return;
  let o = audio.createOscillator(),
    g = audio.createGain();
  o.frequency.value = f;
  o.connect(g);
  g.connect(audio.destination);
  g.gain.value = 0.07;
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
    "<p>Gather 4–15 players. Share a room code or find a public ship. Keep the host tab active.</p><p>Move with WASD, arrows or the thumbstick. Press E at yellow consoles to finish jobs. Ghosts still have work to do. Report fallen pilots with R or call a meeting in Mess.</p><p>Impostors can eliminate nearby crew with Q, travel through grates and sabotage ship systems. Fix alarms at the marked console before time runs out. Vote the impostors out before they equal the crew.</p>" +
      closeBtn,
  );
function pop(title, body) {
  modal.innerHTML = "<h2>" + title + "</h2>" + body;
  modal.showModal();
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
  ui.innerHTML = `<section id=home><h1>AMONG<span>SHADOWS</span></h1><div class=stack><div class=row><input id=nick maxlength=14 placeholder="Pilot name" aria-label="Pilot name" value="${esc(profile.name)}">${btn("Suit up", "suit()")}</div>${btn("Host game", "setup()", "hot")}${btn("Find public game", "browse()", "mint")}${btn("Join with code", "join()")}</div></section><footer>V 0.1.1 &nbsp; / &nbsp; ONLINE MULTIPLAYER</footer>`;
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
      btn("Done", "modal.close()", "mint"),
  );
  save();
  pilot($("#look").getContext("2d"), 75, 77, 1.45, profile, 0);
}
function setup() {
  pop(
    "Host game",
    "<label>Room<select id=privacy><option>Private</option><option>Public</option></select></label>" +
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
      btn("Create", "create()", "hot") +
      "</div>",
  );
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
  location.href = location.href.split("#")[0];
  location.reload();
}
function waiting(t) {
  pop(t, "<p>Connecting to the flight network…</p>" + btn("Cancel", "leave()"));
  setTimeout(() => {
    if (!s && code)
      fail("Connection timed out. Check your network or room code.");
  }, 32000);
}
function fail(t) {
  if (!s) code = "";
  pop("Disconnected", "<p>" + esc(t) + "</p>" + btn("Main menu", "leave()"));
}
modal.oncancel = (e) => {
  if (code && !s) e.preventDefault();
};
const prefix = "as957-v1-",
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
  let pub = $("#privacy").selectedIndex;
  host = true;
  code = Array.from(
    { length: 6 },
    () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[rand(24)],
  ).join("");
  waiting("Opening " + code);
  peer = net(prefix + code);
  world = {
    settings,
    phase: "lobby",
    players: [],
    log: [],
    bodies: [],
    alarm: null,
    reason: "",
    until: 0,
  };
  peer.on("open", () => {
    if (world.players.length) return;
    add(0, profile);
    if (pub) advertise(0);
  });
  peer.on("error", (e) => (s ? note(e.type) : fail(e.type)));
  peer.on("connection", accept);
  if (localBus)
    localBus.onmessage = ({ data }) => {
      if (!world.players.length) return;
      if (
        data === "list" &&
        pub &&
        world.phase === "lobby" &&
        world.players.length < 15
      )
        localBus.postMessage({
          code,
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
      if (!m || typeof m !== "object") return;
      if (m.a === "hello" && !clients[id]) {
        if (world.phase !== "lobby" || world.players.length >= 15) {
          c.send({ error: "Room full or already playing" });
          return;
        }
        clients[id] = c;
        add(id, m.v || {});
        return;
      }
      if (!clients[id]) return;
      if (m.a !== "move") {
        if (Date.now() - last < 12) return;
        last = Date.now();
      }
      act(id, m.a, m.v);
    });
    c.on("close", () => {
      if (!clients[id]) return;
      delete clients[id];
      world.players = world.players.filter((p) => p.id !== id);
      check();
      sync();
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
    if (e.type === "unavailable-id") advertise(i + 1);
    else note("Listing offline. Share the code.");
  });
  listing.on("open", () => note("Listed in public games"));
  listing.on("connection", (c) =>
    c.on("open", () => {
      if (world.phase === "lobby" && world.players.length < 15)
        c.send({ code, count: world.players.length, map: world.settings.map });
      setTimeout(() => c.close(), 800);
    }),
  );
}
function browse() {
  pop(
    "Public games",
    "<div id=ships>Searching…</div><p></p>" +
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
        esc(m.map) + " · " + esc(m.count) + "/15 · " + m.code,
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
  waiting("Joining " + code);
  if (localBus) {
    const id = crypto.randomUUID(),
      channel = tabLink(id);
    channel.on("open", () => {
      if (link) return;
      link = channel;
      channel.on("data", receive);
      channel.on("close", () => fail("The host left the room."));
      send("hello", profile);
    });
    localBus.postMessage({ join: code, id });
    setTimeout(() => {
      if (!link) {
        channel.close();
        connectRemote();
      }
    }, 700);
  } else connectRemote();
}
function connectRemote(relay = false) {
  const node = (peer = net(undefined, relay));
  let established = false;
  function retry(reason) {
    if (node !== peer || !code || established) return;
    peer = null;
    link = null;
    node.destroy();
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
    relay ? 17500 : 10500,
  );
  node.on("error", (e) => {
    if (!established) retry(e.type);
  });
  node.on("open", () => {
    if (node !== peer || link || !code) return;
    const channel = (link = node.connect(prefix + code, {
      reliable: true,
      serialization: "json",
    }));
    channel.on("open", () => {
      if (channel === link) send("hello", profile);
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
      if (established) fail("The host left the room.");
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
    id,
    name,
    color,
    hat: +v.hat || 0,
    skin: +v.skin || 0,
    pet: +v.pet || 0,
    ...berth(list.length),
    tasks: [],
  });
  sync();
}
function send(a, v) {
  if (host) act(0, a, v);
  else link?.send({ a, v });
}
const alive = () => world.players.filter((p) => !p.dead);
function sync() {
  let w = world,
    crew = w.players.filter((p) => !p.bad),
    total = crew.length * w.settings.tasks;
  for (let self of w.players) {
    let msg = {
      ...w,
      bodies: w.bodies.filter((b) => self.dead || visible(self, b, w)),
      now: Date.now(),
      me: self.id,
      total,
      done: total - crew.reduce((n, p) => n + p.tasks.length, 0),
      players: w.players.map((p) =>
        p === self
          ? p
          : {
              id: p.id,
              name: p.name,
              hat: p.hat,
              pet: p.pet,
              skin: p.skin,
              color: p.color,
              dead: p.dead,
              bad: self.bad || self.dead || w.phase === "end" ? p.bad : false,
              vote: p.vote != null ? true : null,
              ...(w.phase === "play" &&
              (p.inside ||
                (p.dead && !self.dead) ||
                (!self.dead && !visible(self, p, w)))
                ? { hidden: true }
                : { x: p.x, y: p.y, face: p.face, walk: p.walk }),
            },
      ),
    };
    if (self.id) {
      const c = clients[self.id];
      if (
        c &&
        (w.phase !== "play" ||
          !c.dataChannel ||
          c.dataChannel.bufferedAmount < 65536)
      )
        c.send(msg);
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
      x: Math.cos(a) * 65,
      y: Math.sin(a) * 56,
      dx: 0,
      dy: 0,
      walk: false,
      inside: false,
      vote: null,
      ready: Date.now() + world.settings.cooldown * 1000,
    });
  });
  Object.assign(world, {
    phase: "play",
    bodies: [],
    alarm: null,
    log: [],
    until: 0,
    sabotage: Date.now() + 12000,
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
        : w.alarm === 7 && Date.now() >= w.until
          ? "Impostors win · oxygen lost"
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
  if (victim) victim.dead = true;
  Object.assign(w, {
    phase: "verdict",
    reason: victim ? victim.name + " was ejected." : "Nobody was ejected.",
    ejected: victim?.id,
    until: Date.now() + 4000,
  });
}
function act(id, a, v) {
  let w = world,
    p = w.players.find((p) => p.id === id),
    now = Date.now();
  if (!p) return;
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
  if (w.phase === "end" && !id && a === "again") {
    w.phase = "lobby";
    w.log = [];
    w.players.forEach((p, i) =>
      Object.assign(p, { ...berth(i), bad: false, dead: false, tasks: [] }),
    );
  }
  if (
    w.phase === "lobby" &&
    !id &&
    a === "start" &&
    w.players.length >= Math.max(4, 2 * w.settings.traitors + 1)
  ) {
    let pool = [...w.players];
    for (let p of pool) {
      let ar = rooms.map((_, i) => i);
      Object.assign(p, {
        bad: false,
        dead: false,
        calls: 1,
        tasks: Array.from(
          { length: w.settings.tasks },
          () => ar.splice(rand(ar.length), 1)[0],
        ),
      });
    }
    for (let i = 0; i < w.settings.traitors; i++)
      pool.splice(rand(pool.length), 1)[0].bad = true;
    resetPositions();
    w.phase = "intro";
    w.until = now + 4000;
  } else if (
    w.phase === "meeting" &&
    a === "vote" &&
    !p.dead &&
    p.vote == null &&
    (v === -1 || alive().some((q) => q.id === v))
  )
    p.vote = v;
  else if (w.phase === "play" || w.phase === "lobby") {
    if (a === "move") {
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
    if (a === "job" && idx >= 0 && idx === v && !p.bad)
      p.tasks = p.tasks.filter((i) => i !== v);
    if (!p.dead) {
      if (a === "vent" && p.bad && grate >= 0) {
        if (p.inside && Number.isInteger(v) && v >= 0 && v < 9)
          Object.assign(p, vent(v));
        p.inside = !p.inside;
      } else if (!p.inside) {
        if (a === "kill" && p.bad && now >= p.ready) {
          let q = alive().find(
            (q) => !q.bad && near(q) && !q.inside && visible(p, q, w),
          );
          if (q) {
            q.dead = true;
            w.bodies.push({ x: q.x, y: q.y, color: q.color });
            p.ready = now + w.settings.cooldown * 1000;
          }
        }
        if (
          a === "alarm" &&
          p.bad &&
          w.alarm == null &&
          now >= w.sabotage &&
          [3, 7].includes(v)
        ) {
          w.alarm = v;
          w.until = now + 45000;
        }
        if (a === "fix" && idx === w.alarm) {
          w.alarm = null;
          w.sabotage = now + 25000;
        }
        let report = w.bodies.some(near);
        if (
          (a === "report" && report) ||
          (a === "call" && p.calls && near(pos(4)) && w.alarm == null)
        ) {
          if (a === "call") p.calls--;
          Object.assign(w, {
            phase: "meeting",
            reason:
              p.name +
              (a === "call" ? " called a meeting" : " reported a body"),
            log: [],
            alarm: null,
            until: now + w.settings.vote * 1000,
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
  if (!host || !s) return;
  let w = world,
    n = Date.now();
  if (w.phase === "intro" && n >= w.until) {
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
      let step = 9 * w.settings.speed;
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
      if (floor(x, p.y, w.settings.map) || (p.dead && Math.abs(x) < 650))
        p.x = x;
      if (floor(p.x, y, w.settings.map) || (p.dead && Math.abs(y) < 480))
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
  if (m.error) return fail(m.error);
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
  offset = m.now - Date.now();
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
    let key = JSON.stringify([s.players.map((p) => p.id), s.log]);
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
    if (old?.inside && !player.inside) modal.close();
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
          (view === "meeting" && !p.dead && !q.dead && p.vote == null
            ? "onclick=\"send('vote'," + q.id + ')"'
            : "disabled") +
          ">" +
          esc(q.name) +
          (q.dead
            ? " †"
            : q.vote != null
              ? " ✓"
              : q.id === 0 && view === "lobby"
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
      : s.settings.map +
        " · " +
        s.players.length +
        "/15 · " +
        s.settings.traitors +
        " impostor(s)";
    $("#list").innerHTML = roster;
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
          : btn("Skip", "send('vote',-1)", "hot")
        : btn("Copy link", "invite()") +
          (host
            ? s.players.length >= min
              ? btn("Start", "send('start')", "mint")
              : "<span>Need " + min + " pilots</span>"
            : ""));
  } else {
    let intro = view === "intro",
      end = view === "end";
    ui.innerHTML =
      (view === "verdict"
        ? "<section class='panel verdict'><h2>"
        : "<section class=panel><h2>") +
      (intro ? (p.bad ? "Impostor" : "Crew") : esc(s.reason)) +
      "</h2>" +
      (intro
        ? "<p>" +
          (p.bad
            ? "Blend in. Sabotage the ship."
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
          (host ? btn("Play again", "send('again')", "mint") : "")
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
  let line =
    (p.dead ? "Ghost · " : "") +
    (p.bad ? "Impostor" : "Crew") +
    " · " +
    s.done +
    "/" +
    s.total +
    " jobs<br>" +
    (p.bad ? "" : p.tasks.map((j) => rooms[j]).join(" · ")) +
    (s.alarm == null
      ? ""
      : "<br>⚠ Fix " +
        rooms[s.alarm] +
        (s.alarm === 7 ? " · " + remaining(s.until) + "s" : ""));
  update($("#hud"), line);
  if (p.inside)
    a = btn("Travel", "vents()", "mint") + btn("Exit", "send('vent')");
  else {
    if (!p.bad && p.tasks.includes(i)) a += btn("Use", "job(" + i + ")", "hot");
    if (!p.dead) {
      if (i === s.alarm) a += btn("Repair", "send('fix')", "hot");
      if (s.bodies.some(near)) a += btn("Report", "send('report')", "red");
      else if (near(pos(4)) && p.calls && s.alarm == null)
        a += btn("Meeting", "callMeeting()");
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
  update($("#actions"), a);
}
function mapView() {
  pop(
    s.settings.map,
    "<div class=grid>" +
      rooms
        .map(
          (r, i) =>
            '<button class="' +
            (i === s.alarm
              ? "red"
              : !player.bad && player.tasks.includes(i)
                ? "hot"
                : "") +
            '">' +
            r +
            (dist(player, pos(i)) < 180 ? " ●" : "") +
            "</button>",
        )
        .join("") +
      "</div><p>● Your room · Gold marks tasks · Red marks alarms</p>" +
      closeBtn,
  );
}
function vents() {
  pop(
    "Travel to",
    "<div class=grid>" +
      rooms
        .map((r, i) => btn(r, "send('vent'," + i + ");modal.close()"))
        .join("") +
      "</div>" +
      closeBtn,
  );
}
function callMeeting() {
  pop(
    "Call a meeting?",
    closeBtn + btn("Call", "send('call');modal.close()", "red"),
  );
}
function alarm() {
  pop(
    "Sabotage",
    btn("Lights", "send('alarm',3);modal.close()") +
      btn("Oxygen", "send('alarm',7);modal.close()", "red") +
      closeBtn,
  );
}
function job(i) {
  opened = i;
  function finish() {
    send("job", i);
    modal.close();
    beep(920);
  }
  if (i === 1 || i === 5 || i === 8) {
    let target = 20 + rand(60);
    pop(
      jobs[i],
      "<p>Move the signal to " +
        target +
        " MHz</p><input type=range value=0 min=0 max=100><h2>0 MHz</h2>" +
        closeBtn +
        "<button class=mint disabled>Lock signal</button>",
    );
    let lock = modal.querySelector(".mint");
    modal.querySelector("input").oninput = (e) => {
      let x = +e.target.value;
      modal.querySelectorAll("h2")[1].textContent = x + " MHz";
      lock.disabled = Math.abs(x - target) > 1;
    };
    lock.onclick = finish;
    return;
  }
  if (i === 0 || i === 4 || i === 7) {
    pop(
      jobs[i],
      '<p>Hold until the meter fills.</p><progress max=100 value=0></progress><p></p><button class=hot style="touch-action:none">Hold to run</button> ' +
        closeBtn,
    );
    let hold = modal.querySelector(".hot"),
      meter = modal.querySelector("progress"),
      taskTimer;
    hold.onpointerdown = (e) => {
      hold.setPointerCapture(e.pointerId);
      clearInterval(taskTimer);
      taskTimer = setInterval(() => {
        if (!modal.open || !hold.isConnected) {
          clearInterval(taskTimer);
          return;
        }
        meter.value += 2;
        if (meter.value >= 100) {
          clearInterval(taskTimer);
          finish();
        }
      }, 50);
    };
    hold.onlostpointercapture = () => {
      clearInterval(taskTimer);
      meter.value = 0;
    };
    return;
  }
  let numbers = Array.from({ length: 6 }, (_, j) => j + 1),
    order = [...numbers],
    step = 0;
  if (i === 3) order.reverse();
  if (i === 2) order = [2, 4, 6, 1, 3, 5];
  let mix = [];
  while (numbers.length) mix.push(numbers.splice(rand(numbers.length), 1)[0]);
  pop(
    jobs[i],
    "<p>Tap in order · " +
      order.join(" → ") +
      "</p><div class=grid>" +
      mix
        .map((n) => '<button style="font-size:32px">' + n + "</button>")
        .join("") +
      "</div>" +
      closeBtn,
  );
  modal.querySelectorAll(".grid button").forEach(
    (b) =>
      (b.onclick = () => {
        if (+b.textContent !== order[step]) {
          beep(120);
          job(i);
          return;
        }
        b.disabled = true;
        b.className = "mint";
        beep(440 + step * 95);
        if (++step === 6) {
          send("job", i);
          modal.close();
        }
      }),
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
      joy[0] +
      (keys.d || keys.arrowright || 0) -
      (keys.a || keys.arrowleft || 0),
    y =
      joy[1] + (keys.s || keys.arrowdown || 0) - (keys.w || keys.arrowup || 0);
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
  let k = e.key.toLowerCase();
  keys[k] = 1;
  let action = {
    e: "Use|Repair|Meeting|Vent|Exit",
    q: "Kill",
    r: "Report",
    m: "Map",
  }[k];
  if (action)
    [...document.querySelectorAll("#actions button")]
      .find((b) => new RegExp("^(" + action + ")$").test(b.textContent))
      ?.click();
  motion();
};
onkeyup = (e) => {
  delete keys[e.key.toLowerCase()];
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
      d = Math.max(36, Math.hypot(x, y));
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
  if ($("#count")) $("#count").textContent = remaining(s.until) + "s";
}, 120);
home();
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
