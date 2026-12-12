// App: Matemáticas y dinero para niños (Calculadoras RACHS). Sin anuncios, sin registro, sin datos personales.
(() => {
  const box = document.querySelector('[data-app="matematicas-para-ninos"]'); if (!box) return;
  const $ = s => box.querySelector(s), R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), mezclar = a => { for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pesos = x => '$' + x.toLocaleString('es-CL');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const NOMBRES = {suma: 'Sumar', resta: 'Restar', multi: 'Multiplicar', divi: 'Dividir', dinero: 'Dinero'};
  const OBJ = [['🍎', 'Cuántas manzanas'], ['🍌', 'Cuántos plátanos'], ['⚽', 'Cuántas pelotas'], ['🖍️', 'Cuántos lápices'], ['🐟', 'Cuántos peces'], ['⭐', 'Cuántas estrellas']];
  const COSAS = [['🍦', 'un helado'], ['📒', 'un cuaderno'], ['🧃', 'un jugo'], ['🍪', 'galletas'], ['🎈', 'un globo'], ['🧸', 'un peluche']];
  let modo = 'suma', nivel = 1, sonido = true, i = 0, ok = 0, racha = 0, mejorRacha = 0, actual = null, bloqueado = false;
  try { const s = JSON.parse(localStorage.getItem('rachs-ninos') || '{}'); if (s.modo) modo = s.modo; if (s.nivel) nivel = s.nivel; if (s.sonido === false) sonido = false; } catch (e) {}
  const guardar = () => { try { localStorage.setItem('rachs-ninos', JSON.stringify({modo, nivel, sonido})); } catch (e) {} };

  // ---- generador de preguntas: {t: texto/HTML, r: respuesta (número), u: formato} ----
  function pregunta(m, nv) {
    if (m === 'suma') { const t = [10, 20, 100][nv - 1], a = R(nv === 3 ? 10 : 0, t), b = R(nv === 1 ? 0 : 1, t - (nv === 1 ? a : 0));
      if (nv === 1 && a + b <= 10 && Math.random() < .5) { const o = OBJ[R(0, OBJ.length - 1)]; return {t: `<span class="k-emo">${o[0].repeat(a) || '∅'}</span> + <span class="k-emo">${o[0].repeat(b) || '∅'}</span><small>¿${o[1]} hay en total?</small>`, r: a + b}; }
      return {t: `${a} + ${b} = ?`, r: a + b}; }
    if (m === 'resta') { const t = [10, 20, 100][nv - 1], a = R(1, t), b = R(0, a); return {t: `${a} − ${b} = ?`, r: a - b}; }
    if (m === 'multi') { const t = [[2, 5], [2, 7], [2, 10]][nv - 1], a = R(t[0], t[1]), b = R(1, 10); return {t: `${a} × ${b} = ?`, r: a * b}; }
    if (m === 'divi') { const t = [[2, 5], [2, 7], [2, 10]][nv - 1], b = R(t[0], t[1]), r = R(1, 10); return {t: `${b * r} ÷ ${b} = ?`, r}; }
    // dinero: monedas, vuelto, ahorro y "comprar barato y vender más caro"
    const tipo = nv === 1 ? R(0, 1) : nv === 2 ? R(0, 3) : R(1, 4);
    if (tipo === 0) { const mon = [10, 50, 100, 500].slice(0, nv === 1 ? 3 : 4), lista = Array.from({length: R(2, 5)}, () => mon[R(0, mon.length - 1)]).sort((x, y) => y - x);
      return {t: `<span class="k-monedas">${lista.map(v => `<i class="mon m${v}">${v}</i>`).join('')}</span><small>¿Cuánto dinero hay?</small>`, r: lista.reduce((x, y) => x + y, 0), u: 'p'}; }
    if (tipo === 1) { const c = COSAS[R(0, COSAS.length - 1)], precio = R(1, nv === 1 ? 9 : 19) * 50, pago = Math.ceil((precio + 1) / 500) * 500;
      return {t: `${c[0]} Compras ${c[1]} a ${pesos(precio)} y pagas con ${pesos(pago)}.<small>¿Cuánto vuelto te dan?</small>`, r: pago - precio, u: 'p'}; }
    if (tipo === 2) { const sem = R(2, nv === 2 ? 6 : 12), cuanto = R(1, 5) * 100;
      return {t: `🐷 Guardas ${pesos(cuanto)} en tu alcancía cada semana.<small>¿Cuánto tendrás en ${sem} semanas?</small>`, r: sem * cuanto, u: 'p'}; }
    if (tipo === 3) { const c = R(2, 8) * 100, v = c + R(1, 6) * 50;
      return {t: `🍋 Haces limonada: cada vaso te cuesta ${pesos(c)} y lo vendes a ${pesos(v)}.<small>¿Cuánto ganas por vaso?</small>`, r: v - c, u: 'p'}; }
    const meta = R(4, 20) * 500, x = R(2, 5) * 100;
    return {t: `🎯 Quieres comprar algo de ${pesos(meta)} y ahorras ${pesos(x)} cada semana.<small>¿Cuántas semanas necesitas? (redondea hacia arriba)</small>`, r: Math.ceil(meta / x)};
  }
  const fmt = (v, u) => u === 'p' ? pesos(v) : String(v);
  function opciones(r, u) {
    const s = new Set([r]), paso = u === 'p' ? (r >= 1000 ? 100 : r >= 100 ? 50 : 10) : 1; let k = 0;
    while (s.size < 4 && k++ < 60) { const d = r + R(-4, 4) * paso; if (d >= 0 && d !== r) s.add(d); }
    while (s.size < 4) s.add(r + s.size * paso + paso);
    return mezclar([...s]);
  }

  // ---- sonidos simples ----
  let ac = null;
  function tono(fs) { if (!sonido) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); fs.forEach((f, k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'triangle'; o.connect(g); g.connect(ac.destination);
    const t = ac.currentTime + k * .12; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.start(t); o.stop(t + .22); }); } catch (e) {} }

  // ---- juego ----
  function botones() { box.querySelectorAll('[data-modo]').forEach(b => b.classList.toggle('on', b.dataset.modo === modo)); box.querySelectorAll('[data-nivel]').forEach(b => b.classList.toggle('on', +b.dataset.nivel === nivel));
    $('#ksnd').textContent = sonido ? '🔊' : '🔇'; $('#ksnd').setAttribute('aria-pressed', sonido); }
  function empezar() { i = 0; ok = 0; racha = 0; mejorRacha = 0; $('#kfin').hidden = true; $('.k-juego').hidden = false; siguiente(); }
  function siguiente() {
    bloqueado = false; actual = pregunta(modo, nivel);
    $('#kprog').textContent = `Pregunta ${i + 1} de 10`; $('#kstars').textContent = '⭐ ' + ok; $('#kracha').textContent = racha >= 3 ? '🔥 ' + racha + ' seguidas' : '';
    $('#kmeter').style.width = (i * 10) + '%'; $('#kpreg').innerHTML = actual.t; $('#kfb').textContent = ''; $('#kfb').className = 'k-fb';
    $('#kopc').innerHTML = opciones(actual.r, actual.u).map(v => `<button type="button" data-v="${v}">${esc(fmt(v, actual.u))}</button>`).join('');
  }
  const BIEN = ['¡Excelente! 🎉', '¡Muy bien! 🌟', '¡Eres un crack! 🦅', '¡Correcto! 👏', '¡Genial! 🚀'];
  function responder(b) {
    if (bloqueado) return; bloqueado = true; const v = +b.dataset.v;
    if (v === actual.r) { ok++; racha++; mejorRacha = Math.max(mejorRacha, racha); b.classList.add('bien'); $('#kfb').textContent = BIEN[R(0, BIEN.length - 1)]; $('#kfb').classList.add('bien'); tono([660, 880]); }
    else { racha = 0; b.classList.add('mal'); box.querySelector(`#kopc [data-v="${actual.r}"]`).classList.add('bien'); $('#kfb').textContent = 'Casi. La respuesta es ' + fmt(actual.r, actual.u) + '. ¡Tú puedes! 💪'; $('#kfb').classList.add('mal'); tono([300, 220]); }
    $('#kstars').textContent = '⭐ ' + ok;
    setTimeout(() => { i++; if (i < 10) siguiente(); else fin(); }, v === actual.r ? 900 : 1900);
  }
  function fin() {
    $('#kmeter').style.width = '100%'; $('.k-juego').hidden = true; $('#kfin').hidden = false;
    $('#ktrofeo').textContent = ok >= 9 ? '🏆' : ok >= 7 ? '🥇' : ok >= 5 ? '🥈' : '🌱';
    $('#kfintxt').textContent = ok >= 9 ? '¡Campeón!' : ok >= 7 ? '¡Muy bien!' : ok >= 5 ? '¡Bien hecho!' : '¡Sigue practicando!';
    $('#kfinsub').textContent = `Lograste ${ok} de 10 ⭐ en ${NOMBRES[modo]} (${['', 'fácil', 'medio', 'difícil'][nivel]}). Mejor racha: ${mejorRacha}.`;
    if (ok >= 7) tono([523, 659, 784, 1046]);
  }

  // ---- imprimir (diploma y hoja de ejercicios) ----
  function imprimir(titulo, html) {
    const w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para imprimir.'); return; }
    w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>body{font-family:Arial,Helvetica,sans-serif;color:#111;margin:28px}h1{font-size:26px;margin:0 0 4px}.g{display:grid;grid-template-columns:1fr 1fr;gap:18px 40px;margin-top:20px;font-size:20px}.g div{border-bottom:1px solid #bbb;padding:6px 0 10px}.sol{page-break-before:always}.sol .g{font-size:15px}.pie{margin-top:26px;font-size:12px;color:#666}.dip{border:10px double #c9962b;padding:40px;text-align:center;margin-top:30px}.dip h1{font-size:40px;color:#9a6f12}.dip .n{font-size:34px;font-weight:bold;border-bottom:2px solid #111;display:inline-block;padding:0 30px;margin:14px 0}</style></head><body>${html}<p class="pie">Calculadoras RACHS · ronychourio719-sys.github.io/calculadoras-rachs/matematicas-para-ninos.html</p><script>onload=()=>print()<\/script></body></html>`);
    w.document.close();
  }
  const limpio = t => t.replace(/<small>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  $('#khoja').addEventListener('click', () => {
    const ps = Array.from({length: 20}, () => { let p = pregunta(modo, nivel); if (/class="(k-emo|k-monedas)"/.test(p.t)) p = modo === 'dinero' ? pregunta('dinero', 3) : pregunta(modo, 2); return p; });
    imprimir('Hoja de ejercicios', `<h1>Hoja de ejercicios: ${NOMBRES[modo]} (${['', 'fácil', 'medio', 'difícil'][nivel]})</h1><p>Nombre: ______________________ Curso: ________ Fecha: ________</p>
      <div class="g">${ps.map((p, k) => `<div>${k + 1}) ${esc(limpio(p.t)).replace('= ?', '= ____')}</div>`).join('')}</div>
      <div class="sol"><h1>Respuestas</h1><div class="g">${ps.map((p, k) => `<div>${k + 1}) ${esc(fmt(p.r, p.u))}</div>`).join('')}</div></div>`);
  });
  $('#kdip').addEventListener('click', () => { const nom = $('#knom').value.trim() || '________________';
    imprimir('Diploma', `<div class="dip"><div style="font-size:60px">${$('#ktrofeo').textContent}</div><h1>Diploma de Matemáticas</h1><p>Se entrega a</p><div class="n">${esc(nom)}</div>
      <p style="font-size:20px">por lograr <b>${ok} de 10 estrellas</b> en <b>${NOMBRES[modo]}</b>, nivel ${['', 'fácil', 'medio', 'difícil'][nivel]}.</p><p>${new Date().toLocaleDateString('es-CL')}</p></div>`); });

  // ---- eventos ----
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.modo) { modo = b.dataset.modo; guardar(); botones(); empezar(); }
    else if (b.dataset.nivel) { nivel = +b.dataset.nivel; guardar(); botones(); empezar(); }
    else if (b.closest('#kopc')) responder(b); });
  $('#ksnd').addEventListener('click', () => { sonido = !sonido; guardar(); botones(); });
  $('#kotra').addEventListener('click', empezar);
  botones(); empezar(); box.dataset.ok = '1';
})();
