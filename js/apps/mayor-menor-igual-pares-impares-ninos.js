// App: Mayor, menor e igual / par e impar (Calculadoras RACHS). Para niños: sin anuncios, sin registro, sin datos personales.
(() => {
  const box = document.querySelector('[data-app="mayor-menor-igual-pares-impares-ninos"]'); if (!box) return;
  const $ = s => box.querySelector(s), R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const mezclar = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const hasta = (a, b) => Array.from({length: b - a + 1}, (_, i) => a + i);
  const MODOS = ['explorar', 'mas', 'signo', 'pares'], PREGS = 8, MAX = 20, TOPE = {1: 5, 2: 10, 3: 20};
  const COSAS = ['🍎', '🍓', '🍊', '🌼', '🎈', '⚽', '🍪', '🐞'], BAILAN = ['🐧', '🐥', '🐸', '🐰', '🐻', '🐷'];

  // Lo guardado: modo, nivel, sonido, récords por modo y nivel, estrellas totales
  let st = {modo: 'explorar', nivel: 1, sonido: true, rec: {}, total: 0};
  try { const s = JSON.parse(localStorage.getItem('rachs-mayor-menor') || '{}');
    if (MODOS.includes(s.modo)) st.modo = s.modo; if ([1, 2, 3].includes(s.nivel)) st.nivel = s.nivel;
    if (s.sonido === false) st.sonido = false;
    if (s.rec && typeof s.rec === 'object') st.rec = s.rec; if (Number.isFinite(s.total) && s.total >= 0) st.total = s.total; } catch (e) {}
  const guardar = () => { try { localStorage.setItem('rachs-mayor-menor', JSON.stringify(st)); } catch (e) {} };

  // ---- sonido y voz (solo voces instaladas en el equipo: no se manda nada a internet) ----
  let ac = null, voz = null, frase = '';
  function tono(fs, dur = .16) { if (!st.sonido) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; o.connect(g); g.connect(ac.destination);
    const t = ac.currentTime + k * .1; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.start(t); o.stop(t + dur + .02); }); } catch (e) {} }
  const syn = window.speechSynthesis;
  function buscarVoz() { try { const vs = syn.getVoices().filter(v => /^es/i.test(v.lang) && v.localService);
    voz = [/CL/i, /419|MX|US|AR|CO|PE/i, /./].map(r => vs.find(v => r.test(v.lang))).find(Boolean) || null; } catch (e) { voz = null; } $('#mmvoz').hidden = !voz; }
  function callar() { try { if (syn) syn.cancel(); } catch (e) {} }
  function decir(t, forzar) { callar(); if (!voz || !(st.sonido || forzar)) return; try { const u = new SpeechSynthesisUtterance(t); u.voice = voz; u.lang = voz.lang; u.rate = .9; syn.speak(u); } catch (e) {} }

  // ---- dibujos (SVG) ----
  const emo = (e, x, y, t) => `<text x="${x}" y="${y}" font-size="${t}" text-anchor="middle" dominant-baseline="central">${e}</text>`;
  function lugares(n, tope) {        // casillas al azar con un pequeño desorden; el tamaño depende del más grande, para no dar pistas
    const [c, f] = tope <= 6 ? [3, 3] : tope <= 10 ? [4, 3] : [5, 5], w = 200 / c, h = 160 / f, j = 3;
    return {t: Math.min(w, h) * .74, p: mezclar(hasta(0, c * f - 1)).slice(0, n).map(i => [(i % c + .5) * w + R(-j, j), (Math.floor(i / c) + .5) * h + R(-j, j)])};
  }
  const monton = (g, e) => `<svg viewBox="0 0 200 160" aria-hidden="true">${g.p.map(([x, y]) => emo(e, x, y, g.t.toFixed(1))).join('')}</svg>`;
  function filas(a, b, e) {          // uno con uno: se ve al tiro a quién le sobran
    const m = Math.max(a, b), c = Math.min(10, Math.max(5, m)), blo = Math.ceil(m / 10); let s = '';
    for (let i = 0; i < m; i++) {
      const x = i % 10 * 36 + 18, y = Math.floor(i / 10) * 104;
      if (i < a && i < b) s += `<path d="M${x} ${y + 34}V${y + 54}" stroke="#9aa9bb" stroke-width="3" stroke-linecap="round"/>`;
      [[a, 18], [b, 70]].forEach(([k, q]) => { if (i >= k) return; if (i >= Math.min(a, b)) s += `<circle cx="${x}" cy="${y + q}" r="17" fill="#ffe08a" stroke="#c98f00" stroke-width="2"/>`; s += emo(e, x, y + q, 23); });
    }
    return `<svg viewBox="0 0 ${c * 36} ${blo * 104 - 14}" style="max-width:${c * 44}px" role="img" aria-label="Arriba hay ${a} y abajo hay ${b}, puestos uno con uno">${s}</svg>`;
  }
  function parejas(n, e, papel) {    // de a dos; si sobra uno, queda marcado
    const g = Math.ceil(n / 2), c = Math.min(5, g), f = Math.ceil(g / 5); let s = '';
    for (let i = 0; i < g; i++) {
      const x = i % 5 * 70 + 4, y = Math.floor(i / 5) * 46 + 3, solo = i * 2 + 1 === n;
      s += `<rect x="${x}" y="${y}" width="62" height="38" rx="19" fill="${papel ? '#fff' : solo ? '#ffe3e8' : '#e3f8f0'}" stroke="${solo ? '#c22f52' : '#0a7d5c'}" stroke-width="2.5"${solo ? ' stroke-dasharray="5 4"' : ''}/>` + emo(e, x + 18, y + 19, 23) + (solo ? '' : emo(e, x + 45, y + 19, 23));
    }
    return `<svg viewBox="0 0 ${c * 70} ${f * 46}" style="max-width:${c * 78}px" role="img" aria-label="${n % 2 ? 'Formando parejas queda uno solo' : 'Todos tienen pareja'}">${s}</svg>`;
  }
  // El pelícano: su pico abierto dibuja el signo. > se abre a la izquierda; < se abre a la derecha.
  function pel(s) {
    if (s === '=') return '<svg viewBox="0 0 100 80" aria-hidden="true"><path d="M22 28H78M22 52H78" stroke="#e07a00" stroke-width="11" stroke-linecap="round"/></svg>';
    return `<svg viewBox="0 0 100 80" aria-hidden="true"><g${s === '<' ? ' transform="translate(100 0) scale(-1 1)"' : ''}><path d="M78 74Q99 62 88 34" fill="none" stroke="#dfe7f1" stroke-width="15" stroke-linecap="round"/><circle cx="74" cy="35" r="17" fill="#fff" stroke="#8fa1b8" stroke-width="2.5"/><path d="M12 10L66 40L12 70" fill="none" stroke="#e07a00" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="76" cy="27" r="3.8" fill="#1d2a3a"/></g></svg>`;
  }
  const signo = (a, b) => a > b ? '>' : a < b ? '<' : '=';
  const NOM = {'>': 'mayor que', '<': 'menor que', '=': 'igual a'};
  const par = n => n % 2 ? 'impar' : 'par', oracion = (a, b) => `${a} es ${NOM[signo(a, b)]} ${b}`;

  // ---- estado ----
  let ex = [7, 4], exE = '🍎', J = null, espera = null;
  const ver = (ids, v) => ids.split(' ').forEach(id => { $('#mm' + id).hidden = !v; });
  const preguntar = (t, h) => { frase = t; $('#mmq').innerHTML = h; };
  function marcar() {
    box.querySelectorAll('#mmmodos button').forEach(b => { const x = b.dataset.m === st.modo; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    box.querySelectorAll('#mmniveles button').forEach(b => { const x = +b.dataset.n === st.nivel; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    $('#mmsnd').textContent = st.sonido ? '🔊' : '🔇'; $('#mmsnd').setAttribute('aria-pressed', st.sonido);
    ver('niveles', st.modo !== 'explorar');
  }
  const fb = (t = '', c = '') => { $('#mmfb').textContent = t; $('#mmfb').className = 'k-fb ' + c; };

  function explorar() {
    clearTimeout(espera); callar(); J = null; st.modo = 'explorar'; guardar(); marcar();
    ver('card ctrl azar jugar mesa ver', true); ver('fin num est meterw opc pista sig', false); fb(); dibujarEx();
  }
  function dibujarEx() {
    const [a, b] = ex, d = Math.abs(a - b), s = signo(a, b);
    preguntar(`${oracion(a, b)}. ${a} es ${par(a)} y ${b} es ${par(b)}.`, `${oracion(a, b)}<small>${d ? `Hay ${d} más ${a > b ? 'arriba' : 'abajo'}: ${d === 1 ? 'el que quedó' : 'los que quedaron'} en amarillo` : 'Cada uno tiene su compañero: hay lo mismo'}</small>`);
    $('#mmmesa').className = 'mm-mesa mm-tres'; $('#mmmesa').innerHTML = `<div class="mm-n">${a}</div><div class="mm-s">${pel(s)}</div><div class="mm-n">${b}</div>`;
    $('#mmver').innerHTML = filas(a, b, exE) + `<h3>¿Par o impar?</h3><div class="mm-par">${[a, b].map(n => `<div><p><b>${n} es ${par(n)}</b><small>${n % 2 ? 'Uno queda solo' : 'Todos tienen pareja'}</small></p>${parejas(n, exE)}</div>`).join('')}</div>`;
    box.querySelectorAll('#mmctrl button').forEach(x => { const n = ex[x.dataset.l]; x.disabled = +x.dataset.d < 0 ? n <= 1 : n >= MAX; });
  }

  // ---- preguntas ----
  function duplas(n, k, iguales) {   // k pares [a, b] sin repetir; el mayor queda la mitad de las veces a cada lado
    const lo = n === 3 ? 6 : 1, hi = TOPE[n], ig = mezclar(hasta(Math.max(2, lo), hi)).slice(0, iguales).map(x => [x, x]), di = [];
    for (let a = lo; a <= hi; a++) for (let b = lo; b < a; b++) if (n === 1 || a - b <= 4 || (n === 3 && a - b === 9)) di.push([a, b]);
    const el = mezclar(di).slice(0, k - iguales).map((p, i) => i % 2 ? p : [p[1], p[0]]);
    return mezclar([...ig, ...el]);
  }
  function numeros(n, k) {           // mitad pares y mitad impares, sin el mismo número dos veces seguidas
    const t = n === 1 ? hasta(1, 6) : n === 2 ? hasta(2, 10) : hasta(7, 20), llenar = v => { const o = []; while (o.length < k / 2) o.push(...mezclar(v.slice())); return o.slice(0, k / 2); };
    let l; do l = mezclar([...llenar(t.filter(x => x % 2)), ...llenar(t.filter(x => x % 2 === 0))]); while (l.some((x, i) => x === l[i - 1]));
    return l;
  }
  function empezar() {
    clearTimeout(espera); guardar(); marcar();
    const n = st.nivel, m = st.modo;
    const lista = m === 'pares' ? numeros(n, PREGS) : duplas(n, PREGS, m === 'mas' ? 1 : 2);
    J = {modo: m, nivel: n, i: 0, est: 0, bloq: false, lista, pide: lista.map((_, i) => n === 1 || i % 2 === 0 ? 'mas' : 'menos')};
    ver('fin ctrl azar jugar', false); ver('card num est meterw mesa', true); pregunta();
  }
  function pregunta() {
    const p = J.p = J.lista[J.i], m = J.modo, n = J.nivel; J.bloq = false; J.e = (m === 'pares' ? BAILAN : COSAS)[R(0, (m === 'pares' ? BAILAN : COSAS).length - 1)];
    $('#mmnum').textContent = `${J.i + 1} de ${PREGS}`; $('#mmest').textContent = '⭐ ' + J.est; $('#mmmeter').style.width = J.i / PREGS * 100 + '%';
    fb(); $('#mmver').innerHTML = ''; ver('ver sig', false); ver('pista opc', true);
    const mesa = $('#mmmesa'), opc = $('#mmopc');
    if (m === 'pares') {
      if (n === 3) preguntar(`¿El ${p} es par o impar?`, '💃 ¿Es par o impar?');
      else preguntar('Van a bailar en parejas. ¿Queda uno solo? ¿Es par o impar?', '💃 Van a bailar en parejas.<small>¿Todos tienen pareja o queda uno solo?</small>');
      mesa.className = 'mm-mesa mm-uno'; mesa.innerHTML = n === 3 ? `<div class="mm-n">${p}</div>` : `<div class="mm-g">${monton(lugares(p, TOPE[n] + (n === 1)), J.e)}<b>${p}</b></div>`;
      opc.className = 'mm-opc'; opc.innerHTML = '<button type="button" data-r="par"><i>🧑‍🤝‍🧑</i>Par<small>todos tienen pareja</small></button><button type="button" data-r="impar"><i>☝️</i>Impar<small>uno queda solo</small></button>';
    } else {
      const t = Math.max(...p), g = p.map(k => n === 3 ? '' : monton(lugares(k, t), J.e));
      if (m === 'mas') {
        const q = J.pide[J.i], ma = q === 'mas';
        preguntar(n === 3 ? `¿Qué número es ${ma ? 'mayor' : 'menor'}?` : `¿Dónde hay ${ma ? 'más' : 'menos'}?`, n === 3 ? `¿Qué número es <em class="${q}">${ma ? 'MAYOR ⬆️' : 'MENOR ⬇️'}</em>?` : `¿Dónde hay <em class="${q}">${ma ? 'MÁS ⬆️' : 'MENOS ⬇️'}</em>?`);
        mesa.className = 'mm-mesa mm-dos'; mesa.innerHTML = p.map((k, i) => `<button type="button" data-r="${i}" aria-label="Grupo ${i ? 'de la derecha' : 'de la izquierda'}${n === 3 ? ': ' + k : ''}">${n === 3 ? `<b class="mm-n">${k}</b>` : g[i] + '<b class="mm-k" hidden>' + k + '</b>'}</button>`).join('');
        opc.className = 'mm-opc una'; opc.innerHTML = `<button type="button" data-r="2">🟰 ${n === 3 ? 'Son iguales' : 'Hay lo mismo'}</button>`;
      } else {
        preguntar('¿Qué signo va al medio? El pelícano abre el pico hacia donde hay más.', '¿Qué signo va al medio?<small>El pelícano abre el pico hacia donde hay más</small>');
        mesa.className = 'mm-mesa mm-tres'; mesa.innerHTML = [0, 1].map(i => n === 3 ? `<div class="mm-n">${p[i]}</div>` : `<div class="mm-g">${g[i]}<b>${p[i]}</b></div>`).join('<div class="mm-s" id="mmhueco">?</div>');
        opc.className = 'mm-opc tres'; opc.innerHTML = ['>', '=', '<'].map(s => `<button type="button" data-r="${s}">${pel(s)}<small>${NOM[s]}</small></button>`).join('');
      }
    }
    decir(frase);
  }
  function correcta() { const p = J.p; if (J.modo === 'pares') return par(p); if (J.modo === 'signo') return signo(...p); return p[0] === p[1] ? '2' : (p[0] > p[1]) === (J.pide[J.i] === 'mas') ? '0' : '1'; }
  function mostrar(final) {          // la pista enseña el dibujo ordenado; la frase con la respuesta solo aparece al final
    const p = J.p; ver('ver', true);
    if (J.modo === 'pares') $('#mmver').innerHTML = parejas(p, J.e) + (!final ? '<p>👀 Ya están de a dos. ¿Quedó alguien solo?</p>'
      : `<p>${p % 2 ? 'Uno queda sin pareja' : 'Todos tienen pareja'}: <b>${p} es ${par(p)}</b>.</p>` + (p > 9 ? `<p>Truco: mira solo el último número, el <b>${p % 10}</b>. Si es 0, 2, 4, 6 u 8, es par.</p>` : ''));
    else { const [a, b] = p, d = Math.abs(a - b); $('#mmver').innerHTML = filas(a, b, J.e) + (!final ? '<p>👀 Arriba está el de la izquierda y abajo el de la derecha. ¿A cuál le sobran?</p>' : `<p>${d ? `${d === 1 ? 'Sobra 1' : 'Sobran ' + d} ${a > b ? 'arriba' : 'abajo'}` : 'No sobra ninguno'}: <b>${oracion(a, b)}</b>.</p>`); }
  }
  function responder(b) {
    if (!J || J.bloq) return; J.bloq = true;
    const bien = correcta(), ok = b.dataset.r === bien, dice = J.modo === 'pares' ? `${J.p} es ${par(J.p)}` : oracion(...J.p);
    box.querySelectorAll('#mmmesa button, #mmopc button').forEach(x => { x.disabled = true; if (x.dataset.r === bien) x.classList.add('bien'); });
    box.querySelectorAll('.mm-k').forEach(x => { x.hidden = false; }); const h = $('#mmhueco'); if (h) h.innerHTML = pel(bien);
    $('#mmmeter').style.width = (J.i + 1) / PREGS * 100 + '%'; ver('pista', false); mostrar(true);
    if (ok) { J.est++; $('#mmest').textContent = '⭐ ' + J.est; const t = ['¡Muy bien!', '¡Correcto!', '¡Bravo!', '¡Excelente!'][R(0, 3)]; fb('⭐ ' + t, 'bien'); tono([660, 880]); decir(`${t} ${dice}`); espera = setTimeout(avanzar, 3200); }
    else { b.classList.add('mal'); fb('🌱 ¡Casi! Mira el dibujo', 'mal'); tono([300, 220], .2); decir(`¡Casi! Mira. ${dice}`); }
    ver('sig', true);
  }
  function avanzar() { clearTimeout(espera); if (!J) return; J.i++; if (J.i >= PREGS) fin(); else pregunta(); }
  function fin() {
    const est = J.est, k = J.modo + ':' + J.nivel, antes = st.rec[k], nuevo = antes === undefined || est > antes, nivel = J.nivel; J = null;
    if (nuevo) st.rec[k] = est; st.total += est; guardar(); ver('card', false); ver('fin', true);
    $('#mmtrofeo').textContent = est === PREGS ? '🏆' : est >= 6 ? '🥇' : est >= 4 ? '🥈' : '🌱';
    const t = $('#mmfintxt').textContent = est === PREGS ? '¡Perfecto! ¡Lo lograste!' : est >= 6 ? '¡Muy bien!' : est >= 4 ? '¡Bien! Sigue practicando' : '¡A seguir practicando, tú puedes!';
    $('#mmestrellas').textContent = '⭐'.repeat(est) + '☆'.repeat(PREGS - est);
    $('#mmfinsub').textContent = `Ganaste ${est} de ${PREGS} estrellas.` + (nuevo && antes !== undefined ? ' ¡Nuevo récord! 🎉' : !nuevo ? ` Tu récord en este nivel es ${antes}.` : '')
      + (est >= 7 && nivel < 3 ? ' ¿Te atreves con el nivel siguiente?' : '') + ` Llevas ${st.total} ${st.total === 1 ? 'estrella' : 'estrellas'} en total.`;
    decir(`${t} Ganaste ${est} ${est === 1 ? 'estrella' : 'estrellas'}.`); if (est >= 6) tono([523, 659, 784, 1046]);
  }

  // ---- imprimir ----
  function hoja() {
    const n = st.nivel, A = duplas(n, 4, 0), B = duplas(n, 6, 2), D = numeros(n, 4), e = COSAS[R(0, COSAS.length - 1)], z = BAILAN[R(0, BAILAN.length - 1)];
    const caja = (k, t, x) => `<div class="b">${n === 3 ? `<b>${k}</b>` : monton(lugares(k, t), x)}</div>`;
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Hoja: mayor, menor, igual, par e impar</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:18px;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:23px;margin:0 0 4px}h2{font-size:17px;margin:12px 0 6px}.g{display:grid;grid-template-columns:1fr 1fr;gap:10px 28px}.g>div{display:flex;align-items:center;gap:8px;break-inside:avoid;font-size:17px}.t{grid-template-columns:repeat(3,1fr)}.t>div,.t p{font-size:28px;font-weight:700;margin:0}.b{flex:1;border:2px solid #111;border-radius:12px;padding:4px;text-align:center}.b svg{display:block;height:92px;margin:auto;max-width:100%}.b b{font-size:40px}.r{display:inline-block;width:38px;height:38px;border:2px solid #111;border-radius:50%;text-align:center;line-height:38px}small{font-size:14px;color:#555;font-weight:400}.sol{page-break-before:always}.sol .g>div{font-size:19px}.pie{margin-top:14px;font-size:12px;color:#666}</style></head><body>
      <h1>Mayor, menor e igual · Par e impar</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p>
      <h2>1. Encierra ${n === 3 ? 'el número mayor' : 'el grupo que tiene más'}.</h2><div class="g">${A.map((p, i) => `<div>${i + 1}) ${p.map(k => caja(k, Math.max(...p), e)).join('')}</div>`).join('')}</div>
      <h2>2. Escribe el signo: &gt; (mayor que), &lt; (menor que) o = (igual a).</h2><div class="g t">${B.map(([a, b], i) => `<div><small>${i + 5})</small> ${a} <span class="r"></span> ${b}</div>`).join('')}</div>
      <h2>3. Van a bailar. ${n === 3 ? 'Dibuja puntos y júntalos' : 'Encierra'} de a dos y marca: ¿par o impar?</h2><div class="g">${D.map((k, i) => `<div>${i + 11}) ${caja(k, TOPE[n] + (n === 1), z)}<span>☐ Par<br><br>☐ Impar</span></div>`).join('')}</div>
      <div class="sol"><h1>Respuestas</h1><h2>1.</h2><div class="g">${A.map((p, i) => `<div>${i + 1}) ${p[0] > p[1] ? 'El de la izquierda' : 'El de la derecha'}: ${Math.max(...p)} es más que ${Math.min(...p)}</div>`).join('')}</div>
      <h2>2.</h2><div class="g t">${B.map(([a, b], i) => `<div><small>${i + 5})</small> ${a} <span class="r">${signo(a, b).replace('<', '&lt;').replace('>', '&gt;')}</span> ${b}</div>`).join('')}</div>
      <h2>3.</h2><div class="g">${D.map((k, i) => `<div>${i + 11}) ${k} es ${par(k)}: ${k % 2 ? 'uno queda solo' : 'todos tienen pareja'}</div>`).join('')}</div></div>
      <p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/mayor-menor-igual-pares-impares-ninos.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  }

  // ---- eventos ----
  const alTocar = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) fn(b); });
  alTocar('#mmmodos', b => { st.modo = b.dataset.m; if (st.modo === 'explorar') explorar(); else empezar(); });
  alTocar('#mmniveles', b => { st.nivel = +b.dataset.n; empezar(); });
  alTocar('#mmctrl', b => { const l = b.dataset.l; ex[l] = Math.min(MAX, Math.max(1, ex[l] + +b.dataset.d)); dibujarEx(); });
  alTocar('#mmmesa', responder); alTocar('#mmopc', responder);
  $('#mmsig').addEventListener('click', avanzar);
  $('#mmpista').addEventListener('click', () => { if (J && !J.bloq) { ver('pista', false); mostrar(false); } });
  $('#mmazar').addEventListener('click', () => { const antes = ex.join(); do ex = [R(1, 12), R(1, 12)]; while (ex.join() === antes); exE = COSAS[R(0, COSAS.length - 1)]; dibujarEx(); });
  $('#mmjugar').addEventListener('click', () => { st.modo = 'mas'; empezar(); });
  $('#mmotra').addEventListener('click', empezar);
  $('#mmexp').addEventListener('click', explorar);
  $('#mmvoz').addEventListener('click', () => decir(frase, true));
  $('#mmsnd').addEventListener('click', () => { st.sonido = !st.sonido; if (!st.sonido) callar(); guardar(); marcar(); });
  $('#mmhoja').addEventListener('click', hoja);
  $('#mmfull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen(); } catch (e) {} });
  addEventListener('pagehide', callar);

  if (syn) { buscarVoz(); try { syn.addEventListener('voiceschanged', buscarVoz); } catch (e) {} }
  if (st.modo === 'explorar') explorar(); else empezar();
  box.dataset.ok = '1';
})();
