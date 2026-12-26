/* Kaleidoscope: a picture folded by mirrors on a square grid (eight-fold rosettes), printed with a light halftone.
   makeKaleido(canvas) -> { load(src, done), draw(time, dx, dy, open), fit(w, h, dpr) }. open = 1 unfolds it to the plain picture. */
window.makeKaleido = function (canvas) {
  'use strict';
  var gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: false }); if (!gl) return null;
  var FS = 'precision highp float; uniform sampler2D img; uniform vec2 res, off, ia; uniform float t, open, cell, dpr;' +
    'vec2 rot(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }' +
    'void main(){ vec2 px = gl_FragCoord.xy - 0.5 * res; vec2 q = px / cell; vec2 id = floor(q + 0.5);' +
    ' vec2 f = q - id; vec2 flip = mod(id, 2.0) * 2.0 - 1.0; f *= flip; vec2 s = sign(f); f = abs(f); float d = step(f.x, f.y); if (d > 0.5) f = f.yx;' + // one mirror triangle
    ' float w = 0.5 * t; vec2 mid = vec2(0.5) + 0.23 * vec2(sin(t * 0.31), cos(t * 0.23)) + off;' +
    ' vec2 uv = mid + rot(f - vec2(0.3, 0.14), t * 0.11) * 0.74;' +
    ' float seam = min(min(f.y, (f.x - f.y) * 0.7071), 0.5 - f.x) * cell;' +
    ' float facet = fract(sin(dot(vec2(d + s.x * 2.0, s.y + d * 3.0) + flip, vec2(12.98, 78.23))) * 43.7);' +
    ' uv += (facet - 0.5) * 0.012;' + // each mirror sits at a slightly different angle
    ' vec2 cover = px / max(res.x / ia.x, res.y / ia.y) / ia + 0.5; uv = mix(uv, cover, open);' +
    ' uv = abs(mod(uv, 2.0) - 1.0); uv = 1.0 - uv; vec3 c = texture2D(img, vec2(uv.x, 1.0 - uv.y)).rgb;' +
    ' c *= mix(0.9 + 0.2 * facet, 1.0, open); c += (1.0 - open) * 0.16 * smoothstep(1.6 * dpr, 0.0, abs(seam - 1.0 * dpr)) * facet; c *= 1.0 - (1.0 - open) * 0.3 * smoothstep(5.0 * dpr, 0.0, seam) * (1.0 - facet);' +
    ' vec2 h = rot(gl_FragCoord.xy / dpr, 0.5) * 1.5; float dots = sin(h.x) * sin(h.y); float l = dot(c, vec3(0.3, 0.59, 0.11)); c += dots * 0.085 * (1.0 - abs(l * 2.0 - 1.0) * 0.5);' + // printed dots
    ' gl_FragColor = vec4(c, 1.0); }';
  function sh(k, src) { var o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); return o; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['res', 'off', 'ia', 't', 'open', 'cell', 'dpr'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
  var texs = {}, cur = null, D = 1;
  return {
    ready: function () { return !!cur; },
    load: function (src, done) {
      if (texs[src]) { cur = texs[src]; if (done) done(); return; }
      var im = new Image(); im.onload = function () {
        var n = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)), k = document.createElement('canvas'); n = n >= 1024 ? (W() < 700 ? 1024 : Math.min(n, 2048)) : n; k.width = k.height = n; k.getContext('2d').drawImage(im, 0, 0, n, n); // square power of two, for smooth mipmaps
        var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, k); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        cur = texs[src] = { t: tx, a: im.naturalWidth / im.naturalHeight }; if (done) done();
      }; im.src = src; function W() { return innerWidth; }
    },
    fit: function (w, h, d) { D = d; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); gl.viewport(0, 0, canvas.width, canvas.height); },
    draw: function (t, dx, dy, open) {
      if (!cur) return; gl.bindTexture(gl.TEXTURE_2D, cur.t); gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform2f(U.off, dx, dy); gl.uniform2f(U.ia, cur.a, 1); gl.uniform1f(U.t, t); gl.uniform1f(U.open, open);
      gl.uniform1f(U.cell, Math.max(canvas.width / 2, canvas.height / 1.6)); gl.uniform1f(U.dpr, D); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
};
