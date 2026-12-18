// App: Estadística fácil (Calculadoras RACHS). Promedio, mediana, moda, desviación, cuartiles, gráfico y desafío para practicar.
(() => {
  const box = document.querySelector('[data-app="estadistica-promedio-mediana-moda"]'); if (!box) return;
  const $ = s => box.querySelector(s), KEY = 'rachs-app-estadistica';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const num = (x, d = 2) => Number.isFinite(x) ? x.toLocaleString('es-CL', {maximumFractionDigits: d}) : '—';
  const r9 = x => Math.round(x * 1e9) / 1e9;
  const EJ = {
    notas: '5,5 6,2 4,8 6,2 3,9 7,0 5,1 6,2 4,5 5,8',
    goles: '2 0 1 3 1 1 4 0 2 1 1 2 5 0 1',
    r: '2 -1 -1 1,5 -1 3 -1 -0,5 2 -1 -1 2,5'
  };
  let st = {datos: EJ.notas, dec: 'coma', tipo: 'pob', tab: 'calc', best: 0, niv: 'mix'};
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && typeof s.datos === 'string') st = Object.assign(st, s); } catch (e) {}
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  // ---------- leer números ----------
  function leer(txt, dec) {
    const malos = [], vals = [];
    let t = String(txt);
    t = dec === 'coma' ? t.replace(/,(?=\s|$)/g, ' ') : t.replace(/,/g, ' ');
    for (let tok of t.split(/[\s;]+/)) {
      if (!tok) continue;
      let s = tok.replace(/^\+/, '').replace(/[−–]/g, '-');
      if (dec === 'coma') { if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ''); s = s.replace(',', '.'); }
      const x = /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
      if (Number.isFinite(x)) vals.push(x); else malos.push(tok);
    }
    return {vals, malos};
  }

  // ---------- estadísticas ----------
  const medianaDe = a => { const n = a.length; if (!n) return NaN; const m = Math.floor(n / 2); return n % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  function stats(vals, tipo) {
    const a = [...vals].sort((x, y) => x - y), n = a.length;
    const suma = a.reduce((s, x) => s + x, 0), prom = suma / n;
    const med = medianaDe(a);
    const fr = new Map(); for (const x of a) fr.set(x, (fr.get(x) || 0) + 1);
    const maxF = Math.max(...fr.values()), modas = [...fr].filter(([, f]) => f === maxF).map(([x]) => x);
    const sinModa = maxF === 1 || modas.length === fr.size;
    const sc = a.reduce((s, x) => s + (x - prom) ** 2, 0), div = tipo === 'mue' ? n - 1 : n;
    const vari = div > 0 ? sc / div : NaN, de = Math.sqrt(vari);
    const mitad = Math.floor(n / 2), q1 = n > 1 ? medianaDe(a.slice(0, mitad)) : a[0], q3 = n > 1 ? medianaDe(a.slice(n - mitad)) : a[0];
    const ric = q3 - q1, lo = q1 - 1.5 * ric, hi = q3 + 1.5 * ric, atip = n >= 4 ? a.filter(x => x < lo || x > hi) : [];
    return {a, n, suma: r9(suma), prom: r9(prom), med: r9(med), fr, maxF, modas, sinModa, sc, div, vari, de, q1, q3, ric, lo, hi, atip, min: a[0], max: a[n - 1]};
  }

  // ---------- calcular y mostrar ----------
  let ultimo = null, copiaTxt = '';
  function calcular() {
    const {vals, malos} = leer(st.datos, st.dec), msg = $('#esmsg');
    const limpiar = m => { ultimo = null; copiaTxt = ''; $('#esbig').textContent = '—'; $('#essub').textContent = ''; $('#esrows').innerHTML = ''; $('#esorden').innerHTML = '';
      $('#espasos').innerHTML = '<p>Escribe al menos un número para ver el cálculo.</p>'; $('#establa').innerHTML = ''; msg.textContent = m; msg.className = 'msg bad'; dibujar(); };
    if (vals.length > 5000) return limpiar('Son muchos números: la app acepta hasta 5.000.');
    if (!vals.length) return limpiar(malos.length ? 'No encontré números. Revisa cómo escribiste los decimales (elige coma o punto arriba).' : 'Escribe o pega una lista de números, o toca un ejemplo.');
    const S = stats(vals, st.tipo); ultimo = S;
    $('#esbig').textContent = num(S.prom); $('#essub').textContent = 'es el promedio de ' + S.n + (S.n === 1 ? ' número' : ' números');
    const modaTxt = S.sinModa ? 'no hay (ninguno se repite más)' : S.modas.length > 6 ? S.modas.length + ' valores empatados' : S.modas.map(x => num(x, 4)).join(' y ') + ' (' + S.maxF + ' veces)';
    const rows = [['Cantidad de datos (n)', String(S.n)], ['Suma', num(S.suma, 4)], ['Promedio (media)', num(S.prom, 4)], ['Mediana', num(S.med, 4)], ['Moda', modaTxt],
      ['Mínimo', num(S.min, 4)], ['Máximo', num(S.max, 4)], ['Rango (máx. − mín.)', num(r9(S.max - S.min), 4)],
      ['Desviación estándar' + (st.tipo === 'mue' ? ' (muestra)' : ''), S.div > 0 ? num(S.de, 4) : 'falta otro dato'],
      ['Varianza' + (st.tipo === 'mue' ? ' (muestra)' : ''), S.div > 0 ? num(S.vari, 4) : 'falta otro dato'],
      ['Cuartil 1 (Q1)', num(S.q1, 4)], ['Cuartil 3 (Q3)', num(S.q3, 4)]];
    if (S.div > 0 && S.prom > 0) rows.push(['Coeficiente de variación', num(S.de / S.prom * 100, 1) + ' %']);
    $('#esrows').innerHTML = rows.map(r => `<div><small>${esc(r[0])}</small><b>${esc(r[1])}</b></div>`).join('');
    copiaTxt = 'Estadística de ' + S.n + ' datos\n' + rows.map(r => r[0] + ': ' + r[1]).join('\n');
    // mensaje
    let m = '', cls = '';
    if (malos.length) { m = '⚠️ No entendí ' + (malos.length === 1 ? 'este dato y no lo conté: ' : 'estos datos y no los conté: ') + malos.slice(0, 6).join(' · ') + (malos.length > 6 ? '…' : '') + '. '; cls = 'bad'; }
    if (S.n === 1) m += 'Con un solo número, el promedio, la mediana, el mínimo y el máximo son ese mismo número. Agrega más datos.';
    else if (st.tipo === 'mue' && S.n < 2) m += 'Para la desviación de una muestra necesitas al menos 2 datos.';
    else if (S.atip.length) m += `🔎 ${S.atip.length === 1 ? 'Hay 1 dato atípico' : 'Hay ' + S.atip.length + ' datos atípicos'} (${S.atip.slice(0, 5).map(x => num(x, 4)).join(', ')}${S.atip.length > 5 ? '…' : ''}): está${S.atip.length === 1 ? '' : 'n'} muy lejos del resto y mueve${S.atip.length === 1 ? '' : 'n'} el promedio. En estos casos la mediana (${num(S.med, 4)}) representa mejor al grupo.`;
    else if (Math.abs(S.prom - S.med) > 0.25 * (S.de || 0) && S.de > 0) m += `El promedio (${num(S.prom)}) y la mediana (${num(S.med)}) se separan: los datos están cargados hacia ${S.prom > S.med ? 'los valores altos' : 'los valores bajos'}.`;
    else m += `El promedio y la mediana están cerca: los datos se reparten de forma pareja. En promedio, cada dato se aleja ${num(S.de)} del promedio.`;
    msg.textContent = m; msg.className = 'msg ' + cls;
    // datos ordenados
    if (S.n <= 60) {
      const mIdx = S.n % 2 ? [Math.floor(S.n / 2)] : [S.n / 2 - 1, S.n / 2];
      $('#esorden').innerHTML = '<small>Ordenados de menor a mayor (en verde, el centro: la mediana; con borde dorado, la moda):</small><div>' +
        S.a.map((x, i) => `<span class="${mIdx.includes(i) ? 'm' : ''}${!S.sinModa && S.fr.get(x) === S.maxF ? ' mo' : ''}">${num(x, 4)}</span>`).join('') + '</div>';
    } else $('#esorden').innerHTML = `<small>Son ${S.n} datos: van de ${num(S.min, 4)} a ${num(S.max, 4)}. La mitad está bajo ${num(S.med, 4)}.</small>`;
    pasos(S, vals); tabla(S); dibujar();
  }

  function pasos(S, orig) {
    const lista = (arr, max = 30) => arr.slice(0, max).map(x => num(x, 4)).join(' + ') + (arr.length > max ? ' + … (' + (arr.length - max) + ' más)' : '');
    let h = `<h4>Promedio</h4><p>Sumas todos los datos y divides por cuántos son:<br><code>(${esc(lista(orig))}) ÷ ${S.n} = ${num(S.suma, 4)} ÷ ${S.n} = ${num(S.prom, 4)}</code></p>`;
    const m = Math.floor(S.n / 2);
    h += `<h4>Mediana</h4><p>Ordenas los datos de menor a mayor y buscas el del centro. `;
    h += S.n % 2 ? `Como son ${S.n} (impar), el centro es el dato número ${m + 1}: <b>${num(S.med, 4)}</b>.</p>`
      : `Como son ${S.n} (par), hay dos datos al centro, el ${m} y el ${m + 1} (${num(S.a[m - 1], 4)} y ${num(S.a[m], 4)}). La mediana es su promedio: (${num(S.a[m - 1], 4)} + ${num(S.a[m], 4)}) ÷ 2 = <b>${num(S.med, 4)}</b>.</p>`;
    h += `<h4>Moda</h4><p>${S.sinModa ? 'Todos los datos se repiten la misma cantidad de veces, así que no hay moda.' : `Es el dato que más se repite: ${S.modas.slice(0, 6).map(x => num(x, 4)).join(' y ')}, que aparece${S.modas.length > 1 ? 'n' : ''} ${S.maxF} veces.${S.modas.length > 1 ? ' Cuando hay empate, todos son moda.' : ''}`}</p>`;
    h += `<h4>Rango</h4><p>Máximo − mínimo = ${num(S.max, 4)} − ${num(S.min, 4)} = <b>${num(r9(S.max - S.min), 4)}</b>.</p>`;
    if (S.div > 0) {
      const ej = S.a.slice(0, 8).map(x => `(${num(x, 4)} − ${num(S.prom, 4)})² = ${num((x - S.prom) ** 2, 4)}`).join('<br>');
      h += `<h4>Desviación estándar</h4><p>1. A cada dato le restas el promedio y elevas al cuadrado:<br><code>${ej}${S.n > 8 ? '<br>…' : ''}</code><br>2. Sumas esos cuadrados: ${num(S.sc, 4)}.<br>3. Divides por ${st.tipo === 'mue' ? `n − 1 = ${S.div} (porque es una muestra)` : `n = ${S.div}`}: varianza = ${num(S.vari, 4)}.<br>4. Sacas la raíz cuadrada: √${num(S.vari, 4)} = <b>${num(S.de, 4)}</b>.</p>`;
    }
    h += `<h4>Cuartiles</h4><p>Q1 es la mediana de la mitad de abajo y Q3 la mediana de la mitad de arriba${S.n % 2 ? ' (sin contar el dato del centro)' : ''}: Q1 = ${num(S.q1, 4)} y Q3 = ${num(S.q3, 4)}. Entre ellos está la mitad central de los datos.</p>`;
    $('#espasos').innerHTML = h;
  }

  function tabla(S) {
    if (S.fr.size > 25) { $('#establa').innerHTML = `<p>Hay ${S.fr.size} valores distintos: son demasiados para una tabla. Prueba con menos datos o redondea.</p>`; return; }
    let acum = 0;
    $('#establa').innerHTML = '<div class="es-tw"><table><thead><tr><th>Valor</th><th>Veces</th><th>%</th><th>Acumulado</th></tr></thead><tbody>' +
      [...S.fr].map(([x, f]) => { acum += f; return `<tr${!S.sinModa && f === S.maxF ? ' class="mo"' : ''}><td>${num(x, 4)}</td><td>${f}</td><td>${num(f / S.n * 100, 1)} %</td><td>${acum}</td></tr>`; }).join('') +
      `</tbody><tfoot><tr><td>Total</td><td>${S.n}</td><td>100 %</td><td></td></tr></tfoot></table></div>`;
  }

  // ---------- gráfico de puntos + caja ----------
  function dibujar() {
    const cv = $('#escv'), S = ultimo, dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 320;
    const cols = S ? Math.max(1, Math.min(60, Math.floor((w - 40) / 12))) : 1;
    let bins = [], maxC = 0;
    if (S) { const span = S.max - S.min;
      if (S.fr.size <= cols) bins = [...S.fr].map(([x, c]) => [x, c]);
      else { const m = new Map(); for (const x of S.a) { const k = Math.min(cols - 1, Math.floor((x - S.min) / span * cols)); m.set(k, (m.get(k) || 0) + 1); }
        bins = [...m].map(([k, c]) => [S.min + (k + .5) * span / cols, c]); }
      maxC = Math.max(...bins.map(b => b[1])); }
    const dot = S ? Math.max(3, Math.min(7, (w - 40) / Math.max(cols, 1) / 2.4)) : 5;
    const pilaH = S ? Math.min(150, maxC * dot * 2.2) : 0, h = S ? Math.round(pilaH + 110) : 70;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    x.font = '12px system-ui,sans-serif'; x.textBaseline = 'middle';
    if (!S) { x.fillStyle = '#a3a7ad'; x.textAlign = 'center'; x.fillText('Aquí aparece el gráfico de tus datos', w / 2, h / 2); return; }
    const pad = 22, span = S.max - S.min || 1, lo = S.max === S.min ? S.min - .5 : S.min - span * .04, hi = S.max === S.min ? S.max + .5 : S.max + span * .04;
    const X = v => pad + (v - lo) / (hi - lo) * (w - 2 * pad);
    const base = 14 + pilaH, paso = Math.min(dot * 2.2, maxC > 0 ? pilaH / maxC : 0);
    // puntos
    for (const [v, c] of bins) for (let i = 0; i < c; i++) {
      x.beginPath(); x.arc(X(v), base - dot - i * paso, dot, 0, 7);
      x.fillStyle = S.atip.length && (v < S.lo || v > S.hi) ? '#ff8a80' : 'rgba(143,184,255,.85)'; x.fill(); }
    // eje
    const ey = base + 8; x.strokeStyle = '#4a4e55'; x.lineWidth = 1; x.beginPath(); x.moveTo(pad, ey); x.lineTo(w - pad, ey); x.stroke();
    x.fillStyle = '#a3a7ad'; x.textAlign = 'left'; x.fillText(num(S.min, 2), pad, ey + 12); x.textAlign = 'right'; x.fillText(num(S.max, 2), w - pad, ey + 12);
    // caja
    const by = ey + 40, bh = 22; x.strokeStyle = '#8fb8ff'; x.lineWidth = 2;
    const wl = Math.max(S.min, S.a.find(v => v >= S.lo)), wh = Math.min(S.max, [...S.a].reverse().find(v => v <= S.hi));
    x.beginPath(); x.moveTo(X(wl), by); x.lineTo(X(S.q1), by); x.moveTo(X(S.q3), by); x.lineTo(X(wh), by);
    x.moveTo(X(wl), by - 7); x.lineTo(X(wl), by + 7); x.moveTo(X(wh), by - 7); x.lineTo(X(wh), by + 7); x.stroke();
    x.fillStyle = 'rgba(143,184,255,.18)'; x.fillRect(X(S.q1), by - bh / 2, Math.max(2, X(S.q3) - X(S.q1)), bh); x.strokeRect(X(S.q1), by - bh / 2, Math.max(2, X(S.q3) - X(S.q1)), bh);
    for (const v of S.atip) { x.beginPath(); x.arc(X(v), by, 4, 0, 7); x.fillStyle = '#ff8a80'; x.fill(); }
    // mediana y promedio
    x.lineWidth = 3; x.strokeStyle = '#4fd08c'; x.beginPath(); x.moveTo(X(S.med), by - bh / 2 - 4); x.lineTo(X(S.med), by + bh / 2 + 4); x.stroke();
    x.setLineDash([5, 4]); x.lineWidth = 2; x.strokeStyle = '#e3b24f'; x.beginPath(); x.moveTo(X(S.prom), 6); x.lineTo(X(S.prom), by + bh / 2 + 4); x.stroke(); x.setLineDash([]);
    x.fillStyle = '#e3b24f'; x.textAlign = X(S.prom) > w - 90 ? 'right' : 'left'; x.fillText(' promedio ' + num(S.prom, 2) + ' ', X(S.prom), 8);
    x.fillStyle = '#4fd08c'; x.textAlign = X(S.med) > w - 90 ? 'right' : 'left'; x.fillText(' mediana ' + num(S.med, 2) + ' ', X(S.med), by + bh / 2 + 14);
  }

  // ---------- desafío ----------
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  let reto = null, ac = 0, racha = 0;
  function nuevoReto() {
    const tipos = ['prom', 'med', 'moda', 'rango'], t = st.niv === 'mix' ? tipos[rnd(0, 3)] : st.niv;
    const n = rnd(5, 7), a = Array.from({length: n}, () => rnd(1, 20));
    if (t === 'prom') { const s = a.reduce((p, v) => p + v, 0), r = s % n; // ajusta para que el promedio sea entero
      let i = 0; while (r && i < n) { if (a[i] - r >= 1) { a[i] -= r; break; } if (a[i] + (n - r) <= 25) { a[i] += n - r; break; } i++; } }
    if (t === 'moda') { const v = a[rnd(0, n - 1)]; a[rnd(0, n - 1)] = v; const f = new Map(); a.forEach(x => f.set(x, (f.get(x) || 0) + 1));
      const mx = Math.max(...f.values()); if ([...f.values()].filter(c => c === mx).length > 1 || mx < 2) return nuevoReto(); }
    if (t === 'med' && n % 2 === 0) { const s = [...a].sort((p, q) => p - q); if ((s[n / 2 - 1] + s[n / 2]) % 2) a[0] = a[0] < 20 ? a[0] + 1 : a[0] - 1; }
    const S = stats(a, 'pob');
    const resp = t === 'prom' ? S.prom : t === 'med' ? S.med : t === 'moda' ? S.modas[0] : S.max - S.min;
    if (t === 'med' && !Number.isInteger(resp) && Math.random() < .5) return nuevoReto();
    const preg = {prom: '¿Cuál es el <b>promedio</b>?', med: '¿Cuál es la <b>mediana</b>?', moda: '¿Cuál es la <b>moda</b>?', rango: '¿Cuál es el <b>rango</b>?'}[t];
    reto = {t, a, S, resp, listo: false};
    $('#esq').innerHTML = preg; $('#eslista').innerHTML = a.map(v => `<span>${v}</span>`).join('');
    $('#esresp').value = ''; $('#esfb').textContent = 'Escribe tu respuesta y toca «Revisar».'; $('#esfb').className = 'es-fb';
    $('#esok').disabled = false;
  }
  function explicar(r) {
    const S = r.S, s = S.a.join(', ');
    if (r.t === 'prom') return `Suma: ${r.a.join(' + ')} = ${S.suma}. Divides por ${S.n}: ${S.suma} ÷ ${S.n} = ${num(S.prom)}.`;
    if (r.t === 'med') return `Ordenados: ${s}. ` + (S.n % 2 ? `El del centro es ${num(S.med)}.` : `Los dos del centro son ${S.a[S.n / 2 - 1]} y ${S.a[S.n / 2]}; su promedio es ${num(S.med)}.`);
    if (r.t === 'moda') return `El ${S.modas[0]} aparece ${S.maxF} veces: es el que más se repite.`;
    return `Máximo ${S.max} − mínimo ${S.min} = ${S.max - S.min}.`;
  }
  function revisar() {
    if (!reto || reto.listo) return;
    const t = $('#esresp').value.trim().replace(',', '.'), fb = $('#esfb');
    if (!/^-?\d+(\.\d+)?$/.test(t)) { fb.textContent = 'Escribe un número (puedes usar coma: 10,5).'; fb.className = 'es-fb bad'; return; }
    reto.listo = true; $('#esok').disabled = true;
    if (Math.abs(Number(t) - reto.resp) < 1e-6) { ac++; racha++; if (racha > st.best) { st.best = racha; guardar(); }
      fb.textContent = ['🎉 ¡Correcto! ', '⭐ ¡Muy bien! ', '🙌 ¡Exacto! '][rnd(0, 2)] + explicar(reto); fb.className = 'es-fb good'; }
    else { racha = 0; fb.textContent = `Casi. La respuesta es ${num(reto.resp)}. ` + explicar(reto); fb.className = 'es-fb bad'; }
    $('#esac').textContent = ac; $('#esra').textContent = racha; $('#esbest').textContent = st.best;
    $('#esotra').focus();
  }

  // ---------- pestañas y eventos ----------
  function pestana(t) { st.tab = t; guardar();
    box.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
    box.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== t; });
    if (t === 'calc') dibujar(); else if (!reto) nuevoReto(); }
  box.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => pestana(b.dataset.tab)));
  const ta = $('#esdatos');
  ta.addEventListener('input', () => { st.datos = ta.value; guardar(); calcular(); });
  $('#esdec').addEventListener('change', e => { st.dec = e.target.value; guardar(); calcular(); });
  $('#estipo').addEventListener('change', e => { st.tipo = e.target.value; guardar(); calcular(); });
  box.querySelectorAll('[data-ej]').forEach(b => b.addEventListener('click', () => {
    let t = EJ[b.dataset.ej];
    if (b.dataset.ej === 'azar') { const n = rnd(8, 20); t = Array.from({length: n}, () => rnd(1, 50)).join(' '); }
    if (st.dec === 'punto') t = t.replace(/,/g, '.');
    st.datos = ta.value = t; guardar(); calcular(); }));
  $('#esborrar').addEventListener('click', () => { st.datos = ta.value = ''; guardar(); calcular(); ta.focus(); });
  $('#escopy').addEventListener('click', async () => { const b = $('#escopy');
    if (!copiaTxt) { b.textContent = 'Primero escribe datos'; } else try { await navigator.clipboard.writeText(copiaTxt); b.textContent = '✅ Copiado'; } catch (e) { b.textContent = 'No se pudo copiar'; }
    setTimeout(() => { b.textContent = '📋 Copiar resultados'; }, 1800); });
  $('#esok').addEventListener('click', revisar);
  $('#esresp').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); reto && reto.listo ? nuevoReto() : revisar(); } });
  $('#esotra').addEventListener('click', () => { nuevoReto(); $('#esresp').focus(); });
  $('#esniv').addEventListener('change', e => { st.niv = e.target.value; guardar(); nuevoReto(); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(dibujar, 150); });

  ta.value = st.datos; $('#esdec').value = st.dec === 'punto' ? 'punto' : 'coma'; st.dec = $('#esdec').value;
  $('#estipo').value = st.tipo === 'mue' ? 'mue' : 'pob'; st.tipo = $('#estipo').value;
  $('#esniv').value = ['mix', 'prom', 'med', 'moda', 'rango'].includes(st.niv) ? st.niv : 'mix'; st.niv = $('#esniv').value;
  $('#esbest').textContent = st.best || 0;
  calcular(); pestana(st.tab === 'des' ? 'des' : 'calc');
  box.dataset.ok = '1';
})();
