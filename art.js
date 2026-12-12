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
  if (view === "play") return;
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
    c.restore();
  }
  return { map, can };
}
function frame(ms) {
  let c = ctx,
    t = ms / 1000;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  space(t);
  if (view === "play") {
    if (layout?.map !== s.settings.map) layout = ship();
    let p = player,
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
      c.globalAlpha = q.dead ? 0.53 : 1;
      box(q.x - 20, q.y - 5, 40, 12, 6, "#14173288");
      pilot(c, q.x, q.y - 22, 0.67, q, t);
      c.font = "16px Lilita";
      c.textAlign = "center";
      c.lineWidth = 4;
      c.strokeStyle = ink;
      c.strokeText(q.name, q.x, q.y - 63);
      c.fillStyle = q.bad ? "#ff7f71" : "white";
      c.fillText(q.name, q.x, q.y - 63);
      c.globalAlpha = 1;
    }
    c.restore();
    if (Date.now() - flash < 1650) {
      box(0, 0, W, H, 0, "#af123892");
      pilot(c, W / 2, H / 2, 2, p, t, (Date.now() - flash) / 300);
      c.fillStyle = "white";
      c.font = "32px Lilita";
      c.fillText("Eliminated", W / 2, H * 0.75);
    }
  }
  if (view === "verdict" && s.ejected != null) {
    let q = s.players.find((q) => q.id === s.ejected);
    if (q)
      pilot(c, (W * (Date.now() - anim)) / 4000, H * 0.15, 1.45, q, t, t * 3);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
