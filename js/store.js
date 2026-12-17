/* ==========================================================
   Solera · Utilidades, relaciones entre ingredientes y persistencia local
   Los datos se guardan en localStorage del navegador: sobreviven a cerrar
   el navegador y apagar el equipo. Copia de seguridad exportable en JSON
   (un único archivo con todo: despensa, lista, restricciones, creaciones…).
   ========================================================== */
(function () {
  const S = window.SOLERA;
  S.VERSION = '2.0.0';

  /* ---------- Utilidades ---------- */
  const PLURAL = { diente: 'dientes', lomo: 'lomos', lata: 'latas', rebanada: 'rebanadas', barra: 'barras', rama: 'ramas', piel: 'pieles', manojo: 'manojos', cabeza: 'cabezas', maceta: 'macetas' };
  const U = S.U = {
    $: (sel, root = document) => root.querySelector(sel),
    $$: (sel, root = document) => Array.from(root.querySelectorAll(sel)),
    esc: v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    norm: v => String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(),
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
    debounce(fn, ms = 200) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; },
    listY: arr => arr.length < 2 ? (arr[0] || '') : arr.slice(0, -1).join(', ') + ' y ' + arr[arr.length - 1]
  };

  /* ---------- Índices de datos ---------- */
  S.ing = {};
  S.ingredients.forEach(raw => {
    S.ing[raw.id] = {
      id: raw.id, name: raw.name, fam: raw.fam, section: raw.section, flavor: raw.flavor || '',
      pairs: [...(raw.pairs || [])], contrast: [...(raw.contrast || [])], star: !!raw.star,
      roles: raw.roles || [], group: raw.group || '',
      al: raw.al || [], may: raw.may || [], compound: !!raw.compound,
      subs: (raw.subs || []).map(([to, ratio, fit, note, time]) => ({ to, ratio, fit: fit === 1 ? 'directa' : 'ajustes', note, time: time ?? 1 })),
      shelf: raw.shelf ?? 365, pack: raw.pack || null, eq: raw.eq || {}, alias: raw.alias || []
    };
  });
  (S.pairsExtra || []).forEach(([a, b]) => { if (S.ing[a] && S.ing[b] && !S.ing[a].pairs.includes(b)) S.ing[a].pairs.push(b); });
  Object.values(S.ing).forEach(i => i.pairs.forEach(p => { const o = S.ing[p]; if (o && !o.pairs.includes(i.id)) o.pairs.push(i.id); }));
  S.tool = Object.fromEntries(S.tools.map(([id, name]) => [id, name]));
  S.tech = Object.fromEntries(S.techniques.map(t => [t.id, t]));
  S.recipe = Object.fromEntries(S.recipes.map(r => [r.id, r]));
  const catHue = { primeros: 12, comidas: 28, cenas: 220, guarniciones: 80, postres: 340, desayunos: 42, meriendas: 18 };
  S.cuisines = S.cuisines || { diario: { name: 'De diario', icon: '🏠' } };
  S.recipes.forEach(r => {
    r.hue = catHue[r.cats[0]] ?? 30; r.total = r.prep + r.cook + r.rest;
    r.cuisine = S.cuisines[(S.recipeCuisine || {})[r.id]] ? S.recipeCuisine[r.id] : 'diario';
  });
  S.cuisineName = r => (S.cuisines[r && r.cuisine] || S.cuisines.diario).name;
  S.originDetail = r => (r && r.origin && !(S.genericOrigins || []).includes(r.origin) ? r.origin : '');

  const nameIndex = new Map();
  Object.values(S.ing).forEach(i => [i.name, ...i.alias].forEach(n => { const k = U.norm(n); if (k && !nameIndex.has(k)) nameIndex.set(k, i.id); }));

  /* ---------- Relaciones entre ingredientes ---------- */
  const Rel = S.Rel = {
    subs(id) { return (S.ing[id]?.subs || []).filter(s => S.ing[s.to]).sort((a, b) => (a.fit === 'directa' ? 0 : 1) - (b.fit === 'directa' ? 0 : 1)); },
    sameGroup(id) { const g = S.ing[id]?.group; return g ? Object.values(S.ing).filter(i => i.group === g && i.id !== id).map(i => i.id) : []; },
    byRole(role) { return Object.values(S.ing).filter(i => i.roles.includes(role)).map(i => i.id); },
    byGroup(group) { return Object.values(S.ing).filter(i => i.group === group).map(i => i.id); },
    affinity(a, b) {
      const A = S.ing[a], B = S.ing[b];
      if (!A || !B || a === b) return 0;
      if (A.pairs.includes(b)) return 2;
      if (A.contrast.includes(b) || B.contrast.includes(a)) return -1;
      return A.pairs.some(p => B.pairs.includes(p)) ? 1 : 0;
    },
    allergens(id) {
      const i = S.ing[id];
      if (!i) return { contains: [], may: [], compound: true, unknown: true };
      return { contains: [...i.al], may: [...i.may], compound: i.compound, unknown: false };
    },
    /* Alérgenos de una receta o versión: solo cuentan los ingredientes esenciales
       y los opcionales marcados; los desmarcados se devuelven aparte (ifAdded). */
    recipeAllergens(r) {
      const contains = new Set(), may = new Set(), compound = [], unknown = [], ifAdded = {};
      r.ings.forEach(ing => {
        const a = Rel.allergens(ing.id);
        if (ing.opt && ing.on === false) { ifAdded[ing.id] = a.contains; return; }
        a.contains.forEach(x => contains.add(x));
        a.may.forEach(x => may.add(x));
        if (a.unknown) unknown.push(ing.id); else if (a.compound) compound.push(ing.id);
      });
      contains.forEach(x => may.delete(x));
      return { contains: [...contains], may: [...may], compound, unknown, ifAdded };
    },
    toPackUnit(id, qty, unit) {
      const i = S.ing[id];
      if (!i || !i.pack) return null;
      const base = i.pack[1];
      if (unit === base) return { qty, unit: base };
      if (i.eq[unit]) return { qty: qty * i.eq[unit], unit: base };
      if (base === 'ml' && (unit === 'cda' || unit === 'cdta')) return { qty: qty * (unit === 'cda' ? 15 : 5), unit: 'ml' };
      return null;
    },
    isPerishable(id) { return (S.ing[id]?.shelf ?? 365) <= 7; }
  };

  /* ---------- Estado persistente ----------
     v1: despensa, utensilios, productos propios, favoritas, hechas, lista, tema
     v2: + restricciones alimentarias (diet) y laboratorio
     v3: + plato en construcción del taller (lab.draft) y creaciones guardadas
     Copia formato 4: versiones de recetas (kind: 'recipe'), dificultad propia,
     vista de Recetas (cols) y, desde v2.0.0, restricciones en uso. */
  const KEY = 'solera.state.v1';
  const STATE_VERSION = 3;
  const BACKUP_FORMAT = 4;
  const fresh = () => ({
    v: STATE_VERSION,
    pantry: Object.fromEntries(S.defaultPantry.map(id => [id, true])),
    tools: Object.fromEntries(S.tools.filter(t => t[2]).map(t => [t[0], true])),
    custom: [],
    favs: {}, done: {},
    list: [],
    /* Restricciones: allergies e intolerances admiten claves de alérgeno
       (p. ej. 'gluten') o ids de ingrediente; disliked, solo ingredientes. */
    diet: { allergies: [], intolerances: [], disliked: [], liked: [] },
    lab: { draft: null },
    creations: [],
    theme: 'auto', motion: 'auto', cols: 2,
    updated: Date.now()
  });

  const UNIT_ALIAS = { lomos: 'lomo', latas: 'lata' };
  const str = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const num = (v, min, max, def) => Number.isFinite(+v) && v !== null && v !== '' ? Math.min(max, Math.max(min, +v)) : def;

  function mergeInto(list, item) {
    const same = list.filter(x => !x.checked && x.id === item.id);
    let ex = same.find(x => x.unit === item.unit || !x.qty || !item.qty);
    if (!ex && item.qty) {
      const b = Rel.toPackUnit(item.id, item.qty, item.unit);
      ex = b && same.find(x => Rel.toPackUnit(x.id, x.qty, x.unit));
      if (ex) {
        const a = Rel.toPackUnit(ex.id, ex.qty, ex.unit);
        ex.qty = a.qty; ex.unit = a.unit;
        item = { ...item, qty: b.qty, unit: b.unit };
      }
    }
    if (!ex) { list.push(item); return false; }
    if (!ex.qty && item.qty) { ex.qty = item.qty; ex.unit = item.unit; }
    else if (ex.qty && item.qty) ex.qty += item.qty;
    ex.key = ex.id + '|' + ex.unit;
    item.from.forEach(f => { if (!ex.from.includes(f)) ex.from.push(f); });
    return true;
  }

  const findByName = name => { const id = nameIndex.get(U.norm(name)); return id ? S.ing[id] : null; };

  const SLOT_IDS = new Set((S.labSlots || []).map(s => s.id));
  const CONCEPT_IDS = new Set((S.labConcepts || []).map(c => c.id));
  function sanitizeDish(raw, knownIng) {
    if (!isObj(raw) || !Array.isArray(raw.items)) return null;
    const seen = new Set();
    const items = raw.items.slice(0, 40).filter(isObj).map(it => ({ id: str(it.id, 45), slot: str(it.slot, 20) }))
      .filter(it => knownIng(it.id) && SLOT_IDS.has(it.slot) && !seen.has(it.id) && seen.add(it.id));
    if (!items.length) return null;
    const tech = {};
    if (isObj(raw.tech)) Object.entries(raw.tech).forEach(([k, v]) => { if (seen.has(k) && (v === '' || S.tech[v])) tech[k] = v; });
    const cdata = {};
    if (isObj(raw.cdata)) {
      ['target', 'add', 'alt', 'kit'].forEach(k => { if (typeof raw.cdata[k] === 'string') cdata[k] = str(raw.cdata[k], 45); });
      if (Number.isFinite(raw.cdata.seed)) cdata.seed = Math.abs(Math.floor(raw.cdata.seed)) % 1e6;
    }
    const id = /^c_[a-z0-9]+$/.test(raw.id || '') ? raw.id : '';
    return {
      id, kind: 'lab', items, tech,
      name: str(raw.name, 80), nameAuto: raw.nameAuto !== false,
      concept: CONCEPT_IDS.has(raw.concept) ? raw.concept : 'clasico', cdata,
      serves: Math.round(num(raw.serves, 1, 20, 2)),
      steps: Array.isArray(raw.steps) ? raw.steps.map(s => str(s, 400)).filter(Boolean).slice(0, 30) : null,
      notes: str(raw.notes, 2000),
      rating: Math.round(num(raw.rating, 0, 5, 0)),
      created: Number.isFinite(raw.created) ? raw.created : Date.now(),
      updated: Number.isFinite(raw.updated) ? raw.updated : Date.now()
    };
  }

  const UNIT_OK = v => /^[a-záéíóúñ]{0,12}$/i.test(v);
  function sanitizeVariant(raw, knownIng) {
    if (!isObj(raw) || !Array.isArray(raw.ings) || !Array.isArray(raw.steps)) return null;
    const seen = new Set();
    const ings = raw.ings.slice(0, 40).filter(isObj).map(i => ({
      id: str(i.id, 45), qty: num(i.qty, 0, 100000, 0), unit: UNIT_ALIAS[str(i.unit, 12)] || str(i.unit, 12),
      opt: i.opt === true, on: i.on !== false
    })).filter(i => knownIng(i.id) && UNIT_OK(i.unit) && !seen.has(i.id) && seen.add(i.id));
    if (!ings.length) return null;
    const steps = raw.steps.slice(0, 40).filter(isObj).map(s => ({ txt: str(s.txt, 600), min: Math.round(num(s.min, 0, 1440, 0)) })).filter(s => s.txt);
    if (!steps.length) return null;
    const base = S.recipe[raw.base] ? raw.base : '';
    const b = S.recipe[base] || {};
    const id = /^c_[a-z0-9]+$/.test(raw.id || '') ? raw.id : '';
    return {
      id, kind: 'recipe', base, name: str(raw.name, 80) || (b.name ? b.name + ' (mi versión)' : 'Receta sin nombre'),
      serves: Math.round(num(raw.serves, 1, 20, b.serves || 2)),
      emoji: b.emoji || '🍽️', cats: b.cats || [], origin: b.origin || '', cuisine: b.cuisine || 'diario', desc: b.desc || '', hue: b.hue ?? 30,
      diff: Math.round(num(raw.diff, 1, 3, b.diff || 1)),
      tools: (Array.isArray(raw.tools) ? raw.tools : b.tools || []).filter(t => S.tool[t]),
      tech: (Array.isArray(raw.tech) ? raw.tech : b.tech || []).filter(t => S.tech[t]),
      prep: Math.round(num(raw.prep, 0, 1440, b.prep || 0)), cook: Math.round(num(raw.cook, 0, 1440, b.cook || 0)), rest: Math.round(num(raw.rest, 0, 2880, b.rest || 0)),
      ings, steps,
      notes: str(raw.notes, 2000), rating: Math.round(num(raw.rating, 0, 5, 0)),
      created: Number.isFinite(raw.created) ? raw.created : Date.now(),
      updated: Number.isFinite(raw.updated) ? raw.updated : Date.now()
    };
  }

  function sanitize(raw) {
    const base = fresh();
    if (!isObj(raw)) return base;
    const recipeIds = new Set(S.recipes.map(r => r.id));
    const toolIds = new Set(S.tools.map(t => t[0]));

    const remap = {};
    if (Array.isArray(raw.custom)) {
      const seen = new Set();
      base.custom = raw.custom.filter(isObj).map(c => ({
        id: str(c.id, 45), name: str(c.name, 60),
        section: S.sections.includes(c.section) ? c.section : 'Otros',
        fam: S.families[c.fam] ? c.fam : ''
      }))
        .filter(c => {
          if (!/^x_[a-z0-9_]+$/.test(c.id) || !c.name || seen.has(c.id)) return false;
          seen.add(c.id);
          const known = findByName(c.name);
          if (known) { remap[c.id] = known.id; return false; }
          return true;
        });
    }
    const fix = id => remap[id] || id;
    const knownIng = id => !!S.ing[id] || base.custom.some(c => c.id === id);

    if (isObj(raw.pantry)) base.pantry = Object.fromEntries(Object.entries(raw.pantry).map(([k, v]) => [fix(k), v]).filter(([k, v]) => v === true && knownIng(k)));
    if (isObj(raw.tools)) base.tools = Object.fromEntries(Object.entries(raw.tools).filter(([k, v]) => v === true && toolIds.has(k)));
    ['favs', 'done'].forEach(k => { if (isObj(raw[k])) base[k] = Object.fromEntries(Object.entries(raw[k]).filter(([id, v]) => v === true && recipeIds.has(id))); });

    if (Array.isArray(raw.list)) {
      base.list = [];
      raw.list.slice(0, 500).filter(isObj).forEach(it => {
        const id = fix(str(it.id, 45));
        if (!id || !/^[a-z0-9_]+$/.test(id)) return;
        const name = S.ing[id] ? S.ing[id].name : str(it.name, 60);
        if (!name) return;
        let unit = str(it.unit, 12); unit = UNIT_ALIAS[unit] || unit;
        const qty = Number.isFinite(+it.qty) ? Math.min(Math.max(+it.qty, 0), 100000) : 0;
        mergeInto(base.list, {
          key: id + '|' + unit, id, name, qty, unit,
          section: S.ing[id] ? S.ing[id].section : (S.sections.includes(it.section) ? it.section : 'Otros'),
          checked: false,
          from: Array.isArray(it.from) ? it.from.map(f => str(f, 80)).filter(Boolean).slice(0, 12) : []
        });
      });
    }

    /* Restricciones: una misma clave no puede estar a la vez en alergias e
       intolerancias (gana alergia); un ingrediente con alergia o intolerancia
       no se repite en descartes. */
    if (isObj(raw.diet)) {
      const alKeys = new Set(Object.keys(S.allergens));
      const ingList = v => Array.isArray(v) ? [...new Set(v.map(x => fix(str(x, 45))).filter(knownIng))].slice(0, 200) : [];
      const alOrIng = v => Array.isArray(v) ? [...new Set(v.map(x => fix(str(x, 45))).filter(x => alKeys.has(x) || knownIng(x)))].slice(0, 200) : [];
      const allergies = alOrIng(raw.diet.allergies);
      const intolerances = alOrIng(raw.diet.intolerances).filter(x => !allergies.includes(x));
      const disliked = ingList(raw.diet.disliked).filter(x => !allergies.includes(x) && !intolerances.includes(x));
      base.diet = { allergies, intolerances, disliked, liked: ingList(raw.diet.liked) };
    }

    const fixDish = d => isObj(d) && Array.isArray(d.items)
      ? { ...d, items: d.items.map(it => isObj(it) ? { ...it, id: fix(str(it.id, 45)) } : it),
          tech: isObj(d.tech) ? Object.fromEntries(Object.entries(d.tech).map(([k, v]) => [fix(k), v])) : {} }
      : d;
    const fixVar = d => isObj(d) && Array.isArray(d.ings) ? { ...d, ings: d.ings.map(i => isObj(i) ? { ...i, id: fix(str(i.id, 45)) } : i) } : d;
    if (isObj(raw.lab)) base.lab.draft = sanitizeDish(fixDish(raw.lab.draft), knownIng);
    if (Array.isArray(raw.creations)) {
      const ids = new Set();
      raw.creations.slice(0, 300).forEach(c => {
        const d = isObj(c) && c.kind === 'recipe' ? sanitizeVariant(fixVar(c), knownIng) : sanitizeDish(fixDish(c), knownIng);
        if (!d) return;
        if (!d.id || ids.has(d.id)) d.id = 'c_' + (Date.now() + ids.size).toString(36) + Math.random().toString(36).slice(2, 6);
        if (!d.name) d.name = 'Plato sin nombre';
        ids.add(d.id); base.creations.push(d);
      });
    }

    if (['auto', 'light', 'dark'].includes(raw.theme)) base.theme = raw.theme;
    if (['auto', 'reduce'].includes(raw.motion)) base.motion = raw.motion;
    if ([2, 4].includes(raw.cols)) base.cols = raw.cols;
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
  persist();

  const Store = S.Store = {
    get: () => state,
    set(mutator, silent) { mutator(state); state.updated = Date.now(); persist(); if (!silent) emit(); },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    has: id => !!state.pantry[id],
    hasTool: id => !!state.tools[id],
    ingName: id => S.ing[id]?.name || state.custom.find(c => c.id === id)?.name || id,
    findByName: name => findByName(name),
    knownIng: id => !!S.ing[id] || state.custom.some(c => c.id === id),
    sanitizeDish: d => sanitizeDish(d, Store.knownIng),
    sanitizeVariant: d => sanitizeVariant(d, Store.knownIng),

    /* Lo que falta: solo ingredientes ESENCIALES. */
    missing(r) { return r.ings.filter(i => i.id !== 'sal' && !i.opt && !state.pantry[i.id]); },
    missingTools(r) { return r.tools.filter(t => !state.tools[t]); },
    canMake(r) { return !Store.missing(r).length && !Store.missingTools(r).length; },
    /* Lista de la compra: esenciales que faltan + opcionales marcados que faltan */
    toBuy(r, onMap) {
      return r.ings.filter(i => i.id !== 'sal' && !state.pantry[i.id] && (!i.opt || (onMap ? onMap[i.id] !== false : i.on !== false)));
    },

    addToList(entries, from) {
      let added = 0;
      Store.set(s => {
        entries.forEach(i => {
          const custom = s.custom.find(c => c.id === i.id);
          mergeInto(s.list, { key: i.id + '|' + (i.unit || ''), id: i.id, name: Store.ingName(i.id), qty: i.qty || 0, unit: i.qty ? (i.unit || '') : '',
            section: S.ing[i.id]?.section || custom?.section || 'Otros', checked: false, from: from ? [from] : [] });
          added++;
        });
      });
      return added;
    },
    addManual(name) {
      const clean = String(name).trim().slice(0, 60);
      if (!clean) return false;
      const match = findByName(clean) || state.custom.find(c => U.norm(c.name) === U.norm(clean));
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
        if (!S.ing[it.id] && !s.custom.some(c => c.id === it.id)) s.custom.push({ id: it.id, name: it.name, section: it.section, fam: '' });
        s.list = s.list.filter(x => x.key !== key);
      });
    },

    exportJSON() {
      const blob = new Blob([JSON.stringify({ app: 'Solera', version: S.VERSION, format: BACKUP_FORMAT, exported: new Date().toISOString(), state }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `solera-copia-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    },
    parseBackup(text) {
      let data;
      try { data = JSON.parse(text); } catch (_) { throw new Error('El archivo no es un JSON válido.'); }
      if (!isObj(data) || data.app !== 'Solera' || !isObj(data.state)) throw new Error('El archivo no es una copia de Solera.');
      if (Number.isFinite(data.format) && data.format > BACKUP_FORMAT) throw new Error('La copia es de una versión más reciente de Solera. Actualiza la aplicación.');
      const clean = sanitize(data.state);
      const d = clean.diet;
      return {
        state: clean,
        summary: {
          exported: data.exported ? new Date(data.exported) : null,
          pantry: Object.keys(clean.pantry).length, list: clean.list.length,
          favs: Object.keys(clean.favs).length, custom: clean.custom.length, creations: clean.creations.length,
          diet: d.allergies.length + d.intolerances.length + d.disliked.length
        }
      };
    },
    applyBackup(clean) { state = clean; state.updated = Date.now(); persist(); emit(); },
    reset() { state = fresh(); persist(); emit(); }
  };

  window.addEventListener('storage', e => {
    if (e.key !== KEY || !e.newValue) return;
    try { state = sanitize(JSON.parse(e.newValue)); emit(); } catch (_) { }
  });

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
})();
