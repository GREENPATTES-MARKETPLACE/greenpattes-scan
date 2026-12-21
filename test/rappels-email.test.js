// E-mails de rappel officiel (Premium), avec des doublures de la base, de Brevo et de la liste publiée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suivi, envoi, courriel } from '../supabase/functions/_shared/rappels.ts';

const RAPPELS = { 3000000000017: { titre: 'Croquettes fictives', marque: 'Marque', motif: 'essai <b>', risques: '', date: '2026-12-20', lien: 'https://rappel.exemple/1' } };
function monde({ brevoOk = true, statut = 'active', env: plus = {} } = {}) {
  const t = { abonnements: [{ compte_ref: 'ps:lea@exemple.fr', statut, mode: 'live' }], rappels_suivi: [], rappels_envoyes: [] };
  const mails = []; const m = { t, mails, brevoOk, rappels: { ...RAPPELS } };
  const E = { STRIPE_SECRET_KEY: 'sk_live_x', SUPABASE_URL: 'https://base.test', SUPABASE_SERVICE_ROLE_KEY: 's', GPSCAN_API_URL: 'https://boutique.test/api', BREVO_CLE: 'b', APP_URL: 'https://app.test/', ...plus };
  const rep = (s, d) => new Response(d === null ? null : JSON.stringify(d), { status: s });
  m.deps = { env: (n) => E[n], maintenant: () => 1798000000000, fetch: async (url, init = {}) => {
    const u = new URL(url);
    if (u.host === 'boutique.test') return rep(200, { client: { email: 'Lea@Exemple.fr' } });
    if (u.host === 'app.test') return rep(200, { rappels: m.rappels });
    if (u.host === 'api.brevo.com') { if (m.brevoOk) mails.push(JSON.parse(init.body)); return rep(m.brevoOk ? 201 : 500, {}); }
    const nom = u.pathname.split('/').pop();
    const ok = (l) => [...u.searchParams].every(([k, v]) => !v.startsWith('eq.') || `eq.${l[k]}` === v);
    if (init.method === 'POST') {
      const l = JSON.parse(init.body);
      if (nom === 'rappels_envoyes' && t[nom].some((x) => x.compte_ref === l.compte_ref && x.code === l.code && x.lien === l.lien)) return rep(409, {});
      if (nom === 'rappels_suivi') t[nom] = t[nom].filter((x) => x.compte_ref !== l.compte_ref);
      t[nom].push(l); return rep(201, null);
    }
    if (init.method === 'DELETE') { t[nom] = t[nom].filter((l) => !ok(l)); return rep(200, null); }
    return rep(200, t[nom].filter(ok));
  } };
  return m;
}
const req = (c) => new Request('https://f.test/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(c) });
const compte = { jeton: 'bon' };
const produits = [{ code: '3000000000017', nom: 'Mes croquettes' }, { code: '3000000000024', nom: 'Autre' }, { code: 'gp12', nom: 'sans code-barres' }];

test('abonné : liste enregistrée, un seul e-mail par rappel, un nouveau rappel est envoyé', async () => {
  const m = monde();
  assert.equal((await suivi(req({ compte, produits }), m.deps)).status, 200);
  assert.deepEqual(m.t.rappels_suivi[0].produits.map((p) => p.code), ['3000000000017', '3000000000024']);
  await envoi(req({}), m.deps); await envoi(req({}), m.deps);
  assert.equal(m.mails.length, 1);
  assert.equal(m.mails[0].to[0].email, 'lea@exemple.fr');
  assert.match(m.mails[0].subject, /Rappel officiel : Mes croquettes/);
  m.rappels['3000000000017'] = { ...RAPPELS['3000000000017'], lien: 'https://rappel.exemple/2' };
  await envoi(req({}), m.deps);
  assert.equal(m.mails.length, 2);
});

test('pas abonné : rien n’est gardé ni envoyé ; abonnement terminé : plus d’e-mail', async () => {
  const m = monde({ statut: 'canceled' });
  assert.equal((await suivi(req({ compte, produits }), m.deps)).status, 403);
  assert.equal(m.t.rappels_suivi.length, 0);
  m.t.rappels_suivi.push({ compte_ref: 'ps:lea@exemple.fr', email: 'lea@exemple.fr', produits });
  await envoi(req({}), m.deps);
  assert.equal(m.mails.length, 0);
});

test('échec de Brevo : l’envoi est refait la fois suivante ; sans clé Brevo, rien', async () => {
  const m = monde({ brevoOk: false });
  await suivi(req({ compte, produits }), m.deps);
  await envoi(req({}), m.deps);
  assert.equal(m.t.rappels_envoyes.length, 0);
  m.brevoOk = true; await envoi(req({}), m.deps);
  assert.equal(m.mails.length, 1);
  const s = monde({ env: { BREVO_CLE: '' } });
  assert.deepEqual(await (await envoi(req({}), s.deps)).json(), { ok: false, raison: 'brevo' });
});

test('arrêt : la liste est effacée du serveur', async () => {
  const m = monde();
  await suivi(req({ compte, produits }), m.deps);
  assert.equal((await suivi(req({ compte, actif: false }), m.deps)).status, 200);
  assert.equal(m.t.rappels_suivi.length, 0);
});

test('compte de démonstration : jamais d’e-mail à une adresse non vérifiée', async () => {
  const m = monde({ env: { STRIPE_SECRET_KEY: 'sk_test_x', GPSCAN_API_URL: undefined } });
  m.t.abonnements.push({ compte_ref: 'demo:x@exemple.fr', statut: 'active', mode: 'test' });
  await suivi(req({ compte: { email: 'x@exemple.fr' }, produits }), m.deps);
  assert.equal(m.t.rappels_suivi.length, 1);
  await envoi(req({}), m.deps);
  assert.equal(m.mails.length, 0);
});

test('texte de l’e-mail : échappé, sans point-virgule, avec l’arrêt et la source', () => {
  const { htmlContent } = courriel([{ produit: { code: '1', nom: '<script>' }, rappel: RAPPELS['3000000000017'] }], 'https://app.test/');
  assert.doesNotMatch(htmlContent, /<script>|essai <b>/);
  const texte = htmlContent.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, '');
  assert.doesNotMatch(texte, /;/);
  assert.match(texte, /arrêter dans l'appli/); assert.match(texte, /RappelConso/);
});
