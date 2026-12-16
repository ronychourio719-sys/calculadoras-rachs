// App: Presupuesto mensual 50/30/20 (Calculadoras RACHS)
(() => {
  const box = document.querySelector('[data-app="presupuesto-50-30-20"]'); if (!box) return;
  const $ = s => box.querySelector(s), f = $('#psf'), cv = $('#pscv'), lista = $('#pslista'), KEY = 'rachs-app-presupuesto';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const clp = x => (x < 0 ? '−$' : '$') + Math.abs(Math.round(x)).toLocaleString('es-CL');
  const pc = x => (Number.isFinite(x) ? (Math.round(x * 1000) / 10).toLocaleString('es-CL') : '0') + ' %';
  const CAT = {n: {t: 'Necesidades', o: 'Necesidad', e: '🏠', col: '#8fb8ff'}, g: {t: 'Gustos', o: 'Gusto', e: '🎉', col: '#f59ac0'}, a: {t: 'Ahorro y deudas', o: 'Ahorro', e: '💰', col: '#4fd08c'}};
  const EJEMPLO = [['Arriendo o dividendo', 350000, 'n'], ['Supermercado y feria', 180000, 'n'], ['Luz, agua, gas e internet', 70000, 'n'], ['Transporte (micro, metro, bencina)', 50000, 'n'],
    ['Salidas y comida fuera', 60000, 'g'], ['Suscripciones (streaming, apps)', 15000, 'g'], ['Ropa y otros gustos', 40000, 'g'], ['Ahorro', 80000, 'a'], ['Pago de deudas (tarjeta, crédito)', 0, 'a']];
  let items = [], ultimo = null;

  function filaHTML(it, i) {
    const opts = Object.entries(CAT).map(([k, c]) => `<option value="${k}"${it.c === k ? ' selected' : ''}>${c.e} ${c.o}</option>`).join('');
    return `<div class="ps-fila ${it.c}" data-i="${i}"><input class="ps-t" type="text" maxlength="40" value="${esc(it.t)}" placeholder="Nombre del gasto" aria-label="Nombre del gasto ${i + 1}">
      <div class="ps-m"><span>$</span><input class="ps-v" type="number" inputmode="numeric" min="0" step="any" value="${it.m === '' ? '' : esc(it.m)}" placeholder="0" aria-label="Monto de ${esc(it.t || 'gasto ' + (i + 1))}"></div>
      <select class="ps-s" aria-label="Tipo de gasto ${i + 1}">${opts}</select><button type="button" class="ps-x" aria-label="Quitar ${esc(it.t || 'gasto')}">✕</button></div>`;
  }
  function pintarLista() { lista.innerHTML = items.length ? items.map(filaHTML).join('') : '<p class="ps-vacia">No hay gastos. Toca «Agregar gasto» para anotar el primero.</p>'; }
  function guardar() { try { localStorage.setItem(KEY, JSON.stringify({ing: f.elements.ing.value, regla: f.elements.regla.value, items})); } catch (e) {} }
  function cargarEjemplo() { items = EJEMPLO.map(([t, m, c]) => ({t, m: String(m), c})); f.elements.ing.value = '1000000'; f.elements.regla.value = '50-30-20'; }
  const monto = s => { const x = parseFloat(s); return Number.isFinite(x) && x > 0 ? x : 0; };

  function calcular() {
    guardar();
    const ing = parseFloat(f.elements.ing.value), regla = f.elements.regla.value.split('-').map(Number), meta = {n: regla[0] / 100, g: regla[1] / 100, a: regla[2] / 100};
    const tot = {n: 0, g: 0, a: 0}; let negativos = false;
    for (const it of items) { if (parseFloat(it.m) < 0) negativos = true; tot[it.c] += monto(it.m); }
    const gasto = tot.n + tot.g + tot.a;
    if (!(ing > 0)) return pintar({error: 'Escribe tu ingreso líquido del mes (lo que te llega después de descuentos) para ver cómo se reparte.', tot, gasto});
    const libre = ing - gasto;
    ultimo = {ing, meta, tot, gasto, libre, regla: regla.join('/')};
    pintar(ultimo, negativos);
  }

  function pintar(R, negativos) {
    const m = $('#psmsg');
    if (R.error) { ultimo = null; $('#psbig').textContent = '—'; $('#pssub').textContent = ''; $('#pscats').innerHTML = ''; m.className = 'msg bad'; m.textContent = R.error; dibujar(); box.dataset.ok = '1'; return; }
    const {ing, meta, tot, libre} = R;
    $('#psbig').textContent = clp(libre);
    $('#pssub').textContent = libre > 0 ? 'te quedan sin asignar (' + pc(libre / ing) + ' del ingreso)' : libre < 0 ? 'gastas más de lo que te llega' : 'todo tu ingreso tiene un destino';
    $('#pscats').innerHTML = Object.entries(CAT).map(([k, c]) => {
      const real = tot[k] / ing, ideal = meta[k], dif = tot[k] - ing * ideal;
      let est, cls;
      if (k === 'a') { est = dif >= 0 ? '✅ Cumples la meta' : 'Faltan ' + clp(-dif) + ' para la meta'; cls = dif >= 0 ? 'ok' : 'no'; }
      else { est = dif <= 0 ? '✅ Dentro de la meta' + (dif < 0 ? ' (sobran ' + clp(-dif) + ')' : '') : 'Te pasas por ' + clp(dif); cls = dif <= 0 ? 'ok' : 'no'; }
      return `<div class="ps-cat ${k}"><div class="ps-cat-t">${c.e} ${c.t}</div><b>${clp(tot[k])}</b><small>${pc(real)} de tu ingreso · meta ${pc(ideal)} (${clp(ing * ideal)})</small>
        <div class="ps-barra"><i style="width:${Math.min(100, real * 100).toFixed(1)}%;background:${c.col}"></i><em style="left:${Math.min(100, ideal * 100)}%"></em></div><p class="${cls}">${est}</p></div>`;
    }).join('');
    let msg, tipo = '';
    if (R.gasto === 0) { msg = 'Ahora escribe cuánto gastas en cada cosa al mes. Si no sabes, revisa la cartola de tu cuenta o de tu tarjeta del mes pasado.'; tipo = ''; }
    else if (libre < 0) { msg = 'Tus gastos superan tu ingreso en ' + clp(-libre) + '. Ese hoyo suele terminar en la tarjeta de crédito. Empieza recortando gustos y revisa si alguna necesidad se puede bajar (plan de celular, compras en feria, etc.).'; tipo = 'bad'; }
    else if (tot.n > ing * meta.n) {
      msg = 'Tus necesidades se llevan el ' + pc(tot.n / ing) + ' del ingreso (meta ' + pc(meta.n) + '). Es muy común cuando el arriendo es alto: prueba la regla 60/20/20 y busca recortes pequeños en cuentas y transporte.';
      if (libre > 0) msg += ' Además tienes ' + clp(libre) + ' sin asignar: si los pasas a ahorro llegas a ' + pc((tot.a + libre) / ing) + '.';
      tipo = 'bad';
    } else if (tot.a < ing * meta.a) { msg = 'Ahorras el ' + pc(tot.a / ing) + ' (meta ' + pc(meta.a) + ').' + (libre > 0 ? ' Tienes ' + clp(libre) + ' sin asignar: pásalos a ahorro apenas te llegue el sueldo, antes de gastarlos, y llegas a ' + pc((tot.a + libre) / ing) + '.' : ' Busca qué gusto puedes recortar para ahorrar un poco más cada mes.'); tipo = libre > 0 ? '' : 'bad'; }
    else { msg = '¡Bien! Tu presupuesto cumple la regla ' + R.regla + '.' + (libre > 0 ? ' Decide desde ya qué harás con los ' + clp(libre) + ' sin asignar, para que no se vayan en gastos chicos.' : ''); tipo = 'good'; }
    if (negativos) msg += ' Los montos negativos se cuentan como $0.';
    m.className = 'msg ' + tipo; m.textContent = msg;
    dibujar(); box.dataset.ok = '1';
  }

  function dibujar() {
    const R = ultimo, dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 300, h = R ? 260 : 80;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    if (!R) return;
    const cx = w / 2, cy = h / 2, r1 = Math.min(118, h / 2 - 8), base = Math.max(R.ing, R.gasto);
    const arco = (seg, ro, ri) => { let a = -Math.PI / 2; for (const [v, col] of seg) { if (!(v > 0)) continue; const b = a + v / base * Math.PI * 2;
      x.beginPath(); x.arc(cx, cy, ro, a, b); x.arc(cx, cy, ri, b, a, true); x.closePath(); x.fillStyle = col; x.fill(); x.strokeStyle = '#17181b'; x.lineWidth = 2; x.stroke(); a = b; } };
    arco([[R.tot.n, CAT.n.col], [R.tot.g, CAT.g.col], [R.tot.a, CAT.a.col], [Math.max(0, R.libre), '#5a5e66']], r1, r1 * .68);
    x.globalAlpha = .55; arco([[R.ing * R.meta.n, CAT.n.col], [R.ing * R.meta.g, CAT.g.col], [R.ing * R.meta.a, CAT.a.col]].map(([v, c]) => [v * base / R.ing, c]), r1 * .62, r1 * .44); x.globalAlpha = 1;
    x.fillStyle = '#f3f3f3'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 17px Geist, system-ui, sans-serif';
    x.fillText(R.regla, cx, cy - 8); x.font = '12px Geist, system-ui, sans-serif'; x.fillStyle = '#a3a7ad'; x.fillText('regla', cx, cy + 10);
    if (R.libre < 0) { x.fillStyle = '#ff8a80'; x.font = '600 13px Geist, system-ui, sans-serif'; x.fillText('Gastas ' + pc(R.gasto / R.ing) + ' del ingreso', cx, h - 6); }
  }

  lista.addEventListener('input', e => { const fila = e.target.closest('.ps-fila'); if (!fila) return; const it = items[+fila.dataset.i];
    if (e.target.classList.contains('ps-t')) it.t = e.target.value; else if (e.target.classList.contains('ps-v')) it.m = e.target.value; calcular(); });
  lista.addEventListener('change', e => { if (!e.target.classList.contains('ps-s')) return; const fila = e.target.closest('.ps-fila'); items[+fila.dataset.i].c = e.target.value; fila.className = 'ps-fila ' + e.target.value; calcular(); });
  lista.addEventListener('click', e => { const b = e.target.closest('.ps-x'); if (!b) return; items.splice(+b.closest('.ps-fila').dataset.i, 1); pintarLista(); calcular(); });
  $('#psadd').addEventListener('click', () => { if (items.length >= 40) return; items.push({t: '', m: '', c: 'n'}); pintarLista(); calcular(); const t = lista.querySelectorAll('.ps-t'); t[t.length - 1].focus(); });
  $('#psvacio').addEventListener('click', () => { items = [{t: 'Arriendo o dividendo', m: '', c: 'n'}, {t: 'Supermercado', m: '', c: 'n'}, {t: 'Gustos', m: '', c: 'g'}, {t: 'Ahorro', m: '', c: 'a'}]; pintarLista(); calcular(); });
  $('#psreset').addEventListener('click', () => { cargarEjemplo(); try { localStorage.removeItem(KEY); } catch (e) {} pintarLista(); calcular(); });
  f.addEventListener('input', calcular); f.addEventListener('change', calcular); f.addEventListener('submit', e => e.preventDefault());
  const cp = $('#pscopy');
  cp.addEventListener('click', async () => {
    const R = ultimo; if (!R) { cp.textContent = 'Primero escribe tu ingreso'; setTimeout(() => cp.textContent = '📋 Copiar resumen', 1800); return; }
    const txt = 'Mi presupuesto del mes (regla ' + R.regla + ')\nIngreso: ' + clp(R.ing) + '\n' +
      Object.entries(CAT).map(([k, c]) => c.t + ': ' + clp(R.tot[k]) + ' (' + pc(R.tot[k] / R.ing) + ', meta ' + pc(R.meta[k]) + ')').join('\n') +
      '\n' + (R.libre >= 0 ? 'Sin asignar: ' + clp(R.libre) : 'Me falta: ' + clp(-R.libre)) + '\n\n' +
      items.filter(i => monto(i.m) > 0).map(i => '- ' + (i.t || 'Gasto') + ': ' + clp(monto(i.m))).join('\n') + '\nCalculadoras RACHS';
    try { await navigator.clipboard.writeText(txt); cp.textContent = '✅ Copiado'; } catch (e) { cp.textContent = 'No se pudo copiar'; }
    setTimeout(() => cp.textContent = '📋 Copiar resumen', 1800);
  });
  window.addEventListener('resize', dibujar);

  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && Array.isArray(s.items)) { items = s.items.filter(i => i && CAT[i.c]).slice(0, 40).map(i => ({t: String(i.t || '').slice(0, 40), m: String(i.m ?? ''), c: i.c}));
      if (s.ing != null) f.elements.ing.value = s.ing; if ([...f.elements.regla.options].some(o => o.value === s.regla)) f.elements.regla.value = s.regla; }
    else cargarEjemplo(); } catch (e) { cargarEjemplo(); }
  pintarLista(); calcular();
})();
