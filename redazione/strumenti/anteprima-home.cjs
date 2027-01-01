// Fotografa l'apertura della home costruita in dist/, su desktop e su mobile, per controllare
// che la copertina dell'articolo più recente non tagli volti o soggetti (WORKFLOW, §7).
//
// Uso, dalla radice del repository e dopo `npm run build`:
//   NODE_PATH=$(npm root -g) node redazione/strumenti/anteprima-home.cjs [cartella]
// Scrive home-desktop.png e home-mobile.png nella cartella indicata (di default una temporanea,
// fuori dal repository) e stampa quale articolo apre la home.
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const DIST = path.resolve('dist');
const TIPI = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('Manca dist/index.html: prima npm run build');
  const out = process.argv[2] ? path.resolve(process.argv[2]) : fs.mkdtempSync(path.join(os.tmpdir(), 'home-'));
  fs.mkdirSync(out, { recursive: true });
  const server = http.createServer((req, res) => {
    let f = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (f.startsWith(DIST) && fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TIPI[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch();
  try {
    for (const [nome, width, height] of [['desktop', 1440, 900], ['mobile', 375, 812]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      await page.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'networkidle' });
      if (nome === 'desktop') console.log('In apertura:', await page.getAttribute('.primo-piano .biglietto', 'href'));
      const file = path.join(out, `home-${nome}.png`);
      await page.screenshot({ path: file });
      console.log(file);
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
