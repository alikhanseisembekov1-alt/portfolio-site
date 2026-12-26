/* Nature layer: branches, trees, grass and small birds, drawn in ink on one canvas over the page.
   Nothing is drawn on the front screen. Items are anchored to page elements; pen-drawn birds sit on branches and
   photo frames. The canvas ignores the pointer, so everything under it still works. */
(function () {
  'use strict';
  var home = document.getElementById('home'); if (!home) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, cv = document.createElement('canvas'), g = cv.getContext('2d'), TAU = Math.PI * 2;
  cv.id = 'nature'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  var INK = '#2f3b33', LEAF = ['#5f8a63', '#7ea06a', '#48745c', '#a9b36a', '#c9983f'], W = 0, H = 0, D = 1, t = 0, items = [], birds = [];
  var seed = 1; function rnd() { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; } function rr(a, b) { return a + (b - a) * rnd(); }

  /* ---- plants: grown once from a seed, then swayed while drawing ---- */
  function plant(kind, size, sd) {
    seed = sd; var P = { segs: [], leaves: [], perch: [] };
    function grow(x, y, a, len, w, depth, g0) {
      var n = 3, i, px = x, py = y, bend = rr(-0.28, 0.28), gl = 0.22;
      for (i = 0; i < n; i++) {
        a += bend / n + rr(-0.06, 0.06); var nx = px + Math.cos(a) * len / n, ny = py + Math.sin(a) * len / n, s0 = g0 + gl * i / n;
        P.segs.push([px, py, nx, ny, w * (1 - 0.22 * i / n), s0, s0 + gl / n]);
        if (depth <= 1) for (var q = 0; q < 2; q++) { var side = q ? 1 : -1; P.leaves.push([nx, ny, a + side * rr(0.5, 1.15), size * rr(0.034, 0.056), LEAF[rnd() < 0.09 ? 4 : rnd() * 4 | 0], s0 + 0.12, rr(0, TAU)]); }
        if (depth >= 1 && w > size * 0.006 && Math.abs(Math.sin(a)) < 0.75 && i === 1) P.perch.push([(px + nx) / 2, (py + ny) / 2 - w / 2, s0]);
        px = nx; py = ny;
      }
      if (depth <= 0) { P.leaves.push([px, py, a, size * 0.055, LEAF[rnd() * 4 | 0], g0 + gl, rr(0, TAU)]); return; }
      var kids = depth > 2 ? 3 : 2; for (i = 0; i < kids; i++) grow(px, py, a + (i - (kids - 1) / 2) * rr(0.55, 0.85) + rr(-0.12, 0.12), len * rr(0.66, 0.82), w * 0.62, depth - 1, g0 + gl * 0.8);
    }
    if (kind === 'tree') grow(0, 0, -Math.PI / 2, size * 0.3, size * 0.034, 4, 0);
    else { // a branch reaching in from the right edge
      var x = 0, y = 0, a = Math.PI + 0.22, n = 7, w = size * 0.02;
      for (var i = 0; i < n; i++) { var L = size / n, na = a + rr(-0.1, 0.16), nx = x + Math.cos(na) * L, ny = y + Math.sin(na) * L, s = i / n * 0.6; P.segs.push([x, y, nx, ny, w * (1 - i / n * 0.75), s, s + 0.6 / n]); if (i > 1 && i < n - 1) P.perch.push([(x + nx) / 2, (y + ny) / 2 - w * 0.3, s]); x = nx; y = ny;
        if (i > 0) { grow(x, y, na + (i % 2 ? 0.75 : -0.7), size * rr(0.13, 0.2), w * 0.42, i < 4 ? 1 : 0, s + 0.1); } }
      grow(x, y, a, size * 0.12, w * 0.3, 0, 0.62);
    }
    return P;
  }
  function sway(x, y, S) { var k = Math.min(1.6, Math.hypot(x, y) / S); return k * k * S * 0.012 * Math.sin(t * 0.9 + x * 0.004 + y * 0.003); }
  function leaf(x, y, a, s, c, op) {
    var ca = Math.cos(a), sa = Math.sin(a), X = x + ca * s * 2, Y = y + sa * s * 2, nx = -sa * s * 0.62, ny = ca * s * 0.62, mx = x + ca * s * 0.9, my = y + sa * s * 0.9;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx + nx, my + ny, X, Y); g.quadraticCurveTo(mx - nx, my - ny, x, y);
    g.globalAlpha = op * 0.55; g.fillStyle = c; g.fill(); g.globalAlpha = op * 0.8; g.lineWidth = 0.8; g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + ca * s * 1.6, y + sa * s * 1.6); g.stroke();
  }
  function drawPlant(it, oy) {
    var P = it.p, S = it.size, G = it.g * 1.5, i; g.strokeStyle = INK; g.lineCap = 'round'; g.globalAlpha = 1;
    for (i = 0; i < P.segs.length; i++) { var s = P.segs[i]; if (G < s[5]) continue; var f = Math.min(1, (G - s[5]) / (s[6] - s[5])), a = sway(s[0], s[1], S), b = sway(s[2], s[3], S); g.lineWidth = Math.max(0.8, s[4]); g.beginPath(); g.moveTo(it.x + s[0] + a, it.y + oy + s[1]); g.lineTo(it.x + s[0] + a + (s[2] + b - s[0] - a) * f, it.y + oy + s[1] + (s[3] - s[1]) * f); g.stroke(); }
    for (i = 0; i < P.leaves.length; i++) { var l = P.leaves[i], q = Math.min(1, (G - l[5]) * 4); if (q <= 0) continue; leaf(it.x + l[0] + sway(l[0], l[1], S), it.y + oy + l[1], l[2] + Math.sin(t * 1.3 + l[6]) * 0.09, l[3] * q, l[4], 1); }
    g.globalAlpha = 1;
  }
  function drawGrass(it, oy) {
    seed = 77; g.strokeStyle = '#48745c'; g.lineCap = 'round';
    for (var x = 0; x < it.w; x += 5) { var h = rr(6, 26) * it.g * (0.55 + 0.45 * Math.sin(x * 0.011 + 1)), l = rr(-7, 7) + Math.sin(t * 1.1 + x * 0.02) * 2.4, f = rnd(); g.globalAlpha = 0.45 + f * 0.4; g.lineWidth = 1 + f * 0.8; g.beginPath(); g.moveTo(it.x + x, it.y + oy); g.quadraticCurveTo(it.x + x, it.y + oy - h * 0.6, it.x + x + l, it.y + oy - h); g.stroke(); if (f > 0.965 && it.g > 0.8) { g.globalAlpha = 1; g.fillStyle = f > 0.983 ? '#b8456a' : '#c9983f'; g.beginPath(); g.arc(it.x + x + l, it.y + oy - h - 1, 3.2, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
  }

  /* ---- birds: plain pen drawings, sketched in line by line, then still. Each is a list of strokes in a 0..140 box;
     the first stroke is the outline and is filled with paper so nothing shows through. ---- */
  var DRAW = {
    song: { foot: [63, 96], p: ['M88 30C84 17 68 15 60 26C54 36 40 44 28 56L3 78L9 85L36 71C46 83 66 85 78 71C88 59 93 47 88 36Z', 'M88 29L102 33L88 36.5M89 32.8L98 33', 'M62 40C49 44 36 56 20 69C40 71 58 67 66 55C70 48 68 42 62 40Z',
      'M59 48C49 53 39 60 29 67M63 53C55 59 47 63 39 68M54 45C45 50 35 58 24 68', 'M60 44c-2 1-3 3-3 5M64 46c-3 1-4 3-4 5M55 49c-2 1-3 3-3 4', 'M29 63L7 80M33 67L9 83', 'M75 46l4 6M80 42l4 5M72 54l4 6M66 62l4 5M82 51l3 5M58 69l4 4M74 64l3 3M68 70l3 3M50 73l4 3', 'M62 27l4 6M66 22l4 5M58 33l3 5M71 20l3 4M54 39l3 4M76 19l2 3', 'M72 34C76 38 82 38 86 35', 'M60 81L58 95M68 79L67 95M51 96L65 96M58 95L54 99M61 96L76 96M67 95L64 99'], eye: [78.5, 28.5] },
    wren: { foot: [60, 96], p: ['M88 43C86 30 69 27 61 37C54 43 46 45 41 48L27 14L17 18L28 59C33 78 62 86 77 71C87 61 90 52 88 48Z', 'M88 42L103 39L89 47.5M90 44.5L99 41.5', 'M58 48C48 50 38 55 31 64C42 74 58 73 65 62C67 55 64 49 58 48Z', 'M57 54C50 56 43 60 37 66M61 59C54 62 48 66 43 70M53 51C46 53 39 57 33 63', 'M24 17L34 47M21 17L31 51M19 24l6-2M21 31l6-2M23 38l6-2M26 45l6-2', 'M74 56l4 5M80 53l4 5M70 64l4 5M63 71l4 4M78 63l3 4M54 74l4 3', 'M63 37l4 5M68 33l4 5M59 42l3 4M74 31l2 4', 'M68 41C74 37 80 38 85 42', 'M56 80L55 95M65 79L65 95M47 96L62 96M55 95L51 99M59 96L74 96M65 95L62 99'], eye: [78, 41] },
    swallow: { foot: [70, 50], fill: [2, 4], p: ['M12 53C20 44 34 42 48 46C70 50 90 58 108 72L139 88L112 81L126 102L98 78C76 74 50 68 34 61C26 59 19 57 12 53Z', 'M12 53L4 54L13 56', 'M46 46C54 25 76 7 114 1C98 18 88 36 78 55', 'M54 46C64 28 82 14 104 6M62 48C72 33 84 20 98 10M70 51C78 38 86 26 94 14', 'M40 62C44 80 60 98 90 108C80 93 74 80 71 69', 'M48 65C54 80 66 92 82 102M56 67C61 78 68 88 76 97M64 69C67 77 71 84 75 91', 'M26 47l4 5M34 45l4 6M43 46l4 6M84 60l5 4M94 65l5 4', 'M16 56C20 60 27 60 31 57', 'M104 73L128 84M102 77L118 94'], eye: [21, 51] }
  };
  Object.keys(DRAW).forEach(function (k) {
    var B = DRAW[k]; B.path = B.p.map(function (q) { return new Path2D(q); });
    var pr = document.createElementNS('http://www.w3.org/2000/svg', 'path'); B.len = B.p.map(function (q) { pr.setAttribute('d', q); return pr.getTotalLength(); });
  });
  function sketch(b, x, y) {
    var B = DRAW[b.kind], n = B.path.length, k = b.s / 100; g.save(); g.translate(x, y); g.scale(b.dir * k, k); if (b.rot) g.rotate(b.rot); g.translate(-B.foot[0], -B.foot[1]); g.strokeStyle = '#1f1b36'; g.lineCap = g.lineJoin = 'round';
    for (var i = 0; i < n; i++) { var f = Math.max(0, Math.min(1, b.g * (n * 0.6 + 1) - i * 0.6)); if (!f) break; if (i === 0) { g.globalAlpha = f; g.fillStyle = '#f5f1e7'; g.fill(B.path[0]); } if (B.fill && B.fill.indexOf(i) >= 0) { g.globalAlpha = f; g.fillStyle = '#f5f1e7'; g.fill(B.path[i]); } g.globalAlpha = i > 2 ? 0.8 : 1; g.lineWidth = (i === 0 ? 1.5 : i > 2 ? 0.85 : 1.2) / k; g.setLineDash(f < 1 ? [B.len[i] * f, 9999] : []); g.stroke(B.path[i]); }
    g.setLineDash([]); if (b.g > 0.6) { g.globalAlpha = 1; g.fillStyle = '#1f1b36'; g.beginPath(); g.arc(B.eye[0], B.eye[1], 2.7, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(B.eye[0] + 0.9, B.eye[1] - 0.9, 0.85, 0, TAU); g.fill(); }
    g.restore();
  }
  function addBird(spot, kind, s, dir, rot) { birds.push({ spot: spot, kind: kind, s: s, dir: dir || 1, rot: rot || 0, g: still ? 1 : 0 }); }

  /* ---- where things live (page coordinates) ---- */
  function box(e) { var r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY, w: r.width, h: r.height }; }
  function el(q) { return document.querySelector(q); }
  function place(it) { var b = box(it.el); it.at(it, b); }
  function build() {
    items = []; birds = []; seed = 11; var phone = W < 700;
    function add(kind, q, size, sd, at) { var e = el(q); if (!e) return null; var it = { kind: kind, el: e, size: size, p: kind === 'grass' ? null : plant(kind, size, sd), at: at, g: still ? 1 : 0, x: 0, y: 0, w: 0 }; items.push(it); place(it); return it; }
    function sit(it, k, kind, s, dir) { if (!it || !it.p.perch.length) return; var p = it.p.perch[k % it.p.perch.length]; addBird(function () { return it.g * 1.5 > p[2] + 0.4 ? [it.x + p[0] + sway(p[0], p[1], it.size), it.y + p[1]] : null; }, kind, s, dir); }
    function top(q, f, kind, s, dir) { var e = el(q); if (e) addBird(function () { var b = box(e); return b.w && getComputedStyle(e).display !== 'none' ? [b.l + b.w * f, b.t + 1] : null; }, kind, s, dir); }
    function sky(q, fx, dy, s, dir, rot) { var e = el(q); if (e) addBird(function () { var b = box(e); return [W * fx, b.t + dy]; }, 'swallow', s, dir, rot); }
    if (!phone) {
      var a = add('branch', '#fet', Math.min(420, W * 0.29), 5, function (i, b) { i.x = W + 8; i.y = b.b - b.h * 0.13; }); sit(a, 1, 'song', 62, -1);
      var c = add('branch', '#agent', Math.min(460, W * 0.32), 23, function (i, b) { i.x = W + 8; i.y = b.b - b.h * 0.12; }); sit(c, 2, 'wren', 58, 1);
    }
    var list = box(el('#timeline')), room = W - list.r; if (room > 190) add('tree', '#experience', Math.min(300, room * 0.72), 9, function (i, b) { i.x = W - room * 0.46; i.y = b.b; });
    var foot = '#about .foot', big = add('tree', foot, phone ? 230 : Math.min(520, W * 0.36), 41, function (i, b) { i.x = phone ? W * 0.68 : W * 0.76; i.y = b.b + (phone ? 270 : 60); }); sit(big, 1, 'song', phone ? 40 : 58, 1); if (!phone) sit(big, 3, 'wren', 50, -1);
    if (!phone) add('tree', foot, 210, 17, function (i, b) { i.x = W * 0.93; i.y = b.b + 60; });
    add('grass', foot, 1, 1, function (i, b) { i.x = 0; i.w = W; i.y = b.b + (phone ? 270 : 60); });
    top('#wires .photo', phone ? 0.85 : 0.7, 'song', 60, -1); top('#lenia .photo', phone ? 0.85 : 0.3, 'wren', 58, 1); top('#flow', phone ? 0.3 : 0.1, 'song', 60, 1); if (!phone) top('#flow', 0.155, 'wren', 54, -1);
    if (W >= 1300) { sky('#about', 0.9, 190, 118, 1, 0); sky('#about', 0.955, 330, 74, 1, 0.12); sky('#about', 0.87, 400, 56, 1, -0.1); }
  }
  function size() { W = document.documentElement.clientWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2); cv.width = W * D; cv.height = H * D; build(); }

  var last = 0, tick = 0;
  function frame(now) {
    if (!still) requestAnimationFrame(frame); var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (document.hidden) return; t += dt;
    var sy = scrollY, top0 = box(home).t - sy; if ((tick++ % 20) === 0) items.forEach(place);
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); if (top0 >= H) return;
    g.save(); g.beginPath(); g.rect(0, Math.max(0, top0), W, H); g.clip(); // never over the front screen
    items.forEach(function (it) {
      var hi = it.y - sy - (it.kind === 'grass' ? 40 : it.size * 1.35), lo = it.y - sy + it.size * 0.5; if (hi > H || lo < 0) return;
      if (it.y - sy - it.size * 0.35 < H) it.g = Math.min(1, it.g + dt / 2.6);
      if (it.kind === 'grass') drawGrass(it, -sy); else drawPlant(it, -sy);
    });
    birds.forEach(function (b) { var p = b.spot(); if (!p) return; var y = p[1] - sy; if (y < -120 || y > H + 120) return; if (y < H * 0.94 && b.g < 1) b.g = Math.min(1, b.g + dt / 1.8); sketch(b, p[0], y); });
    g.restore();
  }
  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (document.documentElement.clientWidth !== W) size(); else { H = innerHeight; cv.height = H * D; } if (still) frame(0); }, 120); });
  size(); requestAnimationFrame(frame); if (still) addEventListener('scroll', function () { requestAnimationFrame(frame); }, { passive: true });
  window.__nature = { birds: birds, time: function () { var a = performance.now(); for (var i = 0; i < 10; i++) { frame(last + 16); } return (performance.now() - a) / 10; } };
})();
