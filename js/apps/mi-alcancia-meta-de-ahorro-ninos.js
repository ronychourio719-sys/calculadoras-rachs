// App: Mi alcancía, meta de ahorro (Calculadoras RACHS). Para niños: sin anuncios, sin registro, sin datos personales.
(() => {
  const box = document.querySelector('[data-app="mi-alcancia-meta-de-ahorro-ninos"]'); if (!box) return;
  const $ = s => box.querySelector(s), R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), de = l => l[R(0, l.length - 1)];
  const mezclar = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pesos = x => '$' + String(x).replace(/\B(?=(\d{3})+$)/g, '.');
  const sems = k => k + (k === 1 ? ' semana' : ' semanas');
  const MAX = 1000000, PREGS = 8, PIEZAS = 20, KEY = 'rachs-alcancia';

  // Metas con precio inventado: [dibujo, nombre, precio, color 1, color 2, adornos]
  const METAS = [['⚽', 'una pelota', 10000, '#8be28b', '#bfeaff', '🌳 ☀️ 🌼 🥅'], ['🧸', 'un peluche', 8000, '#ffd6e7', '#fff1c9', '💛 🎀 ⭐ 🎈'],
    ['📚', 'unos libros', 7000, '#cfe3ff', '#fff3cf', '🦉 ✏️ 🌙 🔎'], ['🎨', 'unas pinturas', 6000, '#ffe3b3', '#d9f7ea', '🌈 🖍️ 🦋 🖌️'],
    ['🛹', 'una patineta', 25000, '#d7ccff', '#c9f1ff', '⚡ 🏙️ ⭐ 🧢'], ['🚲', 'una bicicleta', 90000, '#b9efc4', '#cfeaff', '🌳 ☁️ 🌻 🏔️'],
    ['🎡', 'un paseo', 12000, '#bfe3ff', '#ffe0ef', '🍿 🎈 ☁️ 🎵'], ['🎁', 'un regalo', 5000, '#ffd9d2', '#fff4cc', '🎂 🎉 💝 🎈']];
  const ORDEN = [12, 3, 17, 8, 0, 14, 6, 19, 10, 1, 15, 5, 11, 18, 4, 9, 16, 2, 13, 7];   // en qué orden se destapan las piezas
  const DINERO = [10, 50, 100, 500, 1000, 2000, 5000, 10000];

  let st = {modo: 'meta', meta: 0, precio: 10000, semanal: 1000, tengo: 0, movs: [], nivel: 1, sonido: true, rec: {}};
  const entero = x => Number.isInteger(x) && x >= 0 && x <= MAX;
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (['meta', 'chancho', 'juego'].includes(s.modo)) st.modo = s.modo; if (METAS[s.meta]) st.meta = s.meta; if ([1, 2, 3].includes(s.nivel)) st.nivel = s.nivel;
    ['precio', 'semanal', 'tengo'].forEach(k => { if (entero(s[k])) st[k] = s[k]; });
    if (Array.isArray(s.movs)) st.movs = s.movs.filter(x => Number.isInteger(x) && x > 0).slice(-50);
    if (s.sonido === false) st.sonido = false; if (s.rec && typeof s.rec === 'object') st.rec = s.rec; } catch (e) {}
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

  let ac = null;
  function tono(fs, dur = .16) { if (!st.sonido) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; o.connect(g); g.connect(ac.destination);
    const t = ac.currentTime + k * .1; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.15, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.start(t); o.stop(t + dur + .02); }); } catch (e) {} }

  const ver = (ids, v) => ids.split(' ').forEach(id => { $('#al' + id).hidden = !v; });
  const faltan = () => Math.max(0, st.precio - st.tengo);
  const semanas = (falta, s) => Math.ceil(falta / s);
  const fecha = k => { const d = new Date(); d.setDate(d.getDate() + 7 * k); return d.toLocaleDateString('es-CL', {day: 'numeric', month: 'long', year: 'numeric'}); };
  function marcar() {
    box.querySelectorAll('#almodos button').forEach(b => { const x = b.dataset.m === st.modo; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    box.querySelectorAll('#alniveles button').forEach(b => { const x = +b.dataset.n === st.nivel; b.classList.toggle('on', x); b.setAttribute('aria-pressed', x); });
    box.querySelectorAll('.al-snd').forEach(b => { b.textContent = st.sonido ? '🔊' : '🔇'; b.setAttribute('aria-pressed', st.sonido); });
    ver('niveles', st.modo === 'juego');
  }

  // ---- 1. elegir la meta ----
  function leer(id) { const x = Math.round(parseFloat($('#al' + id).value)); return Number.isFinite(x) ? Math.min(MAX, Math.max(0, x)) : 0; }
  function dibujarMeta() {
    $('#almetas').innerHTML = METAS.map((m, i) => `<button type="button" data-i="${i}" class="${i === st.meta ? 'on' : ''}" aria-pressed="${i === st.meta}"><b>${m[0]}</b>${m[1]}</button>`).join('');
    plan();
  }
  function plan() {
    const s = st.semanal, f = faltan(), p = $('#alplan');
    $('#alir').disabled = !st.precio;
    if (!st.precio) { p.innerHTML = '<p>🏷️ Escribe cuánto cuesta tu meta.</p>'; return; }
    if (!f) { p.innerHTML = `<p>🎉 ¡Ya tienes ${pesos(st.tengo)} y te alcanza!</p>`; return; }
    if (!s) { p.innerHTML = '<p>📅 Escribe cuánto puedes guardar cada semana. ¡Aunque sea una moneda!</p>'; return; }
    const k = semanas(f, s), filas = [['🐢', Math.round(s / 2)], ['🐰', s], ['🚀', s * 2]].filter(x => x[1] > 0), mayor = semanas(f, filas[0][1]);
    p.innerHTML = `<p class="al-g">${METAS[st.meta][0]} Te faltan <b>${pesos(f)}</b>. Llegas en <b>${sems(k)}</b></p>` + (k <= 520 ? `<p>Más o menos el ${fecha(k)}.</p>` : '<p>Es mucho tiempo. ¿Partimos con una meta más chica?</p>')
      + `<div class="al-carrera"><p><b>¿Y si guardas menos o más?</b></p>${filas.map(([e, v]) => { const n = semanas(f, v); return `<div class="${v === s ? 'yo' : ''}"><span>${e} ${pesos(v)}</span><i><u style="width:${Math.max(4, n / mayor * 100).toFixed(1)}%"></u></i><em>${sems(n)}</em></div>`; }).join('')}</div>`;
  }

  // ---- 2. la alcancía ----
  function chancho(f) {              // dibujo propio; se llena de abajo hacia arriba
    const y = 158 - 116 * Math.min(1, f);
    return `<svg viewBox="0 0 220 190"><defs><clipPath id="alclip"><ellipse cx="104" cy="100" rx="80" ry="58"/></clipPath></defs>
      <path d="M24 92q-18-4-14-18t14-4" fill="none" stroke="#d9668a" stroke-width="6" stroke-linecap="round"/>
      <g fill="#e87fa0"><rect x="54" y="140" width="24" height="38" rx="10"/><rect x="128" y="140" width="24" height="38" rx="10"/><path d="M128 50l12-32 24 26z"/></g>
      <ellipse cx="104" cy="100" rx="80" ry="58" fill="#ffe3ec"/><g clip-path="url(#alclip)"><rect class="al-nivel" x="20" y="${y.toFixed(1)}" width="170" height="130" fill="#ffc83d"/><path d="M20 ${y.toFixed(1)}h170" stroke="#fff3c4" stroke-width="5"/></g>
      <ellipse cx="104" cy="100" rx="80" ry="58" fill="none" stroke="#e87fa0" stroke-width="7"/>
      <rect x="82" y="44" width="44" height="8" rx="4" fill="#7a2f49"/><circle cx="150" cy="86" r="6" fill="#3a1b28"/><circle cx="152" cy="84" r="2" fill="#fff"/>
      <ellipse cx="184" cy="104" rx="17" ry="20" fill="#f59ab5" stroke="#e87fa0" stroke-width="5"/><circle cx="179" cy="104" r="3.5" fill="#7a2f49"/><circle cx="189" cy="104" r="3.5" fill="#7a2f49"/>
      <path d="M142 ${f >= 1 ? '120q14 18 26 4' : '126q11 8 20 0'}" fill="none" stroke="#7a2f49" stroke-width="4" stroke-linecap="round"/></svg>`;
  }
  const piezas = () => st.precio ? Math.min(PIEZAS, Math.floor(st.tengo * PIEZAS / st.precio)) : 0;
  function dibujarChancho() {
    const m = METAS[st.meta], f = faltan(), parte = st.precio ? Math.min(1, st.tengo / st.precio) : 0, n = piezas(), ok = st.precio > 0 && !f, ad = m[5].split(' ');
    $('#altit').textContent = `${m[0]} Meta: ${pesos(st.precio)}`;
    const libres = new Set(ORDEN.slice(0, n));
    $('#alfoto').style.background = `linear-gradient(${m[4]},${m[3]})`;
    $('#alfoto').setAttribute('aria-label', `Dibujo de ${m[1]}: ${n} de ${PIEZAS} piezas destapadas`);
    $('#alfoto').innerHTML = ad.map((e, i) => `<span class="a${i}">${e}</span>`).join('') + `<b>${m[0]}</b><div>${Array.from({length: PIEZAS}, (_, i) => `<i class="${libres.has(i) ? 'ya' : ''}">?</i>`).join('')}</div>`;
    $('#alpig').innerHTML = chancho(parte);
    $('#altengo').innerHTML = `Tienes <b>${pesos(st.tengo)}</b>${ok || !st.precio ? '' : `<small>Te faltan ${pesos(f)}</small>`}`;
    $('#almeter').style.width = (parte * 100).toFixed(1) + '%';
    const k = st.semanal ? semanas(f, st.semanal) : 0, fr = $('#alfrase'); fr.className = 'k-fb ' + (ok ? 'bien' : '');
    fr.textContent = !st.precio ? 'Primero elige tu meta 🌟' : ok ? `🎉 ¡Meta cumplida! Ya puedes comprar ${m[1]}.` : !st.tengo ? '¡Pon la primera moneda! 🪙'
      : (parte >= .75 ? '🔥 ¡Falta poquito!' : parte >= .5 ? '💪 ¡Ya pasaste la mitad!' : parte >= .25 ? '🌱 ¡Vas muy bien!' : '👏 ¡Buen comienzo!') + (k ? ` Te ${k === 1 ? 'queda' : 'quedan'} ${sems(k)}.` : '');
    ver('lista', ok); ver('semana', st.semanal > 0 && !ok); $('#alsemana').textContent = `📅 Guardar lo de la semana: ${pesos(st.semanal)}`;
    $('#aldes').disabled = !st.movs.length; $('#alcero').disabled = !st.tengo;
  }
  function poner(v) {
    if (st.tengo + v > MAX) { $('#alfrase').textContent = '🐷 ¡Uf, no cabe más!'; return; }
    const antes = piezas(), lista = st.precio > 0 && !faltan(); st.tengo += v; st.movs.push(v); st.movs = st.movs.slice(-50); guardar(); dibujarChancho();
    const svg = $('#alpig svg'); if (svg) svg.classList.add('salta');
    if (!lista && st.precio && !faltan()) tono([523, 659, 784, 1046]); else tono(piezas() > antes ? [660, 880] : [520], .1);
  }

  // ---- 3. desafíos ----
  function problema(n) {
    const tipo = de(['falta', 'semanas', 'junta', 'antes']), m = METAS[R(0, METAS.length - 1)], s = de(n === 1 ? [100, 200] : n === 2 ? [200, 500, 1000] : [500, 1500, 2000, 2500]);
    const k = n === 1 ? R(2, 5) : n === 2 ? R(3, 10) : R(4, 9), u = n === 1 ? 100 : n === 2 ? 100 : 500, num = (q, r, paso, pal, exp) => ({e: m[0], q, r, paso, pal, exp});
    if (tipo === 'falta') {
      const p = n === 1 ? R(3, 10) * 100 : n === 2 ? R(15, 100) * 100 : R(12, 60) * 500, t = R(1, p / u - 1) * u;
      if (n < 3) return num(`Quieres ${m[1]} de ${pesos(p)}. Ya tienes ${pesos(t)}. ¿Cuánto te falta?`, p - t, u, pesos, `Precio menos lo que tienes: ${pesos(p)} − ${pesos(t)} = ${pesos(p - t)}.`);
      const a = R(1, 4) * 500, t2 = Math.min(t, p - a - 500), tot = t2 + a;
      return num(`Quieres ${m[1]} de ${pesos(p)}. Tenías ${pesos(t2)} y hoy guardaste ${pesos(a)}. ¿Cuánto te falta?`, p - tot, u, pesos, `Primero suma lo que tienes: ${pesos(t2)} + ${pesos(a)} = ${pesos(tot)}. Después resta: ${pesos(p)} − ${pesos(tot)} = ${pesos(p - tot)}.`);
    }
    if (tipo === 'junta') {
      const t = n === 3 ? R(2, 8) * 500 : 0;
      return num((t ? `Tienes ${pesos(t)} y guardas` : 'Guardas') + ` ${pesos(s)} cada semana. ¿Cuánto tendrás en ${sems(k)}?`, t + s * k, s, pesos, `${k} veces ${pesos(s)} son ${pesos(s * k)}.` + (t ? ` Más los ${pesos(t)} que ya tenías: ${pesos(t + s * k)}.` : ''));
    }
    if (tipo === 'semanas') {
      const t = n === 3 ? R(1, 5) * 500 : 0, resto = n === 3 && s > 500 && Math.random() < .5 ? 500 : 0, p = t + s * k - resto, f = p - t;
      return num(`Quieres ${m[1]} de ${pesos(p)}. ${t ? `Ya tienes ${pesos(t)} y guardas` : 'Guardas'} ${pesos(s)} cada semana. ¿En cuántas semanas llegas?`, k, 1, sems,
        (t ? `Te faltan ${pesos(p)} − ${pesos(t)} = ${pesos(f)}. ` : '') + (resto ? `En ${sems(k - 1)} juntas ${pesos(s * (k - 1))} y no alcanza. En ${k} juntas ${pesos(s * k)} y sí alcanza.` : `${k} veces ${pesos(s)} son ${pesos(f)}: son ${sems(k)}.`));
    }
    // ¿quién llega antes?
    const s2 = de((n === 1 ? [100, 200] : n === 2 ? [200, 500, 1000] : [500, 1500, 2000, 2500]).filter(x => x !== s)); let k2 = n === 1 ? R(2, 5) : R(3, 9); if (k2 === k) k2 = k + 1;
    const A = '🐻 El oso', B = '🦊 El zorro', g = k < k2 ? A : B;
    return {e: '🐻 🏁 🦊', q: `El oso guarda ${pesos(s)} cada semana y quiere juntar ${pesos(s * k)}. El zorro guarda ${pesos(s2)} cada semana y quiere juntar ${pesos(s2 * k2)}. ¿Quién llega antes?`, r: g, ops: [A, B], pal: x => x,
      exp: `El oso demora ${sems(k)} y el zorro ${sems(k2)}. Llega antes ${g === A ? 'el oso' : 'el zorro'}.`};
  }
  function lista(n) { const l = [], ya = new Set(); while (l.length < PREGS) { const p = problema(n); if (!ya.has(p.q)) { ya.add(p.q); l.push(p); } } return l; }
  function opciones(p) {
    if (p.ops) return p.ops;
    const o = [p.r], pon = x => { if (x > 0 && o.length < 4 && !o.includes(x)) o.push(x); };
    mezclar([1, -1, 2, -2]).forEach(k => pon(p.r + k * p.paso)); for (let k = 3; o.length < 4; k++) pon(p.r + k * p.paso);
    return o.sort((a, b) => a - b);
  }
  let J = null;
  function empezar() { J = {nivel: st.nivel, i: 0, est: 0, l: lista(st.nivel)}; ver('fin', false); ver('juego', true); mostrar(); }
  function mostrar() {
    const p = J.p = J.l[J.i]; J.bloq = false; J.ops = opciones(p);
    $('#alnum').textContent = `Desafío ${J.i + 1} de ${PREGS}`; $('#alest').textContent = '⭐ ' + J.est; $('#aljmeter').style.width = J.i / PREGS * 100 + '%';
    $('#alemo').textContent = p.e; $('#alq').textContent = p.q; $('#alfb').className = 'k-fb'; $('#alfb').textContent = ''; $('#alpista').innerHTML = ''; ver('sig', false);
    $('#alopc').innerHTML = J.ops.map((o, i) => `<button type="button" data-o="${i}">${p.pal(o)}</button>`).join('');
  }
  function responder(b) {
    if (!J || J.bloq) return; J.bloq = true; const p = J.p, ok = J.ops[+b.dataset.o] === p.r;
    box.querySelectorAll('#alopc button').forEach(x => { x.disabled = true; if (J.ops[+x.dataset.o] === p.r) x.classList.add('bien'); }); if (!ok) b.classList.add('mal');
    if (ok) { J.est++; $('#alest').textContent = '⭐ ' + J.est; tono([660, 880]); } else tono([300, 220], .2);
    $('#alfb').className = 'k-fb ' + (ok ? 'bien' : 'mal'); $('#alfb').textContent = ok ? de(['⭐ ¡Muy bien!', '⭐ ¡Correcto!', '⭐ ¡Así se ahorra!', '⭐ ¡Excelente!']) : 'Casi. ¡Mira cómo se hace!';
    $('#alpista').innerHTML = `<p>💡 ${p.exp}</p>`; $('#aljmeter').style.width = (J.i + 1) / PREGS * 100 + '%'; ver('sig', true);
  }
  function avanzar() { if (!J || !J.bloq) return; J.i++; if (J.i < PREGS) return mostrar();
    const e = J.est, antes = st.rec[J.nivel], nuevo = !(antes >= e); if (nuevo) st.rec[J.nivel] = e; guardar(); ver('juego', false); ver('fin', true);
    $('#altrofeo').textContent = e === PREGS ? '🏆' : e >= 6 ? '🥇' : e >= 4 ? '🥈' : '🌱';
    $('#alfintxt').textContent = e === PREGS ? '¡Perfecto!' : e >= 6 ? '¡Muy bien!' : e >= 4 ? '¡Bien! Sigue practicando' : '¡A seguir practicando, tú puedes!';
    $('#alestrellas').innerHTML = Array.from({length: PREGS}, (_, i) => `<span>${i < e ? '⭐' : '☆'}</span>`).join('');
    $('#alfinsub').textContent = `Ganaste ${e} de ${PREGS} estrellas.` + (nuevo && antes !== undefined ? ' ¡Nuevo récord! 🎉' : !nuevo ? ` Tu récord en este nivel es ${antes}.` : '') + (e >= 7 && J.nivel < 3 ? ' ¿Te atreves con el nivel siguiente?' : '');
    if (e >= 6) tono([523, 659, 784, 1046]);
  }

  // ---- imprimir ----
  function imprimir(titulo, css, html) {
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${titulo}</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:20px;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:24px;margin:0 0 6px}.pie{margin-top:16px;font-size:12px;color:#666}${css}</style></head><body>${html}
      <p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/mi-alcancia-meta-de-ahorro-ninos.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  }
  function partes(p) { const v = Math.max(10, Math.ceil(p / PIEZAS / 10) * 10), n = Math.ceil(p / v); return Array.from({length: n}, (_, i) => i < n - 1 ? v : p - v * (n - 1)); }
  function colorear() {
    if (!st.precio) { st.modo = 'meta'; ir(); return; }
    const m = METAS[st.meta], l = partes(st.precio); let s = 0;
    imprimir('Mi alcancía para colorear', '.g{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin:16px 0}.g div{aspect-ratio:1;border:3px solid #111;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:19px;font-weight:700;break-inside:avoid}.g small{font-size:11px;font-weight:400;color:#555}.m{font-size:20px}.m span{font-size:54px;vertical-align:middle}',
      `<h1>🐷 Mi alcancía</h1><p class="m"><span>${m[0]}</span> Ahorro para ${m[1]}. Necesito <b>${pesos(st.precio)}</b>.</p><p>Pinta una moneda cada vez que guardes lo que dice adentro. Abajo, en chiquito, está cuánto llevas.</p>
      <div class="g">${l.map(v => `<div>${pesos(v)}<small>llevo ${pesos(s += v)}</small></div>`).join('')}</div><p>Empecé el ____ / ____ / ______ &nbsp;&nbsp; Llegué a mi meta el ____ / ____ / ______ 🎉</p>`);
  }
  function hoja() {
    const l = lista(st.nivel);
    imprimir('Hoja de desafíos de ahorro', 'li{margin:0 0 30px;font-size:17px;break-inside:avoid;line-height:1.4}.l{margin-top:24px;border-bottom:1px solid #999}.sol{page-break-before:always}.sol li{margin-bottom:10px;font-size:15px}',
      `<h1>🐷 Desafíos de ahorro</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p><ol>${l.map(p => `<li>${p.q}<div class="l"></div></li>`).join('')}</ol><div class="sol"><h1>Respuestas</h1><ol>${l.map(p => `<li><b>${p.pal(p.r)}</b>. ${p.exp}</li>`).join('')}</ol></div>`);
  }

  // ---- eventos ----
  const alTocar = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.disabled) fn(b); });
  function ir() {
    marcar(); guardar(); ver('fin', false); ver('meta', st.modo === 'meta'); ver('chancho', st.modo === 'chancho'); ver('juego', st.modo === 'juego');
    if (st.modo === 'meta') dibujarMeta(); else if (st.modo === 'chancho') dibujarChancho(); else empezar();
  }
  const campos = () => { $('#alprecio').value = st.precio || ''; $('#alsemanal').value = st.semanal || ''; };
  alTocar('#almodos', b => { st.modo = b.dataset.m; ir(); });
  alTocar('#alniveles', b => { st.nivel = +b.dataset.n; ir(); });
  alTocar('#almetas', b => { st.meta = +b.dataset.i; st.precio = METAS[st.meta][2]; campos(); guardar(); dibujarMeta(); });
  ['precio', 'semanal'].forEach(k => $('#al' + k).addEventListener('input', () => { st[k] = leer(k); guardar(); plan(); }));
  $('#almeta').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const k = b.dataset.d;
    st[k] = Math.min(MAX, Math.max(k === 'precio' ? 100 : 0, leer(k) + +b.dataset.p)); campos(); guardar(); plan(); });
  $('#alir').addEventListener('click', () => { st.modo = 'chancho'; ir(); });
  $('#aldin').innerHTML = DINERO.map(v => `<button type="button" data-v="${v}" aria-label="Guardar ${pesos(v)}"><i class="ti-p ${v < 1000 ? 'mon' : 'bil'} m${v}">${pesos(v)}</i></button>`).join('');
  alTocar('#aldin', b => poner(+b.dataset.v));
  $('#alsemana').addEventListener('click', () => poner(st.semanal));
  $('#aldes').addEventListener('click', () => { const v = st.movs.pop(); if (v) { st.tengo = Math.max(0, st.tengo - v); guardar(); dibujarChancho(); } });
  $('#alcero').addEventListener('click', () => { if (confirm('¿Vaciar la alcancía y partir de $0?')) { st.tengo = 0; st.movs = []; guardar(); dibujarChancho(); } });
  $('#alcompre').addEventListener('click', () => { st.tengo = Math.max(0, st.tengo - st.precio); st.movs = []; st.modo = 'meta'; ir(); });
  alTocar('#alopc', responder);
  $('#alsig').addEventListener('click', avanzar);
  $('#alotra').addEventListener('click', empezar);
  $('#alvolver').addEventListener('click', () => { st.modo = 'chancho'; ir(); });
  box.querySelectorAll('.al-snd').forEach(b => b.addEventListener('click', () => { st.sonido = !st.sonido; guardar(); marcar(); }));
  $('#alcolor').addEventListener('click', colorear);
  $('#alhoja').addEventListener('click', hoja);
  $('#alfull').addEventListener('click', () => { try { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen(); } catch (e) {} });

  campos(); ir();
  box.dataset.ok = '1';
})();
