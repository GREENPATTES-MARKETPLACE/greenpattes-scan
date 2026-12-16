import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifierTexte } from '../scripts/lint-textes.mjs';

test('lint:textes détecte les mots interdits et laisse passer les formulations autorisées', () => {
  assert.equal(verifierTexte('Un produit écologique').length > 0, true);
  assert.equal(verifierTexte('Additif cancérigène').length > 0, true);
  assert.equal(verifierTexte('Ce produit est dangereux').length > 0, true);
  assert.equal(verifierTexte('Validé par notre comité vétérinaire').length > 0, true);
  assert.equal(verifierTexte('Impact planète : B').length > 0, true);
  assert.equal(verifierTexte('Croquettes au poisson').length, 0, '« poisson » n\'est pas « poison »');
  assert.equal(verifierTexte('Emballage déclaré recyclable, Fabriqué en France, Label AB').length, 0);
  assert.equal(verifierTexte('Additif classé à surveiller selon EFSA').length, 0);
  assert.equal(verifierTexte('ASPCA Animal Poison Control Center').length, 0);
});
