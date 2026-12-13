// App: Calculadora de notas Chile (Calculadoras RACHS). Promedio de notas 1,0 a 7,0, nota que necesito y escala de notas.
(() => {
  const box = document.querySelector('[data-app="calculadora-notas-chile"]'); if (!box) return;
  const $ = s => box.querySelector(s), KEY = 'rachs-app-notas';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const nf = (x, d = 1) => Number.isFinite(x) ? x.toLocaleString('es-CL', {minimumFractionDigits: d, maximumFractionDigits: d}) : '—';
  const num = (x, d = 1) => Number.isFinite(x) ? x.toLocaleString('es-CL', {maximumFractionDigits: d}) : '—';
  // Acepta "5,5", "5.5" y "55" (= 5,5). Devuelve null si está vacío y NaN si no es un número.
  const leerNota = t => { t = String(t).trim().replace(',', '.'); if (t === '') return null; if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
    let x = parseFloat(t); if (Number.isInteger(x) && x >= 10 && x <= 70) x /= 10; return x; };
  const leerNum = t => { t = String(t).trim().replace(',', '.'); if (t === '') return null; return /^\d+(\.\d+)?$/.test(t) ? parseFloat(t) : NaN; };

  let st = {pond: false, red: 'ap', meta: '4,0', filas: [{n: '5,2', p: ''}, {n: '3,8', p: ''}, {n: '4,5', p: ''}, {n: '', p: ''}], tab: 'prom'};
  try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && Array.isArray(s.filas)) st = Object.assign(st, s); } catch (e) {}
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  const redondear = x => st.red === 'tr' ? Math.floor(x * 10 + 1e-9) / 10 : st.red === 'dos' ? Math.round(x * 100 + 1e-9) / 100 : Math.round(x * 10 + 1e-9) / 10;
  const dec = () => st.red === 'dos' ? 2 : 1;

  // ---------- Mi promedio ----------
  function dibujarLista() {
    $('#ntlista').classList.toggle('pond', st.pond);
    $('#ntlista').innerHTML = st.filas.map((f, i) => `<div class="nt-fila" data-i="${i}"><span class="nt-num">${i + 1}</span>
      <label class="nt-campo"><small>Nota</small><input type="text" inputmode="decimal" maxlength="4" data-k="n" value="${esc(f.n)}" placeholder="—" aria-label="Nota ${i + 1}"></label>
      ${st.pond ? `<label class="nt-campo"><small>Vale</small><span class="nt-pct"><input type="text" inputmode="decimal" maxlength="5" data-k="p" value="${esc(f.p)}" placeholder="0" aria-label="Porcentaje de la nota ${i + 1}">%</span></label>` : ''}
      <button type="button" class="nt-x" data-del="${i}" aria-label="Quitar nota ${i + 1}">✕</button></div>`).join('');
  }

  function calcular() {
    const err = m => { $('#ntbig').textContent = '—'; $('#ntsub').textContent = ''; $('#ntrows').innerHTML = ''; $('#ntmetas').innerHTML = ''; $('#ntmsg').textContent = m; $('#ntmsg').className = 'msg bad'; };
    const meta = leerNota(st.meta);
    if (meta === null || !(meta >= 1 && meta <= 7)) return err('La nota que quieres debe estar entre 1,0 y 7,0.');
    const tengo = [], faltan = [];
    for (let i = 0; i < st.filas.length; i++) {
      const f = st.filas[i], n = leerNota(f.n), p = st.pond ? leerNum(f.p) : 1;
      if (Number.isNaN(n)) return err(`La nota ${i + 1} no es un número. Escribe por ejemplo 5,5.`);
      if (n !== null && !(n >= 1 && n <= 7)) return err(`La nota ${i + 1} (${f.n}) no es válida: en Chile las notas van de 1,0 a 7,0.`);
      if (st.pond && Number.isNaN(p)) return err(`El porcentaje de la nota ${i + 1} no es un número.`);
      if (st.pond && n !== null && !(p > 0)) return err(`Falta el porcentaje de la nota ${i + 1}.`);
      if (n !== null) tengo.push([n, p]); else faltan.push(p);
    }
    if (!tengo.length) return err('Escribe al menos una nota para calcular tu promedio.');
    const sumP = tengo.reduce((a, x) => a + x[1], 0), sumNP = tengo.reduce((a, x) => a + x[0] * x[1], 0);
    let pend; // peso de lo que falta
    if (st.pond) { if (sumP > 100 + 1e-9) return err(`Los porcentajes de tus notas suman ${num(sumP)} %: no pueden pasar del 100 %.`); pend = 100 - sumP; }
    else pend = faltan.length;
    const actual = sumNP / sumP, actualR = redondear(actual);
    const final = x => (sumNP + pend * x) / (sumP + pend);
    // Nota mínima (de 0,1 en 0,1) que hay que sacar en todo lo que falta para llegar a una meta
    const necesito = m => { for (let k = 10; k <= 70; k++) if (redondear(final(k / 10)) >= m - 1e-9) return k / 10; return null; };
    const aprob = 4;
    $('#ntbig').textContent = nf(actualR, dec());
    $('#ntsub').textContent = pend > 0 ? 'promedio con las notas que tienes' : 'promedio final';
    const rows = [['Notas que tienes', String(tengo.length)], ['Promedio sin redondear', nf(actual, 3)]];
    if (st.pond) rows.push(['Porcentaje ya evaluado', num(sumP) + ' %'], ['Porcentaje que falta', num(pend) + ' %']);
    else rows.push(['Notas que te faltan', String(pend)]);
    $('#ntrows').innerHTML = rows.map(r => `<div><small>${esc(r[0])}</small><b>${esc(r[1])}</b></div>`).join('');
    const msg = $('#ntmsg');
    if (!(pend > 0)) {
      $('#ntmetas').innerHTML = '';
      const ok = actualR >= aprob - 1e-9;
      msg.textContent = (ok ? '✅ Con este promedio apruebas. ' : '❌ Con este promedio no alcanzas el 4,0. ') + (st.pond ? 'Si te falta alguna evaluación, revisa que sus porcentajes sumen 100 %.' : 'Si te falta alguna nota, agrega una fila y déjala en blanco.');
      msg.className = 'msg ' + (ok ? 'good' : 'bad'); return;
    }
    const metas = [...new Set([meta, 4, 5, 6, 7])].sort((a, b) => a - b);
    const quien = st.pond ? `en el ${num(pend)} % que falta` : pend === 1 ? 'en la nota que falta' : `en cada una de las ${pend} notas que faltan`;
    $('#ntmetas').innerHTML = `<p class="nt-mt">Para terminar con… necesitas ${esc(quien)}:</p>` + metas.map(m => { const x = necesito(m);
      const txt = x === null ? 'no alcanza' : x <= 1 ? 'ya lo tienes' : nf(x);
      return `<div class="nt-meta${m === meta ? ' yo' : ''}${x === null ? ' no' : ''}"><span>${nf(m)}</span><b>${txt}</b></div>`; }).join('');
    const x = necesito(meta);
    if (x === null) { msg.textContent = `Aunque saques 7,0 ${quien}, terminarías con ${nf(redondear(final(7)), dec())}. No alcanzas el ${nf(meta)}, pero cada décima suma: ¡a darlo todo!`; msg.className = 'msg bad'; }
    else if (x <= 1) { msg.textContent = `🎉 Aunque saques 1,0 ${quien}, terminas con ${nf(redondear(final(1)), dec())}: ya tienes asegurado el ${nf(meta)}.`; msg.className = 'msg good'; }
    else { msg.textContent = `🎯 Necesitas un ${nf(x)} ${quien} para terminar con ${nf(meta)} (quedarías con ${nf(redondear(final(x)), dec())}).`; msg.className = 'msg' + (x <= 5.5 ? ' good' : ''); }
  }

  // ---------- Escala de notas ----------
  const ef = $('#ntesc');
  function notaEscala(p, max, E) { const r = p < E ? 1 + 3 * p / E : 4 + 3 * (p - E) / (max - E); return Math.round(Math.min(7, Math.max(1, r)) * 10 + 1e-9) / 10; }
  let tablaImp = '';
  function escala() {
    const v = {}; for (const el of ef.elements) if (el.name) v[el.name] = parseFloat(el.value);
    try { const s = {}; for (const el of ef.elements) if (el.name) s[el.name] = el.value; st.esc = s; guardar(); } catch (e) {}
    const err = m => { $('#ebig').textContent = '—'; $('#esub').textContent = ''; $('#erows').innerHTML = ''; $('#etabla').innerHTML = ''; tablaImp = ''; $('#emsg').textContent = m; $('#emsg').className = 'msg bad'; };
    if (!(v.emax > 0 && v.emax <= 1000)) return err('El puntaje máximo debe ser mayor que 0 (hasta 1.000).');
    if (!(v.eexi >= 1 && v.eexi <= 99)) return err('La exigencia debe estar entre 1 y 99 %. Lo más común es 60 %.');
    const E = v.emax * v.eexi / 100;
    $('#erows').innerHTML = [['Puntaje para el 4,0', num(E, 2) + ' pts'], ['Puntaje máximo (7,0)', num(v.emax, 2) + ' pts'], ['Exigencia', num(v.eexi) + ' %']]
      .map(r => `<div><small>${esc(r[0])}</small><b>${esc(r[1])}</b></div>`).join('');
    if (Number.isFinite(v.epun) && v.epun >= 0 && v.epun <= v.emax) {
      const nt = notaEscala(v.epun, v.emax, E);
      $('#ebig').textContent = nf(nt); $('#esub').textContent = `con ${num(v.epun, 2)} de ${num(v.emax, 2)} puntos`;
      $('#emsg').textContent = nt >= 4 ? '✅ Nota aprobatoria.' : `❌ Nota bajo 4,0. Le faltan ${num(Math.max(0, E - v.epun), 2)} puntos para el 4,0.`; $('#emsg').className = 'msg ' + (nt >= 4 ? 'good' : 'bad');
    } else { $('#ebig').textContent = '—'; $('#esub').textContent = ''; $('#emsg').textContent = `Escribe un puntaje obtenido entre 0 y ${num(v.emax, 2)} para ver su nota.`; $('#emsg').className = 'msg'; }
    let paso = v.epaso > 0 ? v.epaso : 1; while (v.emax / paso > 400) paso *= 2;
    const filas = []; for (let k = 0; k * paso <= v.emax + 1e-9; k++) filas.push(Math.round(k * paso * 100) / 100);
    if (filas[filas.length - 1] < v.emax) filas.push(v.emax);
    const celdas = filas.map(p => [p, notaEscala(p, v.emax, E)]);
    $('#etabla').innerHTML = celdas.map(([p, nt]) => `<div class="${nt >= 4 ? 'ok' : 'rep'}"><span>${num(p, 2)} pts</span><b>${nf(nt)}</b></div>`).join('');
    tablaImp = `<h1>Escala de notas</h1><p>Puntaje máximo: <b>${num(v.emax, 2)}</b> · Exigencia: <b>${num(v.eexi)} %</b> · 4,0 con <b>${num(E, 2)}</b> puntos · Nota mínima 1,0 y máxima 7,0</p>
      <table><thead><tr>${'<th>Puntaje</th><th>Nota</th>'.repeat(4)}</tr></thead><tbody>${Array.from({length: Math.ceil(celdas.length / 4)}, (_, r) => {
        const h = Math.ceil(celdas.length / 4); return '<tr>' + [0, 1, 2, 3].map(c => { const x = celdas[c * h + r]; return x ? `<td>${num(x[0], 2)}</td><td class="${x[1] >= 4 ? '' : 'r'}">${nf(x[1])}</td>` : '<td></td><td></td>'; }).join('') + '</tr>'; }).join('')}</tbody></table>`;
  }
  $('#eprint').addEventListener('click', () => {
    if (!tablaImp) return;
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Escala de notas</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:24px}h1{font-size:24px;margin:0 0 6px}table{border-collapse:collapse;width:100%;font-size:14px;margin-top:12px}th,td{border:1px solid #bbb;padding:3px 6px;text-align:center}th{background:#eee}td.r{color:#b3261e;font-weight:bold}.pie{margin-top:20px;font-size:12px;color:#666}</style></head><body>${tablaImp}<p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/calculadora-notas-chile.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  });

  // ---------- pestañas y eventos ----------
  function pestana(t) { st.tab = t; guardar();
    box.querySelectorAll('[data-tab]').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
    box.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== t; }); }
  box.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => pestana(b.dataset.tab)));
  $('#ntlista').addEventListener('input', e => { const i = e.target.closest('.nt-fila'); if (!i || !e.target.dataset.k) return; st.filas[+i.dataset.i][e.target.dataset.k] = e.target.value; guardar(); calcular(); });
  $('#ntlista').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return;
    st.filas.splice(+b.dataset.del, 1); if (!st.filas.length) st.filas.push({n: '', p: ''}); guardar(); dibujarLista(); calcular(); });
  $('#ntadd').addEventListener('click', () => { if (st.filas.length >= 40) return; st.filas.push({n: '', p: ''}); guardar(); dibujarLista(); calcular();
    const ins = box.querySelectorAll('#ntlista [data-k="n"]'); ins[ins.length - 1].focus(); });
  $('#ntlimpiar').addEventListener('click', () => { st.filas = [{n: '', p: ''}, {n: '', p: ''}, {n: '', p: ''}]; guardar(); dibujarLista(); calcular(); });
  $('#ntpond').addEventListener('change', e => { st.pond = e.target.checked; guardar(); dibujarLista(); calcular(); });
  $('#ntred').addEventListener('change', e => { st.red = e.target.value; guardar(); calcular(); });
  $('#ntmeta').addEventListener('input', e => { st.meta = e.target.value; guardar(); calcular(); });
  ef.addEventListener('input', escala); ef.addEventListener('change', escala); ef.addEventListener('submit', e => e.preventDefault());

  if (st.esc) for (const k in st.esc) if (ef.elements[k]) ef.elements[k].value = st.esc[k];
  $('#ntpond').checked = st.pond; $('#ntred').value = ['ap', 'tr', 'dos'].includes(st.red) ? st.red : 'ap'; st.red = $('#ntred').value; $('#ntmeta').value = st.meta;
  dibujarLista(); calcular(); escala(); pestana(st.tab === 'esc' ? 'esc' : 'prom');
  box.dataset.ok = '1';
})();
