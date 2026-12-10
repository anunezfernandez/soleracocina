/* ==========================================================
   Solera · Arranque y enrutado (hash) — funciona abriendo index.html
   directamente, sin servidor.
   ========================================================== */
(function () {
  const S = window.SOLERA, { $, $$ } = S.U, Store = S.Store;
  const routes = { inicio: 'inicio', recetas: 'recetas', tecnicas: 'tecnicas', ingredientes: 'ingredientes', cocina: 'cocina', compra: 'compra', datos: 'datos' };
  let current = null, redraw = null;

  const App = S.App = {};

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
    const name = routes[(location.hash.replace(/^#\/?/, '').split('/')[0]) || 'inicio'] || 'inicio';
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

  /* Clics globales: abrir receta y favoritas */
  document.addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    if (open) { e.preventDefault(); S.Views.openRecipe(open.dataset.open); return; }
    const fav = e.target.closest('[data-act="fav"]');
    if (fav) {
      const id = fav.dataset.id;
      Store.set(s => { s.favs[id] = !s.favs[id]; });
      S.toast(Store.get().favs[id] ? 'Añadida a favoritas' : 'Quitada de favoritas');
    }
  });

  /* Cuando cambian los datos, se refresca la vista sin recargar */
  Store.on(() => {
    updateBadge();
    const dlg = $('#recipeDialog');
    if (dlg.open && dlg._redraw) dlg._redraw();
    if (redraw) redraw();
  });

  addEventListener('hashchange', () => { const d = $('#recipeDialog'); if (d.open) d.close(); App.render(true); });
  addEventListener('resize', S.U.debounce(movePill, 100));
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
