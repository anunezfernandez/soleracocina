/* ==========================================================
   Solera · Arranque y enrutado (hash) — funciona abriendo index.html
   directamente, sin servidor.
   Rutas: #/seccion. Los enlaces #ancla (sin barra) son saltos dentro
   de la página y no cambian de vista.
   ========================================================== */
(function () {
  const S = window.SOLERA, { $, $$ } = S.U, Store = S.Store;
  const routes = { inicio: 'inicio', recetas: 'recetas', tecnicas: 'tecnicas', ingredientes: 'ingredientes', cocina: 'cocina', compra: 'compra', datos: 'datos' };
  let current = null, redraw = null;

  const App = S.App = {};
  const isRoute = h => !h || h === '#' || h.startsWith('#/');

  App.applyPrefs = function () {
    const st = Store.get();
    document.documentElement.dataset.theme = st.theme || 'auto';
    document.documentElement.classList.toggle('reduce-motion', st.motion === 'reduce');
    const dark = st.theme === 'dark' || (st.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    $('meta[name="theme-color"]').setAttribute('content', dark ? '#16100C' : '#FBF5EA');
    $('#themeBtn').setAttribute('aria-label', dark ? 'Cambiar a tema de día' : 'Cambiar a tema de noche');
    $('#themeBtn').textContent = dark ? '☀️' : '🌙';
  };

  function movePill() {
    const nav = $('.nav'), a = $('.nav a[aria-current="page"]'), pill = $('.nav-pill');
    if (!a) { pill.style.width = '0'; return; }
    pill.style.width = a.offsetWidth + 'px';
    pill.style.transform = `translateX(${a.offsetLeft}px)`;
    if (nav.scrollWidth > nav.clientWidth) a.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  function updateBadge() { $('#listBadge').textContent = Store.get().list.length || ''; }

  App.render = function (scrollTop = false) {
    const hash = isRoute(location.hash) ? location.hash : '';
    const name = routes[(hash.replace(/^#\/?/, '').split('/')[0]) || 'inicio'] || 'inicio';
    const swap = () => {
      const view = S.Views[name]();
      const main = $('#main');
      main.innerHTML = view.html;
      document.title = `${view.title} · Solera`;
      redraw = view.mount ? view.mount(main) || null : null;
      $$('.nav a').forEach(a => { if (a.dataset.route === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      movePill();
      S.Fx.scan(main);
      if (scrollTop) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
      S.Fx.refresh();
    };
    const changed = current !== name; current = name;
    if (changed && document.startViewTransition && !S.Fx.reduce()) document.startViewTransition(swap);
    else swap();
  };

  /* Saltos dentro de la página (#main, #hoy…): desplazan sin pasar por el enrutador */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || isRoute(a.getAttribute('href'))) return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: S.Fx.reduce() ? 'auto' : 'smooth', block: 'start' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* Clics globales: abrir receta y favoritas */
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    if (open) { e.preventDefault(); S.Views.openRecipe(open.dataset.open); return; }
    const fav = e.target.closest('[data-act="fav"]');
    if (fav) {
      const id = fav.dataset.id;
      // Se guarda sin repintar la vista: solo se actualizan los botones afectados
      Store.set(s => { s.favs[id] = !s.favs[id]; }, true);
      S.Views.syncFavs(id);
      if (current === 'recetas' && S.ui.favs && redraw) redraw();
      S.toast(Store.get().favs[id] ? 'Añadida a favoritas' : 'Quitada de favoritas');
    }
  });

  /* Cuando cambian los datos, se refresca la vista sin recargar */
  Store.on(() => {
    updateBadge();
    const dlg = $('#recipeDialog');
    if (dlg.open && dlg._sync) dlg._sync();
    if (redraw) redraw();
  });

  addEventListener('hashchange', () => {
    if (!isRoute(location.hash)) return;
    const d = $('#recipeDialog'); if (d.open) d.close();
    App.render(true);
  });
  addEventListener('resize', S.U.debounce(movePill, 100));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(movePill);
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', App.applyPrefs);

  $('#themeBtn').addEventListener('click', () => {
    const dark = document.documentElement.dataset.theme === 'dark' || (document.documentElement.dataset.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    Store.set(s => { s.theme = dark ? 'light' : 'dark'; }, true);
    App.applyPrefs();
  });

  App.applyPrefs();
  updateBadge();
  S.Fx.intro();
  S.Fx.cursor();
  App.render();
  $('#year').textContent = new Date().getFullYear();
})();
