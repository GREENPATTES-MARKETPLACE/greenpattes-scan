// Partage d'une fiche produit (lien public de l'appli) et retour à la fiche partagée après la connexion.
import { lire, ecrire } from './stockage.js';

/** Adresse publique de l'appli : les liens partagés y mènent, même depuis la future application des stores. */
export const URL_PUBLIQUE = 'https://greenpattes-marketplace.github.io/greenpattes-scan/';

const CHEMIN_PRODUIT = /^#\/produit\/(\d{6,14}|gp\d{1,8}|web-[a-z0-9-]{3,60})$/;
const CLE_DESTINATION = 'gp-destination';
const DUREE_DESTINATION = 24 * 3600 * 1000; // un lien ouvert hier ne s'impose plus à la connexion suivante

export const lienProduit = (code) => `${URL_PUBLIQUE}#/produit/${encodeURIComponent(code)}`;

/**
 * Texte court qui accompagne le lien : faits seulement (score, niveau, version de la méthode),
 * jamais de jugement sur le produit (cadre juridique, tableau Vocabulaire).
 */
export function textePartage({ nom, marque }, r, version) {
  const titre = [nom || 'Produit', marque].filter(Boolean).join(' · ');
  if (r?.status === 'medicine') return `${titre} : médicament vétérinaire, non noté par GREENPATTES Scan (demandez conseil à votre vétérinaire).`;
  if (Number.isFinite(r?.score)) return `${titre} : score Santé ${r.score}/100 (${r.level.label}) selon la méthode GREENPATTES Scan, version ${version}. Ne remplace pas l'avis d'un vétérinaire.`;
  return `${titre} : fiche en cours d'analyse sur GREENPATTES Scan.`;
}

/** Fiche demandée avant la connexion (lien partagé ouvert sans compte) : retenue pour y revenir ensuite. */
export function memoriserDestination(hash, maintenant = Date.now()) {
  if (CHEMIN_PRODUIT.test(hash)) ecrire(CLE_DESTINATION, { hash, t: maintenant });
}

/** Fiche à ouvrir après la connexion, une seule fois (null s'il n'y en a pas ou si elle date de plus de 24 h). */
export function prendreDestination(maintenant = Date.now()) {
  const d = lire(CLE_DESTINATION, null);
  if (!d) return null;
  ecrire(CLE_DESTINATION, null);
  return d && CHEMIN_PRODUIT.test(d.hash) && maintenant - d.t < DUREE_DESTINATION ? d.hash : null;
}

/**
 * Ouvre la feuille de partage du téléphone, sinon copie le lien.
 * Renvoie 'partage', 'annule', 'copie' ou 'echec' (l'écran affiche alors le lien à copier).
 */
export async function partager({ titre, texte, url }, nav = globalThis.navigator) {
  if (nav?.share) {
    try { await nav.share({ title: titre, text: texte, url }); return 'partage'; } catch (e) {
      if (e?.name === 'AbortError') return 'annule';
    }
  }
  try { await nav.clipboard.writeText(`${texte} ${url}`); return 'copie'; } catch { return 'echec'; }
}
