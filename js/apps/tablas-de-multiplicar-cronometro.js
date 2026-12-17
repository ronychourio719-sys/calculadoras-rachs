// App: Entrenador de tablas de multiplicar con cronómetro y récord (Calculadoras RACHS). Para niños: sin anuncios, sin registro, sin datos personales.
(() => {
  const box = document.querySelector('[data-app="tablas-de-multiplicar-cronometro"]'); if (!box) return;
  const $ = s => box.querySelector(s), R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const seg = x => (Math.round(x * 10) / 10).toLocaleString('es-CL', {minimumFractionDigits: 1, maximumFractionDigits: 1});
  const DURA = 60, VEINTE = 20, CASTIGO = 5;
  const MODOS = {reloj: 'Contra reloj', veinte: '20 preguntas', libre: 'Práctica tranquila'};

  // Lo guardado: tablas elegidas, modo, sonido, récords y el mapa (aciertos y errores de cada multiplicación)
  let st = {tablas: [2, 3, 4, 5], modo: 'reloj', sonido: true, rec: {}, mapa: {}};
  try { const s = JSON.parse(localStorage.getItem('rachs-tablas') || '{}');
    if (Array.isArray(s.tablas)) { const t = s.tablas.filter(x => Number.isInteger(x) && x >= 1 && x <= 10); if (t.length) st.tablas = t; }
    if (MODOS[s.modo]) st.modo = s.modo; if (s.sonido === false) st.sonido = false;
    if (s.rec && typeof s.rec === 'object') st.rec = s.rec; if (s.mapa && typeof s.mapa === 'object') st.mapa = s.mapa; } catch (e) {}
  const guardar = () => { try { localStorage.setItem('rachs-tablas', JSON.stringify(st)); } catch (e) {} };

  let ac = null;
  function tono(fs, dur = .16) { if (!st.sonido) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; o.connect(g); g.connect(ac.destination);
    const t = ac.currentTime + k * .1; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.start(t); o.stop(t + dur + .02); }); } catch (e) {} }

  // ---- configuración ----
  function dibujarCfg() {
    $('#tbtablas').innerHTML = Array.from({length: 10}, (_, k) => k + 1).map(t => `<button type="button" data-t="${t}" class="${st.tablas.includes(t) ? 'on' : ''}" aria-pressed="${st.tablas.includes(t)}">${t}</button>`).join('') +
      `<button type="button" data-t="todas" class="tb-todas">${st.tablas.length === 10 ? 'Ninguna' : 'Todas'}</button>`;
    box.querySelectorAll('#tbmodos button').forEach(b => { b.classList.toggle('on', b.dataset.m === st.modo); b.setAttribute('aria-pressed', b.dataset.m === st.modo); });
    const ok = st.tablas.length > 0;
    $('#tbsel').textContent = ok ? 'Vas a practicar ' + (st.tablas.length === 1 ? 'la tabla del ' + st.tablas[0] : 'las tablas del ' + lista(st.tablas)) + '.' : '👆 Toca al menos una tabla.';
    $('#tbsel').classList.toggle('no', !ok); $('#tbgo').disabled = !ok;
    const r = st.rec[clave()];
    $('#tbrec').textContent = st.modo === 'libre' || !ok ? '' : r === undefined ? '🏅 Todavía no tienes récord con estas tablas en este modo.'
      : st.modo === 'reloj' ? `🏅 Tu récord: ${r} ${r === 1 ? 'acierto' : 'aciertos'} en 1 minuto.` : `🏅 Tu récord: ${seg(r)} segundos.`;
    $('#tbsnd').textContent = st.sonido ? '🔊' : '🔇'; $('#tbsnd').setAttribute('aria-pressed', st.sonido);
    dibujarMapa();
  }
  const lista = a => a.length === 1 ? String(a[0]) : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1];
  const clave = () => st.modo + ':' + st.tablas.join('-');

  // ---- mapa de las tablas ----
  function nivel(m) { if (!m) return 0; if (m.u === false) return 3; return m.m ? 2 : 1; }
  function dibujarMapa() {
    let h = '<span class="tb-h">×</span>' + Array.from({length: 10}, (_, k) => `<span class="tb-h">${k + 1}</span>`).join('');
    for (let a = 1; a <= 10; a++) { h += `<span class="tb-h">${a}</span>`;
      for (let b = 1; b <= 10; b++) { const m = st.mapa[a + 'x' + b];
        h += `<span class="v${nivel(m)}" title="${a} × ${b} = ${a * b}${m ? ' · bien ' + (m.b || 0) + ', mal ' + (m.m || 0) : ''}">${a * b}</span>`; } }
    $('#tbgrid').innerHTML = h;
  }
  function anotar(a, b, bien) { const k = a + 'x' + b, m = st.mapa[k] || {b: 0, m: 0}; if (bien) m.b++; else m.m++; m.u = bien; st.mapa[k] = m; }

  // ---- juego ----
  let J = null, reloj = null, espera = null;
  function nuevaPregunta() {
    if (J.modo === 'veinte' && J.hechas >= VEINTE) return terminar();
    // Las que fallaste vuelven a aparecer después de 3 preguntas
    const i = J.repasar.findIndex(p => p.en <= J.hechas);
    let p;
    if (i >= 0) p = J.repasar.splice(i, 1)[0];
    else { let n = 0; do { const a = st.tablas[R(0, st.tablas.length - 1)], b = R(1, 10); p = Math.random() < .5 ? {a, b, t: a} : {a: b, b: a, t: a}; n++; }
      while (J.ant && p.a === J.ant.a && p.b === J.ant.b && n < 20); }
    J.ant = p; J.preg = p; J.resp = ''; J.bloq = false; mostrarPreg();
  }
  function mostrarPreg() { $('#tbpreg').innerHTML = `<span>${J.preg.a} × ${J.preg.b} =</span> <span class="tb-resp${J.resp ? '' : ' vacio'}">${J.resp || '?'}</span>`; }
  function barra() {
    const t = tiempo();
    $('#tbtiempo').textContent = J.modo === 'reloj' ? `⏱️ ${Math.max(0, Math.ceil(DURA - t))} s` : J.modo === 'veinte' ? `⏱️ ${seg(t)} s` : `❓ ${J.hechas}`;
    $('#tbpts').textContent = `✅ ${J.bien}` + (J.mal ? ` · ❌ ${J.mal}` : '');
    $('#tbracha').textContent = `🔥 ${J.racha}`;
    $('#tbmeter').style.width = (J.modo === 'reloj' ? Math.max(0, 1 - t / DURA) : J.modo === 'veinte' ? J.hechas / VEINTE : Math.min(1, J.racha / 10)) * 100 + '%';
    if (J.modo === 'reloj' && t >= DURA && J.corre) terminar();
  }
  const tiempo = () => J && J.inicio ? ((J.fin || performance.now()) - J.inicio) / 1000 : 0;

  function revisar() {
    if (!J || !J.corre || J.bloq || !J.resp) return;
    const {a, b} = J.preg, ok = +J.resp === a * b; J.bloq = true; J.hechas++; anotar(a, b, ok);
    if (ok) { J.bien++; J.racha++; J.mejorRacha = Math.max(J.mejorRacha, J.racha);
      $('#tbfb').className = 'k-fb bien'; $('#tbfb').textContent = J.racha >= 5 && J.racha % 5 === 0 ? `🔥 ¡${J.racha} seguidas!` : ['✅ ¡Bien!', '✅ ¡Correcto!', '✅ ¡Eso!', '✅ ¡Muy bien!'][R(0, 3)];
      $('#tbpreg').classList.add('ok'); tono(J.racha % 5 === 0 ? [660, 880, 1100] : [700, 940]); }
    else { J.mal++; J.racha = 0; J.errores.push({a, b}); J.repasar.push({a, b, t: J.preg.t, en: J.hechas + 3});
      $('#tbfb').className = 'k-fb mal'; $('#tbfb').textContent = `❌ ${a} × ${b} = ${a * b}`; $('#tbpreg').classList.add('no'); tono([300, 220], .2); }
    barra(); guardar();
    espera = setTimeout(() => { $('#tbpreg').classList.remove('ok', 'no'); if (ok) $('#tbfb').textContent = ''; if (J.corre) nuevaPregunta(); }, ok ? 350 : 1400);
  }
  function tecla(k) {
    if (!J || !J.corre || J.bloq) return;
    if (k === 'ok') return revisar();
    if (k === 'b') J.resp = J.resp.slice(0, -1);
    else if (J.resp.length < 3) J.resp = (J.resp === '0' ? '' : J.resp) + k;
    if (k !== 'b') $('#tbfb').textContent = '';
    mostrarPreg();
    // Cuando escribes tantas cifras como tiene la respuesta, se revisa solo
    if (k !== 'b' && J.resp.length >= String(J.preg.a * J.preg.b).length) revisar();
  }

  function empezar() {
    if (!st.tablas.length) return;
    clearInterval(reloj); clearTimeout(espera);
    J = {modo: st.modo, tablas: st.tablas.slice(), hechas: 0, bien: 0, mal: 0, racha: 0, mejorRacha: 0, errores: [], repasar: [], resp: '', corre: false, bloq: true, inicio: 0, fin: 0};
    $('#tbcfg').hidden = true; $('#tbfin').hidden = true; $('#tbjuego').hidden = false; $('#tbfb').textContent = ''; $('#tbfb').className = 'k-fb';
    $('#tbsnd').textContent = st.sonido ? '🔊' : '🔇';
    barra();
    let c = 3; $('#tbpreg').innerHTML = `<span class="tb-cuenta">${c}</span>`; tono([440]);
    const paso = () => { if (!J || J.corre || $('#tbjuego').hidden) return; c--;
      if (c > 0) { $('#tbpreg').innerHTML = `<span class="tb-cuenta">${c}</span>`; tono([440]); espera = setTimeout(paso, 600); }
      else { $('#tbpreg').innerHTML = '<span class="tb-cuenta">¡Ya!</span>'; tono([880]);
        espera = setTimeout(() => { J.corre = true; J.inicio = performance.now(); reloj = setInterval(barra, 100); nuevaPregunta(); barra(); }, 450); } };
    espera = setTimeout(paso, 600);
  }

  function terminar() {
    if (!J) return; clearInterval(reloj); clearTimeout(espera);
    const empezado = J.inicio > 0; J.corre = false; J.fin = empezado ? performance.now() : 0;
    if (J.modo === 'reloj' && empezado) J.fin = J.inicio + DURA * 1000 > J.fin ? J.fin : J.inicio + DURA * 1000;
    $('#tbjuego').hidden = true; $('#tbcfg').hidden = true; $('#tbfin').hidden = false;
    const t = tiempo(), tot = J.bien + J.mal, prec = tot ? J.bien / tot : 0, k = clave();
    const completo = J.modo === 'reloj' ? t >= DURA - .05 : J.modo === 'veinte' ? J.hechas >= VEINTE : true;
    const puntaje = J.modo === 'reloj' ? J.bien : J.modo === 'veinte' ? t + J.mal * CASTIGO : null;
    const antes = st.rec[k];
    let nuevo = false;
    if (completo && puntaje !== null && tot > 0) {
      if (antes === undefined || (J.modo === 'reloj' ? puntaje > antes : puntaje < antes)) { st.rec[k] = J.modo === 'reloj' ? puntaje : Math.round(puntaje * 10) / 10; nuevo = true; } }
    guardar();
    $('#tbtrofeo').textContent = !tot ? '🌱' : prec >= .95 ? '🏆' : prec >= .8 ? '🥇' : prec >= .6 ? '🥈' : '🌱';
    $('#tbfintxt').textContent = !tot ? '¡Vuelve cuando quieras!' : nuevo ? '¡Nuevo récord! 🎉' : prec >= .95 ? '¡Eres un campeón de las tablas!' : prec >= .8 ? '¡Muy bien!' : prec >= .6 ? '¡Bien! Sigue practicando' : '¡A seguir practicando, tú puedes!';
    let sub = '';
    if (!tot) sub = 'No alcanzaste a responder ninguna pregunta.';
    else if (!completo && J.modo !== 'libre') sub = 'Terminaste antes de tiempo, así que esta partida no cuenta para el récord.';
    else if (J.modo === 'reloj') sub = `En 1 minuto acertaste ${J.bien} ${J.bien === 1 ? 'multiplicación' : 'multiplicaciones'}.` + (nuevo ? '' : antes !== undefined ? ` Tu récord es ${antes}.` : '');
    else if (J.modo === 'veinte') sub = `Tu tiempo: ${seg(t)} s` + (J.mal ? ` + ${J.mal} × ${CASTIGO} s por errores = ${seg(puntaje)} s.` : '.') + (nuevo ? '' : antes !== undefined ? ` Tu récord es ${seg(antes)} s.` : '');
    else sub = `Respondiste ${tot} ${tot === 1 ? 'pregunta' : 'preguntas'} en ${seg(t)} segundos.`;
    $('#tbfinsub').textContent = sub;
    $('#tbres').innerHTML = tot ? [['✅ Correctas', J.bien], ['❌ Incorrectas', J.mal], ['🎯 Acierto', Math.round(prec * 100) + ' %'], ['🔥 Mejor racha', J.mejorRacha],
      ['⚡ Por minuto', t > 0 ? Math.round(J.bien / t * 60) : 0]].map(([a, b]) => `<div><small>${a}</small><b>${b}</b></div>`).join('') : '';
    const vistos = {}, err = J.errores.filter(e => { const x = e.a + 'x' + e.b; if (vistos[x]) return false; return vistos[x] = true; });
    $('#tbrepaso').innerHTML = err.length ? `<p>📝 Para repasar:</p><div>${err.map(e => `<span>${e.a} × ${e.b} = <b>${e.a * e.b}</b></span>`).join('')}</div>` : tot ? '<p>⭐ ¡No tuviste ningún error!</p>' : '';
    if (tot && (nuevo || prec >= .8)) tono([523, 659, 784, 1046]);
    dibujarMapa();
  }
  function volver() { clearInterval(reloj); clearTimeout(espera); J = null; $('#tbjuego').hidden = true; $('#tbfin').hidden = true; $('#tbcfg').hidden = false; dibujarCfg(); }

  // ---- imprimir ----
  function ventana(titulo, cuerpo) {
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${titulo}</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:28px}h1{font-size:26px;margin:0 0 6px}.ej{display:grid;grid-template-columns:repeat(3,1fr);gap:22px 18px;margin:22px 0;font-size:24px}.ej div{white-space:nowrap}.tab{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px;margin-top:16px}.tab div{border:2px solid #888;border-radius:10px;padding:10px 12px;font-size:17px;line-height:1.55;break-inside:avoid}.tab h2{font-size:20px;margin:0 0 4px}.sol{page-break-before:always}.sol .ej{font-size:18px;gap:10px 18px}.pie{margin-top:26px;font-size:12px;color:#666}</style></head><body>${cuerpo}<p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/tablas-de-multiplicar-cronometro.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  }
  function hoja() {
    const tb = st.tablas.length ? st.tablas : [2, 3, 4, 5, 6, 7, 8, 9, 10], ej = [];
    for (let i = 0; i < 30; i++) { const a = tb[R(0, tb.length - 1)], b = R(1, 10); ej.push(Math.random() < .5 ? [a, b] : [b, a]); }
    ventana('Hoja de tablas', `<h1>✖️ Practico las tablas del ${lista(tb)}</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p><p>Tiempo: ________ Correctas: ____ de 30</p>
      <div class="ej">${ej.map(([a, b], i) => `<div>${i + 1}) ${a} × ${b} = ______</div>`).join('')}</div>
      <div class="sol"><h1>Respuestas</h1><div class="ej">${ej.map(([a, b], i) => `<div>${i + 1}) ${a} × ${b} = <b>${a * b}</b></div>`).join('')}</div></div>`);
  }
  function tablas() {
    const tb = st.tablas.length ? st.tablas : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    ventana('Tablas de multiplicar', `<h1>✖️ Mis tablas de multiplicar</h1><div class="tab">${tb.map(a => `<div><h2>Tabla del ${a}</h2>${Array.from({length: 10}, (_, k) => `${a} × ${k + 1} = <b>${a * (k + 1)}</b>`).join('<br>')}</div>`).join('')}</div>`);
  }

  // ---- eventos ----
  $('#tbtablas').addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (!b) return;
    if (b.dataset.t === 'todas') st.tablas = st.tablas.length === 10 ? [] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    else { const t = +b.dataset.t; st.tablas = st.tablas.includes(t) ? st.tablas.filter(x => x !== t) : [...st.tablas, t].sort((x, y) => x - y); }
    guardar(); dibujarCfg(); });
  $('#tbmodos').addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (!b) return; st.modo = b.dataset.m; guardar(); dibujarCfg(); });
  $('#tbgo').addEventListener('click', empezar);
  $('#tbtecl').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (b) tecla(b.dataset.k); });
  document.addEventListener('keydown', e => { if ($('#tbjuego').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) { tecla(e.key); e.preventDefault(); } else if (e.key === 'Backspace') { tecla('b'); e.preventDefault(); } else if (e.key === 'Enter') { tecla('ok'); e.preventDefault(); } });
  $('#tbsalir').addEventListener('click', terminar);
  $('#tbotra').addEventListener('click', empezar);
  $('#tbcambiar').addEventListener('click', volver);
  $('#tbsnd').addEventListener('click', () => { st.sonido = !st.sonido; guardar(); $('#tbsnd').textContent = st.sonido ? '🔊' : '🔇'; $('#tbsnd').setAttribute('aria-pressed', st.sonido); });
  $('#tbborrar').addEventListener('click', () => { if (!confirm('¿Borrar el mapa y los récords guardados en este equipo?')) return; st.mapa = {}; st.rec = {}; guardar(); dibujarCfg(); });
  $('#tbhoja').addEventListener('click', hoja);
  $('#tbtabla').addEventListener('click', tablas);
  $('#tbfull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen(); } catch (e) {} });
  dibujarCfg(); box.dataset.ok = '1';
})();
