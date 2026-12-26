/* Brain stimulation scene for its project page: an electrode among neurons from four brain regions.
   Each neuron flashes at a rate scaled from the measured medians, which site.js passes in through state(). */
window.mountBrain = function (host, state) {
  'use strict';
  if (!window.THREE) return false;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, N = innerWidth < 700 ? 9000 : 15000, canvas = document.createElement('canvas'), renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }); } catch (e) { return false; }
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', '3D model of a stimulating electrode among neurons from four brain regions, flashing as they fire'); host.appendChild(canvas);
  var seed = 7; function rnd() { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; } function rr(a, b) { return a + (b - a) * rnd(); }
  function onSphere(c, r) { var t = rr(0, 6.2832), p = Math.acos(rr(-1, 1)); return [c[0] + r * Math.sin(p) * Math.cos(t), c[1] + r * Math.sin(p) * Math.sin(t), c[2] + r * Math.cos(p)]; }
  // cell bodies, each with a branch towards the electrode tip and five that wander
  var cells = [[-1.9, 0.5, 0.2], [1.8, 0.62, -0.3], [-1.05, -0.78, 0.5], [1.25, -0.72, 0.3], [0.1, -1.12, -0.5]], type = [0, 2, 1, 3, 0], tip = [0, 0.2, 0], br = [];
  cells.forEach(function (s, k) {
    for (var b = 0; b < 7; b++) {
      var d = b ? [rr(-1, 1), rr(-0.8, 0.8), rr(-1, 1)] : [tip[0] - s[0], tip[1] - s[1], tip[2] - s[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, p = s.slice(), pts = [], n = b ? 38 : Math.floor(L / 0.04 * 0.84); d = d.map(function (v) { return v / L; });
      for (var j = 0; j < n; j++) { if (b) { d = d.map(function (v) { return v + rr(-0.26, 0.26); }); var l = Math.hypot(d[0], d[1], d[2]); d = d.map(function (v) { return v / l; }); } p = [p[0] + d[0] * 0.04, p[1] + d[1] * 0.04, p[2] + d[2] * 0.04]; pts.push(p); }
      br.push({ k: k, pts: pts });
    }
  });
  var COL = ['#b8456a', '#6b3fa0', '#0e7c7b', '#a8771a'].map(function (h) { return new THREE.Color(h); }), INK = new THREE.Color('#1c1833');
  var pos = new Float32Array(N * 3), col = new Float32Array(N * 3), aux = new Float32Array(N * 3);
  for (var i = 0; i < N; i++) {
    var u = i / N, q, c, a;
    if (u < 0.1) { var an = rr(0, 6.2832), y = rr(0.2, 2.1), r = y < 0.45 ? 0.06 * (y - 0.2) / 0.25 : 0.06; q = [Math.cos(an) * r, y, Math.sin(an) * r]; c = INK; a = [1, 0]; }
    else if (u < 0.45) { var k = Math.floor(rnd() * 5); q = onSphere(cells[k], 0.2 * rr(0.7, 1.05)); c = COL[type[k]]; a = [2 + type[k], k]; }
    else { var B = br[Math.floor(rnd() * br.length)]; q = B.pts[Math.floor(rnd() * B.pts.length)].map(function (v) { return v + rr(-0.02, 0.02); }); c = COL[type[B.k]]; a = [2 + type[B.k], B.k]; }
    pos.set(q, i * 3); col.set([c.r, c.g, c.b], i * 3); aux.set([a[0], a[1], rnd()], i * 3);
  }
  var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('col', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aux', new THREE.BufferAttribute(aux, 3));
  var mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: 0 }, size: { value: 30 }, freq: { value: 20 }, ph: { value: new THREE.Vector4() } },
    vertexShader: 'attribute vec3 col, aux; uniform float t, size, freq; uniform vec4 ph; varying vec3 vC; varying float vF;' +
      'void main(){ float k = aux.x; float a = k < 2.5 ? ph.x : (k < 3.5 ? ph.y : (k < 4.5 ? ph.z : ph.w));' +
      ' float spike = pow(max(0.0, sin(a + aux.y * 2.1)), 24.0); float wave = pow(max(0.0, sin(position.y * 7.0 + t * (3.0 + freq * 0.12))), 10.0) * 0.8;' +
      ' vF = k < 1.5 ? wave : spike; vC = col; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * (0.7 + 0.55 * aux.z) * (1.0 + vF * 0.6) / -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: 'precision highp float; varying vec3 vC; varying float vF; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(mix(vC, vec3(1.0, 0.66, 0.12), vF * 0.85), smoothstep(0.5, 0.32, d) * 0.92); }' });
  var pts = new THREE.Points(geo, mat), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 40); scene.add(pts); cam.position.z = 7;
  var labels = [['Electrode', [0, 1.35, 0]], ['STN', cells[0]], ['Vim', cells[1]], ['SNr', cells[2]], ['Rt', cells[3]]].map(function (l) { var e = document.createElement('span'); e.className = 'brain-lab'; e.textContent = l[0]; host.appendChild(e); return { e: e, p: new THREE.Vector3(l[1][0], l[1][1], l[1][2]) }; });
  var W = 0, H = 0, yaw = -0.15, pitch = 0.12, v = 0, drag = null, t = 0, last = 0, P = [0, 0, 0, 0], tmp = new THREE.Vector3();
  function fit() { W = host.clientWidth; H = host.clientHeight; if (!W) return; var D = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(D); renderer.setSize(W, H, false); cam.aspect = W / H; cam.position.z = Math.max(7, 9.6 / cam.aspect); cam.updateProjectionMatrix(); mat.uniforms.size.value = 0.047 * Math.max(H, 330) * D * (W < 500 ? 1.15 : 0.95); draw(); }
  function draw() {
    pts.rotation.set(pitch, yaw + (still ? 0 : Math.sin(t * 0.22) * 0.45), 0); pts.updateMatrixWorld(); mat.uniforms.t.value = t; mat.uniforms.ph.value.set(P[0], P[1], P[2], P[3]); renderer.render(scene, cam);
    labels.forEach(function (l) { tmp.copy(l.p).applyMatrix4(pts.matrixWorld).project(cam); l.e.style.transform = 'translate(' + ((tmp.x * 0.5 + 0.5) * W + 16).toFixed(1) + 'px,' + ((0.5 - tmp.y * 0.5) * H - 30).toFixed(1) + 'px)'; });
  }
  function frame(now) {
    if (!host.isConnected) { ro.disconnect(); geo.dispose(); mat.dispose(); renderer.dispose(); if (renderer.forceContextLoss) renderer.forceContextLoss(); return; }
    requestAnimationFrame(frame); var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (document.hidden || !host.offsetParent) return;
    var s = state(); mat.uniforms.freq.value = s.freq; if (!still) { t += dt; for (var i = 0; i < 4; i++) P[i] += dt * s.rates[i] * 6.2832; } // phase adds up, so the slider never makes it jump
    if (!drag) { yaw += v; v *= 0.94; } if (!still || drag || Math.abs(v) > 0.0004) draw();
  }
  canvas.addEventListener('pointerdown', function (e) { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', function (e) { if (!drag) return; v = (e.clientX - drag[0]) * 0.006; yaw += v; pitch = Math.max(-1, Math.min(1, pitch + (e.clientY - drag[1]) * 0.004)); drag = [e.clientX, e.clientY]; });
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { drag = null; }); });
  var ro = new ResizeObserver(fit); ro.observe(host); fit(); requestAnimationFrame(frame);
  return true;
};
