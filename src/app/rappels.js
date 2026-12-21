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

/** Les derniers rappels publiés pour animaux, un par fiche officielle, du plus récent au plus ancien. */
export function derniersRappels(d, nb = 8) {
  const vus = new Set();
  return Object.values(d?.rappels || {}).filter((r) => r.titre && r.lien && !vus.has(r.lien) && vus.add(r.lien))
    .sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, nb);
}

const lus = () => lire('gp-rappels-vus', []);
// Le lien de la fiche officielle compte : un nouveau rappel du même produit est signalé à nouveau
const cleVu = (code, rappel) => `${code}|${rappel?.lien || ''}`;
export const rappelVu = (code, rappel) => lus().includes(cleVu(code, rappel));
/** Rappel connu d'après la dernière liste gardée sur le téléphone (listes de produits : pas d'attente). */
export const rappelConnu = (code) => (code && lire('gp-rappels', {}).rappels?.[code]) || null;
export function marquerRappelVu(code, rappel) { ecrire('gp-rappels-vus', [...new Set([...lus(), cleVu(code, rappel)])]); }
