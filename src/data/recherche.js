// Recherche par nom et classements par catégorie, à partir des bases ouvertes.
import { normalizeOff } from './normalize.js';
import { analyze } from '../scoring/engine.js';
import { lire, ecrire } from '../app/stockage.js';

const BASES = {
  opff: 'https://world.openpetfoodfacts.org',
  opf: 'https://world.openproductsfacts.org',
};
const CHAMPS = 'code,product_name,product_name_fr,generic_name,generic_name_fr,brands,quantity,image_front_small_url,categories,categories_tags,ingredients_text,ingredients_text_fr,additives_tags,nutriments,nutrition,labels,labels_tags,packaging,packaging_tags,manufacturing_places,manufacturing_places_tags';

/** Catégories proposées dans les classements (espèce, famille, base et étiquettes Open Food Facts). */
export const CATEGORIES = [
  { id: 'chat-alimentation', espece: 'chat', libelle: 'Aliments pour chat', base: 'opff', tags: ['en:cat-food'] },
  { id: 'chien-alimentation', espece: 'chien', libelle: 'Aliments pour chien', base: 'opff', tags: ['en:dog-food'] },
  { id: 'chat-friandises', espece: 'chat', libelle: 'Friandises pour chat', base: 'opff', tags: ['en:cat-treats'] },
  { id: 'chat-litieres', espece: 'chat', libelle: 'Litières pour chat', base: 'opf', tags: ['en:cat-litter'] },
  { id: 'lapin-alimentation', espece: 'lapin', libelle: 'Aliments pour lapin', base: 'opff', tags: ['en:rabbit-food'] },
  { id: 'rongeur-alimentation', espece: 'rongeur', libelle: 'Aliments pour rongeurs', base: 'opff', tags: ['en:rodent-food'] },
  { id: 'oiseau-alimentation', espece: 'oiseau', libelle: 'Aliments pour oiseaux', base: 'opff', tags: ['en:bird-food'] },
  { id: 'poisson-alimentation', espece: 'poisson', libelle: 'Aliments pour poissons', base: 'opff', tags: ['en:fish-food'] },
  { id: 'cheval-alimentation', espece: 'cheval', libelle: 'Aliments pour chevaux', base: 'opff', tags: ['en:horse-food'] },
];

async function lireJson(url, delai = 12000) {
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), delai);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(minuteur); }
}

/** Produit normalisé + analyse (sans profil : le score est le même pour tous). */
function noter(raw, base) {
  const produit = normalizeOff(raw, base);
  const r = analyze(produit, null);
  return {
    code: produit.code, name: produit.name, brand: produit.brand, image: produit.image, species: r.species,
    score: r.score, color: r.level?.color, statut: r.status === 'medicine' ? 'Médicament' : r.status === 'insufficient' ? 'Infos manquantes' : '',
    famille: r.family,
  };
}

/** Recherche plein texte dans les deux bases (accents et majuscules ignorés par les bases). */
export async function rechercher(texte) {
  const q = encodeURIComponent(texte.trim());
  const resultats = await Promise.allSettled(Object.entries(BASES).map(async ([base, url]) => {
    const d = await lireJson(`${url}/cgi/search.pl?search_terms=${q}&search_simple=1&json=1&page_size=24&fields=${CHAMPS}`);
    return (d.products || []).filter((p) => p.code && (p.product_name || p.product_name_fr)).map((p) => noter(p, base));
  }));
  const ok = resultats.filter((r) => r.status === 'fulfilled');
  if (!ok.length) throw new Error('hors-ligne');
  const vus = new Set();
  return ok.flatMap((r) => r.value).filter((p) => (vus.has(p.code) ? false : vus.add(p.code)));
}

/** Classement d'une catégorie : produits notés, du meilleur score au moins bon (cache d'une journée). */
export async function classement(categorieId) {
  const cat = CATEGORIES.find((c) => c.id === categorieId) || CATEGORIES[0];
  const cle = `gp-classement-${cat.id}`;
  const cache = lire(cle, null);
  if (cache && Date.now() - cache.t < 24 * 3600 * 1000) return cache.liste;
  const d = await lireJson(`${BASES[cat.base]}/api/v2/search?categories_tags=${cat.tags.join('|')}&countries_tags=en:france&sort_by=unique_scans_n&page_size=100&fields=${CHAMPS}`);
  const liste = (d.products || [])
    .filter((p) => p.code)
    .map((p) => noter(p, cat.base))
    .filter((p) => Number.isFinite(p.score))
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);
  ecrire(cle, { t: Date.now(), liste });
  return liste;
}
