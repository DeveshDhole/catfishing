/* The background: a different Webb or Hubble image each night, and the page's colours taken from it.
   All images are from ESA/Webb and ESA/Hubble, licensed CC BY 4.0, and their credits are shown on the page.
   window.showView(day) is called whenever a puzzle opens. */
(function () {
  'use strict';
  var VIEWS = [
    { id: 'weic2205a', pal: {"base":331,"hues":[[16,0.58],[218,0.74]]}, title: 'The Cosmic Cliffs of the Carina Nebula', by: 'Webb', credit: 'NASA, ESA, CSA, and STScI', url: 'https://esawebb.org/images/weic2205a/' },
    { id: 'heic1501a', pal: {"base":220,"hues":[[208,0.49],[17,0.46],[177,0.41],[251,0.3]]}, title: 'The Pillars of Creation', by: 'Hubble', credit: 'NASA, ESA/Hubble and the Hubble Heritage Team', url: 'https://esahubble.org/images/heic1501a/' },
    { id: 'weic2209a', pal: {"base":6,"hues":[[13,0.55],[221,0.42],[299,0.34]]}, title: 'Webb’s First Deep Field', by: 'Webb', credit: 'NASA, ESA, CSA, and STScI', url: 'https://esawebb.org/images/weic2209a/' },
    { id: 'weic2326a', pal: {"base":24,"hues":[[24,0.55],[201,0.39],[230,0.42]]}, title: 'The Crab Nebula', by: 'Webb', credit: 'NASA, ESA, CSA, STScI, T. Temim (Princeton University)', url: 'https://esawebb.org/images/weic2326a/' },
    { id: 'heic0707a', pal: {"base":29,"hues":[[27,0.58],[179,0.31]]}, title: 'Star birth in the Carina Nebula', by: 'Hubble', credit: 'NASA, ESA, N. Smith (University of California, Berkeley), and The Hubble Heritage Team (STScI/AURA)', url: 'https://esahubble.org/images/heic0707a/' },
    { id: 'weic2208a', pal: {"base":341,"hues":[[13,0.49],[334,0.34],[241,0.31]]}, title: 'Stephan’s Quintet', by: 'Webb', credit: 'NASA, ESA, CSA, and STScI', url: 'https://esawebb.org/images/weic2208a/' },
    { id: 'weic2316a', pal: {"base":352,"hues":[[27,0.53],[246,0.38],[342,0.44]]}, title: 'The Rho Ophiuchi cloud complex', by: 'Webb', credit: 'NASA, ESA, CSA, STScI, K. Pontoppidan (STScI), A. Pagan (STScI)', url: 'https://esawebb.org/images/weic2316a/' },
    { id: 'heic0611b', pal: {"base":34,"hues":[[39,0.71],[0,0.34],[216,0.34]]}, title: 'The Hubble Ultra Deep Field', by: 'Hubble', credit: 'NASA, ESA, and S. Beckwith (STScI) and the HUDF Team', url: 'https://esahubble.org/images/heic0611b/' },
    { id: 'weic2216a', pal: {"base":234,"hues":[[218,0.64],[18,0.58]]}, title: 'The Pillars of Creation', by: 'Webb', credit: 'NASA, ESA, CSA, STScI; J. DePasquale, A. Koekemoer, A. Pagan (STScI)', url: 'https://esawebb.org/images/weic2216a/' },
    { id: 'weic2219a', pal: {"base":356,"hues":[[12,0.7],[224,0.72],[264,0.4],[324,0.4]]}, title: 'Protostar L1527', by: 'Webb', credit: 'NASA, ESA, CSA, and STScI, J. DePasquale (STScI)', url: 'https://esawebb.org/images/weic2219a/' },
    { id: 'weic2301a', pal: {"base":340,"hues":[[350,0.4],[322,0.33],[25,0.42]]}, title: 'Star cluster NGC 346', by: 'Webb', credit: 'NASA, ESA, CSA, STScI, A. Pagan (STScI)', url: 'https://esawebb.org/images/weic2301a/' }
  ];
  var img = document.getElementById('bgphoto');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = -1;


  /* ---------- colours taken from tonight's image ---------- */
  function hsl(h, s, l, a) { return a === undefined ? 'hsl(' + Math.round(h) + ' ' + s + '% ' + l + '%)' : 'hsl(' + Math.round(h) + ' ' + s + '% ' + l + '% / ' + a + ')'; }
  function lum(h, s, l) {           // relative luminance of an HSL colour, for picking readable button text
    s /= 100; l /= 100;
    function f(n) { var k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }
    function lin(c) { return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    return 0.2126 * lin(f(0)) + 0.7152 * lin(f(8)) + 0.0722 * lin(f(4));
  }
  function isDark() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t === 'dark') return true; if (t === 'light') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function themeFrom(pal, dark) {
    var H = pal.hues.map(function (x) { return x[0]; }), b = pal.base;
    var h1 = H[0], h2 = H.length > 1 ? H[1] : (h1 + 180) % 360, h3 = H.length > 2 ? H[2] : (h1 + 28) % 360, h4 = H.length > 3 ? H[3] : (h2 + 28) % 360;
    var t = {};
    if (dark) {
      t['--rim1'] = hsl(h1, 90, 62); t['--rim2'] = hsl(h2, 85, 64); t['--rim3'] = hsl(h3, 85, 66); t['--rim4'] = hsl(h4, 85, 64);
      t['--accent'] = hsl(h1, 90, 64); t['--accent2'] = hsl(h2, 90, 76); t['--on-accent'] = hsl(b, 45, 8);
      t['--bg'] = hsl(b, 45, 5); t['--bg2'] = hsl(h2, 45, 8);
      t['--panel-solid'] = hsl(b, 38, 9); t['--panel'] = hsl(b, 38, 9, .78); t['--edge'] = hsl(h2, 70, 75, .28); t['--chip'] = hsl(b, 38, 16, .72);
      t['--ink'] = hsl(b, 30, 96); t['--muted'] = hsl(b, 22, 80);
      t['--star'] = '#FFFFFF'; t['--spike'] = '#FFFFFF';
      t['--veil'] = 'radial-gradient(ellipse at 50% 30%, ' + hsl(b, 45, 5, .12) + ', ' + hsl(b, 45, 5, .62) + ' 80%), linear-gradient(' + hsl(b, 45, 5, .10) + ', ' + hsl(b, 45, 5, .35) + ')';
      t['--btn-ink'] = (lum(h1, 90, 62) + lum(h2, 85, 64)) / 2 > 0.3 ? hsl(b, 45, 8) : '#FFFFFF';
    } else {
      t['--rim1'] = hsl(h1, 85, 50); t['--rim2'] = hsl(h2, 80, 48); t['--rim3'] = hsl(h3, 80, 46); t['--rim4'] = hsl(h4, 80, 48);
      t['--accent'] = hsl(h1, 75, 36); t['--accent2'] = hsl(h2, 80, 28); t['--on-accent'] = '#FFFFFF';
      t['--bg'] = hsl(b, 70, 95); t['--bg2'] = hsl(h2, 60, 93);
      t['--panel-solid'] = hsl(b, 60, 99); t['--panel'] = hsl(b, 60, 99, .82); t['--edge'] = hsl(h2, 45, 35, .25); t['--chip'] = hsl(b, 70, 96, .92);
      t['--ink'] = hsl(b, 45, 12); t['--muted'] = hsl(b, 20, 33);
      t['--star'] = hsl(h2, 40, 45); t['--spike'] = hsl(h2, 80, 40);
      t['--veil'] = 'linear-gradient(160deg, ' + hsl(b, 75, 96, .80) + ', ' + hsl(h2, 60, 94, .84) + ')';
      t['--btn-ink'] = (lum(h1, 85, 50) + lum(h2, 80, 48)) / 2 > 0.3 ? hsl(b, 45, 10) : '#FFFFFF';
    }
    return t;
  }
  window.applyPalette = function () {
    if (current < 0) return;
    var t = themeFrom(VIEWS[current].pal, isDark()), st = document.documentElement.style;
    Object.keys(t).forEach(function (k) { st.setProperty(k, t[k]); });
    if (window.cosmosRefresh) window.cosmosRefresh();
  };
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', function () { window.applyPalette(); });
  }

  function srcOf(v) { return (window.VIEW_DATA && window.VIEW_DATA[v.id]) || ('img/' + v.id + '.jpg'); }
  function show(i) {
    i = ((i % VIEWS.length) + VIEWS.length) % VIEWS.length;
    if (i === current || !img) return;
    current = i;
    window.applyPalette();
    var v = VIEWS[i], next = new Image();
    next.onload = function () {
      if (current !== i) return;
      img.classList.remove('on');
      setTimeout(function () {
        img.src = next.src;
        requestAnimationFrame(function () { img.classList.add('on'); });
      }, reduce || !img.getAttribute('src') ? 0 : 450);
    };
    next.src = srcOf(v);
    renderCredit();
  }
  function renderCredit() {
    var el = document.getElementById('viewCredit');
    if (!el || current < 0) return;
    var v = VIEWS[current];
    var scope = v.by === 'Webb' ? 'the James Webb Space Telescope' : 'the Hubble Space Telescope';
    el.innerHTML =
      '<p class="kicker">Tonight’s view</p>' +
      '<p class="viewtitle">' + v.title + '</p>' +
      '<p class="muted" style="margin:0 0 6px">Seen by ' + scope + '. It fills the background behind the game.</p>' +
      '<p class="credit">Credit: ' + v.credit + '. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. ' +
      '<a href="' + v.url + '" target="_blank" rel="noopener">See the full image</a></p>' +
      '<div class="row" style="margin-top:8px"><button class="ghost" type="button" id="nextView">Show another view</button></div>';
    document.getElementById('nextView').addEventListener('click', function () { show(current + 1); });
  }
  window.showView = function (day) { show(day % VIEWS.length); };
})();
