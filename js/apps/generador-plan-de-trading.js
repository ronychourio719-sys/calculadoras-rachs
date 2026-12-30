// App: Generador de plan de trading (Calculadoras RACHS)
(() => {
  const box = document.querySelector('[data-app="generador-plan-de-trading"]'); if (!box) return;
  const $ = s => box.querySelector(s), $$ = s => [...box.querySelectorAll(s)], f = $('#ptf'), KEY = 'rachs-app-plan', KEYH = 'rachs-app-plan-hoy';
  const nf = (x, d = 2) => x.toLocaleString('es-CL', {maximumFractionDigits: d});
  const usd = x => 'US$' + x.toLocaleString('es-CL', {minimumFractionDigits: Math.abs(x) % 1 > .004 && Math.abs(x) % 1 < .996 ? 2 : 0, maximumFractionDigits: 2});
  const sR = x => (x > 0 ? '+' : x < 0 ? '−' : '') + nf(Math.abs(x)) + 'R', cen = x => Math.round(x * 100) / 100;
  const pl = (k, s, p) => nf(k, 0) + ' ' + (k === 1 ? s : p);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const MER = [['MGC', 'Micro Oro', 10], ['GC', 'Oro', 100], ['MES', 'Micro S&P 500', 5], ['ES', 'S&P 500', 50], ['MNQ', 'Micro Nasdaq', 2], ['NQ', 'Nasdaq', 20], ['MYM', 'Micro Dow', .5], ['YM', 'Dow', 5], ['MCL', 'Micro Petróleo', 100], ['CL', 'Petróleo', 1000], ['otro', 'Otro mercado', 1]];
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'], ORD = [1, 2, 3, 4, 5, 6, 0];
  const REG = {
    ent: ['El precio llegó a un nivel que marqué antes de la sesión', 'La vela cerró y confirmó mi idea', 'Voy a favor de la tendencia del gráfico mayor', 'Mi stop queda detrás de una zona clara', 'No hay una noticia importante en los próximos 15 minutos', 'Puedo explicar la entrada en una frase'],
    dis: ['No alejo el stop una vez que entré', 'No subo el tamaño para recuperar una pérdida', 'No agrego contratos a una operación que va perdiendo', 'Si toco un tope, cierro la plataforma hasta el otro día', 'Anoto cada operación apenas la cierro', 'No cambio este plan durante la sesión']};
  const DEF = () => ({v: {mer: 'MGC', val: '10', ini: '11:30', fin: '13:30', cta: '10000', rie: '0.5', stp: '5', rr: '2', max: '3', par: '2', dia: '2', sem: '5'}, dias: [1, 2, 3, 4, 5],
    ent: REG.ent.map((t, i) => ({t, on: [0, 1, 3, 4].includes(i)})), dis: REG.dis.map((t, i) => ({t, on: i < 5}))});
  let st = DEF(), paso = 0, hoy = {log: {}, chk: []}, R = null;

  const leeLS = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const lista = (a, d) => Array.isArray(a) ? a.filter(x => x && typeof x.t === 'string').slice(0, 14).map(x => ({t: x.t.slice(0, 90), on: !!x.on, mia: !!x.mia})) : d;
  const g = leeLS(KEY); if (g && g.v) { const d = DEF(); for (const k in d.v) if (typeof g.v[k] === 'string') d.v[k] = g.v[k];
    if (!MER.some(m => m[0] === d.v.mer)) d.v.mer = 'otro';
    st = {v: d.v, dias: Array.isArray(g.dias) ? g.dias.filter(x => ORD.includes(x)) : d.dias, ent: lista(g.ent, d.ent), dis: lista(g.dis, d.dis)}; }
  const h0 = leeLS(KEYH); if (h0 && h0.log && typeof h0.log === 'object') { for (const k in h0.log) if (Array.isArray(h0.log[k])) hoy.log[k] = h0.log[k].filter(Number.isFinite); if (Array.isArray(h0.chk)) hoy.chk = h0.chk; if (h0.dia) hoy.dia = h0.dia; }
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const guardarHoy = () => { try { localStorage.setItem(KEYH, JSON.stringify(hoy)); } catch (e) {} };

  // ---- cálculos ----
  const min = s => { const m = /^(\d\d):(\d\d)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : NaN; };
  function analizar() {
    const v = {}; for (const k in st.v) v[k] = ['mer', 'ini', 'fin'].includes(k) ? st.v[k] : parseFloat(st.v[k]);
    const mal = (t, p) => ({err: t, paso: p}), ent = v.max >= 1 && v.max <= 100 && v.max % 1 === 0;
    if (!(v.val > 0)) return mal('Escribe cuánto vale 1 punto por contrato.', 0);
    if (Number.isNaN(min(v.ini)) || Number.isNaN(min(v.fin))) return mal('Completa la hora en que empiezas y la hora en que paras.', 0);
    if (v.ini === v.fin) return mal('La hora de inicio y la de término son iguales. Cambia una.', 0);
    if (!st.dias.length) return mal('Elige al menos un día para operar.', 0);
    if (!(v.cta > 0)) return mal('Escribe el tamaño de tu cuenta en dólares.', 1);
    if (!(v.rie > 0 && v.rie <= 100)) return mal('El riesgo por operación debe ser mayor que 0 y hasta 100 %.', 1);
    if (!(v.stp > 0)) return mal('Escribe tu stop habitual en puntos.', 1);
    if (!(v.rr > 0)) return mal('Escribe tu objetivo mínimo en R (por ejemplo 2).', 1);
    if (!ent) return mal('El máximo de operaciones al día va en números enteros, entre 1 y 100.', 1);
    if (!(v.par >= 1 && v.par % 1 === 0)) return mal('Las pérdidas seguidas van en números enteros, desde 1.', 1);
    if (!(v.dia > 0) || !(v.sem > 0)) return mal('Escribe tu tope de pérdida del día y de la semana en R.', 1);
    const r = v.cta * v.rie / 100, porC = v.stp * v.val, c = Math.floor(r / porC + 1e-9);
    const o = {v, r, porC, c, dia: v.dia * r, sem: v.sem * r, diaP: v.dia * v.rie, be: 100 / (1 + v.rr), racha: 100 * (1 - Math.pow(1 - v.rie / 100, 10)), av: []};
    const m = MER.find(x => x[0] === v.mer); o.mer = v.mer === 'otro' ? 'Otro mercado' : m[0] + ' (' + m[1] + ')'; o.noche = min(v.fin) < min(v.ini);
    o.ent = st.ent.filter(x => x.on).map(x => x.t); o.dis = st.dis.filter(x => x.on).map(x => x.t);
    const a = (n, t) => o.av.push([n, t]);
    if (c < 1) a(2, 'Con este stop, 1 contrato arriesga ' + usd(porC) + ' y tu plan permite ' + usd(r) + '. Usa un contrato más chico o un stop más corto que tenga sentido, o no operes.');
    if (v.rie > 2) a(2, 'Arriesgar ' + nf(v.rie) + ' % por operación es muy alto: 10 pérdidas seguidas bajarían la cuenta ' + nf(o.racha, 1) + ' %.');
    else if (v.rie > 1) a(1, 'Con ' + nf(v.rie) + ' % por operación, 10 pérdidas seguidas bajarían la cuenta ' + nf(o.racha, 1) + ' %. Piensa si lo aguantas.');
    if (o.diaP > 5) a(2, 'Tu tope del día equivale a ' + nf(o.diaP) + ' % de la cuenta. Un solo mal día haría mucho daño.');
    else if (o.diaP > 3) a(1, 'Tu tope del día equivale a ' + nf(o.diaP) + ' % de la cuenta. Es alto para un solo día.');
    if (v.sem < v.dia) a(2, 'El tope de la semana es menor que el del día: se cortaría antes el de la semana. Súbelo o baja el del día.');
    if (v.dia > v.max) a(1, 'Tu tope del día (' + nf(v.dia) + 'R) no se alcanza con ' + pl(v.max, 'operación', 'operaciones') + ' de 1R. Quien te frena es el máximo de operaciones.');
    else if (v.dia < 1) a(1, 'Tu tope del día es menor que 1R: una sola pérdida normal ya lo pasa.');
    if (v.par > v.max) a(1, 'Pones ' + pl(v.par, 'pérdida seguida', 'pérdidas seguidas') + ' como freno, pero solo haces ' + pl(v.max, 'operación', 'operaciones') + ' al día. Esa regla nunca se activa.');
    if (v.rr < 1) a(1, 'Buscas ganar menos de lo que arriesgas: necesitas acertar más de ' + nf(o.be, 1) + ' % solo para no perder.');
    if (o.ent.length < 2) a(1, 'Tienes ' + (o.ent.length ? 'una sola regla' : 'cero reglas') + ' de entrada. Con al menos 2 es más difícil entrar por impulso.');
    if (o.ent.length > 7) a(1, 'Son muchas reglas de entrada (' + o.ent.length + '). Deja las que de verdad vas a revisar en vivo.');
    if (!o.dis.length) a(1, 'Elige al menos un compromiso de disciplina en el paso 4.');
    o.luz = Math.max(0, ...o.av.map(x => x[0]));
    return o;
  }
  const horario = o => o.v.ini + ' a ' + o.v.fin + (o.noche ? ' (del día siguiente)' : '');
  const diasTxt = () => ORD.filter(d => st.dias.includes(d)).map(d => DIAS[d]).join(', ');

  // ---- armar el plan ----
  const filas = r => r.map(x => '<div><small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b></div>').join('');
  function pintar() {
    R = analizar(); const ok = !R.err, luz = $('#ptluz');
    luz.className = 'cf-luz ' + (ok ? ['verde', 'amarillo', 'rojo'][R.luz] : 'rojo');
    luz.textContent = !ok ? '⚠️ Falta un dato' : ['🟢 Tus reglas calzan entre sí', '🟡 Hay algo para revisar', '🔴 Hay una regla que corregir'][R.luz];
    $('#ptbig').textContent = ok ? usd(R.r) : '—'; $('#ptsub').textContent = ok ? 'máximo por operación (1R) · ' + pl(R.c, 'contrato', 'contratos') : '';
    $('#ptrows').innerHTML = ok ? filas([['Tope del día', nf(R.v.dia) + 'R · ' + usd(R.dia)], ['Tope de la semana', nf(R.v.sem) + 'R · ' + usd(R.sem)], ['Riesgo por contrato', usd(R.porC)], ['Horario', horario(R)],
      ['Acierto mínimo para no perder', nf(R.be, 1) + ' %'], ['10 pérdidas seguidas', '−' + nf(R.racha, 1) + ' % de la cuenta']]) : '';
    $('#ptav').innerHTML = ok ? R.av.map(x => '<li class="n' + x[0] + '">' + esc(x[1]) + '</li>').join('') : '<li class="n2">' + esc(R.err) + ' Está en el paso ' + (R.paso + 1) + '.</li>';
    $('#ptprint').disabled = $('#ptcopy').disabled = !ok; box.dataset.ok = '1';
  }
  function verPaso(p) { paso = p; $$('[data-p]').forEach(x => { x.hidden = +x.dataset.p !== p; });
    $$('[data-paso]').forEach(b => { const on = +b.dataset.paso === p; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    $('#ptant').disabled = p === 0; $('#ptsig').textContent = p === 3 ? 'Ver mi plan ↓' : 'Siguiente →'; }
  const casilla = (x, k, i) => `<div class="pt-item${x.on ? ' on' : ''}"><button type="button" data-k="${k}" data-i="${i}" aria-pressed="${x.on}"><i aria-hidden="true">${x.on ? '✓' : ''}</i><span>${esc(x.t)}</span></button>${x.mia ? `<button type="button" class="pt-x" data-del="${k}" data-i="${i}" aria-label="Borrar regla">✕</button>` : ''}</div>`;
  const listas = () => { for (const k of ['ent', 'dis']) $('#pt' + k).innerHTML = st[k].map((x, i) => casilla(x, k, i)).join(''); };
  const dibDias = () => { $('#ptdias').innerHTML = ORD.map(d => `<button type="button" data-d="${d}" class="${st.dias.includes(d) ? 'on' : ''}" aria-pressed="${st.dias.includes(d)}">${DIAS[d]}</button>`).join(''); };
  const llenar = () => { for (const k in st.v) f.elements[k].value = st.v[k]; dibDias(); listas(); };
  const cambio = () => { guardar(); pintar(); };

  $('#ptmer').innerHTML = MER.map(m => `<option value="${m[0]}">${m[0] === 'otro' ? 'Otro (escribe el valor del punto)' : esc(m[0] + ' · ' + m[1])}</option>`).join('');
  f.addEventListener('submit', e => e.preventDefault());
  f.addEventListener('input', e => { const k = e.target.name; if (!k) return; st.v[k] = e.target.value;
    if (k === 'mer' && e.target.value !== 'otro') { st.v.val = String(MER.find(m => m[0] === e.target.value)[2]); f.elements.val.value = st.v.val; } cambio(); });
  $('#ptdias').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const d = +b.dataset.d;
    st.dias = st.dias.includes(d) ? st.dias.filter(x => x !== d) : [...st.dias, d]; dibDias(); cambio(); $(`[data-d="${d}"]`).focus(); });
  for (const k of ['ent', 'dis']) {
    $('#pt' + k).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i;
      if (b.dataset.del) st[k].splice(i, 1); else st[k][i].on = !st[k][i].on; listas(); cambio(); const q = $(`#pt${k} [data-k][data-i="${i}"]`); if (q) q.focus(); });
    const inp = $('#pt' + k + 'x'), mas = () => { const t = inp.value.trim().replace(/\s+/g, ' '); if (!t) { inp.focus(); return; }
      if (st[k].length >= 14) { inp.value = ''; inp.placeholder = 'Ya tienes muchas: borra una'; return; }
      const ya = st[k].find(x => x.t.toLowerCase() === t.toLowerCase()); if (ya) ya.on = true; else st[k].push({t, on: true, mia: true}); inp.value = ''; listas(); cambio(); };
    $(`[data-mas="${k}"]`).addEventListener('click', mas); inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); mas(); } });
  }
  $$('[data-paso]').forEach(b => b.addEventListener('click', () => verPaso(+b.dataset.paso)));
  $('#ptant').addEventListener('click', () => verPaso(Math.max(0, paso - 1)));
  $('#ptsig').addEventListener('click', () => { if (paso < 3) verPaso(paso + 1); else $('#ptluz').scrollIntoView({block: 'center', behavior: 'smooth'}); });
  $('#ptreset').addEventListener('click', () => { if (!confirm('¿Borrar tus reglas y volver al ejemplo?')) return; st = DEF(); llenar(); verPaso(0); cambio(); });

  // ---- texto e impresión ----
  const secciones = o => [
    ['Qué y cuándo opero', ['Mercado: ' + o.mer, 'Días: ' + diasTxt(), 'Horario: ' + horario(o)]],
    ['Mi riesgo', ['Cuenta: ' + usd(o.v.cta), 'Riesgo por operación (1R): ' + nf(o.v.rie) + ' % = ' + usd(o.r), 'Stop habitual: ' + nf(o.v.stp) + ' puntos, máximo ' + pl(o.c, 'contrato', 'contratos'), 'Objetivo mínimo: ' + nf(o.v.rr) + 'R']],
    ['Entro solo si', o.ent.length ? o.ent : ['(sin reglas elegidas)']],
    ['Dejo de operar si', ['Hice ' + pl(o.v.max, 'operación', 'operaciones') + ' en el día', 'Tuve ' + pl(o.v.par, 'pérdida', 'pérdidas seguidas'), 'Perdí ' + nf(o.v.dia) + 'R en el día (' + usd(o.dia) + ')', 'Perdí ' + nf(o.v.sem) + 'R en la semana (' + usd(o.sem) + ')']],
    ['Me comprometo a', o.dis.length ? o.dis : ['(sin compromisos elegidos)']]];
  $('#ptcopy').addEventListener('click', async () => { if (R.err) return; const b = $('#ptcopy');
    const t = 'MI PLAN DE TRADING\n\n' + secciones(R).map(s => s[0].toUpperCase() + '\n' + s[1].map(x => '- ' + x).join('\n')).join('\n\n');
    try { await navigator.clipboard.writeText(t); b.textContent = '✅ Copiado'; } catch (e) { b.textContent = 'No se pudo copiar'; } setTimeout(() => { b.textContent = '📋 Copiar como texto'; }, 1800); });
  $('#ptprint').addEventListener('click', () => { if (R.err) return;
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    const S = secciones(R), caja = (s, c = '') => `<section class="${c}"><h2>${esc(s[0])}</h2><ul>${s[1].map(x => '<li>' + esc(x) + '</li>').join('')}</ul></section>`;
    const pie = '<p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/generador-plan-de-trading.html · Operar tiene riesgo de pérdida.</p>';
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Mi plan de trading</title><style>@page{margin:14mm}body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:0;font-size:14px;line-height:1.4}h1{font-size:25px;margin:0 0 4px}.g{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}section{border:1.5px solid #111;border-radius:8px;padding:10px 14px;break-inside:avoid}.a{grid-column:1/-1}h2{font-size:16px;margin:0 0 6px}ul{list-style:none;margin:0;padding:0}li{padding:3px 0 3px 22px;position:relative;overflow-wrap:anywhere}.c li:before{content:"";position:absolute;left:0;top:6px;width:11px;height:11px;border:1.5px solid #111;border-radius:2px}li:before{content:"•";position:absolute;left:6px}.stop{border-width:3px}.firma{display:flex;gap:30px;margin-top:30px}.firma span{flex:1;border-top:1px solid #111;padding-top:4px;font-size:12px}table{border-collapse:collapse;width:100%;margin-top:12px;font-size:13px}th,td{border:1px solid #777;padding:6px;text-align:left}td{height:58px;vertical-align:top}th{background:#eee}.h2{break-before:page}.pie{font-size:11px;color:#555;margin-top:18px}</style></head><body><h1>Mi plan de trading</h1><div class="g">${caja(S[0])}${caja(S[1])}${caja(S[2], 'a c')}${caja(S[3], 'a stop')}${caja(S[4], 'a')}</div><div class="firma"><span>Mi firma</span><span>Fecha en que lo reviso de nuevo</span></div>${pie}<div class="h2"><h1>Mi semana</h1><p>Semana del ____ / ____ &nbsp; Tope del día: <b>${nf(R.v.dia)}R</b> &nbsp; Tope de la semana: <b>${nf(R.v.sem)}R</b></p><table><tr><th>Día</th><th>Operaciones (en R)</th><th>Total del día</th><th>¿Seguí el plan?</th><th>Qué aprendí</th></tr>${ORD.filter(d => st.dias.includes(d)).map(d => `<tr><td><b>${DIAS[d]}</b></td><td style="width:26%"></td><td></td><td>Sí &nbsp; / &nbsp; No</td><td style="width:32%"></td></tr>`).join('')}<tr><td><b>Total</b></td><td></td><td></td><td></td><td></td></tr></table><p>La próxima semana voy a mejorar: ______________________________________________</p>${pie}</div><script>onload=()=>print()<\/script></body></html>`);
    w.document.close(); });

  // ---- hoy opero ----
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  // Si el horario cruza la medianoche, la madrugada cuenta como el día anterior
  function sesion() { const a = new Date(), m = a.getHours() * 60 + a.getMinutes(), i = min(R.v.ini), t = min(R.v.fin), d = new Date(a.getFullYear(), a.getMonth(), a.getDate());
    if (R.noche && m < t) d.setDate(d.getDate() - 1);
    return {d, k: iso(d), dentro: R.noche ? m >= i || m < t : m >= i && m < t, toca: st.dias.includes(d.getDay())}; }
  function pintarHoy() {
    const V = $('#pthver'), mal = !!R.err; $$('#ptr button,#ptundo,#ptlimpia').forEach(b => { b.disabled = mal; });
    if (mal) { V.className = 'pt-ver n2'; V.textContent = 'Primero completa tu plan: ' + R.err; $('#ptchk').innerHTML = $('#ptops').innerHTML = $('#ptr').innerHTML = $('#pthrows').innerHTML = ''; $('#pthbig').textContent = '—'; $('#pthsub').textContent = ''; return; }
    const s = sesion(); if (hoy.dia !== s.k) { hoy.dia = s.k; hoy.chk = []; }
    const lun = new Date(s.d); lun.setDate(lun.getDate() - (lun.getDay() + 6) % 7);
    const viejo = new Date(s.d); viejo.setDate(viejo.getDate() - 14); for (const k in hoy.log) if (k < iso(viejo)) delete hoy.log[k];
    const ops = hoy.log[s.k] || [], tot = cen(ops.reduce((a, b) => a + b, 0)), sem = cen(Object.keys(hoy.log).filter(k => k >= iso(lun) && k <= s.k).reduce((a, k) => a + hoy.log[k].reduce((x, y) => x + y, 0), 0));
    let seg = 0; for (let i = ops.length - 1; i >= 0 && ops[i] < 0; i--) seg++;
    const reglas = [...R.ent, 'La operación paga al menos ' + nf(R.v.rr) + 'R', 'Arriesgo ' + usd(R.r) + ' o menos']; hoy.chk = hoy.chk.filter(t => reglas.includes(t));
    const faltan = reglas.length - hoy.chk.length;
    const para = sem <= -R.v.sem ? 'Llegaste al tope de pérdida de la semana.' : tot <= -R.v.dia ? 'Llegaste al tope de pérdida del día.' : seg >= R.v.par ? 'Llevas ' + pl(seg, 'pérdida', 'pérdidas seguidas') + '.' : ops.length >= R.v.max ? 'Ya hiciste tus ' + pl(R.v.max, 'operación', 'operaciones') + ' del día.' : '';
    const [n, t] = para ? [2, '🛑 Tu plan dice: hasta aquí. ' + para] : R.c < 1 ? [2, '🛑 Tu plan no permite ni 1 contrato con ese stop. Corrige el paso 2.'] : !s.toca ? [1, '📅 Hoy no es un día de tu plan.'] : !s.dentro ? [1, '⏰ Estás fuera de tu horario (' + horario(R) + ').']
      : faltan ? [1, '✋ Espera: ' + (faltan === 1 ? 'falta 1 punto' : 'faltan ' + faltan + ' puntos') + ' de tu lista.'] : [0, '✅ Esta operación cumple tu plan. Máximo ' + pl(R.c, 'contrato', 'contratos') + '.'];
    V.className = 'pt-ver n' + n; V.textContent = t;
    $('#ptchk').innerHTML = reglas.map((x, i) => casilla({t: x, on: hoy.chk.includes(x)}, 'chk', i)).join('');
    $('#ptr').innerHTML = [...new Set([-1, 0, 1, R.v.rr])].map(x => `<button type="button" data-r="${x}" class="${x > 0 ? 'g' : x < 0 ? 'p' : ''}">${x < 0 ? 'Perdí 1R' : x ? 'Gané ' + nf(x) + 'R' : 'Salí en cero'}</button>`).join('');
    $('#ptops').innerHTML = ops.length ? ops.map((x, i) => `<span class="${x > 0 ? 'g' : x < 0 ? 'p' : ''}">${i + 1}ª ${sR(x)}</span>`).join('') : '<small>Todavía no anotas operaciones hoy.</small>';
    $('#ptundo').disabled = !ops.length; $('#ptlimpia').disabled = !hoy.chk.length;
    $('#pthbig').textContent = sR(tot); $('#pthsub').textContent = 'resultado de hoy';
    $('#pthrows').innerHTML = filas([['Operaciones de hoy', ops.length + ' de ' + R.v.max], ['Pérdidas seguidas', seg + ' de ' + R.v.par], ['Te queda hasta el tope del día', nf(Math.max(0, cen(R.v.dia + tot))) + 'R'], ['Resultado de la semana', sR(sem) + ' (tope −' + nf(R.v.sem) + 'R)']]);
    guardarHoy();
  }
  $('#ptchk').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; const t = b.querySelector('span').textContent, i = b.dataset.i;
    hoy.chk = hoy.chk.includes(t) ? hoy.chk.filter(x => x !== t) : [...hoy.chk, t]; pintarHoy(); const q = $(`#ptchk [data-i="${i}"]`); if (q) q.focus(); });
  $('#ptr').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (!b || R.err) return; const k = sesion().k; (hoy.log[k] = hoy.log[k] || []).push(+b.dataset.r); hoy.chk = []; pintarHoy(); });
  $('#ptundo').addEventListener('click', () => { const l = hoy.log[sesion().k]; if (l) l.pop(); pintarHoy(); });
  $('#ptlimpia').addEventListener('click', () => { hoy.chk = []; pintarHoy(); });
  $$('[data-tab]').forEach(b => b.addEventListener('click', () => { const t = b.dataset.tab;
    $$('[data-tab]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); }); $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== t; }); if (t === 'hoy') pintarHoy(); }));
  setInterval(() => { if (!$('[data-panel="hoy"]').hidden && !R.err) { const a = document.activeElement; if (!a || !box.contains(a) || a.dataset.tab) pintarHoy(); } }, 30000);

  llenar(); verPaso(0); pintar();
})();
