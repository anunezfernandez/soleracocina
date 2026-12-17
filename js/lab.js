/* ==========================================================
   Solera · Taller creativo (laboratorio) y Mis creaciones

   Cuatro etapas inspiradas en el método de trabajo de elBulli:
     1. Producto · 2. Asociar · 3. Técnica y concepto · 4. Ficha
   Todo son recomendaciones: cualquier ingrediente puede ir en cualquier
   hueco y en el número que se quiera.

   Restricciones: el taller nunca PROPONE ingredientes con alergia,
   intolerancia o descarte (sugerencias, atajos, conceptos, «Sorpréndeme»).
   Si los añades tú a mano, se marcan y, en alergias e intolerancias,
   se pide confirmación.

   Mis creaciones: kind 'lab' (taller) y kind 'recipe' (versiones de recetas).
   ========================================================== */
(function () {
  const S = window.SOLERA, U = S.U, { $, $$, esc } = U, Store = S.Store, Rel = S.Rel, D = S.Diet;
  const SLOTS = S.labSlots, SLOT = Object.fromEntries(SLOTS.map(s => [s.id, s]));
  const CONCEPT = Object.fromEntries(S.labConcepts.map(c => [c.id, c]));
  const MAIN_SLOTS = ['proteina', 'base', 'verdura'];

  const L = { stage: 1, q: '', addSlot: '', addQ: '', only: false, offsets: {}, editSteps: false, mounted: false };
  let root = null, taller = null, creationsBox = null;

  const draft = () => Store.get().lab.draft;
  const items = (d, slot) => (d ? d.items.filter(i => !slot || i.slot === slot).map(i => i.id) : []);
  const has = id => Store.has(id);
  const N = id => Store.ingName(id);
  const short = id => S.labShort[id] || N(id).toLowerCase();
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  const low = s => s ? s[0].toLowerCase() + s.slice(1) : s;
  const listY = U.listY;
  const pick = (arr, seed = 0) => arr.length ? arr[Math.abs(seed) % arr.length] : null;
  const custom = id => Store.get().custom.find(c => c.id === id);
  const blocked = id => D.ing(id).block;

  function slotOf(id) {
    const i = S.ing[id];
    if (!i) {
      const fam = custom(id)?.fam;
      return { carnes: 'proteina', mar: 'proteina', legumbres: 'proteina', hidratos: 'base', verduras: 'verdura', frutas: 'verdura',
        umami: 'salsa', especias: 'aroma', aromaticos: 'aroma', hierbas: 'toque' }[fam] || 'verdura';
    }
    for (const r of i.roles) if (SLOT[r]) return r;
    return i.roles.includes('dulce') ? 'toque' : 'aroma';
  }

  function update(mutator, rerender = true) {
    Store.set(s => { if (s.lab.draft) { mutator(s.lab.draft); s.lab.draft.updated = Date.now(); } }, true);
    if (rerender) render();
  }
  function newDraft(firstId) {
    Store.set(s => {
      s.lab.draft = { id: '', kind: 'lab', items: firstId ? [{ id: firstId, slot: slotOf(firstId) }] : [], tech: {}, name: '', nameAuto: true,
        concept: 'clasico', cdata: {}, serves: 2, steps: null, notes: '', rating: 0, created: Date.now(), updated: Date.now() };
    }, true);
    L.offsets = {}; L.addSlot = ''; L.editSteps = false;
  }
  /* Confirmación al añadir a mano algo con alergia o intolerancia */
  function okToAdd(id) {
    const z = D.ing(id);
    if (z.level === 'allergy' || z.level === 'intol') return confirm(`${N(id)} — ${D.reason(z)}. ¿Añadirlo igualmente?`);
    if (z.level === 'dislike') S.toast(`${N(id)} está en «No me gusta»`);
    return true;
  }
  function addItem(id, slot) {
    const d = draft(); if (!d || !Store.knownIng(id)) return;
    if (d.items.some(i => i.id === id)) { S.toast(`${N(id)} ya está en el plato`); return; }
    if (!okToAdd(id)) return;
    update(x => { x.items.push({ id, slot: slot || slotOf(id) }); });
  }
  function removeItem(id) {
    update(x => { x.items = x.items.filter(i => i.id !== id); delete x.tech[id]; });
    if (!draft().items.length) { Store.set(s => { s.lab.draft = null; }, true); L.stage = 1; render(); }
  }

  /* ---------- Propuestas por afinidad ---------- */
  function score(id, inDish) {
    let s = 0;
    inDish.forEach(x => { const a = Rel.affinity(id, x); s += a === 2 ? 3 : a === 1 ? 1 : a === -1 ? -2 : 0; });
    if (has(id)) s += .8;
    if (S.ing[id]?.star) s += .2;
    if (D.ing(id).level === 'check') s -= .5;
    return s;
  }
  function suggestions(slotId, n = 4) {
    const d = draft(), inDish = items(d), slot = SLOT[slotId];
    let pool = Object.values(S.ing).filter(i => i.id !== 'sal' && !inDish.includes(i.id) && i.roles.some(r => slot.roles.includes(r)) && !blocked(i.id));
    if (L.only) pool = pool.filter(i => has(i.id));
    const scored = pool.map(i => ({ id: i.id, s: score(i.id, inDish) })).filter(x => x.s >= 0)
      .sort((a, b) => b.s - a.s || N(a.id).localeCompare(N(b.id), 'es'));
    if (!scored.length) return [];
    const off = (L.offsets[slotId] || 0) * n % scored.length;
    const out = [];
    for (let k = 0; k < Math.min(n, scored.length); k++) out.push(scored[(off + k) % scored.length].id);
    return out;
  }
  function contrasts(d) {
    const ids = items(d), out = [];
    ids.forEach((a, i) => ids.slice(i + 1).forEach(b => { if (Rel.affinity(a, b) === -1) out.push([a, b]); }));
    return out;
  }

  /* ---------- Técnicas ---------- */
  const prepOf = id => S.labPrepById[id] || S.labPrep[S.ing[id]?.group] || { tech: '', min: 0, note: '' };
  const techOf = (d, id) => (id in d.tech ? d.tech[id] : prepOf(id).tech);
  function minOf(d, id) {
    const p = prepOf(id), t = techOf(d, id);
    return t === p.tech ? p.min : (S.labTechMin[t] || p.min || 0);
  }

  /* ---------- Conceptos creativos ---------- */
  function proposal(d) {
    const c = d.concept, seed = d.cdata.seed || 0, ids = items(d);
    const mains = MAIN_SLOTS.flatMap(s => items(d, s));
    if (c === 'clasico') return { text: CONCEPT.clasico.desc, actions: [] };
    if (c === 'asociacion') {
      const full = sl => (sl === 'proteina' || sl === 'base') && items(d, sl).length >= SLOT[sl].rec[1];
      const cands = Object.values(S.ing).filter(i => !ids.includes(i.id) && i.id !== 'sal' && !blocked(i.id) && i.roles.some(r => SLOT[r]) && !i.roles.every(r => r === 'dulce' || r === 'basico') && !full(slotOf(i.id)))
        .map(i => { const links = ids.filter(x => Rel.affinity(i.id, x) === 2); return { id: i.id, links, s: links.length * 3 + score(i.id, ids) }; })
        .filter(x => x.links.length >= (ids.length > 1 ? 2 : 1)).sort((a, b) => b.s - a.s).slice(0, 6);
      const x = pick(cands, seed);
      if (!x) return { text: 'No hay ningún ingrediente que conecte con varios de los tuyos. Prueba a añadir otro producto.', actions: [] };
      return { text: `${N(x.id)} combina con ${listY(x.links.map(short))}. Puede servir de puente entre ellos.`, actions: [{ l: `＋ Añadir ${short(x.id)}`, act: 'add', id: x.id }] };
    }
    if (c === 'tecnica') {
      const main = mains[0];
      if (!main) return { text: 'Añade una proteína, una base o una verdura para cambiar su técnica.', actions: [] };
      const cur = techOf(d, main);
      const alts = ['asar', 'confitar', 'marinar', 'glasear', 'freir', 'maillard'].filter(t => t !== cur);
      const t = pick(alts, seed), tech = S.tech[t];
      return { text: `En lugar de ${cur ? '«' + S.tech[cur].name + '»' : 'prepararlo como siempre'}, prueba ${short(main)} con «${tech.name}». ${tech.keys[0]}`, actions: [{ l: `Aplicar «${tech.name}»`, act: 'tech', id: main, tech: t }] };
    }
    if (c === 'textura') {
      const target = pick(mains.length ? mains : ids, seed);
      return { text: `Sirve ${short(target)} en dos texturas: una parte en crema (triturada con un poco de aceite o caldo) y otra crujiente (en la airfryer o a fuego fuerte). Se añade como paso en la ficha.`, actions: [], target };
    }
    if (c === 'dulcesalado') {
      const sweetFam = ['dulces', 'frutas'];
      const pool = [...new Set([...ids.flatMap(x => (S.ing[x]?.contrast || []).filter(y => sweetFam.includes(S.ing[y]?.fam))), 'miel', 'naranja', 'canela', 'fresa'])].filter(x => !ids.includes(x) && S.ing[x] && !blocked(x));
      const x = pick(pool, seed);
      if (!x) return { text: 'No hay un contrapunto dulce compatible con tus restricciones.', actions: [] };
      return { text: `${N(x)} como contrapunto dulce: añádelo en poca cantidad al final y prueba antes de poner más. Debe sorprender sin tapar el plato.`, actions: [{ l: `＋ Añadir ${short(x)}`, act: 'add', id: x, slot: 'toque' }] };
    }
    if (c === 'adaptacion') {
      const [where, kit0] = pick(Object.entries(S.labKits), seed);
      const kit = kit0.filter(x => S.ing[x] && !blocked(x)), skip = kit0.filter(x => S.ing[x] && blocked(x));
      const add = kit.filter(x => !ids.includes(x));
      return { text: `Lleva el plato a ${where}: ${listY(kit.map(short))}.${skip.length ? ` Sin ${listY(skip.map(short))}, por tus restricciones.` : ''}${add.length ? '' : ' Ya tienes todos sus aromas.'}`, actions: add.length ? [{ l: `Aplicar cocina de ${where}`, act: 'kit', ids: add }] : [] };
    }
    if (c === 'deconstruccion') {
      return { text: `Prepara cada componente por separado y sírvelos juntos pero sin mezclar: ${listY(ids.filter(x => x !== 'sal').map(short))}. Cada bocado debe poder reunirlos todos. Se refleja en el montaje de la ficha.`, actions: [] };
    }
    if (c === 'minimalismo') {
      if (ids.length <= 4) return { text: `Tu plato ya es sencillo: tiene ${ids.length} ${ids.length === 1 ? 'ingrediente' : 'ingredientes'}.`, actions: [] };
      const fixed = [items(d, 'proteina')[0], items(d, 'base')[0]].filter(Boolean);
      const ranked = ids.filter(x => !fixed.includes(x)).map(x => ({ id: x, s: ids.reduce((n, y) => n + Math.max(0, Rel.affinity(x, y)), 0) - (blocked(x) ? 10 : 0) })).sort((a, b) => b.s - a.s);
      const keep = [...fixed, ...ranked.slice(0, Math.max(0, 4 - fixed.length)).map(x => x.id)];
      const drop = ids.filter(x => !keep.includes(x));
      return { text: `Quédate con ${listY(keep.map(short))}. Retira ${listY(drop.map(short))} y deja que lo esencial tenga protagonismo.`, actions: [{ l: `Retirar ${drop.length}`, act: 'drop', ids: drop }] };
    }
    return { text: '', actions: [] };
  }

  /* ---------- Nombre automático ---------- */
  function autoName(d) {
    const P = items(d, 'proteina'), B = items(d, 'base'), V = items(d, 'verdura'), Sa = items(d, 'salsa');
    const main = P[0] || B[0] || V[0] || d.items[0]?.id;
    if (!main) return 'Plato sin nombre';
    const withMain = [main, ...[...P.slice(1), ...V].filter(x => x !== main).slice(0, 1)];
    let name = cap(listY(withMain.map(short)));
    const sauce = Sa.filter(x => x !== main);
    if (sauce.length === 1) name += ' ' + (S.labSauceWord[sauce[0]] || 'con ' + short(sauce[0]));
    else if (sauce.length > 1) name += ' en salsa de ' + listY(sauce.slice(0, 2).map(short));
    if (B[0] && B[0] !== main) name += ' con ' + short(B[0]);
    if (d.concept === 'deconstruccion') name += ', deconstruido';
    return name;
  }
  const dishName = d => (d.nameAuto || !d.name ? autoName(d) : d.name);

  /* ---------- Cantidades ---------- */
  function portion(id, slot) {
    if (S.labPortions[id]) return S.labPortions[id];
    const i = S.ing[id];
    if (!i || !S.labPortionByRole[slot]) return [0, ''];
    const [q, u] = S.labPortionByRole[slot];
    if (i.pack && i.pack[1] === u) return [q, u];
    if (i.pack && i.pack[1] === 'ud') return [0.5, 'ud'];
    return [0, ''];
  }
  function ingredientRows(d) {
    const rows = d.items.map(it => { const [q, u] = portion(it.id, it.slot); return { id: it.id, slot: it.slot, qty: q * d.serves, unit: u }; });
    ['aceite', 'sal'].forEach(b => { if (!rows.some(r => r.id === b)) rows.push({ id: b, slot: 'basico', qty: 0, unit: '' }); });
    return rows;
  }
  const missingRows = d => ingredientRows(d).filter(r => r.id !== 'sal' && !has(r.id));

  /* ---------- Pasos orientativos ---------- */
  function generateSteps(d) {
    const P = items(d, 'proteina'), B = items(d, 'base'), V = items(d, 'verdura'), Sa = items(d, 'salsa'), A = items(d, 'aroma'), T = items(d, 'toque');
    const g = id => S.ing[id]?.group || '';
    const steps = [];
    const step = (label, txt, min) => steps.push(`${label} · ${txt}${min ? ` (${U.mins(min)})` : ''}.`);
    const prepLine = (id, extra = '') => {
      const t = techOf(d, id), p = prepOf(id);
      if (t) return S.labTechStep[t] + (t === p.tech && p.note ? `, ${p.note}` : '') + extra;
      return (p.note || 'Prepara en crudo, cortado al gusto').replace(/\.$/, '') + extra;
    };
    const toCut = [...P, ...V].filter(x => !['conserva_pescado', 'legumbre', 'huevo', 'hoja'].includes(g(x)));
    const toChop = A.filter(x => g(x) === 'aromatico');
    if (toCut.length || toChop.length) step('Preparación', [toCut.length ? `Corta ${listY(toCut.map(short))}` : '', toChop.length ? `pica ${listY(toChop.map(short))}` : ''].filter(Boolean).join(' y ').replace(/^p/, m => toCut.length ? m : 'P'), 0);
    const lateBase = B.filter(x => g(x) === 'pan' || x === 'cuscus');
    B.filter(x => !lateBase.includes(x)).forEach(x => step(cap(short(x)), prepLine(x), minOf(d, x)));
    const lateP = P.filter(x => ['huevo', 'legumbre', 'conserva_pescado'].includes(g(x)));
    P.filter(x => !lateP.includes(x)).forEach(x => step(cap(short(x)), prepLine(x, '. Reserva'), minOf(d, x)));
    V.filter(x => g(x) !== 'hoja' && g(x) !== 'fruta').forEach(x => step(cap(short(x)), prepLine(x), minOf(d, x)));
    const aromas = A.filter(x => g(x) === 'aromatico'), spices = [...A, ...Sa].filter(x => g(x) === 'especia');
    const tomato = Sa.filter(x => g(x) === 'salsa_tomate'), cream = Sa.filter(x => g(x) === 'lacteo_graso'), broth = Sa.filter(x => g(x) === 'caldo');
    const glaze = Sa.filter(x => ['salsa_asiatica', 'endulzante', 'condimento'].includes(g(x)));
    const cold = Sa.filter(x => ['lacteo_fermentado', 'pasta_semillas'].includes(g(x)) || g(x) === 'fruto_seco');
    const hot = aromas.length || tomato.length || cream.length || broth.length || spices.length;
    if (hot) {
      const parts = [];
      if (aromas.length) parts.push(`sofríe ${listY(aromas.map(short))} en la misma sartén`);
      if (spices.length) parts.push(`añade ${listY(spices.map(short))} y tuesta 30 segundos`);
      if (tomato.length) parts.push(`incorpora ${listY(tomato.map(short))} y cocina hasta que espese`);
      if (cream.length) parts.push(`añade ${listY(cream.map(short))} y deja reducir`);
      if (broth.length) parts.push(`vierte ${listY(broth.map(short))} y cuece`);
      step('Salsa', cap(parts.join('; ')), (aromas.length ? 6 : 0) + (tomato.length ? 8 : 0) + (cream.length ? 4 : 0) + (broth.length ? 5 : 0) + (spices.length && !aromas.length ? 1 : 0));
    }
    if (glaze.length) step(hot ? 'Glaseado' : 'Salsa', `Mezcla ${listY(glaze.map(short))}; añádelo al final y reduce hasta que quede brillante`, 3);
    if (cold.length) step('Salsa fría', `Mezcla ${listY(cold.map(short))} con una pizca de sal; sírvela fría o añádela fuera del fuego para que no se corte`, 0);
    if (!hot && !glaze.length && !cold.length && A.length) step('Aceite aromático', `Calienta aceite con ${listY(A.map(short))} a fuego bajo y úsalo para aliñar`, 4);
    V.filter(x => g(x) === 'hoja').forEach(x => step(cap(short(x)), prepLine(x), 1));
    lateP.forEach(x => step(cap(short(x)), prepLine(x), minOf(d, x)));
    if (P.length && (tomato.length || cream.length || broth.length) && P.some(x => !lateP.includes(x))) step('Unir', `Devuelve ${listY(P.filter(x => !lateP.includes(x)).map(short))} a la salsa y cocina todo junto`, 4);
    lateBase.forEach(x => step(cap(short(x)), prepLine(x), minOf(d, x)));
    if (d.concept === 'textura') {
      const t = proposal(d).target;
      if (t) step('Dos texturas', `Tritura una parte de ${short(t)} con un poco de aceite o caldo hasta hacer una crema; dora la otra hasta que cruja`, 6);
    }
    const crudo = V.filter(x => g(x) === 'fruta');
    if (d.concept === 'deconstruccion') {
      step('Montaje', `Sirve cada componente por separado en el plato, sin mezclar: ${listY(d.items.map(i => short(i.id)))}`, 0);
    } else {
      const parts = [];
      if (B.length) parts.push(`pon ${listY(B.map(short))} de base`);
      const top = [...P, ...V].filter(x => !crudo.includes(x));
      if (top.length) parts.push(`coloca encima ${listY(top.map(short))}`);
      if (Sa.length) parts.push('napa con la salsa');
      const fin = [...crudo, ...T];
      if (fin.length) parts.push(`termina con ${listY(fin.map(short))}`);
      if (parts.length) step('Montaje', cap(parts.join(', ')), 0);
    }
    return steps;
  }

  function searchIngs(q, exclude = [], max = 10) {
    const st = Store.get();
    const rank = i => {
      const names = [i.name, ...(i.alias || [])].map(U.norm);
      if (names.some(n => n === q)) return 0;
      if (names.some(n => n.startsWith(q))) return 1;
      if (names.some(n => n.split(/\s+/).some(w => w.startsWith(q)))) return 2;
      return names.some(n => n.includes(q)) ? 3 : 9;
    };
    return [...Object.values(S.ing), ...st.custom].filter(i => i.id !== 'sal' && !exclude.includes(i.id))
      .map(i => ({ id: i.id, r: rank(i), n: i.name })).filter(x => x.r < 9)
      .sort((a, b) => a.r - b.r || a.n.localeCompare(b.n, 'es')).slice(0, max).map(x => x.id);
  }

  /* ---------- Plantillas ---------- */
  const stageNames = ['Producto', 'Asociar', 'Técnica', 'Ficha'];
  const chipName = id => { const m = D.mark(id); return `${m.icon}${esc(N(id))}${has(id) ? '<i class="home" aria-hidden="true"></i><span class="sr-only"> (lo tienes)</span>' : ''}${m.sr}`; };
  const chipCls = id => D.mark(id).cls;

  /* Aviso del plato en curso si choca con tus restricciones */
  function dishDietNote(d) {
    const dz = D.recipe(d);
    const out = [];
    const bad = dz.ess.filter(z => z.level === 'allergy' || z.level === 'intol');
    if (bad.length) out.push(`<p class="t-note dz-box ${dz.status === 'allergy' ? 'dz-al' : 'dz-in'}" role="alert">${dz.status === 'allergy' ? '⛔' : '⚠'} No apto para ti: ${bad.map(z => `${esc(N(z.id))} (${esc(low(D.reason(z)))})`).join(' · ')}.</p>`);
    if (dz.disliked.length) out.push(`<p class="t-note dz-box dz-no">🚫 Lleva algo que no te gusta: ${esc(listY(dz.disliked.map(id => low(N(id)))))}.</p>`);
    if (dz.check.length) out.push(`<p class="t-note dz-chk">🔎 Revisa la etiqueta de: ${esc(listY(dz.check.map(z => N(z.id))))}.</p>`);
    return out.join('');
  }

  function tabsHTML(d) {
    return `<ol class="t-steps" aria-label="Etapas del taller">${stageNames.map((n, i) => {
      const k = i + 1, dis = !d && k > 1;
      return `<li><button type="button" class="t-step${L.stage === k ? ' on' : ''}${!dis && k < L.stage ? ' past' : ''}" data-l="go" data-stage="${k}" ${dis ? 'disabled' : ''} ${L.stage === k ? 'aria-current="step"' : ''}><span class="t-num">${k}</span><span class="t-lbl">${n}</span></button></li>`;
    }).join('')}</ol>`;
  }

  function stage1(d) {
    const q = U.norm(L.q);
    return `<div class="t-card">
      <h3 class="t-title" tabindex="-1">¿Con qué empiezas?</h3>
      <p class="muted">Elige el producto de partida. Sobre él se construye el resto del plato.${D.active() ? ' Las propuestas respetan tus restricciones.' : ''}</p>
      <div class="search t-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <label class="sr-only" for="tq">Buscar ingrediente de partida</label><input id="tq" class="input" type="search" placeholder="Busca un ingrediente…" value="${esc(L.q)}" autocomplete="off"></div>
      <p class="label" id="tqLbl" style="margin:.9rem 0 .5rem">${q ? 'Resultados' : 'Desde tu cocina'}</p>
      <div class="chips" id="tqRes" aria-labelledby="tqLbl">${startResults(q)}</div>
      <div class="row" style="margin-top:1.2rem"><button type="button" class="btn magnetic" data-l="surprise" data-fk="surprise">🎲 Sorpréndeme</button></div>
      ${d ? `<div class="t-resume"><p style="margin:0">Tienes un plato en curso: <b>${esc(dishName(d))}</b>. Lo que elijas aquí se añade a él.</p>
        <div class="row"><button type="button" class="btn small" data-l="go" data-stage="2">Continuar →</button><button type="button" class="btn small ghost" data-l="new">Empezar de nuevo</button></div></div>` : ''}
    </div>`;
  }
  function startResults(q) {
    const d = draft(), inDish = items(d);
    let list;
    if (q) list = searchIngs(q);
    else {
      list = Object.values(S.ing).filter(i => has(i.id) && !blocked(i.id) && i.roles.some(r => MAIN_SLOTS.includes(r))).map(i => i.id).slice(0, 8);
      if (list.length < 4) list = [...list, ...['pollo', 'garbanzos', 'salmon', 'berenjena', 'tofu', 'champinones'].filter(x => S.ing[x] && !blocked(x) && !list.includes(x))].slice(0, 8);
    }
    if (!list.length) return '<span class="muted">Ningún ingrediente coincide.</span>';
    return list.map(id => `<button type="button" class="chip ${chipCls(id)}${inDish.includes(id) ? '" aria-pressed="true' : ''}" data-l="start" data-id="${esc(id)}" data-fk="start-${esc(id)}" title="${esc(D.mark(id).title)}">${chipName(id)}</button>`).join('');
  }

  function slotHTML(d, slot) {
    const ids = items(d, slot.id), [mn, mx] = slot.rec, n = ids.length;
    const status = n > mx ? `<span class="t-rec over">${n} · más de lo habitual, sin problema</span>`
      : n >= Math.max(1, mn) ? `<span class="t-rec ok">✓ ${n}</span>`
      : `<span class="t-rec">Recomendado: ${mn === mx ? mx : mn + '-' + mx}</span>`;
    const sugs = suggestions(slot.id);
    return `<section class="t-slot" aria-labelledby="sl-${slot.id}">
      <header><span class="t-ico" aria-hidden="true">${slot.icon}</span><h4 id="sl-${slot.id}">${slot.name}</h4>${status}</header>
      ${ids.length ? `<div class="chips t-picked">${ids.map(id => `<button type="button" class="chip ${chipCls(id)}" aria-pressed="true" data-l="remove" data-id="${esc(id)}" data-fk="rm-${esc(id)}" aria-label="Quitar ${esc(N(id))}" title="${esc(D.mark(id).title)}">${D.mark(id).icon}${esc(N(id))} <span class="x" aria-hidden="true">✕</span></button>`).join('')}</div>` : ''}
      <div class="chips t-sugs">
        ${sugs.map(id => `<button type="button" class="chip sug ${chipCls(id)}" data-l="add" data-id="${id}" data-slot="${slot.id}" data-fk="add-${slot.id}-${id}" aria-label="Añadir ${esc(N(id))}">＋ ${chipName(id)}</button>`).join('')}
        ${sugs.length ? `<button type="button" class="chip t-more" data-l="more" data-slot="${slot.id}" data-fk="more-${slot.id}">↻ Otras</button>` : `<span class="muted t-none">${L.only ? 'Nada de tu cocina encaja aquí.' : 'Sin propuestas por ahora.'}</span>`}
        <button type="button" class="chip t-more" data-l="free" data-slot="${slot.id}" data-fk="free-${slot.id}" aria-expanded="${L.addSlot === slot.id}">＋ Otro…</button>
      </div>
      ${L.addSlot === slot.id ? `<div class="t-free"><label class="sr-only" for="fq">Añadir cualquier ingrediente a ${esc(slot.name)}</label><input id="fq" class="input" type="search" placeholder="Cualquier ingrediente…" value="${esc(L.addQ)}" autocomplete="off"><div class="chips" id="fqRes">${freeResults()}</div></div>` : ''}
      ${slot.id === 'salsa' ? `<div class="t-profiles"><span class="label">Atajos de sabor · se pueden combinar</span><div class="chips">${S.labProfiles.map(p => `<button type="button" class="chip" data-l="profile" data-id="${p.id}" data-fk="pf-${p.id}">${p.icon} ${esc(p.name)}</button>`).join('')}</div></div>` : ''}
      <p class="t-hint">${slot.hint}</p>
    </section>`;
  }
  function freeResults() {
    const q = U.norm(L.addQ), d = draft(), inDish = items(d);
    if (!q) return '<span class="muted">Escribe para buscar entre todos los ingredientes.</span>';
    const list = searchIngs(q, inDish);
    return list.length ? list.map(id => `<button type="button" class="chip ${chipCls(id)}" data-l="add" data-id="${esc(id)}" data-slot="${L.addSlot}" data-fk="fadd-${esc(id)}" title="${esc(D.mark(id).title)}">＋ ${chipName(id)}</button>`).join('') : '<span class="muted">Ningún ingrediente coincide.</span>';
  }

  function stage2(d) {
    const cs = contrasts(d);
    return `<div class="t-card">
      <div class="t-headrow"><h3 class="t-title" tabindex="-1">Asocia ingredientes</h3>
        <label class="toggle t-only"><input type="checkbox" data-l="only" ${L.only ? 'checked' : ''}> Solo lo que tengo</label></div>
      <p class="muted">Las propuestas combinan con lo que ya hay en el plato${D.active() ? ' y evitan tus alergias, intolerancias y descartes' : ''}. Son orientativas: añade lo que quieras, donde quieras.</p>
      ${dishDietNote(d)}
      ${cs.length ? `<p class="t-note">⚡ Contraste: ${cs.map(([a, b]) => `${esc(short(a))} y ${esc(short(b))}`).join(' · ')}. Puede ser justo lo que buscas o chocar: pruébalo.</p>` : ''}
      ${SLOTS.map(s => slotHTML(d, s)).join('')}
      <div class="row end"><button type="button" class="btn" data-l="go" data-stage="3">Técnica y concepto <span class="arrow" aria-hidden="true">→</span></button></div>
    </div>`;
  }

  function stage3(d) {
    const comps = MAIN_SLOTS.flatMap(s => items(d, s));
    const pr = proposal(d), c = CONCEPT[d.concept];
    return `<div class="t-card">
      <h3 class="t-title" tabindex="-1">Técnica y concepto</h3>
      <p class="muted">Decide cómo se cocina cada parte. Las técnicas propuestas son las habituales; cámbialas para probar otra cosa.</p>
      ${comps.length ? `<div class="t-techs">${comps.map(id => {
        const t = techOf(d, id);
        return `<div class="t-tech"><label for="tt-${esc(id)}"><b>${esc(N(id))}</b></label>
          <select id="tt-${esc(id)}" class="input" data-l="tech" data-id="${esc(id)}"><option value="" ${t ? '' : 'selected'}>Sin técnica · ${esc((prepOf(id).note || 'en crudo').replace(/\.$/, '').toLowerCase().slice(0, 40))}</option>${S.techniques.map(x => `<option value="${x.id}" ${t === x.id ? 'selected' : ''}>${x.icon} ${esc(x.name)}</option>`).join('')}</select>
          ${t ? `<a class="t-link" href="#/tecnicas/${t}">Ver técnica</a>` : '<span></span>'}</div>`;
      }).join('')}</div>` : '<p class="t-note">Aún no hay proteína, base ni verduras: la técnica se decide sobre ellas.</p>'}
      <h4 class="t-sub">Concepto creativo</h4>
      <div class="chips">${S.labConcepts.map(x => `<button type="button" class="chip" data-l="concept" data-id="${x.id}" aria-pressed="${d.concept === x.id}" data-fk="cc-${x.id}">${x.icon} ${esc(x.name)}</button>`).join('')}</div>
      <div class="t-concept" aria-live="polite">
        <p class="t-concept-desc"><b>${esc(c.name)}.</b> ${esc(c.desc)}</p>
        ${d.concept !== 'clasico' ? `<p style="margin:0">${esc(pr.text)}</p>
          <div class="row">${pr.actions.map((a, i) => `<button type="button" class="btn small" data-l="cact" data-i="${i}" data-fk="cact-${i}">${esc(a.l)}</button>`).join('')}
          <button type="button" class="btn small soft" data-l="reroll" data-fk="reroll">↻ Otra propuesta</button></div>` : ''}
      </div>
      <div class="row end"><button type="button" class="btn" data-l="go" data-stage="4">Ficha del plato <span class="arrow" aria-hidden="true">→</span></button></div>
    </div>`;
  }

  function stage4(d) {
    const rows = ingredientRows(d), miss = missingRows(d), steps = d.steps || generateSteps(d), c = CONCEPT[d.concept];
    const saved = d.id && Store.get().creations.some(x => x.id === d.id);
    const alg = Rel.recipeAllergens({ ings: d.items.map(i => ({ id: i.id })) });
    return `<div class="t-card">
      <h3 class="t-title" tabindex="-1">Ficha del plato</h3>
      ${dishDietNote(d)}
      <div class="field"><label for="dname">Nombre</label>
        <div class="t-namerow"><input id="dname" class="input" maxlength="80" value="${esc(dishName(d))}">${d.nameAuto ? '' : '<button type="button" class="btn small soft" data-l="autoname">Nombre automático</button>'}</div></div>
      <div class="t-headrow" style="margin-top:1.2rem"><span class="label">Ingredientes</span>
        <div class="stepper" role="group" aria-label="Raciones"><button type="button" data-l="serves" data-d="-1" aria-label="Menos raciones">−</button><output aria-live="polite">${d.serves} rac.</output><button type="button" data-l="serves" data-d="1" aria-label="Más raciones">+</button></div></div>
      <ul class="ing-list">${rows.map(r => { const no = r.id !== 'sal' && !has(r.id), m = D.mark(r.id); return `<li class="${no ? 'no' : ''} ${m.cls}"><span title="${esc(m.title)}">${m.icon}${esc(N(r.id))}${no ? '<span class="sr-only"> (no lo tienes)</span>' : ''}${m.sr}</span><span>${U.fmtQty(r.qty, r.unit)}</span></li>`; }).join('')}</ul>
      <p class="t-hint">Cantidades orientativas por ración. Ajústalas a tu gusto.</p>
      <p class="t-hint"><b>Alérgenos:</b> ${alg.contains.length ? esc(alg.contains.map(k => S.allergens[k]).join(', ')) : 'ninguno de declaración obligatoria'}${alg.may.length ? ` · puede contener ${esc(alg.may.map(k => low(S.allergens[k])).join(', '))}` : ''}.</p>
      ${d.concept !== 'clasico' ? `<p class="t-note">${c.icon} Concepto: <b>${esc(c.name)}</b>. ${esc(proposal(d).text)}</p>` : ''}
      <div class="t-headrow" style="margin-top:1.2rem"><span class="label">Elaboración</span>
        <div class="row">${d.steps ? '<button type="button" class="btn small soft" data-l="resetsteps">Pasos automáticos</button>' : ''}<button type="button" class="btn small soft" data-l="editsteps" aria-pressed="${L.editSteps}">${L.editSteps ? 'Listo' : '✎ Editar pasos'}</button></div></div>
      ${L.editSteps
        ? `<label class="sr-only" for="dsteps">Pasos, uno por línea</label><textarea id="dsteps" class="input t-area" rows="${Math.min(14, steps.length + 2)}">${esc(steps.join('\n'))}</textarea><p class="t-hint">Un paso por línea.</p>`
        : `<ol class="steps t-steplist">${steps.map(s => { const [a, ...b] = s.split(' · '); return `<li>${b.length ? `<b>${esc(a)}</b> · ${esc(b.join(' · '))}` : esc(s)}</li>`; }).join('')}</ol>
           <p class="t-hint">${d.steps ? 'Pasos editados por ti.' : 'Pasos generados a partir de las técnicas elegidas. Son una guía: pruébalo y ajusta.'}</p>`}
      <span class="label" style="display:block;margin-top:1.2rem">Cuaderno de cata</span>
      <div class="t-rating" role="group" aria-label="Valoración">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-l="rate" data-n="${n}" aria-pressed="${d.rating >= n}" aria-label="${n} de 5" data-fk="rate-${n}">☀</button>`).join('')}</div>
      <label class="sr-only" for="dnotes">Notas de cata</label>
      <textarea id="dnotes" class="input t-area" rows="3" maxlength="2000" placeholder="¿Qué ha funcionado? ¿Qué cambiarías la próxima vez?">${esc(d.notes)}</textarea>
      <div class="row" style="margin-top:1.2rem">
        <button type="button" class="btn magnetic" data-l="save" data-fk="save">${saved ? 'Guardar cambios' : 'Guardar en Mis creaciones'}</button>
        <button type="button" class="btn soft" data-l="list" ${miss.length ? '' : 'disabled'} data-fk="list">${miss.length ? `🧺 Añadir ${miss.length} a la lista` : 'Tienes todo ✓'}</button>
        <button type="button" class="btn ghost small" data-l="new">Nuevo plato</button>
      </div>
    </div>`;
  }

  /* ---------- Repintado ---------- */
  function render(focusStage) {
    if (!taller || !taller.isConnected) return;
    const d = draft();
    if (!d && L.stage > 1) L.stage = 1;
    const fk = document.activeElement?.dataset?.fk;
    const prev = $('.t-stage', taller);
    const keep = !focusStage && prev && +prev.dataset.stage === L.stage ? prev.scrollTop : 0;
    const body = L.stage === 1 ? stage1(d) : L.stage === 2 ? stage2(d) : L.stage === 3 ? stage3(d) : stage4(d);
    taller.innerHTML = `<span class="eyebrow" style="color:var(--albero-2)">Taller creativo</span>
      <div class="t-top"><h2 style="color:#fff;margin:.4rem 0 1.2rem">Crea un plato</h2>${d ? '<button type="button" class="t-newbtn" data-l="new">↺ Nuevo plato</button>' : ''}</div>
      ${tabsHTML(d)}<div class="t-stage" data-stage="${L.stage}" tabindex="-1" aria-label="Etapa ${L.stage}: ${stageNames[L.stage - 1]}">${body}</div>`;
    const stageEl = $('.t-stage', taller);
    stageEl.scrollTop = keep;
    if (focusStage) {
      const t = $('.t-title', taller); t && t.focus({ preventScroll: true });
      const r = taller.getBoundingClientRect();
      if (r.top < 0 || r.top > innerHeight * .6) taller.scrollIntoView({ behavior: S.Fx.reduce() ? 'auto' : 'smooth', block: 'start' });
    }
    else if (fk) { const el = taller.querySelector(`[data-fk="${CSS.escape(fk)}"]`); el && el.focus({ preventScroll: true }); }
    if (L.addSlot && L.stage === 2) { const f = $('#fq', taller); if (f && fk?.startsWith('free-')) f.focus({ preventScroll: true }); }
  }
  function go(stage) { L.stage = Math.min(4, Math.max(1, stage)); L.addSlot = ''; L.editSteps = false; render(true); }

  /* ---------- Mis creaciones ---------- */
  const isVariant = c => c.kind === 'recipe';
  function creationToBuy(c) {
    if (isVariant(c)) return Store.toBuy(c).map(i => ({ id: i.id, qty: i.qty, unit: i.unit }));
    return missingRows(c).map(r => ({ id: r.id, qty: r.qty, unit: r.unit }));
  }
  function renderCreations() {
    if (!creationsBox || !creationsBox.isConnected) return;
    const list = [...Store.get().creations].sort((a, b) => b.updated - a.updated);
    const fa = document.activeElement, fkey = fa && creationsBox.contains(fa) && fa.dataset.c ? `[data-c="${fa.dataset.c}"][data-id="${fa.dataset.id}"]` : '';
    $('#ccount', root).textContent = list.length ? `${list.length} ${list.length === 1 ? 'plato' : 'platos'}` : '';
    creationsBox.innerHTML = list.length ? list.map(c => {
      const miss = creationToBuy(c).length, v = isVariant(c), dz = D.recipe(c);
      const ids = v ? c.ings.map(i => i.id) : c.items.map(i => i.id);
      const base = v && S.recipe[c.base];
      const meta = [c.rating ? '☀'.repeat(c.rating) : '', new Date(c.updated).toLocaleDateString('es-ES'),
        !v && c.concept !== 'clasico' ? esc(CONCEPT[c.concept].name) : '', `${c.serves} rac.`].filter(Boolean).join(' · ');
      return `<article class="shelf t-creation${dz.apt ? '' : ' dz-noapt'}">
        ${v ? `<span class="rv-origin">${base ? `Basada en <button type="button" class="rv-link" data-c="base" data-id="${c.id}">${esc(base.name)}</button>` : 'Versión de receta'}</span>` : '<span class="rv-origin">Creada en el taller</span>'}
        <h3>${esc(c.name)}</h3>
        <p class="muted" style="margin:0 0 .6rem;font-size:.85rem">${meta}</p>
        ${dz.apt ? '' : `<p style="margin:0 0 .6rem">${D.pill(dz)}</p>`}
        <div class="chips">${ids.slice(0, 7).map(id => { const m = D.mark(id); return `<span class="chip tag ${has(id) || id === 'sal' ? '' : 'missing'} ${m.cls}" title="${esc(m.title)}">${m.icon}${esc(N(id))}${m.sr}</span>`; }).join('')}${ids.length > 7 ? `<span class="chip tag">+${ids.length - 7}</span>` : ''}${D.tags(dz, 2)}</div>
        <div class="row t-cactions">
          <button type="button" class="btn small" data-c="list" data-id="${c.id}" ${miss ? '' : 'disabled'} aria-label="${miss ? `Añadir a la lista lo que falta para ${esc(c.name)} (${miss})` : `Tienes todo para ${esc(c.name)}`}">${miss ? `🧺 Añadir <span class="t-badge">${miss}</span>` : '✓ Tienes todo'}</button>
          <button type="button" class="btn small soft" data-c="open" data-id="${c.id}" aria-label="Editar ${esc(c.name)}">Editar</button>
          <button type="button" class="btn small ghost" data-c="del" data-id="${c.id}" aria-label="Borrar ${esc(c.name)}">Borrar</button>
        </div>
      </article>`;
    }).join('')
      : `<div class="empty" style="grid-column:1/-1;padding:2rem 1rem"><span class="e">📓</span><p>Aún no has guardado ningún plato. Créalo en el taller o modifica una receta y guarda tu versión.</p></div>`;
    if (fkey) { const el = creationsBox.querySelector(fkey); el && !el.disabled && el.focus({ preventScroll: true }); }
  }

  /* ---------- Acciones ---------- */
  function startWith(id) {
    if (!Store.knownIng(id)) return;
    if (!draft()) { if (!okToAdd(id)) return; newDraft(id); go(2); return; }
    addItem(id); go(2);
  }
  function surprise() {
    const d = draft();
    if (d && !d.id && d.items.length && !confirm('¿Empezar un plato nuevo? El plato en curso no está guardado.')) return;
    const pantry = Math.random() < .5, role = Math.random() < .6 ? 'proteina' : 'verdura';
    let pool = Object.values(S.ing).filter(i => i.roles.includes(role) && i.group !== 'fiambre' && i.group !== 'conserva_pescado' && !blocked(i.id));
    if (!pool.length) pool = Object.values(S.ing).filter(i => i.roles.some(r => MAIN_SLOTS.includes(r)) && !blocked(i.id));
    if (!pool.length) { S.toast('No queda ningún ingrediente compatible con tus restricciones'); return; }
    if (pantry && pool.some(i => has(i.id))) pool = pool.filter(i => has(i.id));
    const x = pool[Math.floor(Math.random() * pool.length)];
    newDraft(x.id); S.toast(`Empezamos con ${short(x.id)}`); go(2);
  }
  function startNew() {
    const d = draft();
    if (d && !(d.id && Store.get().creations.some(c => c.id === d.id)) && !confirm('¿Empezar un plato nuevo? El plato en curso no está guardado.')) return;
    Store.set(s => { s.lab.draft = null; }, true);
    L.q = ''; L.offsets = {}; go(1);
  }
  function save() {
    const d = draft(); if (!d) return;
    let isNew = false;
    Store.set(s => {
      const x = s.lab.draft;
      if (x.nameAuto || !x.name) x.name = autoName(x);
      if (!x.id || !s.creations.some(c => c.id === x.id)) { x.id = 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); isNew = true; }
      x.kind = 'lab'; x.updated = Date.now();
      const copy = JSON.parse(JSON.stringify(x));
      const i = s.creations.findIndex(c => c.id === x.id);
      if (i >= 0) s.creations[i] = copy; else s.creations.push(copy);
    }, true);
    S.toast(isNew ? 'Guardado en Mis creaciones' : 'Cambios guardados');
    render(); renderCreations();
  }
  function toList(d, name) {
    if (!d) return;
    const dz = D.recipe(d);
    if (!dz.apt && !confirm(`Este plato no es apto para ti (${listY([...dz.allergyNames, ...dz.intolNames])}). ¿Añadir sus ingredientes a la lista igualmente?`)) return;
    const miss = creationToBuy(d);
    if (!miss.length) { S.toast('Tienes todo lo necesario'); return; }
    const n = Store.addToList(miss, name || dishName(d));
    S.toast(`${n} ${n === 1 ? 'producto añadido' : 'productos añadidos'} a la lista`);
  }

  function onClick(e) {
    const b = e.target.closest('[data-l]'); if (!b || !taller.contains(b) || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
    const a = b.dataset.l, id = b.dataset.id;
    if (a === 'go') go(+b.dataset.stage);
    else if (a === 'start') startWith(id);
    else if (a === 'surprise') surprise();
    else if (a === 'new') startNew();
    else if (a === 'add') { addItem(id, b.dataset.slot); if (L.addSlot) { L.addQ = ''; render(); } }
    else if (a === 'remove') removeItem(id);
    else if (a === 'more') { L.offsets[b.dataset.slot] = (L.offsets[b.dataset.slot] || 0) + 1; render(); }
    else if (a === 'free') { L.addSlot = L.addSlot === b.dataset.slot ? '' : b.dataset.slot; L.addQ = ''; render(); const f = $('#fq', taller); f && f.focus({ preventScroll: true }); }
    else if (a === 'profile') {
      const p = S.labProfiles.find(x => x.id === id), d = draft();
      const cand = p.ings.filter(x => !items(d).includes(x) && S.ing[x]);
      const add = cand.filter(x => !blocked(x)), skip = cand.filter(blocked);
      if (!add.length) { S.toast(skip.length ? `${p.name}: lo que falta choca con tus restricciones` : `${p.name}: ya tienes todos sus ingredientes`); return; }
      update(x => add.forEach(i => x.items.push({ id: i, slot: slotOf(i) })));
      S.toast(`${p.name}: ${add.length} ${add.length === 1 ? 'ingrediente añadido' : 'ingredientes añadidos'}${skip.length ? ` · sin ${listY(skip.map(short))} por tus restricciones` : ''}`);
    }
    else if (a === 'concept') update(x => { x.concept = id; x.cdata = { seed: 0 }; });
    else if (a === 'reroll') update(x => { x.cdata.seed = (x.cdata.seed || 0) + 1; });
    else if (a === 'cact') {
      const act = proposal(draft()).actions[+b.dataset.i]; if (!act) return;
      if (act.act === 'add') addItem(act.id, act.slot);
      else if (act.act === 'tech') { update(x => { x.tech[act.id] = act.tech; }); S.toast('Técnica aplicada'); }
      else if (act.act === 'kit') { update(x => act.ids.forEach(i => { if (!x.items.some(y => y.id === i)) x.items.push({ id: i, slot: slotOf(i) }); })); S.toast(`${act.ids.length} aromas añadidos`); }
      else if (act.act === 'drop') { update(x => { x.items = x.items.filter(i => !act.ids.includes(i.id)); act.ids.forEach(i => delete x.tech[i]); }); S.toast('Plato simplificado'); }
    }
    else if (a === 'serves') update(x => { x.serves = Math.min(20, Math.max(1, x.serves + +b.dataset.d)); });
    else if (a === 'autoname') update(x => { x.nameAuto = true; x.name = ''; });
    else if (a === 'editsteps') {
      if (L.editSteps) { L.editSteps = false; render(); }
      else { if (!draft().steps) update(x => { x.steps = generateSteps(x); }, false); L.editSteps = true; render(); const t = $('#dsteps', taller); t && t.focus({ preventScroll: true }); }
    }
    else if (a === 'resetsteps') { L.editSteps = false; update(x => { x.steps = null; }); }
    else if (a === 'rate') { const n = +b.dataset.n; update(x => { x.rating = x.rating === n ? n - 1 : n; }); }
    else if (a === 'save') save();
    else if (a === 'list') toList(draft());
  }
  function onInput(e) {
    const t = e.target;
    if (t.id === 'tq') { L.q = t.value; $('#tqRes', taller).innerHTML = startResults(U.norm(L.q)); $('#tqLbl', taller).textContent = L.q ? 'Resultados' : 'Desde tu cocina'; }
    else if (t.id === 'fq') { L.addQ = t.value; $('#fqRes', taller).innerHTML = freeResults(); }
    else if (t.id === 'dname') update(x => { x.name = t.value.slice(0, 80); x.nameAuto = !t.value.trim(); }, false);
    else if (t.id === 'dnotes') update(x => { x.notes = t.value.slice(0, 2000); }, false);
    else if (t.id === 'dsteps') update(x => { x.steps = t.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 30); }, false);
  }
  function onChange(e) {
    const t = e.target;
    if (t.dataset.l === 'tech') { update(x => { x.tech[t.dataset.id] = t.value; }); }
    else if (t.dataset.l === 'only') { L.only = t.checked; L.offsets = {}; render(); }
    else if (t.id === 'dname' && !t.value.trim()) update(x => { x.nameAuto = true; x.name = ''; });
  }
  function onKey(e) {
    if (e.key === 'Enter' && (e.target.id === 'tq' || e.target.id === 'fq')) {
      e.preventDefault();
      const first = $(e.target.id === 'tq' ? '#tqRes [data-l]' : '#fqRes [data-l]', taller);
      first && first.click();
    }
    if (e.key === 'Escape' && e.target.id === 'fq') { L.addSlot = ''; render(); }
  }
  function onCreation(e) {
    const b = e.target.closest('[data-c]'); if (!b) return;
    const c = Store.get().creations.find(x => x.id === b.dataset.id); if (!c) return;
    const a = b.dataset.c;
    if (a === 'list') toList(c, c.name);
    else if (a === 'base') S.RecipeSheet.open(c.base);
    else if (a === 'del') {
      if (!confirm(`¿Borrar «${c.name}» de Mis creaciones?`)) return;
      Store.set(s => { s.creations = s.creations.filter(x => x.id !== c.id); }, true);
      S.toast('Plato borrado'); renderCreations(); render();
    } else if (isVariant(c)) {
      S.RecipeSheet.open(c);
    } else {
      const d = draft();
      if (d && d.id !== c.id && !(d.id && Store.get().creations.some(x => x.id === d.id)) && d.items.length && !confirm('¿Editar este plato? El plato en curso no está guardado.')) return;
      Store.set(s => { s.lab.draft = JSON.parse(JSON.stringify(c)); }, true);
      L.offsets = {}; L.editSteps = false; go(4);
    }
  }

  /* ---------- API ---------- */
  S.Lab = {
    mount(r) {
      root = r; taller = $('#taller', r); creationsBox = $('#creations', r);
      if (!taller) return;
      taller.addEventListener('click', onClick);
      taller.addEventListener('input', onInput);
      taller.addEventListener('change', onChange);
      taller.addEventListener('keydown', onKey);
      creationsBox && creationsBox.addEventListener('click', onCreation);
      if (!draft()) L.stage = 1;
      else if (!L.mounted) L.stage = 2;
      L.mounted = true;
      render(); renderCreations();
    },
    refresh() {
      const a = document.activeElement;
      if (a && taller && taller.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) { renderCreations(); return; }
      render(); renderCreations();
    },
    addFromExplorer(id) { startWith(id); },
    generateSteps, autoName, suggestions, proposal, portion
  };
})();
