/* ==========================================================
   Solera · Alergias, intolerancias y descartes

   Se configuran en Ajustes (#/datos/restricciones), en una sección propia.
   Como en las cartas de los restaurantes, alergias e intolerancias se
   marcan sobre los 14 alérgenos de declaración obligatoria (Reglamento UE
   1169/2011, anexo II), cada uno con su icono:
     · el marisco se divide en Crustáceos (gambas, langostinos…) y
       Moluscos (mejillones, calamar…), igual que en la normativa;
     · «Lácteos» incluye la lactosa; como intolerancia se muestra «Lactosa».
   Alimentos fuera de esa lista se añaden en «Otros alimentos».
   «No me gusta» se aplica a ingredientes concretos.

   Niveles: ⛔ alergia y ⚠ intolerancia (receta NO apta) · 🚫 no me gusta (aviso).
   🔎 «Revisa la etiqueta»: puede contener (trazas) o producto propio sin datos.
   Solo cuentan los ingredientes que se usan; un opcional restringido se
   desmarca solo y la receta sigue siendo apta («Sin X»).

   En las tarjetas de receta solo se muestran alérgenos y etiquetas que
   revisar: lo que no te gusta se gestiona con el filtro «Ocultar las que
   llevan algo que no me gusta» y se avisa dentro de la ficha.

   Las confirmaciones usan los diálogos propios de Solera (js/dialog.js),
   con los iconos de los alérgenos afectados.
   ========================================================== */
(function () {
  const S = window.SOLERA, U = S.U, { $, $$, esc } = U, Store = S.Store;
  const AL = S.allergens;
  const D = S.Diet = {};

  D.KINDS = {
    allergies:    { label: 'Alergia',      plural: 'Alergias',      icon: '⛔', cls: 'dz-al', lvl: 'allergy' },
    intolerances: { label: 'Intolerancia', plural: 'Intolerancias', icon: '⚠', cls: 'dz-in', lvl: 'intol' },
    disliked:     { label: 'No me gusta',  plural: 'No me gusta',   icon: '🚫', cls: 'dz-no', lvl: 'dislike' }
  };
  const LVL = { allergy: D.KINDS.allergies, intol: D.KINDS.intolerances, dislike: D.KINDS.disliked };
  const RANK = { allergy: 3, intol: 2, dislike: 1 };

  /* ---------- Los 14 alérgenos: descripción e icono ---------- */
  D.INFO = {
    gluten:         'Trigo, cebada, centeno, avena y espelta',
    crustaceos:     'Marisco: gambas, langostinos, cigalas, cangrejo',
    huevo:          'Huevo y derivados: mayonesa, rebozados',
    pescado:        'Cualquier pescado y sus caldos',
    cacahuete:      'Cacahuete, su aceite y sus cremas',
    soja:           'Soja, tofu, salsa de soja',
    leche:          'Leche y derivados, incluida la lactosa',
    frutos_cascara: 'Almendra, avellana, nuez, pistacho, anacardo…',
    apio:           'Apio, sal de apio, caldos',
    mostaza:        'Mostaza, salsas y aliños',
    sesamo:         'Sésamo y tahini',
    sulfitos:       'Vino, vinagre, fruta desecada',
    altramuces:     'Altramuces y sus harinas',
    moluscos:       'Marisco: mejillones, almejas, calamar, pulpo'
  };
  const P = {
    gluten: '<path d="M12 21.5V7"/><path d="M12 7c-1.8-.6-2.9-2.2-3-4.3 1.9.3 3 1.9 3 4.3zM12 7c1.8-.6 2.9-2.2 3-4.3-1.9.3-3 1.9-3 4.3z"/><path d="M12 12c-2.4-.3-4-2.1-4.2-4.6 2.3.3 3.8 2 4.2 4.6zM12 12c2.4-.3 4-2.1 4.2-4.6-2.3.3-3.8 2-4.2 4.6z"/><path d="M12 17c-2.4-.3-4-2.1-4.2-4.6 2.3.3 3.8 2 4.2 4.6zM12 17c2.4-.3 4-2.1 4.2-4.6-2.3.3-3.8 2-4.2 4.6z"/>',
    crustaceos: '<path d="M17.5 6.5C12.5 5.5 7 8.5 7 13.5c0 3 2.2 5 5 5.3"/><path d="M15.5 9.5c-1.6.6-2.6 2-2.7 3.8M12.6 8.2c-1.7.9-2.6 2.6-2.4 4.5"/><path d="M12 18.8l-2.4 2.4M12 18.8l2.7 1.6"/><path d="M17.5 6.5l3-2.5M17.5 6.5l3.5-.3"/><circle cx="15.8" cy="8" r=".6" fill="currentColor"/>',
    huevo: '<path d="M12 3c-3.6 0-6.5 5.6-6.5 10a6.5 6.5 0 0 0 13 0C18.5 8.6 15.6 3 12 3z"/><path d="M9 11.5c.3-1.6 1.1-3 2.2-3.8" opacity=".6"/>',
    pescado: '<path d="M4.5 12c2.6-4 7.4-5.6 11.2-4.2 2 .7 3.4 2.2 4.3 4.2-.9 2-2.3 3.5-4.3 4.2C11.9 17.6 7.1 16 4.5 12z"/><path d="M4.5 12L2 9v6z"/><circle cx="16.2" cy="11.2" r=".7" fill="currentColor"/><path d="M12 9.5c.6.8.9 1.6.9 2.5s-.3 1.7-.9 2.5"/>',
    cacahuete: '<path d="M10 3.5c2.5 0 4.3 1.9 4.3 4.2 0 1.3-.6 2-.3 3 .4 1.2 2.5 1.8 2.5 4.3A4.5 4.5 0 0 1 12 19.5c-2.5 0-4.5-1.8-4.5-4.3 0-2 1.5-2.8 1.5-4.2 0-1.1-1.7-1.6-1.7-3.5 0-2.2 1.2-4 2.7-4z"/><path d="M9.5 7.2h.01M11.5 6.3h.01M12.6 14.3h.01M10.4 15.6h.01M13 17h.01" stroke-width="2.2"/>',
    soja: '<path d="M5.3 18.7C4 13.8 8.8 5.6 17 4.6c1.6-.2 2.6.9 2.4 2.4-1 8.2-9.2 13-14.1 11.7z"/><circle cx="9" cy="15" r="1.7"/><circle cx="12.5" cy="11.5" r="1.7"/><circle cx="16" cy="8" r="1.7"/>',
    leche: '<path d="M9.5 2.5h5M10 2.5v3L7.5 9.2V19.5a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2V9.2L14 5.5v-3"/><path d="M7.5 13c1.5-.8 3-.8 4.5 0s3 .8 4.5 0"/>',
    frutos_cascara: '<path d="M6 13.5c0-3 2.7-4.6 6-4.6s6 1.6 6 4.6z"/><path d="M7 13.5c.3 4.3 2.4 7 5 7s4.7-2.7 5-7"/><path d="M12 8.9V7c0-1.2.8-2.2 2-2.5"/><path d="M8.5 11.2h7" opacity=".6"/>',
    apio: '<path d="M9.5 21.5l.5-10M12 21.5V10M14.5 21.5l-.5-10"/><path d="M12 10c-.9-2.8-3-4-5.2-4 .2 2.3 2 3.9 5.2 4zM12 10c.9-2.8 3-4 5.2-4-.2 2.3-2 3.9-5.2 4zM12 10V3.2"/><path d="M8 21.5h8"/>',
    mostaza: '<path d="M8.2 8h7.6l1.2 3v8.5a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V11z"/><path d="M9.2 4h5.6v4H9.2z"/><circle cx="10.4" cy="15" r=".9" fill="currentColor"/><circle cx="13.6" cy="13.6" r=".9" fill="currentColor"/><circle cx="12.4" cy="17.4" r=".9" fill="currentColor"/>',
    sesamo: '<path d="M8.5 4.5c1.6 1 2.3 3 1.7 4.8-.6 1.6-2.3 2-3.3 1.1-1.1-1.2-.4-4 1.6-5.9z"/><path d="M15.8 8.3c1.3 1.4 1.4 3.5.4 5-.9 1.4-2.7 1.5-3.4.4-.8-1.4.5-4 3-5.4z"/><path d="M9.6 13.4c1.4 1.3 1.6 3.4.6 5-.9 1.4-2.7 1.6-3.4.5-.8-1.4.4-4 2.8-5.5z"/>',
    sulfitos: '<path d="M7.5 3h9c.2 5.2-1.6 8.5-4.5 8.5S7.3 8.2 7.5 3z"/><path d="M7.7 6.5h8.6"/><path d="M12 11.5v8M8.5 21h7"/>',
    altramuces: '<path d="M12 21.5V8"/><circle cx="12" cy="4.2" r="1.3"/><circle cx="10" cy="7.3" r="1.5"/><circle cx="14" cy="7.3" r="1.5"/><circle cx="9.8" cy="11" r="1.7"/><circle cx="14.2" cy="11" r="1.7"/><path d="M12 18c-2.9 0-5-1.4-6-3.6 2.4-.5 4.5.6 6 3.6zM12 18c2.9 0 5-1.4 6-3.6-2.4-.5-4.5.6-6 3.6z"/>',
    moluscos: '<path d="M12 19.5L4 10.8a8 8 0 0 1 16 0z"/><path d="M12 19.5L8 5.2M12 19.5V3.6M12 19.5l4-14.3"/><path d="M10 19.5h4l-.6 2h-2.8z"/>'
  };
  D.icon = (k, extra = '') => `<span class="alg-ico alg-${k} ${extra}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${P[k] || ''}</svg></span>`;

  const diet = () => Store.get().diet;
  D.count = () => { const d = diet(); return d.allergies.length + d.intolerances.length + d.disliked.length; };
  D.active = () => D.count() > 0;
  const hasAlKeys = () => { const d = diet(); return [...d.allergies, ...d.intolerances].some(k => AL[k]); };
  const low = s => s ? s[0].toLowerCase() + s.slice(1) : s;

  /* Nombre de una restricción. Como intolerancia, los lácteos se llaman «Lactosa». */
  D.keyName = (k, kind) => AL[k] ? (kind === 'intolerances' && k === 'leche' ? 'Lactosa' : AL[k]) : Store.ingName(k);

  /* ---------- Un ingrediente ---------- */
  D.ing = function (id) {
    const d = diet(), i = S.ing[id];
    const al = i ? i.al : [], may = i ? i.may : [];
    const hit = list => list.filter(k => k === id || al.includes(k));
    const allergy = hit(d.allergies), intol = hit(d.intolerances).filter(k => !allergy.includes(k));
    const dislike = d.disliked.includes(id);
    const mayKeys = i ? may.filter(k => (d.allergies.includes(k) || d.intolerances.includes(k)) && !al.includes(k)) : [];
    const unknown = !i && Store.knownIng(id) && hasAlKeys();
    const level = allergy.length ? 'allergy' : intol.length ? 'intol' : dislike ? 'dislike' : (mayKeys.length || unknown) ? 'check' : null;
    return { id, level, allergy, intol, dislike, may: mayKeys, unknown, block: level === 'allergy' || level === 'intol' || level === 'dislike' };
  };

  D.reason = function (z) {
    if (z.level === 'allergy') return 'Alergia: ' + z.allergy.map(k => low(D.keyName(k, 'allergies'))).join(', ');
    if (z.level === 'intol') return 'Intolerancia: ' + z.intol.map(k => low(D.keyName(k, 'intolerances'))).join(', ');
    if (z.level === 'dislike') return 'No te gusta';
    if (z.level === 'check') return z.unknown ? 'Producto propio: revisa la etiqueta' : 'Puede contener ' + z.may.map(k => low(AL[k])).join(', ');
    return '';
  };

  D.mark = function (id) {
    const z = D.ing(id);
    if (!z.level) return { cls: '', icon: '', sr: '', title: '' };
    const k = z.level === 'check' ? { cls: 'dz-chk', icon: '🔎' } : LVL[z.level];
    const r = D.reason(z);
    return { cls: k.cls, icon: `<span class="dz-ico" aria-hidden="true">${k.icon}</span>`, sr: `<span class="sr-only"> (${esc(r)})</span>`, title: r };
  };

  /* Aviso del explorador: vacío si no hay nada que avisar */
  D.ingNotice = function (id) {
    const z = D.ing(id);
    if (!z.level) return '';
    const cls = z.level === 'check' ? 'dz-chk' : LVL[z.level].cls;
    const keys = z.level === 'allergy' ? z.allergy : z.level === 'intol' ? z.intol : z.level === 'check' ? z.may : [];
    const icons = keys.filter(k => AL[k]).map(k => D.icon(k, 'sm')).join('');
    const title = z.level === 'allergy' ? 'No puedes comerlo' : z.level === 'intol' ? 'No te sienta bien' : z.level === 'dislike' ? 'No te gusta' : 'Revisa la etiqueta';
    const icon = z.level === 'check' ? '🔎' : LVL[z.level].icon;
    return `<div class="dz-notice ${cls}" role="status">${icons ? `<span class="dz-notice-icons">${icons}</span>` : `<span class="dz-notice-mark" aria-hidden="true">${icon}</span>`}
      <p><b>${title}.</b>${z.level === 'dislike' ? ' Lo tienes en «No me gusta».' : ' ' + esc(D.reason(z)) + '.'}</p></div>`;
  };

  /* ---------- Una receta, versión o plato del taller ---------- */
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
    const names = kind => [...new Set(ess.flatMap(z => kind === 'allergies' ? z.allergy : z.intol))].map(k => low(D.keyName(k, kind)));
    return {
      status: worst || 'ok', apt: worst !== 'allergy' && worst !== 'intol',
      ess, optOff, check,
      allergyNames: names('allergies'), intolNames: names('intolerances'),
      disliked: ess.filter(z => z.level === 'dislike').map(z => z.id)
    };
  };
  D.apt = r => D.recipe(r).apt;

  D.pill = function (dz) {
    if (dz.status === 'allergy') return `<span class="pill dz-pill dz-al" title="No apta por tus alergias">⛔ ${esc(U.listY(dz.allergyNames))}</span>`;
    if (dz.status === 'intol') return `<span class="pill dz-pill dz-in" title="No apta por tus intolerancias">⚠ ${esc(U.listY(dz.intolNames))}</span>`;
    return '';
  };
  /* Etiquetas de tarjeta: solo lo relacionado con alergias e intolerancias. */
  D.tags = function (dz, max = 2) {
    const out = [];
    if (dz.check.length) out.push(`<span class="chip tag dz-chk" title="${esc(dz.check.map(z => Store.ingName(z.id) + ': ' + D.reason(z)).join(' · '))}">🔎 Revisa etiquetas</span>`);
    const off = dz.optOff.filter(z => z.level === 'allergy' || z.level === 'intol');
    if (off.length) out.push(`<span class="chip tag dz-off" title="Opcionales quitados por tus alergias o intolerancias">Sin ${esc(U.listY(off.map(z => low(Store.ingName(z.id)))))}</span>`);
    return out.slice(0, max).join('');
  };

  /* ---------- Confirmaciones con los diálogos de Solera ---------- */
  const A_ART = { gluten: 'al gluten', crustaceos: 'a los crustáceos', huevo: 'al huevo', pescado: 'al pescado', cacahuete: 'al cacahuete', soja: 'a la soja',
    leche: 'a los lácteos', frutos_cascara: 'a los frutos de cáscara', apio: 'al apio', mostaza: 'a la mostaza', sesamo: 'al sésamo',
    sulfitos: 'a los sulfitos', altramuces: 'a los altramuces', moluscos: 'a los moluscos' };
  const iconsFor = keys => keys.filter(k => AL[k]).slice(0, 4).map(k => D.icon(k)).join('');

  /* Antes de usar un ingrediente con alergia o intolerancia.
     ctx: 'plato' (taller), 'receta' (ficha) o 'lista' (lista de la compra).
     Devuelve una promesa: true si se puede continuar. */
  D.confirmUse = function (id, action = 'Añadirlo', ctx = 'receta') {
    const z = D.ing(id);
    if (z.level !== 'allergy' && z.level !== 'intol') return Promise.resolve(true);
    const al = z.level === 'allergy', keys = al ? z.allergy : z.intol, kind = al ? 'allergies' : 'intolerances';
    const named = keys.filter(k => AL[k]).map(k => low(D.keyName(k, kind)));
    const name = Store.ingName(id);
    /* «Pasta seca lleva gluten». Si el nombre ya dice el alérgeno («Huevos lleva
       huevo»), se usa «Tienes alergia al huevo». */
    const redundant = keys.length === 1 && AL[keys[0]] && U.norm(name).includes(U.norm(D.keyName(keys[0], kind)).replace(/s$/, ''));
    const title = redundant ? `Tienes ${al ? 'alergia' : 'intolerancia'} ${A_ART[keys[0]] && !(keys[0] === 'leche' && !al) ? A_ART[keys[0]] : 'a ' + low(D.keyName(keys[0], kind))}`
      : named.length ? `${name} lleva ${U.listY(named)}` : `${name} está en tus ${al ? 'alergias' : 'intolerancias'}`;
    const after = ctx === 'lista' ? '¿Lo añades a la lista de la compra?'
      : `Si lo usas, ${ctx === 'plato' ? 'el plato dejará de ser apto' : 'la receta dejará de ser apta'} para ti.`;
    return S.Dialog.confirm({
      tone: al ? 'danger' : 'warn', iconHTML: iconsFor(keys) || (al ? '⛔' : '⚠'), title,
      message: `Lo tienes marcado como ${al ? 'alergia' : 'intolerancia'}. ${after}`,
      ok: `${action} igualmente`, cancel: 'No, mejor no'
    });
  };

  /* Antes de añadir a la lista lo de una receta o plato no apto */
  D.confirmNotApt = function (dz, what = 'receta') {
    const keys = [...new Set(dz.ess.flatMap(z => [...z.allergy, ...z.intol]))];
    return S.Dialog.confirm({
      tone: dz.status === 'allergy' ? 'danger' : 'warn', iconHTML: iconsFor(keys) || '⛔',
      title: what === 'plato' ? 'Este plato no es apto para ti' : 'Esta receta no es apta para ti',
      message: `Lleva ${U.listY([...dz.allergyNames, ...dz.intolNames])}. ¿Añadir sus ingredientes a la lista de la compra igualmente?`,
      ok: 'Añadir igualmente', cancel: 'Cancelar'
    });
  };

  /* ---------- Cambios ---------- */
  D.has = (kind, key) => diet()[kind].includes(key);
  /* Fija el nivel de una clave: 'allergies', 'intolerances', 'disliked' o '' (ninguno) */
  D.set = function (key, kind) {
    Store.set(s => {
      const d = s.diet;
      Object.keys(D.KINDS).forEach(k => { d[k] = d[k].filter(x => x !== key); });
      if (kind) d[kind].push(key);
    });
  };
  D.toggle = function (kind, key) { const on = !D.has(kind, key); D.set(key, on ? kind : ''); return on; };
  D.clear = function () { Store.set(s => { s.diet.allergies = []; s.diet.intolerances = []; s.diet.disliked = []; }); };

  /* Resumen corto con iconos (filtros de Recetas) */
  D.summaryHTML = function () {
    const d = diet();
    const chip = (kind, k) => `<span class="chip tag ${D.KINDS[kind].cls}">${AL[k] ? D.icon(k, 'xs') : D.KINDS[kind].icon} ${esc(D.keyName(k, kind))}</span>`;
    return [...d.allergies.map(k => chip('allergies', k)), ...d.intolerances.map(k => chip('intolerances', k)), ...d.disliked.map(k => chip('disliked', k))].join('');
  };

  /* ---------- Sección de Ajustes ----------
     «Otros alimentos» y «No me gusta» son dos tarjetas gemelas con la misma
     estructura, de modo que sus filas quedan alineadas en horizontal. */
  let otherLevel = 'allergies';
  D.settingsHTML = function () {
    return `<section class="shelf dz-panel" id="dietPanel" tabindex="-1" aria-labelledby="dzTitle" data-reveal="up">
      <div class="dz-head">
        <div><h3 id="dzTitle">Alergias, intolerancias y lo que no te gusta</h3>
          <p class="muted" id="dzSum" aria-live="polite"></p></div>
        <button type="button" class="btn small ghost" data-dz-clear hidden>Quitar todo</button>
      </div>

      <h4 class="dz-sub">Los 14 alérgenos</h4>
      <p class="dz-hint">Los mismos que declaran las etiquetas y las cartas de los restaurantes. Marca si te producen alergia o intolerancia.</p>
      <div class="alg-grid">${Object.keys(AL).map(k => `<div class="alg-tile" data-tile="${k}">
          ${D.icon(k)}
          <div class="alg-txt"><b>${esc(AL[k])}</b><small>${esc(D.INFO[k])}</small></div>
          <div class="alg-btns" role="group" aria-label="${esc(AL[k])}">
            <button type="button" class="alg-btn al" data-dz-set="allergies" data-key="${k}" aria-pressed="false">⛔ Alergia</button>
            <button type="button" class="alg-btn in" data-dz-set="intolerances" data-key="${k}" aria-pressed="false">⚠ ${k === 'leche' ? 'Lactosa' : 'Intolerancia'}</button>
          </div></div>`).join('')}</div>

      <div class="dz-two">
        <div class="dz-col" aria-labelledby="dzOtherTitle">
          <div class="dz-colhead">
            <h4 class="dz-sub" id="dzOtherTitle">Otros alimentos</h4>
            <div class="dz-seg" role="group" aria-label="Añadir como">
              <button type="button" data-dz-lvl="allergies" aria-pressed="true">⛔ Alergia</button>
              <button type="button" data-dz-lvl="intolerances" aria-pressed="false">⚠ Intolerancia</button>
            </div>
          </div>
          <p class="dz-hint">Alergias o intolerancias que no están entre los 14 alérgenos.</p>
          <div><label class="sr-only" for="dzq-other">Buscar alimento</label>
            <input id="dzq-other" class="input dz-q" type="search" data-dz-q="other" placeholder="＋ Buscar alimento…" autocomplete="off"></div>
          <div class="chips dz-res" data-dz-res="other"></div>
          <div class="chips dz-picked" data-dz-list="other"></div>
        </div>
        <div class="dz-col" aria-labelledby="dzNoTitle">
          <div class="dz-colhead">
            <h4 class="dz-sub" id="dzNoTitle">No me gusta</h4>
            <span class="dz-colnote">🚫 Solo aviso</span>
          </div>
          <p class="dz-hint">Las recetas se pueden hacer; te avisamos y el laboratorio no te los propone.</p>
          <div><label class="sr-only" for="dzq-no">Buscar ingrediente que no te gusta</label>
            <input id="dzq-no" class="input dz-q" type="search" data-dz-q="disliked" placeholder="＋ Buscar ingrediente…" autocomplete="off"></div>
          <div class="chips dz-res" data-dz-res="disliked"></div>
          <div class="chips dz-picked" data-dz-list="disliked"></div>
        </div>
      </div>
      <p class="dz-legal">Solera usa la composición habitual de cada producto. Las marcas cambian: revisa siempre la etiqueta y, ante una alergia grave, sigue las indicaciones de tu médico.</p>
    </section>`;
  };

  function searchIngs(q, exclude) {
    const all = [...Object.values(S.ing), ...Store.get().custom].filter(i => i.id !== 'sal' && !exclude.has(i.id));
    const rank = i => {
      const names = [i.name, ...(i.alias || [])].map(U.norm);
      if (names.some(n => n === q)) return 0;
      if (names.some(n => n.startsWith(q))) return 1;
      if (names.some(n => n.split(/\s+/).some(w => w.startsWith(q)))) return 2;
      return names.some(n => n.includes(q)) ? 3 : 9;
    };
    return all.map(i => ({ i, r: rank(i) })).filter(x => x.r < 9).sort((a, b) => a.r - b.r || a.i.name.localeCompare(b.i.name, 'es')).slice(0, 8).map(x => x.i);
  }
  function renderRes(panel, which, value) {
    const q = U.norm(value), box = $(`[data-dz-res="${which}"]`, panel);
    if (!q) { box.innerHTML = ''; return; }
    const d = diet();
    const taken = new Set(which === 'other' ? [...d.allergies, ...d.intolerances] : d.disliked);
    const list = searchIngs(q, taken);
    box.innerHTML = list.length ? list.map(i => {
      const al = which === 'other' && S.ing[i.id] ? S.ing[i.id].al : [];
      const hint = al.length ? ` → ${al.map(k => AL[k]).join(', ')}` : '';
      return `<button type="button" class="chip" data-dz-add="${which}" data-key="${esc(i.id)}">＋ ${esc(i.name)}<small class="dz-to">${esc(hint)}</small></button>`;
    }).join('') : '<span class="muted">Ningún alimento coincide.</span>';
  }
  D.refreshSettings = function (root) {
    const panel = $('#dietPanel', root); if (!panel) return;
    const d = diet();
    Object.keys(AL).forEach(k => {
      const lvl = d.allergies.includes(k) ? 'allergies' : d.intolerances.includes(k) ? 'intolerances' : '';
      const tile = $(`[data-tile="${k}"]`, panel);
      tile.classList.toggle('is-al', lvl === 'allergies'); tile.classList.toggle('is-in', lvl === 'intolerances');
      $$('[data-dz-set]', tile).forEach(b => b.setAttribute('aria-pressed', b.dataset.dzSet === lvl));
    });
    const empty = '<span class="muted dz-empty">Ninguno todavía.</span>';
    const others = [...d.allergies.filter(k => !AL[k]).map(k => ['allergies', k]), ...d.intolerances.filter(k => !AL[k]).map(k => ['intolerances', k])];
    $('[data-dz-list="other"]', panel).innerHTML = others.length ? others.map(([kind, k]) => `<button type="button" class="chip dz-sel ${D.KINDS[kind].cls}" data-dz-rm="${esc(k)}" aria-label="Quitar ${esc(Store.ingName(k))}">${D.KINDS[kind].icon} ${esc(Store.ingName(k))} <span class="x" aria-hidden="true">✕</span></button>`).join('') : empty;
    $('[data-dz-list="disliked"]', panel).innerHTML = d.disliked.length ? d.disliked.map(k => `<button type="button" class="chip dz-sel dz-no" data-dz-rm="${esc(k)}" aria-label="Quitar ${esc(Store.ingName(k))}">${esc(Store.ingName(k))} <span class="x" aria-hidden="true">✕</span></button>`).join('') : empty;
    $$('[data-dz-lvl]', panel).forEach(b => b.setAttribute('aria-pressed', b.dataset.dzLvl === otherLevel));
    ['other', 'disliked'].forEach(w => renderRes(panel, w, $(`[data-dz-q="${w}"]`, panel).value));
    const n = { a: d.allergies.length, i: d.intolerances.length, n: d.disliked.length };
    const parts = [n.a && `${n.a} ${n.a === 1 ? 'alergia' : 'alergias'}`, n.i && `${n.i} ${n.i === 1 ? 'intolerancia' : 'intolerancias'}`, n.n && `${n.n} ${n.n === 1 ? 'ingrediente que no te gusta' : 'ingredientes que no te gustan'}`].filter(Boolean);
    $('#dzSum', panel).textContent = parts.length ? `Tienes ${U.listY(parts)}. Se aplican en toda la app.` : 'No tienes ninguna. Si las marcas, se aplican en recetas, ingredientes, laboratorio y lista de la compra.';
    $('[data-dz-clear]', panel).hidden = !D.active();
  };
  D.mountSettings = function (root) {
    const panel = $('#dietPanel', root); if (!panel) return;
    panel.addEventListener('click', async e => {
      if (e.target.closest('[data-dz-clear]')) {
        const ok = await S.Dialog.confirm({ tone: 'danger', icon: '🧹', title: '¿Quitar todas tus restricciones?',
          message: 'Se borrarán tus alergias, intolerancias y lo que no te gusta. Las recetas volverán a mostrarse todas.', ok: 'Quitar todo' });
        if (ok) { D.clear(); S.toast('Restricciones borradas'); }
        return;
      }
      const set = e.target.closest('[data-dz-set]');
      if (set) {
        const k = set.dataset.key, kind = set.dataset.dzSet, on = set.getAttribute('aria-pressed') !== 'true';
        D.set(k, on ? kind : '');
        S.toast(on ? `${D.KINDS[kind].icon} ${D.keyName(k, kind)}: ${low(D.KINDS[kind].label)}` : `${AL[k]}: sin restricción`);
        return;
      }
      const lvl = e.target.closest('[data-dz-lvl]');
      if (lvl) { otherLevel = lvl.dataset.dzLvl; D.refreshSettings(root); return; }
      const add = e.target.closest('[data-dz-add]');
      if (add) {
        const which = add.dataset.dzAdd, k = add.dataset.key;
        const al = which === 'other' && S.ing[k] ? S.ing[k].al : [];
        if (which === 'disliked') D.set(k, 'disliked');
        else if (al.length) { al.forEach(a => D.set(a, otherLevel)); S.toast(`Marcado como ${low(D.KINDS[otherLevel].label)}: ${al.map(a => D.keyName(a, otherLevel)).join(', ')}`); }
        else D.set(k, otherLevel);
        const q = $(`[data-dz-q="${which}"]`, panel); q.value = ''; renderRes(panel, which, ''); q.focus();
        return;
      }
      const rm = e.target.closest('[data-dz-rm]');
      if (rm) D.set(rm.dataset.dzRm, '');
    });
    panel.addEventListener('input', e => { const w = e.target.dataset.dzQ; if (w) renderRes(panel, w, e.target.value); });
    panel.addEventListener('keydown', e => {
      const w = e.target.dataset.dzQ;
      if (w && e.key === 'Enter') { e.preventDefault(); const f = $(`[data-dz-res="${w}"] [data-dz-add]`, panel); f && f.click(); }
    });
    D.refreshSettings(root);
  };
})();
