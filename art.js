const ctx = $("#sky").getContext("2d"),
  ink = "#0b1025";
function pilot(c,x,y,z,p,t,tilt=0){
  const [box,dot,path]=tools(c),color=colors[p.color]||colors[0]
  const stride=p.walk?Math.sin(t*13):0
  const gloss=(a,b,d,e,...stops)=>{
    let g=c.createLinearGradient(a,b,d,e)
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
    return g
  }
  c.save()
  c.translate(x,y);c.rotate(tilt);c.scale(z*(p.face||1),z)
  c.lineJoin="round";c.lineCap="round"
  if(p.pet){
    c.save();c.translate(-43,15+Math.sin(t*3)*3)
    const hue=p.pet===1?"#75f5f4":"#ffcf6a"
    if(p.pet===1){box(-13,-4,26,7,3,hue,2);dot(0,0,9,hue,2.8)}
    else{path("M-9 0L-9 -10 L-3 -6 Q0 -7 4 -6 L10 -10 L9 3 Q7 10 0 10 Q-9 10 -9 0",hue,2.8)}
    box(-5,-4,13,8,4,ink);dot(-1,0,1.4,"white");dot(5,0,1.4,"white")
    c.restore()
  }
  c.translate(0,-Math.abs(stride)*2)
  // Tank and articulated pressure boots
  box(-25,-8,19,31,6,"#576087",4)
  box(-23,-4,5,17,2,"#a4b2d0")
  for(let d of [-1,1]){
    c.save();c.translate(10*d+stride*d*3,19+stride*d*5);c.rotate(-d*(tilt?.5:.12)+stride*d*.28)
    box(-6,-3,13,16,5,color,3.5)
    box(-8,7,18,10,5,"#475071",3.4);box(-6,9,12,3,1.5,"#8491b1")
    box(-6,14,14,2,1,"#242847");c.restore()
  }
  box(-18,-8,36,34,12,color,4)
  path("M-16 4 Q-3 13 16 4 L16 18 Q8 31 -15 20Z","#24133b55")
  for(let d of [-1,1]){
    c.save();c.translate(16*d,2);c.rotate(-d*(tilt?1.12:.34)+stride*.44)
    box(-7,-3,14,20,7,color,3.5)
    box(-5,-1,9,3,1.5,"#fff6e683")
    box(-7,8,14,5,2,"#fff2d7",1.5)
    box(-7,13,15,12,6,"#424766",3.4);box(-4,15,9,3,1.5,"#808aab");c.restore()
  }
  box(-14,14,28,6,2,p.skin===1?"#fff1ce":"#1c2441")
  box(-8,4,17,15,3,"#bec6d9",2.5)
  box(-6,6,13,10,2,"#202a48")
  if(p.skin===2){box(-4,10,10,3,1,"#ff7274");box(0,7,3,9,1,"#ff7274")}
  else{dot(-2,10,1.6,"#6bffdb");dot(3,10,1.6,"#ffbd51");box(-4,13,9,1,1,"#8497bc")}
  if(p.skin===1)for(let d of [-1,1])box(d*12-2,2,4,11,1,"#fff1ce")
  c.translate(0,Math.sin(t*2.4+p.color)*.75)
  c.rotate(stride*.035)
  const shell="M-29 -18 L-28 -42 Q-28 -50 -21 -46 L-10 -39 Q0 -41 10 -39 L22 -46 Q28 -50 28 -42 L30 -19 Q33 2 4 3 L-5 3 Q-30 2 -29 -18Z"
  path(shell,color,4)
  path(shell,gloss(0,-42,0,3,"#fff7d460","#ffffff00","#25104420","#1806376b"))
  path("M-25 -32 L-25 -43 L-15 -37Z M16 -37 L25 -43 L25 -31Z","#372448")
  path("M-22 -31 Q-10 -40 10 -36 Q-6 -35 -15 -30Z","#fff7d4b8")
  // Wraparound visor with a violet rim and reflected cabin lights
  box(-22,-32,51,31,15,gloss(0,-32,0,0,"#46516c","#252946","#78809f"),3)
  box(-19,-29,46,25,12,gloss(-9,-30,3,-4,"#3f678c","#182845","#0e142e","#214e68"),2)
  path("M-17 -21 Q-15 -29 -5 -28 L14 -28 L4 -24 Q-8 -25 -17 -19Z","#93dfff56")
  box(-13,-26,10,2.8,1.4,"#eefeffae")
  dot(-1,-25,1.3,"#ebfffa")
  let blink=(t+p.color*.43)%4.6>4.45
  for(let d of [-5,13]){
    box(d,-22,5,blink?2:12,2.5,"#66f1ff")
    box(d,-22,5,blink?2:5,2,"#f1ffff")
  }
  path("M2 -13 Q4 -10 6 -13 Q8 -10 10 -13","transparent")
  c.strokeStyle="#adfaff";c.lineWidth=1.45;c.stroke(new Path2D("M2 -13 Q4 -10 6 -13 Q8 -10 10 -13"))
  box(-32,-23,11,17,5,"#c9d5e4",3);box(-29,-20,5,10,2.5,"#495575")
  dot(-26.5,-16,1.65,"#91f6ec")
  if (p.hat === 1)
    path(
      "M-12 -37 L-16 -51 L-6 -46 L0 -56 L6 -46 L16 -51 L12 -37Z",
      "#ffd15c",
      3,
    );
  if (p.hat === 2)
    path(
      "M0 -37 Q-24 -41 -18 -53 Q-3 -54 0 -42 Q5 -59 18 -54 Q20 -42 0 -37",
      "#8bea74",
      3,
    );
  if (p.hat === 3) {
    box(-9, -51, 18, 14, 7, "#fc4954", 3);
    box(-13, -41, 26, 5, 2, "#827892", 2);
  }
  c.restore();
}
let W, H, dpr;
onresize = () => {
  W = innerWidth;
  H = innerHeight;
  dpr = Math.min(devicePixelRatio, 2);
  ctx.canvas.width = W * dpr;
  ctx.canvas.height = H * dpr;
};
onresize();
let stars = Array.from({ length: 240 }, () => [
  Math.random(),
  Math.random(),
  Math.random(),
]);
const [box, dot, path] = tools(ctx);
function space(t) {
  let c = ctx,
    g = c.createLinearGradient(0, 0, W * 0.7, H);
  g.addColorStop(0, "#0b112a");
  g.addColorStop(0.65, "#202050");
  g.addColorStop(1, "#54346c");
  box(0, 0, W, H, 0, g);
  for (let [a, b, r] of stars) {
    let x = (a * W + t * r * 3) % W,
      y = b * H;
    c.globalAlpha = 0.58 + 0.34 * Math.sin(t + 54 * a);
    dot(x, y, r * 1.7, "#d5efff");
    if (r > 0.95) {
      box(x - 5, y - 0.8, 10, 1.6, 1, "#ffdda6");
      box(x - 0.8, y - 6, 1.6, 12, 1, "#ffdda6");
    }
  }
  c.globalAlpha = 1;
  if (["play", "lobby", "verdict"].includes(view)) return;
  let small = W / H < 0.8,
    z = Math.min(W / 1100, H / 700),
    X = W * (small ? 0.51 : 0.747),
    Y = H * (small ? 0.19 : 0.485);
  c.save();
  c.translate(W * 0.86, H * 1.24);
  c.rotate(-0.22);
  c.scale(W / 950, W / 950);
  c.beginPath();
  c.ellipse(0, 0, 530, 235, 0, 0, 7);
  c.strokeStyle = "#a58bda";
  c.lineWidth = 15;
  c.stroke();
  dot(0, 0, 320, "#6356a7", 6);
  c.clip();
  for (let j = 0; j < 10; j++) {
    c.beginPath();
    c.ellipse(0, -354 + j * 34, 410, 65, 0, 0, 7);
    c.strokeStyle = ["#ac80cc", "#725fb4", "#9672c0"][j % 3];
    c.lineWidth = 20;
    c.stroke();
  }
  c.restore();
  c.save();
  c.translate(X, Y);
  c.scale(z, z);
  dot(-155, -201, 38, "#f79761", 4);
  c.save();
  c.clip();
  dot(-138, -181, 41, "#c85862");
  dot(-146, -196, 7, "#a8495b");
  dot(-126, -175, 12, "#a8495b");
  c.restore();
  c.beginPath();
  c.ellipse(-155, -201, 65, 12, -0.38, 0, Math.PI);
  c.lineWidth = 7;
  c.strokeStyle = "#ffda89";
  c.stroke();
  let bob = 10 * Math.sin(t * 1.3);
  c.beginPath();
  c.moveTo(-58, bob);
  c.bezierCurveTo(-280, 236, 140, 277, 195, 141);
  c.bezierCurveTo(267, -25, 410, 260, 455, 150);
  c.strokeStyle = ink;
  c.lineWidth = 15;
  c.stroke();
  c.strokeStyle = "#a9adcc";
  c.lineWidth = 7;
  c.stroke();
  pilot(
    c,
    0,
    bob,
    small ? 3.5 : 4.5,
    { ...profile, face: -1 },
    t,
    0.32 + 0.08 * Math.sin(t),
  );
  pilot(c, 179, -157 + Math.cos(t) * 8, 1.1, { color: 1, hat: 2 }, t, -0.84);
  pilot(c, -147, 200 + Math.sin(t) * 8, 1.4, { color: 2 }, t, 2.5);
  c.restore();
}
let rendering=""
function preloadDeck(){
 if(!window.Worker||!window.OffscreenCanvas||layout?.map===deck||rendering===deck)return
 rendering=deck
 let worker
 try{
 worker=new Worker("painter.js?v=03")
 worker.onmessage=({data})=>{
 if(data.map===deck){layout?.can.close?.();layout=data}else data.can.close()
 worker.terminate()
 }
 worker.onerror=()=>worker.terminate()
 worker.postMessage({map:deck,rooms,coords})
 }catch{worker?.terminate()}
}
const sprites = new Map();
let prevFrame = 0;
function smooth(t) {
  let blend = 1 - Math.exp(-Math.min(t - prevFrame, 100) / 49);
  prevFrame = t;
  for (let q of s.players) {
    if (q.hidden) {
      sprites.delete(q.id);
      continue;
    }
    let b = sprites.get(q.id);
    if (!b || dist(q, b) > 125) b = { x: q.x, y: q.y };
    b.x += (q.x - b.x) * blend;
    b.y += (q.y - b.y) * blend;
    sprites.set(q.id, b);
  }
}
function actor(q, t) {
  const { x, y } = sprites.get(q.id) || q;
  const hidden=view==="play"&&remaining(q.cloakUntil)>0; if(!hidden&&prefs.quality==="High"&&view==="play"){
   ctx.save();ctx.translate(x,y);ctx.scale(1,-.42);ctx.globalAlpha=.14;pilot(ctx,0,-22,.67,q,t);ctx.restore()
  }
  if(remaining(q.glow)>0)for(let j=0;j<9;j++)dot(x+Math.sin(t*4+j)*32,y-20+Math.cos(t*4+j)*32,3,"#91ffdc")
  ctx.globalAlpha = hidden?.32:q.dead?.53:1;
  if(!hidden)box(x - 20, y - 5, 40, 12, 6, "#14173288");
  pilot(ctx, x, y - 22, 0.67, q, t);
  ctx.font = "16px Lilita";
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;
  const name=(hidden?"◌ ":"")+q.name+(prefs.colors==="Numbered"?" #"+(q.color+1):"");ctx.strokeText(name, x, y - 63);
  ctx.fillStyle = q.bad ? "#ff7f71" : q.id === me ? "#ffe292" : "#fff";
  ctx.fillText(name, x, y - 63);
  ctx.globalAlpha = 1;
}
function dock(t) {
  const c = ctx,
    z = Math.min(W / 650, H / 525, 1.65);
  c.save();
  c.translate(W / 2, H * 0.51);
  c.scale(z, z);
  for (let d of [-1, 1]) {
    box(d * 296 - 28, -126, 56, 262, 24, "#576285", 6);
    box(d * 296 - 21, 82, 42, 77, 9, "#283152", 6);
    box(d * 296 - 14, 148, 28, 26 + Math.sin(t * 13) * 6, 12, "#49bedd", 4);
    box(d * 296 - 7, 148, 14, 22, 7, "#bbffff");
  }
  box(-285, -203, 570, 389, 64, "#566483", 7);
  box(-275, -192, 550, 363, 54, "#8796b3", 4);
  box(-261, -177, 522, 328, 40, "#222c48", 5);
  for (let i = -4; i < 4; i++)
    for (let j = -2; j <= 1; j++)
      box(
        i * 63 + 1,
        j * 62 + 19,
        61,
        60,
        6,
        (i + j) % 2 ? "#4e6179" : "#536984",
      );
  box(-194, -153, 388, 39, 15, "#0c162d", 4);
  for (let i = 0; i < 44; i++)
    dot(
      182 - ((i * 79 + 24 * t) % 364),
      -145 + ((i * 7) % 25),
      1 + (i % 3) * 0.35,
      "#adcfff",
    );
  for (let x of [-112, 112]) box(x - 6, -154, 12, 41, 4, "#7b8fa8", 3);
  for (let d of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      box(230 * d - 17, -84 + i * 55, 34, 44, 9, "#242d43", 3);
      box(232 * d - 11, -80 + i * 55, 22, 36, 6, "#af5939");
      box(232 * d - 11, -78 + i * 55, 22, 8, 3, "#ffad55");
    }
    for (let i = 0; i < 6; i++)
      box(d * (113 + i * 19) - 6, 155, 11, 9, 1, "#ffc85a");
    box(224 * d - 12, -150, 24, 24, 6, "#18223e", 3);
    dot(224 * d, -138, 6, Math.sin(t * 3) > 0 ? "#61f1dd" : "#2b938d");
  }
  c.textAlign = "center";
  c.fillStyle = "#aec3d76b";
  c.font = "38px Lilita";
  c.fillText("BAY  01", 0, 25);
  box(-82, 145, 164, 35, 8, "#27334c", 4);
  for (let i = 0; i < 12; i++) box(-72 + i * 12, 152, 7, 20, 2, "#111b2d");
  for (let q of [...s.players].sort((a, b) => a.y - b.y)) actor(q, t);
  c.restore();
}
function frame(ms) {
  if(!frameBudget(ms)){requestAnimationFrame(frame);return}
  let c=ctx,t=ms/1000;
  if(prefs.motion==="Reduced")t=0;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  space(t);if(view==="lobby"||view==="intro")preloadDeck();
  if (["play", "lobby"].includes(view)) smooth(ms);
  else sprites.clear();
  if (view === "lobby") dock(t);
  if (view === "play") {
    if(layout?.map!==deck)layout=paintDeck(deck,rooms,coords,document.createElement("canvas"));
    let p = { ...player, ...sprites.get(me) },
      z = Math.max(0.58, Math.min(1.38, H / 540, W / 650));
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    if(s.alarm!=null&&prefs.motion==="Full"&&remaining(s.until)<10)c.translate(Math.sin(t*40)*2,Math.sin(t*29)*2)
    c.translate(-p.x, -p.y);
    c.drawImage(layout.can, -1200, -900);
    environment(c,p,t)
    if (!p.dead) {
      let r = s.alarm === 3 && !p.bad ? 112 : 410 * s.settings.vision;
      c.save();
      c.beginPath();
      c.rect(-1200, -900, 2400, 1800);
      for (let k = 0; k <= 160; k+=prefs.quality==="Low"?4:prefs.quality==="Balanced"?2:1) {
        let a = (k * Math.PI) / 80,
          dx = Math.cos(a),
          dy = Math.sin(a),
          i = 0;
        while (i < r && floor(p.x + dx * i, p.y + dy * i, layout.map)) i += 10;
        c[k ? "lineTo" : "moveTo"](p.x + dx * i, p.y + dy * i);
      }
      c.fillStyle = "#080e21d9";
      c.fill("evenodd");
      c.restore();
    }
    for (let i of [...(p.bad||s.alarm===5 ? [] : p.tasks), ...sites(s).filter(repairHere)])
      if (i != null) {
        let { x, y } = station(i);
        c.strokeStyle = repairHere(i) ? "#ff5151" : "#ffdc61";
        c.lineWidth = 4 + Math.sin(t * 6);
        c.strokeRect(x - 30, y - 32, 60, 56);
      }
    for (let b of s.bodies)
      if (p.dead || visible(p, b, s)) {
        box(b.x - 23, b.y - 9, 47, 22, 11, colors[b.color], 4);
        dot(b.x + 13, b.y - 6, 10, "#263048", 3);
      }
    for (let q of s.players
      .filter((q) => !q.hidden)
      .sort((a, b) => a.y - b.y)) {
      if (q.inside) continue;
      actor(q, t);
    }
    for(let i=0;i<rooms.length;i++)if(dist(p,pos(i))<660){
      let {x,y}=pos(i)
      for(let side of [-1,1]){
       box(x+side*100-49,y+85,98,20,4,"#253250cc",2)
       box(x+side*100-44,y+87,88,3,1,"#a8b8cc")
      }
    }
    c.restore();
    if (Date.now() - flash < 1650) {
      let f = (Date.now() - flash) / 1650;
      c.save();
      c.globalAlpha = Math.min(1, 4 * (1 - f));
      box(0, 0, W, H, 0, "#450c27cc");
      c.translate(W * 0.5, H * 0.48);
      for (let j = 0; j < 24; j++) {
        c.rotate(Math.PI / 12);
        box(
          32 + f * W * 0.38,
          -3,
          12 + (j % 5) * 12,
          6,
          3,
          j % 2 ? "#ffb681" : "#ff4551",
        );
      }
      pilot(c, 0, 100 * f * f, 2.1 - f, p, t, Math.sin(f * 3) * 1.3);
      c.textAlign = "center";
      c.fillStyle = "white";
      c.font = "32px Lilita";
      c.fillText("Eliminated", 0, -H * 0.27);
      c.restore();
    }
  }
  if (view === "verdict") {
    let q = s.players.find((q) => q.id === s.ejected),
      f = Math.min(1, (Date.now() - anim) / 4000);
    if (q) {
      const x = W * (-0.16 + 1.32 * f),
        y = H * (0.34 + 0.08 * Math.sin(f * 6));
      for (let j = 1; j < 11; j++)
        dot(x - 17 * j, y + Math.sin(t * 6 + j) * 7, 4 - j * 0.3, "#bceaffaa");
      pilot(c, x, y, Math.min(W / 230, 2.2) * (1 - f * 0.7), q, t, f * 10);
    }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function environment(c,p,t){
 for(let i=0;i<rooms.length;i++){
 const r=pos(i),x=r.x,y=r.y
 if(dist(r,p)>1050)continue
 c.font="21px Lilita";c.textAlign="center";c.fillStyle="#e0f3ffa0";c.fillText(rooms[i].toUpperCase(),x,y+84)
 if(i===10||i===0){c.save();c.translate(x-8,y-60);c.rotate(t*1.8)
 for(let j=0;j<6;j++){c.rotate(Math.PI/3);box(12,-2,8,4,2,"#ffee98")};c.restore()}
 if(prefs.quality!=="Low"){
 c.save();c.translate(x-95,y+62);c.rotate(t*3)
 for(let j=0;j<4;j++){c.rotate(Math.PI/2);box(1,-3,11,6,2,"#b0c7db")}
 c.restore()
 let light=c.createRadialGradient(x+88,y-60,0,x+88,y-60,110)
 light.addColorStop(0,s.alarm==null?"#79fff632":"#ff432858");light.addColorStop(1,"#6499ff00")
 box(x-25,y-170,225,220,1,light)
 if(prefs.quality==="High")for(let j=0;j<7;j++)dot(x-128+j*37,y+78-((t*19+i*13+j*25)%150),1.4,"#defaff80")
 }
 for(let [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
 if(!floor(x+dx*240,y+dy*180,deck))continue
 const u=x+dx*157,v=y+dy*110
 const len=s.lock===i?50:Math.min(48,Math.max(5,(dist(p,{x:u,y:v})-45)*.35))
 c.save();c.translate(u,v);if(dy)c.rotate(Math.PI/2)
 for(let side of [-1,1]){box(-6,side===1?50-len:-50,12,len,2,"#607999",2);box(-3,side===1?50-len:-53+len,6,4,1,s.lock===i?"#ff6751":"#78fada")}
 c.restore()
 }
 }
}
