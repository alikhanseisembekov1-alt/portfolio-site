/* Nature layer: branches, trees, grass, falling leaves and small birds, drawn in ink on one canvas over the page.
   Nothing is drawn on the front screen. Items are anchored to page elements; birds perch on branches and photo
   frames and fly off when the cursor comes near. The canvas ignores the pointer, so everything under it still works. */
(function () {
  'use strict';
  var home = document.getElementById('home'); if (!home) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, cv = document.createElement('canvas'), g = cv.getContext('2d'), TAU = Math.PI * 2;
  cv.id = 'nature'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  var INK = '#2f3b33', LEAF = ['#5f8a63', '#7ea06a', '#48745c', '#a9b36a', '#c9983f'], W = 0, H = 0, D = 1, t = 0, items = [], birds = [], falls = [], mouse = { x: -999, y: -999 };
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
    g.globalAlpha = op * 0.78; g.fillStyle = c; g.fill(); g.globalAlpha = op * 0.8; g.lineWidth = 0.8; g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + ca * s * 1.6, y + sa * s * 1.6); g.stroke();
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

  /* ---- birds ---- */
  var COAT = [['#33506b', '#d08a4c'], ['#4b4470', '#d9b36a'], ['#2f6b66', '#c96a6a'], ['#5a4a3a', '#d7a45a']];
  function perched(b, x, y) {
    var s = b.s, c = COAT[b.c]; g.save(); g.translate(x, y - s * 0.62 + Math.abs(Math.sin(b.hop * Math.PI)) * -s * 0.35); g.scale(b.dir * s / 20, s / 20); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(-1, 7); g.lineTo(-1.5, 12.4); g.moveTo(2.5, 7); g.lineTo(2, 12.4); g.stroke();                       // legs
    g.fillStyle = c[0]; g.beginPath(); g.moveTo(-8, 1); g.lineTo(-22, 9); g.lineTo(-19, 11.5); g.lineTo(-6, 6); g.closePath(); g.fill(); g.stroke(); // tail
    g.fillStyle = c[1]; g.beginPath(); g.moveTo(-10, 2); g.bezierCurveTo(-8, 10, 7, 11, 10, 1); g.bezierCurveTo(12, -5, 9, -13, 3, -13); g.bezierCurveTo(-3, -13, -3, -7, -10, 2); g.fill(); g.stroke(); // breast and head
    g.fillStyle = c[0]; g.beginPath(); g.moveTo(-10, 2); g.bezierCurveTo(-3, -7, -3, -13, 3, -13); g.bezierCurveTo(7, -13, 9, -10, 9.5, -8); g.bezierCurveTo(5, -8, 3, -5, 3.5, -1); g.bezierCurveTo(1, 6, -7, 6, -10, 2); g.fill(); // cap and back
    g.beginPath(); g.moveTo(2, -3); g.bezierCurveTo(3, 4, -5, 7, -13, 6); g.bezierCurveTo(-9, 2, -6, -3, 2, -3); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-1, 0); g.lineTo(-8, 4.5); g.moveTo(1, 1.5); g.lineTo(-5, 5.3); g.stroke(); // wing
    g.fillStyle = '#e0a63a'; g.beginPath(); g.moveTo(9, -9.5); g.lineTo(14.5, -7.6); g.lineTo(9.2, -6.6); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(6, -9, 1.7, 0, TAU); g.fill(); g.fillStyle = '#1d1b2c'; g.beginPath(); g.arc(6.3, -9, 1.15, 0, TAU); g.fill(); g.restore();
  }
  function flying(x, y, s, a, flap, c, op) {
    g.save(); g.translate(x, y); g.globalAlpha = op; if (Math.cos(a) < 0) { g.scale(-1, 1); a = Math.PI - a; } g.rotate(a); g.scale(s / 20, s / 20); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 1;
    var f = Math.sin(flap), up = -17 * f - 3; function wing(o, k) { g.beginPath(); g.moveTo(5 + o, -2); g.quadraticCurveTo(3 + o, up * 0.72 * k, -7 + o, up * k); g.quadraticCurveTo(-5 + o, up * 0.35 * k, -5 + o, 0); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = COAT[c][0]; g.globalAlpha = op * 0.65; wing(3, 0.86); g.globalAlpha = op;
    g.beginPath(); g.moveTo(-8, -1); g.lineTo(-19, -4); g.lineTo(-15, 0); g.lineTo(-19, 3); g.lineTo(-7, 2.5); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = COAT[c][1]; g.beginPath(); g.moveTo(-10, 0); g.bezierCurveTo(-5, 6, 7, 6, 12, -1); g.bezierCurveTo(11, -6, 5, -6, 2, -4); g.bezierCurveTo(-3, -4, -7, -2, -10, 0); g.fill(); g.stroke();
    g.fillStyle = COAT[c][0]; g.beginPath(); g.moveTo(-10, 0); g.bezierCurveTo(-5, -4, 0, -5, 4, -5.2); g.bezierCurveTo(8, -5.4, 10.5, -4, 11.4, -2.4); g.bezierCurveTo(5, -2, -2, 0.5, -10, 0); g.fill();
    g.fillStyle = '#e0a63a'; g.beginPath(); g.moveTo(11.4, -2.6); g.lineTo(15.5, -1); g.lineTo(11.6, -0.2); g.fill(); wing(0, 1); g.restore();
  }
  function addBird(spot, c, s) { birds.push({ spot: spot, c: c, s: s, dir: rnd() < 0.5 ? -1 : 1, hop: 0, st: 0, x: 0, y: 0, vx: 0, vy: 0, wait: 0, turn: rr(1, 5), fl: rr(0, 6) }); }
  function stepBird(b, dt, sy) {
    var p = b.spot(); if (!p) { b.hide = true; return; } b.hide = false;
    if (b.st === 0) { // sitting
      b.x = p[0]; b.y = p[1]; if (b.hop > 0) b.hop = Math.max(0, b.hop - dt * 4); b.turn -= dt; if (b.turn < 0) { b.turn = 1.5 + Math.random() * 5; b.hop = 1; if (Math.random() < 0.6) b.dir *= -1; }
      var dx = b.x - mouse.x, dy = b.y - 14 - (mouse.y + sy); if (dx * dx + dy * dy < 75 * 75) { b.st = 1; b.dir = dx < 0 && b.x > W * 0.25 ? -1 : 1; b.vx = b.dir * (150 + Math.random() * 70); b.vy = -170 - Math.random() * 60; b.wait = 5 + Math.random() * 4; }
    } else if (b.st === 1) { // leaving
      b.fl += dt * 24; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += Math.sin(b.fl * 0.2) * 60 * dt; b.vx *= 1 + dt * 0.25; b.wait -= dt;
      if (b.wait < 0) { b.st = 2; b.x = p[0] + (Math.random() < 0.5 ? -1 : 1) * W * 0.7; b.y = p[1] - H * 0.55; }
    } else { // coming back
      b.fl += dt * 20; var ex = p[0] - b.x, ey = p[1] - 10 - b.y, d = Math.hypot(ex, ey), v = Math.min(260, 60 + d * 1.6); b.vx = ex / d * v; b.vy = ey / d * v + Math.sin(b.fl * 0.25) * 18; b.x += b.vx * dt; b.y += b.vy * dt; if (d < 7) { b.st = 0; b.hop = 0.8; b.dir = b.vx < 0 ? -1 : 1; b.turn = 3; }
    }
  }

  /* ---- where things live (page coordinates) ---- */
  function box(e) { var r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY, w: r.width, h: r.height }; }
  function el(q) { return document.querySelector(q); }
  function place(it) { var b = box(it.el); it.at(it, b); }
  function build() {
    items = []; birds = []; seed = 11; var phone = W < 700;
    function add(kind, q, size, sd, at) { var e = el(q); if (!e) return null; var it = { kind: kind, el: e, size: size, p: kind === 'grass' ? null : plant(kind, size, sd), at: at, g: still ? 1 : 0, x: 0, y: 0, w: 0 }; items.push(it); place(it); return it; }
    function sit(it, k, c, s) { if (!it || !it.p.perch.length) return; var p = it.p.perch[k % it.p.perch.length]; addBird(function () { return it.g * 1.5 > p[2] + 0.4 ? [it.x + p[0] + sway(p[0], p[1], it.size), it.y + p[1]] : null; }, c, s); }
    function top(q, f, c, s) { var e = el(q); if (e) addBird(function () { var b = box(e); return b.w && getComputedStyle(e).display !== 'none' ? [b.l + b.w * f, b.t] : null; }, c, s); }
    if (!phone) {
      var a = add('branch', '#fet', Math.min(420, W * 0.29), 5, function (i, b) { i.x = W + 8; i.y = b.b - b.h * 0.13; }); sit(a, 1, 0, 27); sit(a, 3, 1, 24);
      var c = add('branch', '#agent', Math.min(460, W * 0.32), 23, function (i, b) { i.x = W + 8; i.y = b.b - b.h * 0.12; }); sit(c, 2, 2, 27);
    }
    var list = box(el('#timeline')), room = W - list.r; if (room > 190) { var d = add('tree', '#experience', Math.min(300, room * 0.72), 9, function (i, b) { i.x = W - room * 0.46; i.y = b.b; }); sit(d, 2, 3, 23); }
    var foot = '#about .foot', big = add('tree', foot, phone ? 230 : Math.min(520, W * 0.36), 41, function (i, b) { i.x = phone ? W * 0.68 : W * 0.76; i.y = b.b + (phone ? 270 : 60); }); sit(big, 1, 0, phone ? 21 : 28); sit(big, 3, 2, phone ? 19 : 25); if (!phone) sit(big, 5, 1, 26);
    if (!phone) { var sm = add('tree', foot, 210, 17, function (i, b) { i.x = W * 0.93; i.y = b.b + 60; }); sit(sm, 1, 3, 20); }
    add('grass', foot, 1, 1, function (i, b) { i.x = 0; i.w = W; i.y = b.b + (phone ? 270 : 60); });
    top('#dbs .photo', phone ? 0.85 : 0.24, 3, 25); top('#wires .photo', phone ? 0.85 : 0.7, 1, 26); top('#lenia .photo', phone ? 0.85 : 0.3, 0, 26); top('#flow', phone ? 0.3 : 0.12, 2, 27); if (!phone) top('#flow', 0.155, 1, 24);
    falls = []; for (var i = 0; i < (still ? 0 : phone ? 4 : 9); i++) falls.push({ x: rr(W * 0.45, W), y: rr(-H, H), s: rr(5, 9), v: rr(16, 30), a: rr(0, TAU), c: LEAF[rnd() * 5 | 0], p: rr(0, TAU) });
  }
  function size() { W = document.documentElement.clientWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2); cv.width = W * D; cv.height = H * D; build(); }

  /* ---- a small flock crosses the 3D screens now and then ---- */
  var flock = { x: -200, y: 0, wait: 3, n: 7 };
  function drawFlock(dt) {
    if (flock.wait > 0) { flock.wait -= dt; if (flock.wait <= 0) { flock.x = -160; flock.y = H * (0.14 + Math.random() * 0.22); } return; }
    flock.x += dt * 95; for (var i = 0; i < flock.n; i++) { var r = Math.ceil(i / 2), sd = i % 2 ? 1 : -1; flying(flock.x - r * 40 - (i * 13) % 11, flock.y + sd * r * 21 + Math.sin(t * 1.4 + i) * 7 - flock.x * 0.05, 15 - (i % 3), -0.06 + Math.sin(t + i) * 0.06, t * 9 + i * 1.7, i % 4, 0.92); }
    if (flock.x > W + 260) flock.wait = 14 + Math.random() * 12;
  }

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
    var end = el('#experience'), three = top0 < H * 0.5 && box(end).t - sy > H * 0.7;
    if (!still && three) { drawFlock(dt); g.strokeStyle = INK; falls.forEach(function (f) { f.y += f.v * dt; f.x += Math.sin(t * 0.8 + f.p) * 16 * dt; f.a += Math.sin(t + f.p) * dt; if (f.y > (W < 700 ? H * 0.36 : H + 20)) { f.y = -20; f.x = W * (0.45 + Math.random() * 0.55); } leaf(f.x, f.y, f.a, f.s, f.c, 0.8); }); g.globalAlpha = 1; }
    birds.forEach(function (b) { if (!still) stepBird(b, dt, sy); else { var p = b.spot(); b.hide = !p; if (p) { b.x = p[0]; b.y = p[1]; } } if (b.hide || b.y - sy < -60 || b.y - sy > H + 60 || b.x < -60 || b.x > W + 60) return; if (b.st === 0) perched(b, b.x, b.y - sy); else flying(b.x, b.y - sy, b.s * 1.05, Math.atan2(b.vy, b.vx), b.fl, b.c, 1); });
    g.restore();
  }
  addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  addEventListener('pointerdown', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  var rz; addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { if (document.documentElement.clientWidth !== W) size(); else { H = innerHeight; cv.height = H * D; } if (still) frame(0); }, 120); });
  size(); requestAnimationFrame(frame); if (still) addEventListener('scroll', function () { requestAnimationFrame(frame); }, { passive: true });
  window.__nature = { flock: flock, birds: birds, time: function () { var a = performance.now(); for (var i = 0; i < 10; i++) { frame(last + 16); } return (performance.now() - a) / 10; } };
})();
