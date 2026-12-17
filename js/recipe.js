/* ==========================================================
   Solera · Ficha de receta: opcionales, sustituciones, versiones
   y restricciones alimentarias

   Las recetas oficiales no se modifican. La ficha trabaja sobre una copia
   y registra las operaciones del usuario:
     subs          sustituciones { idOriginal: idSustituto }
     removed       ingredientes quitados (esenciales u opcionales)
     added         ingredientes añadidos
     qtyEdit       cantidades editadas a mano
     stepEdit      pasos editados a mano, por clave estable ('o3' = paso 3 original)
     removedSteps  pasos originales quitados (se pueden recuperar)
     extraSteps    pasos añadidos ({ k: 'x1', txt, min })
     diff          dificultad ajustada a mano (1 a 3)
   La versión resultante se calcula siempre desde el original (derive).

   Qué NO es una modificación: cambiar raciones y marcar o desmarcar un
   opcional. Un opcional que choca con tus restricciones se desmarca solo.
   ========================================================== */
(function () {
  const S = window.SOLERA, U = S.U, { $, $$, esc } = U, Store = S.Store, Rel = S.Rel, D = S.Diet;
  const N = id => Store.ingName(id);
  const low = s => s ? s[0].toLowerCase() + s.slice(1) : s;
  const shortOf = id => S.labShort[id] || N(id).toLowerCase();
  const dotsHTML = n => `<span class="dots" role="img" aria-label="Dificultad ${n} de 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  const DIFF_NAME = ['', 'fácil', 'media', 'difícil'];
  const clone = o => JSON.parse(JSON.stringify(o));
  const NO_SCALE = /marin|repos|enfr|precal|empap/i;

  /* ---------- Texto de los pasos ---------- */
  const termsOf = id => [...new Set([...(S.stepTerms[id] || []), shortOf(id)])].sort((a, b) => b.length - a.length);
  const nameIn = id => S.stepNames[id] || ['', shortOf(id)];
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const capIf = (src, out) => (src[0] && src[0] !== src[0].toLowerCase() ? out[0].toUpperCase() + out.slice(1) : out);

  function swapWords(txt, from, to) {
    const [art, nm] = nameIn(to);
    const re = new RegExp(`(^|[^\\p{L}])(?:(el|la|los|las|del|al)\\s+)?(${termsOf(from).map(reEsc).join('|')})(?![\\p{L}])`, 'giu');
    let hit = false;
    const out = txt.replace(re, (m, pre, a, w) => {
      hit = true;
      if (!a) return pre + capIf(w, nm);
      const l = a.toLowerCase();
      const na = l === 'del' ? (art === 'el' ? 'del' : art ? 'de ' + art : 'de') : l === 'al' ? (art === 'el' ? 'al' : art ? 'a ' + art : 'a') : (art || a);
      return `${pre}${capIf(a, na)} ${nm}`;
    });
    return { txt: out, hit };
  }

  function subQty(o, sub, serves) {
    const pk = S.ing[sub.to]?.pack, portion = S.labPortions[sub.to];
    if (sub.ratio > 0 && o.qty) {
      const conv = Rel.toPackUnit(o.id, o.qty, o.unit);
      if (['g', 'ml'].includes(o.unit) && pk && ['g', 'ml'].includes(pk[1])) return { qty: o.qty * sub.ratio, unit: pk[1] };
      if (conv && pk && conv.unit === pk[1]) return { qty: conv.qty * sub.ratio, unit: pk[1] };
      if (portion) return { qty: portion[0] * serves * sub.ratio, unit: portion[1] };
      if (!pk || pk[1] === o.unit || ['cda', 'cdta', 'ud'].includes(o.unit)) return { qty: o.qty * sub.ratio, unit: o.unit };
    }
    if (portion) return { qty: portion[0] * serves, unit: portion[1] };
    return { qty: 0, unit: '' };
  }

  /* ---------- Estado de la ficha abierta ---------- */
  let ctx = null, timers = [];
  const clearTimers = () => { timers.forEach(clearInterval); timers = []; };
  const newOps = () => ({ subs: {}, removed: [], added: [], qtyEdit: {}, stepEdit: {}, removedSteps: [], extraSteps: [], diff: null });

  function fromRecipe(r) {
    return { name: r.name, serves: r.serves, prep: r.prep, cook: r.cook, rest: r.rest, diff: r.diff || 1, tools: [...r.tools], tech: [...r.tech],
      ings: r.ings.map(i => ({ id: i.id, qty: i.qty, unit: i.unit, opt: !!i.opt })), steps: r.steps.map(s => ({ txt: s.txt, min: s.min })) };
  }
  function fromVariant(v) {
    return { name: v.name, serves: v.serves, prep: v.prep, cook: v.cook, rest: v.rest, diff: v.diff || 1, tools: [...v.tools], tech: [...v.tech],
      ings: v.ings.map(i => ({ id: i.id, qty: i.qty, unit: i.unit, opt: i.opt })), steps: v.steps.map(s => ({ txt: s.txt, min: s.min })) };
  }
  const curDiff = () => ctx.ops.diff ?? ctx.orig.diff;

  function allSteps() {
    const o = ctx.orig, ops = ctx.ops;
    let steps = o.steps.map((s, i) => ({ ...s, key: 'o' + i, origMin: s.min }));
    Object.entries(ops.subs).forEach(([from, to]) => {
      const sub = Rel.subs(from).find(s => s.to === to);
      steps = steps.map(s => {
        const r = swapWords(s.txt, from, to);
        const min = r.hit && s.min && !NO_SCALE.test(s.txt) ? Math.max(1, Math.round(s.min * sub.time)) : s.min;
        return { ...s, txt: r.txt, min, adj: s.adj || r.hit };
      });
    });
    ops.extraSteps.forEach(x => steps.push({ key: x.k, txt: x.txt, min: x.min, origMin: 0, extra: true }));
    return steps.map(s => ({ ...(ops.stepEdit[s.key] ? { ...s, ...ops.stepEdit[s.key], edited: true } : s), gone: ops.removedSteps.includes(s.key) }));
  }

  function derive() {
    const o = ctx.orig, ops = ctx.ops;
    const ings = [];
    o.ings.forEach(i => {
      if (ops.removed.includes(i.id)) return;
      let e;
      const to = ops.subs[i.id];
      if (to) {
        const sub = Rel.subs(i.id).find(s => s.to === to);
        const q = subQty(i, sub, o.serves);
        e = { id: to, qty: q.qty, unit: q.unit, opt: i.opt, from: i.id, note: sub.note, fit: sub.fit };
      } else e = { ...i };
      if (ops.qtyEdit[e.id] != null) e.qty = ops.qtyEdit[e.id];
      ings.push(e);
    });
    ops.added.forEach(a => ings.push({ ...a, qty: ops.qtyEdit[a.id] ?? a.qty, added: true }));
    const all = allSteps();
    const steps = all.filter(s => !s.gone && s.txt.trim());
    const delta = all.reduce((n, s) => n + ((s.gone || !s.txt.trim()) ? 0 : s.min) - (s.origMin || 0), 0);
    return { ings, steps, cook: Math.max(0, o.cook + delta) };
  }

  const isDirty = () => {
    const ops = ctx.ops;
    return Object.keys(ops.subs).length > 0 || ops.removed.length > 0 || ops.added.length > 0 || Object.keys(ops.qtyEdit).length > 0
      || Object.keys(ops.stepEdit).length > 0 || ops.removedSteps.length > 0 || ops.extraSteps.length > 0
      || (ops.diff != null && ops.diff !== ctx.orig.diff) || (ctx.creation && ctx.name !== ctx.orig.name);
  };
  const scale = () => ctx.serves / ctx.orig.serves;
  /* Opcionales: estado visible. Los que chocan con tus restricciones arrancan desmarcados. */
  const isOn = id => ctx.on[id] !== false;

  function buildVariant() {
    const d = derive(), k = scale(), b = ctx.base;
    const prev = ctx.creation;
    return Store.sanitizeVariant({
      id: prev ? prev.id : '', kind: 'recipe', base: b ? b.id : (prev?.base || ''),
      name: ctx.name.trim() || (b ? b.name + ' (mi versión)' : 'Mi versión'),
      serves: ctx.serves, prep: ctx.orig.prep, cook: d.cook, rest: ctx.orig.rest, diff: curDiff(), tools: ctx.orig.tools, tech: ctx.orig.tech,
      ings: d.ings.map(i => ({ id: i.id, qty: i.qty * k, unit: i.unit, opt: i.opt, on: isOn(i.id) })),
      steps: d.steps.map(s => ({ txt: s.txt, min: s.min })),
      notes: prev?.notes || '', rating: prev?.rating || 0, created: prev?.created || Date.now(), updated: Date.now()
    });
  }

  function save() {
    const v = buildVariant(); if (!v) { S.toast('No se ha podido guardar: la receta necesita al menos un ingrediente y un paso'); return null; }
    let isNew = false;
    Store.set(s => {
      if (!v.id || !s.creations.some(c => c.id === v.id)) { v.id = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); isNew = true; }
      const i = s.creations.findIndex(c => c.id === v.id);
      if (i >= 0) s.creations[i] = v; else s.creations.push(v);
    });
    ctx.creation = clone(v); ctx.orig = fromVariant(v); ctx.ops = newOps(); ctx.name = v.name; ctx.edit = false; ctx.openSub = '';
    S.toast(isNew ? 'Guardada en Mis creaciones' : 'Cambios guardados');
    renderAll();
    S.Lab && S.Lab.refresh && S.Lab.refresh();
    return v;
  }

  function toList() {
    const d0 = derive(), dz = D.recipe({ ings: d0.ings }, ctx.on);
    if (!dz.apt && !confirm(`Esta receta no es apta para ti (${U.listY([...dz.allergyNames, ...dz.intolNames])}). ¿Añadir sus ingredientes a la lista igualmente?`)) return;
    if (isDirty() && !save()) return;
    const d = derive(), k = scale();
    const items = Store.toBuy({ ings: d.ings }, ctx.on).map(i => ({ id: i.id, qty: i.qty * k, unit: i.unit }));
    if (!items.length) { S.toast('Tienes todo lo necesario'); return; }
    const n = Store.addToList(items, ctx.name || ctx.orig.name);
    S.toast(`${n} ${n === 1 ? 'producto añadido' : 'productos añadidos'} a la lista`);
    renderActions();
  }

  /* ---------- Plantillas ---------- */
  const dlg = () => $('#recipeDialog');

  function headHTML() {
    const b = ctx.base, c = ctx.creation, dirty = isDirty();
    const src = c || b;
    const eyebrow = c
      ? `Tu versión${b ? ` · Basada en <button type="button" class="rv-link" data-r="base">${esc(b.name)}</button>` : ''}`
      : [...(b.cats || []).map(x => S.categories[x]), S.cuisineName(b), S.originDetail(b)].filter(Boolean).map(esc).join(' · ');
    return `<div class="emoji" aria-hidden="true">${src.emoji || b?.emoji || '🍽️'}</div>
      <div><span class="eyebrow" style="color:inherit">${eyebrow}</span>
        <h2 id="dlgTitle">${esc(c ? ctx.name : b.name)}</h2><p style="margin:0;max-width:52ch">${esc(src.desc || b?.desc || '')}</p></div>
      <button type="button" class="icon-btn sheet-close" data-r="close" aria-label="Cerrar">✕</button>
      ${dirty ? `<div class="rv-banner" role="status">
        <p><b>✎ ${c ? 'Cambios sin guardar' : 'Tu versión'}</b> ${c ? '' : '· Ya no es la receta oficial. Se guardará en Mis creaciones.'}</p>
        <div class="row"><label class="sr-only" for="rvName">Nombre de tu versión</label>
          <input id="rvName" class="input" maxlength="80" value="${esc(ctx.name)}" placeholder="Nombre de tu versión">
          <button type="button" class="btn small" data-r="save">${c ? 'Guardar cambios' : 'Guardar en Mis creaciones'}</button>
          <button type="button" class="btn small ghost" data-r="discard">Descartar cambios</button></div>
      </div>` : ''}`;
  }

  function diffHTML() {
    const n = curDiff(), changed = ctx.ops.diff != null && ctx.ops.diff !== ctx.orig.diff;
    if (!ctx.edit) return `<div class="${changed ? 'rv-changed' : ''}"><b>${dotsHTML(n)}</b><small>dificultad${changed ? ' · ajustada' : ''}</small></div>`;
    return `<div class="rv-diffbox${changed ? ' rv-changed' : ''}"><div class="rv-diffctl" role="group" aria-label="Dificultad">
        <button type="button" data-r="diff" data-d="-1" aria-label="Bajar dificultad" ${n <= 1 ? 'disabled' : ''}>−</button>
        ${dotsHTML(n)}
        <button type="button" data-r="diff" data-d="1" aria-label="Subir dificultad" ${n >= 3 ? 'disabled' : ''}>+</button>
      </div><small>dificultad${changed ? ' · ajustada' : ''}</small><span class="sr-only" aria-live="polite">Dificultad ${DIFF_NAME[n]}</span></div>`;
  }

  function timesHTML(d) {
    const o = ctx.orig, changed = d.cook !== o.cook;
    return `<div><b>${o.prep}</b><small>min prep.</small></div><div class="${changed ? 'rv-changed' : ''}"><b>${d.cook}</b><small>min cocción${changed ? ' · ajustado' : ''}</small></div>
      <div><b>${o.rest >= 60 ? Math.round(o.rest / 60) + ' h' : o.rest}</b><small>${o.rest >= 60 ? 'reposo' : 'min reposo'}</small></div>${diffHTML()}`;
  }

  /* Aviso personal: no apta, descartes, opcionales desmarcados y etiquetas que revisar */
  function dietHTML(d) {
    const dz = D.recipe({ ings: d.ings }, ctx.on);
    const fromOf = id => (d.ings.find(i => i.id === id) || {}).from || id;
    const fixes = list => list.map(z => {
      const orig = fromOf(z.id), safe = Rel.subs(orig).filter(s => !D.ing(s.to).block);
      const ing = d.ings.find(i => i.id === z.id);
      if (safe.length && !ing?.added) return `<button type="button" class="btn small soft" data-r="swap" data-id="${esc(orig)}">⇄ Sustituir ${esc(low(N(z.id)))}</button>`;
      return `<button type="button" class="btn small ghost" data-r="quitar" data-id="${esc(ing?.added ? z.id : orig)}" data-added="${ing?.added ? 1 : ''}">✕ Quitar ${esc(low(N(z.id)))}</button>`;
    }).join('');
    const out = [];
    const block = dz.ess.filter(z => z.level === 'allergy' || z.level === 'intol');
    if (block.length) {
      const worst = dz.status === 'allergy' ? 'dz-al' : 'dz-in';
      out.push(`<div class="dz-box ${worst}" role="alert"><p><b>${dz.status === 'allergy' ? '⛔' : '⚠'} No apta para ti.</b> ${block.map(z => `${esc(N(z.id))} (${esc(low(D.reason(z)))})`).join(' · ')}</p>
        <div class="row">${fixes(block)}</div><p class="dz-hint">Si la adaptas, se guardará como tu versión.</p></div>`);
    }
    const no = dz.ess.filter(z => z.level === 'dislike');
    if (no.length) out.push(`<div class="dz-box dz-no"><p><b>🚫 Lleva algo que no te gusta:</b> ${esc(U.listY(no.map(z => low(N(z.id)))))}.</p><div class="row">${fixes(no)}</div></div>`);
    if (dz.optOff.length) out.push(`<p class="dz-note">Hemos desmarcado ${esc(U.listY(dz.optOff.map(z => low(N(z.id)))))} (opcional) por tus restricciones.</p>`);
    if (dz.check.length) out.push(`<p class="dz-note dz-chk">🔎 Revisa la etiqueta de: ${dz.check.map(z => `${esc(N(z.id))} (${esc(low(D.reason(z)))})`).join(' · ')}.</p>`);
    return out.join('');
  }

  /* Alérgenos de la receta tal como está: esenciales + opcionales marcados */
  function algHTML(d) {
    const a = Rel.recipeAllergens({ ings: d.ings.map(i => ({ ...i, on: isOn(i.id) })) });
    const mine = new Set([...Store.get().diet.allergies, ...Store.get().diet.intolerances]);
    const al = k => `<span class="chip tag dz-alg${mine.has(k) ? ' dz-mine' : ''}">${mine.has(k) ? '⛔ ' : ''}${esc(S.allergens[k])}</span>`;
    const rows = [];
    rows.push(`<div class="dz-algrow"><span class="label">Contiene</span><div class="chips">${a.contains.length ? a.contains.map(al).join('') : '<span class="muted">Ningún alérgeno de declaración obligatoria</span>'}</div></div>`);
    if (a.may.length) rows.push(`<div class="dz-algrow"><span class="label">Puede contener</span><div class="chips">${a.may.map(al).join('')}</div></div>`);
    const lbl = [...a.compound, ...a.unknown].map(N);
    if (lbl.length) rows.push(`<p class="dz-note">Productos elaborados, revisa su etiqueta: ${esc(lbl.join(', '))}.</p>`);
    const ifA = Object.entries(a.ifAdded);
    if (ifA.length) rows.push(`<p class="dz-note">Si añades los opcionales desmarcados: ${ifA.map(([id, ks]) => `${esc(N(id))} → ${ks.length ? esc(ks.map(k => low(S.allergens[k])).join(', ')) : 'sin alérgenos'}`).join(' · ')}.</p>`);
    return `<h3 style="margin-top:1.6rem">Alérgenos</h3>${rows.join('')}`;
  }

  function ingsHTML(d) {
    const k = scale(), st = Store.get();
    return d.ings.map(i => {
      const have = i.id === 'sal' || !!st.pantry[i.id];
      const on = isOn(i.id), m = D.mark(i.id), z = D.ing(i.id);
      const origId = i.from || i.id, hasSubs = !i.added && Rel.subs(origId).length > 0;
      const qtyView = i.qty * k;
      const qty = ctx.edit
        ? `<label class="sr-only" for="q-${esc(i.id)}">Cantidad de ${esc(N(i.id))}${i.unit ? ' en ' + i.unit : ''}</label><span class="rv-qty"><input id="q-${esc(i.id)}" class="input" type="number" min="0" step="any" inputmode="decimal" data-r="qty" data-id="${esc(i.id)}" value="${qtyView ? +qtyView.toFixed(2) : ''}" placeholder="al gusto"><small>${esc(i.unit)}</small></span>`
        : `<span>${U.fmtQty(qtyView, i.unit)}</span>`;
      return `<li class="rv-ing${have ? '' : ' no'}${i.opt && !on ? ' off' : ''} ${m.cls}">
        <div class="rv-row">
          ${i.opt ? `<input type="checkbox" class="rv-check" data-r="on" data-id="${esc(i.id)}" ${on ? 'checked' : ''} aria-label="Usar ${esc(N(i.id))} (opcional)">` : ''}
          <span class="rv-name" title="${esc(m.title)}">${m.icon}${esc(N(i.id))}${have ? '' : '<span class="sr-only"> (no lo tienes)</span>'}${m.sr}${i.opt ? ' <span class="rv-tag">opcional</span>' : ''}${i.added ? ' <span class="rv-tag new">añadido</span>' : ''}</span>
          ${qty}
          ${hasSubs ? `<button type="button" class="rv-swap" data-r="swap" data-id="${esc(origId)}" aria-expanded="${ctx.openSub === origId}" aria-label="Sustituir ${esc(N(i.id))}" title="Sustituir">⇄</button>` : ''}
          ${ctx.edit ? `<button type="button" class="rv-swap rv-del" data-r="${i.added ? 'unadd' : 'remove'}" data-id="${esc(i.added ? i.id : origId)}" aria-label="Quitar ${esc(N(i.id))} de la receta" title="Quitar de la receta">✕</button>` : ''}
        </div>
        ${z.level && z.level !== 'check' && on ? `<p class="rv-subnote dz-why">${esc(D.reason(z))}</p>` : ''}
        ${i.from ? `<p class="rv-subnote">⇄ En lugar de ${esc(N(i.from).toLowerCase())}${i.note ? ' · ' + esc(i.note) : ''}</p>` : ''}
        ${ctx.openSub === origId ? subPanelHTML(origId, i) : ''}
      </li>`;
    }).join('') + removedHTML();
  }
  function removedHTML() {
    if (!ctx.ops.removed.length) return '';
    return `<li class="rv-removed"><span class="muted">Quitados:</span> ${ctx.ops.removed.map(id => `<button type="button" class="chip tag rv-restore" data-r="restore" data-id="${esc(id)}" aria-label="Recuperar ${esc(N(id))}">↺ ${esc(N(id))}</button>`).join(' ')}</li>`;
  }
  function subPanelHTML(origId, cur) {
    const inRecipe = new Set(derive().ings.map(x => x.id));
    const rank = s => { const z = D.ing(s.to); return z.block ? 2 : z.level === 'check' ? 1 : 0; };
    const opts = Rel.subs(origId).filter(s => s.to === cur.id || !inRecipe.has(s.to));
    const group = fit => opts.filter(s => s.fit === fit && s.to !== cur.id).sort((a, b) => rank(a) - rank(b));
    const opt = s => {
      const t = s.time === 1 ? '' : s.time < 1 ? ' · más rápido' : ' · más lento';
      const m = D.mark(s.to);
      return `<button type="button" class="rv-opt ${m.cls}" data-r="sub" data-id="${esc(origId)}" data-to="${esc(s.to)}">
        <b>${m.icon}${esc(N(s.to))}</b>${Store.has(s.to) ? '<i class="home" aria-hidden="true"></i><span class="sr-only"> (lo tienes)</span>' : '<span></span>'}<small>${m.title ? `<span class="dz-why">${esc(m.title)}.</span> ` : ''}${esc(s.note)}${t}</small></button>`;
    };
    const dir = group('directa'), adj = group('ajustes');
    return `<div class="rv-panel" role="group" aria-label="Alternativas a ${esc(N(origId))}">
      ${cur.from ? `<button type="button" class="btn small soft" data-r="revert" data-id="${esc(origId)}">↺ Volver a ${esc(N(origId).toLowerCase())}</button>` : ''}
      ${dir.length ? `<span class="label">Sustitución directa</span>${dir.map(opt).join('')}` : ''}
      ${adj.length ? `<span class="label">Con ajustes</span>${adj.map(opt).join('')}` : ''}
      ${!dir.length && !adj.length ? '<p class="muted" style="margin:0">No hay más alternativas.</p>' : ''}
      <p class="t-hint" style="margin:0">Cambiar un ingrediente crea tu propia versión de la receta.</p>
    </div>`;
  }
  function addBoxHTML() {
    if (!ctx.edit) return '';
    return `<div class="rv-add"><label class="sr-only" for="rvAdd">Añadir ingrediente</label>
      <input id="rvAdd" class="input" type="search" placeholder="＋ Añadir ingrediente…" value="${esc(ctx.addQ)}" autocomplete="off">
      <div class="chips" id="rvAddRes">${addResults()}</div></div>`;
  }
  function addResults() {
    const q = U.norm(ctx.addQ); if (!q) return '';
    const inRecipe = new Set(derive().ings.map(x => x.id));
    const rank = i => {
      const names = [i.name, ...(i.alias || [])].map(U.norm);
      if (names.some(n => n === q)) return 0;
      if (names.some(n => n.startsWith(q))) return 1;
      if (names.some(n => n.split(/\s+/).some(w => w.startsWith(q)))) return 2;
      return names.some(n => n.includes(q)) ? 3 : 9;
    };
    const list = [...Object.values(S.ing), ...Store.get().custom].filter(i => i.id !== 'sal' && !inRecipe.has(i.id))
      .map(i => ({ i, r: rank(i) })).filter(x => x.r < 9).sort((a, b) => a.r - b.r || a.i.name.localeCompare(b.i.name, 'es')).slice(0, 8).map(x => x.i);
    return list.length ? list.map(i => { const m = D.mark(i.id); return `<button type="button" class="chip ${m.cls}" data-r="add" data-id="${esc(i.id)}" title="${esc(m.title)}">＋ ${m.icon}${esc(i.name)}${m.sr}</button>`; }).join('') : '<span class="muted">Ningún ingrediente coincide.</span>';
  }

  function stepsHTML(d) {
    if (ctx.edit) {
      const gone = ctx.ops.removedSteps.length;
      return `<ol class="steps rv-steps-edit">${d.steps.map((s, n) => `<li data-k="${s.key}">
        <label class="sr-only" for="st-${s.key}">Paso ${n + 1}</label><textarea id="st-${s.key}" class="input t-area" rows="2" data-r="steptxt" data-k="${s.key}">${esc(s.txt)}</textarea>
        <div class="rv-stepctl">
          <span class="rv-min"><label for="sm-${s.key}">⏱</label><input id="sm-${s.key}" class="input" type="number" min="0" max="1440" step="1" data-r="stepmin" data-k="${s.key}" value="${s.min || ''}" placeholder="—"><small>min</small></span>
          <button type="button" class="rv-swap rv-del" data-r="delstep" data-k="${s.key}" aria-label="Quitar el paso ${n + 1}" title="Quitar paso" ${d.steps.length < 2 ? 'disabled' : ''}>✕</button>
        </div>
      </li>`).join('')}</ol>
      <div class="row" style="margin-top:.8rem">
        <button type="button" class="btn small soft" data-r="addstep">＋ Añadir paso</button>
        ${gone ? `<button type="button" class="btn small ghost" data-r="restoresteps">↺ Recuperar ${gone === 1 ? 'el paso quitado' : `los ${gone} pasos quitados`}</button>` : ''}
      </div>
      <p class="muted" style="font-size:.85rem;margin-top:.6rem">Pulsa ✕ para quitar un paso. El tiempo activa un temporizador.</p>`;
    }
    return `<ol class="steps">${d.steps.map((s, n) => `<li data-step="${n}"><span>${esc(s.txt)}</span>${s.adj ? '<span class="rv-adj" title="Ajustado por una sustitución">⇄ ajustado</span>' : ''}${s.min ? `<div class="timer" data-min="${s.min}"><button type="button" class="btn small soft" data-timer>⏱ ${U.mins(s.min)}</button></div>` : ''}</li>`).join('')}</ol>
      <p class="muted" style="font-size:.85rem;margin-top:1rem">Pulsa un paso para tacharlo. Los temporizadores avisan con sonido.</p>`;
  }

  function actionsHTML() {
    const st = Store.get(), d = derive(), c = ctx.creation;
    const n = Store.toBuy({ ings: d.ings }, ctx.on).length;
    const dirty = isDirty();
    const label = !n ? 'Tienes todo ✓' : dirty ? `🧺 Guardar y añadir ${n} a la lista` : `🧺 Añadir ${n} a la lista`;
    return `<button type="button" class="btn" data-r="list" ${n ? '' : 'disabled'}>${label}</button>
      ${c ? '' : `<button type="button" class="btn soft" data-act="fav" data-id="${ctx.base.id}" aria-pressed="${!!st.favs[ctx.base.id]}">${st.favs[ctx.base.id] ? '❤️ Favorita' : '🤍 Favorita'}</button>
      <button type="button" class="btn soft" data-r="done" aria-pressed="${!!st.done[ctx.base.id]}">${st.done[ctx.base.id] ? '✓ Hecha' : 'Marcar hecha'}</button>`}`;
  }

  function toolsHTML() {
    const st = Store.get();
    return ctx.orig.tools.map(t => `<span class="chip tag ${st.tools[t] ? '' : 'missing'}">${st.tools[t] ? '✓' : '✕'} ${esc(S.tool[t])}</span>`).join('');
  }

  /* ---------- Repintado por partes (los temporizadores sobreviven) ---------- */
  function renderHead() { const h = $('[data-rv=head]', dlg()); if (h) h.innerHTML = headHTML(); }
  function renderIngs() {
    const d = derive(), box = dlg();
    const times = $('[data-rv=times]', box);
    times.innerHTML = timesHTML(d); times.classList.toggle('editing', ctx.edit);
    $('[data-rv=diet]', box).innerHTML = dietHTML(d);
    $('[data-rv=serves]', box).textContent = `${ctx.serves} rac.`;
    $('[data-rv=ings]', box).innerHTML = ingsHTML(d);
    $('[data-rv=add]', box).innerHTML = addBoxHTML();
    $('[data-rv=alg]', box).innerHTML = algHTML(d);
    $('[data-rv=tools]', box).innerHTML = toolsHTML();
    const eb = $('[data-r=edit]', box); eb.setAttribute('aria-pressed', ctx.edit); eb.textContent = ctx.edit ? 'Listo' : '✎ Editar';
  }
  function renderSteps() { clearTimers(); $('[data-rv=steps]', dlg()).innerHTML = stepsHTML(derive()); }
  function renderActions() { $('[data-rv=actions]', dlg()).innerHTML = actionsHTML(); }
  function changed(steps = true) {
    const was = ctx.wasDirty, now = isDirty();
    renderIngs(); if (steps) renderSteps(); renderActions();
    if (was !== now || ctx.creation) renderHead();
    if (!was && now && !ctx.creation) S.toast('Ahora es tu versión: guárdala para conservarla');
    ctx.wasDirty = now;
  }
  function renderAll() {
    const box = dlg(), b = ctx.base;
    const hue = ctx.creation?.hue ?? b?.hue ?? 30;
    box.innerHTML = `<div class="sheet-inner">
      <header class="sheet-head" style="--h:${hue}" data-rv="head"></header>
      <div class="sheet-body">
        <div>
          <div class="times" data-rv="times"></div>
          <div data-rv="diet"></div>
          <div class="row" style="justify-content:space-between;margin-bottom:.6rem"><h3 style="margin:0">Ingredientes</h3>
            <div class="row" style="gap:.4rem">
              <button type="button" class="btn small soft" data-r="edit" aria-pressed="false">✎ Editar</button>
              <div class="stepper" role="group" aria-label="Raciones"><button type="button" data-r="serves" data-d="-1" aria-label="Menos raciones">−</button><output aria-live="polite" data-rv="serves"></output><button type="button" data-r="serves" data-d="1" aria-label="Más raciones">+</button></div>
            </div></div>
          <ul class="ing-list rv-list" data-rv="ings"></ul>
          <div data-rv="add"></div>
          <p class="muted rv-legend">⇄ = admite sustitución · Los opcionales no cuentan para «Puedes hacerla ya»; si los desmarcas, no se añaden a la lista. En «✎ Editar» puedes quitar cualquier ingrediente o paso.</p>
          <div data-rv="alg" class="dz-alg-block"></div>
          <h3 style="margin-top:1.6rem">Utensilios</h3>
          <div class="chips" data-rv="tools"></div>
          ${ctx.orig.tech.length ? `<h3 style="margin-top:1.6rem">Técnicas</h3><div class="chips">${ctx.orig.tech.map(t => `<a class="chip" href="#/tecnicas/${t}" data-r="leave">${S.tech[t].icon} ${esc(S.tech[t].name)}</a>`).join('')}</div>` : ''}
          <div class="row" style="margin-top:1.8rem" data-rv="actions"></div>
        </div>
        <div><h3>Paso a paso</h3><div data-rv="steps"></div></div>
      </div></div>`;
    renderHead(); renderIngs(); renderSteps(); renderActions();
    ctx.wasDirty = isDirty();
  }

  const confirmLeave = () => !isDirty() || confirm('Tienes cambios sin guardar en tu versión. ¿Salir y descartarlos?');
  function close() { if (confirmLeave()) { ctx.forceClose = true; dlg().close(); } }
  function focusStep(n) { const all = $$('[data-r=steptxt]', dlg()); const t = all[Math.min(n, all.length - 1)]; t && t.focus(); }
  /* Quitar desde el aviso: entra en edición si hace falta */
  function removeIng(id, added) {
    if (added) { ctx.ops.added = ctx.ops.added.filter(x => x.id !== id); delete ctx.ops.qtyEdit[id]; }
    else {
      if (!ctx.ops.removed.includes(id)) ctx.ops.removed.push(id);
      const to = ctx.ops.subs[id]; delete ctx.ops.subs[id]; if (to) delete ctx.ops.qtyEdit[to];
      if (ctx.openSub === id) ctx.openSub = '';
    }
    changed();
  }

  /* ---------- Eventos ---------- */
  function onClick(e) {
    const box = dlg();
    if (e.target === box) { close(); return; }
    const b = e.target.closest('[data-r]');
    if (b && box.contains(b)) {
      const a = b.dataset.r, id = b.dataset.id;
      if (a === 'close') return close();
      if (a === 'leave') { if (!confirmLeave()) { e.preventDefault(); return; } ctx.forceClose = true; box.close(); return; }
      if (a === 'base') { if (!confirmLeave()) return; open(ctx.base.id); return; }
      if (a === 'serves') { ctx.serves = Math.min(20, Math.max(1, ctx.serves + +b.dataset.d)); renderIngs(); renderActions(); return; }
      if (a === 'edit') { ctx.edit = !ctx.edit; ctx.addQ = ''; renderIngs(); renderSteps(); return; }
      if (a === 'diff') {
        const n = Math.min(3, Math.max(1, curDiff() + +b.dataset.d));
        ctx.ops.diff = n === ctx.orig.diff ? null : n;
        changed(false);
        const nb = $(`[data-r=diff][data-d="${b.dataset.d}"]`, box);
        (nb && !nb.disabled ? nb : $('[data-r=diff]:not([disabled])', box))?.focus();
        return;
      }
      if (a === 'swap') {
        ctx.openSub = ctx.openSub === id ? '' : id; renderIngs();
        const p = $('.rv-panel', box); if (p) { p.scrollIntoView({ block: 'nearest' }); const f = $('.rv-opt', p); f && f.focus({ preventScroll: true }); }
        return;
      }
      if (a === 'sub') {
        const z = D.ing(b.dataset.to);
        if ((z.level === 'allergy' || z.level === 'intol') && !confirm(`${N(b.dataset.to)} — ${D.reason(z)}. ¿Usarlo igualmente?`)) return;
        ctx.ops.subs[id] = b.dataset.to; delete ctx.ops.qtyEdit[b.dataset.to]; ctx.openSub = ''; changed(); return;
      }
      if (a === 'revert') { const to = ctx.ops.subs[id]; delete ctx.ops.subs[id]; delete ctx.ops.qtyEdit[to]; ctx.openSub = ''; changed(); return; }
      if (a === 'remove') return removeIng(id, false);
      if (a === 'quitar') return removeIng(id, !!b.dataset.added);
      if (a === 'restore') { ctx.ops.removed = ctx.ops.removed.filter(x => x !== id); changed(); return; }
      if (a === 'unadd') { ctx.ops.added = ctx.ops.added.filter(x => x.id !== id); delete ctx.ops.qtyEdit[id]; changed(false); return; }
      if (a === 'add') {
        const z = D.ing(id);
        if ((z.level === 'allergy' || z.level === 'intol') && !confirm(`${N(id)} — ${D.reason(z)}. ¿Añadirlo igualmente?`)) return;
        const p = S.labPortions[id];
        ctx.ops.added.push({ id, qty: p ? p[0] * ctx.orig.serves : 0, unit: p ? p[1] : '', opt: false });
        ctx.addQ = ''; changed(false); const f = $('#rvAdd', box); f && f.focus(); return;
      }
      if (a === 'addstep') {
        ctx.seq = (ctx.seq || 0) + 1;
        ctx.ops.extraSteps.push({ k: 'x' + ctx.seq, txt: 'Nuevo paso', min: 0 });
        changed();
        const all = $$('[data-r=steptxt]', box); all.length && all[all.length - 1].select();
        return;
      }
      if (a === 'delstep') {
        const k = b.dataset.k, pos = derive().steps.findIndex(s => s.key === k);
        if (derive().steps.length < 2) return;
        if (k[0] === 'x') ctx.ops.extraSteps = ctx.ops.extraSteps.filter(x => x.k !== k);
        else if (!ctx.ops.removedSteps.includes(k)) ctx.ops.removedSteps.push(k);
        delete ctx.ops.stepEdit[k];
        changed(); focusStep(pos); S.toast('Paso quitado');
        return;
      }
      if (a === 'restoresteps') { ctx.ops.removedSteps = []; changed(); return; }
      if (a === 'save') return save();
      if (a === 'discard') { if (!confirm('¿Descartar los cambios?')) return; ctx.ops = newOps(); ctx.name = ctx.orig.name; ctx.edit = false; ctx.openSub = ''; renderAll(); return; }
      if (a === 'list') return toList();
      if (a === 'done') { Store.set(s => { s.done[ctx.base.id] = !s.done[ctx.base.id]; }); return; }
    }
    const tb = e.target.closest('[data-timer]');
    if (tb) {
      const tbox = tb.parentElement;
      if (tbox._iv) { clearInterval(tbox._iv); tbox._iv = null; tbox.className = 'timer'; tb.textContent = '⏱ ' + U.mins(+tbox.dataset.min); return; }
      let left = +tbox.dataset.min * 60; tbox.className = 'timer running';
      const tick = () => {
        const m = Math.floor(left / 60), s = left % 60; tb.textContent = `⏸ ${m}:${String(s).padStart(2, '0')}`;
        if (left-- <= 0) { clearInterval(tbox._iv); tbox._iv = null; tbox.className = 'timer ring'; tb.textContent = '¡Listo! ✓'; S.Fx.beep(); S.toast(`Temporizador terminado: ${ctx.name}`); }
      };
      tick(); tbox._iv = setInterval(tick, 1000); timers.push(tbox._iv);
      return;
    }
    const li = e.target.closest('.steps li[data-step]');
    if (li && !e.target.closest('.timer')) li.classList.toggle('done');
  }
  function onChange(e) {
    const t = e.target, r = t.dataset.r;
    if (r === 'on') {
      const z = D.ing(t.dataset.id);
      if (t.checked && (z.level === 'allergy' || z.level === 'intol') && !confirm(`${N(t.dataset.id)} — ${D.reason(z)}. ¿Usarlo igualmente?`)) { t.checked = false; return; }
      ctx.on[t.dataset.id] = t.checked;
      if (ctx.creation) Store.set(s => { const c = s.creations.find(x => x.id === ctx.creation.id); const i = c && c.ings.find(x => x.id === t.dataset.id); if (i) i.on = t.checked; }, true);
      renderIngs(); renderActions(); return;
    }
    if (r === 'qty') {
      const v = parseFloat(String(t.value).replace(',', '.'));
      const val = Number.isFinite(v) && v >= 0 ? Math.min(v, 100000) : 0;
      ctx.ops.qtyEdit[t.dataset.id] = val / scale();
      changed(false); return;
    }
    if (r === 'steptxt' || r === 'stepmin') {
      const k = t.dataset.k, cur = allSteps().find(s => s.key === k);
      if (!cur) return;
      const txt = r === 'steptxt' ? t.value.slice(0, 600) : cur.txt;
      if (!txt.trim()) { t.value = cur.txt; const del = $(`[data-r=delstep][data-k="${k}"]`, dlg()); del && del.click(); return; }
      const next = { txt, min: r === 'stepmin' ? Math.max(0, Math.min(1440, Math.round(+t.value || 0))) : cur.min };
      if (k[0] === 'x') { const x = ctx.ops.extraSteps.find(s => s.k === k); if (x) Object.assign(x, next); }
      else ctx.ops.stepEdit[k] = next;
      changed(r === 'stepmin');
    }
  }
  function onInput(e) {
    const t = e.target;
    if (t.id === 'rvName') { ctx.name = t.value.slice(0, 80); return; }
    if (t.id === 'rvAdd') { ctx.addQ = t.value; $('#rvAddRes', dlg()).innerHTML = addResults(); }
  }
  function onKey(e) {
    if (e.key === 'Enter' && e.target.id === 'rvAdd') { e.preventDefault(); const f = $('#rvAddRes [data-r=add]', dlg()); f && f.click(); }
  }

  /* ---------- API ---------- */
  function open(src) {
    const box = dlg();
    const creation = typeof src === 'object' ? src : null;
    const base = creation ? S.recipe[creation.base] || null : S.recipe[src];
    if (!creation && !base) return;
    clearTimers();
    ctx = {
      base, creation: creation ? clone(creation) : null,
      orig: creation ? fromVariant(creation) : fromRecipe(base),
      ops: newOps(), serves: creation ? creation.serves : base.serves, seq: 0,
      name: creation ? creation.name : base.name + ' (mi versión)', on: {}, edit: false, openSub: '', addQ: ''
    };
    if (!creation) ctx.orig.name = ctx.name;
    if (creation) creation.ings.forEach(i => { if (i.opt && i.on === false) ctx.on[i.id] = false; });
    // Opcionales que chocan con tus restricciones: desmarcados al abrir
    ctx.orig.ings.forEach(i => { if (i.opt && D.ing(i.id).block) ctx.on[i.id] = false; });
    renderAll();
    if (!box._rvBound) {
      box.addEventListener('click', e => { if (ctx) onClick(e); });
      box.addEventListener('change', e => { if (ctx) onChange(e); });
      box.addEventListener('input', e => { if (ctx) onInput(e); });
      box.addEventListener('keydown', e => { if (ctx) onKey(e); });
      box.addEventListener('cancel', e => { if (ctx && !confirmLeave()) e.preventDefault(); else if (ctx) ctx.forceClose = true; });
      box.addEventListener('close', () => { clearTimers(); box._sync = null; document.body.classList.remove('locked'); });
      box._rvBound = true;
    }
    box.onclick = null; box.onclose = null;
    box._sync = () => { if (ctx) { renderIngs(); renderActions(); } };
    box.setAttribute('aria-labelledby', 'dlgTitle');
    if (!box.open) box.showModal();
    $('.sheet-inner', box).scrollTop = 0;
    document.body.classList.add('locked');
  }

  S.RecipeSheet = { open, _swapWords: swapWords, _subQty: subQty };
  S.Views.openRecipe = id => open(id);
})();
