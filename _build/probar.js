// Prueba todas las calculadoras con sus valores por defecto. Uso: node _build/probar.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
globalThis.document = {querySelector: () => null};
eval(fs.readFileSync(path.join(root, 'js/calc.js'), 'utf8'));
const C = globalThis.RACHS_C;
let fallas = 0;
for (const f of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
  const h = fs.readFileSync(path.join(root, f), 'utf8');
  const m = h.match(/data-calc="(\w+)"/); if (!m) continue;
  const v = {};
  for (const [, id, val] of h.matchAll(/<input id="(\w+)"[^>]*value="([^"]*)"/g)) v[id] = /^\d{4}-\d\d-\d\d$/.test(val) ? val : parseFloat(val);
  for (const [, id, body] of h.matchAll(/<select id="(\w+)"[^>]*>(.*?)<\/select>/g)) {
    const o = body.match(/<option value="([^"]*)" selected/) || body.match(/<option value="([^"]*)"/);
    v[id] = isNaN(o[1]) ? o[1] : parseFloat(o[1]);
  }
  let r, err = '';
  try { r = C[m[1]](v); } catch (e) { err = e.message; }
  const txt = r ? JSON.stringify(r) : '';
  if (err || !r || r.big[0] === '—' || /NaN|undefined|Infinity/.test(txt)) { fallas++; console.log('FALLA', f, err || txt); }
  else console.log('OK  ', f.padEnd(42), r.big.join(' '));
}
console.log(fallas ? fallas + ' con fallas' : 'Todas OK');
process.exit(fallas ? 1 : 0);
