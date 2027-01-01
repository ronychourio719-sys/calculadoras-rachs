{
const loc = 'es-CL';
const n = (x, d = 2) => Number.isFinite(x) ? x.toLocaleString(loc, {maximumFractionDigits: d}) : '—';
const usd = x => Number.isFinite(x) ? x.toLocaleString(loc, {style: 'currency', currency: 'USD', maximumFractionDigits: 2}) : '—';
const clp = x => Number.isFinite(x) ? '$' + Math.round(x).toLocaleString(loc) : '—';
const pct = (x, d = 1) => Number.isFinite(x) ? n(x * 100, d) + ' %' : '—';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// Impuesto único de segunda categoría (tabla mensual en UTM)
const TRAMOS = [[13.5, 0, 0], [30, .04, .54], [50, .08, 1.74], [70, .135, 4.49], [90, .23, 11.14], [120, .304, 17.80], [310, .35, 23.32], [Infinity, .40, 38.82]];

// Fechas como número de día (UTC, para que el cambio de hora no mueva nada)
const DIA = 864e5;
const leeFecha = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m && +m[1] >= 1900 && +m[1] <= 2200 ? Date.UTC(+m[1], m[2] - 1, +m[3]) / DIA : NaN; };
const fechaLarga = d => new Date(d * DIA).toLocaleDateString(loc, {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}).replace(',', '');
const cuenta = (x, uno = 'día', mas = 'días') => n(x, 0) + ' ' + (x === 1 ? uno : mas);
// Suma k meses; si el mes no tiene ese día, usa el último
const masMeses = (d, k) => { const f = new Date(d * DIA), y = f.getUTCFullYear(), m = f.getUTCMonth() + k; return Date.UTC(y, m, Math.min(f.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate())) / DIA; };
const mesesEntre = (a, b) => { let k = Math.max(0, Math.floor((b - a) / 31)); while (masMeses(a, k + 1) <= b) k++; return k; };
const enPartes = (a, b) => { const k = mesesEntre(a, b), p = [[Math.floor(k / 12), 'año', 'años'], [k % 12, 'mes', 'meses'], [b - masMeses(a, k), 'día', 'días']].filter(x => x[0]).map(x => cuenta(...x)); return p.length > 1 ? p.slice(0, -1).join(', ') + ' y ' + p[p.length - 1] : p[0] || '0 días'; };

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
  },
  finiquito(v) {
    const rem = Math.min(v.sueldo, v.tope * v.uf);
    const anos = Math.floor(v.anos) + (v.meses >= 6 ? 1 : 0);
    const nec = v.causal !== 'renuncia';
    const anosInd = nec && v.anos >= 1 ? Math.min(anos, 11) : 0;
    const ind = anosInd * rem, aviso = v.causal === 'sin' ? rem : 0, vac = v.sueldo / 30 * v.vac;
    const total = ind + aviso + vac;
    return {big: [clp(total), 'finiquito estimado'], rows: [
      ['Indemnización por años (' + anosInd + (anosInd === 1 ? ' año' : ' años') + ')', clp(ind)],
      ['Aviso previo (mes de aviso)', clp(aviso)], ['Vacaciones pendientes (' + n(v.vac, 1) + ' días)', clp(vac)],
      ['Remuneración usada (con tope ' + n(v.tope, 0) + ' UF)', clp(rem)]],
      msg: [v.causal === 'renuncia' ? 'Si renuncias no hay indemnización por años ni aviso previo: solo se pagan las vacaciones pendientes y lo que se te deba del mes.' : (v.anos < 1 ? 'Con menos de 1 año trabajado no corresponde indemnización por años de servicio.' : 'Estimación según el Código del Trabajo. No incluye sueldo del mes, horas extra ni otros pagos pendientes.'), v.causal === 'renuncia' || v.anos < 1 ? 'bad' : '']};
  },
  vacaciones(v) {
    const acum = v.meses * 1.25, pend = Math.max(0, acum - v.tomados);
    const corr = pend * 7 / 5, valor = v.sueldo / 30 * corr;
    return {big: [n(pend, 2), 'días hábiles pendientes'], rows: [
      ['Días hábiles ganados (1,25 por mes)', n(acum, 2)], ['Días hábiles ya tomados', n(v.tomados, 2)],
      ['Equivalen aprox. a días corridos', n(corr, 2)], ['Valor aproximado si se pagan', clp(valor)]],
      msg: ['La ley da 15 días hábiles por año. Al pagarlas en un finiquito se suman sábados, domingos y festivos que caen en el período, por eso se convierten a días corridos.', '']};
  },
  gratificacion(v) {
    const g = v.sueldo * .25, tope = 4.75 * v.imm / 12, men = Math.min(g, tope);
    return {big: [clp(men), 'gratificación mensual'], rows: [
      ['25 % de tu sueldo', clp(g)], ['Tope mensual (4,75 ingresos mínimos ÷ 12)', clp(tope)],
      ['Gratificación en el año', clp(men * 12)], ['Sueldo + gratificación al mes', clp(v.sueldo + men)]],
      msg: [g > tope ? 'Tu 25 % supera el tope: recibes el tope mensual.' : 'Tu 25 % está bajo el tope: recibes el 25 % completo.', '']};
  },
  pyl(v) {
    const s = v.dir === 'venta' ? -1 : 1, pts = (v.sal - v.ent) * s;
    const bruto = pts * v.vpt * v.cts, com = v.com * v.cts, neto = bruto - com;
    return {big: [(neto >= 0 ? '+' : '') + usd(neto), neto >= 0 ? 'ganancia neta' : 'pérdida neta'], rows: [
      ['Movimiento a tu favor', n(pts) + ' puntos'], ['Resultado bruto', usd(bruto)],
      ['Comisiones (' + n(v.cts, 0) + ' × ' + usd(v.com) + ')', '−' + usd(com)], ['Valor de 1 punto con ' + n(v.cts, 0) + (v.cts === 1 ? ' contrato' : ' contratos'), usd(v.vpt * v.cts)]],
      msg: neto >= 0 ? ['Operación ganadora.', 'good'] : ['Operación perdedora.', 'bad']};
  },
  racha(v) {
    const q = 1 - v.wr / 100, N = Math.round(v.ops);
    if (!(q > 0 && q < 1 && N > 0 && N <= 20000)) return {big: ['—', ''], msg: ['El acierto debe estar entre 1 y 99 % y las operaciones entre 1 y 20.000.', 'bad']};
    const prob = k => { let st = new Array(k).fill(0); st[0] = 1;
      for (let i = 0; i < N; i++) { const nx = new Array(k).fill(0); let w = 0;
        for (let j = 0; j < k; j++) { w += st[j] * (1 - q); if (j + 1 < k) nx[j + 1] += st[j] * q; }
        nx[0] = w; st = nx; }
      return 1 - st.reduce((a, b) => a + b, 0); };
    let esp = 0; for (let k = 1; k <= 60; k++) esp += prob(k);
    const r = Math.round(esp), dd = 1 - (1 - v.rp / 100) ** r;
    const ks = []; for (let k = Math.max(2, r - 3); k <= r + 4; k++) ks.push(k);
    return {big: [n(esp, 1), 'pérdidas seguidas (racha esperada)'], rows: [
      ['Probabilidad de perder en cada operación', pct(q)], ['Si arriesgas ' + n(v.rp, 2) + ' % por operación, esa racha te quita', pct(dd)],
      ['Probabilidad de una racha de ' + (r + 3) + ' o más', pct(prob(r + 3))]],
      bars: ks.map(k => [k + ' o más seguidas', prob(k), pct(prob(k), 0)]),
      msg: ['Las rachas de pérdidas son normales incluso en sistemas ganadores. Prepárate para la racha esperada sin cambiar de sistema ni subir el riesgo.', '']};
  },
  porcentaje(v) {
    if (v.modo === 'que') { if (!v.b) return {big: ['—', ''], msg: ['El valor Y no puede ser 0.', 'bad']};
      return {big: [pct(v.a / v.b, 2), n(v.a) + ' es ese % de ' + n(v.b)], rows: [['X', n(v.a)], ['Y', n(v.b)]]}; }
    if (v.modo === 'var') { if (!v.a) return {big: ['—', ''], msg: ['El valor inicial (X) no puede ser 0.', 'bad']};
      const d = (v.b - v.a) / Math.abs(v.a);
      return {big: [(d >= 0 ? '+' : '') + pct(d, 2), d >= 0 ? 'de aumento' : 'de disminución'], rows: [['Valor inicial (X)', n(v.a)], ['Valor final (Y)', n(v.b)], ['Diferencia', n(v.b - v.a)]]}; }
    const r = v.a / 100 * v.b;
    return {big: [n(r), n(v.a) + ' % de ' + n(v.b)], rows: [['Y + ese %', n(v.b + r)], ['Y − ese % (descuento)', n(v.b - r)]]};
  },
  apv(v) {
    if (!(v.bruto > 0 && v.utm > 0 && v.uf > 0)) return {big: ['—', ''], msg: ['Completa el sueldo bruto, la UTM y la UF.', 'bad']};
    if (!(v.aporte > 0)) return {big: ['—', ''], msg: ['Escribe cuánto quieres ahorrar en APV cada mes.', 'bad']};
    const imp = Math.min(v.bruto, v.tope * v.uf);
    const base = v.bruto - imp * (10 + v.afp) / 100 - imp * .07 - imp * .006;
    const impuesto = b => { const bu = Math.max(0, b) / v.utm, t = TRAMOS.find(x => bu <= x[0]); return Math.max(0, (bu * t[1] - t[2]) * v.utm); };
    const t0 = impuesto(base), tasa = TRAMOS.find(x => base / v.utm <= x[0])[1];
    const rebaja = Math.min(v.aporte, 50 * v.uf), ahorroB = (t0 - impuesto(base - rebaja)) * 12;
    const anual = v.aporte * 12, topeA = 6 * v.utm, bonoA = Math.min(anual * .15, topeA);
    const gana = bonoA >= ahorroB ? 'A' : 'B', mejor = Math.max(bonoA, ahorroB);
    return {big: ['Régimen ' + gana, 'te conviene más: ' + clp(mejor) + ' al año'], rows: [
      ['Tu aporte en el año', clp(anual)],
      ['Régimen A: bonificación del Estado (15 %, tope 6 UTM)', clp(bonoA)],
      ['Régimen B: menos impuesto en el año', clp(ahorroB)],
      ['Tu tramo de impuesto único hoy', tasa ? pct(tasa, 1) : 'Exento (0 %)'],
      ['Impuesto único mensual sin APV', clp(t0)]],
      bars: [['Régimen A', bonoA / (mejor || 1), clp(bonoA)], ['Régimen B', ahorroB / (mejor || 1), clp(ahorroB)]],
      msg: [!tasa ? 'Estás exento del impuesto único: el régimen B no te rebaja nada y el A te da el 15 % igual.'
        : anual * .15 > topeA ? 'Tu aporte supera el tope de bonificación del régimen A (6 UTM al año): sobre ese monto el 15 % ya no crece.'
        : 'Estimación con los valores de este mes. Revisa la UTM y el tope en el SII y la Superintendencia de Pensiones.', !tasa ? 'good' : '']};
  },
  horasextra(v) {
    if (!(v.sueldo > 0 && v.jornada > 0)) return {big: ['—', ''], msg: ['Escribe tu sueldo base mensual y tu jornada semanal en horas.', 'bad']};
    if (v.jornada > 45) return {big: ['—', ''], msg: ['La jornada ordinaria no puede pasar de 45 horas a la semana. Revisa el dato.', 'bad']};
    const h = Math.max(0, v.horas || 0), rec = Math.max(0, v.recargo || 0) / 100;
    const ord = v.sueldo * 7 / (30 * v.jornada), ext = ord * (1 + rec), total = ext * h;
    return {big: [clp(total), 'por ' + n(h, 1) + (h === 1 ? ' hora extra' : ' horas extra') + ' en el mes'], rows: [
      ['Valor de 1 hora normal', clp(ord)], ['Valor de 1 hora extra (+' + n(rec * 100, 0) + ' %)', clp(ext)],
      ['Factor para multiplicar el sueldo', n(7 / (30 * v.jornada) * (1 + rec), 7)], ['Sueldo base + horas extra', clp(v.sueldo + total)]],
      bars: h > 0 ? [['Sueldo base', v.sueldo / (v.sueldo + total), clp(v.sueldo)], ['Horas extra', total / (v.sueldo + total), clp(total)]] : undefined,
      msg: [h > 44 ? 'Ojo: la ley permite como máximo 2 horas extra por día (unas 44 en un mes normal) y deben pactarse por escrito. Revisa la cantidad.'
        : 'Estimación según el Código del Trabajo. Si tu sueldo base es menor que el ingreso mínimo, las horas extra se calculan sobre el ingreso mínimo.', h > 44 ? 'bad' : '']};
  },
  pip(v) {
    const I = {
      eurusd: {u: 'pip', tam: '0,0001', val: () => 10, fx: 1},
      jpy: {u: 'pip', tam: '0,01', val: p => 1000 / p, fx: 1, px: 'jpy'},
      usdq: {u: 'pip', tam: '0,0001', val: p => 10 / p, fx: 1, px: 'usd'},
      xau: {u: 'pip', tam: '0,10 US$ (1 lote = 100 onzas)', val: () => 10, fx: 1, oro: 1},
      indice: {u: 'punto', tam: '1 punto del índice', val: () => 1, fx: 1, ind: 1},
      gc: {u: 'punto', val: () => 100, tick: [0.1, 10]}, mgc: {u: 'punto', val: () => 10, tick: [0.1, 1]},
      es: {u: 'punto', val: () => 50, tick: [0.25, 12.5]}, mes: {u: 'punto', val: () => 5, tick: [0.25, 1.25]},
      nq: {u: 'punto', val: () => 20, tick: [0.25, 5]}, mnq: {u: 'punto', val: () => 2, tick: [0.25, 0.5]},
      cl: {u: 'punto', val: () => 1000, tick: [0.01, 10]}};
    const it = I[v.inst];
    if (!it) return {big: ['—', ''], msg: ['Elige un instrumento.', 'bad']};
    const fut = !it.fx, que = fut ? 'contratos' : 'lotes', u = it.u, us = u === 'pip' ? 'pips' : 'puntos';
    if (!(v.lotes > 0)) return {big: ['—', ''], msg: ['Escribe cuántos ' + que + ' operas (por ejemplo 0,1).', 'bad']};
    if (fut && v.lotes % 1) return {big: ['—', ''], msg: ['En futuros se operan contratos enteros: escribe 1, 2, 3…', 'bad']};
    if (it.px && !(v.precio > 0)) return {big: ['—', ''], msg: ['Para este par escribe el precio actual del dólar en esa moneda.', 'bad']};
    if (it.px === 'jpy' && v.precio < 20) return {big: ['—', ''], msg: ['El precio de USD/JPY suele estar sobre 100 (por ejemplo 150). Revisa el precio.', 'bad']};
    if (it.px === 'usd' && v.precio > 5) return {big: ['—', ''], msg: ['USD/CAD y USD/CHF cotizan cerca de 1 (por ejemplo 1,38 o 0,80). Revisa el precio.', 'bad']};
    const uno = it.val(v.precio), tot = uno * v.lotes, mov = Math.max(0, v.mov || 0);
    const rows = fut ? [['Valor de 1 punto por contrato', usd(uno)], ['Tick mínimo', n(it.tick[0]) + ' puntos = ' + usd(it.tick[1]) + ' por contrato']]
      : [['Tamaño de 1 ' + u, it.tam], ['Por lote estándar (1,00)', usd(uno)], ['Por minilote (0,10)', usd(uno / 10)], ['Por microlote (0,01)', usd(uno / 100)]];
    if (it.oro) rows.push(['Si el oro se mueve US$1 (10 pips)', usd(tot * 10)]);
    rows.push(['Si el precio se mueve ' + n(mov, 2) + ' ' + us, usd(tot * mov)]);
    return {big: [usd(tot), 'por ' + u + ' con ' + n(v.lotes, 2) + ' ' + (v.lotes === 1 ? que.slice(0, -1) : que)], rows,
      msg: it.ind ? ['Ojo: en los índices CFD el tamaño del contrato cambia según el bróker (1, 10 o más US$ por punto). Revísalo en las especificaciones de tu plataforma.', 'bad']
        : it.oro ? ['En el oro hay brókers que llaman «pip» a 0,01 en vez de 0,10. Revisa el tamaño del contrato en tu plataforma.', '']
        : fut ? ['Valores del contrato fijados por la bolsa (CME). La ganancia o pérdida real descuenta comisiones.', '']
        : it.px ? ['Como tu cuenta está en dólares, el valor del pip cambia un poco cuando cambia el precio del par.', '']
        : ['Cuentas en dólares. Si tu cuenta está en otra moneda, el valor se convierte al tipo de cambio del momento.', '']};
  },
  fondeo(v) {
    if (!(v.cuenta > 0)) return {big: ['—', ''], msg: ['Escribe el tamaño de la cuenta (por ejemplo 50000).', 'bad']};
    if (!(v.obj > 0)) return {big: ['—', ''], msg: ['Escribe el objetivo de ganancia en % que pide tu evaluación (por ejemplo 6).', 'bad']};
    if (!(v.dias >= 1)) return {big: ['—', ''], msg: ['Escribe en cuántos días de trading quieres llegar al objetivo (1 o más).', 'bad']};
    const dias = Math.floor(v.dias), act = Number.isFinite(v.actual) ? v.actual : 0;
    const meta = v.cuenta * v.obj / 100, falta = meta - act, avance = Math.max(0, Math.min(1, act / meta));
    const limite = v.limite > 0 ? v.cuenta * v.limite / 100 : NaN, riesgo = v.riesgo > 0 ? v.cuenta * v.riesgo / 100 : NaN;
    if (falta <= 0) return {big: [usd(0), 'te falta: ya llegaste al objetivo'], rows: [['Meta de ganancia', usd(meta)], ['Llevas', usd(act) + ' (' + pct(act / v.cuenta, 2) + ')']],
      bars: [['Avance', 1, pct(act / meta, 0)]], msg: ['¡Objetivo cumplido! Revisa si tu evaluación pide un mínimo de días operados y no arriesgues de más para «asegurar»: una mala operación todavía puede romper la regla de pérdida diaria o máxima.', 'good']};
    const diaria = falta / dias, rows = [['Meta de ganancia', usd(meta) + ' (' + n(v.obj, 2) + ' %)'], ['Te falta', usd(falta)],
      ['Ganancia diaria necesaria', pct(diaria / v.cuenta, 2) + ' de la cuenta']];
    if (riesgo > 0) rows.push(['En R por día (riesgo ' + usd(riesgo) + ')', n(diaria / riesgo, 2) + ' R']);
    if (limite > 0) rows.push(['Límite de pérdida diaria', usd(limite)]);
    const bars = [['Avance', avance, pct(act / meta, 0)]];
    if (limite > 0) bars.push(['Meta diaria vs. límite', Math.min(1, diaria / limite), pct(diaria / limite, 0)]);
    let msg = ['Cada empresa de fondeo tiene sus propias reglas (objetivo, pérdida diaria, pérdida máxima y días mínimos): revísalas en su página antes de operar.', ''];
    if ((limite > 0 && diaria > limite * .5) || (riesgo > 0 && diaria / riesgo > 1.5))
      msg = ['Exiges mucho por día: para lograrlo tendrías que arriesgar fuerte y te acercas al límite de pérdida diaria. Si tu evaluación no tiene plazo, dale más días; ir apurado es la forma más común de perder la cuenta.', 'bad'];
    return {big: [usd(diaria), 'por día durante ' + dias + (dias === 1 ? ' día' : ' días')], rows, bars, msg};
  },
  dolar(v) {
    if (!(v.dolar > 0)) return {big: ['—', ''], msg: ['Escribe el valor del dólar en pesos (por ejemplo 950).', 'bad']};
    if (!(v.cant > 0)) return {big: ['—', ''], msg: ['Escribe la cantidad que quieres convertir.', 'bad']};
    const com = Math.max(0, v.com || 0) / 100;
    if (com >= 1) return {big: ['—', ''], msg: ['La comisión o diferencia debe ser menor que 100 %.', 'bad']};
    const aPesos = v.modo !== 'pesos', bruto = aPesos ? v.cant * v.dolar : v.cant / v.dolar, neto = bruto * (1 - com);
    const fmt = aPesos ? clp : usd, real = aPesos ? neto / v.cant : v.cant / neto;
    const rows = [[aPesos ? 'Dólares que conviertes' : 'Pesos que conviertes', aPesos ? usd(v.cant) : clp(v.cant)],
      ['Valor del dólar usado', '$' + n(v.dolar, 2)]];
    if (com > 0) rows.push(['Comisión o diferencia (' + n(com * 100, 2) + ' %)', '−' + fmt(bruto - neto)], ['Sin comisión recibirías', fmt(bruto)], ['Tipo de cambio que te queda en la práctica', '$' + n(real, 2)]);
    const ref = aPesos ? [1, 10, 100, 1000] : [10000, 50000, 100000, 1000000];
    rows.push(...ref.map(x => [(aPesos ? usd(x) : clp(x)) + ' son', aPesos ? clp(x * v.dolar * (1 - com)) : usd(x / v.dolar * (1 - com))]));
    return {big: [fmt(neto), aPesos ? 'pesos chilenos' : 'dólares (US$)'], rows,
      msg: ['El dólar cambia todos los días y cada casa de cambio, banco o tarjeta usa su propio valor de compra y de venta. Revisa el dólar observado en el Banco Central de Chile y el valor real que te ofrecen antes de cambiar.', '']};
  },
  descuento(v) {
    if (!(v.precio > 0)) return {big: ['—', ''], msg: ['Escribe el precio (mayor que 0).', 'bad']};
    const d1 = (v.d1 || 0) / 100, d2 = (v.d2 || 0) / 100, cant = v.cant > 0 ? Math.floor(v.cant) : 1;
    if (d1 < 0 || d2 < 0 || d1 >= 1 || d2 >= 1) return {big: ['—', ''], msg: ['Cada descuento debe estar entre 0 y 99 %.', 'bad']};
    const f = (1 - d1) * (1 - d2), tot = 1 - f;
    if (v.modo === 'original') {
      const orig = v.precio / f;
      const rows = [['Pagaste o vas a pagar', clp(v.precio)], ['Descuento total equivalente', pct(tot, 2)], ['Te descontaron', clp(orig - v.precio)]];
      if (cant > 1) rows.push(['Precio normal de ' + cant + ' unidades', clp(orig * cant)], ['Ahorro en ' + cant + ' unidades', clp((orig - v.precio) * cant)]);
      return {big: [clp(orig), 'precio normal (antes del descuento)'], rows, bars: [['Pagas', f, pct(f, 1)], ['Descuento', tot, pct(tot, 1)]],
        msg: ['Si el precio normal que muestra la tienda es mayor que este, revisa: puede que el descuento anunciado no sea real o que tenga condiciones.', '']};
    }
    const p1 = v.precio * (1 - d1), fin = p1 * (1 - d2);
    const rows = [['Precio normal', clp(v.precio)], ['Con el primer descuento (' + n(d1 * 100, 2) + ' %)', clp(p1)]];
    if (d2 > 0) rows.push(['Descuento adicional (' + n(d2 * 100, 2) + ' % sobre ' + clp(p1) + ')', '−' + clp(p1 - fin)]);
    rows.push(['Ahorras', clp(v.precio - fin)], ['Descuento total equivalente', pct(tot, 2)]);
    if (cant > 1) rows.push(['Total por ' + cant + ' unidades', clp(fin * cant)], ['Ahorro total en ' + cant + ' unidades', clp((v.precio - fin) * cant)]);
    const msg = d1 > 0 && d2 > 0
      ? ['Ojo: un ' + n(d1 * 100, 2) + ' % más un ' + n(d2 * 100, 2) + ' % adicional no es un ' + n((d1 + d2) * 100, 2) + ' %. El segundo se aplica sobre el precio ya rebajado, así que el descuento total es ' + pct(tot, 2) + '.', '']
      : ['Antes de comprar, compara con el precio que tenía el producto unas semanas antes: así sabes si el descuento es real.', ''];
    return {big: [clp(fin), cant > 1 ? 'precio final por unidad' : 'precio final'], rows, bars: [['Pagas', f, pct(f, 1)], ['Ahorras', tot, pct(tot, 1)]], msg};
  },
  ahorro(v) {
    if (!(v.meta > 0)) return {big: ['—', ''], msg: ['Escribe cuánto dinero quieres juntar (la meta).', 'bad']};
    if (!(v.meses >= 1)) return {big: ['—', ''], msg: ['Escribe en cuántos meses quieres lograrlo (1 o más).', 'bad']};
    const m = Math.round(v.meses), ini = Math.max(0, v.ini || 0), tasa = v.tasa || 0, inf = Math.max(0, v.inf || 0) / 100;
    if (tasa <= -100) return {big: ['—', ''], msg: ['La rentabilidad anual debe ser mayor que −100 %.', 'bad']};
    const r = tasa / 100 / 12, g = (1 + r) ** m, meta = v.meta * (1 + inf) ** (m / 12);
    const fin = (k, a) => r === 0 ? ini + a * k : ini * (1 + r) ** k + a * ((1 + r) ** k - 1) / r;
    const plazo = m === 1 ? '1 mes' : m + ' meses';
    if (fin(m, 0) >= meta) return {big: [clp(0), 'al mes'], rows: [['Lo que ya tienes llegaría a', clp(fin(m, 0))], ['Meta', clp(meta)]],
      msg: ['¡Ya tienes lo suficiente! Con lo ahorrado y la rentabilidad que escribiste llegas a la meta en ' + plazo + ' sin aportar más.', 'good']};
    const a = r === 0 ? (meta - ini) / m : (meta - ini * g) * r / (g - 1), apor = ini + a * m;
    const rows = [['Por semana (aprox.)', clp(a * 12 / 52)], ['Por día (aprox.)', clp(a * 12 / 365)],
      ['Total que aportas', clp(apor)], ['Intereses o rentabilidad ganada', clp(meta - apor)]];
    if (r !== 0) rows.push(['Sin rentabilidad necesitarías al mes', clp((meta - ini) / m)]);
    if (inf > 0) rows.push(['Meta ajustada por inflación', clp(meta) + ' (hoy ' + clp(v.meta) + ')']);
    const step = Math.max(1, Math.ceil(m / 6)), pts = [];
    for (let k = step; k < m; k += step) pts.push(k); pts.push(m);
    const bars = pts.map(k => ['Mes ' + k, fin(k, a) / meta, clp(fin(k, a))]);
    const msg = a > v.meta * .25
      ? ['Es un aporte alto para la meta. Si te cuesta, prueba con más meses o una meta por etapas: es mejor un ahorro que puedas cumplir todos los meses.', 'bad']
      : ['Tip: programa una transferencia automática el día que te pagan, así ahorras antes de gastar. La rentabilidad no está asegurada: revisa la tasa real de tu cuenta de ahorro, depósito o fondo.', ''];
    return {big: [clp(a), 'al mes durante ' + plazo], rows, bars, msg};
  },
  inflacion(v) {
    if (!(v.monto > 0)) return {big: ['—', ''], msg: ['Escribe un monto de dinero (mayor que 0).', 'bad']};
    if (!(v.anos > 0)) return {big: ['—', ''], msg: ['Escribe cuántos años quieres mirar (mayor que 0).', 'bad']};
    const i = (v.inf || 0) / 100, t = (v.tasa || 0) / 100;
    if (i <= -1 || t <= -1) return {big: ['—', ''], msg: ['La inflación y la rentabilidad deben ser mayores que −100 %.', 'bad']};
    const anos = v.anos, f = (1 + i) ** anos, hoy = v.monto / f;
    const plazo = anos === 1 ? '1 año' : n(anos, 1) + ' años';
    const rows = [['Para comprar lo mismo que hoy necesitarás', clp(v.monto * f)],
      ['Los precios suben en total', pct(f - 1)], ['Tu dinero pierde poder de compra', pct(1 - 1 / f)]];
    if (i > 0) rows.push(['Con esta inflación los precios se duplican en', n(Math.log(2) / Math.log(1 + i), 1) + ' años']);
    let msg;
    if (t !== 0) {
      const nom = v.monto * (1 + t) ** anos, real = nom / f, rr = (1 + t) / (1 + i) - 1;
      rows.push(['Con tu ahorro al ' + n(v.tasa, 2) + ' % anual tendrás', clp(nom)], ['Eso, en pesos de hoy, equivale a', clp(real)],
        ['Rentabilidad real anual (descontando la inflación)', pct(rr, 2)]);
      msg = rr >= 0 ? ['Tu ahorro le gana a la inflación que escribiste: crece ' + pct(rr, 2) + ' al año en poder de compra. La rentabilidad no está asegurada; revisa la tasa real de tu cuenta, depósito o fondo.', 'good']
        : ['Tu ahorro crece menos que los precios: aunque tengas más pesos, cada año compras menos. Busca una alternativa que al menos se reajuste por inflación (por ejemplo, en UF).', 'bad'];
    } else msg = ['El dinero guardado sin rentabilidad pierde valor con la inflación. La inflación cambia todos los años: revisa el IPC de los últimos 12 meses que publica el INE y usa un valor estimado, no una certeza.', ''];
    const yrs = Math.max(1, Math.round(anos)), step = Math.ceil(yrs / 8), pts = [];
    for (let y = step; y < yrs; y += step) pts.push(y); pts.push(anos);
    const bars = [['Hoy', 1, clp(v.monto)], ...pts.map(y => ['Año ' + n(y, 1), 1 / (1 + i) ** y, clp(v.monto / (1 + i) ** y)])];
    return {big: [clp(hoy), 'es lo que valdrán ' + clp(v.monto) + ' en ' + plazo + ' (en pesos de hoy)'], rows, bars, msg};
  },
  honorarios(v) {
    const t = v.tasa / 100, alLiq = v.modo === 'bruto', num = v.num >= 1 ? Math.floor(v.num) : 1;
    if (!(v.monto > 0)) return {big: ['—', ''], msg: ['Escribe el monto de la boleta (mayor que 0).', 'bad']};
    if (!(t >= 0 && t < 1)) return {big: ['—', ''], msg: ['Escribe la retención en % (entre 0 y 99).', 'bad']};
    const calc = x => { const b = Math.round(alLiq ? v.monto : v.monto / (1 - x)), r = Math.round(b * x); return {b, r, l: b - r}; };
    const {b, r, l} = calc(t);
    const rows = [['Total honorarios (bruto)', clp(b)], ['Retención (' + n(v.tasa, 2) + ' %)', '−' + clp(r)], ['Recibes en tu cuenta (líquido)', clp(l)]];
    if (num > 1) rows.push(['Líquido por ' + num + ' boletas iguales', clp(l * num)], ['Total retenido en esas ' + num + ' boletas', clp(r * num)]);
    const anos = [['2026', .1525], ['2027', .16], ['2028', .17]].map(([a, x]) => { const c = calc(x); return [a + ' · ' + n(x * 100, 2) + '\u00a0%', alLiq ? c.l : c.b]; });
    const max = Math.max(...anos.map(a => a[1]));
    return {big: [clp(alLiq ? l : b), alLiq ? 'líquido que recibes' : 'bruto que debes poner en la boleta'], rows,
      bars: anos.map(([a, x]) => [a, x / max, clp(x)]),
      msg: ['Las barras comparan ' + (alLiq ? 'el líquido' : 'el bruto necesario') + ' según el año de emisión de la boleta. La retención es un pago adelantado: se ajusta en tu declaración de renta de abril, donde también se descuentan las cotizaciones previsionales si te corresponden.', '']};
  },
  hipotecario(v) {
    const pie = v.pie || 0, seg = v.seg || 0, k = Math.round(v.anos * 12), i = v.tasa / 100 / 12;
    if (!(v.precio > 0)) return {big: ['—', ''], msg: ['Escribe el precio de la vivienda en UF (mayor que 0).', 'bad']};
    if (!(pie >= 0 && pie < 100)) return {big: ['—', ''], msg: ['El pie debe estar entre 0 y 99 %.', 'bad']};
    if (!(k > 0 && v.anos <= 40)) return {big: ['—', ''], msg: ['Escribe un plazo entre 1 y 40 años.', 'bad']};
    if (!(i >= 0 && v.tasa < 100)) return {big: ['—', ''], msg: ['Escribe la tasa anual del crédito (por ejemplo 4,1).', 'bad']};
    if (!(v.uf > 0)) return {big: ['—', ''], msg: ['Escribe el valor de la UF del día.', 'bad']};
    if (!(seg >= 0)) return {big: ['—', ''], msg: ['Los seguros no pueden ser negativos.', 'bad']};
    const uf = x => n(x, 2) + ' UF', P = v.precio * (1 - pie / 100);
    const cuota = (m, r) => r === 0 ? P / m : P * r / (1 - (1 + r) ** -m), c = cuota(k, i), div = c + seg;
    const saldo = m => m >= k ? 0 : i === 0 ? P - c * m : P * (1 + i) ** m - c * ((1 + i) ** m - 1) / i;
    const rows = [['Dividendo en UF', uf(div)], ['Pie que pagas tú', uf(v.precio - P) + ' (' + clp((v.precio - P) * v.uf) + ')'],
      ['Monto del crédito', uf(P) + ' (' + clp(P * v.uf) + ')'], ['Cuota sin seguros', uf(c) + ' (' + clp(c * v.uf) + ')'],
      ['Intereses en todo el plazo', uf(c * k - P)], ['Total a pagar con seguros (sin el pie)', uf(div * k)],
      ['Si la tasa fuera 1 punto más alta', clp((cuota(k, i + .01 / 12) + seg) * v.uf) + ' al mes'],
      ['Ingreso líquido para que sea el 25 %', clp(div * 4 * v.uf)]];
    const anos = k / 12, paso = Math.max(1, Math.ceil(anos / 6)), pts = [0];
    for (let y = paso; y < anos; y += paso) pts.push(y); pts.push(anos);
    const bars = pts.map(y => [y ? 'Año ' + n(y, 1) : 'Hoy', saldo(Math.round(y * 12)) / P, uf(Math.max(0, saldo(Math.round(y * 12))))]);
    return {big: [clp(div * v.uf), 'dividendo mensual aprox.'], rows, bars,
      msg: ['Las barras muestran cuánto te falta por pagar del crédito. En UF la cuota no cambia, pero en pesos sube junto con la UF. No incluye gastos iniciales (tasación, notaría, impuesto de timbres, Conservador). Compara la CAE entre bancos.', '']};
  },
  cagr(v) {
    const f = v.mon === 'USD' ? usd : clp, inf = (v.inf || 0) / 100;
    if (!(v.ini > 0)) return {big: ['—', ''], msg: ['Escribe el valor inicial (mayor que 0).', 'bad']};
    if (!(v.fin > 0)) return {big: ['—', ''], msg: ['Escribe el valor final (mayor que 0).', 'bad']};
    if (!(v.plazo > 0)) return {big: ['—', ''], msg: ['Escribe cuánto tiempo pasó (mayor que 0).', 'bad']};
    if (!(inf > -1)) return {big: ['—', ''], msg: ['La inflación debe ser mayor que −100 %.', 'bad']};
    const anos = v.plazo / ({meses: 12, dias: 365}[v.uni] || 1), x = v.fin / v.ini, r = x ** (1 / anos) - 1;
    if (!(Number.isFinite(r) && r < 1e4)) return {big: ['—', ''], msg: ['El plazo es muy corto para llevar este resultado a un año. Mira solo la rentabilidad total: ' + pct(x - 1, 2) + '.', 'bad']};
    const rows = [['Rentabilidad total del período', pct(x - 1, 2)], [v.fin >= v.ini ? 'Ganancia' : 'Pérdida', f(Math.abs(v.fin - v.ini))],
      ['Equivale cada mes a', pct((1 + r) ** (1 / 12) - 1, 2)]];
    if (anos > 1) rows.push(['Promedio simple (total ÷ años), solo para comparar', pct((x - 1) / anos, 2)]);
    if (inf !== 0) rows.push(['Rentabilidad real anual (sin inflación)', pct((1 + r) / (1 + inf) - 1, 2)]);
    if (r > 0 && anos >= 1) rows.push(['A ese ritmo se duplicaría en', n(Math.log(2) / Math.log(1 + r), 1) + ' años']);
    const paso = anos / Math.min(8, Math.max(2, Math.ceil(anos))), pts = []; for (let t = 0; t < anos - paso / 2; t += paso) pts.push(t); pts.push(anos);
    const max = Math.max(v.ini, v.fin), bars = pts.map(t => [t ? (anos < 2 ? 'Mes ' + n(t * 12, 1) : 'Año ' + n(t, 1)) : 'Inicio', x ** (t / anos) * v.ini / max, f(x ** (t / anos) * v.ini)]);
    const msg = anos < 1 ? ['Ojo: es menos de un año. Anualizar supone que ese resultado se repite todo el año, y eso casi nunca pasa. Mira también la rentabilidad total del período.', 'bad']
      : r < 0 ? ['La inversión perdió valor en el período: ' + pct(-r, 2) + ' por año en promedio.', 'bad']
      : inf !== 0 && r < inf ? ['Tu dinero creció menos que la inflación que escribiste: con ese monto hoy compras menos que al empezar.', 'bad']
      : ['Las barras muestran un crecimiento parejo. En la vida real hay años buenos y malos, y lo que pasó antes no asegura lo que viene.', ''];
    return {big: [pct(r, 2), 'de rentabilidad anualizada (CAGR)'], rows, bars, msg};
  },
  margen(v) {
    if (!(v.precio > 0)) return {big: ['—', ''], msg: ['Escribe el precio actual del contrato (mayor que 0).', 'bad']};
    if (!(v.cts >= 1)) return {big: ['—', ''], msg: ['Escribe cuántos contratos quieres operar (1 o más).', 'bad']};
    if (!(v.margen > 0)) return {big: ['—', ''], msg: ['Escribe el margen por contrato que pide tu bróker (mayor que 0).', 'bad']};
    if (!(v.cap > 0)) return {big: ['—', ''], msg: ['Escribe el capital de tu cuenta (mayor que 0).', 'bad']};
    const cts = Math.floor(v.cts), punto = v.vpt * cts, nominal = v.precio * punto, usado = v.margen * cts, libre = v.cap - usado, ap = nominal / v.cap;
    const maxc = Math.floor(v.cap / v.margen), txt = c => n(c, 0) + (c === 1 ? ' contrato' : ' contratos');
    const rows = [['Valor real que controlas (nominal)', usd(nominal)], ['Margen que te retienen', usd(usado) + ' (' + pct(usado / v.cap) + ' de la cuenta)'],
      [libre >= 0 ? 'Margen libre' : 'Te falta para abrir', usd(Math.abs(libre))]];
    if (libre >= 0) rows.push(['Movimiento en contra que agota el margen libre', n(libre / punto) + ' puntos (' + pct(libre / nominal, 2) + ')']);
    rows.push(['Cada punto te mueve', usd(punto)], ['Máximo que permite el margen', txt(maxc)], ['Apalancamiento que ofrece el margen', n(v.precio * v.vpt / v.margen, 1) + ' veces']);
    const bars = [.5, 1, 2, 3, 5].map(m => { const p = nominal * m / 100; return [n(m, 1) + ' % en contra', p / v.cap, '−' + pct(p / v.cap)]; });
    const msg = libre < 0 ? ['No te alcanza: ' + txt(cts) + (cts === 1 ? ' pide ' : ' piden ') + usd(usado) + ' de margen y tienes ' + usd(v.cap) + '. ' + (maxc ? 'El margen permite hasta ' + txt(maxc) + ', pero eso no significa que convenga usarlos todos.' : 'Mira un contrato más pequeño (micro).'), 'bad']
      : usado / v.cap > .5 ? ['Ojo: más de la mitad de tu cuenta queda retenida como margen. Un movimiento normal en contra puede provocar una llamada de margen o el cierre automático de tu posición.', 'bad']
      : ap > 10 ? ['Apalancamiento alto: un movimiento de 1 % en contra te quita ' + pct(ap / 100) + ' de la cuenta. Que el margen alcance no significa que el riesgo sea razonable.', 'bad']
      : ['Las barras muestran cuánto perdería tu cuenta si el precio se mueve en contra y no tienes stop. El margen dice cuánto PUEDES abrir; cuántos contratos te conviene operar lo decide tu stop y tu riesgo por operación.', ''];
    return {big: [n(ap, 1) + ' veces', 'tu capital: apalancamiento real'], rows, bars, msg};
  },
  promedio(v) {
    const no = t => ({big: ['—', ''], msg: [t, 'bad']}), s = v.dir === 'venta' ? -1 : 1, es = [];
    for (const i of [1, 2, 3]) {
      const p = v['p' + i] || 0, c = v['c' + i] || 0;
      if (p < 0 || c < 0) return no('Los precios y las cantidades no pueden ser negativos.');
      if (c > 0 && !(p > 0)) return no('Falta el precio de la entrada ' + i + '. Si no la usas, deja su cantidad en 0.');
      if (v.vpt !== 1 && c % 1) return no('En futuros la cantidad va en contratos enteros. Revisa la entrada ' + i + '.');
      if (c > 0) es.push({i, p, c});
    }
    if (!es.length) return no('Escribe el precio y la cantidad de al menos una entrada.');
    const uni = v.vpt === 1 ? ['unidad', 'unidades'] : ['contrato', 'contratos'], txt = c => n(c, 4) + ' ' + uni[c === 1 ? 0 : 1];
    const sum = l => { const q = l.reduce((a, e) => a + e.c, 0); return {q, m: l.reduce((a, e) => a + e.p * e.c, 0) / q}; };
    const {q, m} = sum(es), gan = (x, l) => { const t = sum(l); return (x - t.m) * s * t.q * v.vpt; }, plata = x => (x < 0 ? '−' : '+') + usd(Math.abs(x));
    const cap = v.cap > 0 ? v.cap : 0, stp = v.stp > 0 ? v.stp : 0, tp = v.tp > 0 ? v.tp : 0;
    const rows = [['Posición total', txt(q)], ['Cada punto te mueve', usd(q * v.vpt)]];
    const rs = stp ? gan(stp, es) : 0, rt = tp ? gan(tp, es) : 0;
    if (stp) rows.push(['Del promedio al stop', n(Math.abs(m - stp)) + ' puntos'], ['Si toca el stop', plata(rs) + (cap ? ' (' + pct(Math.abs(rs) / cap, 2) + ' de la cuenta)' : '')]);
    if (tp) rows.push(['Si llega al objetivo', plata(rt)]);
    if (rs < 0 && rt > 0) rows.push(['Riesgo-beneficio desde el promedio', '1 : ' + n(rt / -rs)]);
    const out = {big: [n(m, 4), 'precio promedio de ' + (s > 0 ? 'compra' : 'venta')], rows};
    if (stp && es.length > 1) {
      const pasos = es.map((e, k) => gan(stp, es.slice(0, k + 1))), max = Math.max(...pasos.map(Math.abs)) || 1;
      out.bars = pasos.map((r, k) => ['Con ' + (k + 1) + (k ? ' entradas' : ' entrada'), Math.abs(r) / max, plata(r)]);
    }
    const r1 = stp ? gan(stp, es.slice(0, 1)) : 0, contra = es.length > 1 && (es[0].p - m) * s > 0;
    out.msg = !stp ? ['Sin stop no se puede saber cuánto arriesgas. Agregar entradas sin un stop definido es una de las formas más rápidas de perder una cuenta.', 'bad']
      : rs >= 0 ? ['Con ese stop cerrarías ' + (rs > 0 ? 'en ganancia' : 'sin ganar ni perder') + '. Revisa que esté bien puesto: en una ' + (s > 0 ? 'compra va por DEBAJO' : 'venta va por ENCIMA') + ' del precio actual.', '']
      : tp && rt <= 0 ? ['El objetivo quedó del lado de la pérdida: en una ' + (s > 0 ? 'compra va por ENCIMA' : 'venta va por DEBAJO') + ' del precio promedio.', 'bad']
      : cap && -rs / cap > .02 ? ['Entre todas las entradas arriesgas ' + pct(-rs / cap, 2) + ' de la cuenta. Muchos traders no pasan de 1 % o 2 % por idea completa: baja las cantidades o acerca el stop.', 'bad']
      : contra ? ['Promediar mejoró tu precio, pero la pérdida en el stop pasó de ' + usd(-r1) + ' (solo la entrada 1) a ' + usd(-rs) + '. Las barras muestran cómo crece con cada entrada. Decide cantidades y stop antes de abrir la primera.', '']
      : [es.length > 1 ? 'Agregaste a favor del precio: tu promedio queda más cerca del precio actual y un retroceso chico puede borrar la ganancia. Revisa el riesgo total, no solo el de la última entrada.' : 'Con una sola entrada, el promedio es ese mismo precio. Agrega la entrada 2 para ver cómo cambian el promedio y el riesgo.', ''];
    return out;
  },
  equilibrio(v) {
    const no = t => ({big: ['—', 'ventas al mes'], msg: [t, 'bad']}), pos = x => x > 0 ? x : 0, sube = x => Math.ceil(x - 1e-9);
    if ([v.fijos, v.pv, v.iva, v.cv, v.com, v.dias, v.act, v.meta].some(x => x < 0)) return no('Los valores no pueden ser negativos.');
    if (!(v.pv > 0)) return no('Escribe el precio al que vendes.');
    if (!(v.fijos > 0)) return no('Escribe tus gastos fijos del mes: arriendo, sueldos, internet, contador y todo lo que pagas aunque no vendas.');
    const cv = pos(v.cv), kn = 1 / (1 + pos(v.iva) / 100), kc = pos(v.com) / 100, neto = v.pv * kn, com = v.pv * kc, mar = neto - com - cv;
    if (mar < .5) return no('Con ese precio no te queda nada para pagar los gastos fijos: cobras ' + clp(v.pv) + ' y se van ' + clp(v.pv - mar) + ' entre IVA, comisión y costo. Vender más no lo arregla: sube el precio o baja el costo.');
    const u = sube(v.fijos / mar), vt = x => n(x, 0) + (x === 1 ? ' venta' : ' ventas'), act = pos(v.act), meta = pos(v.meta), dias = pos(v.dias);
    const rows = [['Te queda por cada venta', clp(mar) + ' (' + pct(mar / neto) + ' del precio sin IVA)'], ['Cobrado al mes en ese punto', clp(u * v.pv)]];
    if (dias) rows.push(['Por día abierto', vt(sube(u / dias))]);
    if (meta) rows.push(['Para que te queden ' + clp(meta), vt(sube((v.fijos + meta) / mar)) + ' al mes']);
    const res = act * mar - v.fijos;
    if (act) {
      rows.push(['Con tus ' + vt(act) + ' de hoy', (res < 0 ? 'pierdes ' : 'te quedan ') + clp(Math.abs(res))]);
      if (kn - kc > 0) rows.push(['Precio mínimo vendiendo eso mismo', clp(sube((cv + v.fijos / act) / (kn - kc)))]);
    }
    const bars = [['Costo', cv], ['Comisión', com], ['IVA', v.pv - neto], ['Te queda', mar]].filter(b => b[1] > 0).map(b => [b[0], b[1] / v.pv, clp(b[1])]);
    return {big: [n(u, 0), (u === 1 ? 'venta' : 'ventas') + ' al mes para no perder'], rows, bars,
      msg: !act ? ['Bajo ese número pierdes plata; sobre él, cada venta extra te deja ' + clp(mar) + '. Escribe cuánto vendes hoy para ver cómo estás.', '']
        : act < u ? ['Te faltan ' + vt(u - act) + ' al mes para cubrir los gastos.', 'bad']
        : act === u ? ['Estás justo en el punto de equilibrio. Una venta menos y empiezas a perder.', '']
        : ['Pasaste el punto de equilibrio. Tus ventas podrían bajar hasta ' + pct((act - u) / act) + ' antes de empezar a perder.', 'good']};
  },
  regla4(v) {
    const no = t => ({big: ['—', ''], msg: [t, 'bad']}), pos = x => x > 0 ? x : 0;
    if ([v.gasto, v.otros, v.ini, v.ap].some(x => x < 0)) return no('Los montos no pueden ser negativos.');
    if (!(v.gasto > 0)) return no('Escribe cuánto gastas al mes (o cuánto quieres gastar).');
    if (!(v.ret >= .5 && v.ret <= 20)) return no('El retiro anual debe estar entre 0,5 y 20 %. La regla clásica usa 4 %.');
    const rent = Number.isFinite(v.rent) ? v.rent : 0;
    if (!(rent > -50 && rent <= 30)) return no('Escribe una rentabilidad real entre −50 y 30 % al año.');
    const falta = v.gasto - pos(v.otros), ini = pos(v.ini), ap = pos(v.ap), t = v.ret / 100;
    if (falta <= 0) return {big: [clp(0), 'necesitas de inversiones'], rows: [['Gasto mensual', clp(v.gasto)], ['Otros ingresos al mes', clp(v.otros)]],
      msg: ['Tus otros ingresos ya cubren ese gasto. Prueba con 0 en otros ingresos para ver qué pasaría si se cortan.', 'good']};
    const cap = falta * 12 / t, r = (1 + rent / 100) ** (1 / 12) - 1;
    const rows = [['Tus inversiones deben pagar', clp(falta) + ' al mes (' + clp(falta * 12) + ' al año)'], ['Ya tienes', clp(ini) + ' (' + pct(ini / cap) + ' de la meta)'],
      ['Con lo que tienes hoy podrías sacar', clp(ini * t / 12) + ' al mes']];
    let k = 0, x = ini; while (x < cap - .5 && k < 1200) { x = x * (1 + r) + ap; k++; }
    const a = Math.floor(k / 12), m = k % 12, plazo = [a ? a + (a === 1 ? ' año' : ' años') : '', m ? m + (m === 1 ? ' mes' : ' meses') : ''].filter(Boolean).join(' y ');
    if (ini < cap) rows.push(['A este ritmo llegarías en', k < 1200 ? plazo : 'más de 100 años']);
    rows.push(['Cada $10.000 menos de gasto al mes baja la meta en', clp(120000 / t)]);
    const ts = [3, 3.5, 4, 5], max = falta * 12 / .03, bars = ts.map(q => ['Con ' + n(q, 1) + ' %', falta * 12 / (q / 100) / max, clp(falta * 12 / (q / 100))]);
    return {big: [clp(cap), 'es el capital que necesitas, en pesos de hoy'], rows, bars,
      msg: v.ret > 5 ? ['Sacar ' + n(v.ret, 2) + ' % al año es un retiro alto: aumenta bastante el riesgo de que el dinero se acabe antes de tiempo.', 'bad']
        : ini >= cap ? ['Ya tienes el capital que pide esta regla. Es una referencia, no una garantía: revisa impuestos, comisiones y qué harías si vienen varios años malos seguidos.', 'good']
        : ['Es una estimación, no una garantía: las inversiones pueden perder valor. Las barras muestran el capital según el retiro anual; mientras menos sacas, más capital pide y más margen tienes.', '']};
  },
  dias(v) {
    const no = t => ({big: ['—', ''], msg: [t, 'bad']}), lee = leeFecha, largo = fechaLarga, dt = cuenta;
    let a = lee(v.desde), b = lee(v.hasta);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return no('Elige las dos fechas completas, entre los años 1900 y 2200.');
    const fer = v.fer || 0; if (fer < 0 || fer % 1) return no('Los feriados van en números enteros, desde 0.');
    const alReves = b < a, a0 = a; if (alReves) [a, b] = [b, a];
    const ini = v.contar === 'si' ? a : a + 1, tot = b - ini + 1, sem = [0, 0, 0, 0, 0, 0, 0];
    for (let d = ini; d <= b; d++) sem[((d + 4) % 7 + 7) % 7]++;     // el día 0 (1 de enero de 1970) fue jueves
    const lv = tot - sem[0] - sem[6], base = v.hab === 'ls' ? lv + sem[6] : lv;
    if (fer > base) return no('Pusiste ' + dt(fer, 'feriado', 'feriados') + ', pero en ese período hay ' + dt(base, 'día hábil', 'días hábiles') + '. Cuenta solo los feriados que caen en día hábil.');
    const fin = v.contar === 'si' ? b + 1 : b, ymd = enPartes(a, fin), s = Math.floor(tot / 7);
    const rows = [['Días hábiles' + (v.hab === 'ls' ? ' (lunes a sábado)' : ' (lunes a viernes)'), dt(base - fer)], ['En años, meses y días', ymd]];
    if (s) rows.push(['En semanas', dt(s, 'semana', 'semanas') + (tot % 7 ? ' y ' + dt(tot % 7) : '')]);
    rows.push(['Desde', largo(a)], ['Hasta', largo(b)]);
    const mov = v.sumar || 0, f2 = a0 + Math.trunc(mov);
    if (Math.trunc(mov)) rows.push([dt(Math.abs(Math.trunc(mov))) + (mov > 0 ? ' después' : ' antes') + ' de la primera fecha', Math.abs(mov) <= 40000 ? largo(f2) : 'fuera de rango']);
    const bars = tot ? [['Lun. a vie.', lv], ['Sábados', sem[6]], ['Domingos', sem[0]]].map(x => [x[0], x[1] / tot, dt(x[1])]) : undefined;
    return {big: [n(tot, 0), tot === 1 ? 'día corrido' : 'días corridos'], rows, bars,
      msg: [alReves ? 'La segunda fecha era anterior a la primera, así que las conté al revés.' : !tot ? 'Es el mismo día. Si ese día también cuenta, elige «Sí, contar los dos».'
        : fer ? 'Se ' + (fer === 1 ? 'descontó 1 feriado' : 'descontaron ' + n(fer, 0) + ' feriados') + ' de los días hábiles. Los días corridos no cambian.'
        : 'Los días hábiles todavía incluyen los feriados: escribe cuántos caen en día hábil para descontarlos.', '']};
  },
  edad(v) {
    const no = t => ({big: ['—', ''], msg: [t, 'bad']}), h = new Date(), hoy = Date.UTC(h.getFullYear(), h.getMonth(), h.getDate()) / DIA;
    const a = leeFecha(v.nac), b = v.modo === 'hoy' ? hoy : leeFecha(v.al);
    if (!Number.isFinite(a)) return no('Escribe la fecha de nacimiento completa, desde el año 1900.');
    if (!Number.isFinite(b)) return no('Elige la fecha en que quieres saber la edad, o cambia a «Hoy».');
    if (b < a) return no('La fecha elegida es anterior al nacimiento. Revisa los años.');
    const m = mesesEntre(a, b), an = Math.floor(m / 12), dias = b - a, prox = masMeses(a, (an + 1) * 12), faltan = prox - b;
    const big = an ? [n(an, 0), (an === 1 ? 'año cumplido' : 'años cumplidos')] : m ? [n(m, 0), m === 1 ? 'mes de vida' : 'meses de vida'] : [n(dias, 0), dias === 1 ? 'día de vida' : 'días de vida'];
    const rows = [['Edad exacta', enPartes(a, b)], ['Calculada al', fechaLarga(b)], ['Nació el', fechaLarga(a)],
      ['En meses completos', cuenta(m, 'mes', 'meses')], ['En semanas completas', cuenta(Math.floor(dias / 7), 'semana', 'semanas')], ['En días', cuenta(dias)],
      ['Próximo cumpleaños (' + n(an + 1, 0) + ')', fechaLarga(prox) + ', en ' + cuenta(faltan)]];
    const e = v.meta; let mal = '';
    if (Number.isFinite(e) && e !== 0) {
      if (e < 0 || e > 130 || e % 1) mal = 'La edad que quieres buscar va en años enteros, entre 1 y 130.';
      else { const f = masMeses(a, e * 12); rows.push([(f <= b ? 'Cumplió ' : 'Cumple ') + cuenta(e, 'año', 'años'), fechaLarga(f)]); }
    }
    const f = new Date(b * DIA), nivel = f.getUTCMonth() === 2 && f.getUTCDate() === 31 && {4: 'prekínder', 5: 'kínder', 6: '1º básico'}[an];
    return {big, rows, msg: mal ? [mal, 'bad'] : an && masMeses(a, an * 12) === b ? ['¡Ese día está de cumpleaños! 🎂', 'good']
      : nivel ? ['Con ' + an + ' años cumplidos al 31 de marzo tiene la edad de referencia para entrar a ' + nivel + '. Confírmalo con el colegio o en el sitio del Ministerio de Educación.', 'good']
      : v.modo === 'hoy' ? ['Edad calculada con la fecha de hoy de este equipo.', ''] : ['Edad en la fecha que elegiste. Si quieres la de ahora, cambia a «Hoy».', '']};
  },
  propina(v) {
    const no = t => ({big: ['—', ''], msg: [t, 'bad']}), p = (v.prop || 0) / 100, g = v.pers, mio = v.mio || 0, paso = v.red || 1;
    if (!(v.cuenta > 0)) return no('Escribe el total de la cuenta en pesos.');
    if (!(p >= 0 && p <= 1)) return no('La propina va entre 0 y 100 %. Si no quieres dejar, pon 0.');
    if (!(g >= 1 && g <= 200) || g % 1) return no('Escribe entre cuántas personas se divide: un número entero, desde 1.');
    const total = v.modo === 'con' ? Math.round(v.cuenta) : Math.round(v.cuenta) + Math.round(v.cuenta * p);
    const cons = v.modo === 'con' ? Math.round(v.cuenta / (1 + p)) : Math.round(v.cuenta), prop = total - cons;
    if (mio < 0 || mio > cons) return no('Lo que pediste tú debe estar entre $0 y ' + clp(cons) + ', que es el consumo sin propina.');
    const rows = [['Consumo sin propina', clp(cons)], ['Propina (' + n(p * 100, 2) + ' %)', clp(prop)], ['Total con propina', clp(total)]];
    const bars = [['Consumo', cons / total, clp(cons)], ['Propina', prop / total, clp(prop)]];
    if (g === 1) return {big: [clp(total), 'total a pagar'], rows, bars, msg: ['La propina es voluntaria: puedes dejar más, menos o nada.', '']};
    const sube = x => Math.ceil(x / paso - 1e-9) * paso, cada = sube(total / g), sobra = cada * g - total;
    rows.push(['Juntan entre todos', clp(cada * g) + (sobra ? ' (sobran ' + clp(sobra) + ')' : '')]);
    if (mio > 0) {
      const yo = sube(mio * total / cons), resto = Math.max(0, total - yo);
      rows.push(['Si pagas solo lo tuyo', clp(yo) + ' con propina'], ['Y cada uno de los demás', clp(sube(resto / (g - 1)))]);
    }
    return {big: [clp(cada), 'cada persona'], rows, bars,
      msg: [sobra ? 'Cada parte se redondea hacia arriba para que alcance. Lo que sobra (' + clp(sobra) + ') pueden sumarlo a la propina.' : 'La cuenta calza justa. La propina es voluntaria: pueden dejar más, menos o nada.', '']};
  },
  costoempleador(v) {
    const no = t => ({big: ['—', ''], msg: [t, 'bad']}), noimp = v.noimp || 0, tasas = [v.prev, v.ces, v.mut];
    if (!(v.base > 0)) return no('Escribe el sueldo base mensual en pesos.');
    if (!(v.uf > 0 && v.tope > 0 && v.topec > 0)) return no('Completa el valor de la UF y los topes imponibles.');
    if (v.grat === 'si' && !(v.imm > 0)) return no('Escribe el ingreso mínimo: se usa para el tope de la gratificación.');
    if (noimp < 0 || tasas.some(t => !(t >= 0 && t <= 30))) return no('Revisa los datos: los montos van desde $0 y las tasas entre 0 y 30 %.');
    const topeG = 4.75 * v.imm / 12, grat = v.grat === 'si' ? Math.min(v.base * .25, topeG) : 0, imp = v.base + grat;
    const b = Math.min(imp, v.tope * v.uf), prev = b * v.prev / 100, ces = Math.min(imp, v.topec * v.uf) * v.ces / 100, mut = b * v.mut / 100;
    const cot = prev + ces + mut, total = imp + noimp + cot, rows = [['Sueldo base', clp(v.base)]];
    if (v.grat === 'si') rows.push(['Gratificación' + (v.base * .25 > topeG ? ' (llega al tope)' : ' (25 %)'), clp(grat)]);
    rows.push(['Total imponible', clp(imp)]);
    if (noimp) rows.push(['Colación y movilización', clp(noimp)]);
    rows.push(['Cotización previsional (' + n(v.prev, 2) + ' %)', clp(prev)], ['Seguro de cesantía (' + n(v.ces, 2) + ' %)', clp(ces)], ['Accidentes del trabajo (' + n(v.mut, 2) + ' %)', clp(mut)],
      ['Total cotizaciones del empleador', clp(cot)], ['Costo en 12 meses', clp(total * 12)]);
    const bars = [['Imponible', imp], ['No imponible', noimp], ['Cotizaciones', cot]].filter(x => x[1] > 0).map(x => [x[0], x[1] / total, clp(x[1])]);
    return {big: [clp(total), 'cuesta al mes este trabajador'], rows, bars,
      msg: v.base < v.imm ? ['El sueldo base es menor que el ingreso mínimo que escribiste. Solo puede ser así con jornada parcial, en proporción a las horas.', 'bad']
        : ['Además del sueldo base, pagas ' + clp(total - v.base) + ' al mes. ' + (imp > v.tope * v.uf ? 'El imponible supera el tope, así que las cotizaciones se calculan solo hasta el tope. ' : '') + 'No incluye vacaciones, reemplazos ni una futura indemnización.', '']};
  },
  cesantia(v) {
    const no = t => ({big: ['—', ''], msg: [t, 'bad']}), ind = v.cont === 'ind', min = ind ? 10 : 5, saldo = v.saldo || 0;
    if (!(v.prom > 0)) return no('Escribe tu sueldo imponible promedio en pesos.');
    if (saldo < 0) return no('El saldo de tu cuenta individual va desde $0.');
    if (!(v.cot >= 0) || v.cot % 1) return no('Las cotizaciones van en meses enteros, desde 0.');
    if (v.cot < min) return no('Con ' + cuenta(v.cot, 'cotización', 'cotizaciones') + ' todavía no alcanza: se piden al menos ' + min + ' con este tipo de contrato.');
    if (v.fcs === 'si' && !(v.inf > 0 && v.sup >= v.inf)) return no('Revisa el mínimo y el máximo del fondo solidario: el máximo no puede ser menor que el mínimo.');
    // Solo cuenta individual: se paga hasta agotar el saldo
    const pc = k => [.7, .6, .45, .4, .35][k] || .3, solo = [];
    for (let q = saldo, k = 0; q > .5 && k < 600; k++) { const x = Math.min(q, v.prom * pc(k)); solo.push([x, pc(k)]); q -= x; }
    // Fondo solidario: 5 pagos con mínimo y máximo proporcionales al porcentaje (los campos son los de 70 %)
    const pf = ind ? [.7, .6, .45, .4, .35] : [.6, .4, .35, .3, .3];
    const con = v.fcs === 'si' ? pf.map(p => [Math.min(v.sup * p / .7, Math.max(v.inf * p / .7, v.prom * p)), p]) : [], totF = con.reduce((a, x) => a + x[0], 0);
    const usa = con.length > 0 && saldo < totF, pagos = usa ? con : solo, tot = usa ? totF : saldo;
    if (!pagos.length) return no('Sin saldo en la cuenta individual y sin fondo solidario no hay pagos. Revisa tu saldo en la AFC.');
    const np = cuenta(pagos.length, 'pago', 'pagos'), rows = pagos.slice(0, 13).map(([x, p], i) => ['Pago ' + (i + 1) + ' (' + (!usa && i === pagos.length - 1 && x < v.prom * p - .5 ? 'lo que queda' : pct(p, 0)) + ')', clp(x)]);
    if (pagos.length > 13) rows.push(['Saldo después del pago 13', clp(pagos.slice(13).reduce((a, x) => a + x[0], 0))]);
    rows.push(['Total estimado', clp(tot) + (pagos.length > 13 ? '' : ' en ' + np)]);
    if (usa) rows.push(['Solo con tu cuenta individual', clp(saldo) + (solo.length ? ' en ' + cuenta(solo.length, 'pago', 'pagos') : '')]);
    const bars = [['Tu cuenta', saldo], ['Fondo solidario', usa ? totF - saldo : 0]].filter(x => x[1] > 0).map(x => [x[0], x[1] / tot, clp(x[1])]);
    return {big: [clp(pagos[0][0]), pagos.length > 1 ? 'el primer mes' : 'en un solo pago'], rows, bars,
      msg: [usa && solo.length && solo[0][0] > con[0][0] + .5 ? 'Con el fondo solidario el primer pago es más bajo. Solo con tu cuenta sería de ' + clp(solo[0][0]) + ', pero el total sería menor.'
        : usa ? 'Primero se usa tu cuenta individual y después el fondo solidario completa los pagos. La AFC confirma si cumples los requisitos.'
        : pagos.length > 13 ? 'Tu saldo alcanza para más de 13 pagos. Pregunta en la AFC cómo te entregan lo que queda.'
        : v.fcs === 'si' ? 'Tu cuenta individual alcanza para cubrir los pagos, así que el fondo solidario no se suma.'
        : 'Se paga solo con tu cuenta individual, hasta que se acaba el saldo.', '']};
  }
};
globalThis.RACHS_C = C;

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
