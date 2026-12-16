// Captures Playwright de l'appli construite (dist/) en 390 px et 1280 px.
// Usage : npm run build && npm run shots [-- /chemin#ecran ...]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const PORT = 4173;
const pages = process.argv.slice(2).length ? process.argv.slice(2) : ['/'];
mkdirSync('shots', { recursive: true });

const serveur = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const attendre = async () => {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://localhost:${PORT}/`); if (r.ok) return; } catch { /* pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Serveur de prévisualisation injoignable');
};

let code = 0;
try {
  await attendre();
  const browser = await chromium.launch();
  for (const largeur of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: largeur, height: largeur === 390 ? 844 : 800 }, deviceScaleFactor: 1, locale: 'fr-FR' });
    const page = await ctx.newPage();
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text()); });
    for (const chemin of pages) {
      await page.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const debord = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      const nom = (chemin.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'accueil') + `-${largeur}.png`;
      await page.screenshot({ path: `shots/${nom}`, fullPage: true });
      console.log(`shots/${nom}${debord ? '  ⚠ débordement horizontal' : ''}`);
      if (debord) code = 1;
    }
    if (erreurs.length) { console.error('Erreurs dans la page :', erreurs); code = 1; }
    await ctx.close();
  }
  await browser.close();
} finally {
  serveur.kill();
}
process.exit(code);
