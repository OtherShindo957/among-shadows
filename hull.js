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
function paintDeck(map,rooms,coords,can) {
  const pos=i=>coords[i],floor=(x,y)=>coords.some(r=>Math.abs(r.x-x)===240&&r.y===y&&coords.some(o=>o.x===2*x-r.x&&o.y===y)||Math.abs(r.y-y)===180&&r.x===x&&coords.some(o=>o.y===2*y-r.y&&o.x===x))
  can.width = 2400;
  can.height = 1800;
  let c = can.getContext("2d"),
    [b, d] = tools(c);
  c.translate(1200, 900);
  for (let j of [24, 16, 5, 0]) {
    let col =
      ["#414d69", "", "", "", "", "#24324c"][j] || (j === 16 ? "#788aaa" : ink);
    for (let i = 0; i < rooms.length; i++) {
      let { x, y } = pos(i);
      b(x - 158 - j, y - 112 - j, 316 + 2 * j, 224 + 2 * j, 6 + j, col);
      if (floor(x + 240, y, map))
        b(x, y - 46 - j, 480, 92 + 2 * j, 0, col);
      if (floor(x, y + 180, map))
        b(x - 49 - j, y, 98 + 2 * j, 360, 0, col);
    }
  }
  for (let i = 0; i < rooms.length; i++) {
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
      ][i%9];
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
          (map==="Firefly"?["#456970","#40636c"]:map==="Drifter"?["#69545b","#604f59"]:["#50617e","#4b5874"])[Math.abs((a+k)%2)],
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
    for(let side of [-1,1]){
      b(side*103-51,-95,102,10,3,"#0c152966")
      b(side*103-51,109,102,12,3,"#161e38",2)
      b(side*103-45,112,90,3,1,accent)
    }
    c.restore();
  }
  return { map, can };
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
