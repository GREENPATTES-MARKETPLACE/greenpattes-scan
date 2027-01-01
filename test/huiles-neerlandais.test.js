// Séance du 30/12, 18 h 49 : listes en néerlandais. « zonnebloemolie » (huile de tournesol) était lue comme une graine,
// « zalmolie » (huile de saumon) comme un poisson, et « koolzaadolie », « visolie », « kippenvet »… restaient inconnus.
// « polydextrose » était lu comme du sucre (le mot « dextrose » est dedans) : on dit maintenant qu'on ne le connaît pas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (ingredientsText, ingredientsLang) => ({
  code: '0000000000001', name: 'Hondenvoer', brand: 'Marque', categories: 'dog food', species: 'chien', family: 'alimentation',
  ingredientsText, ingredientsLang, analysis: { protein: 25, fat: 14, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
});
const ligne = (t, nom, lang = 'nl') => analyze(produit(t, lang), null).composition.lignes.find((l) => l.nom.toLowerCase() === nom.toLowerCase());

test('huiles végétales en néerlandais', () => {
  for (const mot of ['zonnebloemolie', 'koolzaadolie', 'lijnzaadolie', 'olijfolie', 'maïsolie', 'plantaardige olie']) {
    assert.equal(ligne(`kip, rijst, ${mot}`, mot).id, 'huile-vegetale', mot);
  }
  // La graine reste une graine
  assert.equal(ligne('kip, rijst, zonnebloempitten', 'zonnebloempitten').id, 'graines-ol');
});

test('huile de poisson et graisses animales en néerlandais', () => {
  assert.equal(ligne('kip, rijst, zalmolie', 'zalmolie').id, 'huile-poisson');
  assert.equal(ligne('kip, rijst, visolie', 'visolie').id, 'huile-poisson');
  assert.equal(ligne('kip, rijst, kippenvet', 'kippenvet').id, 'graisse-animale');
  assert.equal(ligne('kip, rijst, rundervet', 'rundervet').id, 'graisse-animale');
  assert.equal(ligne('kip, rijst, gevogeltevet', 'gevogeltevet').id, 'graisse-animale');
  // Le saumon lui-même reste un poisson
  assert.equal(ligne('zalm, rijst', 'zalm').id, 'poisson');
});

test('allergie au poulet : « kippenvet » reste signalé', () => {
  const r = analyze(produit('rund, rijst, kippenvet', 'nl'), { name: 'Rex', species: 'chien', ageMonths: 48, allergies: ['poulet'] });
  assert.match(JSON.stringify(r), /Contient du poulet|du poulet/);
});

test('« polydextrose » n\'est pas un sucre, « dextrose » en reste un', () => {
  // 01/01/2027 soir : reconnu comme une fibre (E1200), jamais comme un sucre
  assert.equal(ligne('chicken, rice, polydextrose', 'polydextrose', 'en').groupe, 'fibre');
  assert.equal(ligne('chicken, rice, dextrose', 'dextrose', 'en').id, 'sucre');
});
