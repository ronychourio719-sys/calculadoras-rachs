// App: Aprender a leer la hora, reloj para niños (Calculadoras RACHS). Para niños: sin anuncios, sin registro, sin datos personales.
(() => {
  const box = document.querySelector('[data-app="aprender-la-hora-reloj-ninos"]'); if (!box) return;
  const $ = s => box.querySelector(s), R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const mezclar = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const MODOS = ['explorar', 'leer', 'poner'], PREGS = 10;
  const svg = $('#rlsvg');

  // Lo guardado: modo, nivel, sonido, ver minutos, récords por modo y nivel, estrellas totales
  let st = {modo: 'explorar', nivel: 1, sonido: true, min: true, rec: {}, total: 0};
  try { const s = JSON.parse(localStorage.getItem('rachs-reloj') || '{}');
    if (MODOS.includes(s.modo)) st.modo = s.modo; if ([1, 2, 3].includes(s.nivel)) st.nivel = s.nivel;
    if (s.sonido === false) st.sonido = false; if (s.min === false) st.min = false;
    if (s.rec && typeof s.rec === 'object') st.rec = s.rec; if (Number.isFinite(s.total) && s.total >= 0) st.total = s.total; } catch (e) {}
  const guardar = () => { try { localStorage.setItem('rachs-reloj', JSON.stringify(st)); } catch (e) {} };

  let ac = null;
  function tono(fs, dur = .16) { if (!st.sonido) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; o.connect(g); g.connect(ac.destination);
    const t = ac.currentTime + k * .1; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.start(t); o.stop(t + dur + .02); }); } catch (e) {} }

  // ---- horas y palabras ----
  const h12 = x => ((x - 1) % 12 + 12) % 12 + 1;                // cualquier entero → 1..12
  const deT = t => ({h: h12(Math.floor(t / 60) % 12 || 12), m: t % 60});
  const pad = m => String(m).padStart(2, '0');
  const dig = (h, m) => h + ':' + pad(m);
  const HORAS = ['doce', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];
  const U = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
    'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const DEC = {3: 'treinta', 4: 'cuarenta', 5: 'cincuenta'};
  const num = x => x < 30 ? U[x] : DEC[Math.floor(x / 10)] + (x % 10 ? ' y ' + U[x % 10] : '');
  const art = h => h12(h) === 1 ? 'la una' : 'las ' + HORAS[h12(h)];
  const son = h => h12(h) === 1 ? 'Es' : 'Son';
  function palabras(h, m) {
    const base = son(h) + ' ' + art(h);
    const main = m === 0 ? base + ' en punto' : m === 15 ? base + ' y cuarto' : m === 30 ? base + ' y media' : base + ' y ' + num(m);
    const alt = m === 15 || m === 30 ? art(h) + ' y ' + num(m) : m > 30 && m % 5 === 0 ? (m === 45 ? 'un cuarto' : num(60 - m)) + ' para ' + art(h + 1) : '';
    return {main, alt};
  }
  const palHTML = (h, m) => { const p = palabras(h, m); return `<b>${p.main}</b>` + (p.alt ? `<small>o también: «${p.alt}»</small>` : ''); };
  function pista(h, m, poner) {
    const sig = h12(h + 1), b5 = Math.floor(m / 5);
    const corta = m === 0 ? `La manecilla corta ${poner ? 'va justo en el' : 'apunta justo al'} ${h}.` : `La manecilla corta ${poner ? 'va' : 'está'} entre el ${h} y el ${sig}: ya pasaron las ${h}, pero todavía no son las ${sig}. La hora es ${h}.`;
    const larga = m === 0 ? `La larga ${poner ? 'va en el' : 'apunta al'} 12: son 0 minutos, «en punto».`
      : m % 5 === 0 ? `La larga ${poner ? 'va en el' : 'apunta al'} ${m / 5}: cuenta de 5 en 5 → ${m / 5} × 5 = ${m} minutos.`
      : `La larga ${poner ? 'va' : 'está'} ${m % 5} ${m % 5 === 1 ? 'rayita' : 'rayitas'} después del ${b5 || 12}: ${b5 * 5} + ${m % 5} = ${m} minutos.`;
    return `<p>🔴 ${corta}</p><p>🔵 ${larga}</p>` + (poner ? '<p>La corta se mueve sola cuando giras la larga: usa los botones de hora para ponerla en su lugar.</p>' : '');
  }

  // ---- dibujo del reloj (SVG) ----
  const P = (r, g) => [(r * Math.sin(g * Math.PI / 180)).toFixed(2), (-r * Math.cos(g * Math.PI / 180)).toFixed(2)];
  function reloj(t, {min = true, manos = true} = {}) {
    let s = '<circle r="106" fill="#fff" stroke="#3a86ff" stroke-width="7"/>';
    for (let i = 0; i < 60; i++) { const g = i % 5 === 0, [x1, y1] = P(100, i * 6), [x2, y2] = P(g ? 88 : 94, i * 6);
      s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${g ? '#1d2a3a' : '#8a97a8'}" stroke-width="${g ? 3.5 : 1.6}" stroke-linecap="round"/>`; }
    for (let k = 1; k <= 12; k++) { const [x, y] = P(72, k * 30); s += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="25" font-weight="800" fill="#1d2a3a" font-family="Arial,Helvetica,sans-serif">${k}</text>`; }
    if (min) for (let k = 0; k < 12; k++) { const [x, y] = P(121, k * 30); s += `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="700" fill="#2b6fd6" font-family="Arial,Helvetica,sans-serif">${pad(k * 5)}</text>`; }
    if (manos) { const gh = ((t / 60) % 12) * 30, gm = (t % 60) * 6, [hx, hy] = P(52, gh), [mx, my] = P(88, gm);
      s += `<line x1="0" y1="0" x2="${hx}" y2="${hy}" stroke="#ef476f" stroke-width="11" stroke-linecap="round"/>`;
      s += `<line x1="0" y1="0" x2="${mx}" y2="${my}" stroke="#3a86ff" stroke-width="7" stroke-linecap="round"/>`; }
    return s + '<circle r="8" fill="#1d2a3a"/><circle r="3" fill="#fff"/>';
  }

  // ---- estado de la pantalla ----
  let t = 3 * 60 + 15, J = null, espera = null;
  const paso = () => st.nivel === 3 ? 1 : 5;
  const movible = () => st.modo === 'explorar' || (J && J.modo === 'poner' && !J.bloq);
  function azar(n) { const h = R(1, 12), m = n === 1 ? R(0, 1) * 30 : n === 2 ? (Math.random() < .4 ? [0, 15, 30, 45][R(0, 3)] : R(0, 11) * 5) : R(0, 59); return {h, m}; }
  const mostrar = (id, v) => { $(id).hidden = !v; };

  function dibujar() {
    svg.innerHTML = reloj(t, {min: st.min});
    const {h, m} = deT(t);
    svg.setAttribute('aria-label', 'Reloj que marca las ' + dig(h, m));
    svg.classList.toggle('mueve', !!movible());
    if (st.modo === 'explorar') {
      $('#rldig').textContent = dig(h, m); $('#rlpal').innerHTML = palHTML(h, m);
      const m2 = pad(m), tarde = h === 12 ? 'A mediodía se escribe 12:' + m2 + ' y a medianoche, 00:' + m2 + '.' : `En la mañana se escribe ${h}:${m2}. En la tarde, en un reloj digital de 24 horas, se escribe ${h + 12}:${m2}.`;
      $('#rlpista').innerHTML = pista(h, m, false) + `<p class="rl-24">🌞🌙 ${tarde}</p>`;
    }
  }
  function marcar() {
    box.querySelectorAll('#rlmodos button').forEach(b => { const on = b.dataset.m === st.modo; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    box.querySelectorAll('#rlniveles button').forEach(b => { const on = +b.dataset.n === st.nivel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    box.classList.toggle('n3', st.nivel === 3);
    $('#rlsnd').textContent = st.sonido ? '🔊' : '🔇'; $('#rlsnd').setAttribute('aria-pressed', st.sonido);
    $('#rlmin').checked = st.min;
  }

  function explorar() {
    clearTimeout(espera); J = null; st.modo = 'explorar'; guardar(); marcar();
    $('#rlcard').hidden = false; $('#rlfin').hidden = true;
    ['#rlbarra', '#rlmeterw', '#rlopc', '#rllisto', '#rlverpista', '#rlsig'].forEach(id => mostrar(id, false));
    ['#rlctrl', '#rltip', '#rldig', '#rlpal', '#rlpista', '#rlahora', '#rlazar', '#rljugar'].forEach(id => mostrar(id, true));
    $('#rlq').innerHTML = '🔍 Mueve las manecillas y mira qué hora marca el reloj.'; $('#rlfb').textContent = ''; $('#rlfb').className = 'k-fb';
    if (st.nivel < 3 && t % 5) t -= t % 5;
    dibujar();
  }

  // ---- juego ----
  function empezar() {
    clearTimeout(espera); guardar(); marcar();
    J = {modo: st.modo, nivel: st.nivel, i: 0, est: 0, usados: new Set(), bloq: false};
    $('#rlcard').hidden = false; $('#rlfin').hidden = true;
    ['#rlahora', '#rlazar', '#rljugar'].forEach(id => mostrar(id, false));
    mostrar('#rlbarra', true); mostrar('#rlmeterw', true);
    pregunta();
  }
  function pregunta() {
    let p, n = 0; do { p = azar(J.nivel); n++; } while (J.usados.has(p.h * 60 + p.m) && n < 50);
    J.usados.add(p.h * 60 + p.m); J.p = p; J.bloq = false;
    $('#rlnum').textContent = `Pregunta ${J.i + 1} de ${PREGS}`; $('#rlest').textContent = '⭐ ' + J.est;
    $('#rlmeter').style.width = J.i / PREGS * 100 + '%';
    $('#rlfb').textContent = ''; $('#rlfb').className = 'k-fb'; $('#rlpista').innerHTML = '';
    ['#rldig', '#rlpal', '#rlpista', '#rlsig'].forEach(id => mostrar(id, false));
    mostrar('#rlverpista', true);
    const leer = J.modo === 'leer';
    mostrar('#rlopc', leer); mostrar('#rlctrl', !leer); mostrar('#rltip', !leer && J.i === 0); mostrar('#rllisto', !leer);
    if (leer) {
      t = (p.h % 12) * 60 + p.m;
      $('#rlq').innerHTML = '❓ ¿Qué hora marca el reloj?';
      const ops = mezclar([[p.h, p.m], ...distractores(p.h, p.m, J.nivel)]);
      $('#rlopc').innerHTML = ops.map(([h, m]) => `<button type="button" data-v="${h}:${m}"><b>${dig(h, m)}</b>${J.nivel < 3 ? `<small>${palabras(h, m).main.replace(/^(Es|Son) /, '')}</small>` : ''}</button>`).join('');
    } else {
      t = 0;
      $('#rlq').innerHTML = J.nivel === 3 ? `✋ Pon el reloj en:<br><b>«${palabras(p.h, p.m).main}»</b>`
        : `✋ Pon el reloj en ${p.h === 1 ? 'la' : 'las'} <b class="rl-meta">${dig(p.h, p.m)}</b><small>${palabras(p.h, p.m).main}</small>`;
    }
    dibujar();
  }
  function distractores(h, m, n) {
    const c = [];
    if (m % 5 === 0) c.push([m / 5 || 12, (h % 12) * 5]);      // confundir la corta con la larga
    c.push([h12(h + 1), m], [h12(h - 1), m]);                   // leer la hora siguiente o la anterior
    if (n === 1) c.push([h, m === 0 ? 30 : 0], [h12(h + 6), m]);
    else c.push([h, (m + 15) % 60], [h, (m + 45) % 60]);
    if (n === 3) c.push([h, (m + 1) % 60], [h, (m + 59) % 60], [h, (m + 5) % 60]);
    const vistos = new Set([h + ':' + m]), out = [];
    for (const x of mezclar(c)) { const k = x[0] + ':' + x[1]; if (!vistos.has(k) && out.length < 3) { vistos.add(k); out.push(x); } }
    let g = 0; while (out.length < 3 && g++ < 100) { const r = azar(n), k = r.h + ':' + r.m; if (!vistos.has(k)) { vistos.add(k); out.push([r.h, r.m]); } }
    return out;
  }
  function responder(ok, txtMal) {
    J.bloq = true; const {h, m} = J.p;
    mostrar('#rlverpista', false); mostrar('#rllisto', false); mostrar('#rlctrl', false); mostrar('#rltip', false);
    $('#rldig').textContent = dig(h, m); $('#rlpal').innerHTML = palHTML(h, m); mostrar('#rldig', true); mostrar('#rlpal', true);
    if (ok) { J.est++; $('#rlest').textContent = '⭐ ' + J.est;
      $('#rlfb').className = 'k-fb bien'; $('#rlfb').textContent = ['⭐ ¡Muy bien!', '⭐ ¡Correcto!', '⭐ ¡Eso es!', '⭐ ¡Excelente!'][R(0, 3)];
      tono([660, 880]); mostrar('#rlpista', false); espera = setTimeout(avanzar, 1500); }
    else { $('#rlfb').className = 'k-fb mal'; $('#rlfb').textContent = txtMal; tono([300, 220], .2);
      $('#rlpista').innerHTML = pista(h, m, false); mostrar('#rlpista', true); mostrar('#rlsig', true); }
    $('#rlmeter').style.width = (J.i + 1) / PREGS * 100 + '%';
    dibujar();
  }
  function avanzar() { clearTimeout(espera); if (!J) return; J.i++; if (J.i >= PREGS) fin(); else pregunta(); }
  function elegir(b) {
    if (!J || J.bloq || J.modo !== 'leer') return;
    const ok = b.dataset.v === J.p.h + ':' + J.p.m;
    box.querySelectorAll('#rlopc button').forEach(x => { x.disabled = true; if (x.dataset.v === J.p.h + ':' + J.p.m) x.classList.add('bien'); });
    if (!ok) b.classList.add('mal');
    responder(ok, `❌ Era ${dig(J.p.h, J.p.m)}. ¡Mira la pista y sigue!`);
  }
  function listo() {
    if (!J || J.bloq || J.modo !== 'poner') return;
    const r = deT(t), {h, m} = J.p, okH = r.h === h, okM = r.m === m;
    let txt = '';
    if (!(okH && okM)) txt = `❌ Marcaste ${dig(r.h, r.m)}. ` + (okM ? 'Los minutos estaban bien: revisa la manecilla corta.' : okH ? 'La hora estaba bien: revisa la manecilla larga.' : 'Así se ve la hora correcta 👆');
    t = (h % 12) * 60 + m;
    responder(okH && okM, txt);
    if (okH && okM) $('#rlfb').textContent = '⭐ ¡Perfecto! El reloj marca ' + dig(h, m) + '.';
  }
  function fin() {
    const est = J.est, k = J.modo + ':' + J.nivel, antes = st.rec[k], nuevo = antes === undefined || est > antes;
    if (nuevo) st.rec[k] = est; st.total += est; guardar();
    $('#rlcard').hidden = true; $('#rlfin').hidden = false;
    $('#rltrofeo').textContent = est === PREGS ? '🏆' : est >= 8 ? '🥇' : est >= 5 ? '🥈' : '🌱';
    $('#rlfintxt').textContent = est === PREGS ? '¡Perfecto! ¡Ya sabes leer la hora!' : est >= 8 ? '¡Muy bien!' : est >= 5 ? '¡Bien! Sigue practicando' : '¡A seguir practicando, tú puedes!';
    $('#rlestrellas').innerHTML = Array.from({length: PREGS}, (_, i) => `<span class="${i < est ? 'si' : ''}">${i < est ? '⭐' : '☆'}</span>`).join('');
    $('#rlfinsub').textContent = `Ganaste ${est} de ${PREGS} estrellas.` + (nuevo && antes !== undefined ? ' ¡Nuevo récord! 🎉' : !nuevo ? ` Tu récord en este nivel es ${antes}.` : '')
      + (est >= 9 && J.nivel < 3 ? ' ¿Te atreves con el nivel siguiente?' : '') + ` Llevas ${st.total} ${st.total === 1 ? 'estrella' : 'estrellas'} en total.`;
    if (est >= 8) tono([523, 659, 784, 1046]);
  }

  // ---- arrastrar la manecilla larga ----
  let arr = false;
  function mover(e) {
    const r = svg.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) < r.width * .06) return;
    const g = (Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360, s = paso();
    const m = Math.round(g / 6 / s) * s % 60, prev = t % 60;
    let base = t - prev; if (prev >= 45 && m < 15) base += 60; else if (prev < 15 && m >= 45) base -= 60;
    const nt = ((base + m) % 1440 + 1440) % 1440; if (nt !== t) { t = nt; dibujar(); }
  }
  svg.addEventListener('pointerdown', e => { if (!movible()) return; arr = true; try { svg.setPointerCapture(e.pointerId); } catch (x) {} mover(e); e.preventDefault(); });
  svg.addEventListener('pointermove', e => { if (arr && movible()) mover(e); });
  ['pointerup', 'pointercancel'].forEach(ev => svg.addEventListener(ev, () => { arr = false; }));
  svg.addEventListener('keydown', e => { if (!movible()) return;
    const d = {ArrowRight: paso(), ArrowLeft: -paso(), ArrowUp: 60, ArrowDown: -60}[e.key]; if (!d) return;
    e.preventDefault(); t = ((t + d) % 1440 + 1440) % 1440; dibujar(); });

  // ---- imprimir ----
  function hoja() {
    const n = st.nivel, usados = new Set(), lista = [];
    while (lista.length < 12) { const p = azar(n), k = p.h * 60 + p.m; if (!usados.has(k) || usados.size > 60) { usados.add(k); lista.push(p); } }
    const tt = p => (p.h % 12) * 60 + p.m, ver = n < 3;
    const sv = (p, manos) => `<svg viewBox="-130 -130 260 260" width="150" height="150">${reloj(tt(p), {min: ver, manos})}</svg>`;
    const leer = lista.slice(0, 9), dib = lista.slice(9);
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Hoja: aprender a leer la hora</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:24px}h1{font-size:24px;margin:0 0 6px}h2{font-size:19px;margin:18px 0 6px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:10px 14px}.g div{text-align:center;font-size:18px;break-inside:avoid}.g svg{display:block;margin:0 auto 4px}.sol{page-break-before:always}.sol .g div{font-size:15px}.pie{margin-top:20px;font-size:12px;color:#666}</style></head><body>
      <h1>🕒 Aprendo a leer la hora</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p>
      <h2>1. ¿Qué hora es? Escríbela debajo de cada reloj.</h2><div class="g">${leer.map((p, i) => `<div>${sv(p, true)}${i + 1}) ____ : ____</div>`).join('')}</div>
      <h2>2. Dibuja las manecillas: la corta para la hora y la larga para los minutos.</h2><div class="g">${dib.map((p, i) => `<div>${sv(p, false)}${i + 10}) <b>${dig(p.h, p.m)}</b></div>`).join('')}</div>
      <div class="sol"><h1>Respuestas</h1><div class="g">${leer.map((p, i) => `<div>${i + 1}) <b>${dig(p.h, p.m)}</b><br>${palabras(p.h, p.m).main.replace(/^(Es|Son) /, '')}</div>`).join('')}${dib.map((p, i) => `<div>${sv(p, true)}${i + 10}) ${dig(p.h, p.m)}</div>`).join('')}</div></div>
      <p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/aprender-la-hora-reloj-ninos.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  }

  // ---- eventos ----
  $('#rlmodos').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (!b) return; st.modo = b.dataset.m; if (st.modo === 'explorar') explorar(); else empezar(); });
  $('#rlniveles').addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (!b) return; st.nivel = +b.dataset.n; if (st.modo === 'explorar') explorar(); else empezar(); });
  $('#rlctrl').addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (!b || !movible()) return; t = ((t + +b.dataset.d) % 1440 + 1440) % 1440; dibujar(); });
  $('#rlopc').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) elegir(b); });
  $('#rllisto').addEventListener('click', listo);
  $('#rlsig').addEventListener('click', avanzar);
  $('#rlverpista').addEventListener('click', () => { if (!J || J.bloq) return; $('#rlpista').innerHTML = pista(J.p.h, J.p.m, J.modo === 'poner'); mostrar('#rlpista', true); });
  $('#rlahora').addEventListener('click', () => { const d = new Date(); t = d.getHours() * 60 + d.getMinutes(); dibujar(); });
  $('#rlazar').addEventListener('click', () => { const p = azar(st.nivel); t = (p.h % 12) * 60 + p.m + (Math.random() < .5 ? 720 : 0); dibujar(); });
  $('#rljugar').addEventListener('click', () => { st.modo = 'leer'; empezar(); });
  $('#rlotra').addEventListener('click', empezar);
  $('#rlexp').addEventListener('click', explorar);
  $('#rlmin').addEventListener('change', () => { st.min = $('#rlmin').checked; guardar(); dibujar(); });
  $('#rlsnd').addEventListener('click', () => { st.sonido = !st.sonido; guardar(); marcar(); });
  $('#rlhoja').addEventListener('click', hoja);
  $('#rlfull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen(); } catch (e) {} });

  if (st.modo === 'explorar') explorar(); else empezar();
  box.dataset.ok = '1';
})();
