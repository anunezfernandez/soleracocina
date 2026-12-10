/* ==========================================================
   Solera · Utilidades y persistencia local
   Los datos se guardan en localStorage del navegador: sobreviven a cerrar
   el navegador y apagar el equipo. Copia de seguridad exportable en JSON.
   ========================================================== */
(function () {
  const S = window.SOLERA;

  /* ---------- Utilidades ---------- */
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
      else n = Math.round(q * 4) / 4;
      const frac = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
      const whole = Math.floor(n), rest = +(n - whole).toFixed(2);
      const txt = rest && frac[rest] ? (whole ? whole + frac[rest] : frac[rest]) : String(+n.toFixed(2)).replace('.', ',');
      return unit ? `${txt} ${unit}` : txt;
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

  let state;
  try { state = Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); }
  catch (e) { state = fresh(); }

  const listeners = new Set();
  const persist = U.debounce(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { S.toast && S.toast('No se ha podido guardar en este navegador'); }
  }, 120);

  const Store = S.Store = {
    get: () => state,
    set(mutator, silent) { mutator(state); state.updated = Date.now(); persist(); if (!silent) listeners.forEach(fn => fn(state)); },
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
          const key = i.id + '|' + i.unit;
          const ex = s.list.find(x => x.key === key && !x.checked);
          const qty = i.qty * k;
          if (ex) { ex.qty += qty; if (!ex.from.includes(r.name)) ex.from.push(r.name); }
          else s.list.push({ key, id: i.id, name: Store.ingName(i.id), qty, unit: i.unit, section: S.ing[i.id]?.section || 'Otros', checked: false, from: [r.name] });
          added++;
        });
      });
      return added;
    },
    addManual(name) {
      const clean = String(name).trim().slice(0, 60);
      if (!clean) return false;
      const match = Object.values(S.ing).find(i => U.norm(i.name) === U.norm(clean));
      const id = match ? match.id : 'x_' + U.slug(clean);
      Store.set(s => s.list.push({ key: id + '|m' + Date.now(), id, name: match ? match.name : clean, qty: 0, unit: '', section: match ? match.section : 'Otros', checked: false, from: [] }));
      return true;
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
      const blob = new Blob([JSON.stringify({ app: 'Solera', exported: new Date().toISOString(), state }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `solera-copia-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    importJSON(text) {
      const data = JSON.parse(text);
      const incoming = data && data.state;
      if (!incoming || typeof incoming.pantry !== 'object' || !Array.isArray(incoming.list)) throw new Error('Formato no válido');
      // Solo se aceptan las claves conocidas
      const base = fresh();
      Object.keys(base).forEach(k => { if (k in incoming && typeof incoming[k] === typeof base[k]) base[k] = incoming[k]; });
      state = base; persist(); listeners.forEach(fn => fn(state));
    },
    reset() { state = fresh(); persist(); listeners.forEach(fn => fn(state)); }
  };

  // Sincroniza si la app está abierta en dos pestañas
  window.addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    try { state = Object.assign(fresh(), JSON.parse(e.newValue)); listeners.forEach(fn => fn(state)); } catch (_) { }
  });

  // Pide al navegador almacenamiento persistente (evita borrados automáticos)
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
})();
