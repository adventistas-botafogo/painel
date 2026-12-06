// Gera agenda-oficial/agenda-oficial.pdf a partir de agenda-oficial/imprimir.html (o mesmo boletim do app).
// Uso: node .github/boletim-pdf.cjs <pasta do site> [data simulada ISO]
// Precisa do Playwright com o Chromium instalado.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');

const raiz = path.resolve(process.argv[2] || '.');
const agora = process.argv[3] || '';
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((req, res) => {
  const f = path.join(raiz, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!f.startsWith(raiz) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': tipos[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    const u = `http://127.0.0.1:${srv.address().port}/agenda-oficial/imprimir.html` + (agora ? '?agora=' + encodeURIComponent(agora) : '');
    await p.goto(u, { waitUntil: 'networkidle' });
    await p.waitForSelector('body[data-pronto]', { timeout: 30000 });
    await p.pdf({ path: path.join(raiz, 'agenda-oficial', 'agenda-oficial.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
    console.log('PDF gerado.');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
