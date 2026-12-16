// Génère les icônes PWA à partir du logo GREENPATTES (public/icons/logo-carre.svg).
// Usage : npm run icons (nécessite Playwright, installé sur le poste de développement).
// « --check » vérifie seulement que les icônes existent (utilisé par le build).
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const sizes = [
  { file: 'icon-192.png', size: 192, pad: 0 },
  { file: 'icon-512.png', size: 512, pad: 0 },
  { file: 'apple-touch-icon.png', size: 180, pad: 0 },
  { file: 'icon-maskable-512.png', size: 512, pad: 0.12 },
];

if (process.argv.includes('--check')) {
  const missing = sizes.filter((s) => !existsSync(`public/icons/${s.file}`));
  if (missing.length) {
    console.error('Icônes manquantes : ' + missing.map((s) => s.file).join(', ') + ' — lancez npm run icons');
    process.exit(1);
  }
  process.exit(0);
}

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const svg = readFileSync('public/icons/logo-carre.svg', 'utf8');
const browser = await chromium.launch();
for (const s of sizes) {
  const page = await browser.newPage({ viewport: { width: s.size, height: s.size } });
  const inner = Math.round(s.size * (1 - 2 * s.pad));
  await page.setContent(`<body style="margin:0;background:#006D6D;display:grid;place-items:center;width:${s.size}px;height:${s.size}px">
    <div style="width:${inner}px;height:${inner}px">${svg.replace('<svg ', `<svg viewBox="0 0 256 256" style="width:100%;height:100%" `).replace(/width="256" height="256"/, '')}</div></body>`);
  await page.screenshot({ path: `public/icons/${s.file}` });
  await page.close();
  console.log('ok', s.file);
}
await browser.close();
