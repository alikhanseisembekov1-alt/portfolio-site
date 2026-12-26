/* Moving pictures: five live drawings. Each plate registers {resize, step, draw}; one loop runs only
   the plates on screen. With reduced motion, plates are worked forward a little and then held still. */
(function () {
  'use strict';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, paused = still, plates = [], SITE = document.documentElement.dataset.site || ''; // SITE is set only on previews, where the main page has another address
  var pauseBtn = document.getElementById('pause');
  function $(id) { return document.getElementById(id); }
  function on(id, ev, fn) { var e = $(id); if (e) e[ev] = fn; }
  function label() { if (!pauseBtn) return; pauseBtn.textContent = paused ? 'Play motion' : 'Pause motion'; pauseBtn.setAttribute('aria-pressed', String(paused)); }
  label();
  if (pauseBtn) pauseBtn.onclick = function () { paused = !paused; label(); };

  function plate(id, p) {
    if (!$(id)) return p; // the main site shows only the first plate
    var canvas = $(id).querySelector('canvas');
    p.c = canvas; p.seen = false; p.m = { x: 0, y: 0, vx: 0, vy: 0, on: false, down: false };
    function fit() {
      var r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, p.maxDpr || 2);
      if (!r.width || (p.w === r.width && p.h === r.height)) return;
      p.w = r.width; p.h = r.height; p.d = d; canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d);
      p.resize(); if (paused) p.hold();
    }
    p.hold = function () { for (var i = 0; i < (p.warm || 1); i++) p.step(1 / 60); p.draw(); };
    p.fit = fit;
    function at(e) {
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (p.m.on) { p.m.vx = x - p.m.x; p.m.vy = y - p.m.y; }
      p.m.x = x; p.m.y = y; p.m.on = true;
      if (p.move) p.move(); if (paused && p.poke) p.draw();
    }
    canvas.addEventListener('pointermove', at);
    canvas.addEventListener('pointerdown', function (e) { p.m.down = true; at(e); if (p.press) { p.press(); if (paused) p.draw(); } });
    addEventListener('pointerup', function () { p.m.down = false; });
    canvas.addEventListener('pointerleave', function () { p.m.on = false; });
    new IntersectionObserver(function (es) { p.seen = es[es.length - 1].isIntersecting; }, { rootMargin: '80px' }).observe(canvas);
    new ResizeObserver(fit).observe(canvas);
    plates.push(p); fit(); return p;
  }
  var last = 0;
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    if (!paused) plates.forEach(function (p) { if (p.seen && p.w) { p.step(dt); p.draw(); } });
    requestAnimationFrame(frame);
  }

  /* ---------- 1. Paintings as flow ----------
     The structure tensor of a picture gives, at each point, the direction its strokes run in.
     Particles follow that direction carrying the colour underneath, so the picture draws itself. */
  var PICS = {
    starry: { src: 'assets/art/starry-night.jpg', alt: 'The Starry Night by Vincent van Gogh', y: 0.3, gain: 1.4, about: 'Vincent van Gogh, 1889. The lines follow the direction of his brushstrokes, measured from the picture itself.' },
    wave: { src: 'assets/art/great-wave.jpg', alt: 'The Great Wave by Katsushika Hokusai', y: 0.5, gain: 1.05, about: 'Katsushika Hokusai, about 1831. The same method finds the ribs of the wave and lets them run.' },
    me: { src: 'assets/art/portrait.jpg', alt: 'Drawn portrait of Alikhan Seisembekov in dark glasses and a black turtleneck', y: 0.12, gain: 1.4, fine: true, base: 0.42, about: 'A portrait of me. The lines follow the hair, the folds of the sweater and the edges of the glasses.' },
    wires: { src: 'assets/art/nanowires.jpg', alt: 'Electron micrograph of metal nanowires', y: 0.4, tint: true, link: '/#file-wires', about: 'Metal nanowires from my own project, seen in an electron microscope. Same method, no painter: the lines run along each wire.' }
  };
  var img = $('flow-img'), GW = 420, F = null;
  function blur(a, w, h, r) {
    var b = new Float32Array(a.length), x, y, s, i, n = 2 * r + 1;
    for (y = 0; y < h; y++) { s = 0; for (i = -r; i <= r; i++) s += a[y * w + Math.max(0, Math.min(w - 1, i))];
      for (x = 0; x < w; x++) { b[y * w + x] = s / n; s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
    for (x = 0; x < w; x++) { s = 0; for (i = -r; i <= r; i++) s += b[Math.max(0, Math.min(h - 1, i)) * w + x];
      for (y = 0; y < h; y++) { a[y * w + x] = s / n; s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } }
  }
  function field(pic, w, h) {
    var gw = pic.fine ? 640 : GW, gh = Math.max(40, Math.round(gw * h / w)), k = document.createElement('canvas'), g = k.getContext('2d', { willReadFrequently: true });
    k.width = gw; k.height = gh;
    var s = Math.max(gw / img.naturalWidth, gh / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    g.drawImage(img, (gw - iw) / 2, (gh - ih) * pic.y, iw, ih);
    var d = g.getImageData(0, 0, gw, gh).data, n = gw * gh, L = new Float32Array(n), i, x, y;
    for (i = 0; i < n; i++) L[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
    var sm = L.slice(); blur(sm, gw, gh, 1);
    var A = new Float32Array(n), B = new Float32Array(n), T = new Float32Array(n);
    for (y = 1; y < gh - 1; y++) for (x = 1; x < gw - 1; x++) {
      i = y * gw + x; var gx = sm[i + 1] - sm[i - 1], gy = sm[i + gw] - sm[i - gw];
      A[i] = gx * gx - gy * gy; B[i] = 2 * gx * gy; T[i] = gx * gx + gy * gy;
    }
    [A, B, T].forEach(function (q) { blur(q, gw, gh, pic.fine ? 2 : 3); blur(q, gw, gh, 3); });
    var U = new Float32Array(n), V = new Float32Array(n), C = new Array(n);
    for (i = 0; i < n; i++) {
      x = i % gw; y = i / gw | 0;
      var a = 0.5 * Math.atan2(B[i], A[i]) + Math.PI / 2, coh = Math.min(1, Math.hypot(A[i], B[i]) / (T[i] + 30));
      var calm = Math.sin(x * 0.021 + 1) * 0.6 + Math.sin(y * 0.034 + x * 0.008) * 0.7, w2 = Math.min(1, coh * 2.2);
      var c2 = Math.cos(2 * a) * w2 + Math.cos(2 * calm) * (1 - w2), s2 = Math.sin(2 * a) * w2 + Math.sin(2 * calm) * (1 - w2);
      a = 0.5 * Math.atan2(s2, c2); U[i] = Math.cos(a); V[i] = Math.sin(a);
      var r = d[i * 4], gg = d[i * 4 + 1], bb = d[i * 4 + 2];
      if (pic.tint) { var v = Math.max(0, Math.min(1, (L[i] - 100) / 105)); v = v * v * (3 - 2 * v); r = 44 + v * 211; gg = 38 + v * 160; bb = 104 - v * 20; }
      else { r = r * pic.gain + 10; gg = gg * pic.gain + 10; bb = bb * pic.gain + 14; }
      C[i] = 'rgb(' + (Math.min(255, r) >> 3 << 3) + ',' + (Math.min(255, gg) >> 3 << 3) + ',' + (Math.min(255, bb) >> 3 << 3) + ')';
    }
    return { gw: gw, gh: gh, U: U, V: V, C: C };
  }
  var flow = {
    pic: PICS.starry, warm: 90, maxDpr: 1.5, P: null,
    resize: function () {
      this.g = this.c.getContext('2d'); this.g.scale(this.d, this.d); this.g.lineCap = 'round';
      this.N = Math.round(Math.min(7500, Math.max(1800, this.w * this.h / 110))); this.N0 = this.N; this.slow = 0;
      this.build();
    },
    build: function () {
      F = img.complete && img.naturalWidth && this.w ? field(this.pic, this.w, this.h) : null;
      if (!F) return;
      img.style.objectPosition = '50% ' + this.pic.y * 100 + '%';
      this.g.clearRect(0, 0, this.w, this.h); this.N = Math.round(this.N0 * (this.pic.fine ? 1.5 : 1)); this.P = new Float32Array(this.N * 5);
      for (var i = 0; i < this.N; i++) { this.spawn(i); this.P[i * 5 + 4] *= Math.random(); }
    },
    spawn: function (i) {
      var P = this.P, o = i * 5, x = Math.random() * this.w, y = Math.random() * this.h, a = Math.random() < 0.5 ? -1 : 1;
      var k = Math.min(F.gh - 1, y / this.h * F.gh | 0) * F.gw + Math.min(F.gw - 1, x / this.w * F.gw | 0);
      P[o] = x; P[o + 1] = y; P[o + 2] = F.U[k] * a; P[o + 3] = F.V[k] * a; P[o + 4] = 40 + Math.random() * 90;
    },
    step: function () {
      if (!F || !this.P) return;
      var t0 = performance.now(), thin = this.pic.fine ? 0.62 : 1, g = this.g, P = this.P, w = this.w, h = this.h, m = this.m, R = 130, sp = 1.25;
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.018)'; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
      for (var i = 0; i < this.N; i++) {
        var o = i * 5, x = P[o], y = P[o + 1], k = Math.min(F.gh - 1, y / h * F.gh | 0) * F.gw + Math.min(F.gw - 1, x / w * F.gw | 0);
        var u = F.U[k], v = F.V[k], s = u * P[o + 2] + v * P[o + 3] < 0 ? -1 : 1; u *= s; v *= s;
        if (m.on) { var dx = x - m.x, dy = y - m.y, r2 = dx * dx + dy * dy; if (r2 < R * R) { var r = Math.sqrt(r2) + 1, f = (1 - r / R) * 2.6; u += -dy / r * f; v += dx / r * f; } }
        u = P[o + 2] * 0.55 + u * 0.45; v = P[o + 3] * 0.55 + v * 0.45;
        var nx = x + u * sp, ny = y + v * sp; P[o + 2] = u; P[o + 3] = v;
        g.strokeStyle = F.C[k]; g.lineWidth = (i % 7 === 0 ? 2.6 : i % 3 === 0 ? 1.6 : 1) * thin; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke();
        P[o] = nx; P[o + 1] = ny;
        if (--P[o + 4] < 0 || nx < 0 || ny < 0 || nx >= w || ny >= h) this.spawn(i);
      }
      // drop lines on machines that can't keep up
      this.slow = this.slow * 0.95 + (performance.now() - t0) * 0.05; if (this.slow > 11 && this.N > 1500) { this.N = this.N * 0.9 | 0; this.slow = 7; }
    },
    draw: function () {}
  };
  plate('flow', flow);
  if (img.dataset.srcLate) new IntersectionObserver(function (es, ob) { if (es[es.length - 1].isIntersecting) { img.src = img.dataset.srcLate; ob.disconnect(); } }, { rootMargin: '600px' }).observe($('flow'));
  function about() { var e = $('flow-about'); e.textContent = flow.pic.about + ' '; if (flow.pic.link) { var a = document.createElement('a'); a.href = SITE + flow.pic.link; a.textContent = 'See the project'; e.appendChild(a); } }
  img.addEventListener('load', function () { flow.build(); if (paused) flow.hold(); });
  if ($('flow-about')) about();
  document.querySelectorAll('[data-src]').forEach(function (b) {
    b.onclick = function () {
      document.querySelectorAll('[data-src]').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      flow.pic = PICS[b.dataset.src]; F = null; img.alt = flow.pic.alt; img.src = flow.pic.src; about(); mixIt();
    };
  });
  // a face needs a trace of the picture under the lines (base); paintings don't
  function mixIt() { if (!$('mix')) return; var v = $('mix').value / 100; img.style.opacity = Math.max(v, flow.pic.base || 0); flow.c.style.opacity = 1 - v * v; }
  on('mix', 'oninput', mixIt);

  /* ---------- contour lines (marching squares) shared by plates 2 and 5 ---------- */
  function contour(g, A, w, h, sx, sy, lv) {
    for (var y = 0; y < h - 1; y++) for (var x = 0; x < w - 1; x++) {
      var i = y * w + x, a = A[i], b = A[i + 1], c = A[i + w + 1], d = A[i + w];
      var k = (a > lv ? 1 : 0) | (b > lv ? 2 : 0) | (c > lv ? 4 : 0) | (d > lv ? 8 : 0);
      if (k === 0 || k === 15) continue;
      var T = [x + (lv - a) / (b - a), y], R = [x + 1, y + (lv - b) / (c - b)], B = [x + (lv - d) / (c - d), y + 1], L = [x, y + (lv - a) / (d - a)], s;
      if (k === 1 || k === 14) s = [L, T]; else if (k === 2 || k === 13) s = [T, R]; else if (k === 4 || k === 11) s = [R, B]; else if (k === 8 || k === 7) s = [B, L];
      else if (k === 3 || k === 12) s = [L, R]; else if (k === 6 || k === 9) s = [T, B]; else if (k === 5) s = [L, T, R, B]; else s = [T, R, B, L];
      for (var j = 0; j < s.length; j += 2) { g.moveTo(s[j][0] * sx, s[j][1] * sy); g.lineTo(s[j + 1][0] * sx, s[j + 1][1] * sy); }
    }
  }

  /* ---------- 2. Potential around a wire ---------- */
  var wire = {
    t: 0, sign: 1, poke: true,
    resize: function () {
      this.g = this.c.getContext('2d'); this.g.scale(this.d, this.d);
      this.gw = Math.max(70, Math.round(this.w / 9)); this.gh = Math.max(40, Math.round(this.h / 9)); this.A = new Float32Array(this.gw * this.gh);
      this.hx = this.w * 0.64; this.hy = this.h * 0.3;
    },
    ends: function () { var w = this.w, h = this.h; return [w * 0.2, h * 0.8, w * 0.8, h * 0.24]; },
    step: function (dt) {
      this.t += dt; var tx = this.w * (0.5 + 0.3 * Math.sin(this.t * 0.31)), ty = this.h * (0.5 + 0.3 * Math.cos(this.t * 0.43));
      if (this.m.on) { tx = this.m.x; ty = this.m.y; }
      var k = this.m.on ? 0.25 : 0.02; this.hx += (tx - this.hx) * k; this.hy += (ty - this.hy) * k;
    },
    charges: function () {
      var w = this.w, h = this.h, t = this.t, q = [[this.hx, this.hy, 1.5 * this.sign]];
      [[0.16, 0.25, 0.8], [0.42, 0.16, -0.7], [0.86, 0.66, 0.9], [0.6, 0.84, -0.8], [0.34, 0.92, 0.6]].forEach(function (c, i) {
        q.push([w * (c[0] + 0.03 * Math.sin(t * 0.4 + i * 2)), h * (c[1] + 0.05 * Math.cos(t * 0.33 + i * 1.7)), c[2]]);
      });
      return q;
    },
    draw: function () {
      if (this.m.on && paused) { this.hx = this.m.x; this.hy = this.m.y; }
      var g = this.g, w = this.w, h = this.h, gw = this.gw, gh = this.gh, A = this.A, E = this.ends(), Q = this.charges(), S = Math.min(w, h) , sx = w / (gw - 1), sy = h / (gh - 1);
      var ex = E[2] - E[0], ey = E[3] - E[1], len2 = ex * ex + ey * ey, rad = S * 0.035;
      for (var y = 0; y < gh; y++) for (var x = 0; x < gw; x++) {
        var X = x * sx, Y = y * sy, f = Math.max(0, Math.min(1, ((X - E[0]) * ex + (Y - E[1]) * ey) / len2)), dx = X - E[0] - f * ex, dy = Y - E[1] - f * ey;
        var p = -Math.log(Math.max(rad, Math.hypot(dx, dy)) / S) * 0.62;
        for (var i = 0; i < Q.length; i++) p += Q[i][2] * 0.17 * S / (Math.hypot(X - Q[i][0], Y - Q[i][1]) + S * 0.055);
        A[y * gw + x] = p;
      }
      g.fillStyle = '#efeaff'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#d9d0fb'; g.lineWidth = 1; g.beginPath(); for (i = 0.5; i < w; i += 40) { g.moveTo(i, 0); g.lineTo(i, h); } for (i = 0.5; i < h; i += 40) { g.moveTo(0, i); g.lineTo(w, i); } g.stroke();
      for (var n = -18; n <= 34; n++) { var lv = n * 0.1 + 0.0137; g.beginPath(); contour(g, A, gw, gh, sx, sy, lv); g.strokeStyle = n % 5 === 0 ? '#4a2fa3' : '#9a86e6'; g.lineWidth = n % 5 === 0 ? 1.8 : 1; g.stroke(); }
      // the wire: a faceted rod
      var L = Math.sqrt(len2), ux = ex / L, uy = ey / L, px = -uy * rad, py = ux * rad;
      function band(a, b, c) { g.fillStyle = c; g.beginPath(); g.moveTo(E[0] + px * a, E[1] + py * a); g.lineTo(E[2] + px * a, E[3] + py * a); g.lineTo(E[2] + px * b, E[3] + py * b); g.lineTo(E[0] + px * b, E[1] + py * b); g.fill(); }
      band(-1, -0.45, '#f7cf6b'); band(-0.45, 0.45, '#e9a92f'); band(0.45, 1, '#b8761a');
      g.strokeStyle = '#2b1868'; g.lineWidth = 1.6; g.beginPath();
      [-1, -0.45, 0.45, 1].forEach(function (a) { g.moveTo(E[0] + px * a, E[1] + py * a); g.lineTo(E[2] + px * a, E[3] + py * a); });
      g.moveTo(E[0] - px, E[1] - py); g.lineTo(E[0] + px, E[1] + py); g.moveTo(E[2] - px, E[3] - py); g.lineTo(E[2] + px, E[3] + py); g.stroke();
      Q.forEach(function (q, i) {
        var r = i ? S * 0.017 + 3 : S * 0.028 + 4; g.fillStyle = q[2] > 0 ? '#4a2fa3' : '#efeaff'; g.strokeStyle = '#2b1868'; g.lineWidth = 1.8; g.beginPath(); g.arc(q[0], q[1], r, 0, 7); g.fill(); g.stroke();
        g.strokeStyle = q[2] > 0 ? '#fff' : '#2b1868'; g.beginPath(); g.moveTo(q[0] - r * 0.45, q[1]); g.lineTo(q[0] + r * 0.45, q[1]); if (q[2] > 0) { g.moveTo(q[0], q[1] - r * 0.45); g.lineTo(q[0], q[1] + r * 0.45); } g.stroke();
      });
    }
  };
  plate('wire', wire);
  on('flip', 'onclick', function () { wire.sign *= -1; if (paused) wire.draw(); });

  /* ---------- 3. Spikes ---------- */
  var ROWS = 14, spikes = {
    warm: 500, since: 99,
    resize: function () { this.g = this.c.getContext('2d'); this.g.scale(this.d, this.d); this.n = Math.ceil(this.w / 1.5) + 2; this.B = []; this.next = []; this.sp = []; for (var r = 0; r < ROWS; r++) { this.B.push(new Float32Array(this.n)); this.next.push(Math.random() * 40); this.sp.push(-1); } this.head = 0; this.acc = 0; for (var i = 0; i < this.n; i++) this.tick(); },
    tick: function () {
      this.since += 1 / 110;
      for (var r = 0; r < ROWS; r++) {
        var top = r < ROWS / 2, s = this.since, rate = 0.022 + (r * 7 % 5) * 0.004, v = (Math.random() - 0.5) * 0.13;
        if (s < 2.6) rate *= top ? (s < 1.6 ? 0 : (s - 1.6)) : 4 - s * 1.1;
        if (this.sp[r] < 0 && Math.random() < rate) { this.sp[r] = 0; this['a' + r] = 0.75 + Math.random() * 0.35; }
        if (this.sp[r] >= 0) { v += [0.25, 1, 0.35, -0.42, -0.2, -0.08][this.sp[r]] * this['a' + r]; if (++this.sp[r] > 5) this.sp[r] = -1; }
        if (s < 0.045) v = s < 0.02 ? 1.5 : -0.9;
        this.B[r][this.head] = v;
      }
      this.head = (this.head + 1) % this.n;
    },
    step: function (dt) { this.acc += dt * 110; while (this.acc >= 1) { this.acc--; this.tick(); } },
    draw: function () {
      var g = this.g, w = this.w, h = this.h, rh = h / (ROWS + 1), n = this.n; g.fillStyle = '#3a0d12'; g.fillRect(0, 0, w, h); g.lineJoin = 'round';
      for (var r = 0; r < ROWS; r++) {
        var y = rh * (r + 1) + (r >= ROWS / 2 ? rh * 0.25 : -rh * 0.25), B = this.B[r]; g.beginPath();
        for (var i = 0; i < n; i++) { var X = w - (n - 1 - i) * 1.5, Y = y - B[(this.head + i) % n] * rh * 0.78; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }
        g.strokeStyle = r < ROWS / 2 ? '#ffd2bf' : '#ff6a45'; g.lineWidth = 1.3; g.stroke();
      }
    },
    press: function () { this.since = 0; if (paused) { for (var i = 0; i < 260; i++) this.tick(); } }
  };
  plate('spikes', spikes);
  on('pulse', 'onclick', function () { spikes.press(); if (paused) spikes.draw(); });

  /* ---------- 4. Sputtered film ---------- */
  var sput = {
    warm: 900, gas: 0.3,
    resize: function () {
      this.g = this.c.getContext('2d'); this.g.scale(this.d, this.d); this.n = Math.ceil(this.w / 4) + 1; this.H = new Float32Array(this.n); this.L = []; this.count = 0; this.A = [];
      for (var i = 0; i < 46; i++) { var a = this.born({}); this.A.push(a); }
      for (var k = 0; k < 9; k++) { for (i = 0; i < this.n; i++) this.H[i] += this.h * (0.011 + 0.006 * Math.exp(-Math.pow((i / this.n - 0.5) / 0.26, 2)) + 0.002 * Math.sin(i * 0.21 + k)); this.L.push(this.H.slice()); }
    },
    born: function (a) { var w = this.w, side = Math.random() < 0.5 ? -1 : 1; a.x = w * (0.5 + side * (0.12 + 0.07 * (Math.random() - 0.5))); a.y = this.h * 0.085; var s = Math.asin((Math.random() * 2 - 1) * 0.96); a.vx = Math.sin(s); a.vy = Math.cos(s); a.t = [a.x, a.y]; a.wait = Math.random() * 130 | 0; return a; },
    step: function () {
      var w = this.w, h = this.h, me = this, v = h / 130;
      this.A.forEach(function (a) {
        if (a.wait-- > 0) return;
        a.x += a.vx * v; a.y += a.vy * v; a.t.push(a.x, a.y); if (a.t.length > 90) a.t.splice(0, 2);
        if (Math.random() < 0.002 + me.gas * me.gas * 0.22) { var s = Math.atan2(a.vx, a.vy) + (Math.random() - 0.5) * 2.6; a.vx = Math.sin(s); a.vy = Math.cos(s); }
        var i = Math.round(a.x / 4); if (i < 0 || i >= me.n || a.y < h * 0.07) return me.born(a);
        if (a.y >= h - me.H[i]) {
          for (var j = -16; j <= 16; j++) { var q = i + j; if (q >= 0 && q < me.n) me.H[q] += h * 0.0011 * Math.exp(-j * j / 60) * (1 + me.gas * 0.8 * (Math.random() - 0.4)); }
          me.born(a); a.wait = Math.random() * 26 | 0;
          if (++me.count % 48 === 0) { me.L.push(me.H.slice()); if (me.L.length > 26) me.L.shift(); }
        }
      });
      var max = Math.max.apply(null, this.H); if (max > h * 0.46) { var dn = (max - h * 0.46) * 0.05; [this.H].concat(this.L).forEach(function (q) { for (var i = 0; i < q.length; i++) q[i] -= dn; }); }
    },
    draw: function () {
      var g = this.g, w = this.w, h = this.h; g.fillStyle = '#04211d'; g.fillRect(0, 0, w, h);
      g.lineCap = 'round'; g.lineWidth = 1.2;
      this.A.forEach(function (a) { if (a.wait > 0) return; var t = a.t; for (var i = 2; i < t.length; i += 2) { g.strokeStyle = 'rgba(127,227,196,' + (0.75 * i / t.length).toFixed(2) + ')'; g.beginPath(); g.moveTo(t[i - 2], t[i - 1]); g.lineTo(t[i], t[i + 1]); g.stroke(); } g.fillStyle = '#eafff8'; g.fillRect(a.x - 2.5, a.y - 2.5, 5, 5); });
      function path(q) { g.beginPath(); for (var i = 0; i < q.length; i++) { var y = h - q[i]; if (i) g.lineTo(i * 4, y); else g.moveTo(0, y); } }
      path(this.H); g.lineTo(w, h); g.lineTo(0, h); g.fillStyle = '#0a3b33'; g.fill();
      this.L.forEach(function (q, i) { path(q); g.strokeStyle = i % 5 === 0 ? '#7fe3c4' : '#2f8f78'; g.lineWidth = i % 5 === 0 ? 1.6 : 1; g.stroke(); });
      path(this.H); g.strokeStyle = '#eafff8'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#7fe3c4'; g.fillRect(w * 0.29, 0, w * 0.42, h * 0.045); g.fillStyle = '#eafff8'; g.fillRect(w * 0.335, h * 0.045, w * 0.09, 5); g.fillRect(w * 0.575, h * 0.045, w * 0.09, 5);
    }
  };
  plate('sput', sput);
  on('gas', 'oninput', function () { sput.gas = this.value / 100; if (paused) sput.hold(); });

  /* ---------- 5. Lenia as contour lines ---------- */
  var RAD = 9, K = [], KS = 0;
  for (var ky = -RAD; ky <= RAD; ky++) for (var kx = -RAD; kx <= RAD; kx++) { var kr = Math.hypot(kx, ky) / RAD; if (kr > 0 && kr < 1) { var kv = Math.exp(4 - 1 / (kr * (1 - kr))); if (kv > 0.02) { K.push([kx, ky, kv]); KS += kv; } } }
  var GR = new Float32Array(1025);
  var life = {
    warm: 160, acc: 0, t: 0,
    resize: function () { this.g = this.c.getContext('2d'); this.g.scale(this.d, this.d); var a = this.w / this.h; this.gh = Math.round(Math.sqrt(11000 / a)); this.gw = Math.round(this.gh * a); this.noise(); },
    noise: function () {
      var w = this.gw, h = this.gh, n = w * h; this.A = new Float32Array(n); this.B = new Float32Array(n); this.S = new Float32Array(4 * n); this.pw = w + 2 * RAD; this.pad = new Float32Array(this.pw * (h + 2 * RAD));
      this.off = K.map(function (k) { return k[1] * (w + 2 * RAD) + k[0]; }); this.kw = K.map(function (k) { return k[2] / KS; });
      for (var i = 0; i < 20; i++) this.blob(Math.random() * w, Math.random() * h, 8);
      for (i = 0; i < 40; i++) this.tick();
    },
    blob: function (cx, cy, r) { var w = this.gw, h = this.gh; for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++) if (x * x + y * y < r * r) this.A[((cy + y + h) % h | 0) * w + ((cx + x + w) % w | 0)] = Math.random(); },
    tick: function () {
      var w = this.gw, h = this.gh, A = this.A, B = this.B, P = this.pad, pw = this.pw, off = this.off, kw = this.kw, m = off.length, x, y, i;
      // the rule drifts slowly, so the pattern never settles for good
      this.t += 0.1; var mu = 0.15 + 0.012 * Math.sin(this.t * 0.07), sg = 0.0175; for (i = 0; i <= 1024; i++) { var z = (i / 1024 - mu) / sg; GR[i] = 2 * Math.exp(-z * z / 2) - 1; }
      for (y = 0; y < h + 2 * RAD; y++) { var yy = ((y - RAD + h) % h) * w; for (x = 0; x < pw; x++) P[y * pw + x] = A[yy + (x - RAD + w) % w]; }
      var sum = 0;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var o = (y + RAD) * pw + x + RAD, u = 0; for (i = 0; i < m; i++) u += kw[i] * P[o + off[i]]; var v = P[o] + 0.1 * GR[u * 1024 | 0]; v = v < 0 ? 0 : v > 1 ? 1 : v; B[y * w + x] = v; sum += v; }
      this.A = B; this.B = A; if (sum < w * h * 0.01) this.blob(Math.random() * w, Math.random() * h, 9);
    },
    step: function (dt) { this.acc = Math.min(2, this.acc + dt * 24); while (this.acc >= 1) { this.acc--; this.tick(); } },
    draw: function () {
      var g = this.g, w = this.w, h = this.h, sx = w / (this.gw - 1), sy = h / (this.gh - 1), me = this, W = this.gw * 2, H = this.gh * 2, S = this.S, x, y; g.fillStyle = '#f2a93b'; g.fillRect(0, 0, w, h); g.lineCap = 'round';
      // twice the grid, then smoothed, so the contours come out round
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) S[y * W + x] = this.A[(y >> 1) * this.gw + (x >> 1)];
      blur(S, W, H, 1); blur(S, W, H, 2); blur(S, W, H, 1); sx = w / (W - 1); sy = h / (H - 1);
      [[0.03, 1, '#b8541a'], [0.1, 1.1, '#a03c1a'], [0.2, 1.2, '#862c1e'], [0.31, 1.3, '#6a1f28'], [0.42, 1.5, '#47153a'], [0.53, 1.8, '#2b0f3f'], [0.64, 2.2, '#fff3d6']].forEach(function (l) { g.beginPath(); contour(g, S, W, H, sx, sy, l[0]); g.lineWidth = l[1]; g.strokeStyle = l[2]; g.stroke(); });
    },
    press: function () { this.blob(this.m.x / this.w * this.gw, this.m.y / this.h * this.gh, 7); },
    move: function () { if (this.m.down) this.press(); }
  };
  plate('life', life);
  on('seed', 'onclick', function () { life.noise(); if (paused) life.draw(); });

  document.querySelectorAll('[data-home]').forEach(function (a) { if (SITE) a.href = SITE + a.getAttribute('href'); });
  window.__plates = plates; requestAnimationFrame(frame);
})();
