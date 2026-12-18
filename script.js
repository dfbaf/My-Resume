/* Danial Fahim — Resume site behaviour. No dependencies. */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Safe storage ---------- */
  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) {}
    return null;
  }

  /* ---------- Theme ---------- */
  var themeBtn = $('#themeToggle');
  var themeMeta = $$('meta[name="theme-color"]');

  function setTheme(t, persist) {
    root.setAttribute('data-theme', t);
    if (persist) store('theme', t);
    if (themeBtn) {
      var icon = $('i', themeBtn);
      if (icon) icon.className = t === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
      themeBtn.setAttribute('aria-label', 'Switch to ' + (t === 'dark' ? 'light' : 'dark') + ' theme');
    }
  }
  setTheme(root.getAttribute('data-theme') || 'dark', false);
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';

      // Reduced motion: switch immediately
      if (reduceMotion) { setTheme(next, true); return; }

      // Modern browsers: the new theme grows out of the button as a circle
      if (document.startViewTransition) {
        var r = themeBtn.getBoundingClientRect();
        var x = r.left + r.width / 2, y = r.top + r.height / 2;
        var rad = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
        var vt = document.startViewTransition(function () { setTheme(next, true); });
        vt.ready.then(function () {
          root.animate(
            { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] },
            { duration: 700, easing: 'cubic-bezier(.2,.7,.2,1)', pseudoElement: '::view-transition-new(root)' }
          );
        }).catch(function () {});
        return;
      }

      // Fallback: smooth colour cross-fade
      root.classList.add('theme-anim');
      setTheme(next, true);
      setTimeout(function () { root.classList.remove('theme-anim'); }, 600);
    });
  }
  // Follow system changes only if the visitor never chose manually
  try {
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (e) {
      if (!store('theme')) setTheme(e.matches ? 'light' : 'dark', false);
    });
  } catch (e) {}

  /* ---------- Mobile menu ---------- */
  var toggle = $('.nav-toggle');
  var menu = $('#nav-menu');
  function closeMenu() {
    if (!menu) return;
    menu.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () {
      var open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', closeMenu); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); toggle.focus(); } });
    document.addEventListener('click', function (e) {
      if (menu.classList.contains('open') && !menu.contains(e.target) && !toggle.contains(e.target)) closeMenu();
    });
  }

  /* ---------- Scroll: progress bar, header, back-to-top ---------- */
  var progress = $('#progress');
  var header = $('.site-header');
  var toTop = $('#toTop');
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
    if (header) header.classList.toggle('scrolled', y > 8);
    if (toTop) toTop.classList.toggle('show', y > 600);
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Scroll-spy ---------- */
  var navLinks = $$('a[data-nav]');
  var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) {
          var on = a.getAttribute('href') === '#' + en.target.id;
          a.classList.toggle('active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); obs.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Count-up (markup already holds the final value) ---------- */
  var counters = $$('[data-count]');
  if ('IntersectionObserver' in window && !reduceMotion && counters.length) {
    var cio = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        obs.unobserve(en.target);
        var el = en.target;
        var end = parseInt(el.getAttribute('data-count'), 10);
        var dur = 900, t0 = null;
        el.textContent = '0';
        function step(t) {
          if (t0 === null) t0 = t;
          var p = Math.min((t - t0) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.round(end * eased));
          if (p < 1) requestAnimationFrame(step); else el.textContent = String(end);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { cio.observe(c); });
  }

  /* ---------- Copy email ---------- */
  var copyBtn = $('#copyEmail');
  if (copyBtn) {
    var label = $('span', copyBtn);
    var original = label.textContent;
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email');
      function done(ok) {
        label.textContent = ok ? 'Copied!' : email;
        setTimeout(function () { label.textContent = original; }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () { done(true); }, function () { done(false); });
      } else {
        done(false);
      }
    });
  }

  /* ---------- Footer year ---------- */
  var yr = $('#year');
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- Hide broken third-party icons gracefully ---------- */
  $$('img').forEach(function (img) {
    img.addEventListener('error', function () {
      var host = img.closest('.float-tool');
      if (host) host.style.display = 'none'; else img.style.display = 'none';
    });
  });
})();

/* ==========================================================
   Interactive layer
   particle field + repel · tile repel · spotlight · magnetic
   buttons · command palette · side assistant
   ========================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var phone = window.matchMedia('(max-width: 640px)');

  function goto(hash) {
    return function () {
      var t = $(hash);
      if (t) t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      if (phone.matches) closeChat();
    };
  }

  /* ---------- Hero: particles that repel from the cursor ---------- */
  var hero = $('.hero');
  var canvas = $('#fx');
  var floatBox = $('.float-tools');
  var tiles = $$('.float-tool');

  if (hero && canvas && canvas.getContext && !reduceMotion) {
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, pts = [], raf = 0, onScreen = true, color = '#5eead4';
    var mouse = { x: -9999, y: -9999, on: false };
    var centers = [];
    var REPEL = 140, LINK = 115, TILE_R = 190, TILE_PUSH = 64;

    var readColor = function () {
      color = getComputedStyle(root).getPropertyValue('--accent').trim() || '#5eead4';
    };
    var spawn = function () {
      return {
        x: Math.random() * W, y: Math.random() * H,
        bx: (Math.random() - 0.5) * 0.35, by: (Math.random() - 0.5) * 0.35,
        vx: 0, vy: 0, r: 1 + Math.random() * 1.6
      };
    };
    var computeCenters = function () {
      centers = tiles.map(function (t) {
        return { x: t.offsetLeft + t.offsetWidth / 2, y: t.offsetTop + t.offsetHeight / 2 };
      });
    };
    var resize = function () {
      var r = hero.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(24, Math.min(fine ? 90 : 42, Math.round(W * H / 15000)));
      while (pts.length < n) pts.push(spawn());
      pts.length = n;
      computeCenters();
    };

    var frame = function () {
      raf = 0;
      if (!onScreen || document.hidden) return;
      ctx.clearRect(0, 0, W, H);
      var i, j, p, q, dx, dy, d2, d, f, sp, k;

      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        if (mouse.on) {
          dx = p.x - mouse.x; dy = p.y - mouse.y; d2 = dx * dx + dy * dy;
          if (d2 < REPEL * REPEL && d2 > 0.01) {
            d = Math.sqrt(d2); f = 1 - d / REPEL;
            p.vx += dx / d * f * 0.8; p.vy += dy / d * f * 0.8;
          }
        }
        p.vx += (p.bx - p.vx) * 0.04; p.vy += (p.by - p.vy) * 0.04;
        sp = p.vx * p.vx + p.vy * p.vy;
        if (sp > 36) { k = 6 / Math.sqrt(sp); p.vx *= k; p.vy *= k; }
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = W + 10; else if (p.x > W + 10) p.x = -10;
        if (p.y < -10) p.y = H + 10; else if (p.y > H + 10) p.y = -10;
      }

      ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 1;
      for (i = 0; i < pts.length; i++) {
        p = pts[i];
        for (j = i + 1; j < pts.length; j++) {
          q = pts[j]; dx = p.x - q.x; dy = p.y - q.y; d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            ctx.globalAlpha = (1 - Math.sqrt(d2) / LINK) * 0.22;
            ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
          }
        }
        ctx.globalAlpha = 0.6;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    var start = function () { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(frame); };

    /* Pointer: particles + floating tiles + glow parallax */
    var lastE = null, pending = false;
    var resetTiles = function () {
      tiles.forEach(function (t) { t.style.setProperty('--rx', '0px'); t.style.setProperty('--ry', '0px'); });
      hero.style.setProperty('--gx', '0px'); hero.style.setProperty('--gy', '0px');
    };
    var applyMove = function () {
      pending = false;
      if (!lastE) return;
      var r = hero.getBoundingClientRect();
      var mx = lastE.clientX - r.left, my = lastE.clientY - r.top;
      mouse.x = mx; mouse.y = my; mouse.on = true;
      hero.style.setProperty('--gx', ((mx / r.width - 0.5) * 36).toFixed(1) + 'px');
      hero.style.setProperty('--gy', ((my / r.height - 0.5) * 24).toFixed(1) + 'px');
      if (floatBox && floatBox.offsetWidth > 0) {
        tiles.forEach(function (t, i) {
          var c = centers[i]; if (!c) return;
          var dx = c.x - mx, dy = c.y - my, d = Math.sqrt(dx * dx + dy * dy);
          if (d < TILE_R && d > 0.1) {
            var f = 1 - d / TILE_R;
            t.style.setProperty('--rx', (dx / d * f * TILE_PUSH).toFixed(1) + 'px');
            t.style.setProperty('--ry', (dy / d * f * TILE_PUSH).toFixed(1) + 'px');
          } else {
            t.style.setProperty('--rx', '0px'); t.style.setProperty('--ry', '0px');
          }
        });
      }
    };
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      lastE = e;
      if (!pending) { pending = true; requestAnimationFrame(applyMove); }
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { mouse.on = false; lastE = null; resetTiles(); });

    /* Lifecycle */
    readColor();
    new MutationObserver(readColor).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(hero);
    else window.addEventListener('resize', resize);
    resize();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (onScreen) start(); }).observe(hero);
    }
    document.addEventListener('visibilitychange', start);
    start();
  }

  /* ---------- Card spotlight ---------- */
  if (fine) {
    $$('.case, .skill-tile').forEach(function (el) {
      el.classList.add('spot');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (fine && !reduceMotion) {
    $$('.btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--bx', ((e.clientX - (r.left + r.width / 2)) * 0.18).toFixed(1) + 'px');
        b.style.setProperty('--by', ((e.clientY - (r.top + r.height / 2)) * 0.28).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () {
        b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px');
      });
    });
  }

  /* ---------- Shared page facts (read from the page, not hardcoded) ---------- */
  var copyBtn = $('#copyEmail');
  var EMAIL = copyBtn ? (copyBtn.getAttribute('data-email') || '') : '';
  var RESUME = encodeURI('DANIAL FAHIM BIN ABDULLAH FAKRI RESUME 2026.pdf');
  function openUrl(u) { window.open(u, '_blank', 'noopener'); }
  function downloadResume() {
    var a = document.createElement('a'); a.href = RESUME; a.download = '';
    document.body.appendChild(a); a.click(); a.remove();
  }
  function copyEmail() { if (copyBtn) copyBtn.click(); }

  /* ---------- Command palette ---------- */
  var pal = $('#palette'), palInput = $('#paletteInput'), palList = $('#paletteList'), palEmpty = $('#paletteEmpty');
  var openBtn = $('#openPalette');
  var shown = [], active = 0, lastFocus = null;

  var items = [
    { label: 'Go to Approach', icon: 'fa-solid fa-compass', hint: 'Section', run: goto('#summary') },
    { label: 'Go to Selected work', icon: 'fa-solid fa-diagram-project', hint: 'Section', run: goto('#work') },
    { label: 'Go to Experience', icon: 'fa-solid fa-briefcase', hint: 'Section', run: goto('#experience') },
    { label: 'Go to Skills', icon: 'fa-solid fa-layer-group', hint: 'Section', run: goto('#skills') },
    { label: 'Go to Education', icon: 'fa-solid fa-graduation-cap', hint: 'Section', run: goto('#education') },
    { label: 'Go to Contact', icon: 'fa-solid fa-envelope', hint: 'Section', run: goto('#contact') },
    { label: 'Ask the assistant', icon: 'fa-solid fa-comments', hint: 'Chat', run: function () { openChat(); } },
    { label: 'Toggle light / dark theme', icon: 'fa-solid fa-circle-half-stroke', hint: 'Theme', run: function () { var t = $('#themeToggle'); if (t) t.click(); } },
    { label: 'Download resume (PDF)', icon: 'fa-solid fa-file-arrow-down', hint: 'File', run: downloadResume },
    { label: 'Copy email address', icon: 'fa-regular fa-copy', hint: 'Action', run: copyEmail },
    { label: 'Open LinkedIn', icon: 'fa-brands fa-linkedin-in', hint: 'Link', run: function () { openUrl('https://www.linkedin.com/in/danialfahim/'); } },
    { label: 'Open GitHub', icon: 'fa-brands fa-github', hint: 'Link', run: function () { openUrl('https://github.com/dfbaf'); } },
    { label: 'Open Kaggle', icon: 'fa-brands fa-kaggle', hint: 'Link', run: function () { openUrl('https://www.kaggle.com/dfbaf77'); } },
    { label: 'Back to top', icon: 'fa-solid fa-arrow-up', hint: 'Navigate', run: function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); } }
  ];

  function paint() {
    $$('li', palList).forEach(function (li, i) {
      var on = i === active;
      li.classList.toggle('active', on);
      li.setAttribute('aria-selected', String(on));
      if (on) { palInput.setAttribute('aria-activedescendant', li.id); li.scrollIntoView({ block: 'nearest' }); }
    });
  }
  function render(q) {
    q = q.trim().toLowerCase();
    shown = items.filter(function (it) { return !q || (it.label + ' ' + it.hint).toLowerCase().indexOf(q) > -1; });
    palList.textContent = '';
    shown.forEach(function (it, i) {
      var li = document.createElement('li');
      li.id = 'pal-opt-' + i; li.setAttribute('role', 'option');
      var ic = document.createElement('span'); ic.className = 'p-icon'; ic.setAttribute('aria-hidden', 'true');
      var i1 = document.createElement('i'); i1.className = it.icon; ic.appendChild(i1);
      var lb = document.createElement('span'); lb.textContent = it.label;
      var hn = document.createElement('span'); hn.className = 'p-hint'; hn.textContent = it.hint;
      li.appendChild(ic); li.appendChild(lb); li.appendChild(hn);
      li.addEventListener('click', function () { runItem(i); });
      li.addEventListener('mousemove', function () { if (active !== i) { active = i; paint(); } });
      palList.appendChild(li);
    });
    active = 0; palEmpty.hidden = shown.length > 0; paint();
  }
  function openPal() {
    if (!pal) return;
    lastFocus = document.activeElement;
    pal.hidden = false; document.body.style.overflow = 'hidden';
    palInput.value = ''; render(''); palInput.focus();
  }
  function closePal(restore) {
    if (!pal || pal.hidden) return;
    pal.hidden = true; document.body.style.overflow = '';
    if (restore && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function runItem(i) {
    var it = shown[i]; if (!it) return;
    closePal(false); it.run();
  }

  if (pal) {
    if (openBtn) {
      var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
      var kb = $('kbd', openBtn); if (kb && mac) kb.textContent = '\u2318 K';
      openBtn.addEventListener('click', openPal);
    }
    $('#paletteBackdrop').addEventListener('click', function () { closePal(true); });
    palInput.addEventListener('input', function () { render(palInput.value); });

    document.addEventListener('keydown', function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) || e.target.isContentEditable;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault(); if (pal.hidden) openPal(); else closePal(true); return;
      }
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && pal.hidden) {
        e.preventDefault(); openPal(); return;
      }
      if (pal.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closePal(true); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) { active = (active + 1) % shown.length; paint(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { active = (active - 1 + shown.length) % shown.length; paint(); } }
      else if (e.key === 'Enter') { e.preventDefault(); runItem(active); }
      else if (e.key === 'Tab') { e.preventDefault(); }
    });
  }

  /* ---------- Side assistant ---------- */
  // Optional: point this at your own serverless endpoint that calls an LLM and
  // returns { "reply": "..." }. Never put an API key in this file. Leave empty
  // to answer only from the built-in page knowledge below.
  var CHAT_ENDPOINT = '';

  var chat = $('#chat'), fab = $('#chatFab'), closeBtn = $('#chatClose'), log = $('#chatLog');
  var chips = $('#chatChips'), form = $('#chatForm'), input = $('#chatInput'), sub = $('#chatSub');
  var greeted = false, busy = false;

  var A = {
    exp: { label: 'See experience', run: goto('#experience') },
    work: { label: 'See selected work', run: goto('#work') },
    skills: { label: 'See skills', run: goto('#skills') },
    edu: { label: 'See education', run: goto('#education') },
    approach: { label: 'See approach', run: goto('#summary') },
    mail: { label: 'Send an email', href: 'mailto:' + EMAIL },
    copy: { label: 'Copy email', run: copyEmail },
    linkedin: { label: 'LinkedIn', href: 'https://www.linkedin.com/in/danialfahim/' },
    projects: { label: 'LinkedIn projects', href: 'https://www.linkedin.com/in/danialfahim/details/projects/' },
    github: { label: 'GitHub', href: 'https://github.com/dfbaf' },
    kaggle: { label: 'Kaggle', href: 'https://www.kaggle.com/dfbaf77' },
    pdf: { label: 'Download PDF', href: RESUME }
  };

  var KB = [
    { k: ['migrat', 'vba', 'power platform', 'rpa', 'legacy', 'macro', 'power automate'],
      a: 'At AIA Shared Services, Danial is leading the migration of legacy Excel VBA solutions to the Microsoft Power Platform across ~10 core processes, improving scalability, security and maintainability.\n\nOne manual handoff between operations and reporting teams became a Power Automate RPA workflow integrated with Power Query outputs, cutting an estimated ~60% of task time per cycle.',
      x: [A.work, A.exp] },
    { k: ['impact', 'result', 'achiev', 'accomplish', 'metric', 'figure', 'saved', 'biggest', 'proud', 'outcome', 'success', '60'],
      a: 'Headline figures on this page:\n\u2022 An estimated ~60% cut in manual task time on one automated workflow (the 60% is an internal estimate).\n\u2022 Daily and monthly Power BI reporting automated for 5+ stakeholder teams across AU & NZ.\n\u2022 ~10 core processes in the VBA \u2192 Power Platform migration.',
      x: [A.work, A.exp] },
    { k: ['current', 'now', 'today', 'role', 'job', 'aia', 'position', 'title', 'doing'],
      a: 'Danial is currently a Data Automation Specialist at AIA Shared Services (AU & NZ team), since Dec 2025, working from Cyberjaya / Putrajaya. He\'s moving legacy VBA workflows onto the Power Platform and automating Power BI reporting.',
      x: [A.exp] },
    { k: ['gfk', 'niq ', 'audience', 'radio', 'ratings', 'reach', 'tsl', 'ppm', 'measurement', 'media'],
      a: 'At GfK (an NIQ company), Feb\u2013Nov 2025, Danial was a Data Analyst on AU & NZ media measurement: audience analysis across AM/FM, DAB+ and digital, combining self-reported and passive PPM data into reach, TSL and ratings dashboards (Python, Power BI, Excel, VBA).',
      x: [A.work, A.exp] },
    { k: ['nielseniq', 'etl', 'pipeline', 'retail', 'data processing', 'grfe', 'consumer information'],
      a: 'At NielsenIQ (Nov 2022\u2013Jan 2025) Danial was a Data Processing Specialist on Global Retailer Front End: he led ETL for large multi-retailer datasets, built pipelines to compute product-level metrics, and automated processing with custom scripts.',
      x: [A.exp] },
    { k: ['dosm', 'statistics malaysia', 'government', 'zurich', 'takaful', 'insurance', 'one diversity', 'intern', 'earlier', 'early career', 'previous'],
      a: 'Earlier roles:\n\u2022 Department of Statistics Malaysia (Apr\u2013Nov 2022): HIES survey documentation, data checks and StatsDW work.\n\u2022 One Diversity (Aug\u2013Dec 2020): R&D technician, calibrating thermometers with Arduino tools.\n\u2022 Zurich Insurance & Takaful (Feb\u2013Aug 2020): pricing internship, UAT on takaful products.',
      x: [A.exp] },
    { k: ['experience', 'career', 'history', 'worked', 'timeline', 'jobs'],
      a: 'Six roles so far: AIA Shared Services (Dec 2025\u2013now), GfK (2025), NielsenIQ (2022\u20132025), Department of Statistics Malaysia (2022), One Diversity (2020) and Zurich Insurance & Takaful (2020). Ask about any of them.',
      x: [A.exp, A.pdf] },
    { k: ['skill', 'tool', 'tech', 'stack', 'python', 'sql', 'power bi', 'excel', 'language', 'program', 'software', 'cloud', 'azure', 'aws', 'gcp', 'tableau', 'sharepoint', 'uipath', 'selenium'],
      a: '30+ tools across 7 categories:\n\u2022 Power Platform: Power Apps, Power Automate, Dataverse, SharePoint, Copilot Studio\n\u2022 Programming: Python, PySpark, Pandas, NumPy, Scikit-learn, Polars, SQL, C++\n\u2022 Automation: Selenium, UiPath, Power Automate\n\u2022 Visualization: Power BI, Tableau, Seaborn, Matplotlib, Plotly\n\u2022 Microsoft 365: Excel, VBA, Power Query, Office Script\n\u2022 Cloud: GCP, Azure, AWS\n\u2022 Analysis: SAS Enterprise Miner, EViews',
      x: [A.skills] },
    { k: ['educat', 'degree', 'universit', 'uitm', 'study', 'studied', 'master', 'bachelor', 'diploma', 'actuar', 'qualif', 'graduat'],
      a: 'Education, all at Universiti Teknologi MARA (UiTM):\n\u2022 MSc Applied Mathematics, Shah Alam (Mar 2021\u2013Feb 2022)\n\u2022 BSc (Hons.) Actuarial Science, Shah Alam (Mar 2018\u2013Aug 2020)\n\u2022 Diploma in Actuarial Science, Tapah (Sep 2016\u2013Jan 2018)',
      x: [A.edu] },
    { k: ['download', 'pdf', 'resume', 'cv'],
      a: 'You can download Danial\'s resume as a PDF, or browse the experience timeline on this page.',
      x: [A.pdf, A.exp] },
    { k: ['contact', 'email', 'mail', 'reach', 'phone', 'call', 'linkedin', 'github', 'kaggle', 'hire', 'hiring', 'connect', 'message', 'interview', 'availab', 'open to'],
      a: 'Easiest is email: ' + EMAIL + '. He is also on LinkedIn, GitHub and Kaggle, and can be called on +60 18-344 5083.',
      x: [A.mail, A.copy, A.linkedin, A.github] },
    { k: ['location', 'based', 'live ', 'sepang', 'selangor', 'malaysia', 'city', 'relocat', 'remote'],
      a: 'Danial is based in Sepang, Selangor, Malaysia, and his current role is in Cyberjaya / Putrajaya. For anything about working arrangements, the best route is to email him.',
      x: [A.mail] },
    { k: ['approach', 'method', 'how do you', 'how does he', 'philosoph', 'friction', 'diagnos', 'quantif', 'proactive', 'continuous improvement'],
      a: 'His approach has four habits:\n\u2022 Diagnose: map cross-team workflows and find where time or quality leaks.\n\u2022 Quantify: attach a business case (hours saved, turnaround cut, risk reduced).\n\u2022 Deliver: build the fix himself and document it for handover.\n\u2022 Stay proactive: look for improvements nobody has asked for yet.',
      x: [A.approach] },
    { k: ['project', 'portfolio', 'case study', 'example', 'demo', 'sample'],
      a: 'Selected work has three case studies: the VBA \u2192 Power Platform migration, AU & NZ audience measurement, and the department-level Performance Review System. Details are kept generic to respect confidentiality. More projects are listed on LinkedIn, with code on GitHub and Kaggle.',
      x: [A.work, A.projects, A.github] },
    { k: ['performance review', 'review system', 'coaching form', 'qir', 'paperless', 'forms', 'adaptive card', 'approval workflow'],
      a: 'Performance Review System at Department Level (AIA Shared Services, Dec 2025\u2013Jun 2026): Danial replaced paper-based Quality Improvement Review and Coaching Forms with an end-to-end Power Platform workflow \u2014 Microsoft Forms and SharePoint for submissions, Power Automate for approvals and acknowledgements, Adaptive Card notifications in Teams and Outlook, and SharePoint Lists as the central database with statuses and audit trails.',
      x: [A.work, A.exp] },
    { k: ['salary', 'expected pay', 'notice period', 'compensation'],
      a: 'That isn\'t covered on this page, so the best route is to ask Danial directly by email.',
      x: [A.mail] },
    { k: ['are you', 'chatgpt', 'llm', 'gpt', 'real person', 'human', 'is this ai', 'bot', 'powered by'],
      a: 'I\'m a lightweight assistant that answers from the content of this page. I\'m not a live AI model, so I only know what\'s written here. For anything else, email Danial directly.',
      x: [A.mail] },
    { k: ['thank', 'cheers', 'appreciate'], a: 'Happy to help! Anything else you\'d like to know?', x: [] },
    { k: ['help', 'what can', 'options', 'suggest', 'topics'],
      a: 'I can answer questions about Danial\'s current role, biggest impact, experience, skills, education, projects and how to contact him. Try one of the suggestions below.', x: [] },
    { k: ['hello', 'hey', 'hi', 'yo', 'good morning', 'good afternoon', 'good evening'],
      a: 'Hi! Ask me about Danial\'s experience, skills, education or how to reach him.', x: [] },
    { k: ['who is', 'who are', 'introduc', 'yourself', 'summary', 'overview', 'background', 'profile', 'danial'],
      a: 'Danial is a process automation and continuous improvement specialist with an actuarial and applied-mathematics foundation. He diagnoses workflow inefficiency, quantifies the impact and builds the fix, treating automation as the delivery mechanism rather than the goal.',
      x: [A.approach, A.exp] }
  ];
  var FALLBACK = {
    text: 'I don\'t have that on this page. I can cover Danial\'s experience, skills, education, projects and contact details, or you can email him directly.',
    acts: [A.mail, A.exp]
  };
  var CHIPS = ['What does he do now?', 'Biggest impact?', 'Skills & tools', 'Education', 'How to contact?', 'Download resume', 'Performance review system'];

  function local(q) {
    var s = q.toLowerCase().replace(/[^a-z0-9+#.\s]/g, ' ');
    var toks = s.split(/\s+/).filter(Boolean);
    var padded = ' ' + s + ' ';
    var best = null, bestScore = 0;
    KB.forEach(function (e) {
      var sc = 0;
      e.k.forEach(function (k) {
        var hit = k.length <= 3 ? toks.indexOf(k) > -1 : padded.indexOf(k) > -1;
        if (hit) sc += k.length >= 6 ? 3 : 2;
      });
      if (sc > bestScore) { best = e; bestScore = sc; }
    });
    return best ? { text: best.a, acts: best.x || [] } : FALLBACK;
  }
  function reply(q) {
    if (CHAT_ENDPOINT) {
      return fetch(CHAT_ENDPOINT, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: q })
      }).then(function (r) { if (!r.ok) throw new Error('bad status'); return r.json(); })
        .then(function (d) { return { text: String(d.reply || ''), acts: [] }; })
        .catch(function () { return local(q); });
    }
    return Promise.resolve(local(q));
  }

  function addMsg(who, text, acts) {
    var d = document.createElement('div'); d.className = 'msg msg-' + who;
    var p = document.createElement('p'); p.textContent = text; d.appendChild(p);
    if (acts && acts.length) {
      var row = document.createElement('div'); row.className = 'chat-acts';
      acts.forEach(function (a) {
        var el;
        if (a.href) {
          el = document.createElement('a'); el.href = a.href;
          if (/^https?:/.test(a.href)) { el.target = '_blank'; el.rel = 'noopener'; }
          if (/\.pdf$/.test(a.href)) el.setAttribute('download', '');
        } else {
          el = document.createElement('button'); el.type = 'button'; el.addEventListener('click', a.run);
        }
        el.className = 'chat-act'; el.textContent = a.label; row.appendChild(el);
      });
      d.appendChild(row);
    }
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }
  function typingEl() {
    var d = document.createElement('div'); d.className = 'msg msg-bot typing'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<span></span><span></span><span></span>';
    log.appendChild(d); log.scrollTop = log.scrollHeight;
    return d;
  }
  function send(text) {
    text = (text || '').trim();
    if (!text || busy) return;
    busy = true; addMsg('user', text); input.value = '';
    var t = typingEl();
    reply(text).then(function (r) {
      var wait = reduceMotion ? 0 : Math.min(250 + r.text.length * 3, 800);
      setTimeout(function () { t.remove(); addMsg('bot', r.text || FALLBACK.text, r.acts); busy = false; }, wait);
    });
  }

  function openChat() {
    if (!chat) return;
    chat.inert = false; chat.classList.add('open'); fab.setAttribute('aria-expanded', 'true');
    if (!greeted) {
      greeted = true;
      addMsg('bot', 'Hi! I answer questions using what\'s written on this page: Danial\'s experience, skills, education and contact details. Pick a suggestion or type your own.', []);
    }
    setTimeout(function () { input.focus({ preventScroll: true }); }, 120);
  }
  function closeChat() {
    if (!chat || !chat.classList.contains('open')) return;
    chat.classList.remove('open'); chat.inert = true; fab.setAttribute('aria-expanded', 'false');
  }

  if (chat && fab) {
    sub.textContent = CHAT_ENDPOINT ? 'AI-assisted \u00b7 may make mistakes' : 'Quick answers from this page \u00b7 not a live AI model';
    CHIPS.forEach(function (c) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chat-chip'; b.textContent = c;
      b.addEventListener('click', function () { send(c); });
      chips.appendChild(b);
    });
    fab.addEventListener('click', openChat);
    closeBtn.addEventListener('click', function () { closeChat(); fab.focus({ preventScroll: true }); });
    form.addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
    chat.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeChat(); fab.focus({ preventScroll: true }); }
    });
  }
})();

/* ==========================================================
   Hero demo: one reporting workflow, manual vs automated.
   Starts manual, then flips itself to automated once so the
   point lands without a click. Any click on the switch wins.
   ========================================================== */
(function () {
  'use strict';

  var pipe = document.getElementById('pipe');
  if (!pipe) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var btns = Array.prototype.slice.call(pipe.querySelectorAll('.seg button'));
  var timeEl = document.getElementById('pipeTime');
  var stepsEl = document.getElementById('pipeSteps');
  var status = document.getElementById('pipeStatus');

  var STATE = {
    manual: { time: 100, steps: 2, msg: 'Manual workflow: two manual steps and full task time per cycle.' },
    auto:   { time: 40,  steps: 0, msg: 'Automated workflow: no manual steps, about 40% of the task time per cycle (internal estimate).' }
  };
  var shown = { time: 100, steps: 2 };
  var raf = 0, timer = 0, touched = false;

  function fmtTime(v) { return (v < 100 ? '~' : '') + Math.round(v) + '%'; }

  function tween(to) {
    cancelAnimationFrame(raf);
    var from = { time: shown.time, steps: shown.steps };
    if (reduce) {
      shown.time = to.time; shown.steps = to.steps;
      timeEl.textContent = fmtTime(to.time); stepsEl.textContent = String(to.steps);
      return;
    }
    var t0 = null, dur = 900;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min((t - t0) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      shown.time = from.time + (to.time - from.time) * e;
      shown.steps = from.steps + (to.steps - from.steps) * e;
      timeEl.textContent = fmtTime(shown.time);
      stepsEl.textContent = String(Math.round(shown.steps));
      if (p < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
  }

  function setMode(mode) {
    if (pipe.getAttribute('data-state') === mode) return;
    pipe.setAttribute('data-state', mode);
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === mode)); });
    tween(STATE[mode]);
    if (status) status.textContent = STATE[mode].msg;
  }

  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      touched = true; clearTimeout(timer);
      setMode(b.getAttribute('data-mode'));
    });
  });

  if (!reduce) {
    var go = function () { timer = setTimeout(function () { if (!touched) setMode('auto'); }, 3000); };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es, obs) {
        if (es[0].isIntersecting) { obs.disconnect(); go(); }
      }, { threshold: 0.5 });
      io.observe(pipe);
    } else { go(); }
  }
})();