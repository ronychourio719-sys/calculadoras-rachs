// App: Simulador Montecarlo de trading (Calculadoras RACHS)
(() => {
  const box = document.querySelector('[data-app="simulador-montecarlo-trading"]'); if (!box) return;
  const f = box.querySelector('#mc'), cv = box.querySelector('#mccv'), KEY = 'rachs-app-montecarlo', SIMS = 500;
  const loc = 'es-CL', n = (x, d = 1) => Number.isFinite(x) ? x.toLocaleString(loc, {maximumFractionDigits: d}) : '—';
  const usd = x => Number.isFinite(x) ? x.toLocaleString(loc, {style: 'currency', currency: 'USD', maximumFractionDigits: 0}) : '—';
  const pct = (x, d = 1) => n(x * 100, d) + ' %';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const q = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
  let ultimo = null;
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s) for (const k in s) if (f.elements[k]) f.elements[k].value = s[k]; } catch (e) {}

  function simular() {
    const v = {}; for (const el of f.elements) v[el.name] = parseFloat(el.value);
    try { const s = {}; for (const el of f.elements) s[el.name] = el.value; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    const p = v.wr / 100, r = v.rp / 100, N = Math.round(v.ops), lim = v.dd / 100;
    if (!(p > 0 && p < 1 && v.rw > 0 && r > 0 && r < 1 && N > 0 && N <= 5000 && v.cap > 0 && lim > 0 && lim < 1))
      return pintar({error: 'Revisa los datos: acierto entre 1 y 99 %, riesgo entre 0,1 y 99 %, hasta 5.000 operaciones.'});
    const finales = [], dds = [], rachas = [], caminos = [];
    let ruina = 0, superaDD = 0;
    for (let s = 0; s < SIMS; s++) {
      let c = v.cap, pico = c, dd = 0, racha = 0, rmax = 0; const cam = s < 60 ? [c] : null;
      for (let i = 0; i < N; i++) {
        if (Math.random() < p) { c += c * r * v.rw; racha = 0; } else { c -= c * r; racha++; if (racha > rmax) rmax = racha; }
        if (c > pico) pico = c; const d = (pico - c) / pico; if (d > dd) dd = d;
        if (cam && (i % Math.max(1, Math.floor(N / 150)) === 0 || i === N - 1)) cam.push(c);
      }
      finales.push(c); dds.push(dd); rachas.push(rmax); if (c < v.cap) ruina++; if (dd >= lim) superaDD++; if (cam) caminos.push(cam);
    }
    finales.sort((a, b) => a - b); dds.sort((a, b) => a - b); rachas.sort((a, b) => a - b);
    // camino mediano: el que termina más cerca de la mediana
    const med = q(finales, .5), camMed = caminos.reduce((b, x) => Math.abs(x[x.length - 1] - med) < Math.abs(b[b.length - 1] - med) ? x : b, caminos[0]);
    pintar({v, N, exp: p * v.rw - (1 - p), med, p5: q(finales, .05), p95: q(finales, .95), perder: ruina / SIMS, superaDD: superaDD / SIMS,
      ddMed: q(dds, .5), dd95: q(dds, .95), rachaMed: q(rachas, .5), racha95: q(rachas, .95), caminos, camMed});
  }

  function pintar(R) {
    ultimo = R;
    const msg = box.querySelector('#mcmsg');
    if (R.error) { box.querySelector('#mcbig').textContent = '—'; box.querySelector('#mcsub').textContent = ''; box.querySelector('#mcrows').innerHTML = ''; msg.className = 'msg bad'; msg.textContent = R.error; dibujar(); box.dataset.ok = '1'; return; }
    box.querySelector('#mcbig').textContent = usd(R.med);
    box.querySelector('#mcsub').textContent = 'capital final en el caso mediano (' + (R.med >= R.v.cap ? '+' : '') + pct(R.med / R.v.cap - 1) + ')';
    const rows = [['Expectativa por operación', (R.exp >= 0 ? '+' : '') + n(R.exp, 2) + 'R'], ['5 % de los peores casos', usd(R.p5)], ['5 % de los mejores casos', usd(R.p95)],
      ['Probabilidad de terminar perdiendo', pct(R.perder)], ['Caída máxima típica', pct(R.ddMed)], ['Caída máxima en un mal caso (5 %)', pct(R.dd95)],
      ['Probabilidad de caer ' + n(R.v.dd, 0) + ' % o más', pct(R.superaDD)], ['Racha de pérdidas típica', n(R.rachaMed, 0) + ' seguidas'], ['Racha en un mal caso (5 %)', n(R.racha95, 0) + ' seguidas']];
    box.querySelector('#mcrows').innerHTML = rows.map(x => '<div><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b></div>').join('');
    if (R.exp <= 0) { msg.className = 'msg bad'; msg.textContent = 'Con estos números tu sistema pierde a la larga (expectativa negativa). Ningún manejo del riesgo lo arregla: hay que mejorar el % de acierto o la R.'; }
    else if (R.superaDD > .25) { msg.className = 'msg bad'; msg.textContent = 'Tu sistema gana a la larga, pero con este riesgo es muy probable que pases por una caída mayor a la que quieres. Prueba bajando el riesgo por operación.'; }
    else { msg.className = 'msg good'; msg.textContent = 'Tu sistema gana a la larga y el riesgo es razonable para la caída que aceptas. Ojo: es una simulación, no una promesa.'; }
    dibujar(); box.dataset.ok = '1';
  }

  function dibujar() {
    const R = ultimo, dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 300, h = Math.max(180, Math.min(280, w * .5));
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    if (!R || R.error) return;
    let mn = Infinity, mx = -Infinity; for (const c of R.caminos) for (const y of c) { if (y < mn) mn = y; if (y > mx) mx = y; }
    const lmn = Math.log(mn), lmx = Math.log(mx), pad = 6, X = (i, L) => pad + i / (L - 1) * (w - pad * 2), Y = y => h - pad - (Math.log(y) - lmn) / ((lmx - lmn) || 1) * (h - pad * 2);
    const linea = (c, col, lw) => { x.beginPath(); c.forEach((y, i) => i ? x.lineTo(X(i, c.length), Y(y)) : x.moveTo(X(0, c.length), Y(y))); x.strokeStyle = col; x.lineWidth = lw; x.stroke(); };
    for (const c of R.caminos) linea(c, c[c.length - 1] >= R.v.cap ? 'rgba(79,208,140,.28)' : 'rgba(255,138,128,.32)', 1);
    x.setLineDash([5, 5]); x.beginPath(); x.moveTo(pad, Y(R.v.cap)); x.lineTo(w - pad, Y(R.v.cap)); x.strokeStyle = '#a3a7ad'; x.lineWidth = 1; x.stroke(); x.setLineDash([]);
    linea(R.camMed, '#e3b24f', 2.5);
  }

  f.addEventListener('input', () => { clearTimeout(f._t); f._t = setTimeout(simular, 250); });
  f.addEventListener('submit', e => e.preventDefault());
  box.querySelector('#mcgo').addEventListener('click', simular);
  window.addEventListener('resize', dibujar);
  simular();
})();
