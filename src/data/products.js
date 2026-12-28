// Lecture d'un produit : cache local, puis fiches publiées par GREENPATTES (contributions validées),
// puis Open Pet Food Facts, puis Open Products Facts.
import { normalizeOff } from './normalize.js';
import { lire, ecrire } from '../app/stockage.js';
import { SUPABASE_URL } from '../app/premium-api.js';
import { produitGreenpattes } from './greenpattes.js';
import { produitReleve } from './releves.js';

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
  'code', 'lang', 'product_name', 'product_name_fr', 'product_name_en', 'generic_name', 'generic_name_fr', 'abbreviated_product_name_fr',
  // Nom dans une autre langue quand la fiche n'a ni nom principal, ni nom français ou anglais (26/12)
  'product_name_de', 'product_name_it', 'product_name_es', 'product_name_nl', 'product_name_pt', 'product_name_pl', 'abbreviated_product_name', 'brands', 'quantity',
  'image_front_small_url', 'image_front_url', 'categories', 'categories_tags', 'ingredients_text', 'ingredients_text_fr', 'ingredients_text_en',
  'additives_tags', 'nutriments', 'labels', 'labels_tags', 'packaging', 'packaging_text_fr', 'packaging_tags', 'origins', 'manufacturing_places',
  'manufacturing_places_tags', 'nutrition',
].join(',');
const CLE_CACHE = 'gp-cache-produits-5'; // -5 : origine des ingrédients (21/12) ; -4 : nom en anglais si pas de nom français, langue du nom (17/12)
const DUREE_CACHE = 7 * 24 * 3600 * 1000; // une semaine
const MAX_CACHE = 80;

function cache() { return lire(CLE_CACHE, {}); }

export function produitEnCache(code) {
  const c = cache()[code];
  return c && Date.now() - c.t < DUREE_CACHE ? c.p : null;
}

/** Toutes les copies locales de fiches, même anciennes (hors connexion seulement) : [{ produit, t }]. */
export function produitsEnCache() {
  return Object.values(cache()).filter((c) => c?.p).map((c) => ({ produit: c.p, t: c.t }));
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
 * Renvoie { produit, depuis: 'cache' | 'opff' | 'opf' | 'greenpattes' } ou { produit: null } si inconnu.
 * Hors ligne : { produit, depuis: 'cache-ancien', le } si une copie locale existe, sinon lève une erreur.
 */
export async function chercherProduit(code) {
  const enCache = produitEnCache(code);
  if (enCache) return { produit: enCache, depuis: 'cache' };
  // Les trois lectures partent en même temps (fiche en moins de 2 s) ; ordre de priorité :
  // 1. produit vendu sur greenpattes.com dont la page publie la composition (données du vendeur),
  // 2. fiche publiée après validation d'une contribution, 3. bases ouvertes.
  if (/^gp/.test(code)) { const gp = await produitGreenpattes(code); return gp ? { produit: gp, depuis: 'greenpattes' } : { produit: null }; }
  // Produit d'une autre marque relevé sur le site du fabricant (sans code-barres : identifiant « web-… »)
  if (/^web-/.test(code)) { const rv = await produitReleve(code); return rv ? { produit: rv, depuis: 'releve' } : { produit: null }; }
  const pGp = produitGreenpattes(code).catch(() => null);
  const pPublie = fichePubliee(code);
  const pOuvert = chercherBasesOuvertes(code).catch((e) => e);
  const gp = await pGp;
  if (gp && gp.ingredientsText) return { produit: gp, depuis: 'greenpattes' };
  const [publie, ouvert] = await Promise.all([pPublie, pOuvert]);
  if (publie) { mettreEnCache(code, publie); return { produit: publie, depuis: 'greenpattes' }; }
  if (ouvert instanceof Error) {
    // Hors connexion : dernière fiche enregistrée sur ce téléphone, même de plus d'une semaine, plutôt qu'un écran d'erreur
    const ancien = cache()[code];
    if (ancien?.p) return { produit: ancien.p, depuis: 'cache-ancien', le: ancien.t };
    const rv = await produitReleve(code);
    if (rv) return { produit: rv, depuis: 'releve' };
    throw ouvert;
  }
  // Fiche ouverte absente ou sans composition : la composition publiée par le fabricant est plus utile
  if (!ouvert.produit?.ingredientsText) { const rv = await produitReleve(code); if (rv) return { produit: rv, depuis: 'releve' }; }
  return ouvert;
}

// Bases ouvertes des produits pour humains (aliments, cosmétiques) : consultées seulement quand le code
// n'est dans aucune base de produits pour animaux, pour dire clairement ce qui a été scanné (23/12).
const BASES_HUMAINS = [
  { base: 'off', nom: 'Open Food Facts', genre: 'aliment', url: 'https://world.openfoodfacts.org' },
  { base: 'obf', nom: 'Open Beauty Facts', genre: 'cosmetique', url: 'https://world.openbeautyfacts.org' },
];
// Fiche de la base des humains qui parle pourtant d'animaux (anciennes fiches d'aliments pour animaux)
const POUR_ANIMAL_TAG = /(^|:)(pet-?foods?|pets?|dogs?|cats?|chiens?|chats?|aliments-pour-animaux)(-|$)/;

/**
 * Le code est-il celui d'un produit pour humains ? { base, nomBase, genre, nom, marque, url, pourAnimal } ou null.
 * Jamais bloquant : null en cas d'erreur ou après 3 s.
 */
export async function produitPourHumains(code) {
  if (!/^\d{6,14}$/.test(String(code))) return null;
  const lectures = BASES_HUMAINS.map(async (b) => {
    const d = await lireJson(`${b.url}/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_fr,brands,categories_tags`, 3000);
    if (!(d && d.status === 1 && d.product)) return null;
    const p = d.product;
    const nom = String(p.product_name_fr || p.product_name || '').replace(/\s+/g, ' ').trim();
    const marque = String(p.brands || '').split(',')[0].trim();
    return {
      base: b.base, nomBase: b.nom, genre: b.genre, nom, marque,
      url: `${b.url}/product/${encodeURIComponent(code)}`,
      pourAnimal: (p.categories_tags || []).some((t) => POUR_ANIMAL_TAG.test(String(t))),
    };
  });
  const r = await Promise.allSettled(lectures);
  return r.map((x) => (x.status === 'fulfilled' ? x.value : null)).find(Boolean) || null;
}

async function chercherBasesOuvertes(code) {
  let joint = false;
  let echec = false;
  for (const api of API) {
    try {
      const d = await lireJson(`${api.base}/api/v2/product/${encodeURIComponent(code)}.json?fields=${CHAMPS}`);
      joint = true;
      if (d && d.status === 1 && d.product) {
        const produit = normalizeOff({ code, ...d.product }, api.source);
        mettreEnCache(code, produit);
        return { produit, depuis: api.source };
      }
    } catch { echec = true; /* base suivante */ }
  }
  if (!joint) throw new Error('hors-ligne');
  // Une base n'a pas répondu (erreur, délai dépassé) : on ne peut pas dire que le produit n'y est pas (29/12)
  if (echec) throw new Error('base-injoignable');
  return { produit: null };
}
