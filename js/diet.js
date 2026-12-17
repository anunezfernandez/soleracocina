/* ==========================================================
   Solera · Alergias, intolerancias y descartes

   Tres niveles, de más a menos grave:
     ⛔ Alergia       (allergies)     receta NO apta
     ⚠ Intolerancia   (intolerances)  receta NO apta
     🚫 No me gusta   (disliked)      la receta se puede hacer, pero se avisa
   Alergias e intolerancias admiten un alérgeno de declaración obligatoria
   (p. ej. «gluten») o un ingrediente concreto; los descartes, solo
   ingredientes.

   Además se avisa (🔎 «Revisa la etiqueta») cuando un ingrediente PUEDE
   contener uno de tus alérgenos o es un producto propio sin datos.

   Reglas en recetas:
   · Solo cuentan los ingredientes que se usan: esenciales y opcionales marcados.
   · Un opcional que choca con tus restricciones se desmarca solo, así que
     no hace que la receta deje de ser apta; se indica «Sin X».
   ========================================================== */
(function () {
  const S = window.SOLERA, U = S.U, { $, $$, esc } = U, Store = S.Store;
  const AL = S.allergens;
  const D = S.Diet = {};

  D.KINDS = {
    allergies:    { label: 'Alergia',      plural: 'Alergias',      icon: '⛔', cls: 'dz-al', rank: 3, lvl: 'allergy' },
    intolerances: { label: 'Intolerancia', plural: 'Intolerancias', icon: '⚠', cls: 'dz-in', rank: 2, lvl: 'intol' },
    disliked:     { label: 'No me gusta',  plural: 'No me gusta',   icon: '🚫', cls: 'dz-no', rank: 1, lvl: 'dislike' }
  };
  const LVL = { allergy: D.KINDS.allergies, intol: D.KINDS.intolerances, dislike: D.KINDS.disliked };
  const RANK = { allergy: 3, intol: 2, dislike: 1 };
  const INTOL_NAME = { leche: 'Lactosa (leche)' };

  const diet = () => Store.get().diet;
  D.count = () => { const d = diet(); return d.allergies.length + d.intolerances.length + d.disliked.length; };
  D.active = () => D.count() > 0;
  const hasAlKeys = () => { const d = diet(); return [...d.allergies, ...d.intolerances].some(k => AL[k]); };

  /* Nombre de una restricción: alérgeno o ingrediente */
  D.keyName = (k, kind) => AL[k] ? (kind === 'intolerances' && INTOL_NAME[k]) || AL[k] : Store.ingName(k);
  const low = s => s ? s[0].toLowerCase() + s.slice(1) : s;

  /* ---------- Un ingrediente ---------- */
  D.ing = function (id) {
    const d = diet(), i = S.ing[id];
    const al = i ? i.al : [], may = i ? i.may : [];
    const hit = list => list.filter(k => k === id || al.includes(k));
    const allergy = hit(d.allergies), intol = hit(d.intolerances);
    const dislike = d.disliked.includes(id);
    const mayKeys = i ? may.filter(k => (d.allergies.includes(k) || d.intolerances.includes(k)) && !al.includes(k)) : [];
    const unknown = !i && Store.knownIng(id) && hasAlKeys();
    const level = allergy.length ? 'allergy' : intol.length ? 'intol' : dislike ? 'dislike' : (mayKeys.length || unknown) ? 'check' : null;
    return { id, level, allergy, intol, dislike, may: mayKeys, unknown, block: level === 'allergy' || level === 'intol' || level === 'dislike' };
  };

  /* Texto corto del motivo: «alergia al gluten», «intolerancia a la lactosa» */
  D.reason = function (z) {
    if (z.level === 'allergy') return 'Alergia: ' + z.allergy.map(k => low(D.keyName(k, 'allergies'))).join(', ');
    if (z.level === 'intol') return 'Intolerancia: ' + z.intol.map(k => low(D.keyName(k, 'intolerances')).replace(' (leche)', '')).join(', ');
    if (z.level === 'dislike') return 'No te gusta';
    if (z.level === 'check') return z.unknown ? 'Producto propio: revisa la etiqueta' : 'Puede contener ' + z.may.map(k => low(AL[k])).join(', ');
    return '';
  };

  /* Marca para chips de ingrediente: clase, icono y texto accesible */
  D.mark = function (id) {
    const z = D.ing(id);
    if (!z.level) return { cls: '', icon: '', sr: '', title: '' };
    const k = z.level === 'check' ? { cls: 'dz-chk', icon: '🔎' } : LVL[z.level];
    const r = D.reason(z);
    return { cls: k.cls, icon: `<span class="dz-ico" aria-hidden="true">${k.icon}</span>`, sr: `<span class="sr-only"> (${esc(r)})</span>`, title: r };
  };

  /* ---------- Una receta, versión o plato del taller ----------
     onMap: estado de los opcionales en la ficha abierta. Sin onMap, un opcional
     que choca con tus restricciones se considera desmarcado. */
  D.recipe = function (r, onMap) {
    const list = r.ings || (r.items || []).map(i => ({ id: i.id }));
    const ess = [], optOff = [], check = [];
    list.forEach(ing => {
      if (ing.id === 'sal') return;
      const z = D.ing(ing.id);
      const used = !ing.opt || (onMap ? onMap[ing.id] !== false : (ing.on !== false && !z.block));
      if (!used) { if (z.block) optOff.push(z); return; }
      if (z.block) ess.push(z);
      else if (z.level === 'check') check.push(z);
    });
    const worst = ess.reduce((m, z) => RANK[z.level] > (RANK[m] || 0) ? z.level : m, '');
    const names = kind => [...new Set(ess.flatMap(z => kind === 'allergies' ? z.allergy : z.intol))].map(k => low(D.keyName(k, kind)).replace(' (leche)', ''));
    return {
      status: worst || 'ok', apt: worst !== 'allergy' && worst !== 'intol',
      ess, optOff, check,
      allergyNames: names('allergies'), intolNames: names('intolerances'),
      disliked: ess.filter(z => z.level === 'dislike').map(z => z.id)
    };
  };
  D.apt = r => D.recipe(r).apt;

  /* Etiqueta principal de una receta para tarjetas */
  D.pill = function (dz) {
    if (dz.status === 'allergy') return `<span class="pill dz-pill dz-al" title="No apta por tus alergias">⛔ ${esc(U.listY(dz.allergyNames))}</span>`;
    if (dz.status === 'intol') return `<span class="pill dz-pill dz-in" title="No apta por tus intolerancias">⚠ ${esc(U.listY(dz.intolNames))}</span>`;
    return '';
  };
  /* Etiquetas secundarias: descartes, revisar etiqueta y opcionales quitados */
  D.tags = function (dz, max = 3) {
    const out = [];
    if (dz.disliked.length) out.push(`<span class="chip tag dz-no" title="Lleva ingredientes que no te gustan">🚫 ${esc(U.listY(dz.disliked.map(id => low(Store.ingName(id)))))}</span>`);
    if (dz.check.length) out.push(`<span class="chip tag dz-chk" title="${esc(dz.check.map(z => Store.ingName(z.id) + ': ' + D.reason(z)).join(' · '))}">🔎 Revisa etiquetas</span>`);
    if (dz.optOff.length) out.push(`<span class="chip tag dz-off" title="Opcionales quitados por tus restricciones">Sin ${esc(U.listY(dz.optOff.map(z => low(Store.ingName(z.id)))))}</span>`);
    return out.slice(0, max).join('');
  };

  /* ---------- Cambios en las restricciones ---------- */
  D.has = (kind, key) => diet()[kind].includes(key);
  D.toggle = function (kind, key) {
    const on = !D.has(kind, key);
    Store.set(s => {
      const d = s.diet;
      d[kind] = d[kind].filter(x => x !== key);
      if (on) {
        d[kind].push(key);
        // Una clave solo vive en un nivel: el nuevo sustituye al anterior
        Object.keys(D.KINDS).filter(k => k !== kind).forEach(k => { d[k] = d[k].filter(x => x !== key); });
      }
    });
    const name = D.keyName(key, kind);
    S.toast(on ? `${D.KINDS[kind].icon} ${name}: ${low(D.KINDS[kind].label)}` : `${name}: quitado de ${low(D.KINDS[kind].plural)}`);
    return on;
  };
  D.clear = function () { Store.set(s => { s.diet.allergies = []; s.diet.intolerances = []; s.diet.disliked = []; }); };

  /* ---------- Información de alérgenos de un ingrediente ---------- */
  D.allergenLine = function (id) {
    const i = S.ing[id];
    if (!i) return '<p class="dz-info muted">Producto propio: Solera no tiene datos de sus alérgenos. Revisa la etiqueta.</p>';
    const parts = [];
    parts.push(i.al.length ? `<b>Contiene:</b> ${esc(i.al.map(k => AL[k]).join(', '))}` : '<b>Sin alérgenos</b> de declaración obligatoria');
    if (i.may.length) parts.push(`<b>Puede contener:</b> ${esc(i.may.map(k => low(AL[k])).join(', '))}`);
    if (i.compound) parts.push('Producto elaborado: revisa la etiqueta');
    return `<p class="dz-info muted">${parts.join(' · ')}</p>`;
  };

  /* ---------- Resumen corto (filtros de Recetas) ---------- */
  D.summaryHTML = function () {
    const d = diet();
    const chip = (kind, k) => `<span class="chip tag ${D.KINDS[kind].cls}">${D.KINDS[kind].icon} ${esc(D.keyName(k, kind))}</span>`;
    return [...d.allergies.map(k => chip('allergies', k)), ...d.intolerances.map(k => chip('intolerances', k)), ...d.disliked.map(k => chip('disliked', k))].join('');
  };

  /* ---------- Editor (Mi cocina) ---------- */
  const COLS = [
    ['allergies', 'Las recetas con estos ingredientes no aparecen como aptas y el laboratorio no los propone.'],
    ['intolerances', 'Igual que las alergias, con un aviso propio.'],
    ['disliked', 'La receta se puede hacer, pero se avisa y el laboratorio no los propone.']
  ];
  D.editorHTML = function () {
    return `<section class="shelf dz-panel" id="dietPanel" tabindex="-1" aria-labelledby="dzTitle">
      <div class="dz-head"><h3 id="dzTitle">Alergias, intolerancias y descartes</h3><button type="button" class="btn small ghost" data-dz-clear hidden>Quitar todo</button></div>
      <p class="muted" style="margin:0 0 1.2rem">Se aplican en toda la app: recetas, ingredientes, laboratorio y lista de la compra.</p>
      <div class="dz-grid">${COLS.map(([kind, hint]) => {
        const K = D.KINDS[kind], withAl = kind !== 'disliked';
        return `<div class="dz-col ${K.cls}">
          <h4><span aria-hidden="true">${K.icon}</span> ${K.plural}</h4>
          <p class="dz-hint">${hint}</p>
          ${withAl ? `<span class="label">Alérgenos</span><div class="chips dz-alchips" role="group" aria-label="${K.plural}: alérgenos">${Object.keys(AL).map(k => `<button type="button" class="chip dz-opt" data-dz-toggle data-kind="${kind}" data-key="${k}" aria-pressed="false">${esc(D.keyName(k, kind))}</button>`).join('')}</div>` : ''}
          <span class="label" style="display:block;margin-top:${withAl ? '.9rem' : '0'}">${withAl ? 'Ingredientes concretos' : 'Ingredientes'}</span>
          <div class="chips dz-picked" data-dz-list="${kind}"></div>
          <label class="sr-only" for="dzq-${kind}">Añadir ingrediente a ${K.plural.toLowerCase()}</label>
          <input id="dzq-${kind}" class="input dz-q" type="search" data-dz-q="${kind}" placeholder="＋ Añadir ingrediente…" autocomplete="off">
          <div class="chips dz-res" data-dz-res="${kind}"></div>
        </div>`;
      }).join('')}</div>
      <p class="dz-legal">Solera usa la composición habitual de cada producto. Las marcas cambian: revisa siempre la etiqueta y, ante una alergia grave, sigue las indicaciones de tu médico.</p>
    </section>`;
  };
  function searchIngs(q, kind) {
    const d = diet(), taken = new Set(d[kind]);
    const all = [...Object.values(S.ing), ...Store.get().custom].filter(i => i.id !== 'sal' && !taken.has(i.id));
    const rank = i => {
      const names = [i.name, ...(i.alias || [])].map(U.norm);
      if (names.some(n => n === q)) return 0;
      if (names.some(n => n.startsWith(q))) return 1;
      if (names.some(n => n.split(/\s+/).some(w => w.startsWith(q)))) return 2;
      return names.some(n => n.includes(q)) ? 3 : 9;
    };
    return all.map(i => ({ i, r: rank(i) })).filter(x => x.r < 9).sort((a, b) => a.r - b.r || a.i.name.localeCompare(b.i.name, 'es')).slice(0, 8).map(x => x.i);
  }
  D.refreshEditor = function (root) {
    const panel = $('#dietPanel', root); if (!panel) return;
    const d = diet();
    $$('[data-dz-toggle].dz-opt', panel).forEach(b => b.setAttribute('aria-pressed', d[b.dataset.kind].includes(b.dataset.key)));
    Object.keys(D.KINDS).forEach(kind => {
      const box = $(`[data-dz-list="${kind}"]`, panel);
      const items = d[kind].filter(k => !AL[k]);
      box.innerHTML = items.length ? items.map(k => `<button type="button" class="chip dz-sel ${D.KINDS[kind].cls}" data-dz-toggle data-kind="${kind}" data-key="${esc(k)}" aria-label="Quitar ${esc(Store.ingName(k))} de ${D.KINDS[kind].plural.toLowerCase()}">${esc(Store.ingName(k))} <span class="x" aria-hidden="true">✕</span></button>`).join('')
        : '<span class="muted dz-empty">Ninguno</span>';
      const q = $(`[data-dz-q="${kind}"]`, panel);
      renderRes(panel, kind, q.value);
    });
    $('[data-dz-clear]', panel).hidden = !D.active();
  };
  function renderRes(panel, kind, value) {
    const q = U.norm(value), box = $(`[data-dz-res="${kind}"]`, panel);
    if (!q) { box.innerHTML = ''; return; }
    const list = searchIngs(q, kind);
    box.innerHTML = list.length ? list.map(i => {
      const m = D.mark(i.id);
      return `<button type="button" class="chip ${m.cls}" data-dz-toggle data-kind="${kind}" data-key="${esc(i.id)}" data-dz-fromsearch title="${esc(m.title)}">＋ ${m.icon}${esc(i.name)}${m.sr}</button>`;
    }).join('') : '<span class="muted">Ningún ingrediente coincide.</span>';
  }
  D.mountEditor = function (root) {
    const panel = $('#dietPanel', root); if (!panel) return;
    panel.addEventListener('click', e => {
      if (e.target.closest('[data-dz-clear]')) { if (confirm('¿Quitar todas tus alergias, intolerancias y descartes?')) { D.clear(); S.toast('Restricciones borradas'); } return; }
      const b = e.target.closest('[data-dz-toggle]'); if (!b) return;
      const fromSearch = b.hasAttribute('data-dz-fromsearch'), kind = b.dataset.kind;
      D.toggle(kind, b.dataset.key);
      if (fromSearch) { const q = $(`[data-dz-q="${kind}"]`, panel); q.value = ''; renderRes(panel, kind, ''); q.focus(); }
    });
    panel.addEventListener('input', e => { const k = e.target.dataset.dzQ; if (k) renderRes(panel, k, e.target.value); });
    panel.addEventListener('keydown', e => {
      const k = e.target.dataset.dzQ;
      if (k && e.key === 'Enter') { e.preventDefault(); const f = $(`[data-dz-res="${k}"] [data-dz-toggle]`, panel); f && f.click(); }
    });
    D.refreshEditor(root);
  };

  /* ---------- Botones de restricción de un ingrediente (explorador) ---------- */
  D.ingButtonsHTML = function (id) {
    return `<div class="dz-ingbtns" role="group" aria-label="Tus restricciones con este ingrediente">${Object.entries(D.KINDS).map(([kind, K]) =>
      `<button type="button" class="chip dz-opt ${K.cls}" data-dz-ing data-kind="${kind}" data-key="${esc(id)}" aria-pressed="${D.has(kind, id)}"><span aria-hidden="true">${K.icon}</span> ${K.label}</button>`).join('')}</div>`;
  };

  /* ---------- Indicador en la cabecera ---------- */
  function badge() {
    const b = $('#dietBadge'), btn = $('#dietBtn'); if (!b || !btn) return;
    const d = diet(), n = D.count();
    b.textContent = n || '';
    btn.classList.toggle('on', n > 0);
    btn.setAttribute('aria-label', n ? `Restricciones alimentarias: ${d.allergies.length} alergias, ${d.intolerances.length} intolerancias, ${d.disliked.length} descartes` : 'Restricciones alimentarias: ninguna');
    btn.title = n ? `${d.allergies.length} alergias · ${d.intolerances.length} intolerancias · ${d.disliked.length} no me gusta` : 'Alergias, intolerancias y descartes';
  }
  Store.on(badge);
  D.badge = badge;
  badge();

  /* Clics globales en botones de restricción de ingrediente (explorador) */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-dz-ing]'); if (!b) return;
    D.toggle(b.dataset.kind, b.dataset.key);
  });
})();
