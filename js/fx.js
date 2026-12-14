/* ==========================================================
   Solera · Efectos: intro, scroll, parallax, botones magnéticos,
   inclinación de tarjetas, ondas, cursor solar y sonido
   ========================================================== */
(function () {
  const S = window.SOLERA, { $, $$ } = S.U;
  const root = document.documentElement;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.classList.contains('reduce-motion');
  const fine = matchMedia('(pointer: fine)').matches;

  const Fx = S.Fx = {};

  /* ---------- Intro: amanecer (una vez por sesión) ---------- */
  Fx.intro = function () {
    const el = $('#intro');
    if (!el) return;
    let seen = false;
    try { seen = sessionStorage.getItem('solera.intro') === '1'; } catch (_) { }
    if (seen || reduce()) { el.remove(); return; }
    document.body.classList.add('intro-on', 'locked');
    const end = () => {
      if (el.classList.contains('done')) return;
      el.classList.add('done');
      document.body.classList.remove('locked');
      try { sessionStorage.setItem('solera.intro', '1'); } catch (_) { }
      setTimeout(() => el.remove(), 1200);
      removeEventListener('keydown', end);
      revealByRect();
    };
    el.addEventListener('click', end);
    addEventListener('keydown', end);
    setTimeout(end, 2600);
  };

  /* ---------- Apariciones al hacer scroll ----------
     Tres mecanismos, por orden:
     1. IntersectionObserver (el normal).
     2. Comprobación por posición en cada scroll, redimensionado y cambio de vista.
     3. Red de seguridad: pasados unos segundos, todo lo que esté por encima
        del borde inferior de la pantalla se revela aunque 1 y 2 fallen.
     Así ningún contenido puede quedarse oculto en ningún navegador. */
  const settle = el => {
    if (!el.matches('.rcard, .door')) return;
    const delay = reduce() ? 0 : 1250 + (parseFloat(getComputedStyle(el).getPropertyValue('--stagger')) || 0) * 70;
    setTimeout(() => el.classList.add('settled'), delay);
  };
  let io = null;
  const reveal = el => {
    if (el.classList.contains('in')) return;
    el.classList.add('in'); settle(el);
    if (io) io.unobserve(el);
  };
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) reveal(e.target); });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
  }

  function revealByRect(margin = .92) {
    $$('[data-reveal]:not(.in)').forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * margin && r.bottom > 0) reveal(el);
      else if (r.bottom <= 0) reveal(el); // ya se ha pasado de largo
    });
  }
  Fx.revealByRect = revealByRect;

  let safety;
  Fx.scan = function (scope = document) {
    $$('[data-reveal]:not(.in)', scope).forEach(el => {
      if (reduce() || !io) reveal(el);
      else io.observe(el);
    });
    requestAnimationFrame(() => revealByRect());
    clearTimeout(safety);
    safety = setTimeout(() => revealByRect(1), 2500);
    $$('[data-count]', scope).forEach(countUp);
    $$('.tilt', scope).forEach(tilt);
  };

  /* ---------- Scroll: progreso solar, cabecera y parallax ---------- */
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      root.style.setProperty('--scroll', max > 0 ? (y / max).toFixed(4) : 0);
      $('.topbar')?.classList.toggle('scrolled', y > 20);
      revealByRect();
      if (!reduce()) $$('[data-speed]').forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) return;
        el.style.setProperty('--py', ((r.top + r.height / 2 - innerHeight / 2) * -parseFloat(el.dataset.speed)).toFixed(1) + 'px');
      });
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  addEventListener('load', () => revealByRect());
  Fx.refresh = onScroll;

  /* ---------- Contadores ---------- */
  function countUp(el) {
    if (el.dataset.counted) return; el.dataset.counted = 1;
    const to = +el.dataset.count || 0;
    if (reduce() || !to || !('IntersectionObserver' in window)) { el.textContent = to; return; }
    const dur = 1200;
    let t0 = 0;
    const step = now => {
      if (!t0) t0 = now;
      const p = Math.min(1, (now - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    const obs = new IntersectionObserver(([en]) => { if (en.isIntersecting) { requestAnimationFrame(step); obs.disconnect(); } });
    obs.observe(el);
  }

  /* ---------- Tarjetas que se inclinan ---------- */
  function tilt(el) {
    if (!fine || el.dataset.tilt) return; el.dataset.tilt = 1;
    el.addEventListener('pointermove', e => {
      if (reduce()) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg');
      el.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -10 + 'deg');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  }

  /* ---------- Botones magnéticos + onda al pulsar ---------- */
  document.addEventListener('pointermove', e => {
    if (!fine || reduce()) return;
    const m = e.target.closest?.('.magnetic');
    $$('.magnetic.pulled').forEach(b => { if (b !== m) { b.style.transform = ''; b.classList.remove('pulled'); } });
    if (!m) return;
    const r = m.getBoundingClientRect();
    m.classList.add('pulled');
    m.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px, ${(e.clientY - r.top - r.height / 2) * .35}px)`;
  });
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('.btn');
    if (!b || reduce()) return;
    const r = b.getBoundingClientRect(), d = Math.max(r.width, r.height);
    const s = document.createElement('span');
    s.className = 'ripple';
    s.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.appendChild(s); setTimeout(() => s.remove(), 700);
  });

  /* ---------- Cursor solar ---------- */
  Fx.cursor = function () {
    const c = $('.cursor-sun');
    if (!c || !fine) return;
    let x = -100, y = -100, cx = x, cy = y, raf;
    const loop = () => { cx += (x - cx) * .2; cy += (y - cy) * .2; c.style.transform = `translate(${cx}px, ${cy}px)`; raf = requestAnimationFrame(loop); };
    document.addEventListener('pointermove', e => {
      if (reduce()) { c.classList.remove('on'); return; }
      x = e.clientX; y = e.clientY; c.classList.add('on');
      c.classList.toggle('big', !!e.target.closest?.('a, button, .chip, summary, .rcard, input, select'));
      if (!raf) loop();
    });
    document.addEventListener('pointerleave', () => c.classList.remove('on'));
  };

  /* ---------- Avisos ---------- */
  S.toast = function (msg) {
    const box = $('#toast'); if (!box) return;
    const d = document.createElement('div'); d.textContent = msg; box.appendChild(d);
    setTimeout(() => { d.style.transition = 'opacity .4s'; d.style.opacity = 0; setTimeout(() => d.remove(), 400); }, 2600);
  };

  /* ---------- Sonido de temporizador ---------- */
  let ctx;
  Fx.beep = function () {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      [0, .25, .5].forEach((t, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = [660, 880, 990][i]; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(.0001, ctx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(.25, ctx.currentTime + t + .02);
        g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + t + .22);
        o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + .25);
      });
    } catch (_) { }
  };

  Fx.reduce = reduce;
})();
