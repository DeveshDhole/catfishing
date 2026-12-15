/* Classified: game logic. DATA rows are [title, categories[], acceptedNames[], isPerson]. */
(function () {
  'use strict';
  var DATA = window.CLASSIFIED_DATA || [];
  var PER = 10, SETS = Math.floor(DATA.length / PER);
  var EPOCH = Date.UTC(2026, 11, 15);              // puzzle No. 1
  var KEY = 'classified-history-v2';
  var THEME_KEY = 'classified-theme';

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function todayIndex() { var d = new Date(); return Math.max(0, Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - EPOCH) / 86400000)); }
  function itemsFor(day) { var s = (day % SETS) * PER, a = []; for (var k = 0; k < PER; k++) a.push(s + k); return a; }
  function dateOf(day) { return new Date(EPOCH + day * 86400000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); }
  function norm(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s*\(.*?\)\s*/g, ' ').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function noThe(s) { return s.indexOf('the ') === 0 ? s.slice(4) : s; }
  function lev(a, b) { var m = a.length, n = b.length, p = [], i, j; for (j = 0; j <= n; j++) p[j] = j; for (i = 1; i <= m; i++) { var c = [i]; for (j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
  function isCorrect(guess, ix) {
    var row = DATA[ix], g = noThe(norm(guess));
    if (!g) return false;
    var names = [norm(row[0])].concat(row[2]).map(noThe);
    if (names.indexOf(g) !== -1) return true;
    if (row[3]) { var sur = norm(row[0]).split(' ').pop(); if (sur.length >= 4 && g === sur) return true; }
    var tol = g.length >= 8 ? 2 : (g.length >= 5 ? 1 : 0);
    if (tol) for (var i = 0; i < names.length; i++) { var a = names[i]; if (Math.abs(a.length - g.length) <= tol && lev(a, g) <= tol) return true; }
    return false;
  }
  function wiki(t) { return 'https://en.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_')); }
  function scoreOf(s) { return s.results.filter(Boolean).length; }
  function dotsHTML(r) { return r.map(function (x) { return '<span class="dot ' + (x ? 'h' : '') + '"></span>'; }).join(''); }

  /* ---------- storage (browser only, like cookies) ---------- */
  var store = { days: {} };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.days) store = saved; } catch (e) {}
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }

  /* ---------- theme ---------- */
  var themes = ['auto', 'light', 'dark'], theme = 'auto';
  try { theme = localStorage.getItem(THEME_KEY) || 'auto'; } catch (e) {}
  function applyTheme() {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
    $('themeBtn').textContent = theme.charAt(0).toUpperCase() + theme.slice(1);
    $('themeBtn').setAttribute('aria-label', 'Theme: ' + theme + '. Tap to change.');
    if (window.chamberRefresh) window.chamberRefresh();
  }
  $('themeBtn').addEventListener('click', function () {
    theme = themes[(themes.indexOf(theme) + 1) % themes.length];
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    applyTheme();
  });

  /* ---------- game state ---------- */
  var today = todayIndex();
  var game;
  function openDay(day) {
    if (!store.days[day]) store.days[day] = { i: 0, results: [], guesses: [], revealed: false };
    game = { mode: 'daily', day: day, items: itemsFor(day), s: store.days[day] };
  }
  function openPractice() {
    var r = mulberry32(Date.now() & 0x7fffffff), avoid = {}, pick = [];
    itemsFor(today).forEach(function (i) { avoid[i] = 1; });
    while (pick.length < PER) { var ix = Math.floor(r() * DATA.length); if (!avoid[ix] && pick.indexOf(ix) === -1) pick.push(ix); }
    game = { mode: 'practice', items: pick, s: { i: 0, results: [], guesses: [], revealed: false } };
  }
  function save() { if (game.mode === 'daily') persist(); }
  function finished() { return game.s.i >= PER; }

  /* ---------- detector (hexagonal cells) ---------- */
  function renderDetector() {
    var s = game.s, html = '';
    for (var r = 0; r < 2; r++) {
      html += '<div class="hrow">';
      for (var c = 0; c < 5; c++) {
        var k = r * 5 + c, cls = 'cw', sym = '?', label = 'Article ' + (k + 1) + ': not played yet';
        if (k < s.results.length) { cls += s.results[k] ? ' hit' : ' miss'; sym = s.results[k] ? '✓' : '✗'; label = 'Article ' + (k + 1) + ': ' + (s.results[k] ? 'correct' : 'missed'); }
        else if (k === s.i) { cls += ' current'; label = 'Article ' + (k + 1) + ': current'; }
        html += '<div class="' + cls + '" data-cell="' + k + '" role="img" aria-label="' + label + '"><div class="cell"><div class="in"><span class="num">' + (k + 1) + '</span><span class="sym" aria-hidden="true">' + sym + '</span></div></div></div>';
      }
      html += '</div>';
    }
    $('honey').innerHTML = html;
    $('progress').textContent = finished() ? 'All ten done' : 'Article ' + Math.min(s.i + 1, PER) + ' of ' + PER;
    $('score').textContent = scoreOf(s) + ' correct';
    $('sub').textContent = game.mode === 'daily'
      ? 'No. ' + (game.day + 1) + ', ' + dateOf(game.day) + (game.day !== today ? ' (from the archive)' : '')
      : 'Practice set, not saved';
  }
  function burstAt(k, hit) {
    var el = document.querySelector('[data-cell="' + k + '"]');
    if (!el || !window.chamberBurst) return;
    var b = el.getBoundingClientRect();
    window.chamberBurst(b.left + b.width / 2, b.top + b.height / 2, hit);
  }

  /* ---------- screens ---------- */
  function catsHTML(cats) { return cats.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join(''); }
  function renderQuestion() {
    var cats = DATA[game.items[game.s.i]][1];
    $('stage').innerHTML =
      '<div class="qhead"><h2>What’s this article?</h2><span class="muted">' + cats.length + ' categories</span></div>' +
      '<p class="hint">Wikipedia files it under all of these.</p>' +
      '<ul class="cats">' + catsHTML(cats) + '</ul>' +
      '<form id="gform" autocomplete="off">' +
      '<label class="small" for="guess">Your guess</label>' +
      '<input type="text" id="guess" autocapitalize="off" spellcheck="false" placeholder="e.g. Neptune">' +
      '<button class="primary" type="submit">Guess</button>' +
      '<button type="button" id="skip">Skip</button>' +
      '</form><p class="err" id="err"></p>';
    $('gform').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('guess').value.trim();
      if (!v) { $('err').textContent = 'Type a guess, or skip this one.'; $('guess').focus(); return; }
      answer(v);
    });
    $('skip').addEventListener('click', function () { answer(null); });
    $('guess').focus({ preventScroll: true });
  }
  function answer(g) {
    var k = game.s.results.length, ok = g !== null && isCorrect(g, game.items[game.s.i]);
    game.s.results.push(ok); game.s.guesses.push(g); game.s.revealed = true;
    save(); render(); burstAt(k, ok);
  }
  function renderVerdict() {
    var s = game.s, k = s.results.length - 1, row = DATA[game.items[k]], ok = s.results[k], g = s.guesses[k];
    var lab = ok ? 'Correct' : (g === null ? 'Skipped' : 'Not this time');
    $('stage').innerHTML =
      '<ul class="cats" aria-label="Categories">' + catsHTML(row[1]) + '</ul>' +
      '<div class="verdict ' + (ok ? 'ok' : 'no') + '"><p class="lab">' + lab + '</p>' +
      '<p class="title">' + esc(row[0]) + '</p>' +
      (!ok && g !== null ? '<p class="muted" style="margin:0 0 6px">You guessed “' + esc(g) + '”.</p>' : '') +
      '<a href="' + wiki(row[0]) + '" target="_blank" rel="noopener">Read the article on Wikipedia</a></div>' +
      '<div class="row"><button class="primary" id="next" type="button">' + (k === PER - 1 ? 'See your result' : 'Next article') + '</button></div>';
    $('next').addEventListener('click', function () { s.i++; s.revealed = false; save(); render(); });
    $('next').focus({ preventScroll: true });
  }
  function shareText() {
    var s = game.s;
    function row(r) { return r.map(function (x) { return x ? '🟩' : '⬛'; }).join(''); }
    var head = game.mode === 'daily' ? 'Classified No. ' + (game.day + 1) + ': ' + scoreOf(s) + '/10' : 'Classified practice: ' + scoreOf(s) + '/10';
    var url = location.href.split('#')[0].split('?')[0];
    return head + '\n' + row(s.results.slice(0, 5)) + '\n' + row(s.results.slice(5, 10)) + '\n' + url;
  }
  function untilNext() { var d = new Date(), ms = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - d.getTime(); return Math.floor(ms / 3600000) + ' h ' + Math.floor(ms % 3600000 / 60000) + ' min'; }
  var timer = null;
  function renderFinal() {
    var s = game.s, daily = game.mode === 'daily';
    var list = game.items.map(function (ix, k) { return '<li><a href="' + wiki(DATA[ix][0]) + '" target="_blank" rel="noopener">' + esc(DATA[ix][0]) + '</a>' + (s.results[k] ? '' : ' <span class="muted">(missed)</span>') + '</li>'; }).join('');
    var note = daily ? (game.day === today ? 'Tomorrow’s set arrives in <span id="cd">' + untilNext() + '</span>.' : 'Archive puzzle from ' + dateOf(game.day) + '.') : 'Practice sets aren’t saved to your stats.';
    $('stage').innerHTML =
      '<p class="score-big">' + scoreOf(s) + '<small> / 10</small></p>' +
      '<p class="muted" style="margin:6px 0 0">' + note + '</p>' +
      '<pre class="share" id="share">' + esc(shareText()) + '</pre>' +
      '<div class="row"><button class="primary" type="button" id="copy">Copy result</button>' +
      '<button type="button" id="practice">Play a practice set</button>' +
      (game.mode === 'practice' || game.day !== today ? '<button type="button" id="back">Back to today’s puzzle</button>' : '') + '</div>' +
      '<p class="err" id="copymsg" role="status"></p>' +
      (daily ? '<h3>Compare with a friend</h3><p class="hint" style="margin-bottom:8px">Paste the result a friend shared with you.</p>' +
        '<textarea id="friend" aria-label="Friend’s shared result" placeholder="Classified No. ' + (game.day + 1) + ': 7/10"></textarea>' +
        '<div class="row" style="margin-top:8px"><button type="button" id="cmpBtn">Compare</button></div><div id="cmpOut" aria-live="polite"></div>' : '') +
      '<h3>' + (daily ? 'This puzzle’s articles' : 'This set’s articles') + '</h3><ol class="list">' + list + '</ol>';
    $('copy').addEventListener('click', function () {
      var m = $('copymsg');
      function selectIt() { var r = document.createRange(); r.selectNodeContents($('share')); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); m.style.color = 'var(--muted)'; m.textContent = 'Copying isn’t allowed here, so the result is selected. Copy it from your keyboard or menu.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shareText()).then(function () { m.style.color = 'var(--hit)'; m.textContent = 'Copied. Paste it into your chat.'; }, selectIt);
      else selectIt();
    });
    $('practice').addEventListener('click', function () { openPractice(); render(); window.scrollTo(0, 0); });
    if ($('back')) $('back').addEventListener('click', function () { openDay(today); render(); window.scrollTo(0, 0); });
    if ($('cmpBtn')) $('cmpBtn').addEventListener('click', compare);
    clearInterval(timer);
    if (daily && game.day === today) timer = setInterval(function () { var c = $('cd'); if (c) c.textContent = untilNext(); }, 30000);
  }
  function compare() {
    var txt = $('friend').value, out = $('cmpOut');
    var m = txt.match(/Classified No\.\s*(\d+):\s*(\d+)\s*\/\s*10/);
    if (!m) { out.innerHTML = '<p class="err">That doesn’t look like a Classified result. Paste the whole message, starting with “Classified No.”.</p>'; return; }
    var no = +m[1], theirs = +m[2], mine = scoreOf(game.s);
    if (no !== game.day + 1) { out.innerHTML = '<p class="err">That result is for No. ' + no + ', but you’re looking at No. ' + (game.day + 1) + '.</p>'; return; }
    var marks = (txt.match(/🟩|⬛/g) || []).map(function (x) { return x === '🟩'; }).slice(0, 10);
    var verdict = mine > theirs ? 'You win this one.' : (mine < theirs ? 'Your friend wins this one.' : 'It’s a draw.');
    out.innerHTML = '<div class="cmp"><b>You</b><div>' + dotsHTML(game.s.results) + ' ' + mine + '/10</div><b>Friend</b><div>' + (marks.length === 10 ? dotsHTML(marks) : '') + ' ' + theirs + '/10</div></div>' +
      '<p style="margin:10px 0 0;font-weight:600">' + verdict + '</p>';
  }

  /* ---------- stats, archive, backup ---------- */
  function completedDays() {
    return Object.keys(store.days).map(Number).filter(function (d) { var s = store.days[d]; return s && s.results && s.results.length >= PER; }).sort(function (a, b) { return b - a; });
  }
  function renderStats() {
    var days = completedDays(), played = days.length, scores = days.map(function (d) { return scoreOf(store.days[d]); });
    var avg = played ? (scores.reduce(function (a, b) { return a + b; }, 0) / played).toFixed(1) : '–';
    var set = {}; days.forEach(function (d) { set[d] = 1; });
    var cur = 0, start = set[today] ? today : today - 1; while (set[start - cur]) cur++;
    var best = 0; days.forEach(function (d) { if (!set[d - 1]) { var n = 0; while (set[d + n]) n++; best = Math.max(best, n); } });
    var dist = []; for (var i = 0; i <= 10; i++) dist.push(0); scores.forEach(function (x) { dist[x]++; });
    var mx = Math.max.apply(null, [1].concat(dist)), bars = '';
    for (var k = 10; k >= 0; k--) bars += '<div class="bar"><span>' + k + '</span><i style="width:' + (dist[k] / mx * 100) + '%"></i><em>' + dist[k] + '</em></div>';
    var rows = days.slice(0, 90).map(function (d) { var s = store.days[d]; return '<tr><td>No. ' + (d + 1) + '</td><td>' + dateOf(d) + '</td><td>' + scoreOf(s) + '/10</td><td class="dots">' + dotsHTML(s.results) + '</td></tr>'; }).join('');
    $('statsBody').innerHTML =
      '<div class="statgrid"><div class="stat"><b>' + played + '</b><span>Puzzles played</span></div><div class="stat"><b>' + avg + '</b><span>Average score</span></div>' +
      '<div class="stat"><b>' + cur + '</b><span>Current streak</span></div><div class="stat"><b>' + best + '</b><span>Best streak</span></div></div>' +
      '<h3 style="margin-top:4px">Score distribution</h3><div class="bars" aria-label="How many puzzles you finished with each score">' + bars + '</div>' +
      '<h3>History</h3>' + (played ? '<table><thead><tr><th>Puzzle</th><th>Date</th><th>Score</th><th>Result</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="muted">Finish a puzzle to start your history.</p>') +
      '<div class="backup"><h3>Move your history to another device</h3>' +
      '<p class="hint">Copy this code, then paste it into Classified on your other device and tap Restore.</p>' +
      '<div class="row" style="margin-top:0"><button type="button" id="bkCopy">Copy backup code</button></div>' +
      '<textarea id="bkIn" aria-label="Backup code to restore" placeholder="Paste a backup code here" style="margin-top:10px"></textarea>' +
      '<div class="row" style="margin-top:8px"><button type="button" id="bkRestore">Restore</button></div><p class="err" id="bkMsg" role="status"></p></div>';
    $('bkCopy').addEventListener('click', function () {
      var code = btoa(unescape(encodeURIComponent(JSON.stringify(store))));
      var msg = $('bkMsg');
      function show() { $('bkIn').value = code; $('bkIn').select(); msg.style.color = 'var(--muted)'; msg.textContent = 'Copying isn’t allowed here, so the code is selected in the box. Copy it from your keyboard or menu.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { msg.style.color = 'var(--hit)'; msg.textContent = 'Backup code copied.'; }, show); else show();
    });
    $('bkRestore').addEventListener('click', function () {
      var msg = $('bkMsg');
      try {
        var data = JSON.parse(decodeURIComponent(escape(atob($('bkIn').value.trim()))));
        if (!data || !data.days) throw new Error('bad');
        Object.keys(data.days).forEach(function (d) {
          var inc = data.days[d], mine = store.days[d];
          if (inc && inc.results && (!mine || (inc.results.length > mine.results.length))) store.days[d] = inc;
        });
        persist(); openDay(game && game.mode === 'daily' ? game.day : today); render(); renderStats();
        $('bkMsg').style.color = 'var(--hit)'; $('bkMsg').textContent = 'History restored.';
      } catch (e) { msg.style.color = 'var(--miss)'; msg.textContent = 'That code didn’t work. Copy the whole code from your other device and try again.'; }
    });
  }
  function renderArchive() {
    var html = '';
    for (var d = today; d >= 0; d--) {
      var s = store.days[d], done = s && s.results && s.results.length >= PER;
      var status = done ? scoreOf(s) + '/10' : (s && s.results && s.results.length ? 'In progress' : 'Not played');
      html += '<button type="button" class="' + (done ? 'done' : '') + '" data-day="' + d + '">No. ' + (d + 1) + '<span>' + dateOf(d) + '</span><span>' + status + '</span></button>';
    }
    $('archBody').innerHTML = html;
    Array.prototype.forEach.call($('archBody').querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () { openDay(+b.getAttribute('data-day')); render(); $('archive').close(); window.scrollTo(0, 0); });
    });
  }

  /* ---------- wiring ---------- */
  function render() {
    renderDetector();
    if (finished()) renderFinal();
    else if (game.s.revealed) renderVerdict();
    else renderQuestion();
  }
  $('openHelp').addEventListener('click', function () { $('help').showModal(); });
  $('openStats').addEventListener('click', function () { renderStats(); $('stats').showModal(); });
  $('openArchive').addEventListener('click', function () { renderArchive(); $('archive').showModal(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) { b.addEventListener('click', function () { b.closest('dialog').close(); }); });

  applyTheme();
  openDay(today);
  render();
  try {
    if (!localStorage.getItem(KEY + '-seen') && completedDays().length === 0 && game.s.results.length === 0) {
      $('help').showModal(); localStorage.setItem(KEY + '-seen', '1');
    }
  } catch (e) {}
})();
