// E-mail en cas de rappel officiel (Premium) : la liste des produits suivis est envoyée au serveur, qui la compare chaque nuit.
// Rien n'est envoyé pour un compte gratuit : la comparaison se fait alors seulement sur le téléphone.
import { lire, ecrire } from './stockage.js';
import { produitsSuivis } from './etat.js';
import { estPremium, appeler } from './premium-api.js';

const CLE = 'gp-suivi-rappels'; // { coupe, empreinte }
export const emailsActifs = () => estPremium() && !lire(CLE, {}).coupe;

function liste() {
  const vus = new Set();
  return produitsSuivis().filter((p) => /^\d{8,14}$/.test(p?.code || '') && !vus.has(p.code) && vus.add(p.code)).map((p) => ({ code: p.code, nom: String(p.name || '').slice(0, 120) }));
}

/** Envoie la liste si elle a changé depuis le dernier envoi. Jamais bloquant. */
export async function envoyerSuivi() {
  if (!emailsActifs()) return false;
  const produits = liste();
  const empreinte = produits.map((p) => p.code).sort().join();
  if (empreinte === (lire(CLE, {}).empreinte || '')) return true;
  try { await appeler('rappels-suivi', { actif: true, produits }); ecrire(CLE, { empreinte }); return true; } catch { return false; }
}

/** Coupe ou remet les e-mails. Coupés : la liste est effacée du serveur. Renvoie false si le serveur n'a pas répondu. */
export async function reglerEmails(actif) {
  if (actif) { ecrire(CLE, {}); return envoyerSuivi(); }
  try { await appeler('rappels-suivi', { actif: false }); ecrire(CLE, { coupe: true }); return true; } catch { return false; }
}
