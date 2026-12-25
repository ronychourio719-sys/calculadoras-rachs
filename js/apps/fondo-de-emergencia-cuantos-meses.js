// App: Fondo de emergencia, cuántos meses tengo cubiertos (Calculadoras RACHS)
(() => {
  const box = document.querySelector('[data-app="fondo-de-emergencia-cuantos-meses"]'); if (!box) return;
  const $ = s => box.querySelector(s), f = $('#fef'), lista = $('#felista'), imp = $('#feimp'), KEY = 'rachs-app-fondo-emergencia';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const clp = x => '$' + Math.round(x).toLocaleString('es-CL');
  const monto = s => { const x = parseFloat(s); return Number.isFinite(x) && x > 0 ? Math.min(x, 1e12) : 0; };
  const MODO = {i: ['Igual', 1], m: ['Mitad', .5], c: ['Corto', 0]}, METAS = [1, 3, 6, 9, 12];
  const EJEMPLO = [['Arriendo o dividendo', 350000, 'i'], ['Supermercado y feria', 180000, 'i'], ['Luz, agua, gas e internet', 70000, 'i'],
    ['Transporte', 50000, 'm'], ['Cuotas de créditos', 60000, 'i'], ['Salidas, ropa y suscripciones', 115000, 'c']];
  const GOLPES = [['🚗 Arreglo del auto', 300000], ['🧊 Refrigerador nuevo', 350000], ['📱 Celular roto', 200000]];
  const CAMPOS = {mano: '900000', lento: '600000', sigue: '0', ahorro: '80000'};
  let items = [], meta = 3, ultimo = null;

  // 2,19 meses -> "2 meses y 5 días" (meses de 30 días, siempre hacia abajo)
  function dura(m) {
    if (m >= 120) return 'más de 10 años';
    const d = Math.floor(m * 30 + 1e-6), a = Math.floor(d / 30), b = d % 30, ms = a + (a === 1 ? ' mes' : ' meses'), ds = b + (b === 1 ? ' día' : ' días');
    return a && b ? ms + ' y ' + ds : a ? ms : ds;
  }
  function fecha(k) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + k); return d.toLocaleDateString('es-CL', {month: 'long', year: 'numeric'}); }
  const espera = k => k > 600 ? 'más de 50 años' : k + (k === 1 ? ' mes' : ' meses') + ' (' + fecha(k) + ')';

  function filaHTML(it, i) {
    const nom = esc(it.t || 'gasto ' + (i + 1));
    return `<div class="fe-fila ${it.k}" data-i="${i}"><input class="fe-n" type="text" maxlength="40" value="${esc(it.t)}" placeholder="Nombre del gasto" aria-label="Nombre del gasto ${i + 1}">
      <button type="button" class="fe-x" aria-label="Quitar ${nom}">✕</button>
      <div class="fe-m"><span>$</span><input class="fe-v" type="number" inputmode="numeric" min="0" step="any" value="${esc(it.m)}" placeholder="0" aria-label="Monto mensual de ${nom}"></div>
      <div class="fe-seg" role="group" aria-label="En una emergencia, ${nom}">${Object.entries(MODO).map(([k, m]) => `<button type="button" data-k="${k}" aria-pressed="${it.k === k}">${m[0]}</button>`).join('')}</div></div>`;
  }
  const pintarLista = () => { lista.innerHTML = items.length ? items.map(filaHTML).join('') : '<p class="fe-ay">No hay gastos. Toca «Agregar gasto» para anotar el primero.</p>'; };
  function pintarGolpes() { $('#fegolpes').innerHTML = GOLPES.map(([t, v]) => `<button type="button" data-v="${v}" aria-pressed="${monto(imp.value) === v}">${t}<small>${clp(v)}</small></button>`).join(''); }
  function guardar() { const s = {items, meta, imp: imp.value}; for (const k in CAMPOS) s[k] = f.elements[k].value; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  function calcular() {
    guardar();
    const v = {}; for (const k in CAMPOS) v[k] = monto(f.elements[k].value);
    const golpe = monto(imp.value), total = v.mano + v.lento, fondo = Math.max(0, total - golpe);
    // El imprevisto se paga primero con lo que está a mano
    const mano = Math.max(0, v.mano - golpe);
    const hoy = items.reduce((s, i) => s + monto(i.m), 0), emer = items.reduce((s, i) => s + monto(i.m) * MODO[i.k][1], 0);
    const neto = Math.max(0, emer - v.sigue), netoHoy = Math.max(0, hoy - v.sigue);
    const neg = [...box.querySelectorAll('input[type=number]')].some(e => parseFloat(e.value) < 0);
    ultimo = {v, golpe, total, fondo, mano, hoy, emer, neto, netoHoy, meses: neto > 0 ? fondo / neto : null, neg};
    pintar(ultimo); box.dataset.ok = '1';
  }

  function pintar(R) {
    const big = $('#febig'), sub = $('#fesub'), det = $('#fedet'), m = $('#femsg');
    const aviso = (t, c) => { m.className = 'msg ' + c; m.textContent = t + (R.neg ? ' Los montos negativos se cuentan como $0.' : ''); };
    det.hidden = R.meses === null;
    if (!(R.hoy > 0)) { big.textContent = '—'; sub.textContent = ''; det.hidden = true; return aviso('Escribe cuánto gastas al mes en cada cosa para saber cuánto te dura tu ahorro. Si no te acuerdas, mira la cartola del mes pasado.', 'bad'); }
    if (R.meses === null) {
      big.textContent = 'Mes cubierto'; sub.textContent = 'sin tocar tu ahorro';
      return aviso(R.emer > 0 ? 'Los ingresos que seguirían llegando (' + clp(R.v.sigue) + ') alcanzan para tus gastos de emergencia (' + clp(R.emer) + '). Prueba con ese ingreso en 0 para ver qué pasaría si también se corta.'
        : 'Marcaste todos los gastos como «Corto». Casi nadie puede dejar de pagar comida, techo y cuentas: marca esos como «Igual» o «Mitad».', R.emer > 0 ? 'good' : 'bad');
    }
    const me = R.meses;
    big.textContent = R.fondo > 0 ? dura(me) : 'Sin fondo'; sub.textContent = R.fondo > 0 ? 'cubiertos si te quedas sin sueldo' : 'para cubrir tus gastos';
    // 12 casillas, una por mes
    const caja = $('#femeses');
    caja.setAttribute('aria-label', 'Tu ahorro cubre ' + dura(me) + ' de 12 meses dibujados');
    caja.innerHTML = Array.from({length: 12}, (_, i) => { const p = Math.max(0, Math.min(1, me - i)); return `<div class="${p >= 1 - 1e-9 ? 'ok' : p > 0 ? 'me' : ''}${i + 1 === meta ? ' meta' : ''}"><i style="height:${(p * 100).toFixed(0)}%"></i><b>${i + 1}</b>${i + 1 === meta ? '<small>meta</small>' : ''}</div>`; }).join('');
    // Comparación
    const comp = [['Recortando gastos (' + clp(R.emer) + ' al mes)', me, '#4fd08c'], ['Gastando igual que hoy (' + clp(R.hoy) + ' al mes)', R.fondo / R.netoHoy, '#e3b24f'], ['Recortando y solo con lo que sacas hoy mismo', R.mano / R.neto, '#8fb8ff']];
    const mx = Math.max(...comp.map(c => c[1]), 1e-9);
    $('#fecomp').innerHTML = comp.map(([t, x, c]) => `<div><span>${t}</span><b>${dura(x)}</b><p><i style="width:${(x / mx * 100).toFixed(1)}%;background:${c}"></i></p></div>`).join('');
    // Escalera
    $('#feesc').innerHTML = METAS.map(k => { const need = R.neto * k, falta = need - R.fondo, ok = falta <= .5;
      return `<button type="button" data-meta="${k}" aria-pressed="${k === meta}" class="${ok ? 'ok' : ''}"><b>${k} ${k === 1 ? 'mes' : 'meses'}</b><span>${clp(need)}</span><em>${ok ? '✅ Listo' : 'Faltan ' + clp(falta)}</em></button>`; }).join('');
    const need = R.neto * meta, falta = Math.max(0, need - R.fondo), listo = falta <= .5, mt = meta === 1 ? '1 mes' : meta + ' meses';
    const rows = [['Tu meta de ' + mt, clp(need)], ['Tienes', clp(R.fondo) + ' (' + Math.floor(Math.min(9.99, R.fondo / need) * 100 + 1e-6) + ' %)']];
    if (R.golpe > 0) rows.push(['El imprevisto te quita', dura(Math.min(R.golpe, R.total) / R.neto)]);
    if (!listo) {
      if (R.v.ahorro > 0) rows.push(['Guardando ' + clp(R.v.ahorro) + ' al mes llegas en', espera(Math.ceil(falta / R.v.ahorro - 1e-9))]);
      rows.push(['Para llegar en 6 meses, guarda', clp(Math.ceil(falta / 6)) + ' al mes'], ['Para llegar en 12 meses, guarda', clp(Math.ceil(falta / 12)) + ' al mes']);
    }
    $('#ferows').innerHTML = rows.map(r => `<div><small>${r[0]}</small><b>${r[1]}</b></div>`).join('');
    if (R.golpe > R.total) return aviso('El imprevisto cuesta más que todo tu ahorro: te faltarían ' + clp(R.golpe - R.total) + '. Ahí es donde muchas personas terminan endeudándose. Un primer escalón de 1 mes ya ayuda bastante.', 'bad');
    if (listo) return aviso('¡Meta de ' + mt + ' cumplida! ' + (meta < 12 ? 'Puedes tocar un escalón más alto, o empezar a usar lo que guardas para otras metas.' : 'Tienes un año cubierto.') + (R.mano < R.neto ? ' Ojo: a mano tienes menos de 1 mes de gastos; deja una parte donde la puedas sacar el mismo día.' : ''), 'good');
    if (me < 1) return aviso('Tu primer escalón es juntar 1 mes de gastos: ' + clp(R.neto) + '. Te faltan ' + clp(R.neto - R.fondo) + '. No importa partir de a poco; lo que más ayuda es guardar apenas te llega el sueldo.', 'bad');
    if (R.mano < R.neto) return aviso('A mano tienes menos de 1 mes de gastos. Aunque tengas más ahorro guardado, deja al menos ' + clp(R.neto) + ' donde lo puedas sacar el mismo día.', '');
    aviso('Vas bien: ya tienes más de 1 mes cubierto. Para llegar a ' + mt + ' te faltan ' + clp(falta) + '.' + (R.v.ahorro > 0 ? '' : ' Escribe cuánto puedes guardar al mes para saber cuándo llegas.'), '');
  }

  lista.addEventListener('input', e => { const fila = e.target.closest('.fe-fila'); if (!fila) return; const it = items[+fila.dataset.i];
    if (e.target.classList.contains('fe-n')) it.t = e.target.value; else if (e.target.classList.contains('fe-v')) it.m = e.target.value; calcular(); });
  lista.addEventListener('click', e => { const b = e.target.closest('button'), fila = e.target.closest('.fe-fila'); if (!b || !fila) return; const i = +fila.dataset.i;
    if (b.classList.contains('fe-x')) { items.splice(i, 1); pintarLista(); }
    else { items[i].k = b.dataset.k; fila.className = 'fe-fila ' + b.dataset.k; for (const o of fila.querySelectorAll('.fe-seg button')) o.setAttribute('aria-pressed', o === b); }
    calcular(); });
  $('#feadd').addEventListener('click', () => { if (items.length >= 30) return; items.push({t: '', m: '', k: 'i'}); pintarLista(); calcular(); const t = lista.querySelectorAll('.fe-n'); t[t.length - 1].focus(); });
  $('#fevacio').addEventListener('click', () => { items = EJEMPLO.map(([t, , k]) => ({t, m: '', k})); for (const k in CAMPOS) f.elements[k].value = ''; imp.value = ''; pintarLista(); pintarGolpes(); calcular(); f.elements.mano.focus(); });
  function ejemplo() { items = EJEMPLO.map(([t, m, k]) => ({t, m: String(m), k})); for (const k in CAMPOS) f.elements[k].value = CAMPOS[k]; imp.value = '0'; meta = 3; }
  $('#fereset').addEventListener('click', () => { ejemplo(); pintarLista(); pintarGolpes(); calcular(); });
  $('#fegolpes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; imp.value = b.getAttribute('aria-pressed') === 'true' ? '0' : b.dataset.v;
    for (const o of box.querySelectorAll('#fegolpes button')) o.setAttribute('aria-pressed', monto(imp.value) === +o.dataset.v); calcular(); });
  imp.addEventListener('input', () => { for (const o of box.querySelectorAll('#fegolpes button')) o.setAttribute('aria-pressed', monto(imp.value) === +o.dataset.v); calcular(); });
  $('#feesc').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; meta = +b.dataset.meta; calcular(); $('#feesc [data-meta="' + meta + '"]').focus({preventScroll: true}); });
  f.addEventListener('input', calcular); f.addEventListener('submit', e => e.preventDefault());
  const cp = $('#fecopy');
  cp.addEventListener('click', async () => {
    const R = ultimo; let t = 'Primero escribe tus gastos';
    if (R && R.hoy > 0) {
      const txt = 'Mi fondo de emergencia\n' + $('#febig').textContent + ' ' + $('#fesub').textContent + '\nAhorro disponible: ' + clp(R.fondo) + '\nGastos en emergencia: ' + clp(R.emer) + ' al mes (hoy gasto ' + clp(R.hoy) + ')\n' +
        (R.meses === null ? '' : [...box.querySelectorAll('#ferows > div')].map(d => '- ' + d.children[0].textContent + ': ' + d.children[1].textContent).join('\n') + '\n') + 'Calculadoras RACHS';
      try { await navigator.clipboard.writeText(txt); t = '✅ Copiado'; } catch (e) { t = 'No se pudo copiar'; }
    }
    cp.textContent = t; setTimeout(() => { cp.textContent = '📋 Copiar mi plan'; }, 1800);
  });

  ejemplo();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && Array.isArray(s.items)) { items = s.items.filter(i => i && MODO[i.k]).slice(0, 30).map(i => ({t: String(i.t || '').slice(0, 40), m: String(i.m ?? ''), k: i.k}));
      for (const k in CAMPOS) if (s[k] != null) f.elements[k].value = s[k]; if (s.imp != null) imp.value = s.imp; if (METAS.includes(s.meta)) meta = s.meta; } } catch (e) {}
  pintarLista(); pintarGolpes(); calcular();
})();
