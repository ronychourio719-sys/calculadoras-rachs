// Prueba todas las apps en un navegador real (celular 400px y computador 1280px). Uso: node _build/probar_apps.js
// Cada app debe poner data-ok="1" en su caja [data-app] cuando termina de dibujar, sin errores ni desbordes.
const {chromium} = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const tipos = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json'};
const srv = http.createServer((q, s) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, {'content-type': tipos[path.extname(p)] || 'application/octet-stream'}); s.end(d); }); });
const paginas = fs.readdirSync(root).filter(f => f.endsWith('.html') && /data-app="/.test(fs.readFileSync(path.join(root, f), 'utf8')));
(async () => {
  await new Promise(r => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch(); let fallas = 0;
  for (const f of [...paginas, 'index.html', 'app/']) for (const w of [400, 1280]) {
    const pg = await b.newPage({viewport: {width: w, height: 900}}), errs = [];
    await pg.route(u => !u.href.startsWith(base), r => r.abort());
    pg.on('pageerror', e => errs.push(e.message));
    await pg.goto(base + f); await pg.waitForTimeout(400);
    const app = await pg.$('[data-app]');
    if (app && await app.getAttribute('data-ok') !== '1') errs.push('la app no puso data-ok="1"');
    const over = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) errs.push('se sale de la pantalla ' + over + 'px');
    if (app) { await pg.evaluate(() => { const i = document.querySelector('[data-app] input'); if (i) { i.value = '0'; i.dispatchEvent(new Event('input', {bubbles: true})); } }); await pg.waitForTimeout(400);
      const t = await pg.evaluate(() => document.querySelector('[data-app]').innerText); if (/NaN|undefined|Infinity/.test(t)) errs.push('muestra NaN/undefined con datos vacíos'); }
    if (errs.length) { fallas++; console.log('FALLA', f, w, errs.join(' | ')); } else console.log('OK  ', f.padEnd(40), w);
    await pg.close();
  }
  await b.close(); srv.close();
  console.log(fallas ? fallas + ' con fallas' : 'Todas OK'); process.exit(fallas ? 1 : 0);
})();
