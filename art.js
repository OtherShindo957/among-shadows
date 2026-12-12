const ctx = $("#sky").getContext("2d"),
  ink = "#0b1025";
function tools(c) {
  function draw(f, w) {
    c.fillStyle = f;
    c.fill();
    if (w) {
      c.strokeStyle = ink;
      c.lineWidth = w;
      c.stroke();
    }
  }
  return [
    (x, y, w, h, r, f, l = 0) => {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      draw(f, l);
    },
    (x, y, r, f, l = 0) => {
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      draw(f, l);
    },
    (path, f, w = 0) => {
      let p = new Path2D(path);
      c.fillStyle = f;
      c.fill(p);
      if (w) {
        c.strokeStyle = ink;
        c.lineWidth = w;
        c.stroke(p);
      }
    },
  ];
}
function pilot(c, x, y, z, p, t, tilt = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(z * (p.face || 1), z);
  c.lineJoin = "round";
  let [box, dot, path] = tools(c),
    color = colors[p.color],
    stride = p.walk ? Math.sin(t * 14) * 6 : 0;
  if (p.pet) {
    dot(
      -39,
      17 + Math.sin(t * 3) * 3,
      9,
      p.pet === 1 ? "#91f6fb" : "#ffdb82",
      3,
    );
    dot(-36, 16, 3, ink);
  }
  box(-26, -7, 21, 31, 6, "#7483a1", 4);
  for (let d of [-1, 1]) {
    c.save();
    c.translate(d * 10, 20 + d * stride);
    c.rotate(-d * (tilt ? 0.48 : 0.13));
    box(-7, -1, 14, 15, 6, color, 4);
    box(-8, 7, 18, 9, 4, "#384060", 3);
    c.restore();
  }
  box(-18, -10, 37, 37, 13, color, 4);
  box(-15, 14, 31, 6, 2, p.skin === 1 ? "white" : ink);
  box(-5, 12, 11, 9, 2, "#b7c7db", 2);
  dot(1, 16, 2, "#ffb442");
  for (let d of [-1, 1]) {
    c.save();
    c.translate(17 * d, 3);
    c.rotate(-d * (tilt ? 1.1 : 0.35) + stride * 0.08);
    box(-7, -3, 14, 20, 7, color, 3);
    box(-7, 8, 14, 5, 1, "#fff6dd");
    box(-7, 13, 15, 12, 6, "#414465", 3);
    c.restore();
  }
  if (p.skin === 2) {
    box(-5, 2, 11, 4, 1, "white");
    box(-1, -1, 4, 10, 1, "white");
  }
  path(
    "M-28 -20 L-27 -44 Q-27 -50 -22 -47 L-9 -38 Q0 -40 10 -38 L22 -47 Q27 -50 27 -44 L29 -20 Q32 3 2 3 Q-30 3 -28 -20",
    color,
    4,
  );
  path("M-26 -12 Q-10 0 24 -10 Q20 1 0 1 Q-21 1 -26 -12", "#17133655");
  for (let d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    path("M18 -36 L24 -42 L24 -32Z", ink);
    c.restore();
  }
  box(-21, -31, 49, 28, 14, "#323453", 3.4);
  box(-18, -29, 44, 21, 11, "#141e39");
  path("M-16 -21 Q-14 -30 0 -28 L11 -28 L-5 -22Z", "#435788");
  for (let d of [-4, 14]) {
    box(d, -23, 5, 11, 3, "#8af8fa");
    box(d, -23, 5, 4, 2, "#fff");
  }
  box(-31, -22, 9, 15, 4, "#b9c2d9", 3);
  box(-29, -19, 4, 8, 2, "#616b90");
  path("M-17 -33 Q-10 -38 3 -36 L-3 -34Z", "#fff7cc");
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
function ship() {
  let map = s.settings.map,
    can = document.createElement("canvas");
  can.width = 1500;
  can.height = 1120;
  let c = can.getContext("2d"),
    [b, d] = tools(c);
  c.translate(750, 560);
  for (let j of [24, 16, 5, 0]) {
    let col =
      ["#414d69", "", "", "", "", "#24324c"][j] || (j === 16 ? "#788aaa" : ink);
    for (let i = 0; i < 9; i++) {
      let { x, y } = pos(i);
      b(x - 158 - j, y - 112 - j, 316 + 2 * j, 224 + 2 * j, 6 + j, col);
      if (i % 3 < 2 && floor(x + 240, y, map))
        b(x, y - 46 - j, 480, 92 + 2 * j, 0, col);
      if (i < 6 && floor(x, y + 180, map))
        b(x - 49 - j, y, 98 + 2 * j, 360, 0, col);
    }
  }
  for (let i = 0; i < 9; i++) {
    let { x, y } = pos(i),
      accent = [
        "#ff966c",
        "#64efe1",
        "#f39dce",
        "#ffcd57",
        "#9cafff",
        "#78bfff",
        "#da9772",
        "#80e681",
        "#effbff",
      ][i];
    c.save();
    c.translate(x, y);
    for (let a = -3; a < 3; a++)
      for (let k = -2; k < 2; k++)
        b(
          a * 52 + 1,
          k * 55 + 1,
          50,
          53,
          4,
          (a + k) % 2 ? "#50617e" : "#4b5874",
        );
    for (let side of [-1, 1]) {
      b(side * 102 - 53, -121, 106, 28, 6, "#242b44", 3);
      b(side * 102 - 44, -116, 88, 5, 2, accent);
      for (let l = 0; l < 6; l++)
        b(side * 102 - 40 + l * 14, -105, 9, 5, 2, "#617797");
      b(side * 105 - 44, 93, 88, 21, 4, "#262f4b", 3);
      b(side * 105 - 37, 98, 74, 4, 2, accent);
    }
    c.fillStyle = "#d7e1ff7a";
    c.font = "22px Lilita";
    c.textAlign = "center";
    c.fillText(rooms[i].toUpperCase(), 0, 84);
    b(-118, 47, 46, 30, 5, "#20273b", 3);
    for (let a = 0; a < 4; a++) b(-113, 51 + a * 6, 36, 3, 2, "#8899af");
    b(62, -75, 51, 41, 6, "#8593b0", 4);
    b(67, -70, 41, 23, 4, ink);
    b(72, -65, 19, 4, 1, accent);
    b(72, -57, 30, 4, 1, accent);
    d(103, -41, 3, ink);
    if (i === 4) {
      d(0, 0, 41, "#939fbc", 4);
      d(0, 0, 28, ink);
      d(0, 0, 20, "#ed4856");
      d(-4, -6, 8, "#ff9790");
    } else
      for (let k = 0; k < 3; k++) {
        let u = -133 + k * 29,
          v = -78 + (k % 2) * 10;
        if (i % 3 === 0) {
          b(u, v, 29, 40, 4, "#ad7458", 3);
          b(u + 4, v + 6, 20, 25, 2, "#784e4a");
          b(u + 8, v + 2, 12, 5, 1, accent);
        } else if (i % 3 === 1) {
          b(u, v, 23, 47, 10, accent, 4);
          b(u + 3, v + 5, 6, 33, 3, "#ffffff70");
          b(u - 2, v + 21, 27, 6, 2, ink);
        } else {
          d(u, v + 20, 16, ink);
          d(u, v + 20, 12, accent);
          d(u + 3, v + 19, 8, "#384768");
        }
      }
    detail(c, i, accent);
    c.restore();
  }
  return { map, can };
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
  ctx.globalAlpha = q.dead ? 0.53 : 1;
  box(x - 20, y - 5, 40, 12, 6, "#14173288");
  pilot(ctx, x, y - 22, 0.67, q, t);
  ctx.font = "16px Lilita";
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = ink;
  ctx.strokeText(q.name, x, y - 63);
  ctx.fillStyle = q.bad ? "#ff7f71" : q.id === me ? "#ffe292" : "#fff";
  ctx.fillText(q.name, x, y - 63);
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
function detail(c, i, accent) {
  let [b, d] = tools(c);
  const paint = c.createLinearGradient(0, -111, 0, 84);
  paint.addColorStop(0, accent + "44");
  paint.addColorStop(1, accent + "00");
  b(-155, -109, 310, 216, 8, paint);
  for (let x of [-1, 1]) {
    b(128 * x - 20, 55, 40, 27, 5, "#192741", 3);
    for (let j = 0; j < 5; j++)
      b(128 * x - 16 + 7 * j, 60, 4, 16, 1, j % 2 ? accent : "#506686");
  }
  if (i === 0) {
    for (let x of [-49, -25, 0, 25]) {
      b(x, -103, 11, 49, 4, "#16233e", 3);
      b(x + 2, -99, 5, 44, 2, accent);
    }
    d(-7, -60, 28, ink, 4);
    d(-7, -60, 21, "#be5453");
    d(-7, -60, 14, "#ffb747");
    d(-7, -60, 7, "#fff6c5");
  }
  if (i === 1 || i === 5) {
    b(-43, -102, 92, 51, 10, "#151e35", 4);
    b(-37, -97, 80, 40, 7, "#123944");
    if (i === 1) {
      for (let j = 0; j < 16; j++)
        d(-32 + j * 4.5, -77 + Math.sin(j * 0.55) * 11, 2, accent);
    } else {
      for (let j of [16, 10, 4]) {
        c.beginPath();
        c.arc(0, -77, j, 0, 7);
        c.strokeStyle = accent;
        c.lineWidth = 1;
        c.stroke();
      }
      d(8, -86, 3, "#fff");
    }
  }
  if (i === 2 || i === 8) {
    b(-43, -99, 86, 51, 9, "#879bb6", 4);
    b(-38, -94, 76, 41, 7, "#cee7e6");
    if (i === 8) {
      b(-5, -88, 10, 29, 1, "#de4456");
      b(-14, -79, 28, 10, 1, "#de4456");
    } else
      for (let x of [-23, 0, 23]) {
        b(x - 6, -87, 12, 29, 5, "#664369", 2);
        b(x - 4, -76, 8, 15, 4, accent);
      }
  }
  if (i === 3 || i === 6) {
    b(-44, -93, 90, 33, 6, ink);
    for (let j = 0; j < 9; j++)
      b(-39 + j * 9, -87, 7, j % 3 ? 19 : 12, 2, accent);
  }
  if (i === 7) {
    for (let x of [-32, 0, 32]) {
      b(x - 10, -73, 20, 18, 4, "#593943", 2);
      d(x, -81, 14, "#38826b", 3);
      d(x - 5, -88, 8, "#96e678");
    }
  }
}
function frame(ms) {
  let c = ctx,
    t = ms / 1000;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  space(t);
  if (["play", "lobby"].includes(view)) smooth(ms);
  else sprites.clear();
  if (view === "lobby") dock(t);
  if (view === "play") {
    if (layout?.map !== s.settings.map) layout = ship();
    let p = { ...player, ...sprites.get(me) },
      z = Math.max(0.58, Math.min(1.38, H / 540, W / 650));
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(z, z);
    c.translate(-p.x, -p.y);
    c.drawImage(layout.can, -750, -560);
    if (!p.dead) {
      let r = s.alarm === 3 && !p.bad ? 112 : 410 * s.settings.vision;
      c.save();
      c.beginPath();
      c.rect(-750, -560, 1500, 1120);
      for (let k = 0; k <= 160; k++) {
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
    for (let i of [...(p.bad ? [] : p.tasks), s.alarm])
      if (i != null) {
        let { x, y } = station(i);
        c.strokeStyle = i === s.alarm ? "#ff5151" : "#ffdc61";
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
