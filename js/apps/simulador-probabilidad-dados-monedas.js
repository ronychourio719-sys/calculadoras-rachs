// App: Probabilidades con dados y monedas (Calculadoras RACHS). Ley de los grandes números y juego de comparar probabilidades.
(() => {
  const box = document.querySelector('[data-app="simulador-probabilidad-dados-monedas"]'); if (!box) return;
  const $ = s => box.querySelector(s), $$ = s => [...box.querySelectorAll(s)], KEY = 'rachs-app-probabilidad', MAX = 1000000, TOTAL = 10;
  const num = (x, d = 0) => Number.isFinite(x) ? x.toLocaleString('es-CL', {maximumFractionDigits: d}) : '—';
  const pct = (x, d = 1) => num(x * 100, d) + ' %';
  const azar = k => Math.floor(Math.random() * k);
  const CARAS = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
  const dado = x => `<i class="pb-dado" role="img" aria-label="dado ${x + 1}">${CARAS[x]}</i>`;
  const mon = x => `<i class="pb-mon${x ? '' : ' s'}">${x ? 'Cara' : 'Sello'}</i>`;

  // Cada experimento: nombres de los resultados, casos favorables de cada uno, total de casos y cómo lanzar
  const EXP = {
    moneda: {nom: ['Cara', 'Sello'], frase: ['cara', 'sello'], casos: [1, 1], tot: 2, sigue: 0,
      tirar: () => { const a = azar(2); return [a ? 0 : 1, [a]]; }, ver: d => d.map(mon).join('')},
    dado: {nom: ['1', '2', '3', '4', '5', '6'], frase: ['un 1', 'un 2', 'un 3', 'un 4', 'un 5', 'un 6'], casos: [1, 1, 1, 1, 1, 1], tot: 6, sigue: 5,
      tirar: () => { const a = azar(6); return [a, [a]]; }, ver: d => d.map(dado).join('')},
    dados2: {nom: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(String), frase: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(x => 'suma ' + x), casos: [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1], tot: 36, sigue: 5,
      tirar: () => { const a = azar(6), b = azar(6); return [a + b, [a, b]]; }, ver: d => d.map(dado).join('') + `<b>= ${d[0] + d[1] + 2}</b>`},
    monedas3: {nom: ['0 caras', '1 cara', '2 caras', '3 caras'], frase: ['ninguna cara', 'una cara', 'dos caras', 'tres caras'], casos: [1, 3, 3, 1], tot: 8, sigue: 3,
      tirar: () => { const d = [azar(2), azar(2), azar(2)]; return [d[0] + d[1] + d[2], d]; }, ver: d => d.map(mon).join('')}
  };

  let st = {modo: 'moneda', rec: 0};
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { if (EXP[s.modo]) st.modo = s.modo; if (s.rec >= 0 && s.rec <= TOTAL) st.rec = Math.floor(s.rec); } } catch (e) {}
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  // ---------- Lanzar ----------
  let n, cu, racha, rachaMax, sig, hist, ultimos;
  function cero() {
    const k = EXP[st.modo].nom.length;
    n = 0; cu = Array(k).fill(0); racha = 0; rachaMax = Array(k).fill(0); hist = []; ultimos = []; cero.prev = -1; sig = EXP[st.modo].sigue;
  }
  function lanzar(veces) {
    const X = EXP[st.modo], hasta = Math.min(MAX, n + veces), nuevos = [];
    while (n < hasta) {
      const [r, d] = X.tirar();
      n++; cu[r]++;
      racha = r === cero.prev ? racha + 1 : 1; cero.prev = r; if (racha > rachaMax[r]) rachaMax[r] = racha;
      const ult = hist.length ? hist[hist.length - 1][0] : 0;
      if (n <= 100 || n >= ult * 1.03 || n === hasta) hist.push([n, cu.slice()]);
      if (hasta - n < 10) nuevos.push(d);
    }
    if (nuevos.length) ultimos = nuevos;
    pintar();
  }

  function pintar() {
    const X = EXP[st.modo], p = X.casos[sig] / X.tot, fr = n ? cu[sig] / n : 0;
    $$('#pbmodos button').forEach(b => { const on = b.dataset.modo === st.modo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $$('#pbtirar [data-n]').forEach(b => { b.disabled = n >= MAX; });
    $('#pbult').innerHTML = !n ? '<small>Aquí verás tus lanzamientos</small>'
      : `<small>${n === 1 || ultimos.length === 1 ? 'Último lanzamiento' : 'Últimos ' + ultimos.length + ' lanzamientos'}</small><div>${ultimos.map(d => `<span>${X.ver(d)}</span>`).join('')}</div>`;
    $('#pbbig').textContent = n ? pct(fr) : '—';
    $('#pbsub').textContent = n ? `salió ${X.frase[sig]} en ${num(n)} ${n === 1 ? 'lanzamiento' : 'lanzamientos'}` : 'Toca un botón para lanzar';
    const tope = Math.max(...X.casos.map(c => c / X.tot), ...(n ? cu.map(c => c / n) : [0]));
    $('#pbbarras').innerHTML = X.nom.map((t, i) => {
      const q = X.casos[i] / X.tot, f = n ? cu[i] / n : 0;
      return `<button type="button" data-i="${i}" class="${i === sig ? 'on' : ''}" aria-pressed="${i === sig}" aria-label="${t}: salió ${num(cu[i])} veces, ${pct(f)}; esperado ${pct(q)}"><span>${t}</span><u><i style="width:${(f / tope * 100).toFixed(2)}%"></i><s style="left:${(q / tope * 100).toFixed(2)}%"></s></u><b>${n ? pct(f) : '—'}</b><small>${num(cu[i])}</small></button>`;
    }).join('');
    const dif = cu[sig] - n * p, rows = [['Probabilidad teórica', `${X.casos[sig]}/${X.tot} = ${pct(p, 2)}`]];
    if (n) {
      rows.push(['Veces que salió', num(cu[sig])], ['Veces esperadas', num(n * p, 1)],
        ['Diferencia en veces', (dif > 0 ? '+' : dif < 0 ? '−' : '') + num(Math.abs(dif), 1)],
        ['Diferencia en el porcentaje', num(Math.abs(fr - p) * 100, 2) + ' puntos'],
        ['Racha más larga', num(rachaMax[sig]) + (rachaMax[sig] === 1 ? ' vez' : ' seguidas')]);
    }
    $('#pbrows').innerHTML = rows.map(r => `<div><small>${r[0]}</small><b>${r[1]}</b></div>`).join('');
    $('#pbgt').textContent = `Camino del porcentaje de «${X.frase[sig]}» a medida que lanzas`;
    let m;
    if (!n) m = 'Prueba así: lanza 10 veces y mira el porcentaje. Después lanza 1.000 y compara.';
    else if (n >= MAX) m = 'Llegaste a 1.000.000 de lanzamientos, el máximo de la app. Toca «Empezar de cero» para otro experimento.';
    else if (n < 30) m = `Con ${num(n)} ${n === 1 ? 'lanzamiento' : 'lanzamientos'} manda la suerte: el porcentaje salta mucho y todavía no dice nada. Lanza más.`;
    else {
      const ee = Math.sqrt(p * (1 - p) / n), z = Math.abs(fr - p) / ee;
      m = z <= 1.96 ? `La diferencia es normal para ${num(n)} lanzamientos. ` : 'Saliste un poco de la variación normal. Pasa más o menos 1 de cada 20 veces, aunque el dado o la moneda sean justos. ';
      m += n < 1000 ? 'Lanza 1.000 más y mira cómo el porcentaje se acerca a la línea blanca.' : 'Fíjate: con miles de lanzamientos el porcentaje queda muy cerca del teórico, aunque la diferencia en veces no llegue a cero.';
    }
    $('#pbmsg').textContent = m;
    dibujar();
  }

  function dibujar() {
    const cv = $('#pbcv'), w = cv.clientWidth; if (!w) return;
    const X = EXP[st.modo], p = X.casos[sig] / X.tot, dpr = window.devicePixelRatio || 1, h = Math.max(190, Math.min(280, w * .5));
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    c.font = '12px system-ui,sans-serif';
    if (n < 2) { c.fillStyle = '#a3a7ad'; c.textAlign = 'center'; c.fillText('Lanza más veces para ver el gráfico', w / 2, h / 2); return; }
    const L = 48, R = 12, T = 12, B = 26, lmax = Math.log(n);
    let d = .06; for (const [k, a] of hist) if (k >= 8 || k === n) d = Math.max(d, Math.abs(a[sig] / k - p) * 1.15);
    const lo = Math.max(0, p - d), hi = Math.min(1, p + d);
    const px = k => L + Math.log(k) / lmax * (w - L - R), py = y => T + (hi - y) / (hi - lo) * (h - T - B);
    c.save(); c.beginPath(); c.rect(L, T, w - L - R, h - T - B); c.clip();
    const pts = Array.from({length: 61}, (_, i) => Math.exp(lmax * i / 60)), ee = k => 1.96 * Math.sqrt(p * (1 - p) / k);
    c.beginPath(); pts.forEach((k, i) => c[i ? 'lineTo' : 'moveTo'](px(k), py(p + ee(k)))); [...pts].reverse().forEach(k => c.lineTo(px(k), py(p - ee(k)))); c.closePath();
    c.fillStyle = 'rgba(90,140,215,.28)'; c.fill();
    c.beginPath(); c.moveTo(L, py(p)); c.lineTo(w - R, py(p)); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.setLineDash([6, 4]); c.stroke(); c.setLineDash([]);
    c.beginPath(); hist.forEach(([k, a], i) => c[i ? 'lineTo' : 'moveTo'](px(k), py(a[sig] / k))); c.strokeStyle = '#e3b24f'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke();
    c.restore();
    c.fillStyle = '#a3a7ad'; c.textAlign = 'right'; c.textBaseline = 'middle';
    c.fillText(pct(hi), L - 6, T + 6); c.fillText(pct(lo), L - 6, h - B - 6);
    if (py(p) - T > 22 && h - B - py(p) > 22) c.fillText(pct(p), L - 6, py(p));
    c.textBaseline = 'alphabetic';
    let prev = -99;
    for (let k = 1; k <= n; k *= 10) if (px(k) - prev > 44 && px(k) < w - R - 55) { c.textAlign = k === 1 ? 'left' : 'center'; c.fillText(num(k), px(k), h - 8); prev = px(k); }
    c.textAlign = 'right'; c.fillText(num(n), w - R, h - 8);
  }

  // ---------- Juego: ¿qué es más probable? ----------
  // dim: caras de cada objeto (6 = dado con valores 1 a 6; 2 = moneda con 1 = cara, 0 = sello)
  const suma = d => d.reduce((a, b) => a + b, 0), D1 = [6], D2 = [6, 6], M = k => Array(k).fill(2);
  const EV = [
    ['🎲', 'Sacar un 6 con un dado', D1, d => d[0] === 6], ['🎲', 'Sacar un número par con un dado', D1, d => d[0] % 2 === 0],
    ['🎲', 'Sacar más de 4 con un dado', D1, d => d[0] > 4], ['🎲', 'Sacar 4 o menos con un dado', D1, d => d[0] <= 4],
    ['🎲🎲', 'Sumar 7 con dos dados', D2, d => suma(d) === 7], ['🎲🎲', 'Sumar 12 con dos dados', D2, d => suma(d) === 12],
    ['🎲🎲', 'Sumar 2 con dos dados', D2, d => suma(d) === 2], ['🎲🎲', 'Sumar 6 con dos dados', D2, d => suma(d) === 6],
    ['🎲🎲', 'Sumar 10 o más con dos dados', D2, d => suma(d) >= 10], ['🎲🎲', 'Sacar dos números iguales con dos dados', D2, d => d[0] === d[1]],
    ['🎲🎲', 'Sacar al menos un 6 con dos dados', D2, d => d.includes(6)], ['🎲🎲', 'Que la suma de dos dados sea par', D2, d => suma(d) % 2 === 0],
    ['🪙', 'Sacar cara con una moneda', M(1), d => d[0] === 1], ['🪙', 'Sacar cara, si las 5 veces anteriores salió cara', M(1), d => d[0] === 1],
    ['🪙🪙', 'Sacar dos caras con dos monedas', M(2), d => suma(d) === 2], ['🪙🪙', 'Sacar una cara y un sello con dos monedas', M(2), d => suma(d) === 1],
    ['🪙🪙', 'Sacar al menos una cara con dos monedas', M(2), d => suma(d) >= 1], ['🪙🪙🪙', 'Que tres monedas salgan todas iguales', M(3), d => suma(d) % 3 === 0],
    ['🪙🪙🪙', 'Sacar justo dos caras con tres monedas', M(3), d => suma(d) === 2], ['🪙🪙🪙🪙', 'Sacar justo dos caras con cuatro monedas', M(4), d => suma(d) === 2]
  ].map(([ico, txt, dim, ok]) => {
    let todos = [[]]; for (const k of dim) todos = todos.flatMap(a => Array.from({length: k}, (_, i) => [...a, k === 6 ? i + 1 : i]));
    return {ico, txt, dim, ok, fav: todos.filter(ok).length, tot: todos.length};
  });
  const simular = (e, v) => { let k = 0; for (let i = 0; i < v; i++) if (e.ok(e.dim.map(c => c === 6 ? azar(6) + 1 : azar(2)))) k++; return k; };
  const cmp = (a, b) => Math.sign(a.fav * b.tot - b.fav * a.tot);
  let ronda, aciertos, usadas, par, listo;

  function partida() { ronda = 0; aciertos = 0; usadas = new Set(); $('#pbfin').hidden = true; $('#pbjuego').hidden = false; pregunta(); }
  function pregunta() {
    ronda++; listo = false;
    const quiereIgual = Math.random() < .25; let a, b, id, t = 0;
    do { a = azar(EV.length); b = azar(EV.length); id = Math.min(a, b) + '-' + Math.max(a, b); t++; }
    while (a === b || usadas.has(id) || (t < 500 && (cmp(EV[a], EV[b]) === 0) !== quiereIgual));
    usadas.add(id); par = [EV[a], EV[b]];
    $('#pbopc').innerHTML = par.map((e, i) => `<button type="button" data-r="${i ? -1 : 1}"><em>${e.ico}</em><span>${e.txt}</span></button>`).join('') + '<button type="button" data-r="0" class="ig"><span>⚖️ Son igual de probables</span></button>';
    $('#pbfb').innerHTML = ''; $('#pbsig').hidden = true; marcador();
  }
  function marcador() { $('#pbnum').textContent = `Pregunta ${ronda} de ${TOTAL}`; $('#pbac').textContent = aciertos; $('#pbrec').textContent = st.rec; }
  function responder(r) {
    if (listo) return; listo = true;
    const ok = cmp(par[0], par[1]), bien = r === ok; if (bien) aciertos++;
    $$('#pbopc button').forEach(b => { const v = Number(b.dataset.r); b.disabled = true; if (v === ok) b.classList.add('bien'); else if (v === r) b.classList.add('mal'); });
    const V = 10000, linea = e => { const k = simular(e, V); return `<li><b>${e.txt}:</b> ${e.fav} de ${e.tot} casos = ${pct(e.fav / e.tot)}. Recién lo lanzamos ${num(V)} veces y pasó ${num(k)} (${pct(k / V)}).</li>`; };
    const memoria = par.some(e => e.txt.includes('anteriores')) ? '<p>La moneda no tiene memoria: aunque salgan 5 caras seguidas, la próxima sigue siendo 1 de 2.</p>' : '';
    $('#pbfb').innerHTML = `<p class="${bien ? 'ok' : 'no'}">${bien ? '¡Bien! 🎉' : 'Casi. '}${bien ? '' : ok ? 'Era: ' + par[ok > 0 ? 0 : 1].txt.toLowerCase() + '.' : 'Son igual de probables.'}</p><ul>${par.map(linea).join('')}</ul>${memoria}`;
    $('#pbsig').hidden = false; $('#pbsig').textContent = ronda < TOTAL ? 'Siguiente ➡️' : 'Ver mi resultado 🏁'; marcador();
  }
  function fin() {
    const nuevo = aciertos > st.rec; if (nuevo) { st.rec = aciertos; guardar(); }
    marcador(); $('#pbjuego').hidden = true;
    const f = $('#pbfin'); f.hidden = false;
    f.innerHTML = `<h3>${aciertos} de ${TOTAL} correctas</h3><p>${nuevo ? '🏆 ¡Nuevo récord! ' : ''}${aciertos >= 8 ? 'Tienes muy buen ojo para las probabilidades.' : aciertos >= 5 ? 'Vas bien. Un truco: cuenta los casos que sirven y divídelos por todos los casos posibles.' : 'La intuición engaña a todos. Cuenta los casos que sirven y divídelos por todos los casos posibles.'}</p><button type="button" class="nt-prim" id="pbotra">🔁 Jugar de nuevo</button>`;
  }

  // ---------- Eventos ----------
  $$('[data-tab]').forEach(b => b.addEventListener('click', () => {
    $$('[data-tab]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
    $$('[data-panel]').forEach(x => { x.hidden = x.dataset.panel !== b.dataset.tab; });
    if (b.dataset.tab === 'exp') dibujar();
  }));
  $('#pbmodos').addEventListener('click', e => { const b = e.target.closest('[data-modo]'); if (!b || b.dataset.modo === st.modo) return; st.modo = b.dataset.modo; guardar(); cero(); pintar(); });
  $('#pbtirar').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) lanzar(Number(b.dataset.n)); });
  $('#pbcero').addEventListener('click', () => { cero(); pintar(); });
  $('#pbbarras').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; sig = Number(b.dataset.i); pintar(); $(`#pbbarras [data-i="${sig}"]`).focus({preventScroll: true}); });
  $('#pbopc').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) responder(Number(b.dataset.r)); });
  $('#pbsig').addEventListener('click', () => ronda < TOTAL ? pregunta() : fin());
  $('#pbfin').addEventListener('click', e => { if (e.target.closest('#pbotra')) partida(); });
  window.addEventListener('resize', dibujar);
  cero(); pintar(); partida();
  box.dataset.ok = '1';
})();
