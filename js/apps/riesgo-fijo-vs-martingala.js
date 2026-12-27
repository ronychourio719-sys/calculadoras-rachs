// App: Riesgo fijo vs. martingala (Calculadoras RACHS)
(() => {
  const box = document.querySelector('[data-app="riesgo-fijo-vs-martingala"]'); if (!box) return;
  const $ = s => box.querySelector(s), f = $('#maf'), cv = $('#macv'), KEY = 'rachs-app-martingala', SIMS = 1000;
  const loc = 'es-CL', n = (x, d = 1) => x.toLocaleString(loc, {maximumFractionDigits: d});
  const usd = x => (x < 0 ? '−' : '') + 'US$' + n(Math.abs(x), Math.abs(x) < 1000 && Math.abs(x) % 1 > .004 ? 2 : 0), pct = (x, d = 1) => n(x * 100, d) + ' %';
  const veces = (k, a, b) => n(k, 0) + ' ' + (k === 1 ? a : b);
  let P = null, G = null, conteo = {id: '', j: 0, q: 0}, ultimo = null;

  // Una cuenta: saldo, próxima apuesta y si todavía puede seguir su plan
  const cuenta = () => ({s: P.cap, ap: P.b, viva: true, q: 0});
  function jugar(c, gana, mu, i) {
    if (!c.viva) return;
    if (gana) { c.s += c.ap * P.rw; c.ap = P.b; } else { c.s -= c.ap; c.ap *= mu; }
    if (c.ap > c.s + 1e-6) { c.viva = false; c.q = i; }
  }
  function leer() {
    const v = {}; for (const e of f.elements) if (e.name) v[e.name] = parseFloat(e.value);
    const N = Math.round(v.ops);
    if (!(v.cap > 0 && v.cap <= 1e12)) return 'Escribe un capital inicial mayor que 0.';
    if (!(v.rp > 0 && v.rp <= 50)) return 'El riesgo de la primera operación debe ser mayor que 0 y hasta 50 %.';
    if (!(v.wr >= 1 && v.wr <= 99)) return 'El porcentaje de acierto debe estar entre 1 y 99 %.';
    if (!(v.rw > 0 && v.rw <= 20)) return 'La ganancia cuando aciertas debe ser mayor que 0 y hasta 20 veces el riesgo.';
    if (!(N >= 10 && N <= 1000)) return 'Elige entre 10 y 1.000 operaciones por partida.';
    P = {cap: v.cap, b: v.cap * v.rp / 100, rp: v.rp, p: v.wr / 100, rw: v.rw, mu: v.mu, N}; return '';
  }
  // Cuántas pérdidas seguidas, partiendo de cero, dejan a la martingala sin plata para la siguiente
  function escalera() {
    const m = cuenta(), x = cuenta(), filas = [];
    for (let i = 1; i <= 60 && m.viva; i++) { const ap = m.ap; jugar(m, false, P.mu, i); jugar(x, false, 1, i); filas.push({i, ap, m: m.s, x: x.s}); }
    return {filas, k: filas.length, sig: m.ap, queda: m.s, viva: m.viva};
  }
  // Probabilidad exacta de ver al menos una racha de k pérdidas en N operaciones
  function probRacha(k) {
    let est = Array(k).fill(0), pr = 0; est[0] = 1;
    for (let i = 0; i < P.N; i++) { const s = Array(k).fill(0);
      for (let j = 0; j < k; j++) { s[0] += est[j] * P.p; if (j + 1 === k) pr += est[j] * (1 - P.p); else s[j + 1] += est[j] * (1 - P.p); } est = s; }
    return pr;
  }

  function nueva() { G = {i: 0, x: cuenta(), m: cuenta(), hx: [P.cap], hm: [P.cap], res: [], truco: false, listo: false}; pintarJuego(); }
  function operar(veces, forzar) {
    if (!P || !G) return;
    for (let t = 0; t < veces && G.i < P.N; t++) {
      const gana = forzar ? false : Math.random() < P.p; G.i++; if (forzar) G.truco = true;
      jugar(G.x, gana, 1, G.i); jugar(G.m, gana, P.mu, G.i); G.hx.push(G.x.s); G.hm.push(G.m.s); G.res.push(gana);
    }
    if (G.i >= P.N && !G.listo) { G.listo = true; if (!G.truco) { conteo.j++; if (!G.m.viva) conteo.q++; guardar(); } }
    pintarJuego();
  }

  function tarjeta(nom, c) {
    const d = c.s / P.cap - 1;
    return `<b>${nom}</b><strong>${usd(c.s)}</strong><span class="${d >= 0 ? 'mas' : 'menos'}">${d >= 0 ? '+' : '−'}${pct(Math.abs(d))}</span>
      <small>${!c.viva ? '💥 Sin plata para seguir desde la operación ' + c.q : G.listo ? '🏁 Terminó la partida' : 'Próximo riesgo: <em>' + usd(c.ap) + '</em> (' + pct(c.ap / c.s) + ' de la cuenta)'}</small>`;
  }
  function pintarJuego() {
    $('#mafijo').innerHTML = tarjeta('Riesgo fijo', G.x); $('#mamart').innerHTML = tarjeta('Martingala', G.m);
    $('#mamart').classList.toggle('rota', !G.m.viva); $('#mafijo').classList.toggle('rota', !G.x.viva);
    $('#mahist').innerHTML = `<span>Operación ${G.i} de ${P.N}</span>` + G.res.slice(-12).map(r => `<i class="${r ? 'g' : 'p'}" aria-label="${r ? 'ganada' : 'perdida'}">${r ? '✓' : '✕'}</i>`).join('');
    for (const id of ['#mauno', '#madiez', '#mafin', '#maperder']) $(id).disabled = G.listo;
    let r = 0; for (let i = G.res.length - 1; i >= 0 && !G.res[i]; i--) r++;
    const m = $('#mamsg'), di = (t, c) => { m.className = 'msg ' + c; m.textContent = t; };
    if (!G.i) di('Toca «Operar» y compara cuánto arriesga cada cuenta. Después prueba «Forzar una pérdida» varias veces.', '');
    else if (!G.m.viva) di('La martingala quedó con ' + usd(G.m.s) + ' y su plan le pedía arriesgar ' + usd(G.m.ap) + ': no le alcanza. ' + (G.x.viva ? 'Con la misma suerte, la cuenta de riesgo fijo ' + (G.listo ? 'terminó con ' : 'sigue operando con ') + usd(G.x.s) + '.' : 'El riesgo fijo tampoco aguantó: el riesgo por operación es demasiado alto.'), 'bad');
    else if (!G.x.viva) di('La cuenta de riesgo fijo se quedó sin plata: con ese porcentaje de acierto o ese riesgo, el sistema no aguanta.', 'bad');
    else if (G.listo) di(G.m.s > G.x.s ? 'Esta vez la martingala terminó arriba. Por eso engaña: funciona hasta que llega la racha mala. Juega varias partidas y mira el paso 3.' : 'La martingala llegó al final, pero no superó al riesgo fijo.', '');
    else if (r >= 2) di('Van ' + r + ' pérdidas seguidas. La martingala ahora arriesga ' + usd(G.m.ap) + '; el riesgo fijo sigue en ' + usd(G.x.ap) + '.', G.m.ap / G.m.s > .1 ? 'bad' : '');
    else di(G.res[G.res.length - 1] ? 'Ganada. La martingala vuelve a su riesgo inicial.' : 'Perdida. La martingala sube su riesgo para recuperar.', G.res[G.res.length - 1] ? 'good' : '');
    $('#maconteo').textContent = (conteo.j ? 'Con estos datos has completado ' + veces(conteo.j, 'partida', 'partidas') + ' y la martingala se quedó sin plata en ' + n(conteo.q, 0) + '.' : 'Completa partidas para llevar la cuenta de cuántas veces se queda sin plata la martingala.') + (G.truco ? ' Esta partida no se cuenta porque forzaste pérdidas.' : '');
    dibujar();
  }
  function pintarEscalera() {
    const e = escalera(), pr = e.viva ? 0 : probRacha(e.k), fin = e.filas[e.k - 1], ver = e.filas.length > 14 ? [...e.filas.slice(0, 6), null, ...e.filas.slice(-6)] : e.filas;
    $('#maesc').innerHTML = ver.map(r => r ? `<tr><td>${r.i}ª</td><td>${usd(r.ap)}</td><td>${usd(r.m)}</td><td>${usd(r.x)}</td></tr>` : '<tr><td colspan="4">…</td></tr>').join('') +
      (e.viva ? '' : `<tr class="fin"><td>${e.k + 1}ª</td><td>${usd(e.sig)}</td><td colspan="2">💥 No alcanza: quedan ${usd(e.queda)}</td></tr>`);
    const m = $('#maescmsg'); m.className = 'msg bad';
    m.textContent = e.viva ? 'Con un riesgo tan chico la escalera es muy larga, pero igual tiene final.' :
      veces(e.k, 'pérdida', 'pérdidas seguidas') + (e.k === 1 ? ' basta' : ' bastan') + ' para perder ' + pct(1 - fin.m / P.cap) + ' de la cuenta y quedar sin plata para seguir. La probabilidad de ver una racha así en ' + n(P.N, 0) + ' operaciones es ' + (pr > .999 ? 'más de 99,9 %' : pr < .001 ? 'menos de 0,1 %' : pct(pr)) + '.';
    ultimo = {e, pr};
  }
  function simular() {
    if (!P) return;
    const X = [], M = []; let qx = 0, qm = 0;
    for (let s = 0; s < SIMS; s++) { const x = cuenta(), m = cuenta(); for (let i = 1; i <= P.N && (x.viva || m.viva); i++) { const g = Math.random() < P.p; jugar(x, g, 1, i); jugar(m, g, P.mu, i); }
      X.push(x.s); M.push(m.s); if (!x.viva) qx++; if (!m.viva) qm++; }
    const o = a => a.sort((p, q) => p - q), med = a => (a[SIMS / 2 - 1] + a[SIMS / 2]) / 2, gan = a => a.filter(x => x > P.cap + 1e-6).length, prom = a => a.reduce((p, q) => p + q, 0) / SIMS; o(X); o(M);
    $('#mabig').textContent = n(qm, 0) + ' de 1.000'; $('#masub').textContent = 'cuentas con martingala se quedaron sin plata para seguir';
    $('#mamil').innerHTML = [['Sin plata para seguir', n(qx, 0), n(qm, 0)], ['Terminaron ganando', n(gan(X), 0), n(gan(M), 0)], ['Saldo de la cuenta del medio', usd(med(X)), usd(med(M))],
      ['Saldo promedio', usd(prom(X)), usd(prom(M))], ['La peor cuenta', usd(X[0]), usd(M[0])]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('');
    const ex = P.p * P.rw - (1 - P.p), m = $('#mamilmsg'), cero = Math.abs(ex) < 1e-9; m.className = 'msg ' + (ex < -1e-9 ? 'bad' : '');
    m.textContent = (cero ? 'Con estos datos el sistema no gana ni pierde a la larga, y cambiar el tamaño de las apuestas no crea una ventaja: solo junta las pérdidas en pocos golpes enormes.'
      : ex < 0 ? 'Este sistema pierde a la larga (' + n(ex, 2) + ' veces el riesgo por operación). Doblar no lo arregla; hay que mejorar el acierto o la ganancia.'
      : 'Este sistema tiene ventaja a la larga (+' + n(ex, 2) + ' veces el riesgo por operación).' + (qm > qx ? ' Aun así, la martingala dejó más cuentas sin plata que el riesgo fijo.' : ''))
      + (qm < 50 ? ' Ojo: aquí la martingala casi no falla, pero con más operaciones la racha mala se vuelve más probable.' : '');
    Object.assign(ultimo, {qx, qm});
  }

  function dibujar() {
    if (!G || !cv.clientWidth) return;
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = Math.max(170, Math.min(280, w * .45)), pad = 8;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    let mn = P.cap - P.b * 3, mx = P.cap + P.b * 3; for (const a of [G.hx, G.hm]) for (const y of a) { if (y < mn) mn = y; if (y > mx) mx = y; }
    // Al partir se ven 20 operaciones; el gráfico se estira a medida que avanzas
    const L = Math.min(P.N, Math.max(20, G.i)), X = i => pad + i / L * (w - pad * 2), Y = y => h - pad - (y - mn) / (mx - mn) * (h - pad * 2);
    x.setLineDash([5, 5]); x.beginPath(); x.moveTo(pad, Y(P.cap)); x.lineTo(w - pad, Y(P.cap)); x.strokeStyle = '#a3a7ad'; x.lineWidth = 1; x.stroke(); x.setLineDash([]);
    const linea = (a, col) => { x.beginPath(); a.forEach((y, i) => i ? x.lineTo(X(i), Y(y)) : x.moveTo(X(0), Y(y))); x.strokeStyle = col; x.lineWidth = 2.5; x.lineJoin = 'round'; x.stroke();
      x.beginPath(); x.arc(X(a.length - 1), Y(a[a.length - 1]), 4, 0, 7); x.fillStyle = col; x.fill(); };
    linea(G.hm, '#ff8a80'); linea(G.hx, '#4fd08c');
  }

  function guardar() { const s = {conteo}; for (const e of f.elements) if (e.name) s[e.name] = e.value; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function todo() {
    const er = leer(); $('#maerr').hidden = !er; $('#maerr').textContent = er; $('#madet').hidden = !!er;
    if (er) { P = G = null; box.dataset.ok = '1'; return; }
    const id = JSON.stringify(P); if (conteo.id !== id) conteo = {id, j: 0, q: 0};
    guardar(); nueva(); pintarEscalera(); simular(); box.dataset.ok = '1';
  }

  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { for (const e of f.elements) if (e.name && s[e.name] != null) e.value = s[e.name];
    if (s.conteo && s.conteo.j >= s.conteo.q && s.conteo.q >= 0) conteo = {id: String(s.conteo.id), j: +s.conteo.j, q: +s.conteo.q}; } } catch (e) {}
  let espera; f.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(todo, 200); });
  f.addEventListener('submit', e => e.preventDefault());
  $('#mareset').addEventListener('click', () => { f.reset(); todo(); });
  $('#mauno').addEventListener('click', () => operar(1)); $('#madiez').addEventListener('click', () => operar(10));
  $('#mafin').addEventListener('click', () => operar(1000)); $('#maperder').addEventListener('click', () => operar(1, true));
  $('#manueva').addEventListener('click', nueva); $('#masim').addEventListener('click', simular);
  window.addEventListener('resize', dibujar);
  const cp = $('#macopy');
  cp.addEventListener('click', async () => {
    let t = '✅ Copiado';
    try { await navigator.clipboard.writeText('Riesgo fijo vs. martingala\nCapital ' + usd(P.cap) + ', riesgo inicial ' + n(P.rp, 2) + ' %, acierto ' + pct(P.p) + ', ' + n(P.N, 0) + ' operaciones\nSin plata para seguir, de 1.000 cuentas simuladas:\n- Riesgo fijo: ' + n(ultimo.qx, 0) + '\n- Martingala: ' + n(ultimo.qm, 0) + '\n' + $('#maescmsg').textContent + '\nCalculadoras RACHS'); } catch (e) { t = 'No se pudo copiar'; }
    cp.textContent = t; setTimeout(() => { cp.textContent = '📋 Copiar resultado'; }, 1800);
  });
  todo();
})();
