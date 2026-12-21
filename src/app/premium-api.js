// Premium : appels aux Edge Functions Supabase (paiement Stripe Checkout, statut, portail client).
// L'adresse du projet Supabase n'est pas un secret ; aucune clé n'est nécessaire côté appli.
import { lire, ecrire } from './stockage.js';
import { sessionActuelle, estDemo } from './compte-api.js';

export const SUPABASE_URL = (import.meta.env && import.meta.env.VITE_SUPABASE_URL) || 'https://lccrgjnncdzarxyfuxgi.supabase.co';

export const PRIX = {
  mensuel: { montant: 1.99, texte: '1,99 €', periode: 'par mois', duree: 'un mois' },
  annuel: { montant: 14.99, texte: '14,99 €', periode: 'par an', duree: 'un an' },
};
/** Économie de l'annuel par rapport à 12 mois au tarif mensuel, en pourcentage entier. */
export const economieAnnuel = () => Math.round((1 - PRIX.annuel.montant / (PRIX.mensuel.montant * 12)) * 100);
export const parMoisAnnuel = () => (PRIX.annuel.montant / 12).toFixed(2).replace('.', ',');

export const MESSAGES_PREMIUM = {
  'paiement-indisponible': 'Le paiement n\'est pas encore ouvert. Il arrive très bientôt.',
  'deja-premium': 'Votre compte est déjà Premium.',
  'aucun-abonnement': 'Aucun abonnement n\'est rattaché à ce compte.',
  session: 'Votre session a expiré. Reconnectez-vous.',
  cgv: 'Acceptez les conditions générales de vente Premium.',
  renonciation: 'Cochez la case d\'accès immédiat pour continuer.',
  reseau: 'Connexion impossible. Vérifiez votre accès à internet puis réessayez.',
};
export class ErreurPremium extends Error {
  constructor(code) { super(MESSAGES_PREMIUM[code] || 'Le service de paiement ne répond pas. Réessayez dans un instant.'); this.code = code; }
}

/** Identité envoyée aux fonctions : jeton du module, ou e-mail du compte de démonstration. */
function compte() {
  const s = sessionActuelle();
  if (!s?.jeton) throw new ErreurPremium('session');
  return estDemo() ? { email: s.client?.email, demo: true } : { jeton: s.jeton };
}

export async function appeler(fonction, corps) {
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/${fonction}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...corps, compte: compte() }) });
  } catch (e) {
    if (e instanceof ErreurPremium) throw e;
    throw new ErreurPremium('paiement-indisponible'); // fonctions pas encore déployées ou hors ligne
  }
  const d = await r.json().catch(() => ({}));
  if (r.status === 404 && !d.erreur) throw new ErreurPremium('paiement-indisponible');
  if (!r.ok) throw new ErreurPremium(d.erreur || 'service');
  return d;
}

// ---------- Statut (gardé sur le téléphone pour un affichage immédiat) ----------
const CLE = 'gp-premium';
export const statutLocal = () => {
  const s = lire(CLE, null);
  if (!s || s.email !== sessionActuelle()?.client?.email) return null;
  // Période payée dépassée depuis plus de 2 jours sans nouvelle vérification : plus Premium
  if (s.premium && s.finPeriode && Date.parse(s.finPeriode) + 2 * 86400000 < Date.now()) return { ...s, premium: false };
  return s;
};
export const estPremium = () => !!statutLocal()?.premium;
export function oublierStatut() { ecrire(CLE, null); }

export async function actualiserStatut() {
  try {
    const d = await appeler('premium-statut', {});
    const s = { ...d, email: sessionActuelle()?.client?.email, t: Date.now() };
    ecrire(CLE, s);
    return s;
  } catch (e) {
    if (e.code === 'session') oublierStatut();
    return statutLocal() || { premium: false, disponible: false };
  }
}

export async function payer(formule) {
  const d = await appeler('premium-paiement', { formule, cgv: true, renonciation: true });
  return d.url;
}

/** Portail client Stripe ; avec resilier = true, il s'ouvre directement sur la résiliation. */
export async function lienPortail(resilier = false) {
  return (await appeler('premium-portail', resilier ? { action: 'resilier' } : {})).url;
}
