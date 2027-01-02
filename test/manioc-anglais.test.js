// Séance du 29/12, 21 h 47 : « cassava » (manioc en anglais) comptait comme un ingrédient inconnu (méthode 2.66-provisoire).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const lignes = (ingredientsText) => analyze({
  code: '0000000000000', name: 'Dry dog food', brand: 'Marque', categories: 'dog food', species: 'chien', family: 'alimentation',
  ingredientsText, ingredientsLang: 'en', analysis: { protein: 24, fat: 12, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
}, null).composition.lignes;

test('cassava : amidon ou fécule, comme manioc', () => {
  const l = lignes('Chicken, cassava root flour, cassava, peas');
  assert.equal(l[1].id, 'amidon');
  assert.equal(l[2].id, 'amidon');
  assert.equal(l[1].reconnu, true);
});

test('la méthode 2.66 a son entrée dans l\'historique', () => {
  assert.ok(changelog.some((c) => c.version === '2.66-provisoire'));
});
