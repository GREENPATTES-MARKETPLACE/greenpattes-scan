// Séance du 28/12, 18 h 49 : « fortykningsmiddel (…) » affiché comme de la cellulose, mention « L'étiquette ne dit pas
// lesquels » alors que l'étiquette les nomme (« geleringsmiddel (guargummi) »), nom inconnu après un rôle qui disparaissait
// (« épaississant (konjac) »), trait d'union détaché par la lecture de la photo (« solsikke - (4 %) »).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const base = { code: '1', name: 'Pâtée chien adulte', categoriesTags: ['en:wet-dog-food'], analysis: { protein: 8, fat: 5, fiber: 0.5, ash: 2, moisture: 80 } };
const lire = (t) => analyze({ ...base, ingredientsText: t }, { name: 'Rex', species: 'chien', ageMonths: 48, allergies: [] }).composition;

test('rôle suivi de noms : la mention « ne dit pas lesquels » est retirée', () => {
  for (const t of ['vann, kylling (30%), geleringsmiddel (guargummi)', 'poulet, eau, gelling agents (carrageenan)', 'Fleisch, Verdickungsmittel (Johannisbrotkernmehl)']) {
    const c = lire(t);
    assert.ok(!c.additifs.some((a) => a.anonyme), t);
    assert.ok(c.additifs.length >= 1, t);
  }
  assert.ok(lire('viande, épaississants').additifs.some((a) => a.id === 'epaississants'));
});

test('rôle suivi d\'un nom inconnu : la ligne reste, inconnue, et n\'est pas lue comme un de ses noms', () => {
  const c = lire('vann, fortykningsmiddel (methylcellulose, karragenan, konjacgum, cellulose)');
  const l = c.lignes.find((x) => x.nom === 'fortykningsmiddel');
  assert.ok(l && !l.reconnu);
  assert.ok(c.additifs.some((a) => a.id === 'carraghenane'));
  for (const t of ['viande, épaississant (konjac)', 'viande, conservateur (xyzine)']) assert.equal(lire(t).lignes.filter((x) => !x.reconnu).length, 1, t);
});

test('trait d\'union détaché : retiré du nom', () => {
  const c = lire('vann, solsikke - (4 %), erte - og potetprotein, Poulet - 30%');
  assert.deepEqual(c.lignes.map((l) => l.nom), ['vann', 'solsikke', 'erte- og potetprotein', 'Poulet']);
  assert.equal(c.lignes[1].percent, 4);
});

test('produits laitiers et phosphates de sodium lus en norvégien', () => {
  const c = lire('kyllingkjøtt (28%), natriumtripolyfosfat, melkebiprodukter');
  assert.deepEqual(c.lignes.map((l) => l.id), ['viande', 'phosphates-sodium', 'cat-lait']);
});
