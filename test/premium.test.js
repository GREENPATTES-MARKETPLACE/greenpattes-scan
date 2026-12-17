// Fonctions Premium (Edge Functions Supabase) testées avec des doublures de Stripe, de la base et du module.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paiement, statut, portail, webhook } from '../supabase/functions/_shared/premium.ts';
import { encoder, signatureValide, hmacSha256 } from '../supabase/functions/_shared/stripe.ts';

const ORIGINE = 'https://greenpattes-marketplace.github.io';
const SECRET_WH = 'whsec_test_doublure';

/** Doublure : Stripe + API REST Supabase + module PrestaShop, en mémoire. */
function monde({ cle = 'sk_test_doublure', module = null } = {}) {
  const tables = { abonnements: [], evenements_stripe: [] };
  const appels = [];
  const abonnementsStripe = {};
  const env = (n) => ({ STRIPE_SECRET_KEY: cle, STRIPE_WEBHOOK_SECRET: SECRET_WH, SUPABASE_URL: 'https://base.test', SUPABASE_SERVICE_ROLE_KEY: 'service', GPSCAN_API_URL: module || undefined }[n]);
  const fetch = async (url, init = {}) => {
    const u = new URL(url);
    appels.push({ url, init });
    const rep = (s, d) => new Response(d === null ? null : JSON.stringify(d), { status: s });
    if (u.host === 'api.stripe.com') {
      assert.equal(init.headers.Authorization, `Bearer ${cle}`);
      if (u.pathname === '/v1/checkout/sessions') return rep(200, { id: 'cs_1', url: 'https://checkout.stripe.com/c/pay/cs_1' });
      if (u.pathname === '/v1/billing_portal/sessions') return rep(200, { url: 'https://billing.stripe.com/p/session/1' });
      const m = u.pathname.match(/^\/v1\/subscriptions\/(.+)$/);
      if (m) return rep(200, abonnementsStripe[m[1]]);
      return rep(404, { error: { message: 'inconnu' } });
    }
    if (u.host === 'base.test') {
      const table = u.pathname.split('/').pop();
      if ((init.method || 'GET') === 'GET') {
        const [col, val] = [...u.searchParams].find(([k]) => k !== 'select');
        return rep(200, tables[table].filter((l) => `eq.${l[col]}` === val));
      }
      const ligne = JSON.parse(init.body);
      if (table === 'evenements_stripe') {
        if (tables.evenements_stripe.some((e) => e.id === ligne.id)) return rep(409, {});
        tables.evenements_stripe.push(ligne); return rep(201, null);
      }
      const i = tables.abonnements.findIndex((l) => l.compte_ref === ligne.compte_ref);
      if (i >= 0) tables.abonnements[i] = { ...tables.abonnements[i], ...ligne }; else tables.abonnements.push(ligne);
      return rep(201, null);
    }
    if (u.host === 'boutique.test') {
      return init.headers.Authorization === 'Bearer bon-jeton' ? rep(200, { client: { prenom: 'Léa', email: 'Lea@Exemple.fr' } }) : rep(401, { erreur: 'session' });
    }
    throw new Error(`appel inattendu ${url}`);
  };
  return { deps: { env, fetch, maintenant: () => 1798000000000 }, tables, appels, abonnementsStripe };
}

const requete = (corps, { origine = ORIGINE, methode = 'POST' } = {}) => new Request('https://f.test/', { method: methode, headers: { Origin: origine, 'Content-Type': 'application/json' }, body: methode === 'POST' ? JSON.stringify(corps) : undefined });
const lire = async (r) => [r.status, await r.json()];
const demo = { email: 'camille@exemple.fr' };

test('encodage des paramètres Stripe', () => {
  assert.equal(decodeURIComponent(encoder({ a: 1, b: { c: 'x y' }, l: [{ q: 1 }] })), 'a=1&b[c]=x y&l[0][q]=1');
});

test('paiement : CGV et renonciation obligatoires, formule vérifiée', async () => {
  const m = monde();
  assert.deepEqual(await lire(await paiement(requete({ formule: 'mensuel', compte: demo, renonciation: true }), m.deps)), [400, { erreur: 'cgv' }]);
  assert.deepEqual(await lire(await paiement(requete({ formule: 'mensuel', compte: demo, cgv: true }), m.deps)), [400, { erreur: 'renonciation' }]);
  assert.deepEqual(await lire(await paiement(requete({ formule: 'gratuit', compte: demo, cgv: true, renonciation: true }), m.deps)), [400, { erreur: 'formule' }]);
});

test('paiement : session Stripe Checkout en abonnement, prix TTC, compte rattaché', async () => {
  const m = monde();
  const r = await paiement(requete({ formule: 'annuel', compte: demo, cgv: true, renonciation: true }), m.deps);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGINE);
  assert.deepEqual(await r.json(), { url: 'https://checkout.stripe.com/c/pay/cs_1', mode: 'test' });
  const corps = decodeURIComponent(m.appels.find((a) => a.url.includes('checkout')).init.body);
  for (const attendu of ['mode=subscription', 'line_items[0][price_data][unit_amount]=1499', 'line_items[0][price_data][recurring][interval]=year', 'line_items[0][price_data][tax_behavior]=inclusive', 'client_reference_id=demo:camille@exemple.fr', 'subscription_data[metadata][compte_ref]=demo:camille@exemple.fr', 'locale=fr']) assert.ok(corps.includes(attendu), attendu);
  const mensuel = await paiement(requete({ formule: 'mensuel', compte: demo, cgv: true, renonciation: true }), m.deps);
  assert.equal(mensuel.status, 200);
  assert.ok(decodeURIComponent(m.appels.filter((a) => a.url.includes('checkout')).pop().init.body).includes('unit_amount]=199'));
});

test('compte de démonstration refusé avec une clé Stripe réelle ; vrai compte vérifié auprès du module', async () => {
  const reel = monde({ cle: 'sk_live_doublure' });
  assert.deepEqual(await lire(await paiement(requete({ formule: 'mensuel', compte: demo, cgv: true, renonciation: true }), reel.deps)), [403, { erreur: 'demo-impossible' }]);
  const m = monde({ module: 'https://boutique.test/index.php?fc=module&module=greenpattesscan&controller=api' });
  assert.deepEqual(await lire(await statut(requete({ compte: { jeton: 'mauvais' } }), m.deps)), [401, { erreur: 'session' }]);
  assert.deepEqual(await lire(await statut(requete({ compte: { jeton: 'demo.x', email: 'x@y.fr' } }), m.deps)), [401, { erreur: 'session' }]);
  const [s, d] = await lire(await statut(requete({ compte: { jeton: 'bon-jeton' } }), m.deps));
  assert.equal(s, 200);
  assert.equal(d.premium, false);
});

test('origine inconnue refusée, OPTIONS accepté', async () => {
  const m = monde();
  assert.equal((await paiement(requete({}, { origine: 'https://pirate.test' }), m.deps)).status, 403);
  assert.equal((await paiement(new Request('https://f.test/', { method: 'OPTIONS', headers: { Origin: ORIGINE } }), m.deps)).status, 204);
});

async function evenement(m, ev) {
  const corps = JSON.stringify(ev);
  const t = Math.floor(m.deps.maintenant() / 1000);
  const sig = `t=${t},v1=${await hmacSha256(SECRET_WH, `${t}.${corps}`)}`;
  return webhook(new Request('https://f.test/', { method: 'POST', headers: { 'Stripe-Signature': sig }, body: corps }), m.deps);
}

test('signature du webhook : valide, falsifiée, trop ancienne', async () => {
  const t = 1798000000;
  const sig = `t=${t},v1=${await hmacSha256(SECRET_WH, `${t}.{}`)}`;
  assert.equal(await signatureValide('{}', sig, SECRET_WH, t), true);
  assert.equal(await signatureValide('{"a":1}', sig, SECRET_WH, t), false);
  assert.equal(await signatureValide('{}', sig, 'whsec_autre', t), false);
  assert.equal(await signatureValide('{}', sig, SECRET_WH, t + 301), false);
  const m = monde();
  const r = await webhook(new Request('https://f.test/', { method: 'POST', headers: { 'Stripe-Signature': 't=1,v1=00' }, body: '{}' }), m.deps);
  assert.equal(r.status, 400);
  assert.equal(m.tables.abonnements.length, 0);
});

test('webhook : abonnement payé → Premium ; résiliation → fin de période puis fin du Premium', async () => {
  const m = monde();
  const fin = 1800000000;
  m.abonnementsStripe.sub_1 = { id: 'sub_1', customer: 'cus_1', status: 'active', cancel_at_period_end: false, metadata: { compte_ref: 'demo:camille@exemple.fr', formule: 'annuel' }, items: { data: [{ current_period_end: fin, price: { recurring: { interval: 'year' } } }] } };
  const ok = await evenement(m, { id: 'evt_1', type: 'checkout.session.completed', livemode: false, data: { object: { mode: 'subscription', client_reference_id: 'demo:camille@exemple.fr', subscription: 'sub_1', customer_details: { email: 'camille@exemple.fr' }, metadata: { renonciation_retractation: '2026-12-17T10:00:00.000Z' } } } });
  assert.equal(ok.status, 200);
  let [, d] = await lire(await statut(requete({ compte: demo }), m.deps));
  assert.equal(d.premium, true);
  assert.equal(d.formule, 'annuel');
  assert.equal(d.finPeriode, new Date(fin * 1000).toISOString());
  assert.equal(m.tables.abonnements[0].renonciation_retractation, '2026-12-17T10:00:00.000Z');
  // même événement renvoyé : ignoré
  assert.deepEqual(await (await evenement(m, { id: 'evt_1', type: 'checkout.session.completed', data: { object: {} } })).json(), { recu: true, doublon: true });
  // résiliation demandée dans le portail : Premium jusqu'à la fin de la période
  await evenement(m, { id: 'evt_2', type: 'customer.subscription.updated', livemode: false, data: { object: { ...m.abonnementsStripe.sub_1, cancel_at_period_end: true } } });
  [, d] = await lire(await statut(requete({ compte: demo }), m.deps));
  assert.equal(d.premium, true);
  assert.equal(d.resiliationFinPeriode, true);
  await evenement(m, { id: 'evt_3', type: 'customer.subscription.deleted', livemode: false, data: { object: { ...m.abonnementsStripe.sub_1, status: 'canceled' } } });
  [, d] = await lire(await statut(requete({ compte: demo }), m.deps));
  assert.equal(d.premium, false);
  // portail client disponible pour un compte qui a un client Stripe
  assert.deepEqual(await lire(await portail(requete({ compte: demo }), m.deps)), [200, { url: 'https://billing.stripe.com/p/session/1' }]);
});

test('déjà Premium : pas de second abonnement ; sans clé Stripe : paiement indisponible', async () => {
  const m = monde();
  m.tables.abonnements.push({ compte_ref: 'demo:camille@exemple.fr', email: 'camille@exemple.fr', statut: 'active', mode: 'test', stripe_client: 'cus_1', stripe_abonnement: 'sub_9' });
  assert.deepEqual(await lire(await paiement(requete({ formule: 'mensuel', compte: demo, cgv: true, renonciation: true }), m.deps)), [409, { erreur: 'deja-premium' }]);
  const sans = monde({ cle: '' });
  assert.deepEqual(await lire(await paiement(requete({ formule: 'mensuel', compte: demo, cgv: true, renonciation: true }), sans.deps)), [503, { erreur: 'paiement-indisponible' }]);
  assert.deepEqual(await lire(await statut(requete({ compte: demo }), sans.deps)), [200, { premium: false, disponible: false }]);
  assert.deepEqual(await lire(await portail(requete({ compte: demo }), m.deps)), [200, { url: 'https://billing.stripe.com/p/session/1' }]);
  // « Résilier votre contrat » : portail ouvert directement sur la résiliation de l'abonnement
  await portail(requete({ compte: demo, action: 'resilier' }), m.deps);
  const corps = decodeURIComponent(m.appels.filter((a) => a.url.includes('billing_portal')).pop().init.body);
  assert.ok(corps.includes('flow_data[type]=subscription_cancel'));
  assert.ok(corps.includes('flow_data[subscription_cancel][subscription]=sub_9'));
});
