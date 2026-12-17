// Qui demande ? Le compte est vérifié auprès du module PrestaShop (action « moi » avec le jeton).
// Tant que le module n'est pas installé (secret GPSCAN_API_URL absent), un compte de démonstration est accepté,
// mais seulement avec une clé Stripe de TEST : aucun paiement réel n'est possible sans vrai compte.
import type { Fetch } from './stripe.ts';

export type Compte = { ref: string; email: string; demo: boolean };
export type Env = (nom: string) => string | undefined;

export class ErreurCompte extends Error {
  statut: number;
  constructor(message: string, statut = 401) { super(message); this.statut = statut; }
}

const emailValide = (e: unknown) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim()) && e.length <= 255;

export async function identifierCompte(compte: { jeton?: string; email?: string } | undefined, env: Env, fetchFn: Fetch, { demoSansStripe = false } = {}): Promise<Compte> {
  const api = env('GPSCAN_API_URL');
  if (api) {
    if (!compte?.jeton || compte.jeton.startsWith('demo.')) throw new ErreurCompte('session');
    const url = `${api}${api.includes('?') ? '&' : '?'}action=moi`;
    const r = await fetchFn(url, { headers: { Authorization: `Bearer ${compte.jeton}`, Accept: 'application/json' } });
    if (!r.ok) throw new ErreurCompte('session');
    const d = await r.json();
    const email = String(d?.client?.email || '').trim().toLowerCase();
    if (!emailValide(email)) throw new ErreurCompte('session');
    return { ref: `ps:${email}`, email, demo: false };
  }
  // Démonstration (phase A)
  if (!demoSansStripe && !String(env('STRIPE_SECRET_KEY') || '').startsWith('sk_test_')) throw new ErreurCompte('demo-impossible', 403);
  const email = String(compte?.email || '').trim().toLowerCase();
  if (!emailValide(email)) throw new ErreurCompte('session');
  return { ref: `demo:${email}`, email, demo: true };
}
