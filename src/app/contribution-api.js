// Ajout d'un produit par photos : compression sur le téléphone puis envoi à l'Edge Function « contribution-envoi ».
import { sessionActuelle, estDemo } from './compte-api.js';
import { SUPABASE_URL } from './premium-api.js';
import { lire, ecrire } from './stockage.js';

export const MESSAGES_CONTRIBUTION = {
  accord: 'Cochez la case d\'accord pour envoyer vos photos.',
  photo: 'Une photo n\'a pas pu être lue. Reprenez-la.',
  'photo-trop-lourde': 'Une photo est trop lourde. Reprenez-la.',
  'limite-jour': 'Vous avez déjà envoyé 5 produits aujourd\'hui. Merci ! Réessayez demain.',
  session: 'Votre session a expiré. Reconnectez-vous.',
  ferme: 'L\'envoi de photos ouvre très bientôt.',
  reseau: 'Connexion impossible. Vérifiez votre connexion internet puis réessayez.',
};
export class ErreurContribution extends Error {
  constructor(code) { super(MESSAGES_CONTRIBUTION[code] || 'L\'envoi n\'a pas abouti. Réessayez dans un instant.'); this.code = code; }
}

async function appeler(corps) {
  const s = sessionActuelle();
  if (!s?.jeton) throw new ErreurContribution('session');
  const compte = estDemo() ? { email: s.client?.email, demo: true } : { jeton: s.jeton };
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/contribution-envoi`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...corps, compte }) });
  } catch { throw new ErreurContribution('reseau'); }
  const d = await r.json().catch(() => ({}));
  if (r.status === 404 && !d.erreur) throw new ErreurContribution('ferme');
  if (!r.ok) throw new ErreurContribution(d.erreur || 'service');
  return d;
}

/** État du service d'envoi : 'ouvert', 'ferme' (pas encore déployé) ou 'reseau' (injoignable : panne ou hors ligne). */
export async function etatEnvoi() {
  try { return (await appeler({ verifier: true })).ouvert ? 'ouvert' : 'ferme'; } catch (e) { return e.code === 'reseau' ? 'reseau' : 'ferme'; }
}
export async function envoiOuvert() { return (await etatEnvoi()) === 'ouvert'; }

/** Réduit une photo (côté le plus long 1600 px, JPEG) pour un envoi rapide et léger. */
export function compresser(fichier, cote = 1600, qualite = 0.8) {
  return new Promise((resoudre, rejeter) => {
    const url = URL.createObjectURL(fichier);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, cote / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let donnees = c.toDataURL('image/jpeg', qualite);
      if (donnees.length > 1_900_000) donnees = c.toDataURL('image/jpeg', 0.6);
      resoudre(donnees);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rejeter(new ErreurContribution('photo')); };
    img.src = url;
  });
}

export async function envoyerContribution(code, photos) {
  const d = await appeler({ code, photos, accord: true });
  ecrire('gp-contributions', [{ id: d.id, code, statut: d.statut, t: Date.now() }, ...lire('gp-contributions', [])].slice(0, 50));
  return d;
}
/** État des contributions du compte (serveur), ou la liste gardée sur le téléphone si le service ne répond pas. */
export async function mesContributions() {
  try { return (await appeler({ liste: true })).contributions; } catch { return lire('gp-contributions', []).map((c) => ({ ...c, statut: 'envoyee' })); }
}
