// App: La tienda, comprar y dar vuelto (Calculadoras RACHS). Para niños: sin anuncios, sin registro, sin datos personales.
(() => {
  const box = document.querySelector('[data-app="tienda-monedas-y-vuelto-ninos"]'); if (!box) return;
  const $ = s => box.querySelector(s), R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const mezclar = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sumar = l => l.reduce((a, b) => a + b, 0);
  const pesos = x => '$' + String(x).replace(/\B(?=(\d{3})+$)/g, '.');
  const MODOS = ['libre', 'justo', 'vuelto', 'cajero'], PREGS = 8, MAXP = 30, MAXC = 8;

  // Productos con precio inventado para cada nivel: [dibujo, nombre, fácil, medio, difícil]
  const COSAS = [['🍎', 'Manzana', 200, 350, 390], ['🍌', 'Plátano', 100, 250, 290], ['🥖', 'Pan', 300, 450, 480], ['🧃', 'Jugo', 400, 650, 690],
    ['🥛', 'Leche', 500, 1150, 1190], ['🍪', 'Galletas', 500, 850, 870], ['🍫', 'Chocolate', 600, 1200, 1240], ['✏️', 'Lápiz', 200, 300, 320],
    ['📒', 'Cuaderno', 800, 1650, 1690], ['🎈', 'Globo', 100, 150, 170], ['⚽', 'Pelota', 700, 2900, 5490], ['🧸', 'Peluche', 900, 3500, 6990]];
  const DINERO = {1: [100, 500, 1000], 2: [50, 100, 500, 1000, 2000, 5000], 3: [10, 50, 100, 500, 1000, 2000, 5000, 10000, 20000]};
  const PASO = {1: 100, 2: 50, 3: 10};

  let st = {modo: 'libre', nivel: 1, sonido: true, rec: {}, total: 0};
  try { const s = JSON.parse(localStorage.getItem('rachs-tienda') || '{}');
    if (MODOS.includes(s.modo)) st.modo = s.modo; if ([1, 2, 3].includes(s.nivel)) st.nivel = s.nivel;
    if (s.sonido === false) st.sonido = false;
    if (s.rec && typeof s.rec === 'object') st.rec = s.rec; if (Number.isFinite(s.total) && s.total >= 0) st.total = s.total; } catch (e) {}
  const guardar = () => { try { localStorage.setItem('rachs-tienda', JSON.stringify(st)); } catch (e) {} };

  let ac = null;
  function tono(fs, dur = .16) { if (!st.sonido) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; o.connect(g); g.connect(ac.destination);
    const t = ac.currentTime + k * .1; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.start(t); o.stop(t + dur + .02); }); } catch (e) {} }

  // ---- dinero ----
  const precio = (i, n) => COSAS[i][n + 1];
  const totalDe = (c, n) => sumar(c.map(i => precio(i, n)));
  const pieza = v => `<i class="ti-p ${v < 1000 ? 'mon' : 'bil'} m${v}">${pesos(v)}</i>`;
  const piezas = l => `<span class="ti-fila">${l.map(pieza).join('')}</span>`;
  function menos(x, n) { const l = []; [...DINERO[n]].reverse().forEach(v => { while (x >= v) { l.push(v); x -= v; } }); return l; }   // la menor cantidad de piezas
  function pasos(desde, hasta) {     // contar hacia adelante, de número redondo en número redondo
    const l = []; let x = desde;
    [50, 100, 500, 1000, 5000, 10000].forEach(u => { const y = Math.ceil(x / u) * u; if (y > x && y <= hasta) { l.push([y - x, y]); x = y; } });
    if (x < hasta) l.push([hasta - x, hasta]);
    return l;
  }
  const contar = (t, p) => { const l = pasos(t, p);
    return `<p>🧮 Cuenta hacia adelante, desde el precio hasta el pago:</p><p class="ti-pasos"><b>${pesos(t)}</b>${l.map(([d, y]) => `<span>+ ${pesos(d)} ➜</span><b>${pesos(y)}</b>`).join('')}</p>`
      + (l.length > 1 ? `<p>Suma los saltos: ${l.map(x => pesos(x[0])).join(' + ')} = <b>${pesos(p - t)}</b></p>` : `<p>El vuelto es <b>${pesos(p - t)}</b></p>`); };

  // ---- estado: canasta y mesa de «Ir de compras», y la partida J de los juegos ----
  let canasta = [3, 0], mesa = [], visto = false, J = null, espera = null;
  const ver = (ids, v) => ids.split(' ').forEach(id => { $('#ti' + id).hidden = !v; });
  const jugable = () => st.modo === 'libre' || !!(J && J.modo !== 'vuelto' && !J.bloq);

  function boleta(c, n, o) {         // o: {total, pago, quitar}
    if (!c.length) return '<p class="ti-vacia">🛒 La canasta está vacía. Toca un producto.</p>';
    const linea = i => `<span>${COSAS[i][0]} ${COSAS[i][1]}</span><b>${pesos(precio(i, n))}</b>`;
    return c.map((i, k) => o.quitar ? `<button type="button" data-q="${k}" aria-label="Sacar ${COSAS[i][1]}">${linea(i)}<em>✕</em></button>` : `<div>${linea(i)}</div>`).join('')
      + `<div class="t"><span>Total</span><b>${o.total ? pesos(totalDe(c, n)) : '¿?'}</b></div>`
      + (o.pago ? `<div class="p"><span>Pagan con</span>${pieza(o.pago)}</div>` : '');
  }
  function dibujarMesa() {
    const s = sumar(mesa), j = jugable();
    $('#timesa').innerHTML = mesa.length ? mesa.map((v, k) => `<button type="button" data-s="${k}" aria-label="Sacar ${pesos(v)}"${j ? '' : ' disabled'}>${pieza(v)}</button>`).join('') : '<span>La mesa está vacía</span>';
    const oculta = J && J.nivel === 3 && !J.bloq && !J.pista;     // en Difícil hay que sumar sin ayuda
    $('#tisuma').innerHTML = oculta ? 'En la mesa hay: <b>¿?</b>' : `En la mesa hay: <b>${pesos(s)}</b>`;
    box.querySelectorAll('#tidin button').forEach(b => { b.disabled = !j || mesa.length >= MAXP; });
  }
  function dibujarDinero(n, max) {
    $('#tidin').innerHTML = DINERO[n].filter(v => v <= max).map(v => `<button type="button" data-v="${v}" aria-label="Poner ${pesos(v)}">${pieza(v)}</button>`).join('');
  }
  function marcar() {
    box.querySelectorAll('#timodos button').forEach(b => { const x = b.dataset.m === st.modo; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    box.querySelectorAll('#tiniveles button').forEach(b => { const x = +b.dataset.n === st.nivel; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    $('#tisnd').textContent = st.sonido ? '🔊' : '🔇'; $('#tisnd').setAttribute('aria-pressed', st.sonido);
  }
  const aviso = (t = '', c = '') => { $('#tifb').className = 'k-fb ' + c; $('#tifb').textContent = t; };

  // ---- ir de compras (libre, ideal para el proyector) ----
  function libre() {
    clearTimeout(espera); J = null; st.modo = 'libre'; mesa = []; guardar(); marcar();
    ver('card estante boleta caja pista', true); ver('fin barra meterw opc listo verpista sig', false);
    $('#tiq').innerHTML = '🛒 Elige qué comprar y después paga';
    $('#tiestante').innerHTML = COSAS.map((c, i) => `<button type="button" data-i="${i}"><b>${c[0]}</b><span>${c[1]}</span><em>${pesos(precio(i, st.nivel))}</em></button>`).join('');
    dibujarDinero(st.nivel, 20000); dibujarLibre();
  }
  function dibujarLibre() {
    const n = st.nivel, t = totalDe(canasta, n), s = sumar(mesa), dif = s - t;
    $('#tiboleta').innerHTML = boleta(canasta, n, {total: true, quitar: true}); dibujarMesa();
    box.querySelectorAll('#tiestante button').forEach(b => { b.disabled = canasta.length >= MAXC; });
    ver('ver', t > 0 && dif > 0 && !visto); ver('limpia', mesa.length > 0); $('#tipista').innerHTML = '';
    if (!t) aviso(); else if (!s) aviso('💰 Paga ' + pesos(t)); else if (dif < 0) aviso('Todavía falta dinero: ' + pesos(-dif));
    else if (!dif) aviso('⭐ ¡Pagaste justo! No hay vuelto.', 'bien');
    else if (!visto) aviso('🤔 Alcanza y sobra. ¿Cuánto es el vuelto?');
    else { aviso('Tu vuelto es ' + pesos(dif), 'bien'); $('#tipista').innerHTML = contar(t, s) + piezas(menos(dif, n)); }
  }

  // ---- preguntas ----
  function compra(n) {               // productos distintos; el total siempre deja vuelto con el pago más grande
    const tope = {1: 1000, 2: 5000, 3: 20000}[n];
    for (let k = 0; k < 200; k++) {
      const c = mezclar(COSAS.map((_, i) => i)).slice(0, n === 1 ? R(1, 2) : n === 2 ? R(1, 2) : R(2, 3)), t = totalDe(c, n);
      if (t < tope) return {c, t};
    }
    return {c: [0], t: precio(0, n)};
  }
  function pregunta(n) {
    const q = compra(n), pagos = {1: [500, 1000], 2: [1000, 2000, 5000], 3: [5000, 10000, 20000]}[n].filter(p => p > q.t);
    q.pago = pagos[Math.min(pagos.length - 1, R(0, 1))]; return q;
  }
  function lista(n, cuantas, modo) {
    const l = [], usadas = new Set();
    for (let k = 0; l.length < cuantas; k++) { const q = pregunta(n), id = modo === 'justo' ? q.t : q.t + '-' + q.pago; if (usadas.has(id) && k < 300) continue; usadas.add(id); l.push(q); }
    return l;
  }
  function opciones(q, n) {
    const r = q.pago - q.t, p = PASO[n], out = [r], pon = x => { if (x > 0 && x <= q.pago && x % p === 0 && out.length < 4 && !out.includes(x)) out.push(x); };
    mezclar([r + 100, r - 100, r + 1000, r - 1000, r + p, r - p, q.t]).slice(0, 5).forEach(pon);
    for (let k = 1; out.length < 4; k++) { pon(r + k * p); pon(r - k * p); }
    return mezclar(out);
  }
  function empezar() {
    clearTimeout(espera); guardar(); marcar();
    J = {modo: st.modo, nivel: st.nivel, i: 0, est: 0, lista: lista(st.nivel, PREGS, st.modo)};
    ver('fin estante ver', false); ver('card barra meterw boleta', true); mostrar();
  }
  const pintarBoleta = todo => { const q = J.p; $('#tiboleta').innerHTML = boleta(q.c, J.nivel, {total: todo || q.c.length === 1 || J.nivel < 3, pago: J.modo === 'justo' ? 0 : q.pago}); };
  function mostrar() {
    const q = J.p = J.lista[J.i], m = J.modo, n = J.nivel; J.bloq = false; J.pista = false; J.intentos = 0; mesa = [];
    $('#tinum').textContent = `Compra ${J.i + 1} de ${PREGS}`; $('#tiest').textContent = '⭐ ' + J.est; $('#timeter').style.width = J.i / PREGS * 100 + '%';
    aviso(); $('#tipista').innerHTML = ''; ver('pista sig', false); ver('verpista', true);
    ver('caja listo limpia', m !== 'vuelto'); ver('opc', m === 'vuelto');
    const suma = n === 3 && q.c.length > 1 ? '<small>Primero suma los productos</small>' : '';
    $('#tiq').innerHTML = (m === 'justo' ? '🪙 Paga justo, sin que sobre' : m === 'vuelto' ? '❓ ¿Cuánto vuelto hay que dar?' : '🏪 Atiendes la caja: ¡da el vuelto!') + suma;
    pintarBoleta(false);
    if (m === 'vuelto') $('#tiopc').innerHTML = opciones(q, n).map(v => `<button type="button" data-r="${v}">${pesos(v)}</button>`).join('');
    else { dibujarDinero(n, m === 'justo' ? 10000 : q.pago - 1); dibujarMesa(); }
  }
  const meta = () => J.modo === 'justo' ? J.p.t : J.p.pago - J.p.t;
  function ayuda() {                 // pista sin dar la respuesta
    const q = J.p; J.pista = true; pintarBoleta(true); if (J.modo !== 'vuelto') dibujarMesa();
    if (J.modo === 'justo') return `<p>💡 El total es ${pesos(q.t)}. Empieza por el billete o la moneda más grande que no se pase.</p><p>Después completa con las más chicas.</p>`;
    const [d, y] = pasos(q.t, q.pago)[0];
    return `<p>💡 Parte en ${pesos(q.t)} y cuenta hasta llegar a ${pesos(q.pago)}.</p>` + (y < q.pago ? `<p>Primer salto: con ${pesos(d)} llegas a ${pesos(y)}. ¿Cuánto falta desde ahí?</p>` : '<p>¿Cuánto falta para llegar?</p>');
  }
  function cerrar(ok, texto, extra) {
    J.bloq = true; ver('verpista listo limpia', false); pintarBoleta(true); if (J.modo !== 'vuelto') dibujarMesa();
    $('#timeter').style.width = (J.i + 1) / PREGS * 100 + '%'; aviso(texto, ok ? 'bien' : 'mal');
    if (ok) { J.est++; $('#tiest').textContent = '⭐ ' + J.est; tono([660, 880]); } else tono([300, 220], .2);
    $('#tipista').innerHTML = extra; ver('pista', !!extra); ver('sig', !!extra);
    if (!extra) espera = setTimeout(avanzar, 1500);
  }
  const bravo = () => ['⭐ ¡Muy bien!', '⭐ ¡Correcto!', '⭐ ¡Cuentas claras!', '⭐ ¡Excelente!'][R(0, 3)];
  function avanzar() { clearTimeout(espera); if (!J) return; J.i++; if (J.i >= PREGS) fin(); else mostrar(); }
  function elegir(b) {
    if (!J || J.bloq) return; const r = meta(), ok = +b.dataset.r === r;
    box.querySelectorAll('#tiopc button').forEach(x => { x.disabled = true; if (+x.dataset.r === r) x.classList.add('bien'); });
    if (!ok) b.classList.add('mal');
    cerrar(ok, ok ? bravo() : `❌ Eran ${pesos(r)}. ¡Mira cómo se cuenta!`, ok ? '' : contar(J.p.t, J.p.pago));
  }
  function listo() {
    if (!J || J.bloq || J.modo === 'vuelto') return; const s = sumar(mesa), r = meta(), mejor = menos(r, J.nivel);
    if (!s) { aviso('👇 Primero pon dinero en la mesa.'); return; }
    if (s === r) { const sobra = mesa.length > mejor.length;
      cerrar(true, bravo(), sobra ? `<p>👍 Usaste ${mesa.length} piezas. También se puede con solo ${mejor.length}:</p>${piezas(mejor)}` : ''); return; }
    if (++J.intentos < 2) { aviso(s < r ? '🤏 Falta dinero. ¡Prueba otra vez!' : '✋ Te pasaste. ¡Prueba otra vez!', 'mal'); tono([392, 330], .2); return; }
    cerrar(false, `❌ Pusiste ${pesos(s)} y eran ${pesos(r)}.`, (J.modo === 'cajero' ? contar(J.p.t, J.p.pago) : '') + `<p>Se puede armar así:</p>${piezas(mejor)}`);
  }
  function fin() {
    const est = J.est, k = J.modo + ':' + J.nivel, antes = st.rec[k], nuevo = antes === undefined || est > antes;
    if (nuevo) st.rec[k] = est; st.total += est; guardar(); ver('card', false); ver('fin', true);
    $('#titrofeo').textContent = est === PREGS ? '🏆' : est >= 6 ? '🥇' : est >= 4 ? '🥈' : '🌱';
    $('#tifintxt').textContent = est === PREGS ? '¡Perfecto! ¡La caja cuadró!' : est >= 6 ? '¡Muy bien!' : est >= 4 ? '¡Bien! Sigue practicando' : '¡A seguir practicando, tú puedes!';
    $('#tiestrellas').innerHTML = Array.from({length: PREGS}, (_, i) => `<span>${i < est ? '⭐' : '☆'}</span>`).join('');
    $('#tifinsub').textContent = `Ganaste ${est} de ${PREGS} estrellas.` + (nuevo && antes !== undefined ? ' ¡Nuevo récord! 🎉' : !nuevo ? ` Tu récord en este nivel es ${antes}.` : '')
      + (est >= 7 && J.nivel < 3 ? ' ¿Te atreves con el nivel siguiente?' : '') + ` Llevas ${st.total} ${st.total === 1 ? 'estrella' : 'estrellas'} en total.`;
    if (est >= 6) tono([523, 659, 784, 1046]);
  }

  // ---- imprimir ----
  function imprimir(titulo, css, html) {
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${titulo}</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:20px;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:23px;margin:0 0 4px}h2{font-size:17px;margin:14px 0 8px}.pie{margin-top:16px;font-size:12px;color:#666}${css}</style></head><body>${html}
      <p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/tienda-monedas-y-vuelto-ninos.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  }
  function hoja() {
    const n = st.nivel, a = lista(n, 5, 'vuelto'), b = lista(n, 3, 'justo'), junta = l => l.map(pesos).join(' + ');
    const caja = (q, k, pago) => `<div class="b"><b>${k})</b>${q.c.map(i => `<p><span>${COSAS[i][0]} ${COSAS[i][1]}</span><span>${pesos(precio(i, n))}</span></p>`).join('')}<p class="t"><span>Total</span><span>${q.c.length > 1 ? '$ ________' : pesos(q.t)}</span></p>`
      + (pago ? `<p><span>Pagan con</span><span>${pesos(q.pago)}</span></p><p><span>Vuelto</span><span>$ ________</span></p>` : '<div class="d"></div>') + '</div>';
    imprimir('Hoja: comprar y dar vuelto', '.g{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}.b{border:2px solid #111;border-radius:8px;padding:8px 10px;break-inside:avoid;font-size:15px}.b p{display:flex;justify-content:space-between;margin:6px 0}.b .t{border-top:1px dashed #111;padding-top:6px;font-weight:700}.d{height:120px;border:1px dashed #999;border-radius:6px}.sol{page-break-before:always}.sol li{margin:8px 0}',
      `<h1>🏪 La tienda: comprar y dar vuelto</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p>
      <h2>1. Calcula el total y el vuelto de cada compra.</h2><div class="g">${a.map((q, i) => caja(q, i + 1, true)).join('')}</div>
      <h2>2. Dibuja las monedas y los billetes para pagar justo.</h2><div class="g">${b.map((q, i) => caja(q, i + 6, false)).join('')}</div>
      <div class="sol"><h1>Respuestas</h1><ol>${a.map(q => `<li>Total ${pesos(q.t)}. Vuelto: ${pesos(q.pago)} − ${pesos(q.t)} = <b>${pesos(q.pago - q.t)}</b></li>`).join('')}${b.map(q => `<li>Total <b>${pesos(q.t)}</b>. Una forma de pagar: ${junta(menos(q.t, n))}</li>`).join('')}</ol><p>En las compras 6 a 8 cualquier combinación que sume el total está correcta.</p></div>`);
  }
  function recortar() {
    const rep = (v, k) => Array.from({length: k}, () => `<i class="${v < 1000 ? 'c' : 'b'}"><b>${pesos(v)}</b><small>de juguete</small></i>`).join('');
    imprimir('Dinero de juguete para recortar', '.m{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}i{font-style:normal;display:flex;flex-direction:column;align-items:center;justify-content:center;border:2px dashed #111;break-inside:avoid}i small{font-size:10px}.c{width:78px;height:78px;border-radius:50%;font-size:18px}.b{width:156px;height:74px;border-radius:6px;font-size:24px;background:#eee}',
      `<h1>✂️ Dinero de juguete para recortar</h1><p>Colorea cada valor de un color distinto, recorta por la línea punteada y juega a la tienda. No es dinero real.</p>
      <div class="m">${[10, 50, 100, 500].map(v => rep(v, 7)).join('')}</div><div class="m">${[[1000, 6], [2000, 3], [5000, 3], [10000, 2], [20000, 1]].map(([v, k]) => rep(v, k)).join('')}</div>`);
  }

  // ---- eventos ----
  const alTocar = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) fn(b); });
  const ir = () => st.modo === 'libre' ? libre() : empezar();
  const cambio = () => { visto = false; if (st.modo === 'libre') dibujarLibre(); else { aviso(); dibujarMesa(); } };
  alTocar('#timodos', b => { st.modo = b.dataset.m; visto = false; ir(); });
  alTocar('#tiniveles', b => { st.nivel = +b.dataset.n; visto = false; ir(); });
  alTocar('#tiestante', b => { if (canasta.length < MAXC) { canasta.push(+b.dataset.i); cambio(); } });
  alTocar('#tiboleta', b => { if (st.modo === 'libre') { canasta.splice(+b.dataset.q, 1); cambio(); } });
  alTocar('#tidin', b => { if (jugable() && mesa.length < MAXP) { mesa.push(+b.dataset.v); mesa.sort((x, y) => y - x); tono([520], .08); cambio(); } });
  alTocar('#timesa', b => { if (jugable()) { mesa.splice(+b.dataset.s, 1); cambio(); } });
  alTocar('#tiopc', elegir);
  $('#tilisto').addEventListener('click', listo);
  $('#tilimpia').addEventListener('click', () => { if (jugable()) { mesa = []; cambio(); } });
  $('#tiver').addEventListener('click', () => { visto = true; dibujarLibre(); });
  $('#tisig').addEventListener('click', avanzar);
  $('#tiverpista').addEventListener('click', () => { if (!J || J.bloq) return; $('#tipista').innerHTML = ayuda(); ver('pista', true); });
  $('#tiotra').addEventListener('click', empezar);
  $('#tilibre').addEventListener('click', libre);
  $('#tisnd').addEventListener('click', () => { st.sonido = !st.sonido; guardar(); marcar(); });
  $('#tihoja').addEventListener('click', hoja);
  $('#tirec').addEventListener('click', recortar);
  $('#tifull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen(); } catch (e) {} });

  ir();
  box.dataset.ok = '1';
})();
