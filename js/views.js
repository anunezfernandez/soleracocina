/* ==========================================================
   Solera · Vistas
   Cada vista devuelve { title, html, mount(root) }.
   mount puede devolver una función que se llama cuando cambian los datos.
   ========================================================== */
(function () {
  const S = window.SOLERA, U = S.U, { $, $$, esc } = U, Store = S.Store;
  const V = S.Views = {};
  const ui = S.ui = {
    q: '', cats: new Set(), ings: new Set(), tools: new Set(), mine: false, can: false, favs: false, maxTime: 0, sort: 'match', explore: 'ajo', filtersOpen: false,
    mapQ: '', mapFam: '',   // filtros del mapa de ingredientes
    kitQ: '', kitFam: ''    // filtros de Mi cocina
  };

  const icon = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    clock: '⏱', tool: '🍳'
  };
  const dots = n => `<span class="dots" aria-label="Dificultad ${n} de 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  const sunDeco = (hue = 38) => `<div class="deco" aria-hidden="true" style="background:radial-gradient(circle at 35% 30%, hsl(${hue} 90% 78%), hsl(${hue - 10} 80% 55%))"></div>`;
  const favLabel = (on, name) => `${on ? 'Quitar de favoritas' : 'Añadir a favoritas'}: ${name}`;

  /* ---------- Filtros de ingredientes compartidos (Laboratorio y Mi cocina) ---------- */
  const MINE = '__mine';   // categoría «Mis productos» (productos propios sin categoría)
  const matches = (item, q) => !q || U.norm(item.name).includes(q) || (item.alias || []).some(a => U.norm(a).includes(q));

  /* Desplegable estilizado: botón + lista de opciones (patrón listbox accesible).
     opts: [{ value, label, hue, count, cls }] */
  const ddDot = o => `<span class="dd-dot ${o.cls || ''}" style="--h:${o.hue ?? 38}" aria-hidden="true"></span>`;
  function dropdownHTML(key, label, opts, value) {
    const cur = opts.find(o => o.value === value) || opts[0];
    return `<div class="dd" data-dd="${key}">
      <span class="sr-only" id="${key}-lbl">${esc(label)}</span>
      <button type="button" class="dd-btn" id="${key}-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="${key}-list" aria-labelledby="${key}-lbl ${key}-btn">
        ${ddDot(cur)}<span class="dd-val"><small>Categoría</small><span data-dd-text>${esc(cur.label)}</span></span><span class="dd-chev" aria-hidden="true">▾</span>
      </button>
      <ul class="dd-list" id="${key}-list" role="listbox" tabindex="-1" aria-labelledby="${key}-lbl" hidden>
        ${opts.map((o, i) => `<li class="dd-opt" role="option" id="${key}-o${i}" data-value="${esc(o.value)}" aria-selected="${o.value === cur.value}">${ddDot(o)}<span>${esc(o.label)}</span><small>${o.count}</small></li>`).join('')}
      </ul>
    </div>`;
  }
  function initDropdown(root, key, onChange) {
    const el = $(`[data-dd="${key}"]`, root); if (!el) return;
    const btn = $('.dd-btn', el), list = $('.dd-list', el), opts = $$('.dd-opt', list);
    let active = Math.max(0, opts.findIndex(o => o.getAttribute('aria-selected') === 'true'));
    let typed = '', typedAt = 0;
    const setActive = i => {
      active = Math.min(opts.length - 1, Math.max(0, i));
      opts.forEach((o, n) => o.classList.toggle('active', n === active));
      list.setAttribute('aria-activedescendant', opts[active].id);
      opts[active].scrollIntoView({ block: 'nearest' });
    };
    const open = () => {
      el.classList.add('open'); list.hidden = false; btn.setAttribute('aria-expanded', 'true');
      setActive(opts.findIndex(o => o.getAttribute('aria-selected') === 'true'));
      list.focus({ preventScroll: true });
      // Si la lista queda por debajo del borde de la pantalla, se desplaza lo justo para verla
      list.scrollIntoView({ block: 'nearest', behavior: S.Fx.reduce() ? 'auto' : 'smooth' });
    };
    const close = refocus => {
      if (list.hidden) return;
      el.classList.remove('open'); list.hidden = true; btn.setAttribute('aria-expanded', 'false');
      if (refocus) btn.focus({ preventScroll: true });
    };
    const choose = i => {
      const o = opts[i];
      opts.forEach(x => x.setAttribute('aria-selected', x === o));
      $('[data-dd-text]', btn).textContent = $('span:nth-child(2)', o).textContent;
      $('.dd-dot', btn).replaceWith($('.dd-dot', o).cloneNode(true));
      close(true);
      onChange(o.dataset.value);
    };
    btn.addEventListener('click', () => list.hidden ? open() : close(true));
    btn.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); open(); } });
    list.addEventListener('keydown', e => {
      const k = e.key;
      if (k === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (k === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (k === 'Home') { e.preventDefault(); setActive(0); }
      else if (k === 'End') { e.preventDefault(); setActive(opts.length - 1); }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(active); }
      else if (k === 'Escape') { e.preventDefault(); close(true); }
      else if (k === 'Tab') close(false);
      else if (k.length === 1 && /\S/.test(k)) {
        // Búsqueda por teclado: escribir las primeras letras salta a la opción
        const now = Date.now(); typed = (now - typedAt < 700 ? typed : '') + U.norm(k); typedAt = now;
        const start = typed.length === 1 ? active + 1 : active;
        for (let n = 0; n < opts.length; n++) {
          const i = (start + n) % opts.length;
          if (U.norm($('span:nth-child(2)', opts[i]).textContent).startsWith(typed)) { setActive(i); break; }
        }
      }
    });
    list.addEventListener('click', e => { const o = e.target.closest('.dd-opt'); if (o) choose(opts.indexOf(o)); });
    list.addEventListener('pointermove', e => { const o = e.target.closest('.dd-opt'); if (o) setActive(opts.indexOf(o)); });
    list.addEventListener('focusout', e => { if (!el.contains(e.relatedTarget)) close(false); });
    const outside = e => {
      if (!el.isConnected) { document.removeEventListener('pointerdown', outside); return; }
      if (!el.contains(e.target)) close(false);
    };
    document.addEventListener('pointerdown', outside);
  }

  /* ---------- Tarjeta de receta ----------
     still = true: la tarjeta aparece ya visible (sin animación de entrada).
     Se usa al refrescar resultados para que no parpadeen. */
  V.card = function (r, i = 0, still = false) {
    const st = Store.get(), miss = Store.missing(r), missT = Store.missingTools(r);
    const status = !miss.length && !missT.length ? '<span class="pill ok">✓ Puedes hacerla</span>'
      : `<span class="pill warn">Faltan ${miss.length + missT.length}</span>`;
    const on = !!st.favs[r.id];
    return `<article class="rcard tilt${still ? ' in settled' : ''}" data-reveal="up" style="--h:${r.hue};--stagger:${i % 6}">
      <div class="art"><span class="emoji" aria-hidden="true">${r.emoji}</span></div>
      <div class="status">${status}</div>
      <button class="fav" type="button" data-act="fav" data-id="${r.id}" aria-pressed="${on}" aria-label="${esc(favLabel(on, r.name))}">${on ? '❤️' : '🤍'}</button>
      <div class="body">
        <h3><button type="button" class="stretch" data-open="${r.id}">${esc(r.name)}</button></h3>
        <div class="meta"><span>${esc(r.origin)}</span><span>${icon.clock} ${U.mins(r.prep + r.cook)}${r.rest ? ' + reposo' : ''}</span>${dots(r.diff)}</div>
        <div class="chips">${r.cats.map(c => `<span class="chip tag">${S.categories[c]}</span>`).join('')}${st.done[r.id] ? '<span class="chip tag">Hecha ✓</span>' : ''}</div>
      </div>
    </article>`;
  };

  /* Actualiza en el sitio todos los botones de favorita de una receta */
  V.syncFavs = function (id) {
    const on = !!Store.get().favs[id], r = S.recipe[id];
    $$(`[data-act="fav"][data-id="${CSS.escape(id)}"]`).forEach(b => {
      b.setAttribute('aria-pressed', on);
      if (b.classList.contains('fav')) {
        b.textContent = on ? '❤️' : '🤍';
        b.setAttribute('aria-label', favLabel(on, r ? r.name : id));
        b.classList.remove('popped'); void b.offsetWidth; b.classList.add('popped');
      } else b.textContent = on ? '❤️ Favorita' : '🤍 Favorita';
    });
  };

  /* ================= INICIO ================= */
  V.inicio = function () {
    const st = Store.get();
    const can = S.recipes.filter(Store.canMake).length;
    const today = new Date().toISOString().slice(0, 10);
    const pick = S.recipes[U.hash(today) % S.recipes.length];
    const orbit1 = ['🍅', '🫒', '🍋', '🧄', '🌶️', '🍊'], orbit2 = ['🥖', '🧀', '🥚', '🍯'];
    const place = (arr, r) => arr.map((e, i) => { const a = i / arr.length * Math.PI * 2; return `<span style="left:${50 + Math.cos(a) * r - 5}%;top:${50 + Math.sin(a) * r - 5}%">${e}</span>`; }).join('');
    const words = ['aceite', 'albero', 'azahar', 'cal', 'sal', 'naranja amarga', 'pimentón', 'comino', 'soja', 'lima', 'miel', 'jengibre', 'sobremesa'];
    const mq = [...words, ...words].map(w => `<span>${w}</span><span aria-hidden="true">✺</span>`).join('');

    return {
      title: 'Inicio',
      html: `
      <section class="hero">
        <div class="wrap">
          <div>
            <span class="eyebrow fade-up" style="--d:0">Recetario personal · Hecho en el sur</span>
            <h1><span class="line"><span style="--d:1">Cocina</span></span><span class="line"><span style="--d:2">con <em>sol</em>,</span></span><span class="line"><span style="--d:3">come <em>del mundo</em>.</span></span></h1>
            <p class="hero-lead fade-up" style="--d:4">Tu despensa, tus utensilios y ${S.recipes.length} recetas que se adaptan a lo que tienes. Sin cuentas ni servidores: todo vive en tu ordenador.</p>
            <div class="hero-cta fade-up" style="--d:5">
              <a class="btn magnetic" href="#/recetas">Explorar recetas <span class="arrow" aria-hidden="true">→</span></a>
              <a class="btn ghost magnetic" href="#/cocina">Configurar mi cocina</a>
            </div>
          </div>
          <div class="sun-stage fade-up" style="--d:2" aria-hidden="true">
            <div class="sun-blob" data-speed=".08"></div>
            <div class="orbit">${place(orbit1, 46)}</div>
            <div class="orbit o2">${place(orbit2, 36)}</div>
          </div>
        </div>
        <div class="hills" aria-hidden="true">
          <svg viewBox="0 0 1440 260" preserveAspectRatio="none" data-speed=".05"><path fill="var(--aceituna-2)" opacity=".55" d="M0 160 C 180 90 320 120 480 150 S 820 70 1000 120 S 1300 170 1440 110 V260 H0Z"/></svg>
          <svg viewBox="0 0 1440 260" preserveAspectRatio="none" data-speed=".02"><path fill="var(--aceituna)" d="M0 200 C 220 150 380 190 620 175 S 980 130 1180 170 S 1380 200 1440 185 V260 H0Z"/></svg>
        </div>
        <a class="scroll-cue" href="#hoy"><i></i>Desliza</a>
      </section>

      <div class="marquee" aria-hidden="true"><div class="marquee-track">${mq}</div></div>

      <section class="section" id="hoy" tabindex="-1">
        <div class="wrap">
          <div class="section-head"><div><span class="eyebrow" data-reveal="left">Tu cocina hoy</span><h2 data-reveal="up">Lo que tienes, <em>a la vista</em>.</h2></div></div>
          <div class="stats">
            <div class="stat" data-reveal="up" style="--stagger:0"><b data-count="${can}">${can}</b><span>recetas que puedes hacer ya</span></div>
            <div class="stat" data-reveal="up" style="--stagger:1"><b data-count="${Object.values(st.pantry).filter(Boolean).length}">0</b><span>productos en tu despensa</span></div>
            <div class="stat" data-reveal="up" style="--stagger:2"><b data-count="${st.list.length}">0</b><span>cosas en la lista de la compra</span></div>
            <div class="stat" data-reveal="up" style="--stagger:3"><b data-count="${Object.values(st.favs).filter(Boolean).length}">0</b><span>favoritas</span></div>
          </div>
        </div>
      </section>

      <section class="section tiled">
        <div class="wrap">
          <div class="section-head"><div><span class="eyebrow" data-reveal="left">Tres caminos</span><h2 data-reveal="up">Aprende, prueba, <em>inventa</em>.</h2></div><p data-reveal="up">Las recetas te dan resultados hoy. Las técnicas y el laboratorio te enseñan a cocinar sin receta.</p></div>
          <div class="grid cards">
            <a class="door d1 tilt" href="#/recetas" data-reveal="clip" style="--stagger:0"><h3>Recetas</h3><p>Filtra por ingredientes, utensilios y tiempo. Cada ficha genera su lista de la compra.</p><span class="big" aria-hidden="true">🥘</span><span class="go" aria-hidden="true">→</span></a>
            <a class="door d2 tilt" href="#/tecnicas" data-reveal="clip" style="--stagger:1"><h3>Técnicas</h3><p>${S.techniques.length} técnicas con claves, errores habituales y recetas para practicarlas.</p><span class="big" aria-hidden="true">🔥</span><span class="go" aria-hidden="true">→</span></a>
            <a class="door d3 tilt" href="#/ingredientes" data-reveal="clip" style="--stagger:2"><h3>Laboratorio</h3><p>Afinidades entre ${S.ingredients.length} ingredientes y seis métodos para crear platos nuevos.</p><span class="big" aria-hidden="true">🧪</span><span class="go" aria-hidden="true">→</span></a>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="wrap split even center">
          <div>
            <span class="eyebrow" data-reveal="left">Propuesta del día</span>
            <h2 data-reveal="up">${esc(pick.name)}</h2>
            <p class="muted" data-reveal="up">${esc(pick.desc)}</p>
            <div class="row" data-reveal="up"><button type="button" class="btn magnetic" data-open="${pick.id}">Ver receta <span class="arrow" aria-hidden="true">→</span></button><span class="muted">${U.mins(pick.total)} · ${esc(pick.origin)}</span></div>
          </div>
          <div data-reveal="scale">${V.card(pick)}</div>
        </div>
      </section>`
    };
  };

  /* ================= RECETAS ================= */
  function filtered() {
    const q = U.norm(ui.q).trim();
    let list = S.recipes.filter(r => {
      if (ui.cats.size && !r.cats.some(c => ui.cats.has(c))) return false;
      if (ui.ings.size && ![...ui.ings].every(id => r.ings.some(i => i.id === id))) return false;
      if (ui.tools.size && ![...ui.tools].every(t => r.tools.includes(t))) return false;
      if (ui.mine && Store.missingTools(r).length) return false;
      if (ui.can && !Store.canMake(r)) return false;
      if (ui.favs && !Store.get().favs[r.id]) return false;
      if (ui.maxTime && r.prep + r.cook > ui.maxTime) return false;
      if (q) {
        const hay = U.norm([r.name, r.origin, r.desc, ...r.ings.map(i => Store.ingName(i.id)), ...r.tools.map(t => S.tool[t]), ...r.tech.map(t => S.tech[t].name), ...r.cats.map(c => S.categories[c])].join(' '));
        if (!q.split(/\s+/).every(w => hay.includes(w))) return false;
      }
      return true;
    });
    const sorters = {
      match: (a, b) => Store.missing(a).length - Store.missing(b).length || a.total - b.total,
      time: (a, b) => (a.prep + a.cook) - (b.prep + b.cook),
      name: (a, b) => a.name.localeCompare(b.name, 'es')
    };
    return list.sort(sorters[ui.sort] || sorters.match);
  }
  const activeFilters = () => ui.cats.size + ui.ings.size + ui.tools.size + (ui.mine ? 1 : 0) + (ui.can ? 1 : 0) + (ui.favs ? 1 : 0) + (ui.maxTime ? 1 : 0);

  V.recetas = function () {
    const usedIngs = [...new Set(S.recipes.flatMap(r => r.ings.map(i => i.id)))].filter(id => id !== 'sal').sort((a, b) => Store.ingName(a).localeCompare(Store.ingName(b), 'es'));
    return {
      title: 'Recetas',
      html: `
      <section class="page-hero"><div class="wrap">${sunDeco(20)}
        <span class="eyebrow">Recetario</span>
        <h1 data-reveal="up">Recetas <em>a tu medida</em></h1>
        <p data-reveal="up">Busca por nombre, ingrediente, técnica o utensilio. Las que puedes hacer con lo que tienes aparecen primero.</p>
        <div class="search" data-reveal="up" style="margin-top:1.6rem">${icon.search}<label class="sr-only" for="q">Buscar recetas</label><input id="q" class="input" type="search" placeholder="Prueba con «airfryer», «limón» o «emulsionar»…" value="${esc(ui.q)}" autocomplete="off"></div>
        <button type="button" class="btn soft small filters-toggle" id="fToggle" aria-controls="filters" aria-expanded="${ui.filtersOpen}" style="margin-top:1rem">Filtros <span id="fCount"></span></button>
      </div></section>
      <section class="wrap split" style="padding-bottom:3rem">
        <aside class="panel collapsible${ui.filtersOpen ? ' open' : ''}" id="filters" aria-label="Filtros">
          <div class="row" style="justify-content:space-between"><h3>Filtros</h3><button type="button" class="btn soft small" id="clearF">Limpiar</button></div>
          <div><span class="label">Momento</span><div class="chips" style="margin-top:.5rem">${Object.entries(S.categories).map(([k, v]) => `<button type="button" class="chip" data-f-cat="${k}" aria-pressed="${ui.cats.has(k)}">${v}</button>`).join('')}</div></div>
          <div class="field"><label for="fIng">Con estos ingredientes</label>
            <select id="fIng" class="input"><option value="">Añadir ingrediente…</option>${usedIngs.map(id => `<option value="${id}">${esc(Store.ingName(id))}</option>`).join('')}</select>
            <div class="chips" id="ingSel"></div></div>
          <div><span class="label">Que use</span><div class="chips" style="margin-top:.5rem">${S.tools.map(([id, n]) => `<button type="button" class="chip" data-f-tool="${id}" aria-pressed="${ui.tools.has(id)}">${esc(n)}</button>`).join('')}</div></div>
          <div class="field"><label for="fTime">Tiempo activo máximo</label>
            <select id="fTime" class="input">${[[0, 'Sin límite'], [15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '1 hora']].map(([v, l]) => `<option value="${v}" ${ui.maxTime == v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <label class="toggle"><input type="checkbox" id="fCan" ${ui.can ? 'checked' : ''}> Puedo hacerla ya</label>
          <label class="toggle"><input type="checkbox" id="fMine" ${ui.mine ? 'checked' : ''}> Solo con mis utensilios</label>
          <label class="toggle"><input type="checkbox" id="fFav" ${ui.favs ? 'checked' : ''}> Solo favoritas</label>
        </aside>
        <div>
          <div class="results-bar"><p id="count" aria-live="polite" style="margin:0"></p>
            <label class="row"><span class="label">Ordenar</span><select id="sort" class="input" style="width:auto;min-height:40px">
              <option value="match" ${ui.sort === 'match' ? 'selected' : ''}>Lo que tengo</option><option value="time" ${ui.sort === 'time' ? 'selected' : ''}>Más rápidas</option><option value="name" ${ui.sort === 'name' ? 'selected' : ''}>A-Z</option></select></label></div>
          <div class="grid cards" id="results"></div>
        </div>
      </section>`,
      mount(root) {
        const draw = (still = false) => {
          const list = filtered();
          $('#count', root).textContent = `${list.length} ${list.length === 1 ? 'receta' : 'recetas'}`;
          $('#results', root).innerHTML = list.length ? list.map((r, i) => V.card(r, i, still)).join('')
            : `<div class="empty" style="grid-column:1/-1"><span class="e">🍽️</span><p>No hay recetas con esos filtros. Quita alguno o prueba otra búsqueda.</p></div>`;
          $('#ingSel', root).innerHTML = [...ui.ings].map(id => `<button type="button" class="chip" aria-pressed="true" data-rm-ing="${id}">${esc(Store.ingName(id))} <span class="x" aria-hidden="true">✕</span><span class="sr-only">quitar</span></button>`).join('');
          const n = activeFilters();
          $('#fCount', root).textContent = n ? `(${n})` : '';
          S.Fx.scan(root);
        };
        $('#fToggle', root).addEventListener('click', e => {
          ui.filtersOpen = !ui.filtersOpen;
          $('#filters', root).classList.toggle('open', ui.filtersOpen);
          e.currentTarget.setAttribute('aria-expanded', ui.filtersOpen);
        });
        $('#q', root).addEventListener('input', U.debounce(e => { ui.q = e.target.value; draw(); }, 150));
        $('#fIng', root).addEventListener('change', e => { if (e.target.value) ui.ings.add(e.target.value); e.target.value = ''; draw(); });
        $('#fTime', root).addEventListener('change', e => { ui.maxTime = +e.target.value; draw(); });
        $('#sort', root).addEventListener('change', e => { ui.sort = e.target.value; draw(); });
        [['#fCan', 'can'], ['#fMine', 'mine'], ['#fFav', 'favs']].forEach(([sel, k]) => $(sel, root).addEventListener('change', e => { ui[k] = e.target.checked; draw(); }));
        root.addEventListener('click', e => {
          const c = e.target.closest('[data-f-cat],[data-f-tool],[data-rm-ing],#clearF');
          if (!c) return;
          if (c.id === 'clearF') {
            Object.assign(ui, { q: '', mine: false, can: false, favs: false, maxTime: 0 }); ui.cats.clear(); ui.ings.clear(); ui.tools.clear();
            S.App.render(); return;
          }
          if (c.dataset.rmIng) ui.ings.delete(c.dataset.rmIng);
          const set = c.dataset.fCat ? ui.cats : c.dataset.fTool ? ui.tools : null;
          if (set) { const v = c.dataset.fCat || c.dataset.fTool; set.has(v) ? set.delete(v) : set.add(v); c.setAttribute('aria-pressed', set.has(v)); }
          draw();
        });
        draw();
        return () => draw(true);
      }
    };
  };

  /* ================= TÉCNICAS ================= */
  V.tecnicas = function () {
    const lv = ['', 'Base', 'Intermedia', 'Avanzada'];
    return {
      title: 'Técnicas',
      html: `
      <section class="page-hero"><div class="wrap">${sunDeco(215)}
        <span class="eyebrow">Escuela</span>
        <h1 data-reveal="up">Técnicas que <em>cambian</em> un plato</h1>
        <p data-reveal="up">Si dominas una técnica, la aplicas a cualquier ingrediente. Cada una enlaza con recetas donde practicarla.</p>
      </div></section>
      <section class="wrap grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));align-items:start;padding-bottom:3rem">
        ${S.techniques.map((t, i) => {
          const rs = S.recipes.filter(r => r.tech.includes(t.id));
          return `<details class="tech" id="t-${t.id}" data-reveal="up" style="--stagger:${i % 4}">
            <summary><span class="ti" aria-hidden="true">${t.icon}</span><span><h3>${esc(t.name)}</h3><span class="muted">${lv[t.level]} · ${rs.length} ${rs.length === 1 ? 'receta' : 'recetas'}</span></span><span class="plus" aria-hidden="true">+</span></summary>
            <div class="content">
              <p style="margin:0">${esc(t.what)}</p>
              <div><span class="label">Claves</span><ul class="k">${t.keys.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>
              <div><span class="label">Errores frecuentes</span><ul class="k e">${t.errors.map(k => `<li>${esc(k)}</li>`).join('')}</ul></div>
              ${rs.length ? `<div><span class="label">Practícala en</span><div class="chips" style="margin-top:.4rem">${rs.map(r => `<button type="button" class="chip" data-open="${r.id}">${r.emoji} ${esc(r.name)}</button>`).join('')}</div></div>` : ''}
            </div></details>`;
        }).join('')}
      </section>`,
      mount(root) {
        const id = location.hash.split('/')[2];
        if (id) { const d = $('#t-' + CSS.escape(id), root); if (d) { d.open = true; d.classList.add('in'); setTimeout(() => d.scrollIntoView({ block: 'center' }), 300); } }
      }
    };
  };

  /* ================= INGREDIENTES + LABORATORIO ================= */
  const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];
  const kits = {
    'Andalucía': ['aceite', 'ajo', 'pimenton', 'vinagre'], 'Japón': ['soja', 'jengibre', 'sesamo', 'miel'],
    'México': ['lima', 'cilantro', 'comino', 'guindilla'], 'India': ['curry', 'yogur', 'cilantro', 'jengibre'],
    'Italia': ['queso_curado', 'albahaca', 'ajo', 'aceite'], 'Magreb': ['comino', 'canela', 'limon', 'pimenton']
  };
  const N = id => Store.ingName(id);
  const methods = {
    asociacion: { name: 'Asociación', desc: 'Encadena afinidades: A combina con B, B con C.',
      run(a) { const b = pickOne(S.ing[a].pairs) || 'aceite'; const c = pickOne(S.ing[b].pairs.filter(x => x !== a)) || 'limon'; const t = pickOne(S.techniques);
        return { title: `${N(a)} · ${N(b)} · ${N(c)}`, text: `${N(a)} y ${N(b)} comparten afinidad, y ${N(c)} conecta con ${N(b)}. Cocina ${N(a)} con la técnica «${t.name}», acompaña con ${N(b)} y usa ${N(c)} como toque final.`, ings: [a, b, c], tech: t.id }; } },
    tecnica: { name: 'Cambio de técnica', desc: 'Toma una receta conocida y cocina su ingrediente principal de otra forma.',
      run(a) { const r = pickOne(S.recipes.filter(x => x.ings.some(i => i.id === a))) || pickOne(S.recipes); const from = S.tech[r.tech[0]] || S.tech.sofreir; const to = pickOne(S.techniques.filter(t => t.id !== from.id));
        return { title: `${r.name}, pero con «${to.name}»`, text: `La receta original usa «${from.name}». Cambia ese paso por «${to.name}» y observa cómo varía la textura. ${to.keys[0]}`, ings: r.ings.slice(0, 4).map(i => i.id), tech: to.id, recipe: r.id }; } },
    textura: { name: 'Cambio de textura', desc: 'Un mismo ingrediente en dos texturas en el plato.',
      run(a) { const opts = [['en crema (triturado con aceite)', 'crujiente (airfryer o frito)'], ['confitado y tierno', 'en láminas crudas o tostadas'], ['en caldo o infusión', 'dorado a la plancha']]; const [x, y] = pickOne(opts);
        return { title: `${N(a)} en dos texturas`, text: `Sirve ${N(a).toLowerCase()} ${x} y también ${y}. El contraste entre ambas texturas hace que el ingrediente resulte nuevo.`, ings: [a, ...S.ing[a].pairs.slice(0, 2)] }; } },
    dulcesalado: { name: 'Dulce-salado', desc: 'Contrasta un ingrediente con su opuesto.',
      run(a) { const sweet = ['dulces', 'frutas'].includes(S.ing[a].fam); const pool = sweet ? ['sal', 'jamon_serrano', 'queso_curado', 'aceite', 'pimienta'] : ['miel', 'naranja', 'chocolate', 'fresa', 'canela']; const b = pickOne(S.ing[a].contrast.filter(x => pool.includes(x))) || pickOne(pool);
        return { title: `${N(a)} con ${N(b).toLowerCase()}`, text: `${sweet ? 'Lleva este dulce al terreno salado' : 'Busca el contrapunto dulce'}: combina ${N(a).toLowerCase()} con ${N(b).toLowerCase()} en poca cantidad. Prueba antes de añadir más; el contraste debe sorprender sin tapar el ingrediente principal.`, ings: [a, b] }; } },
    adaptacion: { name: 'Adaptación', desc: 'Lleva una receta a otra cocina cambiando su aliño.',
      run(a) { const r = pickOne(S.recipes.filter(x => x.ings.some(i => i.id === a))) || pickOne(S.recipes); const [where, kit] = pickOne(Object.entries(kits));
        return { title: `${r.name} al estilo de ${where}`, text: `Mantén la base de la receta y sustituye su aliño por ${kit.map(N).map(s => s.toLowerCase()).join(', ')}. Ajusta las cantidades probando poco a poco.`, ings: kit, recipe: r.id }; } },
    deconstruccion: { name: 'Deconstrucción', desc: 'Separa los elementos de un plato y sírvelos por partes.',
      run(a) { const r = pickOne(S.recipes.filter(x => x.ings.some(i => i.id === a) && x.ings.length > 3)) || S.recipe.salmorejo; const parts = r.ings.filter(i => i.id !== 'sal').slice(0, 4);
        return { title: `${r.name}, deconstruido`, text: `Prepara por separado ${parts.map(i => N(i.id).toLowerCase()).join(', ')}. Sirve cada elemento con su propia textura en el mismo plato, de modo que cada bocado reúna todos los sabores del original.`, ings: parts.map(i => i.id), recipe: r.id }; } }
  };

  V.ingredientes = function () {
    const byFam = {};
    Object.values(S.ing).forEach(i => (byFam[i.fam] = byFam[i.fam] || []).push(i));
    const fams = Object.entries(S.families).filter(([k]) => byFam[k]);
    if (ui.mapFam && !byFam[ui.mapFam]) ui.mapFam = '';
    const ddOpts = [{ value: '', label: 'Todas las categorías', cls: 'all', count: Object.keys(S.ing).length },
      ...fams.map(([k, f]) => ({ value: k, label: f.name, hue: f.hue, count: byFam[k].length }))];
    return {
      title: 'Ingredientes',
      html: `
      <section class="page-hero"><div class="wrap">${sunDeco(90)}
        <span class="eyebrow">Mapa de sabores</span>
        <h1 data-reveal="up">Ingredientes y <em>laboratorio</em></h1>
        <p data-reveal="up">En elBulli, Ferran Adrià y su equipo trabajaban la creatividad de forma sistemática: catalogaban productos, técnicas y conceptos y los cruzaban a propósito para encontrar platos nuevos. Esta sección aplica esa idea a tu cocina.</p>
      </div></section>
      <section class="wrap split even" style="padding-bottom:2rem">
        <div class="explorer" id="explorer" data-reveal="up" aria-live="polite"></div>
        <div class="lab" data-reveal="up">
          <span class="eyebrow" style="color:var(--albero-2)">Laboratorio creativo</span>
          <h2 style="color:#fff;margin-top:.4rem">Genera una idea</h2>
          <div class="grid two">
            <div class="field"><label for="lm">Método</label><select id="lm" class="input">${Object.entries(methods).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')}</select></div>
            <div class="field"><label for="lb">Ingrediente base</label><select id="lb" class="input"><option value="">Sorpréndeme</option>${Object.values(S.ing).filter(i => i.fam !== 'basicos').sort((a, b) => a.name.localeCompare(b.name, 'es')).map(i => `<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select></div>
          </div>
          <p id="lmd" style="margin:.8rem 0 1rem;color:#D8E4F5"></p>
          <button type="button" class="btn magnetic" id="gen" style="--bg-btn:var(--albero);--fg-btn:var(--tinta)">✺ Generar idea</button>
          <div class="idea" id="idea" aria-live="polite"><p class="muted" style="margin:0">La idea aparecerá aquí.</p></div>
        </div>
      </section>
      <section class="section tiled" style="padding-top:3rem"><div class="wrap">
        <div class="section-head" style="margin-bottom:1.4rem"><div><span class="eyebrow">Mapa completo</span><h2>Todos los ingredientes</h2></div></div>
        <div class="filterbar" role="search" aria-label="Filtrar ingredientes">
          <div class="search">${icon.search}<label class="sr-only" for="mq">Buscar ingrediente</label><input id="mq" class="input" type="search" placeholder="Buscar ingrediente…" value="${esc(ui.mapQ)}" autocomplete="off"></div>
          ${dropdownHTML('mapFam', 'Filtrar por categoría', ddOpts, ui.mapFam)}
        </div>
        <div class="filterbar-meta"><p id="mcount" aria-live="polite"></p>
          <div class="legend"><span><span class="chip have" aria-pressed="true" style="pointer-events:none">verde</span> lo tienes</span><span><span class="chip star" style="pointer-events:none">★</span> básico recomendado</span></div></div>
        ${fams.map(([k, f]) => `<div class="fam" data-fam="${k}" style="--h:${f.hue}" data-reveal="up"><h3>${f.name}</h3><div class="chips">
          ${byFam[k].map(i => `<button type="button" class="chip have ${i.star ? 'star' : ''}" data-explore="${i.id}" aria-pressed="${Store.has(i.id)}" title="${esc(i.flavor)}">${esc(i.name)}</button>`).join('')}</div></div>`).join('')}
        <div class="empty" id="mempty" hidden><span class="e">🔍</span><p>Ningún ingrediente coincide. Prueba otra palabra o elige «Todas las categorías».</p></div>
      </div></section>`,
      mount(root) {
        const drawExplorer = () => {
          const i = S.ing[ui.explore] || S.ing.ajo;
          const rs = S.recipes.filter(r => r.ings.some(x => x.id === i.id));
          $('#explorer', root).innerHTML = `
            <div class="row" style="justify-content:space-between"><span class="center">${esc(i.name)}</span><span class="pill ${Store.has(i.id) ? 'ok' : 'warn'}">${Store.has(i.id) ? 'Lo tienes' : 'No lo tienes'}</span></div>
            <p class="muted" style="margin:1rem 0">${esc(i.flavor)} · ${esc(S.families[i.fam].name)}</p>
            <span class="label">Combina con</span><div class="chips" style="margin:.5rem 0 1.2rem">${i.pairs.map(p => `<button type="button" class="chip" data-explore="${p}">${esc(N(p))}</button>`).join('') || '<span class="muted">Todo</span>'}</div>
            ${i.contrast.length ? `<span class="label">Contrasta con</span><div class="chips" style="margin:.5rem 0 1.2rem">${i.contrast.map(p => `<button type="button" class="chip missing" data-explore="${p}">${esc(N(p))}</button>`).join('')}</div>` : ''}
            ${rs.length ? `<span class="label">Recetas</span><div class="chips" style="margin-top:.5rem">${rs.slice(0, 8).map(r => `<button type="button" class="chip" data-open="${r.id}">${r.emoji} ${esc(r.name)}</button>`).join('')}</div>` : ''}`;
        };
        /* Filtro del mapa: oculta chips y familias sin volver a pintar (conserva las animaciones) */
        const filterMap = () => {
          const q = U.norm(ui.mapQ); let total = 0;
          $$('.fam[data-fam]', root).forEach(block => {
            let n = 0;
            const famOk = !ui.mapFam || block.dataset.fam === ui.mapFam;
            $$('[data-explore]', block).forEach(c => {
              const show = famOk && matches(S.ing[c.dataset.explore], q);
              c.hidden = !show; if (show) n++;
            });
            block.hidden = !n; total += n;
          });
          $('#mcount', root).textContent = `${total} ${total === 1 ? 'ingrediente' : 'ingredientes'}${ui.mapFam ? ' en ' + S.families[ui.mapFam].name : ''}`;
          $('#mempty', root).hidden = total > 0;
          S.Fx.revealByRect();
        };
        $('#mq', root).addEventListener('input', U.debounce(e => { ui.mapQ = e.target.value; filterMap(); }, 120));
        initDropdown(root, 'mapFam', v => { ui.mapFam = v; filterMap(); });

        const lm = $('#lm', root), lb = $('#lb', root);
        const showDesc = () => { $('#lmd', root).textContent = methods[lm.value].desc; };
        lm.addEventListener('change', showDesc); showDesc();
        $('#gen', root).addEventListener('click', () => {
          const base = lb.value || pickOne(Object.values(S.ing).filter(i => i.fam !== 'basicos')).id;
          const idea = methods[lm.value].run(base);
          const box = $('#idea', root);
          box.classList.remove('new'); void box.offsetWidth; box.classList.add('new');
          box.innerHTML = `<span class="label">${methods[lm.value].name}</span><h3>${esc(idea.title)}</h3><p>${esc(idea.text)}</p>
            <div class="chips">${[...new Set(idea.ings)].map(id => `<span class="chip tag ${Store.has(id) ? '' : 'missing'}">${Store.has(id) ? '✓' : '+'} ${esc(N(id))}</span>`).join('')}</div>
            <div class="row" style="margin-top:1rem">${idea.recipe ? `<button type="button" class="btn small" data-open="${idea.recipe}">Ver receta base</button>` : ''}${idea.tech ? `<a class="btn small soft" href="#/tecnicas/${idea.tech}">Ver técnica</a>` : ''}</div>`;
        });
        root.addEventListener('click', e => {
          const x = e.target.closest('[data-explore]'); if (!x) return;
          ui.explore = x.dataset.explore; drawExplorer();
          if (x.closest('.fam')) $('#explorer', root).scrollIntoView({ behavior: S.Fx.reduce() ? 'auto' : 'smooth', block: 'center' });
        });
        drawExplorer();
        filterMap();
        return () => { drawExplorer(); $$('.fam [data-explore]', root).forEach(b => b.setAttribute('aria-pressed', Store.has(b.dataset.explore))); };
      }
    };
  };

  /* ================= MI COCINA =================
     Misma disposición que el mapa de ingredientes: mismas categorías,
     mismo orden y misma barra de filtros (búsqueda + desplegable). */
  V.cocina = function () {
    return {
      title: 'Mi cocina',
      html: `
      <section class="page-hero"><div class="wrap">${sunDeco(95)}
        <span class="eyebrow">Despensa, nevera y utensilios</span>
        <h1 data-reveal="up">Mi <em>cocina</em></h1>
        <p data-reveal="up">Marca lo que tienes. Las recetas, la lista de la compra y el laboratorio se ajustan a ello. Al comprar algo de la lista, se añade aquí solo.</p>
      </div></section>
      <section class="wrap" style="padding-bottom:3rem">
        <div class="filterbar" role="search" aria-label="Filtrar productos">
          <div class="search">${icon.search}<label class="sr-only" for="pq">Buscar en mi cocina</label><input id="pq" class="input" type="search" placeholder="Buscar producto…" value="${esc(ui.kitQ)}" autocomplete="off"></div>
          <div id="kitDD"></div>
        </div>
        <div class="filterbar-meta"><p id="pcount" aria-live="polite"></p>
          <div class="legend"><span>Pulsa para marcar o desmarcar.</span><span>★ básico recomendado</span></div></div>
        <div class="grid" id="shelves" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,360px),1fr));align-items:start"></div>
        <form class="shelf" id="addCustom" style="margin-top:1.4rem" data-reveal="up">
          <h3>Añadir un producto propio</h3>
          <div class="row" style="align-items:end">
            <div class="field" style="flex:2;min-width:min(100%,200px)"><label for="cn">Nombre</label><input id="cn" class="input" maxlength="60" required placeholder="Ej.: queso de cabra"></div>
            <div class="field" style="flex:1;min-width:min(100%,180px)"><label for="cf">Categoría</label><select id="cf" class="input"><option value="">Mis productos (sin categoría)</option>${Object.entries(S.families).map(([k, f]) => `<option value="${k}">${f.name}</option>`).join('')}</select></div>
            <div class="field" style="flex:1;min-width:min(100%,160px)"><label for="cs">Sección del súper</label><select id="cs" class="input">${S.sections.map(s => `<option>${s}</option>`).join('')}</select></div>
            <button class="btn">Añadir</button></div>
        </form>
        <div class="shelf" style="margin-top:1.4rem" data-reveal="up"><h3>Utensilios <small id="tcount"></small></h3><div class="chips" id="toolChips"></div></div>
      </section>`,
      mount(root) {
        const groups = () => {
          const st = Store.get(), g = {};
          Object.keys(S.families).forEach(k => { g[k] = []; });
          g[MINE] = [];
          Object.values(S.ing).forEach(i => g[i.fam].push({ ...i, custom: false }));
          st.custom.forEach(c => (g[c.fam && g[c.fam] ? c.fam : MINE]).push({ ...c, custom: true }));
          return g;
        };
        let ddKey = '';
        const drawDropdown = g => {
          const opts = [{ value: '', label: 'Todas las categorías', cls: 'all', count: Object.values(g).reduce((n, l) => n + l.length, 0) },
            ...Object.entries(S.families).filter(([k]) => g[k].length).map(([k, f]) => ({ value: k, label: f.name, hue: f.hue, count: g[k].length }))];
          if (g[MINE].length) opts.push({ value: MINE, label: 'Mis productos', cls: 'mine', count: g[MINE].length });
          if (ui.kitFam && !opts.some(o => o.value === ui.kitFam)) ui.kitFam = '';
          // Solo se vuelve a pintar si cambian las opciones (p. ej. al añadir un producto propio)
          const key = opts.map(o => o.value + ':' + o.count).join('|') + '#' + ui.kitFam;
          if (key === ddKey) return;
          ddKey = key;
          $('#kitDD', root).innerHTML = dropdownHTML('kitFam', 'Filtrar por categoría', opts, ui.kitFam);
          initDropdown(root, 'kitFam', v => { ui.kitFam = v; draw(); });
        };
        const draw = () => {
          const st = Store.get(), q = U.norm(ui.kitQ), g = groups();
          drawDropdown(g);
          const shelf = (key, name, hue, items, mine) => {
            const its = items.filter(i => matches(i, q));
            if (!its.length) return '';
            const have = items.filter(i => st.pantry[i.id]).length;
            return `<div class="shelf fam-shelf${mine ? ' mine' : ''}" style="--h:${hue}"><h3>${esc(name)}<small>${have}/${items.length}</small></h3><div class="chips">
              ${its.map(i => `<button type="button" class="chip have ${i.star ? 'star' : ''}" data-pantry="${esc(i.id)}" aria-pressed="${!!st.pantry[i.id]}">${esc(i.name)}</button>${i.custom ? `<button type="button" class="chip tag" data-rm-custom="${esc(i.id)}" aria-label="Eliminar ${esc(i.name)}" style="cursor:pointer">✕</button>` : ''}`).join('')}
            </div></div>`;
          };
          const html = [
            ...Object.entries(S.families).filter(([k]) => !ui.kitFam || ui.kitFam === k).map(([k, f]) => shelf(k, f.name, f.hue, g[k], false)),
            (!ui.kitFam || ui.kitFam === MINE) ? shelf(MINE, 'Mis productos', 38, g[MINE], true) : ''
          ].join('');
          $('#shelves', root).innerHTML = html || '<div class="empty" style="grid-column:1/-1"><span class="e">🔍</span><p>Nada coincide con la búsqueda. Prueba otra palabra o elige «Todas las categorías».</p></div>';
          $('#pcount', root).textContent = `${Object.values(st.pantry).filter(Boolean).length} productos marcados`;
          $('#toolChips', root).innerHTML = S.tools.map(([id, n]) => `<button type="button" class="chip have" data-tool="${id}" aria-pressed="${!!st.tools[id]}">${esc(n)}</button>`).join('');
          $('#tcount', root).textContent = `${S.tools.filter(t => st.tools[t[0]]).length}/${S.tools.length}`;
        };
        $('#pq', root).addEventListener('input', U.debounce(e => { ui.kitQ = e.target.value; draw(); }, 120));
        root.addEventListener('click', e => {
          const p = e.target.closest('[data-pantry]'), t = e.target.closest('[data-tool]'), rm = e.target.closest('[data-rm-custom]');
          if (p) Store.set(s => { s.pantry[p.dataset.pantry] = !s.pantry[p.dataset.pantry]; });
          if (t) Store.set(s => { s.tools[t.dataset.tool] = !s.tools[t.dataset.tool]; });
          if (rm) Store.set(s => { s.custom = s.custom.filter(c => c.id !== rm.dataset.rmCustom); delete s.pantry[rm.dataset.rmCustom]; });
        });
        $('#addCustom', root).addEventListener('submit', e => {
          e.preventDefault();
          const name = $('#cn', root).value.trim().slice(0, 60); if (!name) return;
          const id = 'x_' + U.slug(name);
          if (id === 'x_') { S.toast('Escribe un nombre válido'); return; }
          const known = Store.findByName(name);
          if (known) {
            // Ya existe (por nombre o sinónimo): se marca como disponible en lugar de duplicarlo
            Store.set(s => { s.pantry[known.id] = true; });
            $('#cn', root).value = ''; S.toast(`«${known.name}» ya existía: marcado en tu cocina`); return;
          }
          if (Store.get().custom.some(c => c.id === id)) { S.toast('Ese producto ya existe'); return; }
          const fam = S.families[$('#cf', root).value] ? $('#cf', root).value : '';
          Store.set(s => { s.custom.push({ id, name, section: $('#cs', root).value, fam }); s.pantry[id] = true; });
          $('#cn', root).value = ''; S.toast(`«${name}» añadido a ${fam ? S.families[fam].name : 'Mis productos'}`);
        });
        draw();
        return draw;
      }
    };
  };

  /* ================= LISTA DE LA COMPRA ================= */
  V.compra = function () {
    return {
      title: 'Lista de la compra',
      html: `
      <section class="page-hero"><div class="wrap">${sunDeco(40)}
        <span class="eyebrow">Al mercado</span>
        <h1 data-reveal="up">Lista de la <em>compra</em></h1>
        <p data-reveal="up">Se completa desde las recetas, descontando lo que ya tienes, y se ordena por secciones del súper. Marca lo que compres y pasará a tu cocina.</p>
      </div></section>
      <section class="wrap split aside-right" style="padding-bottom:3rem">
        <div>
          <form class="row no-print" id="addItem" style="margin-bottom:1.6rem"><label class="sr-only" for="ni">Añadir a la lista</label><input id="ni" class="input" style="flex:1;min-width:min(100%,200px)" maxlength="60" placeholder="Añadir algo a mano…" list="ingNames"><button class="btn">Añadir</button>
            <datalist id="ingNames">${Object.values(S.ing).map(i => `<option value="${esc(i.name)}">`).join('')}</datalist></form>
          <div id="listBox" aria-live="polite"></div>
        </div>
        <aside class="panel no-print">
          <h3>Acciones</h3>
          <div class="row"><button type="button" class="btn small" id="copy">Copiar</button><button type="button" class="btn small soft" id="print">Imprimir</button><button type="button" class="btn small ghost" id="empty">Vaciar</button></div>
          <div><span class="label">Se te ha acabado</span><p class="muted" style="font-size:.9rem;margin:.3rem 0 .6rem">Básicos recomendados que no tienes marcados.</p><div class="chips" id="out"></div></div>
        </aside>
      </section>`,
      mount(root) {
        const draw = () => {
          const st = Store.get();
          const groups = S.sections.map(sec => [sec, st.list.filter(i => i.section === sec)]).filter(([, l]) => l.length);
          $('#listBox', root).innerHTML = groups.length ? groups.map(([sec, items]) => `<div class="list-group"><h3>${sec}</h3>
            ${items.map(it => `<div class="item" data-key="${esc(it.key)}"><input type="checkbox" aria-label="Comprado: ${esc(it.name)}" data-buy="${esc(it.key)}">
              <div><b>${esc(it.name)}</b>${it.from.length ? `<small>Para: ${esc(it.from.join(', '))}</small>` : ''}</div>
              <span class="qty">${it.qty ? U.fmtQty(it.qty, it.unit) : ''}</span>
              <button type="button" class="icon-btn" data-rm="${esc(it.key)}" aria-label="Quitar ${esc(it.name)}">✕</button></div>`).join('')}</div>`).join('')
            : `<div class="empty"><span class="e">🧺</span><p>La lista está vacía. Abre una receta y pulsa «Añadir a la lista».</p><a class="btn" href="#/recetas">Ver recetas</a></div>`;
          const out = Object.values(S.ing).filter(i => i.star && !st.pantry[i.id] && !st.list.some(l => l.id === i.id));
          $('#out', root).innerHTML = out.map(i => `<button type="button" class="chip star" data-addlist="${i.id}">+ ${esc(i.name)}</button>`).join('') || '<span class="muted">Nada. Tienes todos los básicos.</span>';
        };
        root.addEventListener('change', e => {
          const k = e.target.dataset.buy; if (!k) return;
          const row = e.target.closest('.item'); const name = row.querySelector('b').textContent;
          row.classList.add('leaving');
          setTimeout(() => { Store.buy(k); S.toast(`${name} → tu cocina`); }, S.Fx.reduce() ? 0 : 420);
        });
        root.addEventListener('click', e => {
          const rm = e.target.closest('[data-rm]'), add = e.target.closest('[data-addlist]');
          if (rm) Store.set(s => { s.list = s.list.filter(x => x.key !== rm.dataset.rm); });
          if (add) Store.addManual(S.ing[add.dataset.addlist].name);
        });
        $('#addItem', root).addEventListener('submit', e => {
          e.preventDefault();
          const res = Store.addManual($('#ni', root).value);
          if (res === 'exists') S.toast('Ya está en la lista');
          if (res) $('#ni', root).value = '';
        });
        $('#copy', root).addEventListener('click', async () => {
          const st = Store.get();
          const txt = S.sections.map(sec => { const l = st.list.filter(i => i.section === sec); return l.length ? `${sec.toUpperCase()}\n${l.map(i => `- ${i.name}${i.qty ? ' (' + U.fmtQty(i.qty, i.unit) + ')' : ''}`).join('\n')}` : ''; }).filter(Boolean).join('\n\n');
          try { await navigator.clipboard.writeText(txt || 'Lista vacía'); S.toast('Lista copiada'); } catch (_) { S.toast('No se ha podido copiar'); }
        });
        $('#print', root).addEventListener('click', () => print());
        $('#empty', root).addEventListener('click', () => { if (Store.get().list.length && confirm('¿Vaciar la lista de la compra?')) Store.set(s => { s.list = []; }); });
        draw();
        return draw;
      }
    };
  };

  /* ================= DATOS Y AJUSTES ================= */
  V.datos = function () {
    const st = Store.get();
    return {
      title: 'Datos y ajustes',
      html: `
      <section class="page-hero"><div class="wrap">${sunDeco(30)}
        <span class="eyebrow">Tus datos son tuyos</span>
        <h1 data-reveal="up">Datos y <em>ajustes</em></h1>
        <p data-reveal="up">Solera guarda todo en el almacenamiento local de este navegador. No hay servidor ni cuenta. Los datos se mantienen aunque cierres el navegador o apagues el ordenador, siempre que abras la app desde la misma dirección y con el mismo navegador.</p>
      </div></section>
      <section class="wrap grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));padding-bottom:3rem;align-items:start">
        <div class="shelf" data-reveal="up"><h3>Copia de seguridad</h3><p class="muted">Descarga un archivo con tu despensa, favoritas, recetas hechas y lista. Sirve para pasar los datos a otro navegador u ordenador.</p>
          <div class="row"><button type="button" class="btn" id="exp">Exportar copia</button><label class="btn soft" for="imp" tabindex="0">Importar copia</label><input type="file" id="imp" accept="application/json,.json" class="sr-only"></div>
          <p class="muted" style="font-size:.85rem;margin-top:1rem">Última modificación: ${new Date(st.updated).toLocaleString('es-ES')}</p></div>
        <div class="shelf" data-reveal="up" style="--stagger:1"><h3>Apariencia</h3>
          <div class="field"><label for="th">Tema</label><select id="th" class="input"><option value="auto">Automático (sistema)</option><option value="light">Día</option><option value="dark">Noche andaluza</option></select></div>
          <label class="toggle" style="margin-top:1rem"><input type="checkbox" id="rm" ${st.motion === 'reduce' ? 'checked' : ''}> Reducir animaciones</label>
          <p class="muted" style="font-size:.85rem;margin-top:.8rem">Si tu sistema tiene activado «reducir movimiento», Solera lo respeta automáticamente.</p></div>
        <div class="shelf" data-reveal="up" style="--stagger:2"><h3>Empezar de cero</h3><p class="muted">Borra todos los datos guardados y vuelve a la configuración inicial. Exporta antes una copia si quieres conservarlos.</p>
          <button type="button" class="btn ghost" id="rst">Restablecer</button></div>
      </section>
      <p class="wrap muted" style="font-size:.85rem;padding-bottom:1rem">Solera v${S.VERSION} · Si encuentras un error, indica esta versión al comunicarlo.</p>`,
      mount(root) {
        $('#th', root).value = st.theme;
        $('#th', root).addEventListener('change', e => { Store.set(s => { s.theme = e.target.value; }, true); S.App.applyPrefs(); });
        $('#rm', root).addEventListener('change', e => { Store.set(s => { s.motion = e.target.checked ? 'reduce' : 'auto'; }, true); S.App.applyPrefs(); });
        $('#exp', root).addEventListener('click', () => { Store.exportJSON(); S.toast('Copia descargada'); });
        $('label[for="imp"]', root).addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#imp', root).click(); } });
        $('#imp', root).addEventListener('change', async e => {
          const f = e.target.files[0]; e.target.value = '';
          if (!f) return;
          if (f.size > 2e6) { S.toast('El archivo es demasiado grande'); return; }
          let parsed;
          try { parsed = Store.parseBackup(await f.text()); }
          catch (err) { S.toast(err.message || 'El archivo no es una copia válida de Solera'); return; }
          const s = parsed.summary;
          const when = s.exported && !isNaN(s.exported) ? ` del ${s.exported.toLocaleDateString('es-ES')}` : '';
          const ok = confirm(`Copia de Solera${when}:\n· ${s.pantry} productos en la despensa\n· ${s.list} en la lista de la compra\n· ${s.favs} favoritas\n· ${s.custom} productos propios\n\nSe sustituirán los datos actuales de este navegador. ¿Continuar?`);
          if (!ok) return;
          Store.applyBackup(parsed.state); S.App.applyPrefs(); S.toast('Copia importada'); S.App.render();
        });
        $('#rst', root).addEventListener('click', () => { if (confirm('¿Borrar todos los datos de Solera?')) { Store.reset(); S.App.applyPrefs(); S.toast('Datos restablecidos'); S.App.render(); } });
      }
    };
  };

  /* ================= FICHA DE RECETA (diálogo) =================
     La ficha se pinta una vez al abrirla. Los cambios posteriores
     (raciones, favorita, hecha, lista) se actualizan en el sitio,
     de modo que los temporizadores y los pasos tachados se conservan. */
  let timers = [];
  const clearTimers = () => { timers.forEach(clearInterval); timers = []; };

  V.openRecipe = function (id) {
    const r = S.recipe[id]; if (!r) return;
    const dlg = $('#recipeDialog');
    let serves = r.serves;
    clearTimers();

    const ingsHTML = () => {
      const st = Store.get(), k = serves / r.serves;
      return r.ings.map(i => { const no = i.id !== 'sal' && !st.pantry[i.id]; return `<li class="${no ? 'no' : ''}"><span>${esc(Store.ingName(i.id))}${no ? '<span class="sr-only"> (no lo tienes)</span>' : ''}</span><span>${U.fmtQty(i.qty * k, i.unit)}</span></li>`; }).join('');
    };
    const toolsHTML = () => { const st = Store.get(); return r.tools.map(t => `<span class="chip tag ${st.tools[t] ? '' : 'missing'}">${st.tools[t] ? '✓' : '✕'} ${esc(S.tool[t])}</span>`).join(''); };

    const st0 = Store.get();
    dlg.innerHTML = `<div class="sheet-inner">
      <header class="sheet-head" style="--h:${r.hue}">
        <div class="emoji" aria-hidden="true">${r.emoji}</div>
        <div><span class="eyebrow" style="color:inherit">${r.cats.map(c => S.categories[c]).join(' · ')} · ${esc(r.origin)}</span>
          <h2 id="dlgTitle">${esc(r.name)}</h2><p style="margin:0;max-width:52ch">${esc(r.desc)}</p></div>
        <button type="button" class="icon-btn sheet-close" data-close aria-label="Cerrar">✕</button>
      </header>
      <div class="sheet-body">
        <div>
          <div class="times">
            <div><b>${r.prep}</b><small>min prep.</small></div><div><b>${r.cook}</b><small>min cocción</small></div>
            <div><b>${r.rest >= 60 ? Math.round(r.rest / 60) + ' h' : r.rest}</b><small>${r.rest >= 60 ? 'reposo' : 'min reposo'}</small></div><div><b>${dots(r.diff)}</b><small>dificultad</small></div>
          </div>
          <div class="row" style="justify-content:space-between;margin-bottom:.6rem"><h3 style="margin:0">Ingredientes</h3>
            <div class="stepper" role="group" aria-label="Raciones"><button type="button" data-srv="-1" aria-label="Menos raciones">−</button><output aria-live="polite" data-serves>${serves} rac.</output><button type="button" data-srv="1" aria-label="Más raciones">+</button></div></div>
          <ul class="ing-list" data-ings>${ingsHTML()}</ul>
          <h3 style="margin-top:1.6rem">Utensilios</h3>
          <div class="chips" data-tools>${toolsHTML()}</div>
          ${r.tech.length ? `<h3 style="margin-top:1.6rem">Técnicas</h3><div class="chips">${r.tech.map(t => `<a class="chip" href="#/tecnicas/${t}" data-close>${S.tech[t].icon} ${esc(S.tech[t].name)}</a>`).join('')}</div>` : ''}
          <div class="row" style="margin-top:1.8rem">
            <button type="button" class="btn" data-addlist-recipe></button>
            <button type="button" class="btn soft" data-act="fav" data-id="${r.id}" aria-pressed="${!!st0.favs[r.id]}">${st0.favs[r.id] ? '❤️ Favorita' : '🤍 Favorita'}</button>
            <button type="button" class="btn soft" data-done></button>
          </div>
        </div>
        <div><h3>Paso a paso</h3><ol class="steps">${r.steps.map((s, n) => `<li data-step="${n}"><span>${esc(s.txt)}</span>${s.min ? `<div class="timer" data-min="${s.min}"><button type="button" class="btn small soft" data-timer>⏱ ${U.mins(s.min)}</button></div>` : ''}</li>`).join('')}</ol>
          <p class="muted" style="font-size:.85rem;margin-top:1rem">Pulsa un paso para tacharlo. Los temporizadores avisan con sonido.</p></div>
      </div></div>`;

    const sync = () => {
      const st = Store.get(), miss = Store.missing(r);
      $('[data-ings]', dlg).innerHTML = ingsHTML();
      $('[data-tools]', dlg).innerHTML = toolsHTML();
      $('[data-serves]', dlg).textContent = `${serves} rac.`;
      const add = $('[data-addlist-recipe]', dlg);
      add.disabled = !miss.length;
      add.textContent = miss.length ? `Añadir ${miss.length} a la lista` : 'Tienes todo ✓';
      const done = $('[data-done]', dlg);
      done.setAttribute('aria-pressed', !!st.done[r.id]);
      done.textContent = st.done[r.id] ? '✓ Hecha' : 'Marcar hecha';
    };

    dlg.onclick = e => {
      if (e.target === dlg || e.target.closest('[data-close]')) { dlg.close(); return; }
      const srv = e.target.closest('[data-srv]');
      if (srv) { serves = Math.min(20, Math.max(1, serves + +srv.dataset.srv)); sync(); return; }
      if (e.target.closest('[data-addlist-recipe]')) { const n = Store.addRecipeToList(r, serves); S.toast(`${n} ${n === 1 ? 'producto añadido' : 'productos añadidos'} a la lista`); return; }
      if (e.target.closest('[data-done]')) { Store.set(s => { s.done[r.id] = !s.done[r.id]; }); return; }
      const tb = e.target.closest('[data-timer]');
      if (tb) {
        const box = tb.parentElement;
        if (box._iv) { clearInterval(box._iv); box._iv = null; box.className = 'timer'; tb.textContent = '⏱ ' + U.mins(+box.dataset.min); return; }
        let left = +box.dataset.min * 60; box.className = 'timer running';
        const tick = () => {
          const m = Math.floor(left / 60), s = left % 60; tb.textContent = `⏸ ${m}:${String(s).padStart(2, '0')}`;
          if (left-- <= 0) { clearInterval(box._iv); box._iv = null; box.className = 'timer ring'; tb.textContent = '¡Listo! ✓'; S.Fx.beep(); S.toast(`Temporizador terminado: ${r.name}`); }
        };
        tick(); box._iv = setInterval(tick, 1000); timers.push(box._iv);
        return;
      }
      const li = e.target.closest('.steps li');
      if (li && !e.target.closest('.timer')) li.classList.toggle('done');
    };
    dlg.onclose = () => { clearTimers(); dlg._sync = null; document.body.classList.remove('locked'); };
    dlg._sync = sync;
    sync();
    dlg.setAttribute('aria-labelledby', 'dlgTitle');
    if (!dlg.open) dlg.showModal();
    document.body.classList.add('locked');
  };
})();
