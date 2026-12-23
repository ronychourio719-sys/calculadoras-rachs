// App: Fracciones con pizzas (Calculadoras RACHS). Para niños: sin anuncios, sin registro, sin datos personales.
(() => {
  const box = document.querySelector('[data-app="fracciones-con-pizzas-ninos"]'); if (!box) return;
  const $ = s => box.querySelector(s), R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const mezclar = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const MODOS = ['explorar', 'leer', 'servir', 'comparar'], PREGS = 10, MAXC = 12;
  const svg = $('#fpsvg');

  // Lo guardado: modo, nivel, sonido, récords por modo y nivel, estrellas totales
  let st = {modo: 'explorar', nivel: 1, sonido: true, rec: {}, total: 0};
  try { const s = JSON.parse(localStorage.getItem('rachs-fracciones') || '{}');
    if (MODOS.includes(s.modo)) st.modo = s.modo; if ([1, 2, 3].includes(s.nivel)) st.nivel = s.nivel;
    if (s.sonido === false) st.sonido = false;
    if (s.rec && typeof s.rec === 'object') st.rec = s.rec; if (Number.isFinite(s.total) && s.total >= 0) st.total = s.total; } catch (e) {}
  const guardar = () => { try { localStorage.setItem('rachs-fracciones', JSON.stringify(st)); } catch (e) {} };

  let ac = null;
  function tono(fs, dur = .16) { if (!st.sonido) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; o.connect(g); g.connect(ac.destination);
    const t = ac.currentTime + k * .1; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.start(t); o.stop(t + dur + .02); }); } catch (e) {} }

  // ---- fracciones: siempre [arriba, abajo] ----
  const mcd = (a, b) => b ? mcd(b, a % b) : a, mcm = (a, b) => a / mcd(a, b) * b;
  const simple = ([a, b]) => { const g = mcd(a, b) || 1; return [a / g, b / g]; };
  const igual = (x, y) => x[0] * y[1] === y[0] * x[1], mayor = (x, y) => x[0] * y[1] > y[0] * x[1];
  const cl = f => f[0] + '/' + f[1];
  const CARD = ['cero', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
  const PARTE = {2: 'medio', 3: 'tercio', 4: 'cuarto', 5: 'quinto', 6: 'sexto', 7: 'séptimo', 8: 'octavo', 9: 'noveno', 10: 'décimo', 11: 'onceavo', 12: 'doceavo'};
  const enPal = ([a, b]) => CARD[a] + ' ' + PARTE[b] + (a === 1 ? '' : 's');
  const trozos = k => k === 1 ? '1 trozo' : k + ' trozos';
  const F = f => `<span class="fp-f" role="img" aria-label="${enPal(f)}"><i>${f[0]}</i><i>${f[1]}</i></span>`;

  // ---- dibujo de la pizza (SVG) ----
  const P = (r, g) => (r * Math.sin(g * Math.PI / 180)).toFixed(1) + ' ' + (-r * Math.cos(g * Math.PI / 180)).toFixed(1);
  const cuna = (r, a, b) => `M0 0L${P(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${P(r, b)}Z`;
  const llenos = (k, d) => Array.from({length: d}, (_, i) => i < k);
  function pizza(on, linea) {        // linea: solo contornos, para colorear en papel
    const d = on.length, w = 360 / d;
    let s = `<circle r="108" fill="#fff" stroke="${linea ? '#111' : '#c9d3e0'}" stroke-width="${linea ? 1 : 4}"/>`;
    on.forEach((x, i) => {
      const a = i * w, b = a + w, m = a + w / 2; s += `<g class="fp-t" data-i="${i}">`;
      if (linea) s += `<path d="${cuna(98, a, b)}" fill="${x ? '#bbb' : '#fff'}" stroke="#111" stroke-width="2.5"/>`;
      else if (!x) s += `<path d="${cuna(98, a, b)}" fill="#f3f6fa" stroke="#9aa9bb" stroke-width="2" stroke-dasharray="5 5"/>`;
      else {
        s += `<path d="${cuna(98, a, b)}" fill="#d98e3f"/><path d="${cuna(86, a, b)}" fill="#ffd25e"/>`;
        const filas = w >= 90 ? [[62, m - w / 4], [62, m + w / 4], [30, m]] : w >= 45 ? [[66, m - w / 5], [48, m + w / 5]] : [[64, m]];
        filas.forEach(([r, g]) => { const [x1, y1] = P(r, g).split(' '); s += `<circle cx="${x1}" cy="${y1}" r="${w < 45 ? 9 : 10.5}" fill="#d9413b" stroke="#a92a2a" stroke-width="1.5"/>`; });
        const [hx, hy] = P(76, m + w * .28).split(' '); s += `<ellipse cx="${hx}" cy="${hy}" rx="5" ry="2.6" fill="#3c9a4b" transform="rotate(${(m + 40).toFixed(0)} ${hx} ${hy})"/>`;
        s += `<path d="${cuna(98, a, b)}" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>`;
      }
      s += '</g>';
    });
    return s;
  }
  const mini = f => `<svg viewBox="-112 -112 224 224" role="img" aria-label="Pizza con ${enPal(f)}">${pizza(llenos(f[0], f[1]))}</svg>`;

  // ---- estado ----
  let on = llenos(6, 8), J = null, espera = null;
  const cuantos = () => on.filter(Boolean).length;
  const movible = () => st.modo === 'explorar' || !!(J && J.modo === 'servir' && !J.bloq);
  const ver = (ids, v) => ids.split(' ').forEach(id => { $('#fp' + id).hidden = !v; });

  function dibujar() {
    svg.innerHTML = pizza(on); const k = cuantos(), d = on.length, mv = movible();
    svg.setAttribute('aria-label', `Pizza cortada en ${d} trozos; hay ${k}`);
    svg.classList.toggle('mueve', mv);
    box.querySelectorAll('#fpctrl [data-k]').forEach(b => { b.disabled = +b.dataset.k < 0 ? k === 0 : k === d; });
    box.querySelectorAll('#fpctrl [data-c]').forEach(b => { b.disabled = +b.dataset.c < 0 ? d === 2 : d === MAXC; });
    if (st.modo === 'explorar') {
      const f = [k, d], s = simple(f);
      $('#fpres').innerHTML = `${F(f)}<p class="rl-pal"><b>${enPal(f)}</b><small>${k === 0 ? 'No queda nada: es 0' : k === d ? '¡Es 1 pizza entera!' : `Quedan ${trozos(k)} y faltan ${d - k}`.replace('Quedan 1 trozo', 'Queda 1 trozo').replace('faltan 1', 'falta 1')}</small></p>`;
      $('#fppista').innerHTML = `<p>🔵 <b>${d}</b> va abajo (denominador): en cuántos trozos iguales se cortó la pizza.</p><p>🔴 <b>${k}</b> va arriba (numerador): cuántos trozos hay.</p>`;
      const eq = []; if (k > 0 && k < d) for (let q = s[1]; q <= MAXC; q += s[1]) if (q !== d) eq.push([s[0] * q / s[1], q]);
      $('#fpeq').innerHTML = eq.length ? `<p><b>✨ ¡Es la misma cantidad de pizza!</b> Estas fracciones son equivalentes:</p><div>${eq.map(e => `<span>${mini(e)}${F(e)}</span>`).join('')}</div>` : '';
    } else if (J && J.modo === 'servir' && !J.bloq) $('#fpres').innerHTML = `<p class="rl-pal">En el plato hay <b>${trozos(k)}</b></p>`;
  }
  function marcar() {
    box.querySelectorAll('#fpmodos button').forEach(b => { const x = b.dataset.m === st.modo; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    box.querySelectorAll('#fpniveles button').forEach(b => { const x = +b.dataset.n === st.nivel; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    $('#fpsnd').textContent = st.sonido ? '🔊' : '🔇'; $('#fpsnd').setAttribute('aria-pressed', st.sonido);
    $('#fpniveles').hidden = st.modo === 'explorar';
    box.querySelectorAll('.fp-corte').forEach(b => { b.hidden = st.modo !== 'explorar'; });
  }
  function explorar() {
    clearTimeout(espera); J = null; st.modo = 'explorar'; guardar(); marcar();
    if (on.length < 2 || !cuantos()) on = llenos(6, 8);
    ver('card uno res ctrl tip pista eq jugar', true); ver('fin barra meterw dos opc listo verpista sig', false);
    $('#fpq').innerHTML = '🔪 Corta la pizza y saca trozos. ¿Qué fracción queda?'; $('#fpfb').textContent = ''; $('#fpfb').className = 'k-fb';
    dibujar();
  }

  // ---- preguntas ----
  const CORTES = {1: [2, 3, 4, 6], 2: [5, 6, 8, 10], 3: [6, 8, 9, 10, 12]};
  const todas = ds => ds.flatMap(d => Array.from({length: d - 1}, (_, i) => [i + 1, d]));
  const bolsa = n => mezclar(todas(CORTES[n]).filter(f => n < 3 || mcd(f[0], f[1]) > 1));
  function pares(n) {
    const t = todas({1: [2, 3, 4, 6], 2: [2, 3, 4, 5, 6, 8, 10], 3: [3, 4, 5, 6, 8, 9, 10, 12]}[n]), ig = [], di = [];
    t.forEach((a, i) => t.slice(i + 1).forEach(b => {
      if (igual(a, b)) ig.push([a, b]);
      else if (n < 3 ? a[0] === b[0] || a[1] === b[1] : a[0] !== b[0] && a[1] !== b[1]) di.push([a, b]); }));
    return mezclar([...mezclar(ig).slice(0, 2), ...mezclar(di).slice(0, 8)]).map(p => Math.random() < .5 ? p : [p[1], p[0]]);
  }
  function opciones(f, n) {          // una correcta y tres con valores distintos (nunca una equivalente)
    const [k, d] = f, c = [[d - k, d], [k, d + 1], [k + 1, d], [k - 1, d]], out = [n === 3 ? simple(f) : f];
    if (d - k > k && d - k <= MAXC) c.push([k, d - k]);       // confundir «trozos que faltan» con «total»
    const pon = x => { if (n === 3) x = simple(x); if (x[0] > 0 && x[0] < x[1] && x[1] <= MAXC && out.length < 4 && !out.some(o => igual(o, x))) out.push(x); };
    mezclar(c).forEach(pon); mezclar(todas([2, 3, 4, 5, 6, 8, 10])).forEach(pon);
    return mezclar(out);
  }
  function empezar() {
    clearTimeout(espera); guardar(); marcar();
    J = {modo: st.modo, nivel: st.nivel, i: 0, est: 0, bloq: false, lista: (st.modo === 'comparar' ? pares(st.nivel) : bolsa(st.nivel)).slice(0, PREGS)};
    ver('fin jugar eq', false); ver('card barra meterw', true); pregunta();
  }
  function pregunta() {
    const p = J.p = J.lista[J.i], m = J.modo, n = J.nivel; J.bloq = false;
    $('#fpnum').textContent = `Pregunta ${J.i + 1} de ${PREGS}`; $('#fpest').textContent = '⭐ ' + J.est; $('#fpmeter').style.width = J.i / PREGS * 100 + '%';
    $('#fpfb').textContent = ''; $('#fpfb').className = 'k-fb'; $('#fppista').innerHTML = ''; $('#fpres').innerHTML = '';
    ver('pista sig', false); ver('verpista', true);
    ver('uno', m !== 'comparar'); ver('dos', m === 'comparar'); ver('opc', m === 'leer'); ver('res ctrl listo', m === 'servir'); ver('tip', m === 'servir' && J.i === 0);
    if (m === 'comparar') {
      $('#fpq').innerHTML = '⚖️ ¿Dónde hay más pizza?<small>Las dos pizzas son del mismo tamaño</small>';
      $('#fpdos').innerHTML = p.map((f, i) => `<button type="button" data-r="${i}">${mini(f)}${F(f)}<small>${enPal(f)}</small></button>`).join('') + '<button type="button" data-r="2" class="ig">🟰 Hay lo mismo</button>';
      $('#fpdos').classList.toggle('tapa', n > 1);            // en Medio y Difícil la pizza aparece con la pista o al responder
      return;
    }
    if (m === 'leer') {
      const giro = R(0, p[1] - 1); on = llenos(p[0], p[1]).map((_, i, a) => a[(i + giro) % a.length]);
      $('#fpq').innerHTML = n === 3 ? '❓ ¿Cuánta pizza queda?<small>Busca la fracción equivalente más simple</small>' : '❓ ¿Qué fracción de la pizza queda?';
      $('#fpopc').innerHTML = opciones(p, n).map(f => `<button type="button" data-v="${cl(f)}">${F(f)}</button>`).join('');
    } else {
      on = llenos(0, p[1]); const f = n === 3 ? simple(p) : p;
      $('#fpq').innerHTML = `🍽️ Sirve ${F(f)} de la pizza<small>${enPal(f)}${n === 3 ? ` · la pizza tiene ${p[1]} trozos` : ''}</small>`;
    }
    dibujar();
  }
  function porque() {                // explicación completa, después de responder mal
    const p = J.p;
    if (J.modo === 'comparar') {
      const [a, b] = p, g = mayor(a, b) ? a : b, c = g === a ? b : a;
      if (a[1] === b[1]) return `<p>Los trozos son del mismo tamaño, así que gana la que tiene más: ${trozos(g[0])} es más que ${c[0]}.</p>`;
      if (a[0] === b[0]) return `<p>Las dos tienen ${trozos(a[0])}. Pero una pizza cortada en ${g[1]} tiene trozos <b>más grandes</b> que una cortada en ${c[1]}.</p>`;
      const m = mcm(a[1], b[1]), x = a[0] * m / a[1], y = b[0] * m / b[1];
      return `<p>Pásalas al mismo número de abajo (${m}):</p><p><b>${cl(a)} = ${x}/${m}</b> y <b>${cl(b)} = ${y}/${m}</b>. ${x === y ? '¡Son iguales!' : `${Math.max(x, y)} es más que ${Math.min(x, y)}.`}</p>`;
    }
    const s = simple(p), g = p[0] / s[0];
    if (J.modo === 'leer') return `<p>La pizza tiene ${p[1]} trozos en total y ${p[0] === 1 ? 'queda 1' : 'quedan ' + p[0]}: <b>${cl(p)}</b>.</p>` + (g > 1 ? `<p>Divide arriba y abajo por ${g}: ${cl(p)} = <b>${cl(s)}</b>.</p>` : '');
    if (J.nivel < 3) return `<p>El ${p[1]} de abajo dice que hay ${p[1]} trozos en total. El ${p[0]} de arriba dice cuántos servir: <b>${trozos(p[0])}</b>.</p>`;
    return `<p>Reparte los ${p[1]} trozos en ${s[1]} grupos iguales: ${p[1]} ÷ ${s[1]} = ${g} en cada grupo.</p><p>Toma ${s[0] === 1 ? '1 grupo' : s[0] + ' grupos'}: ${s[0]} × ${g} = <b>${trozos(p[0])}</b>.</p>`;
  }
  function ayuda() {                 // pista sin dar la respuesta
    if (J.modo === 'comparar') { $('#fpdos').classList.remove('tapa'); return J.nivel < 3 ? '<p>👀 Mira las pizzas. ¿Los trozos son del mismo tamaño? Mientras más cortes, más chico es cada trozo.</p>' : '<p>👀 Mira las pizzas. Si se parecen mucho, pasa las dos fracciones al mismo número de abajo.</p>'; }
    if (J.modo === 'leer') return '<p>🔵 Abajo: cuenta <b>todos</b> los trozos, también los espacios vacíos.</p><p>🔴 Arriba: cuenta solo los trozos que quedan.</p>' + (J.nivel === 3 ? '<p>✂️ Después busca un número que divida justo a los dos.</p>' : '');
    return J.nivel < 3 ? '<p>🔴 El número de arriba dice cuántos trozos tienes que servir.</p>' : `<p>Reparte los ${J.p[1]} trozos en tantos grupos iguales como diga el número de abajo. Después toma los grupos que diga el de arriba.</p>`;
  }
  function responder(ok, mal) {
    J.bloq = true; ver('verpista listo ctrl tip', false); if (J.modo === 'servir') $('#fpres').innerHTML = '';
    $('#fpmeter').style.width = (J.i + 1) / PREGS * 100 + '%'; dibujar();
    if (ok) { J.est++; $('#fpest').textContent = '⭐ ' + J.est; $('#fpfb').className = 'k-fb bien'; ver('pista', false);
      $('#fpfb').textContent = ['⭐ ¡Muy bien!', '⭐ ¡Correcto!', '⭐ ¡Qué rico, acertaste!', '⭐ ¡Excelente!'][R(0, 3)]; tono([660, 880]); espera = setTimeout(avanzar, 1500); }
    else { $('#fpfb').className = 'k-fb mal'; $('#fpfb').textContent = mal; tono([300, 220], .2); $('#fppista').innerHTML = porque(); ver('pista sig', true); }
  }
  function avanzar() { clearTimeout(espera); if (!J) return; J.i++; if (J.i >= PREGS) fin(); else pregunta(); }
  function elegir(b) {
    if (!J || J.bloq) return;
    const bien = cl(J.nivel === 3 ? simple(J.p) : J.p), ok = b.dataset.v === bien;
    box.querySelectorAll('#fpopc button').forEach(x => { x.disabled = true; if (x.dataset.v === bien) x.classList.add('bien'); });
    if (!ok) b.classList.add('mal'); responder(ok, `❌ Era ${bien}. ¡Mira por qué!`);
  }
  function comparar(b) {
    if (!J || J.bloq) return; const [x, y] = J.p, bien = igual(x, y) ? 2 : mayor(x, y) ? 0 : 1, ok = +b.dataset.r === bien;
    $('#fpdos').classList.remove('tapa');
    box.querySelectorAll('#fpdos button').forEach(z => { z.disabled = true; if (+z.dataset.r === bien) z.classList.add('bien'); });
    if (!ok) b.classList.add('mal'); responder(ok, bien === 2 ? '❌ ¡Hay lo mismo en las dos!' : `❌ Hay más pizza en ${cl(J.p[bien])}.`);
  }
  function listo() {
    if (!J || J.bloq || J.modo !== 'servir') return; const k = cuantos(), [a, d] = J.p;
    if (!k) { $('#fpfb').className = 'k-fb'; $('#fpfb').textContent = '🍕 Primero pon trozos en el plato.'; return; }
    if (k !== a) on = llenos(a, d);
    responder(k === a, `❌ Pusiste ${trozos(k)} y ${a === 1 ? 'era 1' : 'eran ' + a}. Así se ve 👆`);
  }
  function fin() {
    const est = J.est, k = J.modo + ':' + J.nivel, antes = st.rec[k], nuevo = antes === undefined || est > antes;
    if (nuevo) st.rec[k] = est; st.total += est; guardar(); ver('card', false); ver('fin', true);
    $('#fptrofeo').textContent = est === PREGS ? '🏆' : est >= 8 ? '🥇' : est >= 5 ? '🥈' : '🌱';
    $('#fpfintxt').textContent = est === PREGS ? '¡Perfecto! ¡Dominas las fracciones!' : est >= 8 ? '¡Muy bien!' : est >= 5 ? '¡Bien! Sigue practicando' : '¡A seguir practicando, tú puedes!';
    $('#fpestrellas').innerHTML = Array.from({length: PREGS}, (_, i) => `<span>${i < est ? '⭐' : '☆'}</span>`).join('');
    $('#fpfinsub').textContent = `Ganaste ${est} de ${PREGS} estrellas.` + (nuevo && antes !== undefined ? ' ¡Nuevo récord! 🎉' : !nuevo ? ` Tu récord en este nivel es ${antes}.` : '')
      + (est >= 9 && J.nivel < 3 ? ' ¿Te atreves con el nivel siguiente?' : '') + ` Llevas ${st.total} ${st.total === 1 ? 'estrella' : 'estrellas'} en total.`;
    if (est >= 8) tono([523, 659, 784, 1046]);
  }

  // ---- imprimir ----
  function hoja() {
    const n = st.nivel, b = bolsa(n), leer = b.slice(0, 6), col = b.slice(6, 9), par = pares(n).slice(0, 4), meta = f => n === 3 ? simple(f) : f;
    const sv = (f, k) => `<svg viewBox="-112 -112 224 224" width="140" height="140">${pizza(llenos(k, f[1]), true)}</svg>`;
    const fr = f => `<span class="f"><i>${f[0]}</i><i>${f[1]}</i></span>`, hueco = '<span class="f"><i>&nbsp;</i><i>&nbsp;</i></span>';
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Hoja: fracciones con pizzas</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:20px;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:23px;margin:0 0 4px}h2{font-size:17px;margin:12px 0 6px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px 14px}.g div{text-align:center;font-size:17px;break-inside:avoid}.g svg{display:block;margin:0 auto 4px}.c{grid-template-columns:repeat(4,1fr)}.f{display:inline-flex;flex-direction:column;vertical-align:middle;min-width:1.7em;text-align:center;font-weight:700}.f i{font-style:normal;padding:2px 5px}.f i+i{border-top:2px solid #111}.r{display:inline-block;width:30px;height:30px;border:2px solid #111;border-radius:50%;vertical-align:middle;margin:0 6px;line-height:30px;font-weight:700}.sol{page-break-before:always}.pie{margin-top:16px;font-size:12px;color:#666}</style></head><body>
      <h1>🍕 Fracciones con pizzas</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p>
      <h2>1. ¿Qué fracción de la pizza está pintada?${n === 3 ? ' Escríbela lo más simple que puedas.' : ''}</h2><div class="g">${leer.map((f, i) => `<div>${sv(f, f[0])}${i + 1}) ${hueco}</div>`).join('')}</div>
      <h2>2. Colorea la fracción que se pide.</h2><div class="g">${col.map((f, i) => `<div>${sv(f, 0)}${i + 7}) ${fr(meta(f))}</div>`).join('')}</div>
      <h2>3. Escribe &gt;, &lt; o = en cada círculo.</h2><div class="g c">${par.map(([a, c]) => `<div>${fr(a)}<span class="r"></span>${fr(c)}</div>`).join('')}</div>
      <div class="sol"><h1>Respuestas</h1><h2>1.</h2><div class="g">${leer.map((f, i) => `<div>${i + 1}) ${fr(meta(f))}</div>`).join('')}</div><h2>2.</h2><div class="g">${col.map((f, i) => `<div>${i + 7}) ${trozos(f[0])} de ${f[1]}</div>`).join('')}</div>
      <h2>3.</h2><div class="g c">${par.map(([a, c]) => `<div>${fr(a)}<span class="r">${igual(a, c) ? '=' : mayor(a, c) ? '&gt;' : '&lt;'}</span>${fr(c)}</div>`).join('')}</div>
      <p>También son correctas las fracciones equivalentes (por ejemplo, 2/4 y 1/2)${n === 3 ? ', aunque en el ejercicio 1 se pide la más simple' : ''}.</p></div>
      <p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/fracciones-con-pizzas-ninos.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  }

  // ---- eventos ----
  const alTocar = (id, sel, fn) => $(id).addEventListener('click', e => { const b = e.target.closest(sel); if (b && !b.disabled) fn(b); });
  alTocar('#fpmodos', 'button', b => { st.modo = b.dataset.m; if (st.modo === 'explorar') explorar(); else empezar(); });
  alTocar('#fpniveles', 'button', b => { st.nivel = +b.dataset.n; empezar(); });
  alTocar('#fpsvg', '.fp-t', g => { if (!movible()) return; const i = +g.dataset.i; on[i] = !on[i]; dibujar(); });
  alTocar('#fpctrl', 'button', b => { if (!movible()) return;
    if (b.dataset.k) { const i = b.dataset.k > 0 ? on.indexOf(false) : on.lastIndexOf(true); if (i >= 0) on[i] = !on[i]; }
    else { const d = Math.min(MAXC, Math.max(2, on.length + +b.dataset.c)); on = llenos(Math.min(cuantos(), d), d); }
    dibujar(); });
  alTocar('#fpopc', 'button', elegir);
  alTocar('#fpdos', 'button', comparar);
  $('#fplisto').addEventListener('click', listo);
  $('#fpsig').addEventListener('click', avanzar);
  $('#fpverpista').addEventListener('click', () => { if (!J || J.bloq) return; $('#fppista').innerHTML = ayuda(); ver('pista', true); });
  $('#fpjugar').addEventListener('click', () => { st.modo = 'leer'; empezar(); });
  $('#fpotra').addEventListener('click', empezar);
  $('#fpexp').addEventListener('click', explorar);
  $('#fpsnd').addEventListener('click', () => { st.sonido = !st.sonido; guardar(); marcar(); });
  $('#fphoja').addEventListener('click', hoja);
  $('#fpfull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen(); } catch (e) {} });

  if (st.modo === 'explorar') explorar(); else empezar();
  box.dataset.ok = '1';
})();
