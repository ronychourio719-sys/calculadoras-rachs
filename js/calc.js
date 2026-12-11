{
const loc = 'es-CL';
const n = (x, d = 2) => Number.isFinite(x) ? x.toLocaleString(loc, {maximumFractionDigits: d}) : '—';
const usd = x => Number.isFinite(x) ? x.toLocaleString(loc, {style: 'currency', currency: 'USD', maximumFractionDigits: 2}) : '—';
const clp = x => Number.isFinite(x) ? '$' + Math.round(x).toLocaleString(loc) : '—';
const pct = (x, d = 1) => Number.isFinite(x) ? n(x * 100, d) + ' %' : '—';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// Impuesto único de segunda categoría (tabla mensual en UTM)
const TRAMOS = [[13.5, 0, 0], [30, .04, .54], [50, .08, 1.74], [70, .135, 4.49], [90, .23, 11.14], [120, .304, 17.80], [310, .35, 23.32], [Infinity, .40, 38.82]];

const C = {
  posicion(v) {
    const riesgo = v.cap * v.rp / 100, pts = Math.abs(v.ent - v.stp), porC = pts * v.vpt;
    if (!(pts > 0)) return {big: ['—', 'contratos'], msg: ['Pon un stop distinto al precio de entrada.', 'bad']};
    const c = Math.floor(riesgo / porC);
    const real = c * porC;
    const out = {big: [n(c, 0), c === 1 ? 'contrato' : 'contratos'], rows: [
      ['Riesgo máximo permitido', usd(riesgo)], ['Distancia al stop', n(pts) + ' puntos'],
      ['Riesgo por contrato', usd(porC)], ['Riesgo real', usd(real) + ' (' + pct(real / v.cap, 2) + ')']]};
    if (c < 1) out.msg = ['Con este stop, 1 contrato arriesga ' + usd(porC) + ' (' + pct(porC / v.cap, 2) + ' de la cuenta). Acerca el stop o no tomes la operación.', 'bad'];
    return out;
  },
  forex(v) {
    const riesgo = v.cap * v.rp / 100;
    if (!(v.pips > 0 && v.pipv > 0)) return {big: ['—', 'lotes'], msg: ['Completa el stop en pips y el valor del pip.', 'bad']};
    const lotes = Math.floor(riesgo / (v.pips * v.pipv) * 100) / 100;
    const real = lotes * v.pips * v.pipv;
    const out = {big: [n(lotes, 2), 'lotes'], rows: [
      ['Riesgo máximo permitido', usd(riesgo)], ['Equivale a', n(lotes * 10, 1) + ' minilotes · ' + n(lotes * 100, 0) + ' microlotes'],
      ['Valor del pip con ese lotaje', usd(lotes * v.pipv)], ['Riesgo real', usd(real)]]};
    if (lotes < .01) out.msg = ['El riesgo es menor que 0,01 lotes. Aumenta el capital o reduce el stop.', 'bad'];
    return out;
  },
  rr(v) {
    const s = v.dir === 'venta' ? -1 : 1;
    const risk = (v.ent - v.stp) * s, gain = (v.tp - v.ent) * s;
    if (!(risk > 0)) return {big: ['—', ''], msg: [v.dir === 'venta' ? 'En una venta el stop va por ENCIMA de la entrada.' : 'En una compra el stop va por DEBAJO de la entrada.', 'bad']};
    if (!(gain > 0)) return {big: ['—', ''], msg: [v.dir === 'venta' ? 'En una venta el objetivo va por DEBAJO de la entrada.' : 'En una compra el objetivo va por ENCIMA de la entrada.', 'bad']};
    const rr = gain / risk, be = 1 / (1 + rr);
    return {big: ['1 : ' + n(rr), 'riesgo : beneficio'], rows: [
      ['Riesgo', n(risk) + ' pts · ' + usd(risk * v.vpt)], ['Ganancia', n(gain) + ' pts · ' + usd(gain * v.vpt)],
      ['Gana ' + n(rr) + 'R si llega al objetivo', ''], ['Acierto mínimo para no perder', pct(be)]].filter(r => r[1] !== ''),
      msg: [rr >= 2 ? 'Buena relación: con acertar ' + pct(be, 0) + ' de las veces ya no pierdes.' : rr >= 1 ? 'Relación aceptable. Necesitas acertar más de ' + pct(be, 0) + ' de las veces.' : 'Ojo: arriesgas más de lo que puedes ganar. Necesitas acertar más de ' + pct(be, 0) + '.', rr >= 1 ? 'good' : 'bad']};
  },
  expect(v) {
    const p = v.wr / 100, e = p * v.rr - (1 - p);
    const be = 1 / (1 + v.rr);
    return {big: [(e >= 0 ? '+' : '') + n(e) + 'R', 'por operación'], rows: [
      ['En dinero por operación', usd(e * v.risk)], ['En ' + n(v.ops, 0) + ' operaciones', (e >= 0 ? '+' : '') + n(e * v.ops, 1) + 'R · ' + usd(e * v.ops * v.risk)],
      ['Acierto mínimo con ' + n(v.rr) + 'R', pct(be)]],
      msg: e > 0 ? ['Expectativa positiva: a la larga el sistema gana, si la estadística es real.', 'good'] : ['Expectativa negativa o nula: a la larga este sistema pierde dinero.', 'bad']};
  },
  drawdown(v) {
    const d = v.dd / 100;
    if (!(d >= 0 && d < 1)) return {big: ['—', ''], msg: ['La pérdida debe estar entre 0 y 99 %.', 'bad']};
    const need = 1 / (1 - d) - 1;
    const list = [10, 20, 30, 40, 50, 60].map(x => [x, 1 / (1 - x / 100) - 1]);
    const max = list[list.length - 1][1];
    return {big: [pct(need), 'de ganancia para recuperarte'], rows: [
      ['Capital antes', usd(v.cap)], ['Capital después de perder ' + n(v.dd, 1) + ' %', usd(v.cap * (1 - d))], ['Debes ganar', usd(v.cap * d)]],
      bars: list.map(([x, y]) => ['Pierdes ' + x + ' %', y / max, 'necesitas ' + pct(y, 0)])};
  },
  interes(v) {
    const f = v.mon === 'USD' ? usd : clp;
    const r = v.tasa / 100 / 12, m = Math.round(v.anos * 12);
    const fin = k => r === 0 ? v.ini + v.ap * k : v.ini * (1 + r) ** k + v.ap * ((1 + r) ** k - 1) / r;
    const total = fin(m), apor = v.ini + v.ap * m;
    const yrs = Math.max(1, Math.round(v.anos)), step = Math.ceil(yrs / 8);
    const pts = []; for (let y = step; y <= yrs; y += step) pts.push(y); if (pts[pts.length - 1] !== yrs) pts.push(yrs);
    return {big: [f(total), 'en ' + n(v.anos, 1) + ' años'], rows: [
      ['Total aportado', f(apor)], ['Intereses ganados', f(total - apor)], ['Tus aportes se multiplicaron', n(total / apor) + ' veces']],
      bars: pts.map(y => ['Año ' + y, fin(y * 12) / total, f(fin(y * 12))])};
  },
  iva(v) {
    const t = v.tasa / 100;
    const neto = v.modo === 'sacar' ? v.monto / (1 + t) : v.monto;
    const iva = neto * t;
    return {big: [clp(v.modo === 'sacar' ? neto : neto + iva), v.modo === 'sacar' ? 'valor neto (sin IVA)' : 'total con IVA'], rows: [
      ['Neto', clp(neto)], ['IVA (' + n(v.tasa, 1) + ' %)', clp(iva)], ['Total', clp(neto + iva)]]};
  },
  uf(v) {
    if (v.modo === 'pesos') return {big: [n(v.cant / v.uf, 2) + ' UF', ''], rows: [['Pesos', clp(v.cant)], ['Valor UF usado', clp(v.uf)]]};
    return {big: [clp(v.cant * v.uf), ''], rows: [['UF', n(v.cant, 2)], ['Valor UF usado', '$' + n(v.uf, 2)]]};
  },
  credito(v) {
    const i = v.tasa / 100, k = Math.round(v.meses);
    if (!(k > 0)) return {big: ['—', ''], msg: ['Pon un plazo en meses.', 'bad']};
    const c = i === 0 ? v.monto / k : v.monto * i / (1 - (1 + i) ** -k);
    return {big: [clp(c), 'cuota mensual'], rows: [
      ['Total a pagar', clp(c * k)], ['Intereses', clp(c * k - v.monto)], ['Tasa anual equivalente', pct((1 + i) ** 12 - 1)]],
      msg: ['No incluye seguros, impuesto de timbres ni gastos: la cuota real del banco puede ser mayor. Compara siempre la CAE.', '']};
  },
  sueldo(v) {
    const tope = v.tope * v.uf, topeC = v.topec * v.uf;
    const imp = Math.min(v.bruto, tope);
    const afp = imp * (10 + v.afp) / 100, salud = imp * .07, ces = Math.min(v.bruto, topeC) * v.ces / 100;
    const base = v.bruto - afp - salud - ces, bu = base / v.utm;
    const t = TRAMOS.find(x => bu <= x[0]);
    const imu = Math.max(0, (bu * t[1] - t[2]) * v.utm);
    const liq = v.bruto - afp - salud - ces - imu;
    return {big: [clp(liq), 'sueldo líquido aprox.'], rows: [
      ['AFP (10 % + ' + n(v.afp, 2) + ' %)', '−' + clp(afp)], ['Salud (7 %)', '−' + clp(salud)],
      ['Seguro de cesantía', ces ? '−' + clp(ces) : '$0'], ['Impuesto único', imu ? '−' + clp(imu) : '$0 (exento)']],
      msg: ['Cálculo aproximado para un sueldo imponible. No incluye bonos no imponibles, horas extra, APV ni plan de Isapre sobre el 7 %.', '']};
  }
};

const form = document.querySelector('form[data-calc]');
if (form) {
  const id = form.dataset.calc, key = 'rachs-' + id, out = document.getElementById('out');
  const read = () => { const v = {}; for (const el of form.elements) if (el.name) v[el.name] = el.type === 'number' ? parseFloat(el.value) : (isNaN(el.value) || el.value === '' ? el.value : parseFloat(el.value)); return v; };
  const draw = () => {
    const v = read(), r = C[id](v);
    let h = '<div class="big"><strong>' + esc(r.big[0]) + '</strong><span>' + esc(r.big[1]) + '</span></div>';
    if (r.rows) h += '<div class="rows">' + r.rows.map(x => '<div><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b></div>').join('') + '</div>';
    if (r.bars) h += '<div class="bars">' + r.bars.map(b => '<div class="bar"><span>' + esc(b[0]) + '</span><i style="width:' + Math.max(2, Math.min(100, b[1] * 100)).toFixed(1) + '%"></i><em>' + esc(b[2]) + '</em></div>').join('') + '</div>';
    if (r.msg && r.msg[0]) h += '<p class="msg ' + r.msg[1] + '">' + esc(r.msg[0]) + '</p>';
    out.innerHTML = h;
    try { const s = {}; for (const el of form.elements) if (el.name) s[el.name] = el.value; localStorage.setItem(key, JSON.stringify(s)); } catch (e) {}
  };
  try { const s = JSON.parse(localStorage.getItem(key) || 'null'); if (s) for (const k in s) if (form.elements[k]) form.elements[k].value = s[k]; } catch (e) {}
  form.addEventListener('input', draw);
  form.addEventListener('submit', e => e.preventDefault());
  const reset = document.getElementById('reset');
  if (reset) reset.addEventListener('click', () => { form.reset(); try { localStorage.removeItem(key); } catch (e) {} draw(); });
  const copy = document.getElementById('copy');
  if (copy) copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(document.querySelector('h1').textContent + '\n' + out.innerText); copy.textContent = 'Copiado'; }
    catch (e) { copy.textContent = 'No se pudo copiar'; }
    setTimeout(() => { copy.textContent = 'Copiar resultado'; }, 1800);
  });
  draw();
}
}
