// Synchronisation des profils d'animaux, des favoris et de l'historique avec le compte (module PrestaShop ou démonstration).
import { lire, ecrire, purgerCaches } from './stockage.js';
import { estConnecte, moi, envoyerDonnees } from './compte-api.js';

const MAX_HISTORIQUE_SYNCHRO = 500; // le nombre affiché reste celui de la formule (30 en gratuit)
const fusionner = (a, b, cle) => {
  const vus = new Set();
  return [...a, ...b].filter((x) => x && x[cle] && !vus.has(x[cle]) && vus.add(x[cle]));
};

/** Après une connexion ou une inscription : réunit les données du téléphone et celles du compte. */
export async function synchroniserApresConnexion() {
  const r = await moi();
  const profils = fusionner(lire('gp-profils', []), r.profils || [], 'id');
  const favoris = fusionner(lire('gp-favoris', []), r.favoris || [], 'code');
  // Historique : scans du téléphone d'abord (les plus récents), puis ceux du compte
  const local = lire('gp-historique', []), compte = r.historique || [];
  // Taille gardée : la plus grande des deux listes (chacune respecte déjà la limite de la formule)
  const historique = fusionner(local, compte, 'code').slice(0, Math.min(MAX_HISTORIQUE_SYNCHRO, Math.max(local.length, compte.length)));
  ecrire('gp-profils', profils);
  ecrire('gp-favoris', favoris);
  ecrire('gp-historique', historique);
  await envoyerDonnees({ profils, favoris, historique }).catch(() => {});
  return { profils, favoris, historique };
}

/** Appelé à chaque modification locale : envoi immédiat au compte, sans bloquer l'appli. */
export function signalerChangement() {
  if (!estConnecte()) return;
  envoyerDonnees({ profils: lire('gp-profils', []), favoris: lire('gp-favoris', []), historique: lire('gp-historique', []) }).catch(() => {});
}

/** Efface les données de l'appli gardées sur ce téléphone (après la suppression du compte). */
export function effacerDonneesLocales() {
  for (const cle of ['gp-profils', 'gp-profil-actif', 'gp-favoris', 'gp-historique', 'gp-scannes', 'gp-suivi-rappels', 'gp-comparer']) ecrire(cle, cle === 'gp-profil-actif' ? null : []);
  purgerCaches(); // les listes « selon ses besoins » disent l'espèce et un besoin de l'animal
}
