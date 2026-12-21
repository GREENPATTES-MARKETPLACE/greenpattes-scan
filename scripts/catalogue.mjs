// Catalogue public de greenpattes.com (lecture seule, pages publiques) → public/greenpattes.json.
// Lancé par GitHub Actions avant chaque build et chaque nuit. Pour chaque produit : nom, marque, lien, prix,
// code-barres s'il est affiché, et, quand la page les publie, composition et constituants analytiques :
// l'appli les note alors avec exactement les mêmes règles que tous les autres produits.
// Politesse : une requête à la fois, pause entre deux pages, identifiant clair. Aucune commande, aucun compte.
import { writeFileSync, mkdirSync } from 'node:fs';
import { lirePrecedent, nouvelleListeAcceptable, dejaLuAujourdhui } from './donnees-publiees.mjs';

const SITE = 'https://greenpattes.com';
const SORTIE = 'public/greenpattes.json';
const RAYONS = [
  ['10-chien', 'chien'], ['11-chat', 'chat'], ['12-cheval', 'cheval'], ['13-rongeurs', 'rongeur'],
  ['14-oiseaux', 'oiseau'], ['15-aquatique', 'poisson'], ['16-reptiles', 'reptile'],
];
const PAUSE = 1500; // la boutique est en production : on la ménage (environ 10 minutes pour tout le catalogue)
const MAX_PRODUITS = 3000;
const UA = 'GREENPATTES-Scan-catalogue/1.0 (+https://greenpattes-marketplace.github.io/greenpattes-scan/)';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#039': "'" };
export const texte = (h) => String(h ?? '').replace(/<[^>]+>/g, ' ').replace(/&(#\d+|#039|[a-z]+);/gi, (m, e) => ENT[e.toLowerCase()] ?? (e[0] === '#' ? String.fromCharCode(parseInt(e.slice(1), 10)) : m)).replace(/\s+/g, ' ').trim();
const nombre = (s) => { const m = String(s).replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : undefined; };

/** Liens des produits d'une page de rayon et nombre total annoncé (« Affichage 1-30 de 361 »). */
export function lireRayon(html) {
  const liens = [...new Set([...html.matchAll(/https:\/\/greenpattes\.com\/(\d+)(?:-\d+)?-[a-z0-9-]+\.html/g)].map((m) => m[0]))];
  const total = Number((html.match(/Affichage \d+-\d+ de (\d+)/) || [])[1] || 0);
  return { liens, total };
}

/**
 * Famille d'un produit d'après son rayon, puis d'après son nom quand le rayon ne dit que l'espèce (« Cheval », « Oiseaux ») :
 * un shampoing ou un spray n'est pas un accessoire.
 */
export function familleDepuis(fil, nom = '') {
  const rayon = fil.join(' > ').toLowerCase();
  const t = fil.length > 1 ? rayon : `${rayon} > ${String(nom).toLowerCase()}`;
  // Rangés dans « Alimentation » ou nommés d'après un aliment, mais ce sont des accessoires
  if (/gamelle|sacs? à friandises/.test(t)) return 'jouets';
  if (/friandise|mastication naturelle/.test(t)) return 'friandises';
  if (/alimentation|croquette|pât[ée]e|nourriture|graines|foin|compl[ée]ment/.test(t)) return 'alimentation';
  // Bac, pelle, tapis ou maison de toilette : des accessoires en plastique, pas une litière
  if (/liti[èe]re/.test(t)) return /\bbacs?\b/.test(rayon) || /^(bac|pelle|tapis|maison de toilette)\b/i.test(String(nom).trim()) ? 'jouets' : 'litieres';
  // Brosses, peignes, ciseaux : accessoires (critères matériaux), pas des produits de soin
  if (/brosse|peigne|ciseau|coupe-griffe|gant/.test(t)) return 'jouets';
  if (/hygi[èe]ne|soin|toilettage|shampo|antiparasit|lotion|spray|pipette|mousse|baume|onguent|huile (pour )?sabots?|diatom[ée]e|insectifuge|dentifrice/.test(t)) return 'soins';
  return 'jouets';
}

/** Lecture d'une page produit : données publiques au format du moteur de notation. */
export function lireProduit(html, url, especeRayon) {
  const blocs = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return null; } }).filter(Boolean);
  const p = blocs.find((b) => b['@type'] === 'Product');
  if (!p) return null;
  const fil = (blocs.find((b) => b['@type'] === 'BreadcrumbList')?.itemListElement || []).map((x) => texte(x.name)).slice(1, -1);
  // Constituants analytiques (tableau « Constituants Analytiques »)
  const analysis = {};
  const iCa = html.search(/Constituants Analytiques/i);
  if (iCa >= 0) {
    const table = html.slice(iCa, iCa + 6000).match(/<table[\s\S]*?<\/table>/)?.[0] || '';
    for (const [, a, b] of table.matchAll(/<tr>\s*<td>([\s\S]*?)<\/td>\s*<td>([\s\S]*?)<\/td>/g)) {
      const k = texte(a).toLowerCase(); const v = nombre(texte(b));
      if (!Number.isFinite(v) || !/%/.test(texte(b))) continue;
      if (/prot[ée]ine/.test(k)) analysis.protein = v;
      else if (/mati[èe]res? grasses?|lipide/.test(k)) analysis.fat = v;
      else if (/cellulose|fibre/.test(k)) analysis.fiber = v;
      else if (/mati[èe]res? min[ée]rales?|cendres?/.test(k)) analysis.ash = v;
      else if (/humidit[ée]/.test(k)) analysis.moisture = v;
    }
  }
  // Champs structurés (Composition, Composition de l'emballage, Emballage recyclable ?…)
  const champs = {};
  for (const [, label, valeur] of html.matchAll(/spf-grid__label">([\s\S]*?)<\/span>\s*<div class="spf-grid__value[^"]*">([\s\S]*?)<\/div>/g)) champs[texte(label)] = valeur;
  let ingredientsText = '';
  if (champs.Composition) {
    const lignes = [...champs.Composition.matchAll(/<tr><td>([\s\S]*?)<\/td>(?:<td>[\s\S]*?<\/td>)?(?:<td>([\s\S]*?)<\/td>)?<\/tr>/g)];
    ingredientsText = lignes.length
      ? lignes.map(([, ing, pc]) => `${texte(ing)}${nombre(pc) !== undefined ? ` ${String(nombre(pc)).replace('.', ',')} %` : ''}`).join(', ')
      : texte(champs.Composition);
  }
  // Origine déclarée par ingrédient (deuxième colonne du tableau de composition)
  const originesIngredients = [...String(champs.Composition || '').matchAll(/<tr><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td><td>/g)].map(([, n, o]) => ({ nom: texte(n), origine: texte(o) })).filter((x) => x.nom && x.origine && !/^[-–—]$/.test(x.origine));
  const emballage = [champs['Composition de l’emballage'] || champs["Composition de l'emballage"], /oui/i.test(texte(champs['Emballage recyclable ?'] || '')) ? 'recyclable' : ''].map(texte).filter(Boolean).join(', ');
  const propre = String(p.offers?.url || url).split('#')[0];
  const code = String(p.gtin13 || p.gtin || '').replace(/\D/g, '');
  return {
    code: /^\d{8,14}$/.test(code) ? code : '',
    gp: Number((propre.match(/greenpattes\.com\/(\d+)/) || [])[1]) || null,
    source: 'greenpattes', vendu: true,
    name: texte(p.name), brand: texte(p.brand?.name || ''), image: p.image || '',
    url: propre, prix: nombre(p.offers?.price),
    categories: fil.join(', '), species: especeRayon, family: familleDepuis(fil, texte(p.name)),
    ingredientsText, analysis, originesIngredients, packaging: emballage, labels: '', additivesTags: [],
  };
}

/** Une seule fiche par produit : les déclinaisons (couleur, contenance) ont la même page et le même numéro. */
export function sansDoublon(produits) {
  const vus = new Set();
  return produits.filter((p) => { const k = p.gp ?? p.url; return vus.has(k) ? false : vus.add(k); });
}

/** Classement et doublons d'un catalogue déjà lu, revus avec les règles actuelles, sans interroger la boutique. */
export function revoir(produits) {
  return sansDoublon(produits).map((p) => ({ ...p, categories: texte(p.categories), family: familleDepuis(texte(p.categories).split(', ').filter(Boolean), p.name) }));
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));
let echecsDeSuite = 0;
async function page(url) {
  for (let essai = 0; essai < 3; essai += 1) {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' } });
    if (r.ok) { echecsDeSuite = 0; return r.text(); }
    // Serveur occupé (503, 429) : on attend longtemps avant de réessayer, et on abandonne s'il le reste
    if (r.status !== 503 && r.status !== 429) throw new Error(`${r.status} ${url}`);
    echecsDeSuite += 1;
    if (echecsDeSuite >= 10) throw new Error(`Boutique occupée (${r.status}) : lecture arrêtée pour ne pas la surcharger`);
    await pause(20000 * (essai + 1));
  }
  throw new Error(`503 ${url}`);
}

async function principal() {
  const limite = Number((process.argv.find((a) => a.startsWith('--max=')) || '').slice(6)) || MAX_PRODUITS;
  const aLire = new Map();
  for (const [rayon, espece] of RAYONS) {
    for (let n = 1; n < 100; n += 1) {
      const { liens, total } = lireRayon(await page(`${SITE}/${rayon}${n > 1 ? `?page=${n}` : ''}`));
      const avant = aLire.size;
      for (const l of liens) if (!aLire.has(l.split('#')[0])) aLire.set(l.split('#')[0], espece);
      await pause(PAUSE);
      if (!liens.length || aLire.size === avant || n * 30 >= total) break;
    }
  }
  console.log(`Catalogue GREENPATTES : ${aLire.size} pages produits`);
  let produits = [];
  for (const [url, espece] of [...aLire].slice(0, limite)) {
    try {
      const p = lireProduit(await page(url), url, espece);
      if (p) produits.push(p);
    } catch (e) {
      console.log(`  ${e.message}`);
      if (/arrêtée/.test(e.message)) throw e;
    }
    await pause(PAUSE);
  }
  produits = sansDoublon(produits);
  const avecCompo = produits.filter((p) => p.ingredientsText).length;
  const avecCode = produits.filter((p) => p.code).length;
  console.log(`${produits.length} produits lus ; ${avecCompo} avec composition ; ${avecCode} avec code-barres`);
  const nbAncien = (lirePrecedent(SORTIE)?.produits || []).length;
  if (!nouvelleListeAcceptable(nbAncien, produits.length)) throw new Error(`lecture incomplète (${produits.length} produits contre ${nbAncien} publiés) : catalogue précédent gardé`);
  mkdirSync('public', { recursive: true });
  writeFileSync(SORTIE, JSON.stringify({ maj: new Date().toISOString().slice(0, 10), produits }));
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()) && process.argv.includes('--revoir')) {
  const d = lirePrecedent(SORTIE);
  if (d?.produits?.length) {
    const produits = revoir(d.produits);
    console.log(`Catalogue du ${d.maj} revu sans lire la boutique : ${produits.length} produits (${d.produits.length - produits.length} doublons retirés)`);
    writeFileSync(SORTIE, JSON.stringify({ ...d, produits }));
  }
} else if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()) && process.argv.includes('--si-ancien') && dejaLuAujourdhui(lirePrecedent(SORTIE)?.maj)) {
  // Lecture de rattrapage : la boutique a déjà été lue aujourd'hui, on ne la parcourt pas une seconde fois
  console.log(`Catalogue déjà lu aujourd'hui (${lirePrecedent(SORTIE).maj}) : boutique non relue.`);
} else if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  principal().catch((e) => {
    console.log(`::warning::Catalogue GREENPATTES non mis à jour : ${e.message}`);
    if (!lirePrecedent(SORTIE)) { mkdirSync('public', { recursive: true }); writeFileSync(SORTIE, JSON.stringify({ maj: null, produits: [] })); } else console.log(`Catalogue précédent gardé (${SORTIE}).`);
  });
}
