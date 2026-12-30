// Captures Playwright de l'appli construite (dist/) en 390 px et 1280 px.
// Usage : npm run build && npm run shots [-- /chemin#ecran ...] (PROFIL='{…}' pour un animal enregistré)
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
    // Compte obligatoire : les captures se font avec un compte de démonstration déjà ouvert
    // (ajouter SANS_COMPTE=1 pour capturer les écrans d'accueil du compte).
    if (!process.env.SANS_COMPTE) {
      await ctx.addInitScript(() => {
        try {
          if (localStorage.getItem('gp-session')) return;
          localStorage.setItem('gp-intro-vue', 'true');
          localStorage.setItem('gp-session', JSON.stringify({ jeton: 'demo.capture', client: { prenom: 'Camille', nom: 'Exemple', email: 'camille@exemple.fr', offres: false } }));
          // Compte de démonstration correspondant (sinon la synchronisation refuse le jeton et déconnecte)
          if (!localStorage.getItem('gp-demo-comptes')) localStorage.setItem('gp-demo-comptes', JSON.stringify([{ id: 'ccapture', email: 'camille@exemple.fr', prenom: 'Camille', nom: 'Exemple', cgu: new Date().toISOString(), offres: false, profils: [], favoris: [], historique: [], jetons: ['demo.capture'] }]));
        } catch { /* page sans stockage (about:blank) */ }
      });
    }
    // PROFIL='{"id":"a1","name":"Rex","species":"chien",...}' : captures avec un animal enregistré
    if (process.env.PROFIL) await ctx.addInitScript((pr) => { try { localStorage.setItem('gp-profils', JSON.stringify([JSON.parse(pr)])); localStorage.setItem('gp-profil-actif', JSON.stringify(JSON.parse(pr).id)); } catch { /* page sans stockage */ } }, process.env.PROFIL);
    const page = await ctx.newPage();
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/ERR_TUNNEL_CONNECTION_FAILED|status of 404/.test(m.text())) erreurs.push(m.text()); }); // images externes bloquées ici ; 404 = produit absent d'une base (attendu)
    for (const chemin of pages) {
      await page.goto('about:blank');
      await page.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => !document.querySelector('.chargement'), null, { timeout: 15000 }).catch(() => console.error(`  chargement non terminé : ${chemin}`));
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
