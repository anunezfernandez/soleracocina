/* ==========================================================
   Solera · Diálogos propios (sustituyen a confirm() y alert())

   S.Dialog.confirm(opciones) → Promise<boolean>
   S.Dialog.alert(opciones)   → Promise<void>

   Opciones:
     title     título del diálogo
     message   texto principal
     items     lista opcional (p. ej. resumen de una copia de seguridad)
     note      nota pequeña al final
     tone      'info' (por defecto) · 'warn' · 'danger'
     icon      emoji o carácter para la cabecera
     iconHTML  HTML de iconos (p. ej. los iconos de alérgenos)
     ok        texto del botón principal ('Aceptar')
     cancel    texto del botón secundario ('Cancelar')
     focus     'ok' o 'cancel'. Por defecto, en avisos y acciones
               destructivas el foco empieza en la opción segura (cancelar).

   Accesibilidad: <dialog> modal con role="alertdialog", título y
   descripción enlazados, foco atrapado dentro, Escape y clic fuera
   equivalen a cancelar, y el foco vuelve al elemento de origen.
   Si se piden varios diálogos a la vez, se muestran en cola.
   Funciona también por encima de la ficha de receta (otro <dialog>).
   ========================================================== */
(function () {
  const S = window.SOLERA, { esc } = S.U;
  const ICONS = { info: '💬', warn: '⚠', danger: '⛔' };
  let dlg = null, queue = Promise.resolve();

  function ensure() {
    if (dlg && dlg.isConnected) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = 'uiDialog';
    dlg.setAttribute('role', 'alertdialog');
    dlg.setAttribute('aria-labelledby', 'uiDlgTitle');
    dlg.setAttribute('aria-describedby', 'uiDlgMsg');
    document.body.appendChild(dlg);
    return dlg;
  }
  const reduce = () => !S.Fx || !S.Fx.reduce || S.Fx.reduce();

  function show(o, isAlert) {
    return new Promise(resolve => {
      const d = ensure(), prev = document.activeElement;
      const tone = ['warn', 'danger'].includes(o.tone) ? o.tone : 'info';
      const algIcons = !!o.iconHTML && o.iconHTML.includes('alg-ico');
      d.className = `ui-dlg tone-${tone}`;
      d.innerHTML = `<div class="ui-dlg-ico${algIcons ? ' alg' : ''}" aria-hidden="true">${o.iconHTML || esc(o.icon || ICONS[tone])}</div>
      <div class="ui-dlg-in">
        <h2 class="ui-dlg-title" id="uiDlgTitle">${esc(o.title || (isAlert ? 'Aviso' : '¿Seguro?'))}</h2>
        <div class="ui-dlg-msg" id="uiDlgMsg">
          ${o.message ? `<p>${esc(o.message)}</p>` : ''}
          ${o.items && o.items.length ? `<ul class="ui-dlg-list">${o.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}
          ${o.note ? `<p class="ui-dlg-note">${esc(o.note)}</p>` : ''}
        </div>
        <div class="ui-dlg-btns${isAlert ? ' single' : ''}">
          ${isAlert ? '' : `<button type="button" class="btn ghost" data-v="0">${esc(o.cancel || 'Cancelar')}</button>`}
          <button type="button" class="btn ui-ok${tone !== 'info' ? ' ui-' + tone : ''}" data-v="1">${esc(o.ok || (isAlert ? 'Entendido' : 'Aceptar'))}</button>
        </div>
      </div>`;

      let done = false;
      const finish = v => {
        if (done) return; done = true;
        d.removeEventListener('click', onClick);
        d.removeEventListener('cancel', onCancel);
        d.removeEventListener('keydown', onKey);
        const end = () => {
          d.classList.remove('closing');
          if (d.open) d.close();
          if (prev && prev.isConnected && typeof prev.focus === 'function') prev.focus({ preventScroll: true });
          resolve(v);
        };
        if (reduce()) end();
        else { d.classList.add('closing'); setTimeout(end, 150); }
      };
      const onClick = e => {
        const b = e.target.closest('[data-v]');
        if (b) { finish(b.dataset.v === '1'); return; }
        if (e.target === d) finish(isAlert);          // clic fuera del cuadro
      };
      const onCancel = e => { e.preventDefault(); finish(isAlert); };   // Escape
      /* Tab y Mayús+Tab recorren solo los botones del diálogo */
      const onKey = e => {
        if (e.key !== 'Tab') return;
        const f = [...d.querySelectorAll('button')], i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      };
      d.addEventListener('keydown', onKey);
      d.addEventListener('click', onClick);
      d.addEventListener('cancel', onCancel);

      d.showModal();
      const safeFirst = !isAlert && (o.focus ? o.focus === 'cancel' : tone !== 'info');
      d.querySelector(safeFirst ? '[data-v="0"]' : '[data-v="1"]').focus();
    });
  }

  function enqueue(o, isAlert) {
    const opts = typeof o === 'string' ? { message: o } : (o || {});
    const p = queue.then(() => show(opts, isAlert));
    queue = p.catch(() => { });
    return p;
  }

  S.Dialog = {
    confirm: o => enqueue(o, false),
    alert: o => enqueue(o, true).then(() => { }),
    isOpen: () => !!(dlg && dlg.open)
  };
})();
