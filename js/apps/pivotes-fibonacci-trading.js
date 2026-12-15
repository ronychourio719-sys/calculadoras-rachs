// App: Pivotes y retrocesos de Fibonacci (Calculadoras RACHS)
(() => {
  const box = document.querySelector('[data-app="pivotes-fibonacci-trading"]'); if (!box) return;
  const f = box.querySelector('#pvf'), cv = box.querySelector('#pvcv'), KEY = 'rachs-app-pivotes';
  const $ = s => box.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const NOMBRES = {clasico: 'clásicos', fibo: 'Fibonacci', camarilla: 'Camarilla', woodie: 'Woodie'};
  const COL = {r: '#ff8a80', s: '#4fd08c', p: '#e3b24f', f: '#c9ccd1', e: '#8fb8ff', n: '#7a7f87'};
  let modo = 'piv', ultimo = null, dec = 2;
  const fmt = x => Number.isFinite(x) ? x.toLocaleString('es-CL', {minimumFractionDigits: dec, maximumFractionDigits: dec}) : '—';
  const decs = s => { const m = String(s).match(/[.,](\d+)$/); return m ? m[1].length : 0; };

  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s) { for (const k in s) if (f.elements[k]) f.elements[k].value = s[k]; if (s._modo === 'fib') modo = 'fib'; } } catch (e) {}

  function ponerModo(m) {
    modo = m;
    box.querySelectorAll('.pv-modo').forEach(b => { const on = b.dataset.modo === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    box.querySelectorAll('.pv-piv').forEach(el => el.hidden = m !== 'piv');
    box.querySelectorAll('.pv-fib').forEach(el => el.hidden = m !== 'fib');
    $('.appleg').innerHTML = m === 'piv'
      ? '<span><i style="background:#ff8a80"></i>resistencias</span><span><i style="background:#e3b24f"></i>pivote</span><span><i style="background:#4fd08c"></i>soportes</span><span><i style="background:#8fb8ff"></i>precio actual</span>'
      : '<span><i style="background:#e3b24f"></i>zona 38,2 % a 61,8 %</span><span><i style="background:#c9ccd1"></i>otros retrocesos</span><span><i style="background:#7a7f87"></i>A y B</span><span><i style="background:#8fb8ff"></i>extensiones y precio</span>';
  }

  function calcular() {
    const v = {}; for (const el of f.elements) if (el.name) v[el.name] = el.tagName === 'SELECT' ? el.value : (el.value.trim() === '' ? NaN : parseFloat(el.value));
    try { const s = {_modo: modo}; for (const el of f.elements) if (el.name) s[el.name] = el.value; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    const usados = modo === 'piv' ? ['h', 'l', 'c'] : ['a', 'b'];
    dec = Math.min(5, Math.max(2, ...usados.concat('p').map(k => decs(f.elements[k].value))));
    const px = v.p > 0 ? v.p : NaN;
    if (modo === 'piv') {
      const {h: H, l: L, c: Cc} = v;
      if (!(H > 0 && L > 0 && Cc > 0)) return pintar({error: 'Escribe el máximo, el mínimo y el cierre del día anterior (números mayores que 0).'});
      if (!(H > L)) return pintar({error: 'El máximo debe ser mayor que el mínimo. Revisa si los escribiste al revés.'});
      if (Cc > H || Cc < L) return pintar({error: 'El cierre tiene que estar entre el mínimo y el máximo del día.'});
      const R = H - L; let P, lv;
      if (v.m === 'camarilla') {
        P = (H + L + Cc) / 3; const k = R * 1.1;
        lv = [['R4', Cc + k / 2, 'r'], ['R3', Cc + k / 4, 'r'], ['R2', Cc + k / 6, 'r'], ['R1', Cc + k / 12, 'r'], ['P', P, 'p'],
              ['S1', Cc - k / 12, 's'], ['S2', Cc - k / 6, 's'], ['S3', Cc - k / 4, 's'], ['S4', Cc - k / 2, 's']];
      } else if (v.m === 'fibo') {
        P = (H + L + Cc) / 3;
        lv = [['R3', P + R, 'r'], ['R2', P + .618 * R, 'r'], ['R1', P + .382 * R, 'r'], ['P', P, 'p'], ['S1', P - .382 * R, 's'], ['S2', P - .618 * R, 's'], ['S3', P - R, 's']];
      } else {
        P = v.m === 'woodie' ? (H + L + 2 * Cc) / 4 : (H + L + Cc) / 3;
        lv = [['R3', H + 2 * (P - L), 'r'], ['R2', P + R, 'r'], ['R1', 2 * P - L, 'r'], ['P', P, 'p'], ['S1', 2 * P - H, 's'], ['S2', P - R, 's'], ['S3', L - 2 * (H - P), 's']];
      }
      lv.sort((a, b) => b[1] - a[1]);
      let sub = 'pivote central (' + NOMBRES[v.m] + ')';
      if (px) { const arriba = lv.filter(x => x[1] > px).pop(), abajo = lv.find(x => x[1] <= px);
        sub = arriba && abajo ? 'pivote · el precio está entre ' + abajo[0] + ' y ' + arriba[0] : arriba ? 'pivote · el precio está bajo todos los niveles' : 'pivote · el precio está sobre todos los niveles'; }
      return pintar({lv, px, big: fmt(P), sub, titulo: 'Pivotes ' + NOMBRES[v.m] + ' (máx ' + fmt(H) + ', mín ' + fmt(L) + ', cierre ' + fmt(Cc) + ')', vela: [H, L, Cc],
        msg: [P > Cc ? 'El cierre quedó bajo el pivote: muchos traders leen eso como un comienzo de día más débil. Son zonas para planificar, no señales seguras.' : 'El cierre quedó sobre el pivote: muchos traders leen eso como un comienzo de día más firme. Son zonas para planificar, no señales seguras.', '']});
    }
    const {a: A, b: B} = v;
    if (!(A > 0 && B > 0)) return pintar({error: 'Escribe el precio donde empezó el movimiento (A) y donde terminó (B).'});
    if (A === B) return pintar({error: 'A y B no pueden ser iguales: tiene que haber un movimiento para medir.'});
    const d = B - A, sube = d > 0;
    const lv = [['0 % (B)', B, 'n'], ['23,6 %', B - d * .236, 'f'], ['38,2 %', B - d * .382, 'p'], ['50 %', B - d * .5, 'p'], ['61,8 %', B - d * .618, 'p'], ['78,6 %', B - d * .786, 'f'], ['100 % (A)', A, 'n']];
    if (v.x !== 'no') lv.push(['127,2 %', A + d * 1.272, 'e'], ['161,8 %', A + d * 1.618, 'e']);
    lv.sort((a, b) => b[1] - a[1]);
    const z1 = B - d * .382, z2 = B - d * .618;
    let sub = 'zona clave del retroceso (38,2 % a 61,8 %)', msg;
    if (px) {
      const r = (B - px) / d;
      sub = r < 0 ? 'el precio ya pasó B: va ' + fmt(Math.abs(px - B)) + ' más allá' : r > 1 ? 'el precio pasó A: el movimiento quedó anulado' : 'el precio ha retrocedido ' + (r * 100).toLocaleString('es-CL', {maximumFractionDigits: 1}) + ' % del movimiento';
    }
    msg = sube ? 'Movimiento al alza (de ' + fmt(A) + ' a ' + fmt(B) + '): los retrocesos muestran hasta dónde podría corregir el precio antes de seguir subiendo. Si cierra bajo A, el movimiento se anuló. No son señales seguras.'
      : 'Movimiento a la baja (de ' + fmt(A) + ' a ' + fmt(B) + '): los retrocesos muestran hasta dónde podría rebotar el precio antes de seguir bajando. Si cierra sobre A, el movimiento se anuló. No son señales seguras.';
    return pintar({lv, px, big: fmt(Math.max(z1, z2)) + ' – ' + fmt(Math.min(z1, z2)), sub, swing: [A, B],
      titulo: 'Fibonacci de ' + fmt(A) + ' (A) a ' + fmt(B) + ' (B)', msg: [msg, '']});
  }

  function pintar(R) {
    ultimo = R;
    const m = $('#pvmsg');
    if (R.error) { $('#pvbig').textContent = '—'; $('#pvsub').textContent = ''; $('#pvlista').innerHTML = ''; m.className = 'msg bad'; m.textContent = R.error; dibujar(); box.dataset.ok = '1'; return; }
    $('#pvbig').textContent = R.big; $('#pvsub').textContent = R.sub;
    const filas = R.lv.map(x => ({t: x[0], y: x[1], k: x[2]}));
    if (R.px) { const i = filas.findIndex(x => x.y <= R.px); filas.splice(i < 0 ? filas.length : i, 0, {t: '▶ Precio actual', y: R.px, k: 'yo'}); }
    $('#pvlista').innerHTML = filas.map(x => {
      const dist = R.px && x.k !== 'yo' ? '<em>' + (x.y >= R.px ? '+' : '−') + fmt(Math.abs(x.y - R.px)) + '</em>' : '<em></em>';
      return '<div class="pv-n ' + x.k + '"><span><i style="background:' + (COL[x.k] || '#8fb8ff') + '"></i>' + esc(x.t) + '</span><b>' + esc(fmt(x.y)) + '</b>' + dist + '</div>';
    }).join('');
    m.className = 'msg ' + R.msg[1]; m.textContent = R.msg[0];
    dibujar(); box.dataset.ok = '1';
  }

  function dibujar() {
    const R = ultimo, dpr = window.devicePixelRatio || 1, w = cv.clientWidth || 300;
    const h = R && !R.error ? Math.max(240, Math.min(420, R.lv.length * 38)) : 120;
    cv.width = w * dpr; cv.height = h * dpr; cv.style.height = h + 'px';
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    if (!R || R.error) return;
    const ys = R.lv.map(l => l[1]).concat(R.px ? [R.px] : []), mn = Math.min(...ys), mx = Math.max(...ys), pad = 16;
    const Y = p => pad + (mx - p) / ((mx - mn) || 1) * (h - pad * 2);
    x.font = '600 12px Geist, system-ui, sans-serif'; x.textBaseline = 'middle';
    const izq = 12 + Math.max(...R.lv.map(l => x.measureText(l[0].replace(/ \(.\)/, '')).width)), der = w - 12 - Math.max(...R.lv.map(l => x.measureText(fmt(l[1])).width));
    // etiquetas sin chocar
    const et = R.lv.map(l => ({l, y: Y(l[1])})).sort((a, b) => a.y - b.y);
    for (let i = 1; i < et.length; i++) if (et[i].y - et[i - 1].y < 14) et[i].y = et[i - 1].y + 14;
    for (const e of et) {
      const c = COL[e.l[2]], yy = Y(e.l[1]);
      x.strokeStyle = c; x.lineWidth = e.l[2] === 'p' ? 2 : 1.2; x.globalAlpha = .9;
      x.beginPath(); x.moveTo(izq, yy); x.lineTo(der, yy); x.stroke(); x.globalAlpha = 1;
      x.fillStyle = c; x.textAlign = 'right'; x.fillText(e.l[0].replace(/ \(.\)/, ''), izq - 6, e.y);
      x.textAlign = 'left'; x.fillText(fmt(e.l[1]), der + 6, e.y);
    }
    if (R.vela) { const [H, L, Cc] = R.vela, cx = izq + 22; x.strokeStyle = '#a3a7ad'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(cx, Y(H)); x.lineTo(cx, Y(L)); x.stroke(); x.beginPath(); x.moveTo(cx, Y(Cc)); x.lineTo(cx + 10, Y(Cc)); x.stroke(); }
    if (R.swing) { const [A, B] = R.swing, xa = izq + (der - izq) * .1, xb = izq + (der - izq) * .45;
      x.strokeStyle = '#e3b24f'; x.lineWidth = 3; x.beginPath(); x.moveTo(xa, Y(A)); x.lineTo(xb, Y(B)); x.stroke();
      x.fillStyle = '#f3f3f3'; x.textAlign = 'center'; x.fillText('A', xa, Y(A) + (B > A ? 10 : -10)); x.fillText('B', xb, Y(B) + (B > A ? -10 : 10)); }
    if (R.px) { const yy = Y(R.px); x.setLineDash([6, 5]); x.strokeStyle = '#8fb8ff'; x.lineWidth = 2; x.beginPath(); x.moveTo(izq, yy); x.lineTo(der, yy); x.stroke(); x.setLineDash([]); }
  }

  box.querySelectorAll('.pv-modo').forEach(b => b.addEventListener('click', () => { ponerModo(b.dataset.modo); calcular(); }));
  f.addEventListener('input', calcular); f.addEventListener('change', calcular);
  f.addEventListener('submit', e => e.preventDefault());
  $('#pvreset').addEventListener('click', () => { f.reset(); try { localStorage.removeItem(KEY); } catch (e) {} ponerModo('piv'); calcular(); });
  const cp = $('#pvcopy');
  cp.addEventListener('click', async () => {
    const R = ultimo; if (!R || R.error) { cp.textContent = 'Primero completa los datos'; setTimeout(() => cp.textContent = '📋 Copiar niveles', 1800); return; }
    const txt = R.titulo + '\n' + R.lv.map(l => l[0] + ': ' + fmt(l[1])).join('\n') + (R.px ? '\nPrecio actual: ' + fmt(R.px) : '') + '\nCalculadoras RACHS';
    try { await navigator.clipboard.writeText(txt); cp.textContent = '✅ Copiado'; } catch (e) { cp.textContent = 'No se pudo copiar'; }
    setTimeout(() => cp.textContent = '📋 Copiar niveles', 1800);
  });
  window.addEventListener('resize', dibujar);
  ponerModo(modo); calcular();
})();
