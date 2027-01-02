// Relevé du 02/01/2027 (15 h 49) : 300 produits les plus scannés en France sur Open Pet Food Facts.
// Gammes d'une seule espèce, vérifiées une par une sur la base, reconnues quand la fiche ne dit pas l'espèce.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepare, detectSpecies, analyze } from '../src/scoring/engine.js';
import { changelog } from '../src/scoring/versions.js';
import rules from '../src/scoring/rules.js';

const espece = (name, brand = '', extra = {}) => detectSpecies(prepare({ source: 'opff', name, brand, ...extra }));

test('gammes d\'une seule espèce reconnues par le nom ou la marque', () => {
  assert.equal(espece('Fido croq mix purina'), 'chien');
  assert.equal(espece('Croq Mix', 'Fido'), 'chien');
  assert.equal(espece('Adventuros Nuggets Jabali 6 x 90 g', 'Adventuros, Purina'), 'chien');
  assert.equal(espece('Mark nuggets', 'Dogmio Biscuit'), 'chien');
  assert.equal(espece('Animonda Carny Rind + Lamm'), 'chat');
  assert.equal(espece('CARNY Adult Rind, Pute + Kaninchen', 'Animonda'), 'chat');
  assert.equal(espece('Versele-laga Cuni Sensitive 1,75kg'), 'lapin');
});

test('l\'espèce annoncée par l\'étiquette ou la catégorie passe avant la gamme', () => {
  assert.equal(espece('Fido friandises pour chat'), 'chat');
  assert.equal(espece('Carny', 'Animonda', { categoriesTags: ['en:dog-food'] }), 'chien');
});

test('Canaillou n\'est pas une gamme d\'une seule espèce (la marque fait aussi du chat)', () => {
  assert.ok(!Object.values(rules.gammesEspece).some((noms) => noms.includes('canaillou')));
  assert.equal(espece('Terrine de boeuf', 'Canaillou'), null);
});

test('la gamme ne change aucune note, seulement l\'espèce', () => {
  const p = { source: 'opff', name: 'Croq Mix', brand: 'Fido', family: 'alimentation', ingredientsText: '' };
  const r = analyze(p, null);
  assert.equal(r.species, 'chien');
  assert.equal(r.score, null);
});

test('version 2.84 dans l\'historique, même date que la méthode', () => {
  const v = changelog.find((x) => x.version === rules.version);
  assert.ok(v);
  assert.equal(v.date, rules.date);
  assert.match(v.note, /Aucune note ne change/);
});
