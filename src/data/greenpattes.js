// Catalogue public de greenpattes.com (fichier greenpattes.json produit chaque nuit par GitHub Actions).
// Les produits dont la page publie la composition sont notés avec exactement les mêmes règles que les autres.
import { lire, ecrire } from '../app/stockage.js';

let charge = null;
export function chargerCatalogue() {
  if (!charge) {
    charge = fetch('./greenpattes.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.produits) { ecrire('gp-catalogue', d); return d; } return lire('gp-catalogue', { produits: [] }); })
      .catch(() => lire('gp-catalogue', { produits: [] }));
  }
  return charge;
}

/** Identifiant d'un produit dans l'appli : son code-barres, sinon « gp » + numéro du produit sur greenpattes.com. */
export const idProduit = (p) => p.code || `gp${p.gp}`;

const sansAccent = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const cleMarqueNom = (brand, name) => `${sansAccent(brand)}|${sansAccent(name)}`;

/** Produit du catalogue pour un identifiant (code-barres ou gpNNN), ou null. */
export async function produitGreenpattes(id) {
  const { produits } = await chargerCatalogue();
  const p = /^gp\d+$/.test(id) ? produits.find((x) => `gp${x.gp}` === id) : produits.find((x) => x.code === id);
  return p ? { ...p, code: idProduit(p) } : null;
}

/** Le produit scanné est-il vendu sur greenpattes.com ? Code-barres, sinon marque + nom identiques. */
export async function venduSurGreenpattes(produit) {
  if (!produit) return null;
  const { produits } = await chargerCatalogue();
  if (produit.vendu && produit.url) return produit;
  return produits.find((x) => x.code && x.code === produit.code)
    || (produit.brand && produit.name ? produits.find((x) => cleMarqueNom(x.brand, x.name) === cleMarqueNom(produit.brand, produit.name)) : null)
    || null;
}

/** Recherche par nom ou marque dans le catalogue (tous les mots doivent apparaître). */
export async function rechercherGreenpattes(texte) {
  const mots = sansAccent(texte).split(' ').filter((m) => m.length > 1);
  if (!mots.length) return [];
  const { produits } = await chargerCatalogue();
  return produits.filter((p) => { const t = sansAccent(`${p.brand} ${p.name} ${p.categories || ''}`); // rayons compris : « jouet chien » trouve les balles
    return mots.every((m) => t.includes(m)); }).map((p) => ({ ...p, code: idProduit(p) }));
}

export async function produitsGreenpattes(filtre = () => true) {
  const { produits } = await chargerCatalogue();
  return produits.filter(filtre).map((p) => ({ ...p, code: idProduit(p) }));
}
