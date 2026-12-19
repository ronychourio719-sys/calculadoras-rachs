// App: ¿Vale la pena esta operación? Juego de riesgo-beneficio (Calculadoras RACHS)
(() => {
  const box = document.querySelector('[data-app="juego-riesgo-beneficio-trading"]'); if (!box) return;
  const $ = s => box.querySelector(s), KEY = 'rachs-app-riesgo-beneficio', RONDAS = 10, LIM = 0.01;
  const nf = (x, d = 2) => Number.isFinite(x) ? x.toLocaleString('es-CL', {maximumFractionDigits: d}) : '—';
  const px = (x, d) => Number.isFinite(x) ? x.toLocaleString('es-CL', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const usd = x => Number.isFinite(x) ? 'US$' + x.toLocaleString('es-CL', {maximumFractionDigits: 0}) : '—';
  const sR = x => (x > 0 ? '+' : x < 0 ? '−' : '') + nf(Math.abs(x), 2) + ' R';
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const INS = [
    {nom: 'Micro Oro (MGC)', pv: 10, base: 4200, tick: 0.1, dec: 1, stops: [4, 6, 8, 10, 12, 16]},
    {nom: 'Micro S&P 500 (MES)', pv: 5, base: 6000, tick: 0.25, dec: 2, stops: [4, 6, 8, 10, 12, 16]},
    {nom: 'Micro Nasdaq (MNQ)', pv: 2, base: 21000, tick: 0.25, dec: 2, stops: [20, 24, 30, 40, 50, 60]}];
  const RRS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 3.5, 4], PS = [25, 30, 35, 40, 45, 50, 55, 60, 65, 70];
  const CUENTAS = [5000, 10000, 25000, 50000];
  let nivel = 'facil', ronda = 0, pts = 0, racha = 0, mejor = 0, caso = null, hist = [], rec = {};
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) { rec = s.rec || {}; if (s.nivel) nivel = s.nivel; } } catch (e) {}
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify({rec, nivel})); } catch (e) {} };

  function nuevoCaso() {
    const bueno = Math.random() < 0.5;
    let rr, p, ev;
    do { rr = pick(RRS); p = pick(PS) / 100; ev = p * rr - (1 - p); } while (Math.abs(ev) < 0.1 || (ev > 0) !== bueno);
    for (;;) {
      const ins = pick(INS), s = pick(ins.stops), dir = Math.random() < 0.5 ? 'compra' : 'venta', sg = dir === 'compra' ? 1 : -1;
      const ent = Math.round(ins.base * (1 + (Math.random() - 0.5) * 0.04) / ins.tick) * ins.tick;
      const c = {ins, s, rr, p, ev, dir, ent, stp: ent - sg * s, tp: ent + sg * s * rr, cta: 0, ctr: 0, riesgo: 0, rp: 0};
      if (nivel === 'experto') {
        const grande = Math.random() < 0.4; let ok = false;
        for (let i = 0; i < 300 && !ok; i++) {
          c.cta = pick(CUENTAS); c.ctr = 1 + Math.floor(Math.random() * 6); c.riesgo = s * ins.pv * c.ctr; c.rp = c.riesgo / c.cta;
          ok = grande ? c.rp >= 0.013 && c.rp <= 0.05 : c.rp <= LIM && c.rp >= 0.002;
        }
        if (!ok) continue;
      }
      c.tomar = ev > 0 && (nivel !== 'experto' || c.rp <= LIM);
      return c;
    }
  }

  const dato = (t, v, cl = '') => '<div class="' + cl + '"><small>' + t + '</small><b>' + v + '</b></div>';
  const txtP = p => Math.round(p * 100) % 10 === 0 ? Math.round(p * 10) + ' de cada 10 (' + Math.round(p * 100) + ' %)' : Math.round(p * 100) + ' de cada 100 (' + Math.round(p * 100) + ' %)';

  function pintarCaso() {
    const c = caso, d = c.ins.dec;
    let h = '<p class="rb-ins">' + c.ins.nom + ' · <span class="' + (c.dir === 'compra' ? 'up' : 'dn') + '">' + (c.dir === 'compra' ? '▲ Compra' : '▼ Venta') + '</span></p><div class="rb-datos">';
    if (nivel === 'facil') h += dato('Riesgo-beneficio', '1 : ' + nf(c.rr));
    else h += dato('Entrada', px(c.ent, d)) + dato('Stop', px(c.stp, d), 'dn') + dato('Objetivo', px(c.tp, d), 'up');
    h += dato('Tu bitácora: este tipo de entrada acierta', txtP(c.p), 'ancho');
    if (nivel === 'experto') h += dato('Cuenta', usd(c.cta)) + dato('Contratos', c.ctr) + dato('Valor del punto', 'US$' + nf(c.ins.pv) + ' por contrato');
    h += '</div><p class="rb-q">¿Vale la pena tomarla?</p>';
    $('#rbcaso').innerHTML = h;
    $('#rbnum').textContent = 'Operación ' + (ronda + 1) + ' de ' + RONDAS;
    $('#rbpts').textContent = '✅ ' + pts; $('#rbracha').textContent = '🔥 ' + racha;
    $('#rbmeter').style.width = (ronda / RONDAS * 100) + '%';
    $('#rbdec').hidden = false; $('#rbpista').hidden = false; $('#rbpista').disabled = false;
    $('#rbfb').hidden = true; $('#rbsig').hidden = true;
    $('#rbsi').className = 'rb-si'; $('#rbno').className = 'rb-no';
    dibujar();
  }

  function dibujar() {
    const cv = $('#rbcv'), c = caso, w = cv.clientWidth || 320, hh = 170, dpr = window.devicePixelRatio || 1;
    cv.width = Math.round(w * dpr); cv.height = hh * dpr; cv.style.height = hh + 'px';
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, hh);
    const hi = Math.max(c.stp, c.tp), lo = Math.min(c.stp, c.tp), pad = (hi - lo) * 0.12;
    const y = v => 10 + (hi + pad - v) / (hi - lo + 2 * pad) * (hh - 20);
    const x0 = 14, x1 = Math.max(x0 + 60, w - 150);
    g.fillStyle = 'rgba(79,208,140,.28)'; g.fillRect(x0, Math.min(y(c.ent), y(c.tp)), x1 - x0, Math.abs(y(c.tp) - y(c.ent)));
    g.fillStyle = 'rgba(255,138,128,.28)'; g.fillRect(x0, Math.min(y(c.ent), y(c.stp)), x1 - x0, Math.abs(y(c.stp) - y(c.ent)));
    const linea = (v, col, t) => { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y(v)); g.lineTo(x1, y(v)); g.stroke();
      g.fillStyle = col; g.font = '600 13px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText(t, x1 + 8, Math.min(hh - 9, Math.max(9, y(v)))); };
    const d = c.ins.dec, f = nivel === 'facil';
    linea(c.tp, '#4fd08c', f ? 'Objetivo +' + nf(c.rr) + ' R' : 'Objetivo ' + px(c.tp, d));
    linea(c.stp, '#ff8a80', f ? 'Stop −1 R' : 'Stop ' + px(c.stp, d));
    linea(c.ent, '#e3b24f', f ? 'Entrada' : 'Entrada ' + px(c.ent, d));
  }

  function pista() {
    const c = caso; let t;
    if (nivel === 'facil') t = 'Con RR 1 : ' + nf(c.rr) + ' necesitas acertar más de ' + nf(100 / (1 + c.rr), 1) + ' % de las veces.';
    else t = 'Stop a ' + nf(c.s) + ' puntos y objetivo a ' + nf(c.s * c.rr) + ' puntos de la entrada. Divide objetivo ÷ stop para el RR.';
    if (nivel === 'experto') t += ' Tu 1 % de la cuenta son ' + usd(c.cta * LIM) + '.';
    const fb = $('#rbfb'); fb.hidden = false; fb.className = 'rb-fb rb-hint'; fb.innerHTML = '<p>💡 ' + t + '</p>';
    $('#rbpista').disabled = true;
  }

  function decidir(toma) {
    const c = caso, bien = toma === c.tomar, gana = Math.random() < c.p, res = gana ? c.rr : -1;
    if (bien) { pts++; racha++; mejor = Math.max(mejor, racha); } else racha = 0;
    hist.push({c, toma, bien, res});
    $('#rbdec').hidden = true; $('#rbpista').hidden = true;
    const be = 1 / (1 + c.rr), pp = nf(c.p * 100, 0) + ' %';
    let h = '<p class="rb-ver ' + (bien ? 'good' : 'bad') + '">' + (bien ? '✔️ ¡Buena decisión!' : '✖️ No era la mejor decisión') + '</p><ul>';
    if (nivel !== 'facil') h += '<li>Arriesgas ' + nf(c.s) + ' puntos para ganar ' + nf(c.s * c.rr) + ': riesgo-beneficio 1 : ' + nf(c.rr) + '.</li>';
    h += '<li>Para no perder necesitas acertar más de ' + nf(be * 100, 1) + ' %. Esta entrada acierta ' + pp + '.</li>';
    h += '<li>Expectativa: ' + nf(c.p, 2) + ' × ' + nf(c.rr) + ' − ' + nf(1 - c.p, 2) + ' × 1 = <b>' + sR(c.ev) + '</b> por operación. ' + (c.ev > 0 ? 'A la larga gana.' : 'A la larga pierde.') + '</li>';
    if (nivel === 'experto') h += '<li>Riesgo: ' + nf(c.s) + ' puntos × US$' + nf(c.ins.pv) + ' × ' + c.ctr + ' = ' + usd(c.riesgo) + ', el <b>' + nf(c.rp * 100, 2) + ' %</b> de la cuenta. ' + (c.rp <= LIM ? 'Respeta tu plan (máximo 1 %).' : (c.ev > 0 ? 'Se pasa de tu plan del 1 %: aunque la expectativa sea buena, se deja pasar o se baja el tamaño.' : 'Además se pasa de tu plan del 1 %.')) + '</li>';
    h += '</ul><p class="rb-sale">Si la tomabas, esta vez ' + (gana ? 'llegó al objetivo (' + sR(c.rr) + (nivel === 'experto' ? ', ' + usd(c.riesgo * c.rr) : '') + ')' : 'tocó el stop (−1 R' + (nivel === 'experto' ? ', −' + usd(c.riesgo) : '') + ')') + '. ';
    if (bien && toma && !gana) h += 'Perdiste esta, pero la decisión fue buena: lo que importa es lo que pasa en muchas operaciones.';
    else if (!bien && toma && gana) h += 'Salió bien, pero fue suerte: repetida muchas veces, esta operación pierde.';
    else if (!bien && !toma && c.ev > 0 && (nivel !== 'experto' || c.rp <= LIM)) h += 'Dejaste pasar una operación con expectativa positiva.';
    else h += 'Repetida 100 veces, daría cerca de ' + sR(c.ev * 100) + '.';
    h += '</p>';
    const fb = $('#rbfb'); fb.hidden = false; fb.className = 'rb-fb ' + (bien ? 'good' : 'bad'); fb.innerHTML = h;
    $(toma ? '#rbsi' : '#rbno').className += bien ? ' bien' : ' mal';
    $('#rbpts').textContent = '✅ ' + pts; $('#rbracha').textContent = '🔥 ' + racha;
    $('#rbmeter').style.width = ((ronda + 1) / RONDAS * 100) + '%';
    const sig = $('#rbsig'); sig.hidden = false; sig.textContent = ronda + 1 < RONDAS ? 'Siguiente ➜' : 'Ver resultado 🏁'; sig.focus({preventScroll: true});
  }

  function fin() {
    $('#rbjuego').hidden = true; $('#rbfin').hidden = false;
    const nuevo = pts > (rec[nivel] || 0); if (nuevo) { rec[nivel] = pts; guardar(); }
    const [tr, tt] = pts === RONDAS ? ['🏆', '¡Perfecto! 10 de 10'] : pts >= 8 ? ['🥇', '¡Muy bien! ' + pts + ' de 10'] : pts >= 6 ? ['👍', 'Bien: ' + pts + ' de 10'] : ['📚', pts + ' de 10: a seguir practicando'];
    $('#rbtrofeo').textContent = tr; $('#rbfintxt').textContent = tt;
    $('#rbfinsub').textContent = (nuevo ? '¡Nuevo récord en este nivel! ' : 'Tu récord en este nivel: ' + (rec[nivel] || 0) + ' de 10. ') + 'Lo que controlas son tus decisiones; el resultado de cada operación depende también de la suerte.';
    const tom = hist.filter(x => x.toma), evT = tom.reduce((a, x) => a + x.c.ev, 0), rT = tom.reduce((a, x) => a + x.res, 0);
    $('#rbresumen').innerHTML = [['Decisiones correctas', pts + ' de ' + RONDAS], ['Mejor racha', mejor + ''], ['Operaciones que tomaste', tom.length + ''],
      ['Expectativa sumada de las que tomaste', sR(evT)], ['Resultado de esta vez (con suerte incluida)', sR(rT)]]
      .map(r => '<div><small>' + r[0] + '</small><b>' + r[1] + '</b></div>').join('');
    $('#rbtabla').innerHTML = hist.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>1 : ' + nf(x.c.rr) + '</td><td>' + nf(x.c.p * 100, 0) + ' %' + (nivel === 'experto' && x.c.rp > LIM ? ' <small>(riesgo ' + nf(x.c.rp * 100, 1) + ' %)</small>' : '') + '</td><td>' + sR(x.c.ev) + '</td><td>' + (x.toma ? 'La tomé' : 'Pasé') + '</td><td>' + (x.bien ? '✔️' : '✖️') + '</td></tr>').join('');
  }

  function empezar() {
    ronda = 0; pts = 0; racha = 0; mejor = 0; hist = [];
    $('#rbcfg').hidden = true; $('#rbfin').hidden = true; $('#rbjuego').hidden = false;
    caso = nuevoCaso(); pintarCaso();
  }
  function mostrarRec() {
    box.querySelectorAll('#rbniv button').forEach(b => { const on = b.dataset.n === nivel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('#rbrec').textContent = rec[nivel] ? '🏅 Tu récord en este nivel: ' + rec[nivel] + ' de 10.' : 'Aún no tienes récord en este nivel.';
  }
  box.querySelectorAll('#rbniv button').forEach(b => b.addEventListener('click', () => { nivel = b.dataset.n; guardar(); mostrarRec(); }));
  $('#rbgo').addEventListener('click', empezar);
  $('#rbotra').addEventListener('click', empezar);
  $('#rbcambiar').addEventListener('click', () => { $('#rbfin').hidden = true; $('#rbcfg').hidden = false; mostrarRec(); });
  $('#rbsi').addEventListener('click', () => decidir(true));
  $('#rbno').addEventListener('click', () => decidir(false));
  $('#rbpista').addEventListener('click', pista);
  $('#rbsig').addEventListener('click', () => { ronda++; if (ronda >= RONDAS) fin(); else { caso = nuevoCaso(); pintarCaso(); } });
  window.addEventListener('resize', () => { if (caso && !$('#rbjuego').hidden) dibujar(); });
  mostrarRec();
  box.dataset.ok = '1';
})();
