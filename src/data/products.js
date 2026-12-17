// Lecture d'un produit : cache local, puis fiches publiées par GREENPATTES (contributions validées),
// puis Open Pet Food Facts, puis Open Products Facts.
import { normalizeOff } from './normalize.js';
import { lire, ecrire } from '../app/stockage.js';
import { SUPABASE_URL } from '../app/premium-api.js';
import { produitGreenpattes } from './greenpattes.js';

/** Fiche publiée après validation d'une contribution (base Supabase), ou null. Jamais bloquant. */
async function fichePubliee(code) {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), 1500);
  try {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/produit-publie`, { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    if (!r.ok) return null;
    const d = await r.json();
    return d.produit?.contribution ? d.produit : null;
  } catch { return null; } finally { clearTimeout(minuteur); }
}

const API = [
  { source: 'opff', base: 'https://world.openpetfoodfacts.org' },
  { source: 'opf', base: 'https://world.openproductsfacts.org' },
];
const CHAMPS = [
  'code', 'lang', 'product_name', 'product_name_fr', 'product_name_en', 'generic_name', 'generic_name_fr', 'abbreviated_product_name_fr', 'brands', 'quantity',
  'image_front_small_url', 'image_front_url', 'categories', 'categories_tags', 'ingredients_text', 'ingredients_text_fr', 'ingredients_text_en',
  'additives_tags', 'nutriments', 'labels', 'labels_tags', 'packaging', 'packaging_text_fr', 'packaging_tags', 'manufacturing_places',
  'manufacturing_places_tags', 'nutrition',
].join(',');
const CLE_CACHE = 'gp-cache-produits-4'; // -4 : nom en anglais si pas de nom français, langue du nom (17/12)
const DUREE_CACHE = 7 * 24 * 3600 * 1000; // une semaine
const MAX_CACHE = 80;

function cache() { return lire(CLE_CACHE, {}); }

export function produitEnCache(code) {
  const c = cache()[code];
  return c && Date.now() - c.t < DUREE_CACHE ? c.p : null;
}

function mettreEnCache(code, produit) {
  const c = cache();
  c[code] = { t: Date.now(), p: produit };
  const cles = Object.keys(c).sort((a, b) => c[b].t - c[a].t);
  for (const k of cles.slice(MAX_CACHE)) delete c[k];
  ecrire(CLE_CACHE, c);
}

async function lireJson(url, delai = 8000) {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), delai);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (r.status === 404) return { status: 0 };
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(minuteur);
  }
}

/**
 * Renvoie { produit, depuis: 'cache' | 'opff' | 'opf' } ou { produit: null } si inconnu.
 * Lève une erreur si aucune base n'a pu être jointe (hors ligne).
 */
export async function chercherProduit(code) {
  const enCache = produitEnCache(code);
  if (enCache) return { produit: enCache, depuis: 'cache' };
  // Les trois lectures partent en même temps (fiche en moins de 2 s) ; ordre de priorité :
  // 1. produit vendu sur greenpattes.com dont la page publie la composition (données du vendeur),
  // 2. fiche publiée après validation d'une contribution, 3. bases ouvertes.
  if (/^gp/.test(code)) { const gp = await produitGreenpattes(code); return gp ? { produit: gp, depuis: 'greenpattes' } : { produit: null }; }
  const pGp = produitGreenpattes(code).catch(() => null);
  const pPublie = fichePubliee(code);
  const pOuvert = chercherBasesOuvertes(code).catch((e) => e);
  const gp = await pGp;
  if (gp && gp.ingredientsText) return { produit: gp, depuis: 'greenpattes' };
  const [publie, ouvert] = await Promise.all([pPublie, pOuvert]);
  if (publie) { mettreEnCache(code, publie); return { produit: publie, depuis: 'greenpattes' }; }
  if (ouvert instanceof Error) throw ouvert;
  return ouvert;
}

async function chercherBasesOuvertes(code) {
  let joint = false;
  for (const api of API) {
    try {
      const d = await lireJson(`${api.base}/api/v2/product/${encodeURIComponent(code)}.json?fields=${CHAMPS}`);
      joint = true;
      if (d && d.status === 1 && d.product) {
        const produit = normalizeOff({ code, ...d.product }, api.source);
        mettreEnCache(code, produit);
        return { produit, depuis: api.source };
      }
    } catch { /* base suivante */ }
  }
  if (!joint) throw new Error('hors-ligne');
  return { produit: null };
}
