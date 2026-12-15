/* "On this night": things that belong to each puzzle's date.
   - NASA Astronomy Picture of the Day (needs internet; works on GitHub Pages).
   - Scientists born on this day and science events, from Wikipedia's "On this day" feed.
   window.renderToday(dayIndex) is called by game.js whenever a puzzle opens. */
(function () {
  'use strict';
  // Get a free personal key at https://api.nasa.gov (it takes a minute) and paste it here.
  // DEMO_KEY works too, but is limited to a few dozen requests per hour.
  var NASA_API_KEY = 'DEMO_KEY';

  var EPOCH = Date.UTC(2026, 11, 15);
  var SCIENTIST = /(physicist|astronomer|astrophysicist|cosmologist|chemist|biochemist|mathematician|biologist|geneticist|scientist|geologist|naturalist|botanist|zoologist|astronaut|cosmonaut|meteorologist|palaeontologist|paleontologist|statistician|physician|inventor|engineer)/i;
  var SCIENCE_EVENT = /\b(launch(es|ed)?|spacecraft|space station|space probe|satellite|telescope|comet|asteroid|meteor(ite)?|planet|lunar|Moon|Mars|Venus|Jupiter|Saturn|Mercury|Neptune|Uranus|orbit(s|ed)?|eclipse|supernova|galaxy|discover(s|ed|y)|chemical element|vaccine|antibiotic|genome|nuclear|reactor|physicist|chemist|astronomer|experiment|Nobel Prize)\b/i;
  var SCIENCE_ACRONYM = /\b(NASA|ESA|DNA|ISS|CERN)\b/;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateParts(day) { var d = new Date(EPOCH + day * 86400000); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; }
  function iso(p) { return p.y + '-' + pad(p.m) + '-' + pad(p.d); }
  function cacheGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function cacheSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function fetchJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }

  /* ---------- NASA Astronomy Picture of the Day ---------- */
  function apodFor(p) {
    var key = 'tbp-apod-' + iso(p), hit = cacheGet(key);
    if (hit) return Promise.resolve(hit);
    var url = 'https://api.nasa.gov/planetary/apod?thumbs=true&api_key=' + encodeURIComponent(NASA_API_KEY) + '&date=' + iso(p);
    return fetchJSON(url).then(function (d) { cacheSet(key, d); return d; });
  }
  function apodPage(dateStr) { var s = dateStr.replace(/-/g, '').slice(2); return 'https://apod.nasa.gov/apod/ap' + s + '.html'; }
  function excerpt(t, n) { if (!t) return ''; if (t.length <= n) return t; var cut = t.slice(0, n); var dot = cut.lastIndexOf('. '); return (dot > n * 0.5 ? cut.slice(0, dot + 1) : cut.replace(/\s+\S*$/, '') + '…'); }
  function renderApod(d) {
    var box = $('apod'); if (!box) return;
    var img = d.media_type === 'image' ? d.url : (d.thumbnail_url || '');
    var credit = d.copyright ? 'Image: ' + d.copyright.replace(/\s+/g, ' ').trim() : 'Image: NASA';
    box.innerHTML =
      (img ? '<a class="apod-img" href="' + esc(apodPage(d.date)) + '" target="_blank" rel="noopener"><img src="' + esc(img) + '" alt="' + esc(d.title) + '" loading="lazy"></a>' : '') +
      '<div><p class="kicker">NASA’s Astronomy Picture of the Day</p><h3>' + esc(d.title) + '</h3>' +
      '<p>' + esc(excerpt(d.explanation, 260)) + '</p>' +
      '<p class="credit">' + esc(credit) + '. <a href="' + esc(apodPage(d.date)) + '" target="_blank" rel="noopener">See it on APOD</a>' + (d.media_type === 'video' ? ' (it’s a video today)' : '') + '</p></div>';
    var im = box.querySelector('img'); if (im) im.addEventListener('error', function () { var a = im.closest('a'); if (a) a.remove(); });
    box.hidden = false;
  }

  /* ---------- Wikipedia: on this day ---------- */
  function onThisDay(kind, p) {
    var key = 'tbp-otd-' + kind + '-' + pad(p.m) + pad(p.d), hit = cacheGet(key);
    if (hit) return Promise.resolve(hit);
    return fetchJSON('https://en.wikipedia.org/api/rest_v1/feed/onthisday/' + kind + '/' + pad(p.m) + '/' + pad(p.d)).then(function (d) {
      var list = (d[kind] || []).map(function (x) {
        var pg = (x.pages || [])[0] || {};
        return { year: x.year, text: x.text, title: pg.titles ? pg.titles.normalized : (pg.title || ''), url: pg.content_urls ? pg.content_urls.desktop.page : '', thumb: pg.thumbnail ? pg.thumbnail.source : '' };
      });
      var keep;
      if (kind === 'births') {
        keep = list.filter(function (x) { return SCIENTIST.test(x.text) && !/football|actor|actress|singer|politician|businessman, co-founded|gun/i.test(x.text); });
        keep.sort(function (a, b) { var na = /Nobel/.test(a.text) ? 1 : 0, nb = /Nobel/.test(b.text) ? 1 : 0; return nb - na || (b.thumb ? 1 : 0) - (a.thumb ? 1 : 0); });
        keep = keep.slice(0, 4);
      } else {
        keep = list.filter(function (x) { return (SCIENCE_EVENT.test(x.text) || SCIENCE_ACRONYM.test(x.text)) && !/\b(war|battle|attack|bomb|massacre|killed|kidnap\w*)\b/i.test(x.text); }).slice(0, 3);
      }
      cacheSet(key, keep); return keep;
    });
  }
  function renderBorn(list) {
    var box = $('born'); if (!box || !list.length) return;
    box.innerHTML = '<h3>Born on this day</h3><ul class="people">' + list.map(function (x) {
      var name = x.text.split(',')[0], rest = x.text.slice(name.length + 1).trim();
      return '<li>' + (x.thumb ? '<img src="' + esc(x.thumb) + '" alt="" loading="lazy">' : '<span class="noimg" aria-hidden="true"></span>') +
        '<div><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(name) + '</a> <span class="yr">' + esc(x.year) + '</span><br><span class="muted">' + esc(rest) + '</span></div></li>';
    }).join('') + '</ul>';
    Array.prototype.forEach.call(box.querySelectorAll('img'), function (im) { im.addEventListener('error', function () { im.replaceWith(Object.assign(document.createElement('span'), { className: 'noimg' })); }); });
    box.hidden = false;
  }
  function renderEvents(list) {
    var box = $('events'); if (!box || !list.length) return;
    box.innerHTML = '<h3>On this day in science</h3><ul class="evs">' + list.map(function (x) {
      return '<li><span class="yr">' + esc(x.year) + '</span> ' + esc(x.text) + (x.url ? ' <a href="' + esc(x.url) + '" target="_blank" rel="noopener">More</a>' : '') + '</li>';
    }).join('') + '</ul>';
    box.hidden = false;
  }

  var current = null;
  window.renderToday = function (day) {
    if (current === day) return; current = day;
    if (window.showView) window.showView(day);
    var p = dateParts(day);
    var d = new Date(EPOCH + day * 86400000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    $('tonightDate').textContent = d;
    ['apod', 'born', 'events'].forEach(function (id) { var b = $(id); if (b) { b.hidden = true; b.innerHTML = ''; } });
    apodFor(p).then(function (a) { if (current === day) renderApod(a); }).catch(function () {
      // Today's picture isn't out yet (it appears around 5 am UK time), so fall back to yesterday's.
      var y = dateParts(day - 1);
      apodFor(y).then(function (a) { if (current === day) renderApod(a); }).catch(function () {});
    });
    onThisDay('births', p).then(function (l) { if (current === day) renderBorn(l); }).catch(function () {});
    onThisDay('events', p).then(function (l) { if (current === day) renderEvents(l); }).catch(function () {});
  };
})();
