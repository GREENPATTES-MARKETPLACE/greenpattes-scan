// Rappels officiels de produits (RappelConso) : fichier public/rappels.json produit au déploiement.
// La comparaison avec les favoris et l'historique se fait sur le téléphone : aucun code n'est envoyé.
import { lire, ecrire } from './stockage.js';

let charge = null;

/**
 * Liste à utiliser : celle du serveur, sauf si elle est vide faute de mise à jour (maj absente)
 * alors que le téléphone garde une liste datée : on ne perd pas les alertes déjà connues.
 */
export function choisirListe(serveur, locale) {
  if (!serveur?.rappels) return locale;
  if (!serveur.maj && locale?.maj) return locale;
  return serveur;
}

/** { maj, source, rappels: { code: {titre, marque, motif, risques, date, lien} } } ; vide si indisponible. */
export function chargerRappels() {
  if (!charge) {
    charge = fetch('./rappels.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => choisirListe(d, lire('gp-rappels', { rappels: {} })))
      .then((d) => { ecrire('gp-rappels', d); return d; })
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
