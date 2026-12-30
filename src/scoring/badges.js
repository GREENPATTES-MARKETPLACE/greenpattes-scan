// Badges « Attention » et « À vérifier » d'un produit pour l'animal enregistré (30/12).
// Une seule règle pour la fiche, l'historique, les favoris, les classements et la recherche :
// un produit ne doit jamais avoir un badge dans une liste et un autre sur sa fiche.

/**
 * Mêmes niveaux que l'encadré de la fiche. « Attention » ou compatibilité en alerte → attention.
 * « À vérifier », ou allergies impossibles à vérifier (ingrédient illisible) → à vérifier.
 */
export function badgesDe(r) {
  const comp = r?.compatibility || [];
  const v = r?.pourAnimal?.verdict;
  const allergieIncertaine = (r?.pourAnimal?.lignes || []).some((l) => /allergies/i.test(l.titre || '') && l.etat === 'inconnu');
  const attention = comp.some((c) => c.type === 'alerte') || v === 'attention';
  return { attention, verif: !attention && (comp.some((c) => c.type === 'verif') || v === 'verif' || allergieIncertaine) };
}
