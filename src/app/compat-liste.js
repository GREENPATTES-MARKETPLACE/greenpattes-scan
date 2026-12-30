// Alerte de compatibilité affichée dans l'historique et les favoris : recalculée avec le profil
// actif (et ses réglages actuels) quand la fiche du produit est encore en cache sur le téléphone.
import { analyze } from '../scoring/engine.js';
import { produitEnCache } from '../data/products.js';
import { profilActif } from './etat.js';

/** { attention, verif, profil } pour une ligne d'historique ou de favori. */
export function compatLigne(e, profil = profilActif()) {
  const produit = e?.code ? produitEnCache(e.code) : null;
  if (produit && profil) {
    try {
      const r = analyze(produit, profil);
      const comp = r.compatibility || [];
      // 30/12 : allergies impossibles à vérifier (ingrédient illisible) : même badge « À vérifier » que sur la recherche
      const allergieIncertaine = (r.pourAnimal?.lignes || []).some((l) => /allergies/i.test(l.titre || '') && l.etat === 'inconnu');
      return { attention: comp.some((c) => c.type === 'alerte'), verif: comp.some((c) => c.type === 'verif') || allergieIncertaine, profil: profil.name };
    } catch { /* fiche illisible : on garde ce qui a été enregistré */ }
  }
  // Fiche plus en cache : l'alerte enregistrée n'est montrée que si elle concerne l'animal actif
  if (profil && e?.profil && e.profil !== profil.name) return { attention: false, verif: false, profil: profil.name };
  return { attention: !!e?.attention, verif: !!e?.verif, profil: e?.profil };
}
