// Alerte de compatibilité affichée dans l'historique et les favoris : recalculée avec le profil
// actif (et ses réglages actuels) quand la fiche du produit est encore en cache sur le téléphone.
import { analyze } from '../scoring/engine.js';
import { produitEnCache } from '../data/products.js';
import { profilActif } from './etat.js';
import { badgesDe } from '../scoring/badges.js';

/** Règle des badges : voir `src/scoring/badges.js`. */
export { badgesDe };

/** { attention, verif, profil } pour une ligne d'historique ou de favori. */
export function compatLigne(e, profil = profilActif()) {
  const produit = e?.code ? produitEnCache(e.code) : null;
  if (produit && profil) {
    try {
      return { ...badgesDe(analyze(produit, profil)), profil: profil.name };
    } catch { /* fiche illisible : on garde ce qui a été enregistré */ }
  }
  // Fiche plus en cache : l'alerte enregistrée n'est montrée que si elle concerne l'animal actif
  if (profil && e?.profil && e.profil !== profil.name) return { attention: false, verif: false, profil: profil.name };
  return { attention: !!e?.attention, verif: !!e?.verif, profil: e?.profil };
}
