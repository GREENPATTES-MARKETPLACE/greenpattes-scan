// Séance du 28/12, 0 h 49 : « plasma de porc » était lu comme de la viande (le mot « porc »), « plasma sanguin »,
// « blood plasma » et « hémoglobine » restaient inconnus. Le règlement (UE) n° 68/2013 (partie C, 9.7.1 « farine de sang »
// et 9.8.1 « produits sanguins », dont le plasma) en fait des produits sanguins, pas de la viande.
// Et une allergie au porc, au poulet ou au bœuf face à « plasma » sans animal nommé donnait « aucune incompatibilité ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (ingredientsText) => ({
  code: '1', name: 'Croquettes chien adulte', categoriesTags: ['en:dry-dog-food'], ingredientsText,
  analysis: { protein: 26, fat: 15, fiber: 3, ash: 7, moisture: 9 },
});
const lire = (t, allergies = []) => analyze(produit(t), { name: 'Rex', species: 'chien', ageMonths: 48, allergies });
const idDe = (t) => lire(`agneau, ${t}`).composition.lignes.find((l) => l.rang === 2)?.id || null;
const types = (r) => (r.compatibility || []).map((c) => c.type);

test('plasma et sang : produits sanguins, pas de la viande', () => {
  for (const t of ['plasma de porc', 'plasma sanguin', 'plasma séché', 'farine de sang', 'sang de porc', 'hémoglobine', 'blood plasma', 'dried plasma', 'blood meal', 'Schweineplasma', 'Blutplasma', 'plasma suíno em pó', 'plasma porcino', 'sangue']) {
    assert.equal(idDe(t), 'sang', t);
  }
  const ligne = lire('agneau, plasma de porc').composition.lignes.find((l) => l.id === 'sang');
  assert.equal(ligne.groupe, 'animal');
});

test('mots proches : pas du sang', () => {
  assert.equal(idDe('sanglier'), 'viande');
  assert.notEqual(idDe('Blutorange'), 'sang');
  assert.notEqual(idDe('sangria'), 'sang');
});

test('plasma sans animal nommé : allergie « à vérifier », jamais « aucune incompatibilité »', () => {
  for (const a of ['porc', 'poulet', 'boeuf']) {
    for (const t of ['agneau 30 %, riz, plasma', 'agneau 30 %, riz, farine de sang', 'agneau 30 %, riz, dried blood']) {
      const r = lire(t, [a]);
      assert.ok(types(r).includes('verif'), `${a} / ${t}`);
      assert.ok(!types(r).includes('ok'), `${a} / ${t}`);
    }
  }
});

test('plasma d\'un animal nommé : alerte pour cet animal, rien à vérifier pour les autres', () => {
  assert.ok(types(lire('agneau 30 %, riz, plasma de porc', ['porc'])).includes('alerte'));
  const r = lire('agneau 30 %, riz, plasma de porc', ['poulet']);
  assert.deepEqual(types(r).filter((t) => t === 'alerte' || t === 'verif'), []);
});
