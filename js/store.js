/* ==========================================================
   Solera · Utilidades y persistencia local
   Los datos se guardan en localStorage del navegador: sobreviven a cerrar
   el navegador y apagar el equipo. Copia de seguridad exportable en JSON.
   ========================================================== */
(function () {
  const S = window.SOLERA;

  /* ---------- Utilidades ---------- */
  const PLURAL = { diente: 'dientes', lomo: 'lomos', lata: 'latas', rebanada: 'rebanadas', barra: 'barras', rama: 'ramas', piel: 'pieles' };
  const U = S.U = {
    $: (sel, root = document) => root.querySelector(sel),
    $$: (sel, root = document) => Array.from(root.querySelectorAll(sel)),
    esc: v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    norm: v => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
    slug: v => U.norm(v).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40),
    fmtQty(q, unit) {
      if (!q) return 'al gusto';
      let n = q;
      if (unit === 'g' || unit === 'ml') n = q >= 100 ? Math.round(q / 10) * 10 : Math.round(q);
      else n = Math.round(q * 4) / 4 || 0.25;
      const frac = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
      const whole = Math.floor(n), rest = +(n - whole).toFixed(2);
      const txt = rest && frac[rest] ? (whole ? whole + frac[rest] : frac[rest]) : String(+n.toFixed(2)).replace('.', ',');
      const u = n > 1 && PLURAL[unit] ? PLURAL[unit] : unit;
      return u ? `${txt} ${u}` : txt;
    },
    mins: m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${m} min`,
    hash(str) { let h = 0; for (const c of str) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); },
    debounce(fn, ms = 200) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
  };

  /* ---------- Índices de datos ---------- */
  S.ing = {};
  S.ingredients.forEach(([id, name, fam, section, flavor, pairs, contrast, star]) => {
    S.ing[id] = { id, name, fam, section, flavor, pairs, contrast, star: !!star };
  });
  // Afinidades simétricas: si A combina con B, B combina con A
  Object.values(S.ing).forEach(i => i.pairs.forEach(p => { const o = S.ing[p]; if (o && !o.pairs.includes(i.id)) o.pairs.push(i.id); }));
  S.tool = Object.fromEntries(S.tools.map(([id, name]) => [id, name]));
  S.tech = Object.fromEntries(S.techniques.map(t => [t.id, t]));
  S.recipe = Object.fromEntries(S.recipes.map(r => [r.id, r]));
  const catHue = { primeros: 12, comidas: 28, cenas: 220, guarniciones: 80, postres: 340, desayunos: 42, meriendas: 18 };
  S.recipes.forEach(r => { r.hue = catHue[r.cats[0]] ?? 30; r.total = r.prep + r.cook + r.rest; });

  /* ---------- Estado persistente ---------- */
  const KEY = 'solera.state.v1';
  const fresh = () => ({
    v: 1,
    pantry: Object.fromEntries(S.defaultPantry.map(id => [id, true])),
    tools: Object.fromEntries(S.tools.filter(t => t[2]).map(t => [t[0], true])),
    custom: [],          // productos propios: {id, name, section}
    favs: {}, done: {},
    list: [],            // {key, id, name, qty, unit, section, checked, from:[]}
    theme: 'auto', motion: 'auto',
    updated: Date.now()
  });

  /* Unidades antiguas (copias anteriores) → unidad actual */
  const UNIT_ALIAS = { lomos: 'lomo', latas: 'lata' };
  const str = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);

  /* Une un producto a la lista evitando duplicados.
     Mismo producto + misma unidad → se suman.
     Si uno de los dos no tiene cantidad (añadido a mano), se fusionan en uno. */
  function mergeInto(list, item) {
    const ex = list.find(x => !x.checked && x.id === item.id && (x.unit === item.unit || !x.qty || !item.qty));
    if (!ex) { list.push(item); return false; }
    if (!ex.qty && item.qty) { ex.qty = item.qty; ex.unit = item.unit; }
    else if (ex.qty && item.qty) ex.qty += item.qty;
    ex.key = ex.id + '|' + ex.unit;
    item.from.forEach(f => { if (!ex.from.includes(f)) ex.from.push(f); });
    return true;
  }

  /* Valida y normaliza cualquier estado (guardado o importado).
     Todo lo desconocido o mal formado se descarta. */
  function sanitize(raw) {
    const base = fresh();
    if (!isObj(raw)) return base;
    const recipeIds = new Set(S.recipes.map(r => r.id));
    const toolIds = new Set(S.tools.map(t => t[0]));

    if (Array.isArray(raw.custom)) {
      const seen = new Set();
      base.custom = raw.custom.filter(isObj).map(c => ({ id: str(c.id, 45), name: str(c.name, 60), section: S.sections.includes(c.section) ? c.section : 'Otros' }))
        .filter(c => /^x_[a-z0-9_]+$/.test(c.id) && c.name && !seen.has(c.id) && seen.add(c.id));
    }
    const knownIng = id => !!S.ing[id] || base.custom.some(c => c.id === id);

    if (isObj(raw.pantry)) base.pantry = Object.fromEntries(Object.entries(raw.pantry).filter(([k, v]) => v === true && knownIng(k)));
    if (isObj(raw.tools)) base.tools = Object.fromEntries(Object.entries(raw.tools).filter(([k, v]) => v === true && toolIds.has(k)));
    ['favs', 'done'].forEach(k => { if (isObj(raw[k])) base[k] = Object.fromEntries(Object.entries(raw[k]).filter(([id, v]) => v === true && recipeIds.has(id))); });

    if (Array.isArray(raw.list)) {
      base.list = [];
      raw.list.slice(0, 500).filter(isObj).forEach(it => {
        const id = str(it.id, 45), name = str(it.name, 60);
        if (!id || !name || !/^[a-z0-9_]+$/.test(id)) return;
        let unit = str(it.unit, 12); unit = UNIT_ALIAS[unit] || unit;
        const qty = Number.isFinite(+it.qty) ? Math.min(Math.max(+it.qty, 0), 100000) : 0;
        mergeInto(base.list, {
          key: id + '|' + unit, id, name, qty, unit,
          section: S.sections.includes(it.section) ? it.section : (S.ing[id]?.section || 'Otros'),
          checked: false,
          from: Array.isArray(it.from) ? it.from.map(f => str(f, 80)).filter(Boolean).slice(0, 12) : []
        });
      });
    }
    if (['auto', 'light', 'dark'].includes(raw.theme)) base.theme = raw.theme;
    if (['auto', 'reduce'].includes(raw.motion)) base.motion = raw.motion;
    if (Number.isFinite(raw.updated)) base.updated = raw.updated;
    return base;
  }

  let state;
  try { state = sanitize(JSON.parse(localStorage.getItem(KEY))); }
  catch (e) { state = fresh(); }

  const listeners = new Set();
  const persist = U.debounce(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { S.toast && S.toast('No se ha podido guardar en este navegador'); }
  }, 120);
  const emit = () => listeners.forEach(fn => fn(state));

  const Store = S.Store = {
    get: () => state,
    /* silent = true guarda sin avisar a las vistas (cambios que la interfaz ya refleja por sí misma) */
    set(mutator, silent) { mutator(state); state.updated = Date.now(); persist(); if (!silent) emit(); },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    has: id => !!state.pantry[id],
    hasTool: id => !!state.tools[id],
    ingName: id => S.ing[id]?.name || state.custom.find(c => c.id === id)?.name || id,

    missing(r) { return r.ings.filter(i => i.id !== 'sal' && !state.pantry[i.id]); },
    missingTools(r) { return r.tools.filter(t => !state.tools[t]); },
    canMake(r) { return !Store.missing(r).length && !Store.missingTools(r).length; },

    addRecipeToList(r, serves) {
      const k = serves / r.serves;
      let added = 0;
      Store.set(s => {
        Store.missing(r).forEach(i => {
          mergeInto(s.list, { key: i.id + '|' + i.unit, id: i.id, name: Store.ingName(i.id), qty: i.qty * k, unit: i.unit, section: S.ing[i.id]?.section || 'Otros', checked: false, from: [r.name] });
          added++;
        });
      });
      return added;
    },
    /* Devuelve 'added', 'exists' o false */
    addManual(name) {
      const clean = String(name).trim().slice(0, 60);
      if (!clean) return false;
      const match = Object.values(S.ing).find(i => U.norm(i.name) === U.norm(clean))
        || state.custom.find(c => U.norm(c.name) === U.norm(clean));
      const id = match ? match.id : 'x_' + U.slug(clean);
      if (id === 'x_') return false;
      if (state.list.some(x => x.id === id)) return 'exists';
      Store.set(s => mergeInto(s.list, { key: id + '|', id, name: match ? match.name : clean, qty: 0, unit: '', section: match ? (match.section || 'Otros') : 'Otros', checked: false, from: [] }));
      return 'added';
    },
    buy(key) {
      Store.set(s => {
        const it = s.list.find(x => x.key === key); if (!it) return;
        s.pantry[it.id] = true;
        if (!S.ing[it.id] && !s.custom.some(c => c.id === it.id)) s.custom.push({ id: it.id, name: it.name, section: it.section });
        s.list = s.list.filter(x => x.key !== key);
      });
    },

    exportJSON() {
      const blob = new Blob([JSON.stringify({ app: 'Solera', format: 1, exported: new Date().toISOString(), state }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `solera-copia-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    /* Lee y valida una copia sin aplicarla. Lanza error si no es válida. */
    parseBackup(text) {
      let data;
      try { data = JSON.parse(text); } catch (_) { throw new Error('El archivo no es un JSON válido.'); }
      if (!isObj(data) || data.app !== 'Solera' || !isObj(data.state)) throw new Error('El archivo no es una copia de Solera.');
      if (Number.isFinite(data.format) && data.format > 1) throw new Error('La copia es de una versión más reciente de Solera.');
      const clean = sanitize(data.state);
      return {
        state: clean,
        summary: {
          exported: data.exported ? new Date(data.exported) : null,
          pantry: Object.keys(clean.pantry).length, list: clean.list.length,
          favs: Object.keys(clean.favs).length, custom: clean.custom.length
        }
      };
    },
    applyBackup(clean) { state = clean; state.updated = Date.now(); persist(); emit(); },
    reset() { state = fresh(); persist(); emit(); }
  };

  // Sincroniza si la app está abierta en dos pestañas
  window.addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    try { state = sanitize(JSON.parse(e.newValue)); emit(); } catch (_) { }
  });

  // Pide al navegador almacenamiento persistente (evita borrados automáticos)
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
})();
