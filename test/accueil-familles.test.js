// Accueil : les 5 familles s'ouvrent sur leurs critères (repris de rules.js) et sur le classement de l'espèce de l'animal.
import test from 'node:test';
import assert from 'node:assert/strict';
import rules from '../src/scoring/rules.js';
import { categorieFamille } from '../src/data/recherche.js';
import { detailFamille } from '../src/ecrans/accueil.js';

test('categorieFamille : classement de l\'espèce de l\'animal, jamais celui d\'une autre espèce', () => {
  assert.equal(categorieFamille('alimentation', 'lapin').id, 'lapin-alimentation');
  assert.equal(categorieFamille('litieres', 'chat').id, 'chat-litieres');
  assert.equal(categorieFamille('friandises', 'lapin').id, 'lapin-friandises');
  assert.equal(categorieFamille('friandises', 'poisson'), null);
  assert.equal(categorieFamille('litieres', 'chien'), null);
  assert.equal(categorieFamille('soins', 'chat'), null);
  // Sans animal : premier classement de la famille
  assert.equal(categorieFamille('alimentation').id, 'chien-alimentation');
  assert.equal(categorieFamille('jouets'), null);
});

test('detailFamille : critères et poids de rules.js, résumé, liens', () => {
  for (const [k, f] of Object.entries(rules.families)) {
    const html = detailFamille(k, null);
    assert.ok(f.resume, `résumé de ${k}`);
    if (f.sansNote) { assert.ok(!html.includes('pts')); continue; }
    assert.equal(f.criteria.reduce((s, c) => s + c.max, 0), 100, `total de ${k}`);
    for (const c of f.criteria) assert.ok(html.includes(`${c.max}&nbsp;pts`), `${k} ${c.id}`);
    assert.ok(html.includes('#/methode'));
  }
  assert.ok(detailFamille('litieres', { species: 'chat' }).includes('#/classements?c=chat-litieres'));
  assert.ok(detailFamille('litieres', { species: 'chien' }).includes('"#/classements"')); // pas de litière pour chien : tous les rayons
  assert.ok(detailFamille('jouets', null).includes('"#/classements"'));
  assert.equal(detailFamille('inconnue', null), '');
});
