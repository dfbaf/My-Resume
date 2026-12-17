/* =========================================================
   Theme toggle
   ========================================================= */
(function () {
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');
  const saved = localStorage.getItem('theme');
  const prefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  const initial = saved || (prefersLight ? 'light' : 'dark');
  root.setAttribute('data-theme', initial);
  syncIcon(initial);

  toggle.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
    syncIcon(next);
  });

  function syncIcon(theme) {
    toggle.innerHTML = theme === 'dark'
      ? '<i class="fa-solid fa-sun"></i>'
      : '<i class="fa-solid fa-moon"></i>';
  }
})();

/* =========================================================
   Mobile nav
   ========================================================= */
(function () {
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  menu.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => {
      menu.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    })
  );
})();

/* =========================================================
   Scroll reveal
   ========================================================= */
(function () {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach(el => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  els.forEach(el => io.observe(el));
})();

/* =========================================================
   Scroll-spy nav
   ========================================================= */
(function () {
  const links = [...document.querySelectorAll('[data-nav]')];
  const sections = links
    .map(l => document.querySelector(l.getAttribute('href')))
    .filter(Boolean);
  if (!sections.length || !('IntersectionObserver' in window)) return;

  const spy = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = '#' + entry.target.id;
        links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === id));
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

  sections.forEach(s => spy.observe(s));
})();

/* =========================================================
   Stat counters
   ========================================================= */
(function () {
  const nums = document.querySelectorAll('[data-count]');
  if (!nums.length || !('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = +el.dataset.count;
      const dur = 1200;
      const start = performance.now();
      function tick(now) {
        const p = Math.min((now - start) / dur, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      io.unobserve(el);
    });
  }, { threshold: 0.6 });
  nums.forEach(n => io.observe(n));
})();

/* =========================================================
   Year
   ========================================================= */
(function () {
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();

/* =========================================================
   Floating tool logos: cursor repel
   ========================================================= */
(function () {
  const hero = document.querySelector('.hero');
  const tools = document.querySelectorAll('.float-tool');
  if (!hero || !tools.length) return;

  // Respect reduced motion + touch devices
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none)').matches;
  if (reduceMotion || isTouch) return;

  const MAX_DIST = 140;   // px — how close before a tile reacts
  const MAX_PUSH = 42;    // px — maximum displacement
  const EASE = 0.18;      // smoothing factor (0–1)

  // Base center + current offset per element
  const state = new Map();
  tools.forEach(el => {
    state.set(el, { cx: 0, cy: 0, tx: 0, ty: 0 });
  });

  let rafId = null;
  let pointerX = -9999;
  let pointerY = -9999;

  function measure() {
    tools.forEach(el => {
      const s = state.get(el);
      // offsetLeft / offsetTop are relative to .float-tools (its offsetParent)
      s.cx = el.offsetLeft + el.offsetWidth / 2;
      s.cy = el.offsetTop + el.offsetHeight / 2;
    });
  }

  function onMove(e) {
    const heroRect = hero.getBoundingClientRect();
    pointerX = e.clientX - heroRect.left;
    pointerY = e.clientY - heroRect.top;
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function onLeave() {
    pointerX = -9999;
    pointerY = -9999;
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function tick() {
    let active = false;

    tools.forEach(el => {
      const s = state.get(el);

      const dx = s.cx - pointerX;
      const dy = s.cy - pointerY;
      const dist = Math.hypot(dx, dy);

      let tx = 0;
      let ty = 0;
      if (dist < MAX_DIST && dist > 0.001) {
        const force = 1 - dist / MAX_DIST;           // 0 → 1
        const angle = Math.atan2(dy, dx);            // direction away from cursor
        tx = Math.cos(angle) * MAX_PUSH * force;
        ty = Math.sin(angle) * MAX_PUSH * force;
      }

      // Smooth interpolation toward target
      s.tx += (tx - s.tx) * EASE;
      s.ty += (ty - s.ty) * EASE;

      // Snap to zero when negligible so the idle float can resume
      if (Math.abs(s.tx) < 0.05 && Math.abs(s.ty) < 0.05) {
        s.tx = 0;
        s.ty = 0;
      }

      const moving = Math.abs(s.tx) > 0.1 || Math.abs(s.ty) > 0.1;
      if (moving) {
        el.classList.add('is-repelling');
        el.style.transform = `translate3d(${s.tx}px, ${s.ty}px, 0)`;
        active = true;
      } else {
        el.classList.remove('is-repelling');
        el.style.transform = '';
      }
    });

    if (active || pointerX > -9999) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  }

  // Re-measure when layout changes
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(measure);
    ro.observe(hero);
  } else {
    window.addEventListener('resize', measure, { passive: true });
  }
  measure();

  // Listen only on the hero (cheaper than document)
  hero.addEventListener('pointermove', onMove, { passive: true });
  hero.addEventListener('pointerleave', onLeave, { passive: true });
})();


/* ---------- Copy email ---------- */
(function () {
  const btn = document.getElementById('copyEmail');
  if (!btn) return;
  const label = btn.querySelector('span');
  btn.addEventListener('click', async () => {
    const email = btn.dataset.email || 'dfahim7@gmail.com';
    try {
      await navigator.clipboard.writeText(email);
      label.textContent = 'Copied!';
      btn.classList.add('is-copied');
    } catch {
      label.textContent = email;
    }
    setTimeout(() => {
      label.textContent = 'Copy email';
      btn.classList.remove('is-copied');
    }, 1800);
  });
})();
