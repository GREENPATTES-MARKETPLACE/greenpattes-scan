// Logique des fonctions Premium, indépendante de Deno pour pouvoir être testée avec des doublures de Stripe et de la base.
import { OFFRE, ORIGINES_PAR_DEFAUT, APP_URL_PAR_DEFAUT, STATUTS_PREMIUM, type Formule } from './offre.ts';
import { stripe, signatureValide, type Fetch } from './stripe.ts';
import { identifierCompte, ErreurCompte, type Env } from './compte.ts';
import { lireAbonnement, lireAbonnementParStripe, enregistrerAbonnement, evenementConnu, noterEvenement, type Abonnement } from './base.ts';

export type Deps = { env: Env; fetch: Fetch; maintenant: () => number };
type Corps = Record<string, any>;

// ---------- Réponses ----------
function origineAutorisee(req: Request, env: Env): string | null {
  const o = req.headers.get('Origin');
  const liste = (env('APP_ORIGINES') || '').split(',').map((x) => x.trim()).filter(Boolean);
  return o && (liste.length ? liste : ORIGINES_PAR_DEFAUT).includes(o) ? o : null;
}
function entetes(origine: string | null): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  if (origine) Object.assign(h, { 'Access-Control-Allow-Origin': origine, Vary: 'Origin', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '600' });
  return h;
}
function json(statut: number, donnees: unknown, origine: string | null = null): Response {
  return new Response(JSON.stringify(donnees), { status: statut, headers: entetes(origine) });
}

/** Enveloppe commune des fonctions appelées par l'appli : CORS, POST JSON, erreurs lisibles. */
export function pourAppli(traiter: (c: Corps, d: Deps) => Promise<[number, unknown]>) {
  return async (req: Request, d: Deps): Promise<Response> => {
    const origine = origineAutorisee(req, d.env);
    if (req.headers.get('Origin') && !origine) return json(403, { erreur: 'origine' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: entetes(origine) });
    if (req.method !== 'POST') return json(405, { erreur: 'methode' }, origine);
    let corps: Corps;
    try { corps = await req.json(); } catch { return json(400, { erreur: 'json' }, origine); }
    try {
      const [statut, donnees] = await traiter(corps || {}, d);
      return json(statut, donnees, origine);
    } catch (e) {
      if (e instanceof ErreurCompte) return json(e.statut, { erreur: e.message }, origine);
      return json(502, { erreur: 'service' }, origine);
    }
  };
}

const appUrl = (env: Env) => env('APP_URL') || APP_URL_PAR_DEFAUT;
const modeCle = (env: Env): 'test' | 'live' => (String(env('STRIPE_SECRET_KEY') || '').startsWith('sk_live_') ? 'live' : 'test');

// ---------- Création de la session de paiement (Stripe Checkout) ----------
export const paiement = pourAppli(async (c, d) => {
  const cle = d.env('STRIPE_SECRET_KEY');
  if (!cle) return [503, { erreur: 'paiement-indisponible' }];
  const formule = c.formule as Formule;
  const offre = OFFRE.formules[formule];
  if (!offre) return [400, { erreur: 'formule' }];
  if (c.cgv !== true) return [400, { erreur: 'cgv' }];
  if (c.renonciation !== true) return [400, { erreur: 'renonciation' }];
  const compte = await identifierCompte(c.compte, d.env, d.fetch);
  const existant = await lireAbonnement(d.env, d.fetch, compte.ref);
  if (existant && STATUTS_PREMIUM.includes(existant.statut) && existant.mode === modeCle(d.env)) return [409, { erreur: 'deja-premium' }];
  const horodatage = new Date(d.maintenant()).toISOString();
  const session = await stripe(cle, d.fetch, 'POST', '/checkout/sessions', {
    mode: 'subscription',
    locale: 'fr',
    line_items: [{ quantity: 1, price_data: { currency: OFFRE.devise, unit_amount: offre.montant, tax_behavior: 'inclusive', recurring: { interval: offre.intervalle }, product_data: { name: OFFRE.produit } } }],
    ...(existant?.stripe_client ? { customer: existant.stripe_client } : { customer_email: compte.email }),
    client_reference_id: compte.ref,
    metadata: { compte_ref: compte.ref, formule, cgv_acceptees: horodatage, renonciation_retractation: horodatage },
    subscription_data: { metadata: { compte_ref: compte.ref, formule } },
    success_url: `${appUrl(d.env)}#/premium/bienvenue`,
    cancel_url: `${appUrl(d.env)}#/premium`,
  });
  return [200, { url: session.url, mode: modeCle(d.env) }];
});

// ---------- Statut Premium du compte ----------
export const statut = pourAppli(async (c, d) => {
  if (!d.env('STRIPE_SECRET_KEY')) return [200, { premium: false, disponible: false }];
  const compte = await identifierCompte(c.compte, d.env, d.fetch);
  const a = await lireAbonnement(d.env, d.fetch, compte.ref);
  const actif = !!a && STATUTS_PREMIUM.includes(a.statut) && a.mode === modeCle(d.env);
  return [200, {
    premium: actif, disponible: true, mode: modeCle(d.env),
    formule: a?.formule || null, statut: a?.statut || null, finPeriode: a?.fin_periode || null, resiliationFinPeriode: !!a?.resiliation_fin_periode,
  }];
});

// ---------- Portail client Stripe (gérer, résilier) ----------
export const portail = pourAppli(async (c, d) => {
  const cle = d.env('STRIPE_SECRET_KEY');
  if (!cle) return [503, { erreur: 'paiement-indisponible' }];
  const compte = await identifierCompte(c.compte, d.env, d.fetch);
  const a = await lireAbonnement(d.env, d.fetch, compte.ref);
  if (!a?.stripe_client) return [404, { erreur: 'aucun-abonnement' }];
  // « Résilier votre contrat » : le portail s'ouvre directement sur la confirmation de résiliation (2 clics au total)
  const resilier = c.action === 'resilier' && a.stripe_abonnement && STATUTS_PREMIUM.includes(a.statut)
    ? { flow_data: { type: 'subscription_cancel', subscription_cancel: { subscription: a.stripe_abonnement }, after_completion: { type: 'redirect', redirect: { return_url: `${appUrl(d.env)}#/compte?resiliation=1` } } } }
    : {};
  const s = await stripe(cle, d.fetch, 'POST', '/billing_portal/sessions', { customer: a.stripe_client, return_url: `${appUrl(d.env)}#/compte`, locale: 'fr', ...resilier });
  return [200, { url: s.url }];
});

// ---------- Webhook Stripe ----------
function finPeriode(abo: Corps): string | null {
  const s = abo.current_period_end ?? abo.items?.data?.[0]?.current_period_end; // nouvelles versions de l'API : sur l'article
  return Number.isFinite(s) ? new Date(s * 1000).toISOString() : null;
}
function ligneDepuisAbonnement(abo: Corps, ref: string, email: string, livemode: boolean, extra: Partial<Abonnement> = {}): Abonnement {
  const intervalle = abo.items?.data?.[0]?.price?.recurring?.interval;
  return {
    compte_ref: ref,
    email,
    stripe_client: typeof abo.customer === 'string' ? abo.customer : abo.customer?.id || null,
    stripe_abonnement: abo.id,
    formule: abo.metadata?.formule || (intervalle === 'year' ? 'annuel' : intervalle === 'month' ? 'mensuel' : null),
    statut: abo.status,
    fin_periode: finPeriode(abo),
    resiliation_fin_periode: !!abo.cancel_at_period_end,
    mode: livemode ? 'live' : 'test',
    ...extra,
  };
}

export async function webhook(req: Request, d: Deps): Promise<Response> {
  if (req.method !== 'POST') return json(405, { erreur: 'methode' });
  const secret = d.env('STRIPE_WEBHOOK_SECRET') || '';
  const cle = d.env('STRIPE_SECRET_KEY') || '';
  const brut = await req.text();
  if (!(await signatureValide(brut, req.headers.get('Stripe-Signature'), secret, Math.floor(d.maintenant() / 1000)))) return json(400, { erreur: 'signature' });
  const ev = JSON.parse(brut);
  if (await evenementConnu(d.env, d.fetch, ev.id)) return json(200, { recu: true, doublon: true });
  const o = ev.data?.object || {};
  try {
    if (ev.type === 'checkout.session.completed' && o.mode === 'subscription' && o.client_reference_id) {
      const abo = await stripe(cle, d.fetch, 'GET', `/subscriptions/${o.subscription}`);
      const email = String(o.customer_details?.email || o.customer_email || '').toLowerCase();
      await enregistrerAbonnement(d.env, d.fetch, ligneDepuisAbonnement(abo, o.client_reference_id, email, !!ev.livemode, {
        renonciation_retractation: o.metadata?.renonciation_retractation || null,
      }));
    } else if (['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'].includes(ev.type)) {
      const connu = await lireAbonnementParStripe(d.env, d.fetch, o.id);
      const ref = o.metadata?.compte_ref || connu?.compte_ref;
      if (ref) await enregistrerAbonnement(d.env, d.fetch, ligneDepuisAbonnement(o, ref, connu?.email || String(ref).replace(/^(ps|demo):/, ''), !!ev.livemode));
    }
    await noterEvenement(d.env, d.fetch, ev.id, ev.type);
  } catch {
    return json(500, { erreur: 'traitement' }); // Stripe renverra l'événement
  }
  return json(200, { recu: true });
}

/** Branche une fonction sur Deno.serve (utilisé dans chaque index.ts). */
export function servir(f: (req: Request, d: Deps) => Promise<Response>, env: Env) {
  return (req: Request) => f(req, { env, fetch: (u, i) => fetch(u, i), maintenant: () => Date.now() });
}
