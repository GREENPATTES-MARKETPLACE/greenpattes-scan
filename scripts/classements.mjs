// Classements calculés à l'avance → public/classements/*.json. L'appli n'a plus qu'à les afficher (demande de Chloé, 21/12/2026 :
// « très lent »). Mêmes règles et même code que l'appli (src/data/recherche.js). Lancé à chaque mise en ligne.
// Les produits des bases ouvertes sont relus la nuit (`--lire`) ou s'ils manquent. Sinon, seules les notes sont refaites.
import { mkdirSync, writeFileSync } from 'node:fs';
import { CATEGORIES, construireClassement, construireCatalogue, plusScannes } from '../src/data/recherche.js';
import { normalizeOff } from '../src/data/normalize.js';
import { idProduit } from '../src/data/greenpattes.js';
import { listeReleves } from '../src/data/releves.js';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { lireAvecReessais, lirePrecedent, nouvelleListeAcceptable } from './donnees-publiees.mjs';

const DOSSIER = 'public/classements';
const BASES = `${DOSSIER}/bases.json`;
const MAX = 200; // produits gardés par catégorie : assez pour les filtres et les alternatives d'un animal allergique
const PAUSE = 7000; // les bases ouvertes demandent 10 recherches par minute au plus
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = 'GREENPATTES-Scan-classements/1.0 (+https://greenpattes-marketplace.github.io/greenpattes-scan/)';
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));

const echecs = new Set();
async function lireBases(precedent) {
  const res = {};
  const lus = new Map(); // même base, mêmes étiquettes, même zone : lu une seule fois (ex. aliments et friandises pour oiseaux)
  for (const cat of CATEGORIES) {
    const lignes = [];
    const avecComposition = !!rules.minimumData[cat.famille]?.ingredients;
    const cle = [cat.base, cat.tags.join('|'), cat.monde ? 'monde' : 'fr', avecComposition].join('/');
    try {
      if (lus.has(cle)) lignes.push(...lus.get(cle));
      else {
        const page = async (url) => { const r = await lireAvecReessais(url, { headers: { Accept: 'application/json', 'User-Agent': UA } }, { attenteMs: 20000 }); const d = await r.json(); await pause(PAUSE); return d; };
        // Une page à la fois ; on s'arrête quand la base n'en a plus
        for (let n = 1; n <= 3; n += 1) {
          const recus = await plusScannes(cat.base, cat.tags, 1, (url) => page(url.replace('&page=1&', `&page=${n}&`)), avecComposition, Boolean(cat.monde));
          lignes.push(...recus);
          if (recus.length < 100) break;
        }
        lus.set(cle, lignes);
      }
      res[cat.id] = lignes.filter((p) => p.code && (p.product_name || p.product_name_fr)).map((p) => compact(normalizeOff(p, cat.base)))
        .filter((p) => { const r = analyze(p, null); return Boolean(rules.families[r.family]) && (!r.species || r.species === cat.espece); });
    } catch (e) { echecs.add(cat.id); console.log(`::warning::${cat.id} non lu : ${e.message}`); }
    const avant = precedent?.[cat.id] || [];
    if (!res[cat.id] || !nouvelleListeAcceptable(avant.length, res[cat.id].length)) res[cat.id] = avant;
    console.log(`  ${cat.id} : ${lignes.length} fiches lues, ${res[cat.id].length} gardées`);
  }
  return res;
}

const ancien = lirePrecedent(BASES);
// LECTURE change quand la façon de lire les bases change (2 : autres animaux lus dans tous les pays, 23/12/2026) :
// les listes sont alors relues dès la mise en ligne suivante, sans attendre la nuit.
const LECTURE = 2;
const relire = process.argv.includes('--lire') || !ancien?.bases || ancien.lecture !== LECTURE || CATEGORIES.some((c) => !ancien.bases[c.id]);
mkdirSync(DOSSIER, { recursive: true });
const bases = relire ? await lireBases(ancien?.bases) : ancien.bases;
const maj = relire ? new Date().toISOString().slice(0, 10) : ancien.maj;
writeFileSync(BASES, JSON.stringify({ maj, lecture: LECTURE, bases }));
const catalogue = (lirePrecedent('public/greenpattes.json')?.produits || []).map((p) => ({ ...p, code: idProduit(p) }));
for (const cat of CATEGORIES) {
  // Toutes les fiches lues pour cet animal : une friandise rangée avec les repas par la base (« Dentalife mini ») rejoint les friandises
  const vues = new Map(CATEGORIES.filter((c) => c.espece === cat.espece && c.base === cat.base).flatMap((c) => bases[c.id] || []).map((p) => [p.code, p]));
  const items = construireClassement(cat, [...vues.values()], catalogue).slice(0, MAX).map(({ l, p }) => ({ l: compact(l), p: compact(p) }));
  // Liste vide alors que la base n'a pas pu être lue : pas de fichier, l'appli interrogera la base elle-même
  if (!items.length && echecs.has(cat.id)) { console.log(`${cat.id} : rien à publier`); continue; }
  writeFileSync(`${DOSSIER}/${cat.id}.json`, JSON.stringify({ v: rules.version, maj, items }));
  console.log(`${cat.id} : ${items.length} produits notés`);
}
if (catalogue.length) {
  const releves = listeReleves(lirePrecedent('public/releves.json'));
  const items = construireCatalogue([...catalogue, ...releves]).map(compact);
  console.log(`${releves.length} produits d'autres marques relevés sur le site des fabricants`);
  writeFileSync(`${DOSSIER}/catalogue.json`, JSON.stringify({ v: rules.version, maj, items }));
  console.log(`catalogue : ${catalogue.length} produits, ${items.length} lignes. Exemple d'image : ${catalogue.find((p) => p.image)?.image || 'aucune'}`);
}
