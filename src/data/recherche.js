// Recherche par nom et classements par catégorie, à partir des bases ouvertes.
import { normalizeOff } from './normalize.js';
import { analyze, usageAnnonce } from '../scoring/engine.js';
import rules from '../scoring/rules.js';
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
  return noterProduit(normalizeOff(raw, base));
}
function noterProduit(produit, r = analyze(produit, null)) {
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

/**
 * « Selon ses besoins » : produits dont l'étiquette annonce l'usage du besoin, pour l'espèce du profil,
 * sans incompatibilité avec le profil, triés uniquement par score Santé (cache d'une journée).
 */
export async function produitsPourBesoin(profil, besoinId) {
  const B = rules.besoins;
  const b = B.liste[besoinId];
  if (!b || !profil) return [];
  const cle = `gp-besoin-${profil.species}-${besoinId}`;
  const cache = lire(cle, null);
  const brut = cache && Date.now() - cache.t < 24 * 3600 * 1000 ? cache.produits : null;
  let produits = brut;
  if (!produits) {
    const espece = B.motsEspece[profil.species] || '';
    const bases = b.familles.some((f) => ['soins', 'jouets'].includes(f)) ? ['opff', 'opf'] : ['opff'];
    const requetes = bases.flatMap((base) => b.recherche.map((terme) => ({ base, q: `${terme} ${espece}`.trim() })));
    const res = await Promise.allSettled(requetes.map(async ({ base, q }) => {
      const d = await lireJson(`${BASES[base]}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=60&fields=${CHAMPS}`);
      return (d.products || []).filter((p) => p.code && (p.product_name || p.product_name_fr)).map((p) => normalizeOff(p, base));
    }));
    const ok = res.filter((r) => r.status === 'fulfilled');
    if (!ok.length) throw new Error('hors-ligne');
    const vus = new Set();
    produits = ok.flatMap((r) => r.value).filter((p) => (vus.has(p.code) ? false : vus.add(p.code)));
    // On ne garde en cache que les produits de l'espèce qui annoncent l'usage (le profil peut changer).
    produits = produits.filter((p) => usageAnnonce(p, besoinId).length && analyze(p, null).species === profil.species);
    ecrire(cle, { t: Date.now(), produits });
  }
  const vusNoms = new Set();
  return produits
    .map((p) => {
      const r = analyze(p, profil);
      const incompatible = (r.compatibility || []).some((c) => c.type === 'alerte');
      return { ...noterProduit(p, r), incompatible, mots: usageAnnonce(p, besoinId) };
    })
    .filter((p) => !p.incompatible && p.statut !== 'Médicament')
    .filter((p) => { const k = `${p.brand || ''}|${p.name}`.toLowerCase(); return vusNoms.has(k) ? false : vusNoms.add(k); })
    // Notés d'abord, du meilleur score au moins bon ; puis les produits aux informations manquantes (non notés)
    .sort((a, b2) => (Number.isFinite(b2.score) ? b2.score : -1) - (Number.isFinite(a.score) ? a.score : -1))
    .slice(0, 30);
}
