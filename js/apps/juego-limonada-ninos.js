// App: Mi primer negocio, puesto de limonada (Calculadoras RACHS). Para niños: sin anuncios, sin registro, sin datos personales.
(() => {
  const box = document.querySelector('[data-app="juego-limonada-ninos"]'); if (!box) return;
  const $ = s => box.querySelector(s), R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pesos = x => (x < 0 ? '−$' : '$') + Math.abs(Math.round(x)).toLocaleString('es-CL');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const DIAS = 7, INICIO = 5000, AFICHE = 500, MAXV = 80, MAXP = 2000;
  const CLIMAS = [
    {e: '🌧️', n: 'Lluvioso', t: 'Poca gente sale a la calle y casi nadie tiene sed.', b: 8},
    {e: '⛅', n: 'Nublado', t: 'Pasa algo de gente, pero no hace mucho calor.', b: 16},
    {e: '☀️', n: 'Soleado', t: 'Lindo día: mucha gente pasea por tu calle.', b: 26},
    {e: '🔥', n: 'Mucho calor', t: '¡Todos quieren algo fresco! Es el mejor día para vender.', b: 38}];
  let dia, caja, hoy, hist, sonido = true, record = null;
  try { const s = JSON.parse(localStorage.getItem('rachs-limonada') || '{}'); if (s.sonido === false) sonido = false; if (Number.isFinite(s.record)) record = s.record; } catch (e) {}
  const guardar = () => { try { localStorage.setItem('rachs-limonada', JSON.stringify({sonido, record})); } catch (e) {} };

  let ac = null;
  function tono(fs) { if (!sonido) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; o.connect(g); g.connect(ac.destination);
    const t = ac.currentTime + k * .12; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.start(t); o.stop(t + .22); }); } catch (e) {} }

  const entero = (el, max) => { const v = Math.round(parseFloat(el.value)); return Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0; };
  const leer = () => ({vasos: entero($('#lmvasos'), MAXV), precio: entero($('#lmprecio'), MAXP), afiche: $('#lmafiche').checked});

  // Cuántas personas quieren comprar: depende del clima, del precio y del cartel (con un poco de azar)
  function demanda(clima, precio, afiche) {
    const pf = precio >= 1200 ? 0 : Math.pow((1200 - precio) / 800, 1.3);
    return Math.min(MAXV + 20, Math.round(clima.b * pf * (afiche ? 1.35 : 1) * (0.85 + Math.random() * 0.3)));
  }

  function nuevoDia() {
    const w = Math.random(), clima = CLIMAS[w < .15 ? 0 : w < .4 ? 1 : w < .78 ? 2 : 3];
    hoy = {clima, costo: R(2, 4) * 50};
    $('#lmclima').innerHTML = `<span class="lm-ico">${clima.e}</span><span><b>Pronóstico: ${clima.n}</b><small>${clima.t}</small></span>`;
    $('#lmcosto').innerHTML = `Hoy cada vaso te cuesta <b>${pesos(hoy.costo)}</b> (limón, azúcar, agua y vaso).`;
    $('#lmplan').hidden = false; $('#lmres').hidden = true; $('#lmfin').hidden = true;
    barra(); cuenta();
  }
  function barra() {
    $('#lmdia').textContent = `📅 Día ${Math.min(dia, DIAS)} de ${DIAS}`; $('#lmcaja').textContent = '💰 Caja: ' + pesos(caja);
    const g = caja - INICIO; $('#lmgan').textContent = (g >= 0 ? '📈 Ganado: ' : '📉 Perdido: ') + pesos(Math.abs(g));
    $('#ksnd').textContent = sonido ? '🔊' : '🔇'; $('#ksnd').setAttribute('aria-pressed', sonido);
  }
  // Muestra la cuenta antes de abrir y dice si alcanza el dinero
  function cuenta() {
    const v = leer(), gasto = v.vasos * hoy.costo + (v.afiche ? AFICHE : 0), queda = caja - gasto;
    let h = `<div><span>Ingredientes: ${v.vasos} × ${pesos(hoy.costo)}</span><b>${pesos(v.vasos * hoy.costo)}</b></div>`;
    if (v.afiche) h += `<div><span>Cartel</span><b>${pesos(AFICHE)}</b></div>`;
    h += `<div class="tot"><span>Gastas hoy</span><b>${pesos(gasto)}</b></div><div><span>Te queda en la caja</span><b>${pesos(queda)}</b></div>`;
    let aviso = '', ok = true;
    if (v.vasos < 1) { aviso = '🥤 Prepara al menos 1 vaso para abrir tu puesto.'; ok = false; }
    else if (queda < 0) { aviso = '🙈 No te alcanza el dinero. Prepara menos vasos o no hagas cartel.'; ok = false; }
    else if (v.precio < 1) { aviso = '🏷️ Ponle un precio a tu limonada.'; ok = false; }
    else if (v.precio < hoy.costo) aviso = '⚠️ Ojo: vendes más barato de lo que te cuesta. ¡Cada vaso te hará perder dinero!';
    else aviso = `✅ Si vendes todo ganarías ${pesos(v.vasos * v.precio - gasto)}.`;
    if (ok && v.precio >= 1200) aviso = '😮 ¡Muy cara! Casi nadie paga tanto por un vaso de limonada.';
    $('#lmcuenta').innerHTML = h + `<p class="${ok ? '' : 'no'}">${aviso}</p>`;
    $('#lmabrir').disabled = !ok;
  }

  function abrir() {
    const v = leer(), gasto = v.vasos * hoy.costo + (v.afiche ? AFICHE : 0);
    if (v.vasos < 1 || v.precio < 1 || gasto > caja) { cuenta(); return; }
    const quieren = demanda(hoy.clima, v.precio, v.afiche), vendidos = Math.min(v.vasos, quieren), ingreso = vendidos * v.precio, gan = ingreso - gasto;
    caja += gan; hist.push({dia, clima: hoy.clima, costo: hoy.costo, vasos: v.vasos, precio: v.precio, afiche: v.afiche, quieren, vendidos, ingreso, gasto, gan});
    $('#lmplan').hidden = true; $('#lmres').hidden = false;
    $('#lmrestit').textContent = `Día ${dia}: ${hoy.clima.e} ${hoy.clima.n}`;
    const sobran = v.vasos - vendidos, sinVaso = Math.max(0, quieren - v.vasos), MAXI = 40;
    const ico = (e, k) => k > MAXI ? `${e.repeat(MAXI)}<em>+${k - MAXI}</em>` : e.repeat(k);
    $('#lmvasosico').innerHTML = (vendidos ? `<p>Vendidos: ${ico('🥤', vendidos)}</p>` : '') + (sobran ? `<p>Sobraron: ${ico('🫗', sobran)}</p>` : '') + (sinVaso ? `<p>Sin limonada: ${ico('😢', sinVaso)}</p>` : '');
    $('#lmtabla').innerHTML = `<div><span>Vendiste ${vendidos} ${vendidos === 1 ? 'vaso' : 'vasos'} × ${pesos(v.precio)}</span><b class="mas">+${pesos(ingreso)}</b></div>
      <div><span>Gastaste (ingredientes${v.afiche ? ' y cartel' : ''})</span><b class="menos">−${pesos(gasto)}</b></div>
      <div class="tot"><span>${gan >= 0 ? 'Ganancia del día' : 'Pérdida del día'}</span><b class="${gan >= 0 ? 'mas' : 'menos'}">${gan >= 0 ? '+' : ''}${pesos(gan)}</b></div>`;
    let c;
    if (v.precio < hoy.costo) c = `Vendiste a ${pesos(v.precio)} algo que te costó ${pesos(hoy.costo)}: así se pierde dinero. El precio siempre debe ser mayor que el costo.`;
    else if (quieren === 0) c = 'Nadie compró: el precio fue demasiado alto. Prueba con uno más bajo.';
    else if (sinVaso > 0) c = `¡Se acabó todo! ${sinVaso} ${sinVaso === 1 ? 'persona se quedó' : 'personas se quedaron'} sin limonada. En un día así podrías preparar más vasos.`;
    else if (sobran > v.vasos * .3) c = `Te sobraron ${sobran} vasos y la limonada no se guarda para mañana: perdiste ${pesos(sobran * hoy.costo)} en ingredientes. Mira bien el pronóstico antes de preparar.`;
    else if (gan > 0) c = `¡Buen día! Ganaste ${pesos(gan)}. Ganancia = lo que vendes − lo que gastas.`;
    else c = 'Hoy no ganaste. Piensa: ¿preparaste muchos vasos, el precio era alto o el clima no ayudó?';
    $('#lmconsejo').textContent = '💡 ' + c;
    $('#lmsig').textContent = dia >= DIAS ? '🏁 Ver cómo me fue en la semana' : '☀️ Siguiente día';
    dia++; barra(); tono(gan > 0 ? [660, 880] : [300, 220]);
  }

  function fin(sinPlata) {
    $('#lmplan').hidden = true; $('#lmres').hidden = true; $('#lmfin').hidden = false;
    const g = caja - INICIO, nuevo = record === null || g > record;
    if (nuevo) { record = g; guardar(); }
    $('#lmtrofeo').textContent = g >= 20000 ? '🏆' : g >= 10000 ? '🥇' : g > 0 ? '🥈' : '🌱';
    $('#lmfintxt').textContent = sinPlata ? '¡Se acabó el dinero para ingredientes!' : g >= 20000 ? '¡Tu puesto es un éxito!' : g >= 10000 ? '¡Muy buen negocio!' : g > 0 ? '¡Ganaste dinero!' : '¡Aprendiste mucho! Inténtalo otra vez';
    const mejor = hist.reduce((a, d) => !a || d.gan > a.gan ? d : a, null);
    $('#lmfinsub').textContent = `Empezaste con ${pesos(INICIO)} y terminaste con ${pesos(caja)}: ${g >= 0 ? 'ganaste' : 'perdiste'} ${pesos(Math.abs(g))}.` +
      (mejor ? ` Tu mejor día fue el día ${mejor.dia} (${mejor.clima.n.toLowerCase()}), con ${pesos(mejor.gan)}.` : '') + (nuevo ? ' ¡Es tu nuevo récord! 🎉' : ` Tu récord: ${pesos(record)}.`);
    $('#lmsemana').innerHTML = `<table><thead><tr><th>Día</th><th></th><th>Hechos</th><th>Vend.</th><th>Precio</th><th>Ganancia</th></tr></thead><tbody>${hist.map(d =>
      `<tr><td>${d.dia}</td><td>${d.clima.e}</td><td>${d.vasos}</td><td>${d.vendidos}</td><td>${pesos(d.precio)}</td><td class="${d.gan >= 0 ? 'mas' : 'menos'}">${pesos(d.gan)}</td></tr>`).join('')}</tbody></table>`;
    if (g > 0) tono([523, 659, 784, 1046]);
  }
  function siguiente() {
    if (dia > DIAS) return fin(false);
    nuevoDia();
    if (caja < hoy.costo) fin(true);
  }
  function empezar() { dia = 1; caja = INICIO; hist = []; $('#lmvasos').value = 20; $('#lmprecio').value = 400; $('#lmafiche').checked = false; nuevoDia(); }

  // ---- imprimir libro de cuentas ----
  function imprimir(filas) {
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    const td = filas.length ? filas.map(d => `<tr><td>${d.dia}</td><td>${esc(d.clima.n)}</td><td>${d.vasos} × ${pesos(d.costo)}${d.afiche ? ' + cartel' : ''}</td><td>${pesos(d.gasto)}</td><td>${d.vendidos} × ${pesos(d.precio)}</td><td>${pesos(d.ingreso)}</td><td>${pesos(d.gan)}</td></tr>`).join('')
      : Array.from({length: DIAS}, (_, k) => `<tr><td>${k + 1}</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`).join('');
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Libro de cuentas</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:28px}h1{font-size:26px;margin:0 0 6px}table{border-collapse:collapse;width:100%;margin:16px 0;font-size:15px}th,td{border:1px solid #888;padding:9px 6px;text-align:center;height:22px}th{background:#fff3c4}ol{font-size:17px;line-height:1.8}.pie{margin-top:26px;font-size:12px;color:#666}</style></head><body>
      <h1>🍋 Libro de cuentas de mi puesto de limonada</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p>
      <table><thead><tr><th>Día</th><th>Clima</th><th>Preparé (vasos × costo)</th><th>Gasté</th><th>Vendí (vasos × precio)</th><th>Ingresos</th><th>Ganancia</th></tr></thead><tbody>${td}</tbody></table>
      <p><b>Recuerda:</b> Ganancia = Ingresos − Gastos. Empiezas con ${pesos(INICIO)}.</p>
      <ol><li>¿Qué día ganaste más? ¿Por qué crees que pasó?</li><li>¿Qué pasa si el precio es muy alto? ¿Y si es menor que el costo?</li><li>¿Por qué no conviene preparar muchos vasos en un día de lluvia?</li><li>Si un vaso cuesta $150 y lo vendes a $400, ¿cuánto ganas con 12 vasos?</li></ol>
      <p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/juego-limonada-ninos.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  }

  // ---- eventos ----
  box.addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (!b || $('#lmplan').hidden) return;
    const el = b.dataset.d === 'vasos' ? $('#lmvasos') : $('#lmprecio'), max = b.dataset.d === 'vasos' ? MAXV : MAXP;
    el.value = Math.min(max, Math.max(0, entero(el, max) + +b.dataset.p)); cuenta(); });
  ['#lmvasos', '#lmprecio', '#lmafiche'].forEach(s => $(s).addEventListener('input', cuenta));
  $('#lmvasos').addEventListener('change', e => { e.target.value = entero(e.target, MAXV); cuenta(); });
  $('#lmprecio').addEventListener('change', e => { e.target.value = entero(e.target, MAXP); cuenta(); });
  $('#lmafiche').addEventListener('change', cuenta);
  $('#lmabrir').addEventListener('click', abrir);
  $('#lmsig').addEventListener('click', siguiente);
  $('#lmotra').addEventListener('click', empezar);
  $('#ksnd').addEventListener('click', () => { sonido = !sonido; guardar(); barra(); });
  $('#lmlibro').addEventListener('click', () => imprimir(hist));
  $('#lmblanco').addEventListener('click', () => imprimir([]));
  empezar(); box.dataset.ok = '1';
})();
