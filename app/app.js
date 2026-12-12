/* RACHS Trader — app web de trading (sin servidor: los datos quedan en el teléfono) */
(() => {
'use strict';
const KEY = 'rachs-trader-v1';
const PRO_HASH = 'ecfc4aa381abf31b1ca97d52c4f0896dedc32839b2edd190e93d1a37fac3ec03';
const COMPRAR_PRO = 'https://pay.hotmart.com/J108931428R';
const LIMITE_GRATIS = 15;
const CONTRATOS = [['MGC Micro Oro', 10], ['GC Oro', 100], ['MES Micro S&P 500', 5], ['ES S&P 500', 50], ['MNQ Micro Nasdaq', 2],
  ['NQ Nasdaq', 20], ['MYM Micro Dow', 0.5], ['YM Dow', 5], ['MCL Micro Petróleo', 100], ['CL Petróleo', 1000], ['M2K Micro Russell', 5], ['RTY Russell 2000', 50]];
const EMOCIONES = ['Tranquilo', 'Confiado', 'Ansioso', 'Con miedo', 'Impaciente', 'Enojado', 'Eufórico'];
const DEF = {
  settings: {capital: 25000, riesgo: 1, maxPerdidaDia: 500, maxOps: 3, setups: ['Rebote en nivel', 'Ruptura de nivel', 'Retroceso a la tendencia', 'Apertura de Nueva York']},
  trades: [],
  checklist: ['Marqué mis niveles en 1h, 15m y 5m', 'Revisé el calendario de noticias', 'Sé dónde va mi stop y mi objetivo antes de entrar', 'El riesgo está dentro de mi % por operación', 'Estoy tranquilo y sin pérdidas que recuperar'],
  checkDia: '', checks: [], pro: false
};
let S;
try { S = Object.assign(structuredClone(DEF), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = structuredClone(DEF); }
S.settings = Object.assign(structuredClone(DEF.settings), S.settings);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('No se pudo guardar en este navegador.'); } };

/* ---------- formato ---------- */
const loc = 'es-CL';
const n = (x, d = 2) => Number.isFinite(x) ? x.toLocaleString(loc, {maximumFractionDigits: d}) : '—';
const usd = x => Number.isFinite(x) ? (x < 0 ? '−' : '') + 'US$' + Math.abs(x).toLocaleString(loc, {minimumFractionDigits: 2, maximumFractionDigits: 2}) : '—';
const sgn = x => Number.isFinite(x) ? (x > 0 ? '+' : x < 0 ? '−' : '') : '';
const rr = x => Number.isFinite(x) ? sgn(x) + Math.abs(x).toLocaleString(loc, {minimumFractionDigits: 2, maximumFractionDigits: 2}) + 'R' : '—';
const pct = (x, d = 1) => Number.isFinite(x) ? n(x * 100, d) + ' %' : '—';
const cls = x => x > 0 ? 'good' : x < 0 ? 'bad' : '';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const fechaBonita = f => { const [y, m, d] = f.split('-'); return d + '-' + m + '-' + y; };
const valorPunto = inst => (CONTRATOS.find(c => c[0] === inst) || [0, NaN])[1];

/* ---------- cálculo de operaciones ---------- */
function calc(t) {
  const vp = Number.isFinite(+t.vp) && +t.vp > 0 ? +t.vp : valorPunto(t.inst), s = t.dir === 'Venta' ? -1 : 1;
  const riesgo = Math.abs(t.ent - t.stp) * vp * t.cts;
  const res = (t.sal - t.ent) * s * vp * t.cts - (+t.com || 0);
  return {vp, riesgo, res, R: riesgo > 0 ? res / riesgo : NaN};
}
function stats(list) {
  const ts = [...list].sort((a, b) => (a.fecha + (a.hora || '')).localeCompare(b.fecha + (b.hora || '')));
  let cap = S.settings.capital, pico = cap, dd = 0, racha = 0, rachaMax = 0;
  const curva = [cap];
  let gan = 0, per = 0, sumG = 0, sumP = 0, sumR = 0, nR = 0, mejor = -Infinity, peor = Infinity;
  for (const t of ts) {
    const c = calc(t);
    cap += c.res; curva.push(cap); pico = Math.max(pico, cap); dd = Math.max(dd, (pico - cap) / pico);
    if (c.res > 0) { gan++; sumG += c.res; racha = 0; } else if (c.res < 0) { per++; sumP += c.res; racha++; rachaMax = Math.max(rachaMax, racha); }
    if (Number.isFinite(c.R)) { sumR += c.R; nR++; }
    mejor = Math.max(mejor, c.res); peor = Math.min(peor, c.res);
  }
  const N = ts.length;
  return {N, gan, per, acierto: N ? gan / N : NaN, neto: cap - S.settings.capital, cap, pf: sumP ? sumG / -sumP : NaN,
    promG: gan ? sumG / gan : NaN, promP: per ? sumP / per : NaN, R: sumR, exp: nR ? sumR / nR : NaN, dd, rachaMax, curva,
    mejor: N ? mejor : NaN, peor: N ? peor : NaN};
}
function porGrupo(key) {
  const g = {};
  for (const t of S.trades) { const k = typeof key === 'function' ? key(t) : t[key] || '—'; (g[k] = g[k] || []).push(t); }
  return Object.entries(g).map(([k, l]) => { const c = l.map(calc); return {k, N: l.length, ac: c.filter(x => x.res > 0).length / l.length,
    res: c.reduce((a, x) => a + x.res, 0), R: c.reduce((a, x) => a + (Number.isFinite(x.R) ? x.R : 0), 0)}; }).sort((a, b) => b.R - a.R);
}
const hoyTrades = () => S.trades.filter(t => t.fecha === hoy());

/* ---------- utilidades de interfaz ---------- */
const view = document.getElementById('view'), dlg = document.getElementById('dlg');
function toast(m) { const t = document.createElement('div'); t.textContent = m; t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#e3b24f;color:#111;padding:10px 16px;border-radius:12px;font-weight:600;z-index:20;max-width:90%;text-align:center'; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
const resBox = (big, rows, msg) => `<div class="res"><div class="big">${esc(big[0])}</div><div class="soft small">${esc(big[1] || '')}</div>
  <div class="rows">${(rows || []).map(r => `<div><span>${esc(r[0])}</span><b class="${r[2] || ''}">${esc(r[1])}</b></div>`).join('')}</div>
  ${msg && msg[0] ? `<div class="msg ${msg[1] || ''}">${esc(msg[0])}</div>` : ''}</div>`;
function curvaCanvas(c, pts) {
  const dpr = window.devicePixelRatio || 1, w = c.clientWidth, h = 150; c.width = w * dpr; c.height = h * dpr; c.style.height = h + 'px';
  const x = c.getContext('2d'); x.scale(dpr, dpr); x.clearRect(0, 0, w, h);
  if (pts.length < 2) { x.fillStyle = '#a2a6ad'; x.font = '13px sans-serif'; x.fillText('Tu curva aparece al registrar operaciones.', 10, h / 2); return; }
  const mn = Math.min(...pts), mx = Math.max(...pts), pad = 10, sx = (w - pad * 2) / (pts.length - 1), sy = v => h - pad - (v - mn) / ((mx - mn) || 1) * (h - pad * 2);
  x.strokeStyle = '#2c2f35'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(pad, sy(pts[0])); x.lineTo(w - pad, sy(pts[0])); x.stroke(); x.setLineDash([]);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(227,178,79,.35)'); g.addColorStop(1, 'rgba(227,178,79,0)');
  x.beginPath(); pts.forEach((v, i) => i ? x.lineTo(pad + i * sx, sy(v)) : x.moveTo(pad, sy(v))); x.lineTo(pad + (pts.length - 1) * sx, h); x.lineTo(pad, h); x.closePath(); x.fillStyle = g; x.fill();
  x.beginPath(); pts.forEach((v, i) => i ? x.lineTo(pad + i * sx, sy(v)) : x.moveTo(pad, sy(v))); x.strokeStyle = '#e3b24f'; x.lineWidth = 2.5; x.stroke();
}
function seg(name, opts, val, extra = '') { return `<div class="seg ${extra}" data-seg="${name}">${opts.map(o => `<button type="button" data-v="${esc(o)}" class="${o === val ? 'on' : ''}">${esc(o)}</button>`).join('')}</div><input type="hidden" name="${name}" value="${esc(val)}">`; }
function bindSeg(root) { root.querySelectorAll('[data-seg]').forEach(s => s.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  s.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); const inp = s.nextElementSibling; inp.value = b.dataset.v; inp.dispatchEvent(new Event('input', {bubbles: true})); })); }
const num = (name, label, val, step = 'any', suf = '') => `<label class="f"><span>${esc(label)}${suf ? ' (' + esc(suf) + ')' : ''}</span><input name="${name}" type="number" inputmode="decimal" step="${step}" value="${esc(val)}"></label>`;
const readForm = f => { const v = {}; for (const el of f.elements) if (el.name) v[el.name] = el.type === 'number' ? parseFloat(el.value) : el.value; return v; };

/* ---------- pantallas ---------- */
const TABS = {
inicio() {
  const st = stats(S.trades), th = hoyTrades(), resHoy = th.reduce((a, t) => a + calc(t).res, 0), lim = S.settings.maxPerdidaDia;
  const usado = resHoy < 0 ? Math.min(1, -resHoy / lim) : 0, stop = (resHoy <= -lim) || th.length >= S.settings.maxOps;
  view.innerHTML = `<h1>Hola, trader 🦅</h1>
  <div class="card"><div class="row" style="justify-content:space-between"><div><small class="soft">Capital actual</small><div style="font-size:30px;font-weight:700">${usd(st.cap)}</div></div>
   <div style="text-align:right"><small class="soft">Resultado</small><div class="${cls(st.neto)}" style="font-size:18px;font-weight:700">${usd(st.neto)}</div><small class="soft">${pct(st.neto / S.settings.capital)}</small></div></div>
   <canvas id="curva" aria-label="Curva de capital"></canvas></div>
  <div class="card"><b>Hoy</b> <span class="soft small">· ${th.length} de ${S.settings.maxOps} operaciones · resultado <span class="${cls(resHoy)}">${usd(resHoy)}</span></span>
   <div class="meter ${usado >= 1 ? 'bad' : ''}"><i style="width:${(usado * 100).toFixed(0)}%"></i></div>
   <div class="msg ${stop ? 'bad' : 'good'}">${stop ? '🛑 Llegaste a tu límite de hoy. Cierra la plataforma: mañana hay otra oportunidad.' : '✅ Estás dentro de tus reglas. Pérdida máxima de hoy: ' + usd(lim) + '.'}</div></div>
  <div class="grid2 wide">
   <div class="stat"><small>% de acierto</small><b>${pct(st.acierto)}</b></div>
   <div class="stat"><small>Expectativa</small><b class="${cls(st.exp)}">${rr(st.exp)}</b></div>
   <div class="stat"><small>Profit factor</small><b>${n(st.pf)}</b></div>
   <div class="stat"><small>Drawdown máx.</small><b>${pct(st.dd)}</b></div></div>
  <div class="row" style="margin-top:14px"><button class="btn gold" data-go="nueva">＋ Registrar operación</button></div>
  <div class="row" style="margin-top:10px"><button class="btn" data-go="tool:posicion">🧮 ¿Cuántos contratos?</button><button class="btn" data-go="plan">✅ Checklist</button></div>
  ${instalarAviso()}
  <p class="foot">Herramienta educativa. El trading tiene riesgo y no garantiza ganancias.<br><a href="https://www.youtube.com/@RACHSTradingAcademy" target="_blank" rel="noopener">RACHS Trading Academy en YouTube</a></p>`;
  curvaCanvas(document.getElementById('curva'), st.curva);
},
bitacora() {
  const st = stats(S.trades), ts = [...S.trades].sort((a, b) => (b.fecha + (b.hora || '')).localeCompare(a.fecha + (a.hora || '')));
  const setups = porGrupo('setup'), dias = porGrupo(t => ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][new Date(t.fecha + 'T12:00').getDay()]), emo = porGrupo('emo');
  const tabla = (t, rows) => rows.length ? `<h2>${t}</h2><div class="card" style="padding:8px 12px"><table class="tbl"><tr><th></th><th>Ops</th><th>Acierto</th><th>R</th><th>US$</th></tr>${rows.map(r => `<tr><td>${esc(r.k)}</td><td>${r.N}</td><td>${pct(r.ac, 0)}</td><td class="${cls(r.R)}">${rr(r.R)}</td><td class="${cls(r.res)}">${usd(r.res)}</td></tr>`).join('')}</table></div>` : '';
  view.innerHTML = `<div class="row" style="justify-content:space-between"><h1 style="flex:none">Bitácora</h1><button class="btn gold sm" style="flex:none" data-go="nueva">＋ Nueva</button></div>
  ${!S.pro ? `<div class="lock small">Versión gratis: ${S.trades.length} de ${LIMITE_GRATIS} operaciones. <a class="gold" href="#" data-go="pro">Desbloquear Pro</a> para operaciones ilimitadas, estadísticas por setup, por día y por emoción, y copias de seguridad.</div>` : ''}
  <div class="grid2 wide" style="margin-top:12px">
   <div class="stat"><small>Operaciones</small><b>${st.N}</b></div><div class="stat"><small>Resultado neto</small><b class="${cls(st.neto)}">${usd(st.neto)}</b></div>
   <div class="stat"><small>R total</small><b class="${cls(st.R)}">${rr(st.R)}</b></div><div class="stat"><small>Racha máx. pérdidas</small><b>${st.rachaMax}</b></div>
   <div class="stat"><small>Ganancia promedio</small><b class="good">${usd(st.promG)}</b></div><div class="stat"><small>Pérdida promedio</small><b class="bad">${usd(st.promP)}</b></div>
   <div class="stat"><small>Mejor operación</small><b class="good">${usd(st.mejor)}</b></div><div class="stat"><small>Peor operación</small><b class="bad">${usd(st.peor)}</b></div></div>
  ${S.pro ? tabla('Por setup', setups) + tabla('Por día de la semana', dias) + tabla('Por emoción', emo) : ''}
  <h2>Operaciones</h2>
  <div class="list">${ts.length ? ts.map(t => { const c = calc(t); return `<button class="trade" data-edit="${t.id}"><span class="dir ${t.dir === 'Venta' ? 'v' : 'c'}">${t.dir === 'Venta' ? 'VENTA' : 'COMPRA'}</span>
    <b>${esc(t.inst.split(' ')[0])} · ${n(t.cts, 0)} ct</b><span class="r ${cls(c.res)}">${usd(c.res)}<br><small>${rr(c.R)}</small></span>
    <span class="meta">${fechaBonita(t.fecha)}${t.hora ? ' ' + esc(t.hora) : ''} · ${esc(t.setup || 'Sin setup')}${t.emo ? ' · ' + esc(t.emo) : ''}</span></button>`; }).join('') : '<div class="empty">Aún no hay operaciones.<br>Toca <b>＋ Nueva</b> para registrar la primera.</div>'}</div>
  <h2>Datos</h2>
  <div class="row"><button class="btn sm" data-go="export-csv">⬇️ Exportar a Excel (CSV)</button><button class="btn sm" data-go="backup">💾 Copia de seguridad</button><button class="btn sm" data-go="restore">♻️ Restaurar copia</button></div>
  <p class="small soft" style="margin-top:8px">Tus operaciones se guardan solo en este teléfono. Haz una copia de seguridad cada semana.</p>`;
},
herramientas() {
  view.innerHTML = `<h1>Calculadoras</h1><p class="soft small">Gratis y sin límite. Toca una para usarla.</p><div class="tools">
   ${Object.entries(TOOLS).map(([k, t]) => `<button class="tool" data-go="tool:${k}"><i>${t.ico}</i><b>${esc(t.nombre)}</b><span>${esc(t.desc)}</span></button>`).join('')}</div>
   <p class="foot">Más calculadoras gratis en <a href="../index.html">Calculadoras RACHS</a></p>`;
},
mercado() {
  view.innerHTML = `<h1>Mercado</h1>
  <div class="card"><b>Sesiones del mercado</b> <span class="soft small" id="horaNY"></span><div id="sesiones" style="margin-top:6px"></div></div>
  <h2>Precios</h2><div class="tv" id="tv-ticker" style="min-height:74px"></div>
  <h2>Calendario económico (EE.UU.)</h2><p class="small soft">Antes de operar, revisa las noticias de impacto alto: el precio puede moverse muy rápido.</p><div class="tv" id="tv-cal" style="height:520px"></div>
  <h2>Noticias</h2><div class="tv" id="tv-news" style="height:520px"></div>
  <p class="small soft">Datos y noticias ofrecidos por TradingView. Requiere internet.</p>`;
  sesiones(); clearInterval(TABS._t); TABS._t = setInterval(() => { if (document.getElementById('sesiones')) sesiones(); else clearInterval(TABS._t); }, 30000);
  tv('tv-ticker', 'embed-widget-ticker-tape', {symbols: [{proName: 'COMEX:GC1!', title: 'Oro'}, {proName: 'CME_MINI:ES1!', title: 'S&P 500'}, {proName: 'CME_MINI:NQ1!', title: 'Nasdaq'},
    {proName: 'NYMEX:CL1!', title: 'Petróleo'}, {proName: 'TVC:DXY', title: 'Dólar DXY'}, {proName: 'BITSTAMP:BTCUSD', title: 'Bitcoin'}, {proName: 'FX_IDC:USDCLP', title: 'Dólar/Peso CL'}],
    showSymbolLogo: true, colorTheme: 'dark', isTransparent: true, displayMode: 'adaptive', locale: 'es'});
  tv('tv-cal', 'embed-widget-events', {colorTheme: 'dark', isTransparent: true, width: '100%', height: '100%', locale: 'es', importanceFilter: '0,1', countryFilter: 'us'});
  tv('tv-news', 'embed-widget-timeline', {feedMode: 'all_symbols', colorTheme: 'dark', isTransparent: true, displayMode: 'regular', width: '100%', height: '100%', locale: 'es'});
},
plan() {
  if (S.checkDia !== hoy()) { S.checkDia = hoy(); S.checks = []; save(); }
  const ok = S.checklist.length && S.checks.length >= S.checklist.length;
  const st = S.settings;
  view.innerHTML = `<h1>Mi plan</h1>
  <h2>Checklist antes de operar</h2>
  <div class="card">${S.checklist.map((c, i) => `<label class="check"><input type="checkbox" data-chk="${i}" ${S.checks.includes(i) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}
   <div class="msg ${ok ? 'good' : ''}">${ok ? '✅ Listo. Opera tu plan, no tus emociones.' : 'Marca todo antes de tu primera operación del día. Se reinicia cada día.'}</div>
   <div class="row" style="margin-top:10px"><button class="btn sm" data-go="edit-check">✏️ Editar checklist</button></div></div>
  <h2>Reglas de riesgo</h2>
  <form class="card" id="reglas">
   <div class="grid2">${num('capital', 'Capital de la cuenta', st.capital, 'any', 'USD')}${num('riesgo', 'Riesgo por operación', st.riesgo, 'any', '%')}
   ${num('maxPerdidaDia', 'Pérdida máxima por día', st.maxPerdidaDia, 'any', 'USD')}${num('maxOps', 'Máximo de operaciones por día', st.maxOps, '1')}</div>
   <label class="f"><span>Mis setups (uno por línea)</span><textarea name="setups" rows="4">${esc(st.setups.join('\n'))}</textarea></label>
   <p class="small soft">Riesgo máximo por operación: <b class="gold">${usd(st.capital * st.riesgo / 100)}</b></p>
   <button class="btn gold block" type="submit">Guardar reglas</button></form>
  <h2>Cuenta</h2>
  <div class="card">${S.pro ? '<p>✅ Tienes <b class="gold">RACHS Trader Pro</b>. ¡Gracias por tu apoyo!</p>' : `<p>Estás usando la versión gratis.</p><button class="btn gold block" data-go="pro">⭐ Desbloquear Pro</button>`}
   <button class="btn block" style="margin-top:10px" data-go="instalar">📲 Instalar en mi teléfono</button></div>
  <p class="foot">RACHS Trader · Herramienta educativa. No es asesoría financiera. El trading con apalancamiento tiene alto riesgo.</p>`;
  view.querySelectorAll('[data-chk]').forEach(c => c.addEventListener('change', () => { const i = +c.dataset.chk; S.checks = c.checked ? [...new Set([...S.checks, i])] : S.checks.filter(x => x !== i); save(); render('plan'); }));
  document.getElementById('reglas').addEventListener('submit', e => { e.preventDefault(); const v = readForm(e.target);
    for (const k of ['capital', 'riesgo', 'maxPerdidaDia', 'maxOps']) if (Number.isFinite(v[k]) && v[k] > 0) S.settings[k] = v[k];
    S.settings.setups = v.setups.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 15); save(); toast('Reglas guardadas'); render('plan'); });
}
};

/* ---------- calculadoras ---------- */
const TOOLS = {
 posicion: {ico: '🎯', nombre: 'Tamaño de posición', desc: 'Cuántos contratos operar según tu riesgo',
  form: () => num('cap', 'Capital', S.settings.capital, 'any', 'USD') + num('rp', 'Riesgo', S.settings.riesgo, 'any', '%') + `<div class="grid2">${num('ent', 'Entrada', 3740)}${num('stp', 'Stop', 3733)}</div>` + instSel(),
  run: v => { const riesgo = v.cap * v.rp / 100, pts = Math.abs(v.ent - v.stp), porC = pts * valorPunto(v.inst); if (!(pts > 0)) return [['—', ''], [], ['Pon un stop distinto a la entrada.', 'bad']];
   const c = Math.floor(riesgo / porC); return [[n(c, 0) + (c === 1 ? ' contrato' : ' contratos'), 'tamaño máximo para tu riesgo'], [['Riesgo permitido', usd(riesgo)], ['Distancia al stop', n(pts) + ' pts'], ['Riesgo por contrato', usd(porC)], ['Riesgo real', usd(c * porC)]],
    c < 1 ? ['Con este stop, 1 contrato arriesga ' + usd(porC) + '. Acerca el stop o no tomes la operación.', 'bad'] : null]; }},
 rr: {ico: '⚖️', nombre: 'Riesgo-beneficio', desc: 'Tu RR y el % de acierto que necesitas',
  form: () => seg('dir', ['Compra', 'Venta'], 'Compra', 'buy-sell') + `<div class="grid3" style="margin-top:10px">${num('ent', 'Entrada', 3740)}${num('stp', 'Stop', 3733)}${num('tp', 'Objetivo', 3758)}</div>` + instSel(),
  run: v => { const s = v.dir === 'Venta' ? -1 : 1, r = (v.ent - v.stp) * s, g = (v.tp - v.ent) * s, vp = valorPunto(v.inst);
   if (!(r > 0)) return [['—', ''], [], [v.dir === 'Venta' ? 'En una venta el stop va ARRIBA de la entrada.' : 'En una compra el stop va ABAJO de la entrada.', 'bad']];
   if (!(g > 0)) return [['—', ''], [], [v.dir === 'Venta' ? 'En una venta el objetivo va ABAJO.' : 'En una compra el objetivo va ARRIBA.', 'bad']];
   const x = g / r, be = 1 / (1 + x); return [['1 : ' + n(x), 'riesgo : beneficio'], [['Riesgo por contrato', n(r) + ' pts · ' + usd(r * vp)], ['Ganancia por contrato', n(g) + ' pts · ' + usd(g * vp)], ['Acierto mínimo para no perder', pct(be)]],
    [x >= 2 ? 'Buena relación.' : x >= 1 ? 'Relación aceptable.' : 'Arriesgas más de lo que puedes ganar.', x >= 1 ? 'good' : 'bad']]; }},
 pyl: {ico: '💵', nombre: 'Ganancia o pérdida', desc: 'Resultado de una operación con comisiones',
  form: () => seg('dir', ['Compra', 'Venta'], 'Compra', 'buy-sell') + `<div class="grid3" style="margin-top:10px">${num('ent', 'Entrada', 3740)}${num('sal', 'Salida', 3752)}${num('cts', 'Contratos', 2, '1')}</div>` + instSel() + num('com', 'Comisión ida y vuelta por contrato', 1.5, 'any', 'USD'),
  run: v => { const s = v.dir === 'Venta' ? -1 : 1, pts = (v.sal - v.ent) * s, b = pts * valorPunto(v.inst) * v.cts, neto = b - v.com * v.cts;
   return [[usd(neto), neto >= 0 ? 'ganancia neta' : 'pérdida neta'], [['Puntos a favor', n(pts)], ['Resultado bruto', usd(b)], ['Comisiones', usd(-v.com * v.cts)]]]; }},
 forex: {ico: '💱', nombre: 'Lotaje Forex', desc: 'Lotes según tu riesgo y stop en pips',
  form: () => num('cap', 'Capital', 1000, 'any', 'USD') + num('rp', 'Riesgo', 1, 'any', '%') + `<div class="grid2">${num('pips', 'Stop', 20, 'any', 'pips')}${num('pipv', 'Valor pip por lote', 10, 'any', 'USD')}</div>`,
  run: v => { if (!(v.pips > 0 && v.pipv > 0)) return [['—', ''], [], ['Completa el stop y el valor del pip.', 'bad']]; const r = v.cap * v.rp / 100, l = Math.floor(r / (v.pips * v.pipv) * 100) / 100;
   return [[n(l, 2) + ' lotes', n(l * 100, 0) + ' microlotes'], [['Riesgo permitido', usd(r)], ['Riesgo real', usd(l * v.pips * v.pipv)]], l < .01 ? ['Menos de 0,01 lotes: aumenta capital o reduce el stop.', 'bad'] : null]; }},
 drawdown: {ico: '📉', nombre: 'Recuperar pérdida', desc: 'Cuánto debes ganar para volver',
  form: () => num('dd', 'Pérdida', 20, 'any', '%'),
  run: v => { const d = v.dd / 100; if (!(d >= 0 && d < 1)) return [['—', ''], [], ['Entre 0 y 99 %.', 'bad']]; return [[pct(1 / (1 - d) - 1), 'de ganancia para recuperarte'],
   [10, 20, 30, 50].map(x => ['Si pierdes ' + x + ' %', 'necesitas ' + pct(1 / (1 - x / 100) - 1, 0)])]; }},
 racha: {ico: '🎲', nombre: 'Racha de pérdidas', desc: 'Cuántas pérdidas seguidas esperar',
  form: () => num('wr', 'Porcentaje de acierto', 45, 'any', '%') + num('ops', 'Número de operaciones', 200, '1') + num('rp', 'Riesgo por operación', S.settings.riesgo, 'any', '%'),
  run: v => { const q = 1 - v.wr / 100, N = Math.round(v.ops); if (!(q > 0 && q < 1 && N > 0 && N <= 20000)) return [['—', ''], [], ['Acierto entre 1 y 99 %, hasta 20.000 operaciones.', 'bad']];
   const prob = k => { let st = new Array(k).fill(0); st[0] = 1; for (let i = 0; i < N; i++) { const nx = new Array(k).fill(0); let w = 0; for (let j = 0; j < k; j++) { w += st[j] * (1 - q); if (j + 1 < k) nx[j + 1] += st[j] * q; } nx[0] = w; st = nx; } return 1 - st.reduce((a, b) => a + b, 0); };
   let e = 0; for (let k = 1; k <= 60; k++) e += prob(k); const r = Math.round(e);
   return [[n(e, 1) + ' pérdidas seguidas', 'racha esperada'], [['Esa racha te quita', pct(1 - (1 - v.rp / 100) ** r)], ['Probabilidad de ' + (r + 3) + ' o más', pct(prob(r + 3))]], ['Es normal incluso en sistemas ganadores: no cambies de sistema ni subas el riesgo por una racha.', '']]; }},
 compuesto: {ico: '📈', nombre: 'Crecimiento de cuenta', desc: 'Interés compuesto mes a mes',
  form: () => num('ini', 'Capital inicial', 5000, 'any', 'USD') + `<div class="grid2">${num('men', 'Rentabilidad mensual', 3, 'any', '%')}${num('meses', 'Meses', 12, '1')}</div>` + num('ap', 'Aporte mensual', 0, 'any', 'USD'),
  run: v => { const r = v.men / 100, m = Math.round(v.meses); let c = v.ini; for (let i = 0; i < m; i++) c = c * (1 + r) + v.ap; const apor = v.ini + v.ap * m;
   return [[usd(c), 'en ' + m + ' meses'], [['Total aportado', usd(apor)], ['Ganancia', usd(c - apor)]], ['Ilustrativo: en trading ninguna rentabilidad mensual está garantizada.', '']]; }},
 fondeo: {ico: '🏆', nombre: 'Cuenta de fondeo', desc: 'Ganancia diaria para pasar la prueba',
  form: () => `<div class="grid2">${num('cta', 'Tamaño de la cuenta', 50000, 'any', 'USD')}${num('obj', 'Objetivo de ganancia', 3000, 'any', 'USD')}${num('dias', 'Días que quieres operar', 15, '1')}${num('dd', 'Drawdown máximo', 2000, 'any', 'USD')}</div>` + num('rpo', 'Riesgo por operación', 200, 'any', 'USD'),
  run: v => { const d = Math.max(1, Math.round(v.dias)), dia = v.obj / d, perdidas = Math.floor(v.dd / v.rpo);
   return [[usd(dia), 'ganancia promedio por día'], [['En R por día', rr(dia / v.rpo)], ['Pérdidas seguidas que aguantas', perdidas + ' (con ' + usd(v.rpo) + ' cada una)'], ['Objetivo en % de la cuenta', pct(v.obj / v.cta)]],
    perdidas < 6 ? ['Arriesgas mucho para este drawdown: con pocas pérdidas seguidas pierdes la cuenta. Baja el riesgo por operación.', 'bad'] : ['Riesgo razonable para este drawdown.', 'good']]; }}
};
function instSel(val = 'MGC Micro Oro') { return `<label class="f"><span>Contrato</span><select name="inst">${CONTRATOS.map(c => `<option ${c[0] === val ? 'selected' : ''} value="${esc(c[0])}">${esc(c[0])} (US$${n(c[1])}/punto)</option>`).join('')}</select></label>`; }
function abrirTool(k) {
  const t = TOOLS[k]; render('herramientas', false);
  view.innerHTML = `<button class="btn sm" data-go="herramientas">← Calculadoras</button><h1 style="margin-top:14px">${t.ico} ${esc(t.nombre)}</h1><form class="card" id="tf" autocomplete="off">${t.form()}</form><div id="tr"></div>`;
  const f = document.getElementById('tf'), out = document.getElementById('tr'); bindSeg(f);
  const go = () => { const r = t.run(readForm(f)); out.innerHTML = resBox(r[0], r[1], r[2]); };
  f.addEventListener('input', go); f.addEventListener('submit', e => e.preventDefault()); go(); setActive('herramientas');
}

/* ---------- operación nueva / editar ---------- */
function formOperacion(id) {
  const t = S.trades.find(x => x.id === id);
  if (!t && !S.pro && S.trades.length >= LIMITE_GRATIS) return abrirPro('Llegaste al límite de ' + LIMITE_GRATIS + ' operaciones de la versión gratis.');
  const u = t || {fecha: hoy(), hora: new Date().toTimeString().slice(0, 5), inst: S.trades.length ? S.trades[S.trades.length - 1].inst : 'MGC Micro Oro', dir: 'Compra', cts: 1, ent: '', stp: '', sal: '', com: '', setup: S.settings.setups[0] || '', emo: 'Tranquilo', nota: ''};
  dlg.innerHTML = `<form id="of" autocomplete="off"><h1>${t ? 'Editar operación' : 'Nueva operación'}</h1>
   ${seg('dir', ['Compra', 'Venta'], u.dir, 'buy-sell')}
   <div class="grid2" style="margin-top:10px"><label class="f"><span>Fecha</span><input type="date" name="fecha" value="${esc(u.fecha)}" required></label><label class="f"><span>Hora</span><input type="time" name="hora" value="${esc(u.hora || '')}"></label></div>
   ${instSel(u.inst)}
   <div class="grid2">${num('cts', 'Contratos', u.cts, '1')}${num('com', 'Comisión total (US$)', u.com)}</div>
   <div class="grid3">${num('ent', 'Entrada', u.ent)}${num('stp', 'Stop', u.stp)}${num('sal', 'Salida', u.sal)}</div>
   <label class="f"><span>Setup</span><select name="setup">${[...new Set([...S.settings.setups, u.setup].filter(Boolean))].map(s => `<option ${s === u.setup ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
   <label class="f"><span>¿Cómo te sentías?</span><select name="emo">${EMOCIONES.map(s => `<option ${s === u.emo ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
   <label class="f"><span>Notas: ¿seguiste tu plan?</span><textarea name="nota">${esc(u.nota)}</textarea></label>
   <div id="prev"></div>
   <div class="row" style="margin-top:12px">${t ? '<button type="button" class="btn" id="del">🗑️ Borrar</button>' : ''}<button type="button" class="btn" id="cancel">Cancelar</button><button class="btn gold" type="submit">Guardar</button></div></form>`;
  const f = dlg.querySelector('#of'); bindSeg(f);
  const prev = () => { const v = readForm(f); if (![v.ent, v.stp, v.sal, v.cts].every(Number.isFinite)) { f.querySelector('#prev').innerHTML = ''; return; }
    const c = calc(v), lim = S.settings.capital * S.settings.riesgo / 100;
    f.querySelector('#prev').innerHTML = resBox([usd(c.res), rr(c.R)], [['Riesgo de la operación', usd(c.riesgo), c.riesgo > lim ? 'bad' : '']], c.riesgo > lim ? ['Arriesgaste más que tu límite (' + usd(lim) + ').', 'bad'] : null); };
  f.addEventListener('input', prev); prev();
  f.querySelector('#cancel').onclick = () => dlg.close();
  if (t) f.querySelector('#del').onclick = () => { if (confirm('¿Borrar esta operación?')) { S.trades = S.trades.filter(x => x.id !== id); save(); dlg.close(); render('bitacora'); } };
  f.addEventListener('submit', e => { e.preventDefault(); const v = readForm(f);
    if (![v.ent, v.stp, v.sal].every(Number.isFinite) || !(v.cts > 0)) return toast('Completa entrada, stop, salida y contratos.');
    const o = {id: t ? t.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 6), fecha: v.fecha, hora: v.hora, inst: v.inst, dir: v.dir, cts: v.cts, ent: v.ent, stp: v.stp, sal: v.sal, com: Number.isFinite(v.com) ? v.com : 0, setup: v.setup, emo: v.emo, nota: v.nota.slice(0, 1000)};
    S.trades = t ? S.trades.map(x => x.id === t.id ? o : x) : [...S.trades, o]; save(); dlg.close(); toast(t ? 'Operación actualizada' : 'Operación guardada'); render('bitacora'); });
  dlg.showModal();
}

/* ---------- Pro ---------- */
function abrirPro(motivo) {
  dlg.innerHTML = `<h1>⭐ RACHS Trader Pro</h1>${motivo ? `<p class="msg">${esc(motivo)}</p>` : ''}
   <ul style="padding-left:20px;line-height:1.9"><li>Operaciones <b>ilimitadas</b></li><li>Estadísticas por <b>setup, día y emoción</b></li><li>Copia de seguridad y exportar a Excel</li><li>Incluye la <b>Bitácora de Trading en Excel + guía PDF</b></li></ul>
   <a class="btn gold block" href="${COMPRAR_PRO}" target="_blank" rel="noopener">Comprar Pro</a>
   <form id="pf" style="margin-top:16px"><label class="f"><span>¿Ya compraste? Escribe tu código Pro</span><input name="code" autocapitalize="characters" placeholder="Código de la guía"></label>
   <div class="row"><button type="button" class="btn" id="pc">Cerrar</button><button class="btn gold">Activar</button></div></form>`;
  dlg.querySelector('#pc').onclick = () => dlg.close();
  dlg.querySelector('#pf').addEventListener('submit', async e => { e.preventDefault(); const code = e.target.code.value.trim().toUpperCase();
    try { const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)))).map(b => b.toString(16).padStart(2, '0')).join('');
      if (h === PRO_HASH) { S.pro = true; save(); dlg.close(); toast('¡Pro activado! 🦅'); proBadge(); render(cur); } else toast('Código incorrecto. Revísalo en tu guía.'); }
    catch (err) { toast('Abre la app desde su dirección https para activar Pro.'); } });
  if (!dlg.open) dlg.showModal();
}
const proBadge = () => { const b = document.getElementById('proBadge'); b.textContent = S.pro ? 'PRO' : 'GRATIS'; b.classList.toggle('pro', S.pro); };

/* ---------- datos ---------- */
function descargar(nombre, tipo, contenido) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contenido], {type: tipo})); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
function exportCSV() {
  if (!S.pro) return abrirPro('Exportar a Excel es parte de Pro.');
  const q = s => '"' + String(s ?? '').replace(/"/g, '""') + '"';
  const filas = [['Fecha', 'Hora', 'Instrumento', 'Dirección', 'Contratos', 'Entrada', 'Stop', 'Salida', 'Comisión', 'Setup', 'Emoción', 'Notas', 'Riesgo US$', 'Resultado US$', 'R'].map(q).join(';')];
  for (const t of S.trades) { const c = calc(t); filas.push([t.fecha, t.hora, t.inst, t.dir, t.cts, t.ent, t.stp, t.sal, t.com, t.setup, t.emo, t.nota, c.riesgo.toFixed(2), c.res.toFixed(2), Number.isFinite(c.R) ? c.R.toFixed(2) : ''].map(x => q(typeof x === 'number' ? String(x).replace('.', ',') : String(x ?? '').replace(/^(-?\d+)\.(\d+)$/, '$1,$2'))).join(';')); }
  descargar('rachs-operaciones-' + hoy() + '.csv', 'text/csv;charset=utf-8', '﻿' + filas.join('\n'));
}
function backup() { if (!S.pro) return abrirPro('La copia de seguridad es parte de Pro.'); descargar('rachs-trader-copia-' + hoy() + '.json', 'application/json', JSON.stringify({app: 'rachs-trader', v: 1, fecha: new Date().toISOString(), datos: S}, null, 1)); }
function restore() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (d.app !== 'rachs-trader' || !d.datos || !Array.isArray(d.datos.trades)) throw 0;
    if (!confirm('Esto reemplaza tus datos actuales por la copia del ' + (d.fecha || '').slice(0, 10) + '. ¿Continuar?')) return;
    const pro = S.pro || !!d.datos.pro; S = Object.assign(structuredClone(DEF), d.datos); S.pro = pro; save(); proBadge(); toast('Copia restaurada'); render('bitacora'); } catch (e) { toast('Ese archivo no es una copia de RACHS Trader.'); } }; r.readAsText(f); };
  i.click();
}
function editChecklist() {
  dlg.innerHTML = `<form id="cf"><h1>Mi checklist</h1><label class="f"><span>Una regla por línea</span><textarea name="c" rows="8">${esc(S.checklist.join('\n'))}</textarea></label>
   <div class="row"><button type="button" class="btn" id="cc">Cancelar</button><button class="btn gold">Guardar</button></div></form>`;
  dlg.querySelector('#cc').onclick = () => dlg.close();
  dlg.querySelector('#cf').addEventListener('submit', e => { e.preventDefault(); S.checklist = e.target.c.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 15); S.checks = []; save(); dlg.close(); render('plan'); });
  dlg.showModal();
}

/* ---------- mercado ---------- */
function tv(id, widget, cfg) {
  const box = document.getElementById(id); if (!box) return;
  box.innerHTML = '<div class="tradingview-widget-container" style="height:100%"><div class="tradingview-widget-container__widget" style="height:100%"></div></div>';
  if (!navigator.onLine) { box.innerHTML = '<div class="empty">Sin conexión a internet.</div>'; return; }
  const s = document.createElement('script'); s.src = 'https://s3.tradingview.com/external-embedding/' + widget + '.js'; s.async = true; s.textContent = JSON.stringify(cfg);
  box.firstChild.appendChild(s);
}
function sesiones() {
  const ny = new Date(new Date().toLocaleString('en-US', {timeZone: 'America/New_York'})), h = ny.getHours() + ny.getMinutes() / 60, d = ny.getDay();
  const fin = d === 6 || (d === 0 && h < 18) || (d === 5 && h >= 17);
  const enRango = (a, b) => a < b ? h >= a && h < b : h >= a || h < b;
  const S2 = [['Asia (Tokio)', 19, 4], ['Londres', 3, 12], ['Nueva York', 8, 17], ['Bolsa de NY (acciones)', 9.5, 16]];
  const globex = !fin && !(h >= 17 && h < 18);
  const hora = x => { const t = new Date(ny); t.setHours(Math.floor(x), Math.round((x % 1) * 60), 0, 0); const diff = new Date() - ny; return new Date(t.getTime() + diff).toLocaleTimeString(loc, {hour: '2-digit', minute: '2-digit'}); };
  const el = document.getElementById('sesiones'); if (!el) return;
  document.getElementById('horaNY').textContent = '· Nueva York ' + ny.toLocaleTimeString(loc, {hour: '2-digit', minute: '2-digit'});
  el.innerHTML = `<div class="sess"><span><span class="dot ${globex ? 'on' : ''}"></span>Futuros CME (Globex)</span><span class="small ${globex ? 'good' : 'soft'}">${globex ? 'Abierto' : fin ? 'Cerrado (fin de semana)' : 'Pausa diaria'}</span></div>` +
    S2.map(([nm, a, b]) => { const on = !fin && d !== 0 && enRango(a, b) || (nm.startsWith('Asia') && d === 0 && h >= 19); return `<div class="sess"><span><span class="dot ${on ? 'on' : ''}"></span>${nm}</span><span class="small soft">${hora(a)} – ${hora(b)} (tu hora)</span></div>`; }).join('');
}

/* ---------- instalar ---------- */
let promptInstalar = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalar = e; });
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const instalarAviso = () => instalada() ? '' : `<div class="card" style="margin-top:14px"><b>📲 Instálala en tu teléfono</b><p class="small soft" style="margin-top:4px">Queda con el ícono del águila en tu pantalla de inicio y funciona sin internet.</p><button class="btn sm" data-go="instalar">Ver cómo</button></div>`;
function instalar() {
  if (promptInstalar) { promptInstalar.prompt(); promptInstalar = null; return; }
  dlg.innerHTML = `<h1>📲 Instalar RACHS Trader</h1><p><b>iPhone (Safari):</b> toca el botón <b>Compartir</b> (cuadrado con flecha ↑) → <b>Agregar a inicio</b> → <b>Agregar</b>.</p>
   <p><b>Android (Chrome):</b> toca el menú <b>⋮</b> → <b>Instalar aplicación</b> o <b>Agregar a la pantalla principal</b>.</p><button class="btn gold block" id="ic">Entendido</button>`;
  dlg.querySelector('#ic').onclick = () => dlg.close(); dlg.showModal();
}

/* ---------- navegación ---------- */
let cur = 'inicio';
function setActive(tab) { document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); }
function render(tab, draw = true) { cur = tab; setActive(tab); if (draw) { TABS[tab](); bindSeg(view); view.focus({preventScroll: true}); window.scrollTo(0, 0); } if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab); }
document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) render(b.dataset.tab); });
document.addEventListener('click', e => {
  const g = e.target.closest('[data-go]'), ed = e.target.closest('[data-edit]');
  if (ed) return formOperacion(ed.dataset.edit);
  if (!g) return; e.preventDefault(); const go = g.dataset.go;
  if (go.startsWith('tool:')) return abrirTool(go.slice(5));
  ({nueva: () => formOperacion(), pro: () => abrirPro(), 'export-csv': exportCSV, backup, restore, 'edit-check': editChecklist, instalar}[go] || (() => render(go)))();
});
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
window.addEventListener('resize', () => { const c = document.getElementById('curva'); if (c) curvaCanvas(c, stats(S.trades).curva); });
proBadge();
render(TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'inicio');
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
