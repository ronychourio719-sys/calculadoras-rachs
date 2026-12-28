// App: Regla de tres y porcentajes (Calculadoras RACHS). Para el colegio: sin anuncios, sin registro, sin datos personales.
(() => {
  const box = document.querySelector('[data-app="regla-de-tres-y-porcentajes"]'); if (!box) return;
  const $ = s => box.querySelector(s), R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), uno = a => a[R(0, a.length - 1)];
  const mezclar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const MODOS = ['resolver', 'tipo', 'tres', 'pct'], PREGS = 10;

  // Lo guardado: modo, nivel, sonido, récords y estrellas totales
  let st = {modo: 'resolver', nivel: 1, sonido: true, rec: {}, total: 0};
  try { const s = JSON.parse(localStorage.getItem('rachs-regla-de-tres') || '{}');
    if (MODOS.includes(s.modo)) st.modo = s.modo; if ([1, 2, 3].includes(s.nivel)) st.nivel = s.nivel; if (s.sonido === false) st.sonido = false;
    if (s.rec && typeof s.rec === 'object') st.rec = s.rec; if (Number.isFinite(s.total) && s.total >= 0) st.total = s.total; } catch (e) {}
  const guardar = () => { try { localStorage.setItem('rachs-regla-de-tres', JSON.stringify(st)); } catch (e) {} };

  let ac = null;
  function tono(fs, dur = .16) { if (!st.sonido) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; o.connect(g); g.connect(ac.destination);
    const t = ac.currentTime + k * .1; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.start(t); o.stop(t + dur + .02); }); } catch (e) {} }

  // ---- números: 4.500 son miles, 2,5 y 2.5 son dos y medio ----
  const r4 = x => Math.round(x * 1e4) / 1e4, exacto = x => Math.abs(x - r4(x)) < 1e-9 * Math.abs(x) + 1e-15;
  const N = x => { const [e, d] = String(r4(x)).split('.'); return e.replace(/\B(?=(\d{3})+$)/g, '.') + (d ? ',' + d : ''); };
  const ig = x => (exacto(x) ? '= ' : '≈ ') + N(x);
  function leer(t) {
    t = String(t).replace(/[\s$%]/g, ''); if (/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
    t = t.replace(',', '.'); return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
  }

  // ---- cálculos, dibujos y explicaciones (los usan Resolver y los juegos) ----
  const tres = (t, a, b, c) => t === 'd' ? c * b / a : a * b / c;
  const pct = {de: (p, y) => y * p / 100, que: (x, y) => x * 100 / y, total: (p, x) => x * 100 / p, baja: (p, y) => y * (100 - p) / 100, sube: (p, y) => y * (100 + p) / 100};

  function dibTres(t, a, b, c, x, m1, m2) {
    const T = (px, y, s, ex = '') => `<text x="${px}" y="${y}" ${ex}>${esc(s)}</text>`;
    if (t === 'd') {
      const fila = (y, v, max, col, s) => `<rect x="4" y="${y}" width="${Math.max(3, v / max * 180).toFixed(1)}" height="22" rx="6" fill="${col}"/>` + T(Math.max(3, v / max * 180) + 12, y + 17, s);
      return `<svg viewBox="0 0 320 148" role="img" aria-label="Barras: las dos cantidades crecen igual">${T(4, 14, m1, 'font-weight="700"')}${fila(20, a, Math.max(a, c), '#9ec5ff', N(a))}${fila(45, c, Math.max(a, c), '#3a86ff', N(c))}${T(4, 88, m2, 'font-weight="700"')}${fila(94, b, Math.max(b, x), '#ffdd8a', N(b))}${fila(119, x, Math.max(b, x), '#ffb703', N(x))}</svg><p>Las dos cantidades cambian <b>en la misma proporción</b>.</p>`;
    }
    const ew = 125 / Math.max(a, c), eh = 84 / Math.max(b, x);
    const caja = (x0, w, h, col, s) => { const W = Math.max(4, w * ew), H = Math.max(4, h * eh); return `<rect x="${x0}" y="${(94 - H).toFixed(1)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="4" fill="${col}"/>` + T(x0, 114, s, 'font-weight="700"'); };
    return `<svg viewBox="0 0 320 120" role="img" aria-label="Dos rectángulos con la misma área">${caja(8, a, b, '#9ec5ff', N(a) + ' × ' + N(b))}${caja(170, c, x, '#ffb703', N(c) + ' × ' + N(x))}</svg><p>Los dos rectángulos tienen <b>la misma área</b>: si uno es más ancho, es más bajo.</p>`;
  }
  function pasosTres(t, a, b, c, x, m1, m2) {
    const q = esc(m1), w = esc(m2);
    if (t === 'd') { const u = b / a; return `<p>📈 Si sube «${q}», también sube «${w}»: es <b>directa</b>.</p><p>1. Multiplica en cruz: ${N(c)} × ${N(b)} ${ig(c * b)}</p><p>2. Divide por el que queda: ${N(c * b)} ÷ ${N(a)} <b>${ig(x)}</b></p><p>💡 Otra forma: calcula cuánto le toca a 1. ${N(b)} ÷ ${N(a)} ${ig(u)}` + (exacto(u) ? `, y ${N(u)} × ${N(c)} ${ig(x)}.</p>` : '. Como no es exacto, aquí conviene multiplicar primero.</p>'); }
    return `<p>📉 Si sube «${q}», baja «${w}»: es <b>inversa</b>.</p><p>1. Multiplica la fila que conoces completa: ${N(a)} × ${N(b)} ${ig(a * b)}</p><p>2. Divide por la cantidad nueva: ${N(a * b)} ÷ ${N(c)} <b>${ig(x)}</b></p>`;
  }
  function dibPct(k, p, y, x) {      // p: porcentaje; siempre dibuja sobre 100 cuadritos o una barra
    if (k === 'sube' || p > 100) {
      const base = 100, tot = k === 'sube' ? 100 + p : p, w = 304 / tot;
      const ex = k === 'sube' ? `+${N(p)} %` : `${N(p)} %`;
      return `<svg viewBox="0 0 320 62" role="img" aria-label="Barra de porcentaje"><rect x="8" y="8" width="${(base * w).toFixed(1)}" height="28" fill="#9ec5ff"/><rect x="${(8 + base * w).toFixed(1)}" y="8" width="${Math.max(2, (tot - base) * w).toFixed(1)}" height="28" fill="#ffb703"/><text x="8" y="56">100 %</text><text x="312" y="56" text-anchor="end" font-weight="700">${ex}</text></svg><p>${k === 'sube' ? 'Al 100 % que ya tenías se le suma el aumento.' : 'Más de 100 % es más que el total completo.'}</p>`;
    }
    const n = Math.round(p); let s = '';
    for (let i = 0; i < 100; i++) s += `<rect x="${(i % 10) * 16 + 1}" y="${Math.floor(i / 10) * 16 + 1}" width="14" height="14" rx="3" fill="${i < n ? (k === 'baja' ? '#ef476f' : '#ffb703') : k === 'baja' ? '#06d6a0' : '#dde8f6'}"/>`;
    return `<svg class="rt-cien" viewBox="0 0 160 160" role="img" aria-label="${n} de 100 cuadritos pintados">${s}</svg><p>${k === 'baja' ? `Rojo: ${N(p)} % que te rebajan. Verde: ${N(100 - p)} % que pagas.` : `${N(p)} de cada 100 cuadritos${exacto(p) && p % 1 === 0 ? '' : ' (dibujo redondeado)'}.`}</p>`;
  }
  function pasosPct(k, p, y, x) {
    if (k === 'de') return `<p>${N(p)} % quiere decir <b>${N(p)} de cada 100</b>.</p><p>1. Multiplica: ${N(y)} × ${N(p)} ${ig(y * p)}</p><p>2. Divide por 100: ${N(y * p)} ÷ 100 <b>${ig(x)}</b></p>` + ({10: '<p>💡 Atajo: el 10 % es dividir por 10.</p>', 20: '<p>💡 Atajo: el 20 % es dividir por 5.</p>', 25: '<p>💡 Atajo: el 25 % es la cuarta parte.</p>', 50: '<p>💡 Atajo: el 50 % es la mitad.</p>', 75: '<p>💡 Atajo: el 75 % es la mitad más la cuarta parte.</p>'}[p] || '');
    if (k === 'que') return `<p>El total (${N(y)}) es el 100 %.</p><p>1. Multiplica la parte por 100: ${N(p)} × 100 ${ig(p * 100)}</p><p>2. Divide por el total: ${N(p * 100)} ÷ ${N(y)} <b>${ig(x)} %</b></p>`;
    if (k === 'total') return `<p>Si ${N(y)} es el ${N(p)} %, busca cuánto es el 100 %.</p><p>1. Multiplica la parte por 100: ${N(y)} × 100 ${ig(y * 100)}</p><p>2. Divide por el porcentaje: ${N(y * 100)} ÷ ${N(p)} <b>${ig(x)}</b></p>`;
    const d = y * p / 100, b = k === 'baja';
    return `<p>1. Calcula el ${N(p)} % de ${N(y)}: ${N(y)} × ${N(p)} ÷ 100 ${ig(d)}</p><p>2. ${b ? 'Réstalo' : 'Súmalo'}: ${N(y)} ${b ? '−' : '+'} ${N(d)} <b>${ig(x)}</b></p><p>💡 Atajo: ${b ? `pagas el ${N(100 - p)} %` : `queda el ${N(100 + p)} %`}. ${N(y)} × ${N(b ? 100 - p : 100 + p)} ÷ 100 ${ig(x)}.</p>`;
  }

  // ---- Resolver ----
  let tipo = 'd';
  const EJ = {d: [['📓 Cuadernos', 'cuadernos', 'pesos', '3', '4.500', '8'], ['🥞 Receta', 'personas', 'gramos de harina', '4', '250', '10'], ['🗺️ Mapa', 'cm en el mapa', 'km reales', '2', '15', '7']],
    i: [['🎨 Pintores', 'pintores', 'días', '4', '6', '8'], ['🚌 Viaje', 'km por hora', 'horas', '60', '4', '80'], ['🐶 Comida', 'perros', 'días', '3', '20', '5']],
    p: [['🎒 Descuento', 'baja', '20', '25.000'], ['📝 Prueba', 'que', '18', '24'], ['🔋 Batería', 'de', '35', '4.000'], ['🏫 Curso', 'total', '40', '16'], ['🌱 Aumento', 'sube', '15', '60']]};
  const ETQ = {de: ['Porcentaje (%)', 'Número'], que: ['La parte', 'El total'], total: ['Porcentaje (%)', 'La parte'], baja: ['Descuento (%)', 'Precio'], sube: ['Aumento (%)', 'Número']};
  function ejemplo(i) {
    const e = EJ[tipo][i];
    if (tipo === 'p') { $('#rtk').value = e[1]; $('#rtp').value = e[2]; $('#rty').value = e[3]; }
    else { $('#rtm1').value = e[1]; $('#rtm2').value = e[2]; $('#rta').value = e[3]; $('#rtb').value = e[4]; $('#rtc').value = e[5]; }
    resolver();
  }
  function ponTipo(t) {
    tipo = t; box.querySelectorAll('#rttipos button').forEach(b => { b.classList.toggle('on', b.dataset.t === t); b.setAttribute('aria-pressed', b.dataset.t === t); });
    $('#rtf3').hidden = t === 'p'; $('#rtfp').hidden = t !== 'p';
    $('#rtej').innerHTML = '<span>Ejemplos:</span>' + EJ[t].map((e, i) => `<button type="button" data-e="${i}">${e[0]}</button>`).join('');
  }
  function resolver() {
    const falta = t => { $('#rtx').textContent = '?'; $('#rtbig').innerHTML = `<small>${t}</small>`; $('#rtdib').innerHTML = ''; $('#rtpasos').innerHTML = ''; };
    const k = $('#rtk').value; $('#rtl1').textContent = ETQ[k][0]; $('#rtl2').textContent = ETQ[k][1];
    const vs = (tipo === 'p' ? ['#rtp', '#rty'] : ['#rta', '#rtb', '#rtc']).map(s => leer($(s).value));
    if (vs.some(v => !Number.isFinite(v))) return falta('✏️ Escribe todos los números. Los decimales van con coma: 2,5.');
    if (vs.some(v => v <= 0)) return falta('✏️ Usa números mayores que 0.');
    if (vs.some(v => v > 1e9 || v < 1e-4)) return falta('✏️ Prueba con números entre 0,0001 y 1.000.000.000.');
    if (tipo === 'p') {
      const [p, y] = vs; if (k === 'baja' && p > 100) return falta('✏️ Un descuento no puede ser mayor que 100 %.');
      const x = pct[k](p, y), pp = k === 'que' ? x : p;
      const que = {de: `es el ${N(p)} % de ${N(y)}`, que: `es lo que representa ${N(p)} de ${N(y)}`, total: `es el total, si ${N(y)} es el ${N(p)} %`, baja: `pagas con ${N(p)} % de descuento`, sube: `queda con ${N(p)} % de aumento`}[k];
      $('#rtbig').innerHTML = `<strong>${exacto(x) ? '' : '≈ '}${N(x)}${k === 'que' ? ' %' : ''}</strong><small>${que}</small>`;
      $('#rtdib').innerHTML = dibPct(k, pp, y, x); $('#rtpasos').innerHTML = pasosPct(k, p, y, x); return;
    }
    const [a, b, c] = vs, x = tres(tipo, a, b, c), m1 = $('#rtm1').value.trim() || 'cantidad 1', m2 = $('#rtm2').value.trim() || 'cantidad 2';
    $('#rtx').textContent = (exacto(x) ? '' : '≈ ') + N(x);
    $('#rtbig').innerHTML = `<strong>${exacto(x) ? '' : '≈ '}${N(x)}</strong><small>${esc(m2)} para ${N(c)} ${esc(m1)}</small>`;
    $('#rtdib').innerHTML = dibTres(tipo, a, b, c, x, m1, m2); $('#rtpasos').innerHTML = pasosTres(tipo, a, b, c, x, m1, m2);
  }

  // ---- problemas ----
  const $$ = x => '$' + N(x);
  // [cantidad 1, cantidad 2, valores para 1, paso, texto]
  const DIR = [
    ['cuadernos', 'pesos', [600, 900, 1200, 1500], 50, (a, b, c) => `${a} cuadernos cuestan ${$$(b)}. ¿Cuánto cuestan ${c} cuadernos iguales?`],
    ['entradas', 'pesos', [2000, 2500, 3000, 3500], 100, (a, b, c) => `${a} entradas al museo cuestan ${$$(b)}. ¿Cuánto cuestan ${c} entradas?`],
    ['tazas de harina', 'sopaipillas', [6, 8, 10, 12], 1, (a, b, c) => `Con ${a} tazas de harina salen ${b} sopaipillas. ¿Cuántas salen con ${c} tazas?`],
    ['horas', 'km', [12, 14, 15, 18], 1, (a, b, c) => `Una ciclista recorre ${b} km en ${a} horas. Si no cambia la velocidad, ¿cuántos km recorre en ${c} horas?`],
    ['días', 'páginas', [8, 9, 12, 15], 1, (a, b, c) => `Leíste ${b} páginas en ${a} días. Si sigues igual, ¿cuántas páginas llevarás en ${c} días?`],
    ['minutos', 'litros', [6, 8, 9, 11], 1, (a, b, c) => `Una llave echa ${b} litros en ${a} minutos. ¿Cuántos litros echa en ${c} minutos?`],
    ['cm', 'km', [5, 10, 20, 25], 1, (a, b, c) => `En un mapa, ${a} cm son ${b} km de verdad. ¿Cuántos km son ${c} cm?`],
    ['personas', 'naranjas', [2, 3, 4, 5], 1, (a, b, c) => `Para dar jugo a ${a} personas se usan ${b} naranjas. ¿Cuántas se usan para ${c} personas?`]];
  // [cantidad 1, cantidad 2, totales, divisores, texto]
  const CH = [2, 3, 4, 5, 6, 8, 10, 12], INV = [
    ['pintores', 'días', [12, 24, 30, 36, 48], CH, (a, b, c) => `${a} pintores terminan un mural en ${b} días. Trabajando igual, ¿cuántos días demoran ${c} pintores?`],
    ['km por hora', 'horas', [240, 480], [40, 60, 80], (a, b, c) => `A ${a} km por hora, un bus demora ${b} horas en llegar. ¿Cuántas horas demora a ${c} km por hora?`],
    ['perros', 'días', [24, 30, 40, 60], CH, (a, b, c) => `Un saco de comida alcanza para ${a} perros durante ${b} días. ¿Cuántos días alcanza para ${c} perros?`],
    ['llaves', 'horas', [12, 24, 30, 40], CH, (a, b, c) => `${a} llaves iguales llenan una piscina en ${b} horas. ¿Cuántas horas demoran ${c} llaves?`],
    ['filas', 'estudiantes por fila', [24, 30, 36, 40], CH, (a, b, c) => `Un curso se ordena en ${a} filas de ${b} estudiantes. Si arman ${c} filas iguales, ¿cuántos quedan en cada fila?`],
    ['niños', 'dulces para cada uno', [24, 40, 48, 60], CH, (a, b, c) => `Una bolsa de dulces alcanza para ${a} niños, con ${b} para cada uno. Si en vez de eso son ${c} niños, ¿cuántos le tocan a cada uno?`]];
  const mcd = (a, b) => b ? mcd(b, a % b) : a;
  function proDirecta(f, n) {
    const [m1, m2, us, paso, txt] = f; let a, b, c;
    if (n < 3) { const u = uno(us); a = R(2, n === 1 ? 5 : 6); do c = n === 1 ? a * R(2, 4) : R(2, 12); while (c === a || (n === 2 && c % a === 0)); b = a * u; }
    else {                           // el valor de 1 no es entero, pero el resultado sí
      const g = paso > 1 ? 3 : uno([2, 3, 4]); let i, j, q; do { i = R(1, 4); j = R(1, 5); } while (i === j);
      do q = paso * R(Math.ceil(us[0] * g / paso), Math.floor(us[3] * g / paso)); while (mcd(q, g) !== 1 && q % g === 0);
      a = g * i; c = g * j; b = q * i;
    }
    return {k: 'd', a, b, c, x: tres('d', a, b, c), m1, m2, pre: m2 === 'pesos' ? '$' : '', suf: m2 === 'pesos' ? '' : m2, txt: txt(a, b, c)};
  }
  function proInversa(f, n) {
    const [m1, m2, ts, ds, txt] = f; let t, a, c, ok = [];
    do { t = uno(ts); ok = ds.filter(d => t % d === 0 && t / d >= 2); a = uno(ok); c = uno(ok); } while (a === c || (n === 2 && Math.max(a, c) % Math.min(a, c) && Math.random() < .5));
    return {k: 'i', a, b: t / a, c, x: t / c, m1, m2, pre: '', suf: m2, txt: txt(a, t / a, c)};
  }
  const listaTres = n => { const d = mezclar(DIR), i = mezclar(INV), nd = n === 1 ? 10 : 5, out = [];
    for (let j = 0; j < nd; j++) out.push(proDirecta(d[j % d.length], n)); for (let j = 0; j < PREGS - nd; j++) out.push(proInversa(i[j % i.length], n));
    return n === 1 ? out : mezclar(out); };

  // porcentajes: [tipo, prefijo, sufijo, mínimo, máximo, múltiplo de, texto(p, y, x)]
  const PCT = [
    ['de', '', 'estudiantes', 20, 40, 1, (p, y) => `En un curso de ${y} estudiantes, el ${p} % juega fútbol. ¿Cuántos juegan fútbol?`],
    ['de', '', 'páginas', 80, 300, 1, (p, y) => `Un libro tiene ${y} páginas y ya leíste el ${p} %. ¿Cuántas páginas leíste?`],
    ['de', '', 'kilos', 100, 600, 1, (p, y) => `El colegio juntó ${y} kilos de reciclaje. El ${p} % son botellas. ¿Cuántos kilos son de botellas?`],
    ['de', '$', '', 2000, 20000, 1000, (p, y) => `Tienes ${$$(y)} y guardas el ${p} % en tu alcancía. ¿Cuánto guardas?`],
    ['que', '', '%', 20, 50, 1, (p, y, x) => `De ${y} preguntas de una prueba, respondiste bien ${x}. ¿Qué porcentaje es?`],
    ['que', '', '%', 20, 60, 1, (p, y, x) => `Pateaste ${y} penales e hiciste ${x} goles. ¿Qué porcentaje fue gol?`],
    ['que', '', '%', 40, 200, 1, (p, y, x) => `De ${y} árboles que plantaron, ${x} son quillayes. ¿Qué porcentaje es?`],
    ['baja', '$', '', 5000, 40000, 1000, (p, y) => `Una mochila cuesta ${$$(y)} y tiene ${p} % de descuento. ¿Cuánto pagas?`],
    ['baja', '$', '', 4000, 30000, 1000, (p, y) => `Un juego de mesa de ${$$(y)} está con ${p} % de descuento. ¿Cuánto pagas?`],
    ['sube', '', 'cm', 20, 200, 1, (p, y) => `Una planta medía ${y} cm y creció un ${p} %. ¿Cuántos cm mide ahora?`],
    ['sube', '$', '', 2000, 20000, 1000, (p, y) => `Una entrada costaba ${$$(y)} y subió un ${p} %. ¿Cuánto cuesta ahora?`],
    ['total', '', 'estudiantes', 20, 45, 1, (p, y, x) => `${x} estudiantes son el ${p} % de un curso. ¿Cuántos hay en todo el curso?`],
    ['total', '', 'páginas', 80, 300, 1, (p, y, x) => `Leíste ${x} páginas y eso es el ${p} % del libro. ¿Cuántas páginas tiene el libro?`]];
  function proPct(f, n) {            // y: el total; x: la parte (siempre enteros)
    const [k, pre, suf, lo, hi, mul, txt] = f, ps = n === 1 ? [10, 20, 25, 50] : [5, 10, 15, 20, 25, 30, 40, 60, 70, 75, 80, 90].filter(p => k !== 'sube' && k !== 'baja' || p <= 60);
    for (;;) {
      const p = uno(ps), m = Math.max(mul, 100 / mcd(p, 100)), y = m * R(Math.ceil(lo / m), Math.floor(hi / m)), x = y * p / 100;
      if (y < lo || y > hi || x < 2 || x % 1) continue;
      const u = {de: p, que: x, total: p, baja: p, sube: p}[k], v = k === 'total' ? x : y;
      return {k, p: u, y: v, pct: p, x: pct[k](u, v), pre, suf, txt: txt(p, y, x)};
    }
  }
  const listaPct = n => { const de = k => mezclar(PCT.filter(f => f[0] === k)), plan = [null, ['de', 'de', 'de', 'de', 'de', 'de', 'baja', 'baja', 'baja', 'baja'], ['de', 'de', 'de', 'que', 'que', 'que', 'baja', 'baja', 'sube', 'sube'], ['de', 'que', 'que', 'que', 'baja', 'baja', 'sube', 'sube', 'total', 'total']][n], c = {}, b = {};
    const out = plan.map(k => { b[k] = b[k] || de(k); c[k] = (c[k] || 0) + 1; return proPct(b[k][(c[k] - 1) % b[k].length], n); });
    return n === 1 ? out : mezclar(out); };

  // ¿directa, inversa o ninguna? [frase, respuesta, por qué]
  const FR = [
    ['Kilos de pan que compras y dinero que pagas', 'd', 'El doble de pan cuesta el doble.'],
    ['Horas que avanza un tren a la misma velocidad y km que recorre', 'd', 'En el doble de horas recorre el doble de km.'],
    ['Personas invitadas y vasos que necesitas (2 por persona)', 'd', 'Con el doble de personas necesitas el doble de vasos.'],
    ['Litros de pintura y metros de muro que alcanzas a pintar', 'd', 'Con el doble de pintura cubres el doble de muro.'],
    ['Cajas de lápices iguales y cantidad total de lápices', 'd', 'El doble de cajas trae el doble de lápices.'],
    ['Minutos con la llave abierta y litros de agua que salen', 'd', 'En el doble de tiempo sale el doble de agua.'],
    ['Queques que haces y huevos que usas', 'd', 'Para el doble de queques usas el doble de huevos.'],
    ['Vueltas de una rueda y distancia que avanza la bicicleta', 'd', 'Con el doble de vueltas avanza el doble.'],
    ['Hojas que imprimes y tinta que se gasta (hojas iguales)', 'd', 'El doble de hojas gasta el doble de tinta.'],
    ['Pintores que trabajan y días que demoran en pintar una casa', 'i', 'Con el doble de pintores demoran la mitad.'],
    ['Velocidad del bus y horas que demora el mismo viaje', 'i', 'Al doble de velocidad demora la mitad.'],
    ['Amigos que se reparten una pizza y tamaño del trozo de cada uno', 'i', 'Con el doble de amigos, a cada uno le toca la mitad.'],
    ['Animales que comen de un saco y días que dura el saco', 'i', 'Con el doble de animales dura la mitad.'],
    ['Llaves abiertas y tiempo que demora en llenarse un estanque', 'i', 'Con el doble de llaves demora la mitad.'],
    ['Filas en que se ordena un curso y estudiantes por fila', 'i', 'Con el doble de filas queda la mitad en cada una.'],
    ['Páginas que lees por día y días que demoras en terminar un libro', 'i', 'Si lees el doble por día, demoras la mitad.'],
    ['Tamaño del vaso y vasos que llenas con una misma jarra', 'i', 'Con vasos del doble de tamaño llenas la mitad.'],
    ['Dinero que ahorras por semana y semanas para juntar $20.000', 'i', 'Si ahorras el doble, demoras la mitad.'],
    ['Edad de una persona y su estatura', 'n', 'A los 20 años nadie mide el doble que a los 10.'],
    ['Número de zapato y nota en matemáticas', 'n', 'Una cosa no tiene relación con la otra.'],
    ['Cantidad de músicos y minutos que dura la canción', 'n', 'La canción dura lo mismo con 2 o con 10 músicos.'],
    ['Poleras tendidas al sol y horas que demoran en secarse', 'n', 'Se secan todas a la vez: 10 poleras demoran casi lo mismo que 2.'],
    ['Lado de un cuadrado y su área', 'n', 'Con el doble de lado, el área es 4 veces más grande, no el doble.'],
    ['Tu edad y la edad de tu hermana', 'n', 'Las dos suben 1 por año, pero cuando tú tengas el doble, tu hermana no tendrá el doble.']];
  const RT = {d: '📈 Directa', i: '📉 Inversa', n: '🚫 Ninguna'};
  const listaTipo = (n, q = PREGS) => { const de = k => mezclar(FR.filter(f => f[1] === k)), t = n === 3 ? Math.round(q * .3) : 0, d = Math.ceil((q - t) / 2);
    return mezclar([...de('d').slice(0, d), ...de('i').slice(0, q - t - d), ...de('n').slice(0, t)]).map(f => ({k: 't', txt: f[0], r: f[1], pq: f[2]})); };

  // ---- juego ----
  let J = null, espera = null;
  const ver = (ids, v) => ids.split(' ').forEach(id => { $('#rt' + id).hidden = !v; });
  function marcar() {
    box.querySelectorAll('#rtmodos button').forEach(b => { const x = b.dataset.m === st.modo; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    box.querySelectorAll('#rtniveles button').forEach(b => { const x = +b.dataset.n === st.nivel; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    $('#rtsnd').textContent = st.sonido ? '🔊' : '🔇'; $('#rtsnd').setAttribute('aria-pressed', st.sonido); $('#rtniveles').hidden = st.modo === 'resolver';
  }
  function irResolver() { clearTimeout(espera); J = null; st.modo = 'resolver'; guardar(); marcar(); ver('juego fin', false); ver('res', true); resolver(); }
  function empezar() {
    clearTimeout(espera); guardar(); marcar();
    J = {modo: st.modo, nivel: st.nivel, i: 0, est: 0, lista: st.modo === 'tipo' ? listaTipo(st.nivel) : st.modo === 'tres' ? listaTres(st.nivel) : listaPct(st.nivel)};
    ver('res fin', false); ver('juego', true); pregunta();
  }
  const tabla = p => `<div class="rt-mini"><b>${esc(p.m1)}</b><i></i><b>${esc(p.m2)}</b><span>${N(p.a)}</span><i>➜</i><span>${N(p.b)}</span><span>${N(p.c)}</span><i>➜</i><span class="q">?</span></div>`;
  function pregunta() {
    const p = J.p = J.lista[J.i], t = J.modo === 'tipo'; J.bloq = false; J.int = 0;
    $('#rtnum').textContent = `Pregunta ${J.i + 1} de ${PREGS}`; $('#rtest').textContent = '⭐ ' + J.est; $('#rtmeter').style.width = J.i / PREGS * 100 + '%';
    $('#rtfb').textContent = ''; $('#rtfb').className = 'k-fb'; $('#rtdib2').innerHTML = ''; $('#rtpista').innerHTML = '';
    $('#rtq').innerHTML = t ? `<small>¿Cómo se relacionan?</small>${esc(p.txt)}` : esc(p.txt);
    $('#rtmini').innerHTML = J.modo === 'tres' && J.nivel < 3 ? tabla(p) : '';
    ver('elige', t); ver('form', !t); ver('verpista', true); ver('sig', false);
    if (t) { $('#rtelige').innerHTML = ['d', 'i', ...(J.nivel === 3 ? ['n'] : [])].map(k => `<button type="button" data-r="${k}">${RT[k]}</button>`).join(''); if (J.nivel === 1) ayuda(); }
    else { $('#rtin').value = ''; $('#rtin').disabled = false; $('#rtpre').textContent = p.pre; $('#rtsuf').textContent = p.suf; }
  }
  function ayuda() {
    const p = J.p; let h;
    if (p.k === 't') h = '<p>🔎 Imagina que la primera cantidad sube al <b>doble</b>. ¿Qué pasa con la otra?</p><p>📈 También sube al doble: directa. 📉 Baja a la mitad: inversa.' + (J.nivel === 3 ? ' 🚫 No pasa ninguna de las dos: ninguna.' : '') + '</p>';
    else if (p.k === 'd' || p.k === 'i') { $('#rtmini').innerHTML = tabla(p); h = `<p>🔎 Si sube «${esc(p.m1)}», ¿sube o baja «${esc(p.m2)}»?</p><p>📈 Si sube: multiplica en cruz (${N(p.c)} × ${N(p.b)}) y divide por ${N(p.a)}.</p><p>📉 Si baja: multiplica la primera fila (${N(p.a)} × ${N(p.b)}) y divide por ${N(p.c)}.</p>`; }
    else h = {de: `<p>🔎 Multiplica ${N(p.y)} por ${N(p.p)} y divide por 100.</p>`, que: '<p>🔎 Multiplica la parte por 100 y divide por el total.</p>', total: '<p>🔎 Te dan la parte y buscas el 100 %: multiplica la parte por 100 y divide por el porcentaje.</p>',
      baja: `<p>🔎 Primero calcula cuánto es el ${N(p.p)} % de ${N(p.y)}. Después réstalo.</p>`, sube: `<p>🔎 Primero calcula cuánto es el ${N(p.p)} % de ${N(p.y)}. Después súmalo.</p>`}[p.k];
    $('#rtpista').innerHTML = h; ver('verpista', false);
  }
  function cerrar(ok, mal) {
    const p = J.p; J.bloq = true; ver('verpista', false); $('#rtmeter').style.width = (J.i + 1) / PREGS * 100 + '%';
    if (ok) { J.est++; $('#rtest').textContent = '⭐ ' + J.est; $('#rtfb').className = 'k-fb bien'; $('#rtfb').textContent = uno(['⭐ ¡Muy bien!', '⭐ ¡Correcto!', '⭐ ¡Excelente!', '⭐ ¡Lo lograste!']); tono([660, 880]); $('#rtpista').innerHTML = p.k === 't' ? `<p>${esc(p.pq)}</p>` : ''; espera = setTimeout(avanzar, p.k === 't' ? 2200 : 1500); return; }
    $('#rtfb').className = 'k-fb mal'; $('#rtfb').textContent = mal; tono([300, 220], .2); ver('sig', true);
    if (p.k === 't') { $('#rtpista').innerHTML = `<p>${esc(p.pq)}</p>`; return; }
    const es3 = p.k === 'd' || p.k === 'i';
    $('#rtdib2').innerHTML = es3 ? dibTres(p.k, p.a, p.b, p.c, p.x, p.m1, p.m2) : dibPct(p.k, p.pct, p.y, p.x);
    $('#rtpista').innerHTML = es3 ? pasosTres(p.k, p.a, p.b, p.c, p.x, p.m1, p.m2) : pasosPct(p.k, p.p, p.y, p.x);
  }
  function revisar() {
    if (!J || J.bloq || J.modo === 'tipo') return; const p = J.p, v = leer($('#rtin').value), fb = $('#rtfb');
    if (!Number.isFinite(v)) { fb.className = 'k-fb'; fb.textContent = '✏️ Escribe un número.'; return; }
    const ok = Math.abs(v - p.x) < 1e-6; J.int++;
    if (!ok && J.int < 2) { ayuda(); fb.className = 'k-fb mal'; fb.textContent = '🤏 Todavía no. Mira la pista y prueba otra vez.'; tono([300], .2); $('#rtin').select(); return; }
    $('#rtin').disabled = true; cerrar(ok, `❌ Era ${p.pre}${N(p.x)}${p.suf ? ' ' + p.suf : ''}. ¡Mira cómo sale!`);
  }
  function elegir(b) {
    if (!J || J.bloq) return; const ok = b.dataset.r === J.p.r;
    box.querySelectorAll('#rtelige button').forEach(x => { x.disabled = true; if (x.dataset.r === J.p.r) x.classList.add('bien'); }); if (!ok) b.classList.add('mal');
    cerrar(ok, '❌ Era ' + RT[J.p.r].slice(3).toLowerCase() + '.');
  }
  function avanzar() { clearTimeout(espera); if (!J) return; J.i++; if (J.i >= PREGS) fin(); else pregunta(); }
  function fin() {
    const est = J.est, k = J.modo + ':' + J.nivel, antes = st.rec[k], nuevo = !Number.isFinite(antes) || est > antes;
    if (nuevo) st.rec[k] = est; st.total += est; guardar(); ver('juego', false); ver('fin', true);
    $('#rttrofeo').textContent = est === PREGS ? '🏆' : est >= 8 ? '🥇' : est >= 5 ? '🥈' : '🌱';
    $('#rtfintxt').textContent = est === PREGS ? '¡Perfecto!' : est >= 8 ? '¡Muy bien!' : est >= 5 ? '¡Bien! Sigue practicando' : '¡A seguir practicando, tú puedes!';
    $('#rtestrellas').innerHTML = Array.from({length: PREGS}, (_, i) => `<span>${i < est ? '⭐' : '☆'}</span>`).join('');
    $('#rtfinsub').textContent = `Ganaste ${est} de ${PREGS} estrellas.` + (nuevo && Number.isFinite(antes) ? ' ¡Nuevo récord! 🎉' : !nuevo ? ` Tu récord en este nivel es ${antes}.` : '') + (est >= 9 && J.nivel < 3 ? ' ¿Te atreves con el nivel siguiente?' : '') + ` Llevas ${st.total} ${st.total === 1 ? 'estrella' : 'estrellas'} en total.`;
    if (est >= 8) tono([523, 659, 784, 1046]);
  }

  // ---- imprimir ----
  function hoja(n) {
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    const t = listaTipo(n, 5), r = mezclar(listaTres(n)).slice(0, 5), p = mezclar(listaPct(n)).slice(0, 5), li = (a, f) => a.map(x => `<li>${f(x)}</li>`).join('');
    const res = x => `<b>${x.pre}${N(x.x)}${x.suf ? ' ' + x.suf : ''}</b>`;
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Hoja: regla de tres y porcentajes</title><style>body{font:16px/1.4 Arial,Helvetica,sans-serif;color:#111;margin:22px}h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:16px 0 6px}li{margin:0 0 8px;break-inside:avoid}.e li{margin-bottom:46px}.sol{page-break-before:always}.pie{font-size:12px;color:#666}</style></head><body>
      <h1>Regla de tres y porcentajes</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p>
      <h2>1. ¿Directa${n === 3 ? ', inversa o ninguna' : ' o inversa'}? Escríbelo al lado.</h2><ol>${li(t, x => esc(x.txt) + ': ______________')}</ol>
      <h2>2. Resuelve con regla de tres.</h2><ol class="e">${li(r, x => esc(x.txt))}</ol><h2>3. Resuelve los porcentajes.</h2><ol class="e">${li(p, x => esc(x.txt))}</ol>
      <div class="sol"><h1>Respuestas</h1><h2>1.</h2><ol>${li(t, x => `<b>${RT[x.r].slice(3)}</b>. ${esc(x.pq)}`)}</ol><h2>2.</h2><ol>${li(r, x => `${res(x)} (${x.k === 'd' ? `directa: ${N(x.c)} × ${N(x.b)} ÷ ${N(x.a)}` : `inversa: ${N(x.a)} × ${N(x.b)} ÷ ${N(x.c)}`})`)}</ol><h2>3.</h2><ol>${li(p, res)}</ol></div>
      <p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/regla-de-tres-y-porcentajes.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  }

  // ---- eventos ----
  const alTocar = (id, sel, fn) => $(id).addEventListener('click', e => { const b = e.target.closest(sel); if (b && !b.disabled) fn(b); });
  alTocar('#rtmodos', 'button', b => { st.modo = b.dataset.m; if (st.modo === 'resolver') irResolver(); else empezar(); });
  alTocar('#rtniveles', 'button', b => { st.nivel = +b.dataset.n; empezar(); });
  alTocar('#rttipos', 'button', b => { ponTipo(b.dataset.t); ejemplo(0); });
  alTocar('#rtej', 'button', b => ejemplo(+b.dataset.e));
  alTocar('#rtelige', 'button', elegir);
  alTocar('#rthojas', '[data-h]', b => hoja(+b.dataset.h));
  $('#rtres').addEventListener('input', resolver);
  $('#rtform').addEventListener('submit', e => { e.preventDefault(); revisar(); });
  $('#rtverpista').addEventListener('click', () => { if (J && !J.bloq) ayuda(); });
  $('#rtsig').addEventListener('click', avanzar); $('#rtotra').addEventListener('click', empezar); $('#rtvolver').addEventListener('click', irResolver);
  $('#rtsnd').addEventListener('click', () => { st.sonido = !st.sonido; guardar(); marcar(); });
  $('#rtfull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen(); } catch (e) {} });

  ponTipo('d'); ejemplo(0);
  if (st.modo === 'resolver') irResolver(); else empezar();
  box.dataset.ok = '1';
})();
