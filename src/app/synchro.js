// Synchronisation des profils d'animaux et des favoris avec le compte (module PrestaShop ou démonstration).
import { lire, ecrire } from './stockage.js';
import { estConnecte, moi, envoyerDonnees } from './compte-api.js';

const fusionner = (a, b, cle) => {
  const vus = new Set();
  return [...a, ...b].filter((x) => x && x[cle] && !vus.has(x[cle]) && vus.add(x[cle]));
};

/** Après une connexion ou une inscription : réunit les données du téléphone et celles du compte. */
export async function synchroniserApresConnexion() {
  const r = await moi();
  const profils = fusionner(lire('gp-profils', []), r.profils || [], 'id');
  const favoris = fusionner(lire('gp-favoris', []), r.favoris || [], 'code');
  ecrire('gp-profils', profils);
  ecrire('gp-favoris', favoris);
  await envoyerDonnees({ profils, favoris }).catch(() => {});
  return { profils, favoris };
}

let minuterie = null;
/** Appelé à chaque modification locale : envoi groupé au compte, sans bloquer l'appli. */
export function signalerChangement() {
  if (!estConnecte()) return;
  clearTimeout(minuterie);
  minuterie = setTimeout(() => {
    envoyerDonnees({ profils: lire('gp-profils', []), favoris: lire('gp-favoris', []) }).catch(() => {});
  }, 600);
}

/** Efface les données de l'appli gardées sur ce téléphone (après la suppression du compte). */
export function effacerDonneesLocales() {
  for (const cle of ['gp-profils', 'gp-profil-actif', 'gp-favoris', 'gp-historique']) ecrire(cle, cle === 'gp-profil-actif' ? null : []);
}
