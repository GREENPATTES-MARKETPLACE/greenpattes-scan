// Protéines de plantes hydrolysées : 26/12/2026, méthode 2.37.
// « hydrolysed rice protein » et « protéine de pomme de terre hydrolysée » étaient rangées en protéines animales :
// un chat pouvait gagner « Un ingrédient animal en premier » pour du riz. « Hydrolysat de protéines riz » (Royal Canin,
// sans « de ») était lu comme du riz, avec le rôle « Apporte de l'énergie ».
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const ligne = (x, rang = 2) => analyze({ source: 'opff', name: 'Croquettes', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: `Poulet 30 %, riz, ${x}, pulpe de betterave`, analysis: { protein: 34, fat: 14, moisture: 8 } }, null).composition.lignes[rang];

for (const x of ['hydrolysat de protéines riz', 'hydrolysed rice protein', 'hydrolyzed wheat protein', 'protéine de pomme de terre hydrolysée', 'hydrolysed potato protein', 'hydrolysed pea protein', 'hydrolysat de protéines de soja']) {
  test(`« ${x} » : protéine de plante, pas d'origine animale`, () => {
    const l = ligne(x);
    assert.equal(l.groupe, 'protveg', JSON.stringify(l));
    assert.equal(l.role, 'Apporte des protéines.');
  });
}

for (const x of ['hydrolysat de protéines de volaille', 'hydrolysed chicken liver', 'hydrolysat de foie de porc', 'hydrolysat de saumon', 'digest de volaille']) {
  test(`« ${x} » : reste d'origine animale`, () => assert.equal(ligne(x).groupe, 'animal'));
}

test('Chat : un hydrolysat de riz en premier ne compte pas comme un ingrédient animal', () => {
  const r = analyze({ source: 'opff', name: 'Croquettes', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: 'Hydrolysed rice protein, riz, maïs, graisse de poulet, pulpe de betterave', analysis: { protein: 30, fat: 12, moisture: 8 } }, null);
  assert.doesNotMatch(JSON.stringify(r.criteria), /Un ingrédient animal en premier/);
});

test('Chat : une recette toute végétale avec un hydrolysat de pomme de terre reste signalée « Aucun ingrédient animal »', () => {
  const r = analyze({ source: 'opff', name: 'Croquettes', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: 'Riz, maïs, protéine de pomme de terre hydrolysée, huile de tournesol, pulpe de betterave', analysis: { protein: 30, fat: 12, moisture: 8 } }, null);
  assert.match(JSON.stringify(r.criteria), /Aucun ingrédient animal/);
});
