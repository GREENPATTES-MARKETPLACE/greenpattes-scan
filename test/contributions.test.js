// Ajout d'un produit par un utilisateur (Edge Function contribution-envoi) avec doublures de Storage et de la base.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { envoiContribution, decoderImage, LIMITES } from '../supabase/functions/_shared/contributions.ts';

const ORIGINE = 'https://greenpattes-marketplace.github.io';
const JPEG = `data:image/jpeg;base64,${Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString('base64')}`;
const photos = { face: JPEG, composition: JPEG, codebarre: JPEG };

function monde() {
  const lignes = [];
  const fichiers = {};
  const env = (n) => ({ SUPABASE_URL: 'https://base.test', SUPABASE_SERVICE_ROLE_KEY: 'service' }[n]);
  const fetch = async (url, init = {}) => {
    const u = new URL(url);
    if (u.pathname.startsWith('/storage/v1/object/contributions/')) { fichiers[u.pathname.split('/contributions/')[1]] = init.body; return new Response('{}', { status: 200 }); }
    if (u.pathname === '/rest/v1/contributions') {
      if ((init.method || 'GET') === 'POST') { lignes.push(JSON.parse(init.body)); return new Response(null, { status: 201 }); }
      const ref = u.searchParams.get('compte_ref');
      return new Response(JSON.stringify(lignes.filter((l) => (ref.startsWith('eq.') ? l.compte_ref === ref.slice(3) : l.compte_ref.startsWith('demo:')))), { status: 200 });
    }
    throw new Error(`inattendu ${url}`);
  };
  return { deps: { env, fetch, maintenant: () => Date.now() }, lignes, fichiers };
}
const req = (corps) => new Request('https://f.test/', { method: 'POST', headers: { Origin: ORIGINE, 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
const lire = async (r) => [r.status, await r.json()];
const compte = { email: 'camille@exemple.fr' };

test('images : seuls de vrais fichiers JPEG, PNG ou WEBP sont acceptés', () => {
  assert.ok(decoderImage(JPEG));
  assert.equal(decoderImage('data:image/jpeg;base64,AAAA'), null);
  assert.equal(decoderImage('data:text/html;base64,PGI+'), null);
});

test('envoi : accord des licences obligatoire, code et 3 photos vérifiés', async () => {
  const m = monde();
  assert.deepEqual(await lire(await envoiContribution(req({ verifier: true }), m.deps)), [200, { ouvert: true, limites: LIMITES }]);
  assert.deepEqual(await lire(await envoiContribution(req({ code: '123', photos, accord: true, compte }), m.deps)), [400, { erreur: 'code' }]);
  assert.deepEqual(await lire(await envoiContribution(req({ code: '3000000000017', photos, compte }), m.deps)), [400, { erreur: 'accord' }]);
  assert.deepEqual(await lire(await envoiContribution(req({ code: '3000000000017', photos: { face: JPEG }, accord: true, compte }), m.deps)), [400, { erreur: 'photo', photo: 'composition' }]);
  assert.equal(m.lignes.length, 0);
});

test('envoi réussi : 3 photos stockées, contribution « reçue », limite de 5 par jour', async () => {
  const m = monde();
  const [s, d] = await lire(await envoiContribution(req({ code: '3000000000017', photos, accord: true, compte }), m.deps));
  assert.equal(s, 201);
  assert.equal(d.statut, 'recue');
  assert.deepEqual(Object.keys(m.fichiers).sort(), [`${d.id}/codebarre.jpg`, `${d.id}/composition.jpg`, `${d.id}/face.jpg`]);
  assert.equal(m.lignes[0].compte_ref, 'demo:camille@exemple.fr');
  assert.ok(m.lignes[0].accord_licences);
  for (let i = 1; i < LIMITES.parJour; i += 1) await envoiContribution(req({ code: '3000000000017', photos, accord: true, compte }), m.deps);
  assert.deepEqual(await lire(await envoiContribution(req({ code: '3000000000017', photos, accord: true, compte }), m.deps)), [429, { erreur: 'limite-jour' }]);
  const [, liste] = await lire(await envoiContribution(req({ liste: true, compte }), m.deps));
  assert.equal(liste.contributions.length, LIMITES.parJour);
});
