// App: Planificador de cuenta de fondeo día a día (Calculadoras RACHS)
(() => {
  const box = document.querySelector('[data-app="planificador-cuenta-de-fondeo"]'); if (!box) return;
  const $ = s => box.querySelector(s), f = $('#cff'), cv = $('#cfcv'), KEY = 'rachs-app-fondeo', MAXD = 250;
  const nf = (x, d = 2) => x.toLocaleString('es-CL', {maximumFractionDigits: d});
  const usd = x => (x < 0 ? '−' : '') + 'US$' + Math.abs(x).toLocaleString('es-CL', {minimumFractionDigits: Math.abs(x) % 1 > .004 && Math.abs(x) % 1 < .996 ? 2 : 0, maximumFractionDigits: 2});
  const sig = x => (x > 0 ? '+' : '') + usd(x);
  const cen = x => Math.round(x * 100) / 100;
  const pl = (k, s, p) => nf(k, 0) + ' ' + (k === 1 ? s : p);
  const DEF = {cta: '50000', obj: '3000', max: '2000', tipo: 'tope', dia: '1000', pausa: 'falla', cons: '50', min: '5', rie: '150', ops: '2', plan: '20'};
  const EJ = [320, -150, 450, -300, 280];
  let dias = [], ejemplo = true, R = null;

  const leer = () => { const v = {}; for (const k in DEF) { const s = f.elements[k].value; v[k] = k === 'tipo' || k === 'pausa' ? s : parseFloat(s); } for (const k of ['dia', 'cons', 'min']) if (Number.isNaN(v[k])) v[k] = 0; for (const k of ['min', 'ops', 'plan']) v[k] = Math.floor(v[k]); return v; };
  const poner = c => { for (const k in DEF) { f.elements[k].value = c[k] ?? DEF[k]; if (f.elements[k].value === '' && (k === 'tipo' || k === 'pausa')) f.elements[k].value = DEF[k]; } };
  const guardar = () => { try { const c = {}; for (const k in DEF) c[k] = f.elements[k].value; localStorage.setItem(KEY, JSON.stringify({c, dias, ejemplo})); } catch (e) {} };

  function validar(v) {
    if (!(v.cta > 0)) return 'Escribe el tamaño de la cuenta (por ejemplo 50000).';
    if (!(v.obj > 0)) return 'Escribe el objetivo de ganancia en dólares (por ejemplo 3000).';
    if (!(v.max > 0 && v.max < v.cta)) return 'La pérdida máxima debe ser mayor que 0 y menor que la cuenta.';
    if (v.dia < 0 || v.min < 0) return 'El límite diario y el mínimo de días no pueden ser negativos.';
    if (!(v.cons >= 0 && v.cons <= 100)) return 'La consistencia va entre 0 y 100 %. Si tu cuenta no tiene esa regla, pon 0.';
    if (!(v.rie > 0)) return 'Escribe cuánto arriesgas por operación en dólares (por ejemplo 150).';
    if (!(v.ops >= 1 && v.ops <= 50)) return 'Escribe cuántas pérdidas te permites por día (entre 1 y 50).';
    if (!(v.plan >= 1 && v.plan <= MAXD)) return 'Los días de tu plan deben estar entre 1 y ' + MAXD + '.';
  }
  const piso = (v, pico) => v.tipo === 'fija' ? v.cta - v.max : v.tipo === 'tope' ? Math.min(v.cta, pico - v.max) : pico - v.max;
  const metaDe = (v, mejor) => Math.max(v.obj, v.cons > 0 ? cen(mejor / (v.cons / 100)) : 0);

  // Recorre los días en orden. Si la cuenta se pierde o la meta se cumple, se detiene ahí.
  function recorrer(v, ds) {
    let s = v.cta, pico = v.cta, mejor = 0, fin = null, n = 0; const saldos = [s], pisos = [piso(v, pico)], pausas = [];
    for (const d of ds) {
      const p = piso(v, pico); s = cen(s + d); n++; pico = Math.max(pico, s); mejor = Math.max(mejor, d);
      saldos.push(s); pisos.push(piso(v, pico));
      if (s <= p) { fin = {t: 'piso', dia: n, p}; break; }
      if (v.dia > 0 && d <= -v.dia) { if (v.pausa === 'falla') { fin = {t: 'diario', dia: n}; break; } pausas.push(n); }
      if (s - v.cta >= metaDe(v, mejor) && n >= v.min) { fin = {t: 'ok', dia: n}; break; }
    }
    return {s, pico, mejor, n, fin, saldos, pisos, pausas, piso: piso(v, pico), meta: metaDe(v, mejor)};
  }
  function analizar(v, ds) {
    const r = recorrer(v, ds); r.gan = cen(r.s - v.cta); r.falta = Math.max(0, cen(r.meta - r.gan)); r.colchon = cen(r.s - r.piso);
    r.quedan = Math.max(0, v.plan - r.n); r.divide = Math.max(1, r.quedan, v.min - r.n); r.ritmo = r.falta / r.divide; r.rr = r.ritmo / v.rie;
    r.aguanta = Math.max(0, Math.ceil(r.colchon / v.rie - 1e-9) - 1);
    // Operaciones perdedoras de hoy sin tocar el límite diario ni el piso
    const tope = v.dia > 0 ? Math.min(v.dia, r.colchon) : r.colchon;
    r.ops = Math.max(0, Math.min(v.ops, Math.ceil(tope / v.rie - 1e-9) - 1)); r.stop = r.ops * v.rie;
    r.luz = r.ops === 0 || r.aguanta < 5 || r.rr > 3 ? 'rojo' : r.aguanta < 8 || r.rr > 1.5 || r.ops < v.ops ? 'amarillo' : 'verde';
    return r;
  }

  function pintar() {
    guardar();
    const v = leer(), err = validar(v), ok = !err;
    $('#cfej').hidden = !ejemplo; $('#cfres').hidden = !ok; $('#cfcopy').hidden = !ok; $('#cfmas').hidden = !ok;
    $('#cfsum').textContent = ok ? 'Cuenta ' + usd(v.cta) + ' · objetivo ' + usd(v.obj) + ' · pérdida máxima ' + usd(v.max) + (v.dia > 0 ? ' · diaria ' + usd(v.dia) : '') : 'Falta completar un dato';
    R = null; box.dataset.ok = '1';
    if (!ok) { chips(null); mensaje(err, 'bad'); $('#cfcfg').open = true; return; }
    const r = R = {v, ...analizar(v, dias)}; chips(r);
    const luz = $('#cfluz'), fin = r.fin && r.fin.t, seg = [];
    const big = (a, b) => { $('#cfbig').textContent = a; $('#cfsub').textContent = b; };
    $('#cfcopy').hidden = !!fin; $('#cfmas').hidden = !!fin;
    const av = Math.max(0, Math.min(1, r.gan / r.meta)); $('#cfbar').style.width = (av * 100).toFixed(1) + '%';
    $('#cfbart').textContent = 'Llevas ' + sig(r.gan) + ' de ' + usd(r.meta) + ' (' + nf(Math.max(0, r.gan / r.meta * 100), 0) + ' %)';
    let rows = [['Saldo actual', usd(r.s)], ['Piso que no puedes tocar', usd(r.piso)]], tipo = '';
    if (fin === 'ok') {
      luz.className = 'cf-luz verde'; luz.textContent = '🏁 Meta cumplida en el día ' + r.fin.dia; big(sig(r.gan), 'de ganancia, con las reglas que escribiste');
      rows.push(['Mejor día', sig(r.mejor)], ['Días operados', nf(r.n, 0)]);
      seg.push('Según estos números cumpliste el objetivo' + (v.cons > 0 ? ', la consistencia' : '') + ' y los días mínimos. Confírmalo en el panel de tu empresa antes de operar de nuevo: seguir arriesgando no te suma nada.'); tipo = 'good';
    } else if (fin) {
      luz.className = 'cf-luz rojo'; luz.textContent = '⛔ Regla rota en el día ' + r.fin.dia; big(usd(r.s), 'fue el saldo de cierre de ese día');
      rows = [['Saldo de cierre', usd(r.s)], fin === 'piso' ? ['Piso de ese día', usd(r.fin.p)] : ['Límite diario', usd(v.dia)], ['Resultado del día', sig(dias[r.fin.dia - 1])]];
      seg.push(fin === 'piso' ? 'Ese cierre tocó el piso de pérdida máxima. ' : 'Ese día se perdió el límite diario completo. ', 'Si fue un error al anotar, borra el día con la ✕. Si pasó de verdad, revisa qué ocurrió antes de pagar otra evaluación: comprar una al tiro para recuperarse suele repetir el mismo error.'); tipo = 'bad';
    } else {
      luz.className = 'cf-luz ' + r.luz; luz.textContent = {verde: '🟢 Vas con espacio', amarillo: '🟡 Con cuidado', rojo: '🔴 Frena y ajusta'}[r.luz];
      if (r.ops) big(usd(r.stop), 'es tu tope de pérdida para hoy (' + pl(r.ops, 'operación', 'operaciones') + ' de ' + usd(v.rie) + ')'); else big('No operes', 'con este riesgo: una sola pérdida rompe una regla');
      rows.push(['Colchón hasta el piso', usd(r.colchon)], ['Pérdidas seguidas que aguantas', nf(r.aguanta, 0) + ' de ' + usd(v.rie)], ['Te falta para la meta', usd(r.falta)],
        ['Ritmo necesario', r.falta ? usd(r.ritmo) + ' por día (' + nf(r.rr) + ' R)' : 'Ya llegaste al monto'], ['Días que quedan en tu plan', r.quedan + ' de ' + v.plan]);
      if (v.cons > 0) rows.push(['Mejor día sin subir la meta', 'hasta ' + usd(cen(r.meta * v.cons / 100))]);
      if (!r.ops) seg.push('Baja el riesgo por operación a menos de ' + usd(v.dia > 0 ? Math.min(v.dia, r.colchon) : r.colchon) + ', idealmente mucho menos.');
      else if (r.ops < v.ops) seg.push('Querías permitirte ' + pl(v.ops, 'pérdida', 'pérdidas') + ', pero eso tocaría un límite. Hoy, máximo ' + r.ops + '.');
      if (r.ops && r.aguanta < 8) seg.push('Tu colchón solo aguanta ' + pl(r.aguanta, 'pérdida seguida', 'pérdidas seguidas') + '. Reducir el riesgo por operación te da más vida.');
      if (r.falta && r.n >= v.plan) seg.push('Se acabaron los días de tu plan. Si tu evaluación no tiene plazo, agrega días con el botón de abajo en vez de apurarte.');
      else if (r.falta && r.rr > 1.5) seg.push('El ritmo pide ' + nf(r.rr) + ' R por día, que es exigente. Si puedes, date más días; no subas el riesgo.');
      if (!r.falta && r.n < v.min) seg.push('Ya tienes el monto. Te faltan ' + pl(v.min - r.n, 'día operado', 'días operados') + ' para el mínimo: cuida lo ganado y opera pequeño, si operas.');
      if (r.meta > v.obj) seg.push('Tu mejor día (' + sig(r.mejor) + ') subió la meta de ' + usd(v.obj) + ' a ' + usd(r.meta) + ' por la regla de consistencia.');
      if (r.pausas.length) seg.push('Tocaste el límite diario en ' + (r.pausas.length === 1 ? 'el día ' : 'los días ') + r.pausas.join(', ') + '.');
      if (!seg.length) seg.push('Si llegas al tope de hoy, cierra la plataforma y vuelve mañana. El ritmo es un promedio, no una obligación.');
      tipo = r.luz === 'rojo' ? 'bad' : '';
    }
    $('#cfrows').innerHTML = rows.map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('');
    mensaje(seg.join(' '), tipo); extra(r); dibujar();
  }
  const mensaje = (t, c) => { $('#cfmsg').className = 'msg ' + c; $('#cfmsg').textContent = t; };

  function chips(r) {
    $('#cflab').textContent = '¿Cómo cerró el día ' + (dias.length + 1) + '?';
    $('#cfchips').innerHTML = dias.map((d, i) => `<span class="${d > 0 ? 'g' : d < 0 ? 'p' : ''}${r && r.fin && i >= r.fin.dia ? ' off' : ''}"><small>Día ${i + 1}</small><b>${sig(d)}</b><button type="button" data-x="${i}" aria-label="Borrar el día ${i + 1}">✕</button></span>`).join('') || '<p>Todavía no hay días anotados. Al terminar tu sesión, escribe el resultado del día con comisiones incluidas.</p>';
  }

  function extra(r) {
    const e = $('#cfextra'), abierto = !!e.querySelector('details[open]'); if (r.fin) { e.innerHTML = ''; return; }
    const v = r.v; let h = '';
    const caso = (t, d) => { const x = analizar(v, [...dias, d]);
      const y = x.fin ? (x.fin.t === 'ok' ? 'Cumples la meta' : 'Rompes una regla') : 'Colchón ' + usd(x.colchon) + ' · ' + (x.falta ? usd(x.ritmo) + ' por día' : 'solo faltan días');
      return `<div class="cf-caso"><span>${t} <b class="${d < 0 ? 'p' : 'g'}">${sig(d)}</b></span><em>${y}</em></div>`; };
    if (r.stop) h += '<p class="cf-t">¿Cómo quedarías mañana?</p>' + caso('Si hoy pierdes tu tope', -r.stop) + (r.ritmo ? caso('Si hoy ganas el ritmo', cen(r.ritmo)) : '') + caso('Si hoy ganas 2 R', 2 * v.rie);
    if (r.falta) {
      let s = r.s, pico = r.pico; const filas = [];
      for (let i = 1; i <= r.divide; i++) { const p = piso(v, pico); s = r.s + r.falta * i / r.divide; pico = Math.max(pico, s); filas.push(`<tr><td>Día ${r.n + i}</td><td>${usd(cen(s))}</td><td>${usd(cen(p))}</td><td>${usd(cen(s - r.falta / r.divide - p))}</td></tr>`); }
      h += `<details class="cf-det"${abierto ? ' open' : ''}><summary>Ver la ruta de los días que faltan</summary><div class="cf-tab" tabindex="0" role="region" aria-label="Ruta día a día"><table><thead><tr><th>Día</th><th>Cierre</th><th>Piso</th><th>Colchón</th></tr></thead><tbody>${filas.join('')}</tbody></table></div><small>Piso y colchón al empezar cada día. Es una ruta pareja de referencia. Tus días reales van a subir y bajar, y la ruta se recalcula cada vez que anotas uno.</small></details>`;
    }
    e.innerHTML = h;
  }

  function dibujar() {
    if (!R) return;
    const r = R, v = r.v, dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 300, h = 240;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    const T = r.fin ? Math.max(r.n, 1) : r.n + r.divide, meta = v.cta + r.meta;
    let lo = Math.min(...r.saldos, ...r.pisos), hi = Math.max(meta, ...r.saldos); const m = (hi - lo) * .07; lo -= m; hi += m;
    const L = 58, W = w - L - 14, H = h - 40, X = k => L + k / T * W, Y = s => 14 + H - (s - lo) / (hi - lo) * H;
    x.font = '12px Geist, system-ui, sans-serif'; x.textBaseline = 'middle'; x.lineWidth = 1;
    const bruto = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(bruto)), paso = [1, 2, 2.5, 5, 10].map(a => a * mag).find(a => a >= bruto);
    for (let s = Math.ceil(lo / paso) * paso; s <= hi; s += paso) { x.strokeStyle = '#2a2c30'; x.beginPath(); x.moveTo(L, Y(s)); x.lineTo(w - 14, Y(s)); x.stroke(); x.fillStyle = '#a3a7ad'; x.textAlign = 'right'; x.fillText(nf(s, 0), L - 6, Y(s)); }
    const cada = [1, 2, 5, 10, 20, 50, 100].find(c => T / c <= w / 65) || 200; x.fillStyle = '#a3a7ad'; x.textAlign = 'center';
    for (let k = 0; k <= T; k += cada) x.fillText(k ? 'día ' + k : 'inicio', Math.min(X(k), w - 22), h - 11);
    const linea = (pts, col, gr, dash) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(X(a), Y(b)) : x.moveTo(X(a), Y(b))); x.strokeStyle = col; x.lineWidth = gr; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); };
    linea([[0, meta], [T, meta]], '#4fd08c', 2);
    const esc = []; r.pisos.forEach((p, i) => { if (i) esc.push([i, r.pisos[i - 1]]); esc.push([i, p]); }); if (!r.fin) esc.push([T, r.piso]); linea(esc, '#ff8a80', 2);
    if (!r.fin && r.falta) linea([[r.n, r.s], [T, meta]], '#8b9098', 2, [5, 4]);
    linea(r.saldos.map((s, i) => [i, s]), '#e3b24f', 2.5);
    x.fillStyle = '#e3b24f'; const pr = r.n > 40 ? 0 : 3; r.saldos.forEach((s, i) => { x.beginPath(); x.arc(X(i), Y(s), i === r.n ? 5 : pr, 0, 7); x.fill(); });
  }

  const aviso = t => { $('#cfav').textContent = t; };
  $('#cfd').addEventListener('submit', e => { e.preventDefault(); aviso('Toca «Gané» o «Perdí» para anotar el día.'); });
  $('#cfmonto').addEventListener('input', () => aviso(''));
  $('.cf-gp').addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (!b) return; const s = +b.dataset.s, i = $('#cfmonto'), m = cen(Math.abs(parseFloat(i.value)));
    if (s && !(m > 0)) { aviso('Primero escribe el monto en dólares.'); i.focus(); return; }
    if (m > 1e8) { aviso('Ese monto es demasiado grande. Revísalo.'); return; }
    if (R && R.fin) { aviso(R.fin.t === 'ok' ? 'La meta ya está cumplida. Para otra cuenta, toca «Empezar de nuevo».' : 'La cuenta ya rompió una regla. Borra el día equivocado o toca «Empezar de nuevo».'); return; }
    if (dias.length >= MAXD) { aviso('Llegaste al máximo de ' + MAXD + ' días.'); return; }
    if (ejemplo) { aviso('Estás en el ejemplo. Para anotar tus propios días, toca «Empezar mi plan».'); }
    dias.push(s ? s * m : 0); i.value = ''; pintar();
    if (!ejemplo) aviso('Día ' + dias.length + ' anotado: ' + sig(dias[dias.length - 1]) + '.');
  });
  $('#cfchips').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; dias.splice(+b.dataset.x, 1); aviso(''); pintar(); });
  const nuevo = () => { dias = []; ejemplo = false; aviso(''); $('#cfcfg').open = true; boton(); pintar(); $('#cfcfg').scrollIntoView({block: 'start'}); };
  const boton = () => { $('#cfreset').textContent = ejemplo ? 'Restablecer ejemplo' : 'Empezar de nuevo'; };
  $('#cfnuevo').addEventListener('click', nuevo);
  $('#cfreset').addEventListener('click', () => {
    if (ejemplo) { poner(DEF); dias = EJ.slice(); aviso(''); pintar(); return; }
    if (!dias.length || confirm('¿Borrar los días anotados y empezar de nuevo? Tus reglas se mantienen.')) nuevo();
  });
  $('#cfmas').addEventListener('click', () => { const p = leer().plan; f.elements.plan.value = Math.min(MAXD, Math.max(p, dias.length) + 5); pintar(); });
  f.addEventListener('input', pintar); f.addEventListener('submit', e => e.preventDefault());
  const cp = $('#cfcopy');
  cp.addEventListener('click', async () => {
    if (!R || R.fin) return; const r = R, v = r.v;
    const txt = 'Mi plan para el día ' + (r.n + 1) + '\nSaldo: ' + usd(r.s) + '\nPiso: ' + usd(r.piso) + ' (colchón ' + usd(r.colchon) + ')\n' + (r.ops ? 'Tope de pérdida de hoy: ' + usd(r.stop) + ' (' + pl(r.ops, 'operación', 'operaciones') + ' de ' + usd(v.rie) + ')' : 'Hoy no opero con este riesgo: una pérdida rompe una regla') +
      '\nMe falta para la meta: ' + usd(r.falta) + (r.falta ? '\nRitmo promedio: ' + usd(r.ritmo) + ' por día (no es obligación)' : '') + '\nSi llego al tope, cierro y vuelvo mañana.\nCalculadoras RACHS';
    try { await navigator.clipboard.writeText(txt); cp.textContent = '✅ Copiado'; } catch (e) { cp.textContent = 'No se pudo copiar'; }
    setTimeout(() => cp.textContent = '📋 Copiar mi plan de hoy', 1800);
  });
  window.addEventListener('resize', dibujar);

  poner(DEF); dias = EJ.slice();
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && Array.isArray(s.dias)) { dias = s.dias.filter(Number.isFinite).slice(0, MAXD); ejemplo = !!s.ejemplo; if (s.c) poner(s.c); } } catch (e) {}
  boton(); pintar();
})();
