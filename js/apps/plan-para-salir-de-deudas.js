// App: Plan para salir de deudas, bola de nieve vs. avalancha (Calculadoras RACHS)
(() => {
  const box = document.querySelector('[data-app="plan-para-salir-de-deudas"]'); if (!box) return;
  const $ = s => box.querySelector(s), f = $('#ddf'), cv = $('#ddcv'), lista = $('#ddlista'), KEY = 'rachs-app-deudas', MAX = 600;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const clp = x => (x < 0 ? '−$' : '$') + Math.abs(Math.round(x)).toLocaleString('es-CL');
  const nf = x => x.toLocaleString('es-CL', {maximumFractionDigits: 2});
  const meses = k => k === 1 ? '1 mes' : k + ' meses';
  const largo = k => { if (k < 12) return meses(k); const a = Math.floor(k / 12), m = k % 12; return (a === 1 ? '1 año' : a + ' años') + (m ? ' y ' + meses(m) : ''); };
  const NOM = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  // El mes 1 del plan es el próximo mes
  const fecha = (k, corta) => { const h = new Date(), d = new Date(h.getFullYear(), h.getMonth() + k, 1), m = NOM[d.getMonth()]; return corta ? m.slice(0, 3) + ' ' + d.getFullYear() : m + ' de ' + d.getFullYear(); };
  const MET = {nieve: {t: 'Bola de nieve', e: '⛄', col: '#8fb8ff', d: 'Primero la deuda más chica'}, avalancha: {t: 'Avalancha', e: '🏔️', col: '#e3b24f', d: 'Primero la tasa más alta'}};
  const EJEMPLO = [['Tarjeta de crédito', 1200000, 2.9, 60000], ['Tienda comercial', 350000, 2.4, 25000], ['Línea de crédito', 600000, 2, 35000], ['Crédito de consumo', 2500000, 1.5, 95000]];
  let items = [], metodo = 'avalancha', R = null;

  function filaHTML(d, i) {
    const c = (k, lab, suf, pre) => `<label class="dd-c"><small>${lab}</small><span class="dd-in">${pre ? '<i>' + pre + '</i>' : ''}<input type="number" inputmode="decimal" min="0" step="any" data-k="${k}" value="${esc(d[k])}" placeholder="0" aria-label="${lab} de la deuda ${i + 1}">${suf ? '<i>' + suf + '</i>' : ''}</span></label>`;
    return `<div class="dd-fila" data-i="${i}"><input class="dd-n" type="text" maxlength="40" data-k="t" value="${esc(d.t)}" placeholder="¿A quién le debes?" aria-label="Nombre de la deuda ${i + 1}">
      <button type="button" class="dd-x" aria-label="Quitar deuda ${i + 1}">✕</button>${c('s', 'Cuánto debes', '', '$')}${c('r', 'Tasa mensual', '%', '')}${c('m', 'Cuota mínima', '', '$')}</div>`;
  }
  const pintarLista = () => { lista.innerHTML = items.length ? items.map(filaHTML).join('') : '<p class="ps-vacia">No hay deudas anotadas. Toca «Agregar deuda» para empezar.</p>'; };
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify({ext: f.elements.ext.value, metodo, items})); } catch (e) {} };
  const cargarEjemplo = () => { items = EJEMPLO.map(([t, s, r, m]) => ({t, s: String(s), r: String(r), m: String(m)})); f.elements.ext.value = '80000'; metodo = 'avalancha'; };
  const num = s => { const x = parseFloat(s); return Number.isFinite(x) ? x : 0; };

  // Simula mes a mes. orden = null: cada deuda recibe solo su cuota mínima, sin extra ni traspaso.
  function simular(ds, extra, orden) {
    const sal = ds.map(d => d.s), pres = ds.reduce((a, d) => a + d.m, 0) + extra, tabla = [], fin = ds.map(() => 0), curva = [sal.reduce((a, b) => a + b, 0)];
    let interes = 0;
    for (let k = 1; k <= MAX; k++) {
      const pago = ds.map(() => 0); let caja = pres;
      ds.forEach((d, i) => { const x = sal[i] * d.r / 100; interes += x; sal[i] += x; });
      ds.forEach((d, i) => { const p = Math.min(d.m, sal[i]); pago[i] = p; sal[i] -= p; caja -= p; });
      if (orden) for (const i of orden) { const p = Math.min(caja, sal[i]); if (p > 0) { pago[i] += p; sal[i] -= p; caja -= p; } }
      sal.forEach((s, i) => { if (s < .5) { sal[i] = 0; if (!fin[i]) fin[i] = k; } });
      const queda = sal.reduce((a, b) => a + b, 0);
      tabla.push({pago, total: pago.reduce((a, b) => a + b, 0), queda}); curva.push(queda);
      if (queda === 0) return {ok: true, meses: k, interes, tabla, fin, curva};
    }
    return {ok: false, curva, fin};
  }
  const ordenar = (ds, m) => ds.map((_, i) => i).sort((a, b) => m === 'nieve' ? ds[a].s - ds[b].s || ds[b].r - ds[a].r : ds[b].r - ds[a].r || ds[a].s - ds[b].s);

  function calcular() {
    guardar(); R = null;
    const neg = items.some(d => num(d.s) < 0 || num(d.r) < 0 || num(d.m) < 0) || num(f.elements.ext.value) < 0;
    if (neg) return error('Hay un número negativo. Escribe todos los montos y tasas en positivo.');
    const ds = items.map((d, i) => ({t: d.t.trim() || 'Deuda ' + (i + 1), s: num(d.s), r: num(d.r), m: num(d.m)})).filter(d => d.s > 0);
    if (!ds.length) return error('Anota al menos una deuda con cuánto debes, su tasa mensual y su cuota mínima.');
    const extra = num(f.elements.ext.value), pres = ds.reduce((a, d) => a + d.m, 0) + extra;
    if (!(pres > 0)) return error('Escribe la cuota mínima de tus deudas o cuánto puedes pagar al mes.');
    const alta = ds.find(d => d.r > 8);
    const res = {}; for (const m in MET) { const o = ordenar(ds, m); res[m] = {...simular(ds, extra, o), orden: o}; }
    if (!res.nieve.ok || !res.avalancha.ok) {
      const int1 = ds.reduce((a, d) => a + d.s * d.r / 100, 0);
      return error((pres <= int1 ? 'Con ' + clp(pres) + ' al mes no alcanzas a cubrir los intereses, que hoy son ' + clp(int1) + ' al mes: la deuda crece en vez de bajar.' : 'Con ' + clp(pres) + ' al mes la deuda no termina en 50 años.') +
        (alta ? ' Revisa la tasa de «' + alta.t + '»: ' + nf(alta.r) + ' % mensual es muy alta. ¿Pusiste la tasa anual? Divídela por 12.' : ' Prueba con un pago extra mayor y habla con cada institución para pedir una tasa más baja o un plazo que puedas pagar.'));
    }
    R = {ds, extra, pres, deuda: ds.reduce((a, d) => a + d.s, 0), nieve: res.nieve, avalancha: res.avalancha, min: simular(ds, 0, null), alta};
    pintar(); box.dataset.ok = '1';
  }
  function error(t) { R = null; $('#ddres').hidden = true; $('#ddplan').innerHTML = ''; $('.dd-acc').hidden = true; $('#ddmsg').className = 'msg bad'; $('#ddmsg').textContent = t; box.dataset.ok = '1'; }

  function pintar() {
    $('#ddres').hidden = false; $('.dd-acc').hidden = false;
    const P = R[metodo], N = R.nieve, A = R.avalancha, M = R.min, igual = N.orden.join() === A.orden.join();
    $('#ddbig').textContent = largo(P.meses);
    $('#ddsub').textContent = 'y quedas sin deudas en ' + fecha(P.meses) + ', pagando ' + clp(R.pres) + ' al mes';
    $('#ddelige').hidden = R.ds.length < 2;
    $('#ddmet').innerHTML = Object.entries(MET).map(([k, m]) => { const x = R[k], pri = Math.min(...x.fin);
      return `<button type="button" class="dd-m ${k}${k === metodo ? ' on' : ''}" data-m="${k}" aria-pressed="${k === metodo}"><span class="dd-mt">${m.e} ${m.t}${k === metodo ? ' ✓' : ''}</span><small>${m.d}</small>
        <b>${largo(x.meses)}</b><span>Intereses: <strong>${clp(x.interes)}</strong></span><span>${R.ds.length > 1 ? 'Primera deuda lista en el mes ' + pri : 'Total que pagas: ' + clp(R.deuda + x.interes)}</span></button>`; }).join('');
    // Mensaje principal
    const dif = Math.round(N.interes) - Math.round(A.interes), dm = N.meses - A.meses, pN = Math.min(...N.fin), pA = Math.min(...A.fin); let msg, tipo = '';
    if (R.ds.length === 1) msg = 'Con una sola deuda los dos métodos son iguales: todo lo que pongas de más va directo a bajarla.';
    else if (igual) msg = 'En tu caso los dos métodos dan el mismo orden: tu deuda más chica también es la más cara. No hay que elegir, parte por «' + R.ds[A.orden[0]].t + '».';
    else if (Math.round(dif) > 0) {
      msg = 'Avalancha te ahorra ' + clp(dif) + ' en intereses' + (dm > 0 ? ' y ' + meses(dm) : '') + '.' + (pN < pA ? ' Bola de nieve te da la primera deuda lista en el mes ' + pN + ' en vez del ' + pA + '.' : '') +
        (dif < R.deuda * .01 ? ' La diferencia es chica: elige el que te motive más a seguir.' : ' Si cumples el plan, conviene avalancha.');
    } else msg = 'Con estos números los dos métodos cuestan casi lo mismo. Elige el que te motive más a seguir.';
    if (M.ok) { const ai = Math.round(M.interes) - Math.round(P.interes), am = M.meses - P.meses; if (am > 0 || ai >= 1) { msg += ' Frente a pagar solo las cuotas mínimas, este plan ' + (am > 0 ? 'termina ' + largo(am) + ' antes y ' : '') + 'te ahorra ' + clp(ai) + ' en intereses.'; tipo = 'good'; } }
    else { msg += ' Ojo: pagando solo las cuotas mínimas hay al menos una deuda que no se termina nunca, porque la cuota no cubre sus intereses.'; tipo = 'good'; }
    if (R.alta) { msg = 'Revisa la tasa de «' + R.alta.t + '»: ' + nf(R.alta.r) + ' % mensual es muy alta. Si es la tasa anual, divídela por 12. ' + msg; tipo = 'bad'; }
    $('#ddmsg').className = 'msg ' + tipo; $('#ddmsg').textContent = msg;
    pintarPlan(P); dibujar();
  }

  function pintarPlan(P) {
    const ds = R.ds, abierto = !!$('#ddplan details[open]');
    // En el mismo mes pueden terminar varias: se respeta el orden de ataque
    const pasos = P.orden.slice().sort((a, b) => P.fin[a] - P.fin[b] || P.orden.indexOf(a) - P.orden.indexOf(b));
    const m1 = P.tabla[0];
    let h = `<p class="dd-t">${MET[metodo].e} Tu plan: así terminan tus deudas</p><ol class="dd-pasos">` + pasos.map((i, j) => `<li><b>${j + 1}</b><div><strong>${esc(ds[i].t)}</strong><small>${clp(ds[i].s)} al ${nf(ds[i].r)} % mensual</small></div><em>mes ${P.fin[i]}<small>${fecha(P.fin[i], true)}</small></em></li>`).join('') +
      `<li class="fin"><b>🎉</b><div><strong>¡Libre de deudas!</strong><small>${clp(R.pres)} al mes quedan para ti y tu ahorro</small></div><em></em></li></ol>`;
    h += `<p class="dd-t">El próximo mes paga esto</p><div class="rows">` + ds.map((d, i) => `<div><small>${esc(d.t)}${m1.pago[i] > d.m + .5 ? ' 🎯' : ''}</small><b>${clp(m1.pago[i])}</b></div>`).join('') + `<div><small>Total del mes</small><b>${clp(m1.total)}</b></div></div>`;
    // ¿Qué pasa si agrego un poco más?
    const pasoX = [10000, 30000, 50000].map(x => [x, simular(ds, R.extra + x, P.orden)]);
    h += `<p class="dd-t">¿Y si pagas un poco más?</p><div class="rows">` + pasoX.map(([x, s]) => { const g = P.meses - s.meses; return `<div><small>+ ${clp(x)} al mes</small><b>${g > 0 ? meses(g) + ' menos' : 'Mismo plazo'}</b><small>ahorras ${clp(Math.max(0, P.interes - s.interes))} en intereses</small></div>`; }).join('') + '</div>';
    h += `<details class="dd-det"${abierto ? ' open' : ''}><summary>Ver el plan mes a mes</summary><div class="dd-tab" tabindex="0" role="region" aria-label="Plan mes a mes"><table><thead><tr><th>Mes</th><th>Te queda</th>${ds.map(d => `<th>${esc(d.t)}</th>`).join('')}</tr></thead><tbody>` +
      P.tabla.map((t, k) => `<tr><td>${k + 1} · ${fecha(k + 1, true)}</td><td><b>${clp(t.queda)}</b></td>${t.pago.map((p, i) => `<td${P.fin[i] === k + 1 ? ' class="ok"' : ''}>${p >= .5 ? clp(p) + (P.fin[i] === k + 1 ? ' ✅' : '') : '—'}</td>`).join('')}</tr>`).join('') + '</tbody></table></div><small class="dd-nota">Cada columna es lo que pagas a esa deuda en el mes. ✅ = queda en cero. Los montos se redondean al peso.</small></details>';
    $('#ddplan').innerHTML = h;
  }

  function dibujar() {
    if (!R) return;
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 300, h = 230;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    const mx = Math.max(R.nieve.meses, R.avalancha.meses), T = R.min.ok ? Math.max(mx, Math.min(R.min.meses, mx * 2.5)) : mx * 1.5, L = 46, B = 26, ar = 14, W = w - L - 14, H = h - B - ar;
    const cm = R.min.curva.slice(0, Math.floor(T) + 1), top = Math.max(R.deuda, ...R.nieve.curva, ...R.avalancha.curva) * 1.05;
    const X = k => L + k / T * W, Y = v => ar + H - Math.min(v, top) / top * H;
    const eje = v => v >= 1e6 ? '$' + nf(Math.round(v / 1e5) / 10) + 'M' : v >= 1e4 ? '$' + Math.round(v / 1e3) + 'k' : '$' + Math.round(v);
    x.font = '12px Geist, system-ui, sans-serif'; x.lineWidth = 1; x.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) { const v = top * i / 4; x.strokeStyle = '#2a2c30'; x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(w - 14, Y(v)); x.stroke(); x.fillStyle = '#a3a7ad'; x.textAlign = 'right'; x.fillText(eje(v), L - 6, Y(v)); }
    const cada = [1, 2, 3, 6, 12, 24, 36, 60, 120, 240].find(c => T / c <= w / 75) || 240;
    x.textAlign = 'center'; for (let k = 0; k <= T; k += cada) x.fillText(k === 0 ? 'hoy' : 'mes ' + k, Math.min(X(k), w - 24), h - 11);
    const linea = (c, col, gr, dash) => { x.beginPath(); c.forEach((v, k) => k ? x.lineTo(X(k), Y(v)) : x.moveTo(X(k), Y(v))); x.strokeStyle = col; x.lineWidth = gr; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); };
    linea(cm, '#8b9098', 2, [5, 4]);
    for (const m of [metodo === 'nieve' ? 'avalancha' : 'nieve', metodo]) { linea(R[m].curva, MET[m].col, m === metodo ? 2.5 : 7); x.fillStyle = MET[m].col; x.beginPath(); x.arc(X(R[m].meses), Y(0), m === metodo ? 4 : 7, 0, 7); x.fill(); }
  }

  lista.addEventListener('input', e => { const fila = e.target.closest('.dd-fila'), k = e.target.dataset.k; if (!fila || !k) return; items[+fila.dataset.i][k] = e.target.value; calcular(); });
  lista.addEventListener('click', e => { const b = e.target.closest('.dd-x'); if (!b) return; items.splice(+b.closest('.dd-fila').dataset.i, 1); pintarLista(); calcular(); });
  $('#ddadd').addEventListener('click', () => { if (items.length >= 12) return; items.push({t: '', s: '', r: '', m: ''}); pintarLista(); calcular(); const t = lista.querySelectorAll('.dd-n'); t[t.length - 1].focus(); });
  $('#ddvacio').addEventListener('click', () => { items = [{t: '', s: '', r: '', m: ''}]; f.elements.ext.value = ''; pintarLista(); calcular(); });
  $('#ddreset').addEventListener('click', () => { cargarEjemplo(); pintarLista(); calcular(); });
  $('.dd-mas').addEventListener('click', e => { const b = e.target.closest('[data-mas]'); if (!b) return; f.elements.ext.value = Math.max(0, num(f.elements.ext.value) + +b.dataset.mas); calcular(); });
  $('#ddmet').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b || !R) return; metodo = b.dataset.m; guardar(); pintar(); $('#ddmet [data-m="' + metodo + '"]').focus({preventScroll: true}); });
  f.addEventListener('input', calcular); f.addEventListener('submit', e => e.preventDefault());
  const cp = $('#ddcopy');
  cp.addEventListener('click', async () => {
    if (!R) return; const P = R[metodo], pasos = P.orden.slice().sort((a, b) => P.fin[a] - P.fin[b] || P.orden.indexOf(a) - P.orden.indexOf(b));
    const txt = 'Mi plan para salir de deudas (' + MET[metodo].t.toLowerCase() + ')\nDebo hoy: ' + clp(R.deuda) + '\nPago al mes: ' + clp(R.pres) + '\nTermino en: ' + largo(P.meses) + ' (' + fecha(P.meses) + ')\nIntereses estimados: ' + clp(P.interes) + '\n\nOrden:\n' +
      pasos.map((i, j) => (j + 1) + '. ' + R.ds[i].t + ' (' + clp(R.ds[i].s) + '): lista en el mes ' + P.fin[i]).join('\n') + '\n\nEl próximo mes pago:\n' + R.ds.map((d, i) => '- ' + d.t + ': ' + clp(P.tabla[0].pago[i])).join('\n') + '\nCalculadoras RACHS';
    try { await navigator.clipboard.writeText(txt); cp.textContent = '✅ Copiado'; } catch (e) { cp.textContent = 'No se pudo copiar'; }
    setTimeout(() => cp.textContent = '📋 Copiar mi plan', 1800);
  });
  window.addEventListener('resize', dibujar);

  cargarEjemplo();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && Array.isArray(s.items)) { items = s.items.filter(Boolean).slice(0, 12).map(d => ({t: String(d.t ?? '').slice(0, 40), s: String(d.s ?? ''), r: String(d.r ?? ''), m: String(d.m ?? '')}));
      if (s.ext != null) f.elements.ext.value = s.ext; if (MET[s.metodo]) metodo = s.metodo; } } catch (e) {}
  pintarLista(); calcular();
})();
