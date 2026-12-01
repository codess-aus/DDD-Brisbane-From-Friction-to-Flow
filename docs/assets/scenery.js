(() => {
  "use strict";
  const canvas = document.getElementById("world-canvas");
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) {
    console.error("Cinematic scenery requires Canvas 2D support.");
    document.getElementById("motion-button").disabled = true;
    document.getElementById("motion-button").title = "Animated scenery is unavailable in this browser.";
    return;
  }

  const W = 1600;
  const H = 1000;
  const scenes = window.FLOW_CHAPTERS.map((chapter) => chapter.scene);
  const locations = {
    city: ["THE BRISBANE RIVER", "Every journey begins with a little possibility."],
    surf: ["THE OPEN OCEAN", "Find the energy. Follow the current."],
    depths: ["BENEATH THE SURFACE", "Go deeper. Make the invisible visible."],
    river: ["THE LUMINOUS RIVER", "The banks make the flow possible."]
  };
  let seed = 113;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const stars = Array.from({ length: 420 }, () => ({ x: random() * W, y: random() * 650, size: .4 + random() * 1.8, phase: random() * 6.28 }));
  const glints = Array.from({ length: 650 }, () => ({ x: random() * W, depth: random(), length: random(), phase: random() * 6.28 }));
  const bubbles = Array.from({ length: 95 }, () => ({ x: 700 + random() * 850, y: random() * 1100, r: 1.5 + random() * 7, speed: 9 + random() * 22 }));
  const foam = Array.from({ length: 1200 }, () => ({ angle: -3.3 + random() * 5.5, offset: random(), size: .5 + random() * 3, phase: random() * 6.28 }));
  const cache = new Map();
  let scene = scenes[Number(document.getElementById("current-number").textContent) - 1] || "city";
  let previousScene;
  let transitionStart = 0;
  let lastFrame = 0;
  let frame = 0;
  let motionTime = 16;
  let lastTime;
  let width = 0;
  let height = 0;
  let ratio = 1;

  function layer() {
    const surface = document.createElement("canvas");
    surface.width = W;
    surface.height = H;
    return surface;
  }
  function linear(ctx, x0, y0, x1, y1, stops) {
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([at, color]) => gradient.addColorStop(at, color));
    return gradient;
  }
  function glow(ctx, x, y, radius, color) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "transparent");
    ctx.fillStyle = gradient;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function line(ctx, points, color, lineWidth = 1) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  function shape(ctx, points, color) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function noise(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const hash = (a, b) => {
      let n = Math.imul(a, 374761393) + Math.imul(b, 668265263);
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
    };
    const fx = x - ix, fy = y - iy;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy), b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }
  function turbulence(x, y) {
    return noise(x, y) * .55 + noise(x * 2.03, y * 2.03) * .28 + noise(x * 4.07, y * 4.07) * .17;
  }
  function nebula(ctx, sunset) {
    const texture = document.createElement("canvas");
    texture.width = 640; texture.height = 250;
    const tc = texture.getContext("2d");
    const pixels = tc.createImageData(640, 250);
    for (let y = 0; y < 250; y++) {
      for (let x = 0; x < 640; x++) {
        const cloud = turbulence(x * .027, y * .034);
        const band = Math.max(0, 1 - Math.abs(y - (60 + Math.sin(x * .009) * 55)) / 85);
        const strength = Math.max(0, cloud - .34) * band;
        const offset = (y * 640 + x) * 4;
        pixels.data[offset] = 100 + cloud * 150;
        pixels.data[offset + 1] = 55 + cloud * 100;
        pixels.data[offset + 2] = 180 + cloud * 75;
        pixels.data[offset + 3] = strength * (sunset ? 170 : 220);
      }
    }
    tc.putImageData(pixels, 0, 0);
    ctx.drawImage(texture, 0, 0, W, 570);
    for (let i = 0; i < 1800; i++) {
      const x = 500 + random() * 1100, y = random() * 400;
      const band = Math.abs(y - (135 + Math.sin(x * .0035) * 90));
      if (band > 80) continue;
      ctx.fillStyle = i % 4 ? "#d4cfff70" : "#ffa5ec9c";
      const size = .3 + random();
      ctx.fillRect(x, y, size, size);
    }
  }
  function sky(ctx, sunset = true) {
    ctx.fillStyle = linear(ctx, 0, 0, 0, 650, sunset
      ? [[0, "#02051f"], [.3, "#111454"], [.58, "#5b278c"], [.79, "#e967a7"], [.96, "#ffb78d"], [1, "#e06d9a"]]
      : [[0, "#01051d"], [.5, "#10134b"], [1, "#074d74"]]);
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 75; i++) {
      const x = 420 + random() * 1250;
      const y = 30 + random() * 420;
      glow(ctx, x, y, 35 + random() * 160, i % 3 ? "#7767ff18" : "#fc43c82c");
    }
    ctx.restore();
    nebula(ctx, sunset);
    for (const star of stars) {
      ctx.fillStyle = star.size > 1.6 ? "#f7baff" : "#c2dfff";
      ctx.globalAlpha = .25 + star.size * .26;
      ctx.fillRect(star.x, star.y * .65, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    if (sunset) {
      glow(ctx, 920, 500, 340, "#ff9c6aaa");
      glow(ctx, 920, 500, 160, "#ffc484b0");
      ctx.fillStyle = "#ffdab0";
      ctx.beginPath();
      ctx.arc(920, 520, 67, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function building(ctx, x, baseline, width, height, index) {
    const top = baseline - height;
    ctx.fillStyle = linear(ctx, x, top, x + width, baseline, [[0, "#121c56"], [.55, "#161c4b"], [1, "#11132f"]]);
    ctx.fillRect(x, top, width, height);
    ctx.fillStyle = "#050b2a";
    ctx.fillRect(x + width * .7, top, width * .3, height);
    const colors = ["#ffa7cd", "#67dfff", "#b4a1ff", "#ffcb99"];
    const color = colors[index % colors.length];
    ctx.fillStyle = color;
    ctx.globalAlpha = .8;
    ctx.fillRect(x, top, width, 1.5);
    ctx.fillRect(x + 2, top, 1, height);
    ctx.globalAlpha = 1;
    for (let row = top + 8; row < baseline - 3; row += 7) {
      for (let col = x + 5; col < x + width - 3; col += 6) {
        if (random() > .36) {
          ctx.globalAlpha = .2 + random() * .8;
          ctx.fillStyle = colors[Math.floor(random() * colors.length)];
          ctx.fillRect(col, row, 2.2, 2.8 + random() * 2);
        }
      }
    }
    ctx.globalAlpha = 1;
    if (height > 170) {
      line(ctx, [[x + width / 2, top], [x + width / 2, top - 26]], color, 1);
      glow(ctx, x + width / 2, top - 26, 10, "#ff60c9aa");
      ctx.fillStyle = "#ffb8ed";
      ctx.fillRect(x + width / 2 - 1, top - 27, 2, 2);
    }
  }
  function bridge(ctx) {
    const deck = 562;
    ctx.save();
    ctx.shadowColor = "#ff9ecb";
    ctx.shadowBlur = 12;
    line(ctx, [[430, deck], [1530, deck - 8]], "#ffb5ce", 3);
    const ridge = [[470, 555], [720, 429], [870, 492], [1020, 413], [1255, 550], [1530, 553]];
    line(ctx, ridge, "#ffbaae", 3);
    line(ctx, ridge.map(([x, y]) => [x, y + 13]), "#9e8bff", 1.5);
    ctx.shadowBlur = 0;
    for (let i = 1; i < ridge.length; i++) {
      const [x0, y0] = ridge[i - 1];
      const [x1, y1] = ridge[i];
      const count = Math.ceil((x1 - x0) / 25);
      for (let j = 0; j < count; j++) {
        const x = x0 + (x1 - x0) * j / count;
        const nextX = x0 + (x1 - x0) * (j + 1) / count;
        const y = y0 + (y1 - y0) * j / count;
        const nextY = y0 + (y1 - y0) * (j + 1) / count;
        line(ctx, [[x, deck], [x, y], [nextX, deck], [nextX, nextY]], "#f4a6c58a", 1.2);
      }
    }
    [720, 1020, 1255].forEach((x) => {
      shape(ctx, [[x - 11, 560], [x + 11, 560], [x + 17, 634], [x - 16, 634]], "#22274b");
      line(ctx, [[x - 10, 565], [x - 14, 630]], "#be75c9", 2);
    });
    for (let x = 475; x < 1510; x += 16) {
      ctx.fillStyle = "#ffe4b2";
      ctx.fillRect(x, deck - 3, 2, 2);
    }
    ctx.restore();
  }
  function traveler(ctx) {
    ctx.save();
    ctx.translate(1410, 750);
    ctx.scale(.95, .95);
    // The small foreground figure gives the landscape a human scale.
    line(ctx, [[-85, 180], [135, 125]], "#07112d", 9);
    line(ctx, [[-85, 131], [135, 84]], "#101632", 6);
    for (let x = -75; x < 145; x += 55) line(ctx, [[x, 130 - (x + 75) * .2], [x, 250]], "#0a1331", 6);
    ctx.fillStyle = "#080d28";
    ctx.beginPath();
    ctx.ellipse(6, 236, 70, 13, -.15, 0, Math.PI * 2);
    ctx.fill();
    shape(ctx, [[-20, 91], [4, 91], [-3, 226], [-23, 228], [-16, 160]], "#0b1331");
    shape(ctx, [[7, 91], [31, 87], [42, 221], [20, 224], [4, 151]], "#111634");
    line(ctx, [[-20, 225], [-3, 225]], "#6488dd", 4);
    line(ctx, [[20, 222], [42, 220]], "#ed8dd4", 3);
    shape(ctx, [[-24, -23], [17, -31], [42, 25], [35, 105], [-32, 113], [-39, 38]], "#111a3b");
    line(ctx, [[-23, -20], [-37, 39], [-49, 80]], "#3e65a0", 10);
    line(ctx, [[24, -19], [49, 21], [45, 70]], "#162a50", 13);
    line(ctx, [[-24, -18], [-37, 37]], "#75c9e8", 1.5);
    line(ctx, [[34, 30], [35, 99], [-29, 110]], "#7255b3", 2);
    ctx.fillStyle = "#e9a1b5";
    ctx.beginPath();
    ctx.ellipse(-4, -48, 23, 29, -.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5b174d";
    ctx.beginPath();
    ctx.moveTo(-26, -55);
    ctx.bezierCurveTo(-31, -103, 35, -98, 36, -52);
    ctx.bezierCurveTo(32, -2, 76, -19, 89, 11);
    ctx.bezierCurveTo(49, 0, 57, 48, 24, 35);
    ctx.bezierCurveTo(2, 15, 8, -20, -26, -55);
    ctx.fill();
    for (let i = 0; i < 26; i++) {
      const x = -24 + i * 2;
      ctx.beginPath();
      ctx.moveTo(x, -63 - Math.sin(i / 9) * 20);
      ctx.bezierCurveTo(x + 43, -30, x + 14, -5, x + 45 + Math.sin(i) * 15, 28);
      ctx.strokeStyle = i % 3 ? "#ce417e91" : "#ff93c2cc";
      ctx.lineWidth = .9;
      ctx.stroke();
    }
    ctx.strokeStyle = "#272852";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, -59, 28, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#122045";
    ctx.beginPath();
    ctx.ellipse(23, -48, 8, 15, -.15, 0, Math.PI * 2);
    ctx.fill();
    line(ctx, [[25, -57], [25, -39]], "#7ceaff", 2);
    ctx.restore();
  }
  function buildCity() {
    const background = layer();
    const ctx = background.getContext("2d");
    sky(ctx);
    shape(ctx, [[0, 590], [0, 534], [160, 516], [250, 545], [400, 520], [580, 565], [700, 540], [900, 590]], "#24214f");
    for (let i = 0; i < 57; i++) {
      const x = 530 + i * 20;
      building(ctx, x, 601, 12 + random() * 24, 25 + random() * 100, i);
    }
    for (let i = 0; i < 23; i++) {
      const x = 890 + i * 29;
      building(ctx, x, 596, 22 + random() * 26, 65 + random() * 245, i);
    }
    building(ctx, 1112, 590, 45, 315, 1);
    building(ctx, 1360, 590, 37, 254, 2);
    bridge(ctx);
    glow(ctx, 1110, 588, 180, "#ff81dd3c");
    ctx.fillStyle = "#132245";
    ctx.fillRect(0, 601, W, 14);
    for (let x = 500; x < W; x += 8) {
      ctx.fillStyle = x % 24 ? "#d7b6ff" : "#ffe3b5";
      ctx.globalAlpha = .5 + random() * .5;
      ctx.fillRect(x, 604, 2, 1.5);
    }
    ctx.globalAlpha = 1;
    const reflection = layer();
    const rc = reflection.getContext("2d");
    rc.scale(1, -.85);
    rc.drawImage(background, 0, -615);
    const foreground = layer();
    const fc = foreground.getContext("2d");
    shape(fc, [[1170, 1000], [1600, 810], [1600, 1000]], "#080f29");
    line(fc, [[1180, 999], [1600, 813]], "#a16ed183", 2);
    traveler(fc);
    return { background, reflection, foreground };
  }
  function buildSurf() {
    const background = layer();
    const ctx = background.getContext("2d");
    sky(ctx, false);
    glow(ctx, 1310, 230, 430, "#383cd37d");
    glow(ctx, 1250, 670, 300, "#006a9480");
    ctx.fillStyle = linear(ctx, 0, 600, 0, 1000, [[0, "#10264f"], [.5, "#062747"], [1, "#050f32"]]);
    ctx.fillRect(0, 640, W, 360);
    const water = document.createElement("canvas");
    water.width = 800; water.height = 500;
    const wc = water.getContext("2d");
    const pixels = wc.createImageData(800, 500);
    for (let y = 0; y < 500; y++) {
      for (let x = 260; x < 800; x++) {
        const dx = (x * 2 - 1340) / 560, dy = (y * 2 - 520) / 490;
        const radius = Math.hypot(dx, dy), angle = Math.atan2(dy, dx);
        const n = turbulence(x * .033, y * .033);
        const inner = .65 + Math.sin(angle * 3) * .025 + n * .07;
        const outer = 1.04 + (n - .5) * .12;
        if (radius < inner || radius > outer) continue;
        const depth = (radius - inner) / (outer - inner);
        const streak = Math.pow(Math.max(0, Math.sin(radius * 150 + angle * 9 + n * 16)), 9);
        const foamAmount = Math.max(0, (depth - .7) / .3) * Math.pow(n, .6);
        const light = streak * .25 + foamAmount * 1.1 + n * .25;
        const pink = Math.max(0, Math.sin(angle * 4 + n * 9)) * foamAmount;
        const offset = (y * 800 + x) * 4;
        pixels.data[offset] = Math.min(255, 7 + light * 175 + pink * 110);
        pixels.data[offset + 1] = Math.min(255, 70 + depth * 65 + light * 150 - pink * 60);
        pixels.data[offset + 2] = Math.min(255, 130 + light * 160);
        pixels.data[offset + 3] = Math.min(255, (radius - inner) * 4500, (outer - radius) * 6500);
      }
    }
    wc.putImageData(pixels, 0, 0);
    ctx.drawImage(water, 0, 0, W, H);
    for (let i = 0; i < 2800; i++) {
      const angle = -3.4 + random() * 5.6;
      const scale = .75 + random() * .32;
      const x = 1340 + Math.cos(angle) * 560 * scale;
      const y = 520 + Math.sin(angle) * 490 * scale;
      const tangent = angle + Math.PI / 2;
      const length = 2 + random() * 19;
      line(ctx, [[x, y], [x + Math.cos(tangent) * length, y + Math.sin(tangent) * length]],
        i % 6 ? "#90efff42" : "#efb0ff8c", .4 + random() * 1.5);
    }
    for (const particle of foam) {
      const r = .98 + particle.offset * .12;
      const x = 1340 + Math.cos(particle.angle) * 560 * r;
      const y = 520 + Math.sin(particle.angle) * 490 * r;
      ctx.fillStyle = particle.offset > .65 ? "#f9c2ffb0" : "#b4f9ffc0";
      ctx.fillRect(x, y, particle.size, particle.size);
    }
    glow(ctx, 1020, 200, 190, "#007bdb55");
    const foreground = layer();
    const fc = foreground.getContext("2d");
    fc.save();
    fc.translate(1180, 775);
    fc.rotate(-.16);
    fc.fillStyle = "#c2ebf5";
    fc.beginPath(); fc.ellipse(0, 40, 100, 7, 0, 0, Math.PI * 2); fc.fill();
    line(fc, [[-83, 42], [86, 42]], "#ff83f0", 2);
    fc.lineCap = "round";
    line(fc, [[-20, -15], [-47, 7], [-22, 31]], "#0a193b", 18);
    line(fc, [[-11, -16], [13, 10], [46, 28]], "#142b50", 15);
    line(fc, [[-9, -61], [-17, -16]], "#15264c", 30);
    line(fc, [[-17, -56], [-59, -35], [-92, -46]], "#163956", 11);
    line(fc, [[1, -56], [41, -38], [65, -60]], "#1a3b5f", 10);
    fc.fillStyle = "#ca87ad"; fc.beginPath(); fc.arc(-6, -84, 15, 0, Math.PI * 2); fc.fill();
    shape(fc, [[-20, -89], [-7, -107], [9, -97], [14, -76], [51, -64], [21, -64], [-2, -77]], "#a82b75");
    line(fc, [[-16, -100], [3, -102], [14, -81], [40, -70]], "#fc8cdd", 2);
    line(fc, [[-28, -63], [-31, -25]], "#62d9f6", 2);
    fc.restore();
    return { background, foreground };
  }
  function diver(ctx, x, y, scale, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.lineCap = "round";
    line(ctx, [[-21, 53], [-31, 100], [-50, 127]], "#152d51", 20);
    line(ctx, [[11, 57], [21, 98], [10, 140]], "#244260", 18);
    line(ctx, [[-49, 127], [-72, 131]], "#4b8da9", 9);
    line(ctx, [[10, 140], [35, 146]], "#7ca6bf", 8);
    ctx.fillStyle = "#112b48";
    ctx.fillRect(-47, -16, 25, 67);
    line(ctx, [[-46, -10], [-46, 40]], "#62c0d0", 3);
    ctx.fillStyle = "#214961";
    ctx.beginPath(); ctx.ellipse(-4, 24, 31, 49, 0, 0, Math.PI * 2); ctx.fill();
    line(ctx, [[-18, -8], [-15, 53]], "#7f8eab", 3);
    line(ctx, [[20, -1], [49, 18], [63, -13]], "#315675", 13);
    line(ctx, [[-26, 0], [-56, 32], [-69, 13]], "#25475f", 14);
    ctx.fillStyle = "#153f62";
    ctx.beginPath(); ctx.arc(0, -49, 39, 0, Math.PI * 2); ctx.fill();
    glow(ctx, 0, -49, 53, "#3ce9ff24");
    ctx.strokeStyle = "#8aefff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -49, 37, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = linear(ctx, -20, -75, 25, -30, [[0, "#38bde16b"], [.45, "#071831"], [1, "#c847c0ad"]]);
    ctx.beginPath(); ctx.ellipse(3, -49, 30, 32, -.3, 0, Math.PI * 2); ctx.fill();
    line(ctx, [[-23, -67], [-15, -76], [-2, -78]], "#e1fbff", 3);
    line(ctx, [[14, -28], [26, -37]], "#f7a2ef", 2);
    ctx.fillStyle = "#f6ba8c"; ctx.fillRect(-5, 6, 12, 8);
    ctx.restore();
  }
  function buildDepths() {
    const background = layer();
    const ctx = background.getContext("2d");
    ctx.fillStyle = linear(ctx, 0, 0, 1000, 1000, [[0, "#030723"], [.45, "#00334f"], [1, "#021127"]]);
    ctx.fillRect(0, 0, W, H);
    glow(ctx, 1280, 130, 700, "#07bad782");
    glow(ctx, 950, 10, 500, "#4059f06b");
    glow(ctx, 1450, 35, 300, "#ef59d852");
    for (let i = 0; i < 90; i++) {
      const x = 400 + random() * 1300;
      const y = 50 + random() * 100;
      ctx.beginPath();
      ctx.ellipse(x, y, 30 + random() * 100, 3 + random() * 9, -.12, 0, Math.PI * 2);
      ctx.strokeStyle = i % 3 ? "#8af8ff54" : "#ffa9f181"; ctx.lineWidth = .5 + random() * 2; ctx.stroke();
    }
    ctx.strokeStyle = "#6291be35"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(1430, 0); ctx.bezierCurveTo(1500, 300, 1270, 440, 1390, 650); ctx.stroke();
    diver(ctx, 1120, 535, 1.05, .43);
    diver(ctx, 1390, 420, .78, -.21);
    for (let i = 0; i < 32; i++) {
      const x = 1000 + random() * 600, y = 690 + random() * 150;
      shape(ctx, [[x, y], [x + 12, y - 3], [x + 20, y], [x + 12, y + 3]], "#2494a56b");
      shape(ctx, [[x + 19, y], [x + 25, y - 4], [x + 25, y + 4]], "#2494a56b");
    }
    for (let i = 0; i < 45; i++) {
      const x = random() * W;
      line(ctx, [[x, H], [x + Math.sin(i) * 20, 930], [x - 15, 890 + random() * 70]], "#071d32", 9 + random() * 10);
    }
    return { background };
  }
  function buildRiver() {
    const background = layer();
    const ctx = background.getContext("2d");
    sky(ctx, false);
    glow(ctx, 1220, 320, 340, "#ad48d653");
    const moon = ctx.createRadialGradient(1230, 228, 15, 1230, 228, 58);
    moon.addColorStop(0, "#f1d9ff"); moon.addColorStop(.8, "#c6c6ff"); moon.addColorStop(1, "#8c8fe7");
    ctx.fillStyle = moon; ctx.beginPath(); ctx.arc(1230, 228, 51, 0, Math.PI * 2); ctx.fill();
    shape(ctx, [[520, 630], [710, 365], [930, 565], [1130, 327], [1410, 564], [1600, 415], [1600, 1000], [0, 1000]], "#111735");
    shape(ctx, [[650, 710], [820, 502], [1010, 641], [1290, 481], [1600, 670], [1600, 1000]], "#0a2335");
    ctx.beginPath();
    ctx.moveTo(1220, 520);
    ctx.bezierCurveTo(1500, 670, 720, 660, 1090, 790);
    ctx.bezierCurveTo(1410, 900, 700, 850, 580, 1000);
    ctx.lineTo(1420, 1000);
    ctx.bezierCurveTo(1590, 800, 1180, 825, 1250, 760);
    ctx.bezierCurveTo(1000, 680, 1530, 650, 1220, 520);
    ctx.fillStyle = linear(ctx, 950, 500, 1200, 1000, [[0, "#7270db"], [.28, "#1c7d9d"], [.58, "#4364b7"], [.8, "#248da2"], [1, "#104969"]]);
    ctx.fill();
    for (let i = 0; i < 110; i++) {
      const x = 450 + random() * 1200, y = 600 + random() * 400;
      if (x > 830 && x < 1410) continue;
      ctx.fillStyle = i % 2 ? "#08243a" : "#0b1730";
      ctx.beginPath(); ctx.ellipse(x, y, 20 + random() * 70, 6 + random() * 20, -.2, 0, Math.PI * 2); ctx.fill();
      line(ctx, [[x - 12, y - 5], [x + 15, y - 8]], "#43b1c950", 1);
    }
    for (let i = 0; i < 22; i++) {
      const x = 450 + random() * 1150;
      const y = 420 + random() * 230;
      const h = 70 + random() * 190;
      ctx.fillStyle = "#060f27";
      ctx.fillRect(x - 4, y, 8, h);
      for (let j = 0; j < 5; j++) {
        const by = y + j * 25;
        shape(ctx, [[x, by - 60], [x - 27 - j * 5, by + 20], [x + 27 + j * 5, by + 20]], "#07162b");
        line(ctx, [[x, by - 59], [x + 14, by - 9]], "#55579c38", 1);
      }
    }
    glow(ctx, 1440, 650, 140, "#3ac6ef38");
    return { background };
  }
  function getScene(name) {
    if (!cache.has(name)) {
      seed = { city: 713, surf: 1209, depths: 902, river: 330 }[name];
      const builders = { city: buildCity, surf: buildSurf, depths: buildDepths, river: buildRiver };
      cache.set(name, builders[name]());
      if (cache.size > 2) {
        const stale = [...cache.keys()].find((key) => key !== scene && key !== previousScene);
        if (stale) cache.delete(stale);
      }
    }
    return cache.get(name);
  }
  function celestial(ctx, t, underwater = false) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(500, 40 + i * 47);
      ctx.bezierCurveTo(850, 330 + Math.sin(t * .16 + i) * 70, 1020, -140, 1640, 100 + i * 18);
      ctx.strokeStyle = i % 2 ? "#f874d854" : "#52dfff65";
      ctx.shadowColor = i % 2 ? "#f875ed" : "#18d8ff";
      ctx.shadowBlur = 10;
      ctx.stroke();
    }
    for (let i = 0; i < 38; i++) {
      const star = stars[i];
      const x = 550 + star.x * .66;
      const y = underwater ? 60 + star.y * .1 : star.y * .5;
      const alpha = .4 + Math.sin(t * .65 + star.phase) * .22;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 3 ? "#c2faff" : "#ffb4f4";
      ctx.shadowColor = i % 3 ? "#56e4ff" : "#fc5fe5";
      ctx.shadowBlur = 14;
      ctx.fillRect(x - 1, y - 4, 2, 8);
      ctx.fillRect(x - 4, y - 1, 8, 2);
    }
    ctx.restore();
  }
  function riverWater(ctx, data, t) {
    ctx.fillStyle = "#0b1740";
    ctx.fillRect(0, 615, W, 385);
    for (let y = 0; y < 385; y += 3) {
      const wave = Math.sin(y * .13 + t * 1.2) * (1 + y * .025) + Math.sin(y * .045 - t * .6) * y * .035;
      ctx.drawImage(data.reflection, 0, y, W, 3, wave, 615 + y, W, 3);
    }
    ctx.fillStyle = linear(ctx, 0, 615, 0, H, [[0, "#1022541a"], [.5, "#12184755"], [1, "#04132eaa"]]);
    ctx.fillRect(0, 615, W, 385);
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (const glint of glints) {
      const depth = glint.depth;
      const x = glint.x + Math.sin(t * .8 + glint.phase + depth * 20) * (3 + depth * 13);
      const y = 617 + depth * 380;
      const pink = x > 1200 || x < 800;
      ctx.globalAlpha = (.2 + Math.sin(t * 1.1 + glint.phase) * .12) * (.4 + depth);
      ctx.fillStyle = pink ? "#e777ff" : x > 900 && x < 1100 ? "#ffbd86" : "#57e4ff";
      ctx.fillRect(x, y, 2 + glint.length * (8 + depth * depth * 45), .7 + depth);
    }
    ctx.restore();
  }
  function surfWater(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 23; i++) {
      const scale = .72 + i * .017;
      ctx.beginPath();
      for (let j = 0; j <= 100; j++) {
        const a = -3.4 + j / 100 * 5.6;
        const ripple = Math.sin(a * 14 + i * .7 - t * 1.9) * 3;
        const x = 1340 + Math.cos(a) * (560 * scale + ripple);
        const y = 520 + Math.sin(a) * (490 * scale + ripple);
        j ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = i % 4 ? "#9defff42" : "#ff9dfc70";
      ctx.lineWidth = i % 4 ? .8 : 1.5;
      ctx.setLineDash([2 + i * .6, 90 + i * 4]);
      ctx.lineDashOffset = -t * (28 + i * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    for (const p of foam) {
      if (p.offset < .6) continue;
      const angle = p.angle + Math.sin(t * .6 + p.phase) * .035;
      const scale = .99 + p.offset * .1;
      const x = 1340 + Math.cos(angle) * 560 * scale;
      const y = 520 + Math.sin(angle) * 490 * scale;
      ctx.globalAlpha = .35 + Math.sin(t * 1.2 + p.phase) * .2;
      ctx.fillStyle = p.offset > .8 ? "#ffbbf5" : "#d3fcff";
      ctx.beginPath(); ctx.arc(x, y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 26; i++) {
      const y = 760 + i * 10;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) {
        const dy = Math.sin(x * .007 - t * .9 + i * .5) * (2 + i * .18);
        x ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy);
      }
      ctx.strokeStyle = i % 5 ? "#2388c648" : "#d880d377";
      ctx.lineWidth = i % 5 ? 1 : 2;
      ctx.stroke();
    }
    ctx.restore();
  }
  function underwater(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 9; i++) {
      const x = 920 + i * 64;
      const drift = Math.sin(t * .18 + i) * 45;
      const gradient = linear(ctx, x, 70, x - 180, 950, [[0, "#8bf1ff3d"], [.45, "#3de7ff13"], [1, "#2a99e000"]]);
      shape(ctx, [[x, 75], [x + 25, 75], [x - 50 + drift, 950], [x - 270 + drift, 950]], gradient);
    }
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      for (let x = 650; x < 1640; x += 12) {
        const y = 95 + i * 3 + Math.sin(x * .018 + t * .7 + i) * 7;
        x === 650 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = i % 3 ? "#8bf4ff50" : "#f7b0ff7a";
      ctx.lineWidth = .8;
      ctx.stroke();
    }
    for (const b of bubbles) {
      const y = 1050 - ((b.y + t * b.speed) % 1050);
      const x = b.x + Math.sin(y * .008 + t * .4) * 17;
      ctx.strokeStyle = "#86e6f67d"; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.arc(x, y, b.r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#e1fbffb3";
      ctx.beginPath(); ctx.arc(x - b.r * .3, y - b.r * .35, Math.max(.6, b.r * .18), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function forestWater(ctx, t) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 90; i++) {
      const depth = i / 90;
      const y = 565 + depth * 440;
      const bend = 1210 + Math.sin(depth * 8) * (15 + depth * 120);
      const spread = 8 + depth * 130;
      const drift = Math.sin(t * 1.4 + i * .9) * 14;
      line(ctx, [[bend - spread + drift, y], [bend + spread + drift, y + 1]], i % 3 ? "#4abddb58" : "#bba4ff8a", 1 + depth);
    }
    for (let i = 0; i < 45; i++) {
      const p = stars[i];
      const x = 720 + p.x * .56 + Math.sin(t * .3 + i) * 15;
      const y = 470 + p.y * .7 + Math.sin(t * .4 + i) * 10;
      glow(ctx, x, y, 9, i % 3 ? "#4afbd64d" : "#df7cff5e");
      ctx.fillStyle = i % 3 ? "#a3ffe8" : "#f8b4ff";
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    ctx.restore();
  }
  function paintScene(name, t, alpha = 1) {
    const data = getScene(name);
    context.save();
    context.globalAlpha = alpha;
    context.drawImage(data.background, 0, 0);
    if (name === "city") riverWater(context, data, t);
    if (name === "surf") surfWater(context, t);
    if (name === "depths") underwater(context, t);
    if (name === "river") forestWater(context, t);
    if (name !== "depths") celestial(context, t);
    if (data.foreground) context.drawImage(data.foreground, 0, 0);
    context.restore();
  }
  function draw() {
    const scale = Math.max(width / W, height / H);
    const x = (width - W * scale) * (width < 760 ? .72 : .5);
    context.setTransform(ratio * scale, 0, 0, ratio * scale, x * ratio, (height - H * scale) * .5 * ratio);
    if (previousScene) {
      paintScene(previousScene, motionTime);
      paintScene(scene, motionTime, Math.min(1, (motionTime - transitionStart) / 1.8));
      if (motionTime - transitionStart >= 1.8) previousScene = undefined;
    } else paintScene(scene, motionTime);
  }
  function isMoving() {
    return document.documentElement.dataset.motion !== "paused" && !document.hidden;
  }
  function animate(now) {
    if (!isMoving()) { frame = 0; lastTime = undefined; return; }
    if (now - lastFrame >= 1000 / 30) {
      if (lastTime !== undefined) motionTime += Math.min(.1, (now - lastTime) / 1000);
      lastTime = now;
      lastFrame = now;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function synchronizeMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = undefined;
    canvas.dataset.motion = isMoving() ? "flowing" : "paused";
    if (!isMoving()) previousScene = undefined;
    draw();
    if (isMoving()) frame = requestAnimationFrame(animate);
  }
  function resize() {
    width = innerWidth;
    height = innerHeight;
    ratio = Math.min(devicePixelRatio || 1, 1.5, 2200 / width);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    draw();
  }
  function setScene(index) {
    const next = scenes[index] || "city";
    if (next !== scene) {
      previousScene = isMoving() ? scene : undefined;
      scene = next;
      transitionStart = motionTime;
    }
    canvas.dataset.scene = scene;
    document.getElementById("scene-name").textContent = locations[scene][0];
    document.getElementById("scene-caption").textContent = locations[scene][1];
    draw();
  }
  window.addEventListener("flow:chapter", (event) => setScene(event.detail.index));
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", synchronizeMotion);
  new MutationObserver(synchronizeMotion).observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  resize();
  setScene(Number(document.getElementById("current-number").textContent) - 1);
  synchronizeMotion();
})();
