// Rappels officiels de produits (RappelConso) : fichier public/rappels.json produit au déploiement.
// La comparaison avec les favoris et l'historique se fait sur le téléphone : aucun code n'est envoyé.
import { lire, ecrire } from './stockage.js';

let charge = null;

/** { maj, source, rappels: { code: {titre, marque, motif, risques, date, lien} } } ; vide si indisponible. */
export function chargerRappels() {
  if (!charge) {
    charge = fetch('./rappels.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.rappels) ecrire('gp-rappels', d); return d?.rappels ? d : lire('gp-rappels', { rappels: {} }); })
      .catch(() => lire('gp-rappels', { rappels: {} }));
  }
  return charge;
}

export async function rappelPour(code) {
  const d = await chargerRappels();
  return d.rappels?.[code] || null;
}

/** Produits des favoris et de l'historique qui font l'objet d'un rappel officiel. */
export async function rappelsDesProduits(produits) {
  const d = await chargerRappels();
  const vus = new Set();
  return produits
    .filter((p) => p?.code && d.rappels?.[p.code] && !vus.has(p.code) && vus.add(p.code))
    .map((p) => ({ produit: p, rappel: d.rappels[p.code] }));
}

const lus = () => lire('gp-rappels-vus', []);
export const rappelVu = (code) => lus().includes(code);
export function marquerRappelVu(code) { ecrire('gp-rappels-vus', [...new Set([...lus(), code])]); }
