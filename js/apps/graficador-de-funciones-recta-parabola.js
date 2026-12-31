// App: graficador de funciones (recta y parábola). Todo en SVG, para que se vea nítido en pantalla y al imprimir.
(() => {
  const box = document.querySelector('[data-app="graficador-de-funciones-recta-parabola"]'); if (!box) return;
  const $ = s => box.querySelector(s), KEY = 'rachs-graficador', RONDAS = 5;
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), uno = a => a[R(0, a.length - 1)];
  const lim = x => Math.abs(x) < 1e-9 ? 0 : x;
  const N = (x, d = 3) => lim(+lim(x).toFixed(d)).toLocaleString('es-CL', {maximumFractionDigits: d}).replace('-', '−');
  const exacto = x => Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-6;
  const A = x => (exacto(x) ? '' : '≈ ') + N(x);
  const P = (x, y) => `${exacto(x) && exacto(y) ? '' : '≈ '}(${N(x)}; ${N(y)})`.replace(/; /, /,/.test(N(x) + N(y)) ? '; ' : ', ');
  // Coeficientes: si no es un decimal exacto, lo muestra como fracción (1/3 en vez de 0,333)
  const Q = x => { if (!exacto(x)) for (let d = 2; d < 100; d++) if (Math.abs(x * d - Math.round(x * d)) < 1e-9) return N(Math.round(x * d)) + '/' + d; return N(x); };
  const par = x => x < 0 || Q(x).includes('/') ? `(${Q(x)})` : Q(x);
  const igual = x => exacto(x) ? 'x = ' + N(x) : 'x ≈ ' + N(x);
  // Lee 0,5 · 0.5 · -3 · −3 · 1/2
  function leer(s) {
    const m = /^([+-]?\d*[.,]?\d+|[+-]?\d+[.,])(?:\/(\d*[.,]?\d+))?$/.exec(String(s).replace(/\s/g, '').replace(/[−–]/g, '-')); if (!m) return NaN;
    const f = t => parseFloat(t.replace(',', '.')), d = m[2] === undefined ? 1 : f(m[2]);
    return d ? f(m[1]) / d : NaN;
  }

  // ---- la función: siempre [a, b, c] de y = ax² + bx + c (en la recta, a = 0) ----
  const fx = (f, x) => f[0] * x * x + f[1] * x + f[2];
  function texto(f) {
    let s = '';
    [[f[0], 'x²'], [f[1], 'x'], [f[2], '']].forEach(([k, v]) => {
      if (!k) return; const q = Math.abs(k), t = (q === 1 && v ? '' : v && Q(q).includes('/') ? `(${Q(q)})` : Q(q)) + v;
      s += s ? (k < 0 ? ' − ' : ' + ') + t : (k < 0 ? '−' : '') + t;
    });
    return 'y = ' + (s || '0');
  }
  const conV = f => { const v = vertice(f); return [v[0], v[1], '', f[0] > 0]; };   // el rótulo del vértice va por fuera de la curva
  const vertice = f => { const h = lim(-f[1] / (2 * f[0])); return [h, lim(fx(f, h))]; };
  function cortesX(f) {
    const [a, b, c] = f; if (!a) return b ? [lim(-c / b)] : [];
    const d = lim(b * b - 4 * a * c); if (d < 0) return []; if (!d) return [lim(-b / (2 * a))];
    return [(-b - Math.sqrt(d)) / (2 * a), (-b + Math.sqrt(d)) / (2 * a)].map(lim).sort((x, y) => x - y);
  }
  function puntos(f) {               // puntos importantes, sin repetir
    const l = [...(f[0] ? [conV(f)] : []), [0, f[2]], ...cortesX(f).map(x => [x, 0])];
    return l.filter((p, i) => l.findIndex(q => Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) < 1e-6) === i);
  }

  // ---- dibujo ----
  const ZOOM = [[5, 1, 1], [10, 1, 2], [20, 2, 4], [50, 5, 10], [100, 10, 20], [200, 20, 40], [500, 50, 100], [1000, 100, 200]], W = 400;
  const cabe = (f, i = 0) => { const m = Math.max(...puntos(f).flatMap(p => [Math.abs(p[0]), Math.abs(p[1])])); while (i < ZOOM.length - 1 && m > ZOOM[i][0] * .92) i++; return i; };
  function dibujo(curvas, z, o = {}) {
    const [r, g, e] = ZOOM[z], k = W / 2 / (r * 1.04), X = x => +(W / 2 + x * k).toFixed(2), Y = y => +(W / 2 - y * k).toFixed(2), n = Math.floor(r / g);
    let s = '';
    for (let i = -n; i <= n; i++) if (i) s += `<path d="M${X(i * g)} 0V${W}M0 ${Y(i * g)}H${W}" stroke="#dbe3ee" stroke-width="1"/>`;
    s += `<path d="M0 ${W / 2}H${W}M${W / 2} 0V${W}" stroke="#4a5568" stroke-width="1.8"/><path d="M${W} ${W / 2}l-9-5v10zM${W / 2} 0l-5 9h10z" fill="#4a5568"/>`;
    for (let v = -r; v <= r; v += e) if (v && Math.abs(v) < r) s += `<text x="${X(v)}" y="${W / 2 + 15}" text-anchor="middle">${N(v)}</text><text x="${W / 2 - 6}" y="${Y(v) + 4}" text-anchor="end">${N(v)}</text>`;
    s += `<text x="${W - 8}" y="${W / 2 - 10}" text-anchor="end" class="eje">X</text><text x="${W / 2 + 10}" y="14" class="eje">Y</text>`;
    for (const c of curvas) {
      const f = c.f, L = r * 1.1; let x0 = -L, x1 = L;
      if (f[0]) { const [h, q] = vertice(f), m = Math.sqrt((Math.abs(q) + 3 * r) / Math.abs(f[0])); x0 = Math.max(-L, h - m); x1 = Math.min(L, h + m); if (x0 >= x1) continue; }
      // Una parábola es exactamente una curva de Bézier cuadrática
      const mx = (x0 + x1) / 2, my = fx(f, x0) + (2 * f[0] * x0 + f[1]) * (x1 - x0) / 2;
      s += `<path d="M${X(x0)} ${Y(fx(f, x0))}Q${X(mx)} ${Y(my)} ${X(x1)} ${Y(fx(f, x1))}" fill="none" stroke="${c.col}" stroke-width="${c.an || 4}"${c.gui ? ` stroke-dasharray="${c.gui}"` : ''} stroke-linecap="round"/>`;
    }
    const ya = [];
    for (const p of o.pts || []) {
      const [x, y] = p; if (Math.abs(x) > r || Math.abs(y) > r) continue;
      s += `<circle cx="${X(x)}" cy="${Y(y)}" r="6" fill="${p[2] || '#b3261e'}" stroke="#fff" stroke-width="2"/>`;
      if (o.sinTxt) continue;
      const t = P(x, y), w = t.length * 7.4, der = X(x) + 12 + w < W; let ty = Y(y) + (Y(y) < 30 || p[3] ? 22 : -10); const tx = der ? X(x) + 10 : X(x) - 10;
      const x0 = der ? tx : tx - w; while (ya.some(q => Math.abs(q[1] - ty) < 17 && x0 < q[0] + q[2] && q[0] < x0 + w) && ty < W - 20) ty += 17;
      ya.push([x0, ty, w]);
      s += `<text x="${tx}" y="${ty}" text-anchor="${der ? 'start' : 'end'}" class="pt">${t}</text>`;
    }
    return `<svg viewBox="0 0 ${W} ${W}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.alt || 'Plano cartesiano'}"><style>text{font:12px Arial,Helvetica,sans-serif;fill:#4a5568}.eje{font-weight:700;font-size:14px}.pt{font-weight:700;font-size:14px;fill:#111214;paint-order:stroke;stroke:#fff;stroke-width:4px}</style><rect width="${W}" height="${W}" fill="#fff"/>${s}</svg>`;
  }

  // ---- estado ----
  const INI = {r: ['2', '-4'], p: ['1', '-4', '3']};
  let st = {v: 'exp', t: 'r', c: {r: [...INI.r], p: [...INI.p]}, z: 0, niv: 1, rec: {}}, fija = null, leo = null, J = null;
  try {
    const g = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (g && g.c && ['r', 'p'].every(t => Array.isArray(g.c[t]) && g.c[t].length === INI[t].length)) st = {v: g.v === 'des' ? 'des' : 'exp', t: g.t === 'p' ? 'p' : 'r', c: {r: g.c.r.map(String), p: g.c.p.map(String)}, z: ZOOM[g.z] ? g.z : 0, niv: [1, 2, 3].includes(g.niv) ? g.niv : 1, rec: g.rec && typeof g.rec === 'object' ? g.rec : {}};
  } catch (e) {}
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const tipo = () => J ? (J.niv === 3 ? 'p' : 'r') : st.t, vals = () => J ? J.c : st.c[st.t];
  const NOM = {r: [['m', 'pendiente'], ['n', 'corte con el eje Y']], p: [['a', 'abre o cierra'], ['b', 'corre hacia los lados'], ['c', 'corte con el eje Y']]};
  const EJ = {r: [['Sube', '2', '-4'], ['Baja', '-1', '3'], ['Suave', '1/2', '1'], ['Horizontal', '0', '2'], ['Por el origen', '3', '0']],
    p: [['Dos cortes', '1', '-4', '3'], ['Un corte', '1', '2', '1'], ['Sin cortes', '1', '0', '2'], ['Hacia abajo', '-1', '2', '3'], ['Ancha', '0,25', '0', '-1']]};
  // Devuelve [a, b, c] o un texto con lo que falta
  function funcion() {
    const v = vals().map(leer), i = v.findIndex(x => !Number.isFinite(x)), nom = NOM[tipo()];
    if (i >= 0) return `Escribe un número en ${nom[i][0]}. Puede ser 3, −2, 0,5 o 1/2.`;
    const g = v.findIndex(x => Math.abs(x) > 100 || (x && Math.abs(x) < .01)); if (g >= 0) return `Prueba con ${nom[g][0]} entre −100 y 100 (y no más chico que 0,01).`;
    return tipo() === 'r' ? [0, v[0], v[1]] : v;
  }
  const generica = () => tipo() === 'r' ? 'y = mx + n' : 'y = ax² + bx + c';

  function controles() {
    $('#gfcoef').innerHTML = NOM[tipo()].map(([k, q], i) => `<div class="gf-c"><label for="gf${k}"><b>${k}</b> ${q}</label><div class="gf-mm"><button type="button" data-i="${i}" data-d="-1" aria-label="Bajar ${k}">−</button><input id="gf${k}" data-i="${i}" type="text" maxlength="9" autocomplete="off"><button type="button" data-i="${i}" data-d="1" aria-label="Subir ${k}">+</button></div><input type="range" data-i="${i}" min="-10" max="10" step="0.5" aria-label="Mover ${k}"></div>`).join('');
    ponVals();
  }
  function ponVals(menos) {
    const v = vals(); box.querySelectorAll('#gfcoef input').forEach(el => { if (el === menos) return; const t = v[+el.dataset.i], x = leer(t); el.value = el.type === 'range' ? (Number.isFinite(x) ? x : 0) : t.replace('-', '−'); });
  }
  function pon(i, t, el) { if (J && J.listo) return; vals()[i] = t; leo = null; ponVals(el); if (J) { J.yo = null; dibDes(); } else explorar(); }

  // ---- graficar ----
  function explorar() {
    guardar(); const f = funcion();
    if (typeof f === 'string') {
      $('#gfform').textContent = generica(); $('#gfdib').innerHTML = dibujo(fija ? [{f: fija, col: '#9aa3b0', an: 3, gui: '7 7'}] : [], st.z); $('#gflee').textContent = '✏️ ' + f;
      $('#gfbig').textContent = '—'; $('#gfsub').textContent = ''; $('#gfmsg').textContent = f; ['rows', 'tabla', 'pasos'].forEach(k => { $('#gf' + k).innerHTML = ''; }); return;
    }
    const pts = puntos(f), fuera = pts.some(p => Math.max(Math.abs(p[0]), Math.abs(p[1])) > ZOOM[st.z][0]);
    $('#gfform').textContent = texto(f);
    $('#gfdib').innerHTML = dibujo([...(fija ? [{f: fija, col: '#9aa3b0', an: 3, gui: '7 7'}] : []), {f, col: '#2560c4'}], st.z, {pts: leo === null ? pts : [[leo, fx(f, leo), '#a8740c']], alt: 'Gráfico de ' + texto(f)});
    $('#gflee').textContent = leo !== null ? `Si x = ${N(leo)}, entonces y = ${N(fx(f, leo))}` : fuera ? '👀 Hay puntos importantes fuera del dibujo: toca «Ver todo».' : fija ? `Gris: ${texto(fija)}. Azul: ${texto(f)}.` : '👆 Desliza el dedo hacia los lados sobre el gráfico para leer puntos.';
    const d = datos(f); $('#gfbig').textContent = d.big[0]; $('#gfsub').textContent = d.big[1]; $('#gfmsg').textContent = d.msg;
    $('#gfrows').innerHTML = d.rows.map(r => `<div><small>${r[0]}</small><b>${r[1]}</b></div>`).join('');
    $('#gftabla').innerHTML = tabla(f); $('#gfpasos').innerHTML = d.pasos.map(p => `<li>${p}</li>`).join('');
    $('#gffija').textContent = fija ? '📌 Borrar la marcada' : '📌 Dejar marcada';
  }
  function datos(f) {
    const [a, b, c] = f, cx = cortesX(f), rows = [], pasos = [];
    if (!a) {
      rows.push(['Pendiente (m)', Q(b)], ['Corte con el eje Y', P(0, c)], ['Corte con el eje X', b ? P(cx[0], 0) : c ? 'No lo corta' : 'Es el mismo eje X']);
      pasos.push(`Corte con el eje Y: reemplaza x por 0. Queda y = ${N(c)}.`);
      if (b) pasos.push(`Corte con el eje X: haz y = 0. Entonces x = −n ÷ m = ${Q(-c)} ÷ ${par(b)} = ${A(cx[0])}.`, `Pendiente: por cada 1 que avanzas a la derecha, y ${b > 0 ? 'sube' : 'baja'} ${Q(Math.abs(b))}.`, `Marca (0, ${N(c)}), avanza 1 a la derecha, ${b > 0 ? 'sube' : 'baja'} ${Q(Math.abs(b))}, marca el segundo punto y une los dos con una regla.`);
      else pasos.push('Como m = 0, y vale siempre lo mismo: la recta es horizontal.');
      return {big: [b > 0 ? 'Sube' : b < 0 ? 'Baja' : 'Horizontal', b ? `${Q(Math.abs(b))} por cada paso a la derecha` : `y vale siempre ${N(c)}`], rows, pasos,
        msg: st.t === 'p' ? 'Con a = 0 desaparece el x² y ya no es una parábola: es una recta.' : b === 0 ? 'Una pendiente 0 significa que no sube ni baja.' : Math.abs(b) > 1 ? 'Mientras más lejos de 0 está m, más empinada es la recta.' : 'Cuando m está cerca de 0, la recta es más suave.'};
    }
    const [h, k] = vertice(f), D = lim(b * b - 4 * a * c);
    rows.push(['Vértice', P(h, k)], ['Eje de simetría', igual(h)], ['Corte con el eje Y', P(0, c)], ['Cortes con el eje X', cx.length ? cx.map(x => P(x, 0)).join(' y ') : 'No tiene'], ['Discriminante (b² − 4ac)', A(D)], [a > 0 ? 'Valor mínimo de y' : 'Valor máximo de y', A(k)]);
    pasos.push(`Vértice: x = −b ÷ (2a) = ${N(-b)} ÷ ${par(2 * a)} = ${A(h)}.`, `Reemplaza esa x en la función: y = ${A(k)}. El vértice es ${P(h, k)}.`, `Corte con el eje Y: con x = 0 queda y = c = ${N(c)}.`,
      `Discriminante: b² − 4ac = ${N(b * b)} − 4 · ${par(a)} · ${par(c)} = ${A(D)}.`,
      D < 0 ? 'Es negativo: no hay raíz cuadrada real, así que no corta al eje X.' : D === 0 ? `Es 0: toca al eje X una sola vez, en ${igual(cx[0])}.` : `Es positivo: hay dos cortes. x = (${N(-b)} ± √${N(D)}) ÷ ${par(2 * a)}, o sea ${igual(cx[0])} y ${igual(cx[1])}.`);
    return {big: [a > 0 ? 'Se abre hacia arriba' : 'Se abre hacia abajo', a > 0 ? 'el vértice es el punto más bajo' : 'el vértice es el punto más alto'], rows, pasos,
      msg: D < 0 ? 'No corta al eje X: la ecuación no tiene soluciones reales.' : D === 0 ? 'Toca al eje X justo en el vértice: la ecuación tiene una sola solución.' : 'Los cortes con el eje X son las dos soluciones de la ecuación cuando y = 0.'};
  }
  const xs = f => { const m = f[0] ? Math.round(vertice(f)[0]) : 0; return [-3, -2, -1, 0, 1, 2, 3].map(i => m + i); };
  const tabla = (f, vacia) => `<table><tr><th>x</th>${xs(f).map(x => `<td>${N(x)}</td>`).join('')}</tr><tr><th>y</th>${xs(f).map(x => `<td>${vacia ? '&nbsp;' : N(fx(f, x), 2)}</td>`).join('')}</tr></table>`;

  // ---- desafío ----
  function nueva(n) {
    if (n === 1) return [0, uno([-3, -2, -1, 1, 2, 3]), R(-3, 3)];
    if (n === 2) return [0, uno([-2.5, -1.5, -.5, .5, 1.5, 2.5]), R(-3, 3)];
    for (;;) { const a = uno([-2, -1, -1, -.5, .5, 1, 1, 2]), h = R(-3, 3), k = R(-4, 4), f = [a, lim(-2 * a * h), lim(a * h * h + k)]; if (Math.abs(f[2]) <= 9 && f[2] % 1 === 0 && Math.abs(k + a) <= 5) return f; }
  }
  const guia = f => f[0] ? [conV(f), [vertice(f)[0] + 1, fx(f, vertice(f)[0] + 1)], [0, f[2]]] : [[0, f[2]], f[1] % 1 ? [f[2] * f[1] > 0 ? -2 : 2, fx(f, f[2] * f[1] > 0 ? -2 : 2)] : [f[2] * f[1] > 0 ? -1 : 1, fx(f, f[2] * f[1] > 0 ? -1 : 1)]];
  function empezar() { J = {niv: st.niv, i: 0, est: 0, max: RONDAS * 3}; ronda(); }
  function ronda() {
    let f; do f = nueva(J.niv); while (J.f && String(f) === String(J.f));
    Object.assign(J, {f, int: 0, yo: null, listo: false, fin: false, pista: false, c: J.niv === 3 ? ['1', '0', '0'] : ['1', '0']});
    controles(); $('#gffb').className = 'gf-fb'; $('#gffb').textContent = J.niv === 3 ? 'Descubre a, b y c mirando los puntos marcados.' : 'Descubre m y n mirando los puntos marcados.';
    botones(); dibDes();
  }
  function botones() { $('#gfrev').hidden = J.listo; $('#gfpista').hidden = J.listo || J.pista; $('#gfsig').hidden = !J.listo; $('#gfsig').textContent = J.fin ? '🔁 Jugar otra vez' : J.i === RONDAS - 1 ? 'Ver mi resultado →' : 'Siguiente →'; box.querySelectorAll('#gfcoef input,#gfcoef button').forEach(e => { e.disabled = J.listo; }); }
  function dibDes() {
    const f = funcion(), pts = guia(J.f);
    $('#gfform').textContent = J.listo ? texto(J.f) : typeof f === 'string' ? generica() : 'Tu función: ' + texto(f);
    $('#gfdib').innerHTML = dibujo([{f: J.f, col: '#d99a1c', an: 6}, ...(J.yo ? [{f: J.yo, col: '#2560c4', an: 3, gui: J.listo ? '8 8' : ''}] : [])], cabe(J.f, J.niv === 3 ? 1 : 0), {pts, sinTxt: J.niv !== 1 && !J.pista && !J.listo, alt: J.listo ? 'Gráfico de ' + texto(J.f) : 'Gráfico de la función que debes descubrir'});
    $('#gflee').textContent = `Gráfico ${J.i + 1} de ${RONDAS} · ⭐ ${J.est}` + (J.yo && !J.listo ? ' · Azul: tu intento' : '');
  }
  function revisar() {
    if (!J || J.listo) return; const f = funcion(), fb = $('#gffb');
    if (typeof f === 'string') { fb.className = 'gf-fb mal'; fb.textContent = '✏️ ' + f; return; }
    const nom = NOM[tipo()].map(x => x[0]), g = J.niv === 3 ? f : f.slice(1), b = J.niv === 3 ? J.f : J.f.slice(1), mal = nom.filter((_, i) => Math.abs(g[i] - b[i]) > 1e-6), bien = nom.filter(x => !mal.includes(x));
    J.yo = f; J.int++;
    if (!mal.length) { const e = 4 - J.int; J.est += e; J.listo = true; fb.className = 'gf-fb bien'; fb.textContent = `¡Correcto! Ganaste ${'⭐'.repeat(e)}`; }
    else if (J.int >= 3) { J.listo = true; fb.className = 'gf-fb mal'; fb.textContent = `Era ${texto(J.f)}. Mira los puntos y compara con tu intento, en azul.`; }
    else {
      const k = mal[0], i = nom.indexOf(k); fb.className = 'gf-fb mal';
      fb.textContent = `Todavía no. ${bien.length ? `${bien.join(' y ')} ${bien.length > 1 ? 'están' : 'está'} bien. ` : ''}Revisa ${k}: tiene que ser ${b[i] > g[i] ? 'mayor' : 'menor'}. Te ${J.int === 2 ? 'queda 1 intento' : 'quedan 2 intentos'}.`;
    }
    botones(); dibDes();
  }
  function pista() {
    J.pista = true; const fb = $('#gffb'); fb.className = 'gf-fb';
    fb.textContent = J.niv === 3 ? '💡 c es donde corta al eje Y. Desde el vértice avanza 1 a la derecha: lo que sube o baja es a. Después usa b = −2 · a · (x del vértice).'
      : '💡 n es donde corta al eje Y. Para m, divide lo que sube (o baja, con signo menos) por lo que avanza a la derecha entre los dos puntos.';
    botones(); dibDes();
  }
  function siguiente() {
    if (J.fin) return empezar(); J.i++; if (J.i < RONDAS) return ronda();
    J.i = RONDAS - 1; J.fin = true; const antes = st.rec[J.niv], rec = !Number.isFinite(antes) || J.est > antes; if (rec) st.rec[J.niv] = J.est; guardar();
    const fb = $('#gffb'); fb.className = 'gf-fb bien'; fb.textContent = `${J.est >= 13 ? '🏆 ¡Excelente!' : J.est >= 8 ? '🥈 ¡Bien!' : '🌱 ¡A seguir practicando!'} Juntaste ${J.est} de ${J.max} estrellas.` + (rec ? (Number.isFinite(antes) ? ' ¡Nuevo récord!' : '') : ` Tu récord en este nivel es ${antes}.`);
    botones();
  }

  // ---- imprimir ----
  const CSS = 'body{font:15px/1.45 Arial,Helvetica,sans-serif;color:#111;margin:20px}h1{font-size:21px;margin:0 0 6px}h2{font-size:17px;margin:0 0 6px}svg{display:block;width:100%;height:auto;border:1px solid #bbb;print-color-adjust:exact;-webkit-print-color-adjust:exact}table{border-collapse:collapse;margin:8px 0;width:100%}td,th{border:1px solid #888;padding:4px;text-align:center;font-size:13px}.g{display:grid;grid-template-columns:1fr 1fr;gap:16px 24px}.g>div{break-inside:avoid}.g svg{max-width:290px}.sol{break-before:page}.uno{max-width:460px}.pie{font-size:12px;color:#666}';
  function ventana(tit, cuerpo) {
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${tit}</title><style>${CSS}</style></head><body>${cuerpo}<p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/graficador-de-funciones-recta-parabola.html</p><script>onload=()=>print()<\/script></body></html>`); w.document.close();
  }
  function imprimir() {
    const f = funcion(); if (typeof f === 'string') { $('#gflee').textContent = '✏️ ' + f; return; } const d = datos(f);
    ventana('Gráfico de ' + texto(f), `<h1>${texto(f)}</h1><div class="uno">${dibujo([{f, col: '#2560c4'}], cabe(f, st.z), {pts: puntos(f)})}</div>${tabla(f)}<ul>${d.rows.map(r => `<li>${r[0]}: <b>${r[1]}</b></li>`).join('')}</ul><h2>Pasos</h2><ol>${d.pasos.map(p => `<li>${p}</li>`).join('')}</ol>`);
  }
  function hoja(t) {
    const l = []; while (l.length < 4) { const f = nueva(t === 'p' ? 3 : l.length < 2 ? 1 : 2); if (!l.some(q => String(q) === String(f))) l.push(f); }
    const pide = t === 'p' ? 'Vértice: __________ Corte eje Y: __________' : 'Pendiente: ________ Corte eje Y: __________';
    ventana(t === 'p' ? 'Hoja: parábolas' : 'Hoja: rectas', `<h1>${t === 'p' ? 'Grafica la parábola' : 'Grafica la recta'}</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p><p>Completa la tabla, marca los puntos que caben en el plano y dibuja el gráfico.</p>
      <div class="g">${l.map((f, i) => `<div><h2>${i + 1}. ${texto(f)}</h2>${tabla(f, true)}${dibujo([], 1)}<p>${pide}</p></div>`).join('')}</div>
      <div class="sol"><h1>Respuestas</h1><div class="g">${l.map((f, i) => `<div><h2>${i + 1}. ${texto(f)}</h2>${tabla(f)}${dibujo([{f, col: '#2560c4'}], 1, {pts: f[0] ? guia(f).filter((_, i) => i !== 1) : puntos(f)})}<p>${t === 'p' ? 'Vértice: ' + P(...vertice(f)) : 'Pendiente: ' + N(f[1])}. Corte eje Y: ${P(0, f[2])}.</p></div>`).join('')}</div></div>`);
  }

  // ---- eventos ----
  function vista() {
    const des = st.v === 'des'; guardar(); leo = null;
    const on = (sel, ok) => box.querySelectorAll(sel).forEach(b => { b.classList.toggle('on', ok(b)); b.setAttribute('aria-pressed', ok(b)); });
    on('.nt-tabs button', b => b.dataset.v === st.v); on('#gftipos button', b => b.dataset.t === st.t); on('#gfniv button', b => +b.dataset.n === st.niv);
    $('#gftipos').hidden = $('#gfexp').hidden = $('#gfres').hidden = $('#gfzoom').hidden = des; $('#gfniv').hidden = $('#gfdes').hidden = !des;
    if (des) return empezar(); J = null; controles(); $('#gfej').innerHTML = '<span>Ejemplos:</span>' + EJ[st.t].map((e, i) => `<button type="button" data-e="${i}">${e[0]}</button>`).join(''); explorar();
  }
  const toca = (id, sel, fn) => $(id).addEventListener('click', e => { const b = e.target.closest(sel); if (b && !b.disabled) fn(b); });
  const verTodo = () => { const f = funcion(); if (typeof f !== 'string') st.z = cabe(f); };
  toca('.nt-tabs', 'button', b => { st.v = b.dataset.v; vista(); });
  toca('#gftipos', 'button', b => { st.t = b.dataset.t; J = null; verTodo(); vista(); });
  toca('#gfniv', 'button', b => { st.niv = +b.dataset.n; vista(); });
  toca('#gfej', 'button', b => { st.c[st.t] = EJ[st.t][+b.dataset.e].slice(1); leo = null; verTodo(); ponVals(); explorar(); });
  toca('#gfzoom', 'button', b => { const z = +b.dataset.z; if (z) st.z = Math.max(0, Math.min(ZOOM.length - 1, st.z + z)); else { leo = null; verTodo(); } explorar(); });
  toca('#gfcoef', 'button', b => { const i = +b.dataset.i, x = leer(vals()[i]), p = J && J.niv === 1 ? 1 : .5; pon(i, String(+Math.max(-100, Math.min(100, (Number.isFinite(x) ? x : 0) + p * b.dataset.d)).toFixed(4)).replace('.', ',')); });
  $('#gfcoef').addEventListener('input', e => { const el = e.target; pon(+el.dataset.i, el.type === 'range' ? el.value.replace('.', ',') : el.value, el); });
  $('#gfcoef').addEventListener('keydown', e => { if (e.key === 'Enter' && J && e.target.type === 'text') revisar(); });
  let baja = false; const dib = $('#gfdib');
  const lee = e => { if (J || typeof funcion() === 'string') return; const c = dib.getBoundingClientRect(), [r, g] = ZOOM[st.z], p = g / 2; leo = lim(Math.max(-r, Math.min(r, Math.round(((e.clientX - c.left) / c.width * 2 - 1) * r * 1.04 / p) * p))); explorar(); };
  dib.addEventListener('pointerdown', e => { baja = true; lee(e); }); dib.addEventListener('pointermove', e => { if (baja) lee(e); });
  addEventListener('pointerup', () => { baja = false; }); addEventListener('pointercancel', () => { baja = false; });
  $('#gffija').addEventListener('click', () => { const f = funcion(); fija = fija ? null : typeof f === 'string' ? null : f; explorar(); });
  $('#gfreset').addEventListener('click', () => { st.c[st.t] = [...INI[st.t]]; fija = leo = null; verTodo(); ponVals(); explorar(); });
  $('#gfrev').addEventListener('click', revisar); $('#gfpista').addEventListener('click', pista); $('#gfsig').addEventListener('click', siguiente);
  $('#gfprint').addEventListener('click', imprimir); toca('.cf-acc', '[data-h]', b => hoja(b.dataset.h));
  $('#gffull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen(); } catch (e) {} });

  vista(); box.dataset.ok = '1';
})();
