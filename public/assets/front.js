/* Front screen: three thread sculptures, each a few hundred closed curves shaped by one of the projects.
   Every curve is i in 0..n-1, walked by an angle a in 0..2pi; shape() returns a point in 3D. */
(function () {
  'use strict';
  var front = document.getElementById('front'); if (!front) return;
  var canvas = front.querySelector('canvas'), g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, exp = Math.exp;
  // smooth distance on a circle, for bumps that travel round an angle
  function near(a, b, w) { var d = 1 - cos(a - b); return exp(-d / w); }
  var ART = [
    { name: 'Field around a wire', text: 'Rings of electric potential around a nanowire. They swell where a molecule comes close.', href: '#fet', n: 230, m: 110, from: [91, 74, 156], to: [184, 69, 106], tilt: [0.5, -0.62], wire: true,
      at: function (i, a, t, o) {
        var s = i * 2 - 1, r = 0.17 + 0.05 * (1 - s * s);
        r += 0.95 * exp(-Math.pow((s - 0.42 * sin(t * 0.31)) / 0.27, 2)) * near(a, t * 0.42, 0.75);
        r += 0.8 * exp(-Math.pow((s + 0.5 + 0.14 * cos(t * 0.27)) / 0.2, 2)) * near(a, 2.6 - t * 0.36, 0.7);
        r += 0.62 * exp(-Math.pow((s - 0.66 + 0.1 * sin(t * 0.4)) / 0.16, 2)) * near(a, 4.1 + t * 0.3, 0.6);
        o[0] = s * 1.55 + 0.42 * r * cos(a + 0.6); o[1] = r * cos(a); o[2] = r * sin(a);
      } },
    { name: 'One pulse, many answers', text: 'A single pulse travels through a ring of neurons. Some layers go quiet and others answer louder.', href: '#dbs', n: 190, m: 220, from: [184, 69, 106], to: [214, 122, 30], tilt: [0.62, 0.2],
      at: function (i, a, t, o) {
        var s = i * 2 - 1, loud = 0.12 + 0.88 * Math.pow(0.5 + 0.5 * sin(s * 3.4 + t * 0.25), 2), r = 0.62 + 0.42 * s * s, k;
        for (k = 0; k < 5; k++) { var c = k * TAU / 5 + t * 0.22 + s * 0.9; r += loud * (0.62 * near(a, c, 0.012) - 0.16 * near(a, c + 0.24, 0.02)); }
        o[0] = r * cos(a); o[1] = s * 0.82; o[2] = r * sin(a);
      } },
    { name: 'A shape that keeps itself', text: 'A living ring, after the artificial organisms I evolved. It bends all the time but never comes apart.', href: '#lenia', n: 260, m: 90, from: [14, 124, 123], to: [91, 74, 156], tilt: [0.95, 0.1],
      at: function (i, a, t, o) {
        var u = i * TAU, lobes = sin(3 * u + t * 0.5), R = 0.98 + 0.13 * lobes, r = 0.46 + 0.17 * sin(2 * u - t * 0.4) + 0.06 * sin(5 * u + t * 0.6), v = a + u * 1.5;
        var q = R + r * cos(v) * (1 + 0.35 * cos(u - t * 0.2));
        o[0] = q * cos(u); o[1] = r * 1.05 * sin(v) + 0.2 * sin(2 * u + t * 0.35); o[2] = q * sin(u);
      } }
  ];
  var k = 0, W = 0, H = 0, D = 1, t = 6, yaw = 0, pitch = 0, vy = 0, drag = null, playing = !still, seen = true, fade = 1, next = -1, last = 0, o = [0, 0, 0], detail = 1;
  function $(id) { return document.getElementById(id); }
  function label() { var A = ART[k]; $('fr-name').textContent = A.name; $('fr-text').textContent = A.text; $('fr-link').href = A.href; }
  function fit() { var r = canvas.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); draw(); }
  function draw() {
    if (!W) return;
    var A = ART[k], n = Math.round(A.n * detail * (W < 480 ? 0.75 : 1)), m = A.m, S = Math.min(W / 3.75, H / 3.05) * (A.wire ? 0.88 : 1), ry = A.tilt[1] + yaw + sin(t * 0.13) * 0.22, rx = A.tilt[0] + pitch;
    var cy = cos(ry), sy = sin(ry), cx = cos(rx), sx = sin(rx), i, j;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.translate(W / 2, H / 2); g.lineJoin = 'round';
    function P() { var x = o[0] * cy + o[2] * sy, z = o[2] * cy - o[0] * sy, y = o[1] * cx - z * sx, zz = o[1] * sx + z * cx, f = S * 5.2 / (5.2 - zz); o[0] = x * f; o[1] = -y * f; }
    function rod() { if (!A.wire) return; g.beginPath(); o = [-1.95, 0, 0]; P(); g.moveTo(o[0], o[1]); o = [1.95, 0, 0]; P(); g.lineTo(o[0], o[1]); g.globalAlpha = fade; g.strokeStyle = '#231f3d'; g.lineWidth = S * 0.085 + 2; g.stroke(); g.strokeStyle = '#e0a63a'; g.lineWidth = S * 0.085; g.stroke(); }
    rod(); g.lineWidth = W < 480 ? 0.7 : 0.85;
    for (i = 0; i < n; i++) {
      var f = i / (n - 1), e = 0.5 - 0.5 * cos(f * TAU * (A.wire ? 0.5 : 1)); g.beginPath();
      for (j = 0; j <= m; j++) { A.at(f, j / m * TAU, t, o); P(); if (j) g.lineTo(o[0], o[1]); else g.moveTo(o[0], o[1]); }
      g.strokeStyle = 'rgb(' + A.from.map(function (c, q) { return Math.round(c + (A.to[q] - c) * e); }).join(',') + ')'; g.globalAlpha = 0.6 * fade; g.stroke();
    }
    g.globalAlpha = 1;
  }
  function frame(now) {
    requestAnimationFrame(frame); var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (!seen || document.hidden) return;
    var busy = playing || drag || Math.abs(vy) > 0.0005 || next >= 0 || fade < 1; if (!busy) return;
    if (playing) t += dt; if (!drag) { yaw += vy; vy *= 0.95; }
    if (next >= 0) { fade -= dt * 4; if (fade <= 0) { k = next; next = -1; fade = 0; yaw = pitch = vy = 0; label(); } } else if (fade < 1) fade = Math.min(1, fade + dt * 3);
    var a = performance.now(); draw(); if (performance.now() - a > 14 && detail > 0.5) detail -= 0.02; // fewer threads on slow machines
  }
  function go(d) { next = (k + d + ART.length) % ART.length; if (still) { k = next; next = -1; label(); draw(); } }
  $('fr-prev').onclick = function () { go(-1); }; $('fr-next').onclick = function () { go(1); };
  function pl() { $('fr-play').textContent = playing ? 'Pause' : 'Play'; } pl();
  $('fr-play').onclick = function () { playing = !playing; pl(); };
  canvas.addEventListener('pointerdown', function (e) { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', function (e) { if (!drag) return; vy = (e.clientX - drag[0]) * 0.007; yaw += vy; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - drag[1]) * 0.005)); drag = [e.clientX, e.clientY]; });
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { drag = null; }); });
  new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; document.documentElement.classList.toggle('at-front', es[es.length - 1].intersectionRatio > 0.35); }, { threshold: [0, 0.35, 0.6] }).observe(front);
  label(); new ResizeObserver(fit).observe(canvas); requestAnimationFrame(frame);
  window.__front = { go: go, set: function (q, tt) { k = q; t = tt; fade = 1; label(); draw(); }, time: function () { var a = performance.now(); for (var i = 0; i < 10; i++) draw(); return (performance.now() - a) / 10; } };
})();
