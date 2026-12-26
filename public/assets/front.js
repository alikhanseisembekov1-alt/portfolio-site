/* Front screen pictures: two kaleidoscopes (kaleido.js), then three thread sculptures, each a few hundred closed curves shaped by one of the projects.
   Every curve is i in 0..n-1, walked by an angle a in 0..2pi; shape() returns a point in 3D. */
(function () {
  'use strict';
  var front = document.getElementById('front'); if (!front) return;
  var canvas = document.getElementById('fr-thread'), kc = document.getElementById('fr-kal'), stage = front.querySelector('.fr-stage'), kal = window.makeKaleido ? window.makeKaleido(kc) : null, g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, exp = Math.exp;
  // smooth distance on a circle, for bumps that travel round an angle
  function near(a, b, w) { var d = 1 - cos(a - b); return exp(-d / w); }
  var ART = (kal ? [
    { name: 'Paradise, folded.', text: 'Birds, leaves and flowers drawn with code, then mirrored on a grid.', href: '/art', link: 'See more art', kal: '/assets/art/birds.jpg' },
    { name: 'Plasma, folded.', text: 'A photo of the glowing plasma in the Waterloo Hacker Fab chamber, mirrored the same way.', href: '#file-sputter', kal: '/assets/img/hackerfab-plasma.jpg' }
  ] : []).concat([
    { name: 'Field around a wire.', text: 'Rings of electric potential around a nanowire. They swell where a molecule comes close.', href: '#fet', n: 230, m: 110, from: [91, 74, 156], to: [184, 69, 106], tilt: [0.5, -0.62], wire: true,
      at: function (i, a, t, o) {
        var s = i * 2 - 1, r = 0.17 + 0.05 * (1 - s * s);
        r += 0.95 * exp(-Math.pow((s - 0.42 * sin(t * 0.31)) / 0.27, 2)) * near(a, t * 0.42, 0.75);
        r += 0.8 * exp(-Math.pow((s + 0.5 + 0.14 * cos(t * 0.27)) / 0.2, 2)) * near(a, 2.6 - t * 0.36, 0.7);
        r += 0.62 * exp(-Math.pow((s - 0.66 + 0.1 * sin(t * 0.4)) / 0.16, 2)) * near(a, 4.1 + t * 0.3, 0.6);
        o[0] = s * 1.55 + 0.42 * r * cos(a + 0.6); o[1] = r * cos(a); o[2] = r * sin(a);
      } },
    { name: 'Grown in segments.', text: 'A twisting bundle of metal nanowires, after the eight-segment wires I grew inside 200 nm pores.', href: '#wires', n: 240, m: 72, from: [176, 118, 22], to: [84, 92, 130], tilt: [0.34, 0.5],
      at: function (i, a, t, o) {
        var u = a / Math.PI - 1, rho = Math.sqrt(i) * 0.86, phi = i * 239 * 2.39996 + u * (1.25 + 0.35 * sin(t * 0.3)) + t * 0.12;
        var r = rho * (0.3 + 0.7 * u * u) * (1 + 0.07 * cos(u * 8 * Math.PI)); // eight segments along the length
        o[0] = u * 1.5; o[1] = r * cos(phi); o[2] = r * sin(phi);
      } },
    { name: 'A shape that keeps itself.', text: 'A living ring, after the artificial organisms I evolved. It bends all the time but never comes apart.', href: '#lenia', n: 260, m: 90, from: [14, 124, 123], to: [91, 74, 156], tilt: [0.95, 0.1],
      at: function (i, a, t, o) {
        var u = i * TAU, lobes = sin(3 * u + t * 0.5), R = 0.98 + 0.13 * lobes, r = 0.46 + 0.17 * sin(2 * u - t * 0.4) + 0.06 * sin(5 * u + t * 0.6), v = a + u * 1.5;
        var q = R + r * cos(v) * (1 + 0.35 * cos(u - t * 0.2));
        o[0] = q * cos(u); o[1] = r * 1.05 * sin(v) + 0.2 * sin(2 * u + t * 0.35); o[2] = q * sin(u);
      } }
  ]);
  var k = 0, W = 0, H = 0, D = 1, t = 6, yaw = 0, pitch = 0, vy = 0, drag = null, playing = !still, seen = true, fade = 1, next = -1, last = 0, o = [0, 0, 0], detail = 1, ox = 0, oy = 0, open = 0, wantOpen = 0;
  function $(id) { return document.getElementById(id); }
  function label() { var A = ART[k]; $('fr-name').textContent = A.name; $('fr-text').textContent = A.text; $('fr-link').href = A.href; $('fr-link').textContent = A.link || 'See the project'; kc.hidden = !A.kal; canvas.hidden = !!A.kal; $('fr-open').hidden = !A.kal; if (A.kal) kal.load(A.kal, draw); }
  function fit() { var r = stage.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, 2); if (kal) kal.fit(W, H, D); canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); draw(); }
  function draw() {
    if (!W) return; if (ART[k].kal) { stage.style.opacity = fade; kal.draw(t * 0.55 - 0.3, ox, oy, open * open * (3 - 2 * open)); return; } stage.style.opacity = 1;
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
    var busy = playing || drag || open !== wantOpen || Math.abs(vy) > 0.0005 || next >= 0 || fade < 1; if (!busy) return;
    if (open !== wantOpen) open = wantOpen > open ? Math.min(1, open + dt * 1.1) : Math.max(0, open - dt * 1.1);
    if (playing) t += dt; if (!drag) { yaw += vy; vy *= 0.95; }
    if (next >= 0) { fade -= dt * 4; if (fade <= 0) { k = next; next = -1; fade = 0; yaw = pitch = vy = 0; unfold(false); open = 0; label(); } } else if (fade < 1) fade = Math.min(1, fade + dt * 3);
    var a = performance.now(); draw(); if (performance.now() - a > 14 && detail > 0.5) detail -= 0.02; // fewer threads on slow machines
  }
  function go(d) { next = (k + d + ART.length) % ART.length; if (still) { k = next; next = -1; label(); draw(); } }
  function unfold(v) { wantOpen = v ? 1 : 0; $('fr-open').textContent = v ? 'Fold' : 'Unfold'; $('fr-open').setAttribute('aria-pressed', String(v)); if (still) { open = wantOpen; draw(); } }
  $('fr-open').onclick = function () { unfold(!wantOpen); };
  $('fr-prev').onclick = function () { go(-1); }; $('fr-next').onclick = function () { go(1); };
  function pl() { $('fr-play').textContent = playing ? 'Pause' : 'Play'; } pl();
  $('fr-play').onclick = function () { playing = !playing; pl(); };
  stage.addEventListener('pointerdown', function (e) { drag = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', function (e) { if (!drag) return; vy = (e.clientX - drag[0]) * 0.007; yaw += vy; pitch = Math.max(-1.2, Math.min(1.2, pitch + (e.clientY - drag[1]) * 0.005)); ox -= (e.clientX - drag[0]) / W * 0.5; oy += (e.clientY - drag[1]) / H * 0.5; drag = [e.clientX, e.clientY]; if (!playing) draw(); });
  ['pointerup', 'pointercancel'].forEach(function (n) { stage.addEventListener(n, function () { drag = null; }); });
  new IntersectionObserver(function (es) { seen = es[es.length - 1].isIntersecting; document.documentElement.classList.toggle('at-front', es[es.length - 1].intersectionRatio > 0.35); }, { threshold: [0, 0.35, 0.6] }).observe(front);
  label(); new ResizeObserver(fit).observe(stage); requestAnimationFrame(frame);
  window.__front = { go: go, set: function (q, tt) { k = q; t = tt; fade = 1; label(); draw(); }, open: function (v) { open = wantOpen = v; draw(); }, time: function () { var a = performance.now(); for (var i = 0; i < 10; i++) draw(); return (performance.now() - a) / 10; } };
})();
