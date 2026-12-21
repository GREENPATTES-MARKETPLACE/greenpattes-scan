// Audit d'accessibilité (axe-core, règles WCAG 2.1 A et AA) de l'appli construite (dist/), en 390 px.
// Usage : npm run build && npm run a11y [-- /#/ecran ...]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PORT = 4174;
// A11Y_BP=1 : bonnes pratiques axe en plus (titres, repères), à titre indicatif
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', ...(process.env.A11Y_BP ? ['best-practice'] : [])];

const AVEC_COMPTE = ['/#/', '/#/scan?mode=code', '/#/recherche?q=whiskas', '/#/classements', '/#/classements?e=oiseau', '/#/classements?c=chien-croquettes', '/#/classements?c=chien-promenade', '/#/favoris', '/#/animaux', '/#/animaux/nouveau',
  '/#/compte', '/#/premium', '/#/premium/souscrire?offre=annuel', '/#/methode', '/#/classement-explique', '/#/aide', '/#/fabricants', '/#/veterinaires', '/#/photo',
  '/#/legal/mentions', '/#/legal/confidentialite', '/#/legal/cgu', '/#/legal/cgv', '/#/rappels', '/#/comparer/favoris', '/#/besoins',
  '/#/produit/3596710542116', '/#/produit/4260358511474', '/#/produit/3596710185412', '/#/produit/0000000000017', '/#/ajouter/0000000000017', '/#/compte/supprimer'];
const SANS = ['/#/intro', '/#/compte/bienvenue', '/#/compte/inscription', '/#/compte/connexion', '/#/compte/oubli'];
const demandees = process.argv.slice(2);

const serveur = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const attendre = async () => {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://localhost:${PORT}/`); if (r.ok) return; } catch { /* pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('Serveur de prévisualisation injoignable');
};

const SESSION = () => {
  try {
    if (localStorage.getItem('gp-session')) return;
    localStorage.setItem('gp-intro-vue', 'true');
    localStorage.setItem('gp-session', JSON.stringify({ jeton: 'demo.capture', client: { prenom: 'Camille', nom: 'Exemple', email: 'camille@exemple.fr', offres: false } }));
    localStorage.setItem('gp-demo-comptes', JSON.stringify([{ id: 'ccapture', email: 'camille@exemple.fr', prenom: 'Camille', nom: 'Exemple', cgu: new Date().toISOString(), offres: false, profils: [], favoris: [], historique: [], jetons: ['demo.capture'] }]));
  } catch { /* about:blank */ }
};

let total = 0;
try {
  await attendre();
  const browser = await chromium.launch();
  for (const [liste, compte] of [[demandees.length ? demandees : AVEC_COMPTE, true], [demandees.length ? [] : SANS, false]]) {
    if (!liste.length) continue;
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR' });
    if (compte) await ctx.addInitScript(SESSION);
    const page = await ctx.newPage();
    for (const chemin of liste) {
      await page.goto('about:blank');
      await page.goto(`http://localhost:${PORT}${chemin}`, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => !document.querySelector('.chargement'), null, { timeout: 15000 }).catch(() => {});
      await page.evaluate(() => document.fonts.ready);
      await page.addScriptTag({ content: axe });
      const res = await page.evaluate(async (tags) => {
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: tags } });
        return r.violations.map((v) => ({ id: v.id, impact: v.impact, aide: v.help, noeuds: v.nodes.slice(0, 4).map((n) => `${n.target.join(' ')} — ${n.failureSummary.split('\n').slice(1, 2).join('')}`), n: v.nodes.length }));
      }, TAGS);
      total += res.length;
      console.log(`${res.length ? '✗' : '✓'} ${chemin}`);
      for (const v of res) { console.log(`   [${v.impact}] ${v.id} (${v.n}) : ${v.aide}`); for (const n of v.noeuds) console.log(`      ${n}`); }
    }
    await ctx.close();
  }
  await browser.close();
} finally {
  serveur.kill();
}
console.log(total ? `\n${total} problème(s) d'accessibilité` : '\nAucun problème d\'accessibilité détecté (WCAG 2.1 A et AA, axe-core)');
process.exit(total ? 1 : 0);
