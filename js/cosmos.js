/* Deep-field sky: twinkling stars in three depth layers, the odd shooting star,
   and window.cosmosIgnite(x, y, hit) for the burst when a star in the constellation lights up. */
(function () {
  'use strict';
  var sky = document.getElementById('sky'), fxc = document.getElementById('fx');
  if (!sky || !sky.getContext) return;
  var sctx = sky.getContext('2d'), fctx = fxc ? fxc.getContext('2d') : null;
  var W = 0, H = 0, DPR = 1, stars = [], meteors = [], effects = [];
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var C = {};

  function readColours() {
    var cs = getComputedStyle(document.documentElement);
    function v(n, d) { return (cs.getPropertyValue(n) || '').trim() || d; }
    C.star = v('--star', '#fff'); C.starAlpha = parseFloat(v('--star-alpha', '.9')) || .9;
    C.hit = v('--hit', '#2FF5D0'); C.spike = v('--spike', '#ffffff'); C.miss = v('--miss', '#FF5C8A');
    C.r1 = v('--rim1', '#FF3DAA'); C.r2 = v('--rim2', '#7B2FFF'); C.r3 = v('--accent2', '#00E5FF'); C.r4 = v('--rim4', '#FF8A00');
  }

  function makeStars() {
    stars = [];
    var n = Math.min(160, Math.round(W * H / 8000));
    for (var i = 0; i < n; i++) {
      var depth = Math.random();
      var tint = Math.random();
      stars.push({
        x: Math.random(), y: Math.random(), depth: depth,
        r: 0.4 + depth * depth * 1.5, a: 0.25 + depth * 0.75,
        tw: 0.6 + Math.random() * 2.2, ph: Math.random() * 6.28,
        tint: tint < 0.08 ? 'r1' : tint < 0.16 ? 'r3' : tint < 0.21 ? 'r4' : null
      });
    }
  }

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    [sky, fxc].forEach(function (c) { if (c) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); } });
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (fctx) fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    makeStars();
    if (reduce) drawSky(0);
  }

  function drawSky(t) {
    sctx.clearRect(0, 0, W, H);
    var sy = window.scrollY || 0;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var y = (s.y * H - sy * s.depth * 0.08) % H; if (y < 0) y += H;
      var tw = reduce ? 1 : 0.65 + 0.35 * Math.sin(t / 1000 * s.tw + s.ph);
      sctx.globalAlpha = C.starAlpha * s.a * tw;
      sctx.fillStyle = s.tint ? C[s.tint] : C.star;
      sctx.beginPath(); sctx.arc(s.x * W, y, s.r, 0, 6.283); sctx.fill();
      if (s.r > 1.5 && !reduce) { // a few bright stars get tiny cross glints
        sctx.globalAlpha *= 0.5; sctx.fillRect(s.x * W - s.r * 3, y - 0.3, s.r * 6, 0.6); sctx.fillRect(s.x * W - 0.3, y - s.r * 3, 0.6, s.r * 6);
      }
    }
    // shooting stars
    for (var m = 0; m < meteors.length; m++) {
      var me = meteors[m], p = (t - me.t0) / me.dur;
      if (p < 0 || p > 1) continue;
      var hx = me.x + me.dx * p, hy = me.y + me.dy * p;
      var tx = hx - me.dx * 0.18, ty = hy - me.dy * 0.18;
      var g = sctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, me.c);
      sctx.globalAlpha = Math.sin(p * Math.PI) * C.starAlpha;
      sctx.strokeStyle = g; sctx.lineWidth = 1.8; sctx.lineCap = 'round';
      sctx.beginPath(); sctx.moveTo(tx, ty); sctx.lineTo(hx, hy); sctx.stroke();
    }
    sctx.globalAlpha = 1;
  }

  function drawFx(t) {
    if (!fctx) return;
    fctx.clearRect(0, 0, W, H);
    effects = effects.filter(function (e) { return t - e.t0 < e.dur; });
    for (var i = 0; i < effects.length; i++) {
      var e = effects[i], p = (t - e.t0) / e.dur, ease = 1 - Math.pow(1 - p, 3);
      if (e.hit) {
        // shockwave rings
        for (var k = 0; k < 2; k++) {
          var pr = Math.max(0, ease - k * 0.12);
          fctx.globalAlpha = (1 - p) * 0.9;
          fctx.strokeStyle = k ? C.r1 : C.hit; fctx.lineWidth = 2.5 - k;
          fctx.beginPath(); fctx.arc(e.x, e.y, 10 + pr * (110 + k * 40), 0, 6.283); fctx.stroke();
        }
        // six diffraction spikes, plus the faint horizontal pair a JWST image shows
        var L = 26 + Math.sin(Math.min(1, p * 2) * Math.PI) * 70;
        fctx.globalAlpha = (1 - p);
        fctx.strokeStyle = C.spike; fctx.lineWidth = 1.6; fctx.lineCap = 'round';
        for (var a = 0; a < 6; a++) {
          var ang = a * Math.PI / 3 + Math.PI / 2;
          fctx.beginPath(); fctx.moveTo(e.x, e.y); fctx.lineTo(e.x + Math.cos(ang) * L, e.y + Math.sin(ang) * L); fctx.stroke();
        }
        fctx.globalAlpha = (1 - p) * 0.5; fctx.lineWidth = 1;
        fctx.beginPath(); fctx.moveTo(e.x - L * 0.5, e.y); fctx.lineTo(e.x + L * 0.5, e.y); fctx.stroke();
        // core flash
        var rg = fctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, 34);
        rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.4, C.hit); rg.addColorStop(1, 'rgba(0,0,0,0)');
        fctx.globalAlpha = (1 - p); fctx.fillStyle = rg; fctx.beginPath(); fctx.arc(e.x, e.y, 34, 0, 6.283); fctx.fill();
      } else {
        // collapse: a ring falling inward, like a star that didn't make it
        fctx.globalAlpha = (1 - p) * 0.8; fctx.strokeStyle = C.miss; fctx.lineWidth = 2;
        fctx.beginPath(); fctx.arc(e.x, e.y, 46 * (1 - ease) + 2, 0, 6.283); fctx.stroke();
      }
      // particles
      for (var j = 0; j < e.parts.length; j++) {
        var q = e.parts[j], d = e.hit ? ease * q.s : (1 - ease) * q.s;
        fctx.globalAlpha = (1 - p) * (e.hit ? 1 : 0.7);
        fctx.fillStyle = q.c;
        fctx.beginPath(); fctx.arc(e.x + Math.cos(q.a) * d, e.y + Math.sin(q.a) * d, q.r, 0, 6.283); fctx.fill();
      }
    }
    fctx.globalAlpha = 1;
  }

  window.cosmosIgnite = function (x, y, hit) {
    if (reduce) return;
    var parts = [], n = hit ? 46 : 14, cols = hit ? [C.hit, '#ffffff', C.r1, C.r4, C.r3] : [C.miss];
    for (var i = 0; i < n; i++) parts.push({ a: Math.random() * 6.283, s: (hit ? 40 : 20) + Math.random() * (hit ? 150 : 40), r: 0.8 + Math.random() * 2, c: cols[i % cols.length] });
    effects.push({ x: x, y: y, hit: hit, t0: performance.now(), dur: hit ? 1500 : 900, parts: parts });
  };
  window.cosmosRefresh = function () { readColours(); if (reduce) drawSky(0); };

  var running = !reduce, last = 0, nextMeteor = 3000;
  function frame(t) {
    if (!running) return;
    if (t - last > 30) {
      last = t;
      if (t > nextMeteor) {
        var fromLeft = Math.random() < 0.5;
        meteors.push({ x: fromLeft ? Math.random() * W * 0.5 : W * (0.5 + Math.random() * 0.5), y: Math.random() * H * 0.4,
          dx: (fromLeft ? 1 : -1) * (W * 0.35 + Math.random() * W * 0.2), dy: H * (0.18 + Math.random() * 0.2),
          t0: t, dur: 900 + Math.random() * 600, c: [C.star, C.r3, C.r1][Math.floor(Math.random() * 3)] });
        meteors = meteors.filter(function (m) { return t - m.t0 < m.dur; });
        nextMeteor = t + 4000 + Math.random() * 7000;
      }
      drawSky(t); drawFx(t);
    }
    requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) running = false;
    else if (!reduce && !running) { running = true; requestAnimationFrame(frame); }
  });
  window.addEventListener('resize', resize);
  if (reduce) window.addEventListener('scroll', function () { drawSky(0); }, { passive: true });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', window.cosmosRefresh);
  }
  readColours(); resize();
  if (running) requestAnimationFrame(frame);
})();
