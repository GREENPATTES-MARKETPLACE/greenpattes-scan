// Séance du 29/12, 12 h 49 : « kidney », « spleen », « bone » (aliment cru britannique), « Nieren », « Milz », « riñones », « bazo »
// étaient comptés comme des ingrédients inconnus (note limitée). Ce sont des abats ou des os, comme « rein », « rate », « os » en français.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

const lire = (ingredientsText) => analyze({
  code: '0000000000000', name: 'Aliment cru chien', brand: 'Marque', categories: 'dog food', species: 'chien', family: 'alimentation',
  ingredientsText, analysis: { protein: 19, fat: 14, fibre: 1, ash: 3, moisture: 65 }, source: 'opff',
}, { species: 'chien', name: 'Rex' });
const ids = (t) => lire(t).composition.lignes.map((l) => l.id);

test('rein, rate et os dans d\'autres langues : abats ou os', () => {
  assert.deepEqual(ids('beef, bone, heart, liver, kidney, spleen'), ['viande', 'peau-os', 'abats', 'abats', 'abats', 'abats']);
  assert.deepEqual(ids('Rind, Herz, Nieren, Milz'), ['viande', 'abats', 'abats', 'abats']);
  assert.deepEqual(ids('pollo, riñones, bazo'), ['viande', 'abats', 'abats']);
});

test('bone broth reste un bouillon, bone meal et bone marrow ne sont pas devinés', () => {
  assert.equal(ids('chicken, bone broth, rice')[1], 'bouillon');
  assert.equal(lire('chicken, bone meal').composition.lignes[1].reconnu, false);
  assert.equal(lire('beef, bone marrow').composition.lignes[1].reconnu, false);
});

test('la méthode est passée en 2.63 avec son entrée dans l\'historique', () => {
  assert.equal(rules.version, '2.63-provisoire');
  assert.ok(rules.changelog.some((c) => c.version === '2.63-provisoire'));
});

test('nom inconnu suivi d\'une parenthèse : le premier élément de la parenthèse d\'abord', () => {
  // Avant : « Kidney », cité en dernier, faisait lire toute la ligne comme des abats
  assert.equal(ids('British & Irish Farmed (Beef 23%, Chicken 16%, Lamb 11%, Kidney 5%), Salmon Oil, Minerals')[0], 'viande');
  // « Duck with Ground Bone » reste de la viande, « organic beef bones » est un os
  assert.equal(ids('Duck with Ground Bone, carrots')[0], 'viande');
  assert.equal(ids('beef, organic beef bones')[1], 'peau-os');
});
