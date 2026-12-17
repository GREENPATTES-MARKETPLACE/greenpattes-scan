// Validation des contributions par Chloé, publication, lecture IA et e-mail Brevo (doublures).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validation, produitPublie, ficheDepuis } from '../supabase/functions/_shared/validation.ts';
import { analyze } from '../src/scoring/engine.js';

const ORIGINE = 'https://greenpattes-marketplace.github.io';
function monde({ ia = false, brevo = true } = {}) {
  const contributions = [{ id: 'c1', code: '3000000000017', compte_ref: 'demo:lea@exemple.fr', email: 'lea@exemple.fr', statut: 'recue', photos: { face: 'c1/face.jpg', composition: 'c1/composition.jpg', codebarre: 'c1/codebarre.jpg' }, lecture_ia: null }];
  const publies = {};
  const supprimes = [];
  const emails = [];
  const env = (n) => ({ SUPABASE_URL: 'https://base.test', SUPABASE_SERVICE_ROLE_KEY: 'service', VALIDATION_CLE: 'cle-de-chloe-tres-longue', BREVO_CLE: brevo ? 'brevo' : undefined, IA_CLE: ia ? 'ia' : undefined }[n]);
  const rep = (s, d) => new Response(d === null ? null : JSON.stringify(d), { status: s, headers: { 'Content-Type': 'application/json' } });
  const fetch = async (url, init = {}) => {
    const u = new URL(url);
    const m = init.method || 'GET';
    if (u.host === 'api.brevo.com') { emails.push(JSON.parse(init.body)); return rep(201, {}); }
    if (u.host === 'api.anthropic.com') return rep(200, { content: [{ type: 'text', text: '{"name":"Croquettes test","brand":"Marque","species":"chien","family":"alimentation","ingredientsText":"Poulet 30 %, riz","protein":26,"fat":15}' }] });
    if (u.pathname.startsWith('/storage/v1/object/sign/')) return rep(200, { signedURL: `/object/sign/x?token=t` });
    if (u.pathname === '/storage/v1/object/contributions' && m === 'DELETE') { supprimes.push(...JSON.parse(init.body).prefixes); return rep(200, []); }
    if (u.pathname.startsWith('/storage/v1/object/contributions/')) return new Response(new Uint8Array([0xff, 0xd8, 1]), { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
    if (u.pathname === '/rest/v1/contributions') {
      if (m === 'PATCH') { const id = u.searchParams.get('id').slice(3); Object.assign(contributions.find((x) => x.id === id), JSON.parse(init.body)); return rep(204, null); }
      const id = u.searchParams.get('id');
      return rep(200, id ? contributions.filter((x) => `eq.${x.id}` === id) : contributions.filter((x) => ['recue', 'analysee'].includes(x.statut)));
    }
    if (u.pathname === '/rest/v1/produits_publies') {
      if (m === 'POST') { const l = JSON.parse(init.body); publies[l.code] = l; return rep(201, null); }
      const code = u.searchParams.get('code').slice(3);
      return rep(200, publies[code] ? [publies[code]] : []);
    }
    throw new Error(`inattendu ${url}`);
  };
  return { deps: { env, fetch, maintenant: () => Date.now() }, contributions, publies, supprimes, emails };
}
const req = (corps) => new Request('https://f.test/', { method: 'POST', headers: { Origin: ORIGINE, 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
const lire = async (r) => [r.status, await r.json()];
const CLE = 'cle-de-chloe-tres-longue';
const donnees = { name: 'Croquettes test', brand: 'Marque', species: 'chien', family: 'alimentation', ingredientsText: 'Agneau déshydraté 30 %, riz, pois', protein: '26', fat: '15', fiber: '3', ash: '7', moisture: '9' };

test('accès réservé à la clé de validation', async () => {
  const m = monde();
  assert.deepEqual(await lire(await validation(req({ action: 'liste', cle: 'mauvaise' }), m.deps)), [403, { erreur: 'cle' }]);
  assert.deepEqual(await lire(await validation(req({ action: 'liste' }), m.deps)), [403, { erreur: 'cle' }]);
});

test('liste : photos signées, lecture IA quand la clé existe (signalée comme telle)', async () => {
  const sans = monde();
  const [, d] = await lire(await validation(req({ action: 'liste', cle: CLE }), sans.deps));
  assert.equal(d.contributions.length, 1);
  assert.ok(d.contributions[0].urls.face.includes('token='));
  assert.equal(d.contributions[0].lecture_ia, null);
  assert.equal(d.ia, false);
  const avec = monde({ ia: true });
  const [, d2] = await lire(await validation(req({ action: 'liste', cle: CLE }), avec.deps));
  assert.equal(d2.contributions[0].statut, 'analysee');
  assert.equal(d2.contributions[0].lecture_ia.name, 'Croquettes test');
});

test('publier : fiche au format du moteur, notée avec les mêmes règles, photos non retenues supprimées, e-mail envoyé', async () => {
  const m = monde();
  assert.deepEqual(await lire(await validation(req({ action: 'publier', id: 'c1', cle: CLE, donnees: { ...donnees, species: 'licorne' } }), m.deps)), [400, { erreur: 'espece' }]);
  const [s, d] = await lire(await validation(req({ action: 'publier', id: 'c1', cle: CLE, donnees }), m.deps));
  assert.equal(s, 200);
  assert.equal(d.email, true);
  assert.equal(m.contributions[0].statut, 'publiee');
  assert.deepEqual(m.supprimes.sort(), ['c1/codebarre.jpg', 'c1/composition.jpg']);
  assert.match(m.emails[0].subject, /publié/);
  assert.equal(m.emails[0].to[0].email, 'lea@exemple.fr');
  const [s2, d2] = await lire(await produitPublie(req({ code: '3000000000017' }), m.deps));
  assert.equal(s2, 200);
  const r = analyze(d2.produit, null);
  assert.equal(r.status, 'scored');
  assert.equal(r.species, 'chien');
  assert.deepEqual(await lire(await produitPublie(req({ code: '3000000000024' }), m.deps)), [404, { erreur: 'inconnu' }]);
});

test('refuser : photos supprimées, raison envoyée par e-mail ; sans clé Brevo, pas d\'e-mail', async () => {
  const m = monde({ brevo: false });
  const [, d] = await lire(await validation(req({ action: 'refuser', id: 'c1', cle: CLE, raison: 'Photo de la composition illisible' }), m.deps));
  assert.equal(d.email, false);
  assert.equal(m.contributions[0].statut, 'refusee');
  assert.equal(m.supprimes.length, 3);
  const m2 = monde();
  await validation(req({ action: 'refuser', id: 'c1', cle: CLE, raison: 'Photo floue' }), m2.deps);
  assert.match(m2.emails[0].htmlContent, /Photo floue/);
});

test('ficheDepuis : valeurs nettoyées (balises retirées, pourcentages bornés)', () => {
  const f = ficheDepuis('3000000000017', { ...donnees, name: '<b>Nom</b>', protein: '250' });
  assert.equal(f.name, 'bNom/b');
  assert.equal(f.analysis.protein, undefined);
});
