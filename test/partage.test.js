import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lienProduit, textePartage, memoriserDestination, prendreDestination, partager, URL_PUBLIQUE } from '../src/app/partage.js';
import { levelFor } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { verifierTexte } from '../scripts/lint-textes.mjs';

test('lien public de la fiche', () => {
  assert.equal(lienProduit('3017620422003'), `${URL_PUBLIQUE}#/produit/3017620422003`);
  assert.equal(lienProduit('gp42'), `${URL_PUBLIQUE}#/produit/gp42`);
  assert.match(URL_PUBLIQUE, /^https:\/\//);
});

test('texte partagé : faits, version de la méthode et mention vétérinaire', () => {
  const r = { score: 83, level: { label: 'Excellent' } };
  const t = textePartage({ nom: 'Émincé en gelée', marque: 'Royal Canin' }, r, rules.version);
  assert.equal(t, `Émincé en gelée · Royal Canin : score Santé 83/100 (Excellent) selon la méthode GREENPATTES Scan, version ${rules.version}. Ne remplace pas l'avis d'un vétérinaire.`);
  assert.match(textePartage({ nom: 'Comprimés' }, { status: 'medicine' }, '1'), /médicament vétérinaire, non noté/);
  assert.match(textePartage({ nom: '' }, { status: 'insufficient', score: null }, '1'), /^Produit : fiche en cours d'analyse/);
});

test('texte partagé : aucun mot interdit, même pour une note basse', () => {
  const niveaux = [0, 10, 24, 40, 60, 90].map((score) => ({ score, level: levelFor(score) }));
  for (const x of [...niveaux, { status: 'medicine' }, { status: 'insufficient' }]) {
    const t = textePartage({ nom: 'Produit', marque: 'Marque' }, x, rules.version);
    assert.deepEqual(verifierTexte(t), [], t);
  }
});

test('fiche partagée retrouvée après la connexion, une seule fois et pendant 24 h', () => {
  memoriserDestination('#/produit/3017620422003', 1000);
  assert.equal(prendreDestination(2000), '#/produit/3017620422003');
  assert.equal(prendreDestination(3000), null);
  memoriserDestination('#/produit/gp12', 0);
  assert.equal(prendreDestination(25 * 3600 * 1000), null, 'trop ancienne');
});

test('seules les fiches produit sont retenues (pas d\'autre page ni d\'adresse extérieure)', () => {
  for (const h of ['#/compte', '#/premium', '#/produit/abc', 'https://exemple.com', '#/produit/123//x']) {
    memoriserDestination(h, 1);
    assert.equal(prendreDestination(2), null, h);
  }
});

test('partage : feuille du téléphone, annulation, copie de secours, échec', async () => {
  const d = { titre: 'T', texte: 'Texte', url: 'https://x/#/produit/1' };
  let recu;
  assert.equal(await partager(d, { share: async (o) => { recu = o; } }), 'partage');
  assert.deepEqual(recu, { title: 'T', text: 'Texte', url: 'https://x/#/produit/1' });
  const abandon = Object.assign(new Error('a'), { name: 'AbortError' });
  assert.equal(await partager(d, { share: async () => { throw abandon; } }), 'annule');
  let copie;
  assert.equal(await partager(d, { clipboard: { writeText: async (t) => { copie = t; } } }), 'copie');
  assert.equal(copie, 'Texte https://x/#/produit/1');
  assert.equal(await partager(d, { share: async () => { throw new Error('NotAllowed'); }, clipboard: { writeText: async (t) => { copie = t; } } }), 'copie', 'partage refusé : copie');
  assert.equal(await partager(d, {}), 'echec');
});
