/* Ability Draft simulator. Rules: ten players each get a random hero; twelve heroes put three abilities and one ultimate on the
   board; forty picks in snake order; everyone ends with three abilities and one ultimate. Then a simulated team fight.
   Bots value an ability by its own numbers, how it fits their hero and how it works with what they already hold. */
(function () {
  'use strict';
  var DATA = window.DRAFT, still = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;
  function $(q) { return document.querySelector(q); } function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  $('#ver').textContent = 'patch ' + DATA.patch;
  function rng(s) { s = s % 2147483646 + 1; return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = r() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var ATTR = { str: 'Strength', agi: 'Agility', int: 'Intelligence', all: 'Universal' };
  var TAGN = { stun: 'Stun', slow: 'Slow', silence: 'Silence', root: 'Root', disable: 'Disable', heal: 'Heal', shield: 'Protection', move: 'Mobility', invis: 'Invisibility', summon: 'Summons', hit: 'Attacks', armor: 'Armor', area: 'Area', nuke: 'Burst' };
  var BOTS = ['Quill', 'Magpie', 'Ember', 'Juniper', 'Ozone', 'Tundra', 'Cobalt', 'Saffron', 'Wren', 'Basalt', 'Nimbus', 'Thistle', 'Argon', 'Heron'];

  /* ---- combos: known pairs first, then general rules ---- */
  var PAIRS = [['earthshaker_aftershock', 'earthshaker_enchant_totem', 'every totem stuns around you'], ['earthshaker_aftershock', 'zuus_arc_lightning', 'a cheap spell you can cast over and over, and each cast stuns nearby'], ['earthshaker_aftershock', 'bristleback_quill_spray', 'fast quills keep triggering the stun'], ['earthshaker_aftershock', 'batrider_sticky_napalm', 'quick casts, repeated stuns'], ['luna_lucent_beam', 'luna_eclipse', 'Eclipse needs the beam for its damage'], ['enigma_midnight_pulse', 'enigma_black_hole', 'they are held inside the pulse'], ['dark_seer_vacuum', 'earthshaker_echo_slam', 'pull them together, then slam'], ['dark_seer_vacuum', 'magnataur_reverse_polarity', 'two pulls in a row'], ['dark_seer_vacuum', 'enigma_black_hole', 'a pull into a pull'], ['sandking_burrowstrike', 'sandking_epicenter', 'arrive with the quake already charged'], ['kunkka_tidebringer', 'ember_spirit_sleight_of_fist', 'a cleave on every target you strike'], ['kunkka_tidebringer', 'magnataur_empower', 'stacked cleave and damage'], ['sven_great_cleave', 'magnataur_empower', 'stacked cleave'], ['sven_great_cleave', 'phantom_assassin_coup_de_grace', 'critical hits that splash'], ['ursa_fury_swipes', 'weaver_geminate_attack', 'double hits, double stacks'], ['ursa_fury_swipes', 'windrunner_focusfire', 'the stacks build in seconds'], ['tiny_avalanche', 'tiny_toss', 'throw them back into the rocks'], ['faceless_void_chronosphere', 'witch_doctor_death_ward', 'nobody can walk away from the ward'], ['kunkka_torrent', 'kunkka_ghostship', 'hold them for the ship'], ['pudge_rot', 'dark_seer_ion_shell', 'two damage fields around you'], ['pudge_meat_hook', 'pudge_dismember', 'pull them in, then hold them'], ['juggernaut_omni_slash', 'phantom_assassin_coup_de_grace', 'every slash can crit'], ['juggernaut_omni_slash', 'ursa_fury_swipes', 'a stack on every slash'], ['lion_finger_of_death', 'lion_voodoo', 'hex, then finish'], ['tinker_rearm', 'zuus_thundergods_wrath', 'the storm, twice'], ['tinker_rearm', 'tinker_laser', 'reset and fire again'], ['crystal_maiden_frostbite', 'crystal_maiden_freezing_field', 'root them in the blizzard'], ['mars_spear', 'mars_arena_of_blood', 'the arena wall pins the spear']];
  var PM = {}; PAIRS.forEach(function (p) { (PM[p[0]] = PM[p[0]] || {})[p[1]] = p[2]; (PM[p[1]] = PM[p[1]] || {})[p[0]] = p[2]; });
  function has(a, t) { return a.t.indexOf(t) >= 0; }
  function lock(a) { return has(a, 'stun') || has(a, 'root') || has(a, 'disable'); }
  function combo(a, b) { // [points, reason] for two abilities together
    if (PM[a.id] && PM[a.id][b.id]) return [30, PM[a.id][b.id]];
    var x, y; for (var i = 0; i < 2; i++) { x = i ? b : a; y = i ? a : b;
      if (lock(x) && y.k === 'Channelled') return [15, x.n + ' holds them still while you channel ' + y.n];
      if (lock(x) && x.u && has(y, 'area') && has(y, 'nuke')) return [11, x.n + ' sets up ' + y.n];
      if (has(x, 'move') && !has(y, 'move') && lock(y) && has(y, 'area')) return [9, x.n + ' gets you in range for ' + y.n];
      if (has(x, 'hit') && has(y, 'hit') && x.k !== y.k) return [9, x.n + ' and ' + y.n + ' both feed your attacks'];
      if (has(x, 'invis') && lock(y)) return [7, 'start from invisibility with ' + y.n];
      if (lock(x) && has(y, 'nuke') && y.p[0] >= 250) return [8, x.n + ' makes ' + y.n + ' easy to land'];
    }
    if (a.k === 'Attack modifier' && b.k === 'Attack modifier') return [-12, ''];
    return [0, ''];
  }
  function worth(a, h) { // an ability on its own, on this hero
    var v = 20 + Math.min(26, a.p[0] / 14) + a.p[1] * 5; a.t.forEach(function (t) { v += { stun: 10, disable: 9, root: 6, silence: 5, slow: 3, heal: 6, shield: 7, move: 7, invis: 4, summon: 5, hit: 6, armor: 3, area: 6, nuke: 3 }[t] || 0; });
    if (a.p[2] > 0 && a.p[2] <= 6 && has(a, 'nuke')) v += 7; if (a.p[2] > 60 && !a.u) v -= 5; if (a.u) v += 6;
    if (has(a, 'hit')) v += (h.a === 'agi' ? 9 : h.a === 'int' ? -7 : 2) + (h.r ? 3 : 0); if (has(a, 'nuke') && h.a === 'int') v += 7; if ((has(a, 'shield') || has(a, 'heal')) && h.a === 'str') v += 5; if (!h.r && has(a, 'move')) v += 5;
    if (h.b.some(function (q) { return q.id === a.id; })) v += 3; return v;
  }
  function value(a, p) { var v = worth(a, p.hero); p.kit.forEach(function (k) { v += combo(k, a)[0]; }); if (!p.kit.some(lock) && lock(a)) v += 8; return v; }
  function room(p, a) { var u = p.kit.filter(function (k) { return k.u; }).length; return a.u ? u < 1 : p.kit.length - u < 3; }

  /* ---- state ---- */
  var G = null, sound = false, AC = null;
  function deal(seed, opt) {
    var r = rng(seed), heroes = shuffle(DATA.heroes, r).slice(0, 12), names = shuffle(BOTS, r), you = (r() * 10) | 0, seats = [];
    var players = heroes.slice(0, 10).map(function (h, i) { return { i: i, team: i % 2, hero: h, name: names[i], you: false, kit: [] }; }); players[you].you = true; players[you].name = 'You';
    for (var n = 0; n < 4; n++) { var o = players.map(function (p) { return p.i; }); if (n % 2) o.reverse(); seats = seats.concat(o); }
    return { seed: seed, opt: opt, heroes: shuffle(heroes, r), players: players, order: seats, turn: -1, taken: {}, you: players[you], r: rng(seed + 99), tiles: {}, live: true, left: 0 };
  }
  function start(seed, opt) {
    if (G) G.live = false; G = deal(seed, opt); document.body.dataset.phase = 'draft'; $('#lobby').hidden = $('#end').hidden = true; $('#table').hidden = false; $('#clock').hidden = $('#quit').hidden = false; scrollTo(0, 0); seat(); board(); orderStrip(); info(null);
    var g = G; say('You are ' + g.you.hero.n + ', on ' + (g.you.team ? 'Dire' : 'Radiant') + '. Look over the board.'); g.left = 0; $('#secs').textContent = ''; $('#ring').style.strokeDashoffset = 0;
    var go = el('button', 'main', "I'm ready"); go.type = 'button'; go.onclick = function () { if (g.live && g.turn < 0) next(g); }; $('#info').appendChild(go); if (opt.time) wait(g, 25, function () { if (g.turn < 0) next(g); }, true);
  }
  function wait(g, s, fn, show) { // countdown; keeps the ring and number in step
    var end = performance.now() + s * 1000, total = s, id = (g.timer = (g.timer || 0) + 1), beat = -1; (function f() { if (!g.live || g.timer !== id) return; var l = Math.max(0, (end - performance.now()) / 1000); if (show) { var c = Math.ceil(l); $('#secs').textContent = c || ''; $('#ring').style.strokeDashoffset = 100 - l / total * 100; $('#clock').classList.toggle('hot', l < 4); if (c !== beat && l < 4 && c > 0) tone(620, 0.05, 0.05); beat = c; } if (l <= 0) fn(); else setTimeout(f, show ? 60 : Math.min(60, l * 1000)); })();
  }

  /* ---- drawing the table ---- */
  function slotRow(p) { var w = el('div', 'slots'); for (var i = 0; i < 4; i++) w.appendChild(el('span', 'slot' + (i === 3 ? ' ult' : ''))); return w; }
  function seat() {
    [0, 1].forEach(function (t) { var o = $('#t' + t); o.textContent = ''; G.players.filter(function (p) { return p.team === t; }).forEach(function (p) {
      var li = el('li', 'player' + (p.you ? ' you' : '')); li.style.setProperty('--d', (p.i * 0.05) + 's'); var c = el('div', 'who'), b = el('b', '', p.hero.n); c.appendChild(b); c.appendChild(el('span', '', p.name + ', ' + ATTR[p.hero.a].toLowerCase() + ', ' + (p.hero.r ? 'ranged' : 'melee'))); li.appendChild(c); li.appendChild(slotRow(p)); p.el = li; li.tabIndex = 0; li.onmouseenter = li.onfocus = function () { if (p.kit.length || p.you) heroInfo(p); }; o.appendChild(li); }); });
  }
  function board() {
    var b = $('#board'); b.textContent = ''; G.heroes.forEach(function (h, i) {
      var row = el('div', 'hero ' + (i % 2 ? 'east' : 'west')), nm = el('div', 'hn'); nm.appendChild(el('b', '', h.n)); row.appendChild(nm);
      h.b.forEach(function (a, j) { var t = el('button', 'tile' + (a.u ? ' ult' : '')), im = el('img'); t.type = 'button'; im.alt = ''; im.src = window.paintIcon(a); t.appendChild(im); t.appendChild(el('span', 'tn', a.n)); t.setAttribute('aria-label', a.n + ', ' + (a.u ? 'ultimate, ' : '') + 'from ' + h.n); t.style.setProperty('--d', (0.25 + i * 0.045 + j * 0.03) + 's'); G.tiles[a.id] = { el: t, a: a, h: h };
        t.onmouseenter = t.onfocus = function () { if (!t.disabled) info(a, h); }; t.onclick = function () { if (touch && G.sel !== a.id) { G.sel = a.id; mark(); info(a, h); return; } if (G.turn >= 0 && G.players[G.order[G.turn]].you && room(G.you, a)) take(G, G.you, a); else { info(a, h); } }; row.appendChild(t); });
      b.appendChild(row); });
  }
  function mark() { Object.keys(G.tiles).forEach(function (k) { G.tiles[k].el.classList.toggle('sel', k === G.sel); }); }
  function orderStrip() { var o = $('#order'); o.textContent = ''; G.order.forEach(function (i, n) { var p = G.players[i], d = el('li', 'pip t' + p.team + (p.you ? ' you' : '')); d.title = 'Pick ' + (n + 1) + ': ' + p.name; if (n % 10 === 0 && n) d.classList.add('gap'); o.appendChild(d); }); }
  function say(t) { $('#say').textContent = t; }
  function tagline(a) { return a.t.filter(function (t) { return t !== 'nuke' || a.p[0] >= 60; }).map(function (t) { return TAGN[t]; }).filter(Boolean).slice(0, 5).join(', '); }
  function info(a, h) {
    var w = $('#info'), keep = G && G.turn < 0 ? w.querySelector('.main') : null; w.textContent = '';
    if (!a) { w.appendChild(el('p', 'tip', touch ? 'Tap an ability to read it. Tap it again to draft it on your turn.' : 'Point at an ability to read it. Click it on your turn to draft it.')); if (keep) w.appendChild(keep); return; }
    var im = el('img', 'big'); im.src = window.paintIcon(a); im.alt = ''; w.appendChild(im); var d = el('div', 'txt'), t = el('h3', '', a.n); d.appendChild(t); d.appendChild(el('p', 'sub', [a.u ? 'Ultimate' : 'Ability', a.k, a.d ? a.d + ' damage' : '', tagline(a)].filter(Boolean).join('. ') + '.'));
    var dl = el('dl'); a.i.forEach(function (r) { var q = el('div'); q.appendChild(el('dt', '', r[0])); q.appendChild(el('dd', '', r[1])); dl.appendChild(q); }); d.appendChild(dl); w.appendChild(d);
    if (G) { var why = el('div', 'why'), best = G.you.kit.map(function (k) { var c = combo(k, a); return [c[0], c[1], k]; }).filter(function (c) { return c[0] > 0; }).sort(function (x, y) { return y[0] - x[0]; })[0]; var v = value(a, G.you), hi = bestLeft(G.you); why.appendChild(el('b', '', !room(G.you, a) ? (a.u ? 'You already have an ultimate' : 'Your three ability slots are full') : v >= hi - 6 ? 'Great for you' : v >= hi - 20 ? 'Good for you' : 'Weak fit')); if (best) why.appendChild(el('p', '', 'With ' + best[2].n + ': ' + best[1] + '.')); w.appendChild(why); if (keep) w.appendChild(keep); }
  }
  function heroInfo(p) { var w = $('#info'), keep = G.turn < 0 ? w.querySelector('.main') : null; w.textContent = ''; var d = el('div', 'txt'); d.appendChild(el('h3', '', p.hero.n)); var h = p.hero; d.appendChild(el('p', 'sub', p.name + '. ' + ATTR[h.a] + ', ' + (h.r ? 'ranged' : 'melee') + '. ' + (p.kit.length ? p.kit.map(function (k) { return k.n; }).join(', ') + '.' : 'No abilities yet.'))); var dl = el('dl');[['Strength', h.s[0] + ' +' + h.g[0]], ['Agility', h.s[1] + ' +' + h.g[1]], ['Intelligence', h.s[2] + ' +' + h.g[2]], ['Move speed', h.m], ['Attack range', h.e], ['Attack damage', h.l.join('–')]].forEach(function (r) { var q = el('div'); q.appendChild(el('dt', '', r[0])); q.appendChild(el('dd', '', r[1])); dl.appendChild(q); }); d.appendChild(dl); w.appendChild(d); if (keep) w.appendChild(keep); }
  function open(p) { return Object.keys(G.tiles).map(function (k) { return G.tiles[k].a; }).filter(function (a) { return !G.taken[a.id] && room(p, a); }); }
  function bestLeft(p) { return open(p).reduce(function (m, a) { return Math.max(m, value(a, p)); }, 0); }

  /* ---- turns ---- */
  function next(g) {
    if (!g.live) return; g.turn++; g.sel = null; mark(); if (g.turn >= g.order.length) { g.timer++; setTimeout(function () { if (g.live) finish(g); }, still ? 100 : 1100); return; }
    var p = g.players[g.order[g.turn]], round = g.turn / 10 | 0, first = g.turn % 10 === 0; g.players.forEach(function (q) { q.el.classList.toggle('on', q === p); }); [].forEach.call($('#order').children, function (d, i) { d.classList.toggle('done', i < g.turn); d.classList.toggle('now', i === g.turn); });
    document.body.classList.toggle('mine', p.you); Object.keys(g.tiles).forEach(function (k) { var t = g.tiles[k]; t.el.classList.toggle('no', !g.taken[k] && !room(g.you, t.a)); });
    if (first) { banner('Round ' + (round + 1), round ? (round % 2 ? 'The order turns around' : 'The order turns back') : 'Forty picks to go'); }
    var gap = first && !still ? 1.15 : 0; if (p.you) { say('Your pick'); info(null); chime([523, 784]); wait(g, gap + 0.01, function () { if (g.opt.time) wait(g, g.opt.time, function () { var c = open(p); take(g, p, c[g.r() * c.length | 0], true); }, true); else { $('#secs').textContent = ''; $('#ring').style.strokeDashoffset = 0; $('#clock').classList.remove('hot'); } }); }
    else { say(p.name + ' is choosing for ' + p.hero.n); $('#secs').textContent = ''; $('#clock').classList.remove('hot'); $('#ring').style.strokeDashoffset = 100; wait(g, gap + (still ? 0.25 : 0.55 + g.r() * 0.9), function () { take(g, p, think(g, p)); }); }
  }
  function think(g, p) {
    var c = open(p), noise = [34, 12, 3][g.opt.skill], foe = g.opt.skill === 2; var turns = g.order.slice(g.turn + 1, g.turn + 6).map(function (i) { return g.players[i]; }).filter(function (q) { return q.team !== p.team; });
    return c.map(function (a) { var v = value(a, p) + (g.r() - 0.5) * 2 * noise; if (foe) v += turns.reduce(function (m, q) { return Math.max(m, room(q, a) ? (value(a, q) - 62) * 0.22 : 0); }, 0); if (!a.u && p.kit.length < 2) v += 3; return [v, a]; }).sort(function (x, y) { return y[0] - x[0]; })[0][1];
  }
  function take(g, p, a, late) {
    if (!g.live || !a || g.picked === g.turn || g.taken[a.id] || !room(p, a) || p !== g.players[g.order[g.turn]]) return; g.picked = g.turn; document.body.classList.remove('mine'); g.taken[a.id] = p; g.timer++; p.kit.push(a); $('#clock').classList.remove('hot');
    var t = g.tiles[a.id].el, idx = a.u ? 3 : p.kit.filter(function (k) { return !k.u; }).length - 1, s = p.el.querySelectorAll('.slot')[idx]; t.disabled = true; t.classList.add('gone', 'by' + p.team); t.title = 'Taken by ' + p.name;
    say(late ? 'Out of time: you got ' + a.n : (p.you ? 'You take ' : p.name + ' takes ') + a.n);
    fly(t, s, a, p.team, function () { if (!g.live) return; var im = el('img'); im.src = window.paintIcon(a); im.alt = a.n; im.title = a.n; s.textContent = ''; s.appendChild(im); s.classList.add('full'); p.el.classList.remove('hit'); void p.el.offsetWidth; p.el.classList.add('hit'); thud(a.u); });
    whoosh(); setTimeout(function () { next(g); }, still ? 60 : p.you ? 520 : 330);
  }

  /* ---- flying pick, sparks, banner ---- */
  var sky = $('#sky'), c2 = sky.getContext('2d'), W = 0, HH = 0, D = 1, motes = [], sparks = [];
  function fly(from, to, a, team, done) {
    var A = from.getBoundingClientRect(), B = to.getBoundingClientRect(), vis = B.width > 0 && B.bottom > 0 && B.top < innerHeight; if (still || !vis || document.hidden) { done(); return; }
    var im = el('img', 'flyer' + (a.u ? ' ult' : '')); im.src = window.paintIcon(a); im.style.cssText = 'left:' + A.left + 'px;top:' + A.top + 'px;width:' + A.width + 'px;height:' + A.width + 'px'; $('#fx').appendChild(im);
    var dx = B.left + B.width / 2 - A.left - A.width / 2, dy = B.top + B.height / 2 - A.top - A.width / 2, k = B.width / A.width, up = -Math.min(170, 60 + Math.abs(dx) * 0.16), T = a.u ? 760 : 560, t0 = performance.now(), hue = team ? '255,140,80' : '150,235,150'; burst(A.left + A.width / 2, A.top + A.width / 2, hue, a.u ? 46 : 20); if (a.u) { var f = el('div', 'flash t' + team); $('#fx').appendChild(f); setTimeout(function () { f.remove(); }, 700); }
    (function f(now) { var t = Math.min(1, (performance.now() - t0) / T), lift = Math.min(1, t / 0.28), go = Math.max(0, (t - 0.2) / 0.8), e = go * go * (3 - 2 * go), x = dx * e, y = dy * e + up * 4 * e * (1 - e) * 0.6, s = (1 + 0.55 * Math.sin(Math.PI * Math.min(1, lift * 0.5 + go * 0.5))) * (1 + (k - 1) * e); im.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + s + ') rotate(' + (e * (dx < 0 ? -1 : 1) * 360 * (a.u ? 1 : 0)) + 'deg)'; if (go > 0) for (var q = 0; q < 2; q++) sparks.push({ x: A.left + A.width / 2 + x, y: A.top + A.width / 2 + y, vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, l: 0.6, m: 0.6, c: hue, r: 2 }); if (t < 1) requestAnimationFrame(f); else { im.remove(); burst(B.left + B.width / 2, B.top + B.height / 2, hue, a.u ? 50 : 16); done(); } })();
  }
  function burst(x, y, c, n) { if (still) return; for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = 40 + Math.random() * 190, l = 0.4 + Math.random() * 0.6; sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: l, m: l, c: c, r: 1 + Math.random() * 2.2 }); } }
  function banner(a, b) { if (still) return; var d = el('div', 'banner'); d.appendChild(el('b', '', a)); d.appendChild(el('span', '', b)); $('#fx').appendChild(d); chime([392, 523, 659]); setTimeout(function () { d.remove(); }, 1500); }
  // leaves drift on the Radiant side, embers rise on the Dire side
  function mote(any) { var e = Math.random() < 0.5; return { e: e, x: e ? W * (0.55 + Math.random() * 0.5) : W * (Math.random() * 0.5 - 0.05), y: any ? Math.random() * HH : e ? HH + 10 : -12, s: e ? 0.8 + Math.random() * 2.2 : 4 + Math.random() * 7, v: e ? -(14 + Math.random() * 34) : 12 + Math.random() * 22, p: Math.random() * 6.3, c: ['#4f8a55', '#7fae5e', '#2f6b4d', '#b2c06a'][Math.random() * 4 | 0] }; }
  function size() { W = innerWidth; HH = innerHeight; D = Math.min(devicePixelRatio || 1, 1.5); sky.width = W * D; sky.height = HH * D; motes = []; for (var i = 0; i < (still ? 0 : W < 700 ? 22 : 60); i++) motes.push(mote(true)); } addEventListener('resize', size); size();
  var last = 0; function loop(n) { requestAnimationFrame(loop); if (document.hidden) return; var dt = Math.min(0.05, (n - last) / 1000 || 0.016), t = n / 1000; last = n; c2.setTransform(D, 0, 0, D, 0, 0); c2.clearRect(0, 0, W, HH);
    motes.forEach(function (m, i) { m.y += m.v * dt; m.x += Math.sin(t * 0.8 + m.p) * (m.e ? 9 : 16) * dt; if (m.y < -20 || m.y > HH + 20) motes[i] = mote(false); if (m.e) { c2.globalAlpha = 0.35 + 0.45 * Math.sin(t * 3 + m.p) * Math.sin(t * 1.3); c2.globalAlpha = Math.max(0.1, c2.globalAlpha); c2.fillStyle = '#ff9a4a'; c2.beginPath(); c2.arc(m.x, m.y, m.s, 0, 7); c2.fill(); } else { c2.save(); c2.translate(m.x, m.y); c2.rotate(t * 0.7 + m.p); c2.globalAlpha = 0.42; c2.fillStyle = m.c; c2.beginPath(); c2.moveTo(-m.s, 0); c2.quadraticCurveTo(0, -m.s * 0.75, m.s, 0); c2.quadraticCurveTo(0, m.s * 0.75, -m.s, 0); c2.fill(); c2.restore(); } });
    sparks = sparks.filter(function (s) { s.l -= dt; if (s.l <= 0) return false; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= 0.96; s.vy *= 0.96; c2.globalAlpha = s.l / s.m; c2.fillStyle = 'rgb(' + s.c + ')'; c2.beginPath(); c2.arc(s.x, s.y, s.r, 0, 7); c2.fill(); return true; }); c2.globalAlpha = 1; } if (!still) requestAnimationFrame(loop);

  /* ---- sound, off until asked for ---- */
  function tone(f, d, v, type, to) { if (!sound || !AC) return; var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); }
  function chime(a) { a.forEach(function (f, i) { setTimeout(function () { tone(f, 0.5, 0.07); }, i * 90); }); } function whoosh() { tone(240, 0.35, 0.05, 'sine', 900); } function thud(u) { tone(u ? 90 : 150, u ? 0.6 : 0.22, 0.16, 'sine', 45); if (u) chime([330, 494, 659]); }
  $('#sound').onclick = function () { sound = !sound; if (sound && !AC) { var X = window.AudioContext || window.webkitAudioContext; if (X) AC = new X(); } if (AC && AC.resume) AC.resume(); this.textContent = sound ? 'Sound on' : 'Sound off'; this.setAttribute('aria-pressed', String(sound)); if (sound) chime([523, 659]); };

  /* ---- result and team fight ---- */
  function kitCombos(p) { var r = []; p.kit.forEach(function (a, i) { p.kit.slice(i + 1).forEach(function (b) { var c = combo(a, b); if (c[0] > 0) r.push([c[0], a, b, c[1]]); }); }); return r.sort(function (x, y) { return y[0] - x[0]; }); }
  function power(p) { var v = p.kit.reduce(function (s, a) { return s + worth(a, p.hero); }, 0); kitCombos(p).slice(0, 3).forEach(function (c) { v += c[0]; }); return v; }
  function finish(g) {
    g.players.forEach(function (p) { p.pow = power(p); }); var T = [0, 1].map(function (t) { return g.players.filter(function (p) { return p.team === t; }); }), sum = T.map(function (a) { return a.reduce(function (s, p) { return s + p.pow; }, 0); }), rank = g.players.slice().sort(function (a, b) { return b.pow - a.pow; }).indexOf(g.you) + 1;
    document.body.dataset.phase = 'end'; document.body.classList.remove('mine'); $('#table').hidden = true; $('#end').hidden = false; $('#clock').hidden = true; scrollTo(0, 0);
    $('#end-h').textContent = 'Your ' + g.you.hero.n; var kc = kitCombos(g.you)[0]; $('#end-p').textContent = g.you.kit.map(function (k) { return k.n; }).join(', ') + '. ' + (kc ? 'Best combo: ' + kc[1].n + ' with ' + kc[2].n + ', because ' + kc[3] + '. ' : 'No strong combo, but solid abilities. ') + 'Your draft ranks ' + rank + ' of 10.';
    [0, 1].forEach(function (t) { var w = $('#a' + t); w.textContent = ''; T[t].forEach(function (p, i) { var d = el('article', 'fighter' + (p.you ? ' you' : '')); d.style.setProperty('--d', (i * 0.08 + t * 0.2) + 's'); d.appendChild(el('b', '', p.hero.n)); d.appendChild(el('span', 'nm', p.name)); var hp = el('div', 'hp'); hp.appendChild(el('i')); d.appendChild(hp); var k = el('div', 'kit'); p.kit.slice().sort(function (a, b) { return a.u - b.u; }).forEach(function (a) { var im = el('img', a.u ? 'ult' : ''); im.src = window.paintIcon(a); im.alt = a.n; im.title = a.n; k.appendChild(im); }); d.appendChild(k); p.card = d; w.appendChild(d); }); });
    var B = $('#bars'); B.textContent = '';[['Burst damage', function (a) { return has(a, 'nuke') ? a.p[0] : 0; }], ['Control', function (a) { return lock(a) ? 1 + a.p[1] : has(a, 'slow') || has(a, 'silence') ? 0.5 : 0; }], ['Protection', function (a) { return has(a, 'heal') || has(a, 'shield') ? 1 : 0; }], ['Attacks', function (a) { return has(a, 'hit') ? 1 : 0; }], ['Mobility', function (a) { return has(a, 'move') || has(a, 'invis') ? 1 : 0; }]].forEach(function (m) { var v = T.map(function (tm) { return tm.reduce(function (s, p) { return s + p.kit.reduce(function (q, a) { return q + m[1](a); }, 0); }, 0); }), tot = v[0] + v[1] || 1, r = el('div', 'bar'); r.appendChild(el('span', '', m[0])); var tr = el('div', 'tr'), i = el('i'); i.style.width = (v[0] / tot * 100) + '%'; tr.appendChild(i); r.appendChild(tr); r.appendChild(el('em', '', v[0] === v[1] ? 'Even' : v[0] > v[1] ? 'Radiant' : 'Dire')); B.appendChild(r); });
    $('#log').textContent = Math.abs(sum[0] - sum[1]) < 25 ? 'On paper it is even.' : 'On paper ' + (sum[0] > sum[1] ? 'Radiant' : 'Dire') + ' has the stronger draft.'; $('#fight').hidden = false; $('#fight').textContent = 'Start the team fight'; $('#fight').onclick = function () { this.hidden = true; battle(g, T); }; chime([392, 523, 659, 784]);
  }
  function battle(g, T) {
    var r = rng(g.seed + g.you.kit.reduce(function (s, a) { return s + a.n.length * 7 + a.p[0]; }, 5)), all = T[0].concat(T[1]); g.fighting = (g.fighting || 0) + 1; var id = g.fighting;
    all.forEach(function (p) { var h = p.hero; p.max = p.hp = 900 + (h.s[0] + h.g[0] * 14) * 20; p.stun = 0; p.cd = p.kit.map(function (a) { return a.u ? 3 + r() * 5 : r() * 3; }); p.next = r() * 1.2; p.sh = 0; p.card.classList.remove('dead'); p.kos = 0; bar(p); }); var t = 0, step = 0.25;
    function bar(p) { p.card.querySelector('.hp i').style.width = Math.max(0, p.hp / p.max * 100) + '%'; } function live(k) { return T[k].filter(function (p) { return p.hp > 0; }); }
    function hurt(p, d, by) { if (p.hp <= 0) return; if (p.sh > 0) d *= 0.5; p.hp -= d; bar(p); p.card.classList.remove('ow'); void p.card.offsetWidth; p.card.classList.add('ow'); if (p.hp <= 0) { p.card.classList.add('dead'); by.kos++; line = by.hero.n + ' takes down ' + p.hero.n + '.'; thud(true); } }
    var line = ''; (function tick() {
      if (!g.live || g.fighting !== id) return; var A = live(0), B = live(1); if (!A.length || !B.length || t > 60) { var w = A.length === B.length ? (A.reduce(function (s, p) { return s + p.hp; }, 0) > B.reduce(function (s, p) { return s + p.hp; }, 0) ? 0 : 1) : A.length > B.length ? 0 : 1, mvp = T[w].slice().sort(function (a, b) { return b.kos - a.kos || b.pow - a.pow; })[0]; $('#log').textContent = (w ? 'Dire' : 'Radiant') + ' wins the fight with ' + live(w).length + ' standing. ' + (w === g.you.team ? 'Your side takes it. ' : 'Not your side this time. ') + 'Best on the field: ' + mvp.hero.n + ' (' + mvp.name + ').'; $('#fight').hidden = false; $('#fight').textContent = 'Fight again'; g.seed += 1; chime(w === g.you.team ? [523, 659, 784, 1047] : [392, 330, 262]); return; }
      all.forEach(function (p) { if (p.hp <= 0) return; p.stun = Math.max(0, p.stun - step); p.sh = Math.max(0, p.sh - step); p.cd = p.cd.map(function (c) { return c - step; }); p.next -= step; if (p.stun > 0 || p.next > 0) return; var foes = live(1 - p.team), mates = live(p.team); if (!foes.length) return; var tgt = foes.slice().sort(function (a, b) { return a.hp - b.hp; })[r() < 0.6 ? 0 : r() * foes.length | 0];
        var ready = p.kit.map(function (a, i) { return i; }).filter(function (i) { return p.cd[i] <= 0 && p.kit[i].k !== 'Passive'; }); if (ready.length && r() < 0.62) { var i = ready.sort(function (x, y) { return p.kit[y].u - p.kit[x].u; })[0], a = p.kit[i]; p.cd[i] = Math.max(3, (a.p[2] || 12) * 0.45); p.next = 1.1; cast(p, a, foes, mates, tgt); }
        else { var hits = p.kit.filter(function (q) { return has(q, 'hit'); }).length, d = ((p.hero.l[0] + p.hero.l[1]) / 2 + p.hero.g[p.hero.a === 'str' ? 0 : p.hero.a === 'int' ? 2 : 1] * 14) * (1 + hits * 0.42) * (0.8 + r() * 0.4) * 0.72; hurt(tgt, d, p); p.next = 1; } });
      if (line) { $('#log').textContent = line; line = ''; } t += step; setTimeout(tick, still ? 0 : 95);
    })();
    function cast(p, a, foes, mates, tgt) { if ((has(a, 'heal') || has(a, 'shield')) && !has(a, 'nuke')) { var m = mates.slice().sort(function (x, y) { return x.hp / x.max - y.hp / y.max; })[0]; shot(p, m, a); if (has(a, 'heal')) m.hp = Math.min(m.max, m.hp + (a.u ? 520 : 280)); if (has(a, 'shield')) m.sh = 3; bar(m); return; } var hit = has(a, 'area') ? foes.slice(0, a.u ? 5 : 3) : [tgt], d = Math.min(900, a.p[0] || (a.u ? 260 : 110)); hit.forEach(function (q) { shot(p, q, a); hurt(q, d * (hit.length > 1 ? 0.62 : 1) * 0.75, p); if (lock(a)) q.stun = Math.max(q.stun, Math.min(3, a.p[1] || 1.4)); }); }
    function shot(p, q, a) { if (still) return; var A = p.card.getBoundingClientRect(), B = q.card.getBoundingClientRect(), im = el('img', 'shot'); im.src = window.paintIcon(a); im.style.left = A.left + A.width / 2 - 17 + 'px'; im.style.top = A.top + A.height / 2 - 17 + 'px'; $('#fx').appendChild(im); im.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + (B.left + B.width / 2 - A.left - A.width / 2) + 'px,' + (B.top + B.height / 2 - A.top - A.height / 2) + 'px) scale(' + (a.u ? 2 : 1.2) + ')', opacity: 0.9 }], { duration: 300, easing: 'ease-in' }).onfinish = function () { im.remove(); burst(B.left + B.width / 2, B.top + B.height / 2, p.team ? '255,140,80' : '150,235,150', a.u ? 24 : 8); }; }
  }

  /* ---- lobby and links ---- */
  function opts() { var f = $('#setup'); return { time: +f.time.value, skill: +f.skill.value }; } function lobby() { if (G) G.live = false; G = null; document.body.dataset.phase = 'lobby'; document.body.classList.remove('mine'); $('#table').hidden = $('#end').hidden = $('#clock').hidden = $('#quit').hidden = true; $('#lobby').hidden = false; }
  function fresh() { return (Math.random() * 1e9 | 0) + 1; } function hashSeed() { var m = /^#board-(\d{1,10})$/.exec(location.hash); return m ? +m[1] : 0; } var linked = hashSeed(); if (linked) $('#setup .main').textContent = 'Start the shared board';
  $('#setup').onsubmit = function (e) { e.preventDefault(); start(linked || fresh(), opts()); linked = 0; this.querySelector('.main').textContent = 'Start the draft'; }; $('#daily').onclick = function () { var d = new Date(); start(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), opts()); };
  $('#quit').onclick = lobby; $('#again').onclick = function () { start(fresh(), opts()); }; $('#share').onclick = function () { var b = this, u = location.href.split('#')[0] + '#board-' + G.base; function ok(t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy link to this board'; }, 1800); } navigator.clipboard.writeText(u).then(function () { ok('Link copied'); }, function () { ok(u); }); };
  var st = start; start = function (s, o) { st(s, o); G.base = s; }; // eslint-disable-line no-func-assign
})();
