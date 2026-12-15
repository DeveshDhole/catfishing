/* Bubble-chamber background: charged particles curling in a magnetic field,
   drawn as trails of tiny bubbles. Exposes window.chamberBurst(x, y, hit). */
(function () {
  'use strict';
  var canvas = document.getElementById('chamber');
  var fxCanvas = document.getElementById('fx');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var fx = fxCanvas ? fxCanvas.getContext('2d') : ctx;
  var bursts = [];
  var W = 0, H = 0, DPR = 1;
  var tracks = [];
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var palette = [];
  var bubbleAlpha = 0.6;

  function readColours() {
    var cs = getComputedStyle(document.documentElement);
    palette = [cs.getPropertyValue('--track-a').trim() || '#62E0F0',
               cs.getPropertyValue('--track-b').trim() || '#FF7AC6',
               cs.getPropertyValue('--track-c').trim() || '#FFD166'];
    bubbleAlpha = parseFloat(cs.getPropertyValue('--bubble-alpha')) || 0.6;
    window.__chamberHit = cs.getPropertyValue('--hit').trim() || '#5DF0BE';
    window.__chamberMiss = cs.getPropertyValue('--miss').trim() || '#FF8B70';
  }

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    [canvas, fxCanvas].forEach(function (c) { if (c) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); } });
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (fx !== ctx) fx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (reduceMotion) drawStatic();
  }

  // Build a track as a list of bubble positions. Speed decays, so curvature tightens: a spiral.
  function makeTrack(x, y, angle, speed, curl, decay, colour, life, size) {
    var pts = [], vx = Math.cos(angle) * speed, vy = Math.sin(angle) * speed;
    var step = 0, s = speed;
    while (s > 0.35 && pts.length < 420) {
      var a = curl / Math.max(s, 0.4);              // tighter turns as the particle slows
      var c = Math.cos(a), sn = Math.sin(a);
      var nvx = vx * c - vy * sn, nvy = vx * sn + vy * c;
      vx = nvx * decay; vy = nvy * decay; s = Math.hypot(vx, vy);
      x += vx; y += vy; step++;
      if (step % 2 === 0) pts.push([x + (Math.random() - 0.5) * 0.8, y + (Math.random() - 0.5) * 0.8]);
      if (x < -80 || x > W + 80 || y < -80 || y > H + 80) break;
    }
    return { pts: pts, colour: colour, born: performance.now(), grow: life * 0.35, life: life, size: size || 1.6 };
  }

  function spawnAmbient(now) {
    var r = Math.random();
    var colour = palette[Math.floor(Math.random() * palette.length)];
    var edge = Math.floor(Math.random() * 4), x, y, ang;
    if (edge === 0) { x = Math.random() * W; y = -10; ang = Math.PI / 2 + (Math.random() - 0.5); }
    else if (edge === 1) { x = W + 10; y = Math.random() * H; ang = Math.PI + (Math.random() - 0.5); }
    else if (edge === 2) { x = Math.random() * W; y = H + 10; ang = -Math.PI / 2 + (Math.random() - 0.5); }
    else { x = -10; y = Math.random() * H; ang = (Math.random() - 0.5); }
    if (r < 0.45) {
      // fast, gently curving track crossing the chamber
      tracks.push(makeTrack(x, y, ang, 7 + Math.random() * 4, (Math.random() < 0.5 ? -1 : 1) * 0.02, 0.9995, colour, 7000));
    } else if (r < 0.8) {
      // slow particle that spirals in
      var sx = Math.random() * W, sy = Math.random() * H;
      tracks.push(makeTrack(sx, sy, Math.random() * Math.PI * 2, 4 + Math.random() * 2, (Math.random() < 0.5 ? -1 : 1) * 0.12, 0.985, colour, 6500));
    } else {
      // neutral decay: two oppositely charged tracks from one vertex
      var vx = W * (0.15 + Math.random() * 0.7), vy = H * (0.15 + Math.random() * 0.7), a = Math.random() * Math.PI * 2;
      tracks.push(makeTrack(vx, vy, a - 0.35, 4.5, 0.09, 0.988, palette[1], 6500));
      tracks.push(makeTrack(vx, vy, a + 0.35, 4.5, -0.09, 0.988, palette[2], 6500));
    }
  }

  function drawTrack(t, now, c) {
    c = c || ctx;
    var age = now - t.born;
    var shown = Math.min(t.pts.length, Math.floor(t.pts.length * Math.min(1, age / t.grow)));
    var fade = age > t.life * 0.6 ? Math.max(0, 1 - (age - t.life * 0.6) / (t.life * 0.4)) : 1;
    if (shown <= 0 || fade <= 0) return;
    c.fillStyle = t.colour;
    for (var i = 0; i < shown; i++) {
      var p = t.pts[i];
      c.globalAlpha = Math.min(1, bubbleAlpha * (t.boost || 1)) * fade * (0.45 + 0.55 * (i / shown));
      c.beginPath(); c.arc(p[0], p[1], t.size, 0, 6.283); c.fill();
    }
    c.globalAlpha = 1;
  }

  var last = 0, nextSpawn = 0, running = true;
  function frame(now) {
    if (!running) return;
    if (now - last > 33) {
      last = now;
      if (now > nextSpawn && tracks.length < 9) { spawnAmbient(now); nextSpawn = now + 900 + Math.random() * 1500; }
      ctx.clearRect(0, 0, W, H);
      tracks = tracks.filter(function (t) { return now - t.born < t.life; });
      for (var i = 0; i < tracks.length; i++) drawTrack(tracks[i], now, ctx);
      if (fx !== ctx) fx.clearRect(0, 0, W, H);
      bursts = bursts.filter(function (t) { return now - t.born < t.life; });
      for (var j = 0; j < bursts.length; j++) drawTrack(bursts[j], now, fx);
    }
    requestAnimationFrame(frame);
  }

  function drawStatic() {
    ctx.clearRect(0, 0, W, H);
    var saved = tracks; tracks = [];
    for (var i = 0; i < 6; i++) spawnAmbient(0);
    var now = performance.now();
    tracks.forEach(function (t) { t.born = now - t.grow; t.life = 1e12; drawTrack(t, now); });
    tracks = saved;
  }

  // Burst of curling tracks from a point (a correct answer lights up the detector cell).
  window.chamberBurst = function (x, y, hit) {
    if (reduceMotion) return;
    var n = hit ? 12 : 3;
    var colour = hit ? window.__chamberHit : window.__chamberMiss;
    for (var i = 0; i < n; i++) {
      var ang = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      var sp = hit ? 3.5 + Math.random() * 3 : 1.8 + Math.random();
      var curl = (Math.random() < 0.5 ? -1 : 1) * (0.08 + Math.random() * 0.1);
      var t = makeTrack(x, y, ang, sp, curl, 0.982, i % 3 === 0 && hit ? palette[2] : colour, hit ? 2600 : 1600, 1.6);
      t.grow = 700; t.boost = 1.4;
      bursts.push(t);
    }
  };

  window.chamberRefresh = function () { readColours(); if (reduceMotion) drawStatic(); };

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { running = false; }
    else if (!running && !reduceMotion) { running = true; requestAnimationFrame(frame); }
  });
  window.addEventListener('resize', resize);
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', function () { window.chamberRefresh(); });
  }

  readColours(); resize();
  if (!reduceMotion) { for (var k = 0; k < 4; k++) spawnAmbient(0); requestAnimationFrame(frame); }
})();
