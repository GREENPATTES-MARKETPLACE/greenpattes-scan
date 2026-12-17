// Accès à la table « abonnements » par l'API REST de Supabase, avec la clé de service (jamais côté appli).
import type { Fetch } from './stripe.ts';
import type { Env } from './compte.ts';

export type Abonnement = {
  compte_ref: string;
  email: string;
  stripe_client?: string | null;
  stripe_abonnement?: string | null;
  formule?: string | null;
  statut: string;
  fin_periode?: string | null;
  resiliation_fin_periode?: boolean;
  mode: 'test' | 'live';
  renonciation_retractation?: string | null;
  maj?: string;
};

function entetes(env: Env) {
  const cle = env('SUPABASE_SERVICE_ROLE_KEY') || '';
  return { apikey: cle, Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' };
}
const rest = (env: Env, chemin: string) => `${env('SUPABASE_URL')}/rest/v1/${chemin}`;

export async function lireAbonnement(env: Env, fetchFn: Fetch, ref: string): Promise<Abonnement | null> {
  const r = await fetchFn(rest(env, `abonnements?compte_ref=eq.${encodeURIComponent(ref)}&select=*`), { headers: entetes(env) });
  if (!r.ok) throw new Error(`base ${r.status}`);
  const lignes = await r.json();
  return lignes[0] || null;
}

export async function lireAbonnementParStripe(env: Env, fetchFn: Fetch, idAbonnement: string): Promise<Abonnement | null> {
  const r = await fetchFn(rest(env, `abonnements?stripe_abonnement=eq.${encodeURIComponent(idAbonnement)}&select=*`), { headers: entetes(env) });
  if (!r.ok) throw new Error(`base ${r.status}`);
  return (await r.json())[0] || null;
}

export async function enregistrerAbonnement(env: Env, fetchFn: Fetch, ligne: Abonnement): Promise<void> {
  const r = await fetchFn(rest(env, 'abonnements?on_conflict=compte_ref'), {
    method: 'POST',
    headers: { ...entetes(env), Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ ...ligne, maj: new Date().toISOString() }),
  });
  if (!r.ok) throw new Error(`base ${r.status}`);
}

/** Événement Stripe déjà traité ? (Stripe peut renvoyer un même événement plusieurs fois.) */
export async function evenementConnu(env: Env, fetchFn: Fetch, id: string): Promise<boolean> {
  const r = await fetchFn(rest(env, `evenements_stripe?id=eq.${encodeURIComponent(id)}&select=id`), { headers: entetes(env) });
  if (!r.ok) throw new Error(`base ${r.status}`);
  return (await r.json()).length > 0;
}

/** Note l'événement comme traité, une fois le traitement réussi. */
export async function noterEvenement(env: Env, fetchFn: Fetch, id: string, type: string): Promise<void> {
  const r = await fetchFn(rest(env, 'evenements_stripe'), {
    method: 'POST',
    headers: { ...entetes(env), Prefer: 'return=minimal' },
    body: JSON.stringify({ id, type }),
  });
  if (!r.ok && r.status !== 409) throw new Error(`base ${r.status}`);
}
