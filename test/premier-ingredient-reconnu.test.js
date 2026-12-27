// Séance du 27/12, 12 h 49 : fiche Cashida Selection junior (Lidl, Open Pet Food Facts 20231200).
// « Geflügelfleisch » est reconnu comme ingrédient animal, la fiche ne doit plus dire
// « nous ne savons pas évaluer le premier ingrédient pour cet animal ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (ingredientsText, analysis = {}) => ({
  code: '0000000000000', name: 'Selection junior', brand: 'Testmarke', categories: 'Trockenfutter für Katzen, Katzenfutter',
  species: ['chat'], family: 'alimentation', ingredientsText, analysis, source: 'opff',
});

const cashida = 'geflügelfleisch, reis, maiskleberfutter, mais, geflügelfett, Grieben, rübentrockenschnitzel, Fischöl, Geflügelleber, Hefen, eine natürliche quelle für inulin';

test('premier ingrédient animal en allemand : pas de « premier ingrédient » non évalué', () => {
  for (const espece of ['chat', 'chien']) {
    const r = analyze(produit(cashida), { species: espece, name: 'Mina' });
    assert.ok(!(r.missing || []).includes('mainIngredient'), `${espece} : ${r.missingText}`);
  }
});

test('premier ingrédient animal en italien (« Proteina di pollame disidratata ») : idem', () => {
  const r = analyze(produit('Proteina di pollame disidratata, frumento, tacchino, mais'), { species: 'chat', name: 'Mina' });
  assert.ok(!(r.missing || []).includes('mainIngredient'), r.missingText);
});

test('premier ingrédient vraiment inconnu : toujours pas de note pour le chat', () => {
  const r = analyze(produit('zorblax, poulet, riz', { protein: 30, fat: 15, moisture: 8 }), { species: 'chat', name: 'Mina' });
  assert.equal(r.score, null);
});
