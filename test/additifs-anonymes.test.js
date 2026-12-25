// Substances ajoutées citées seulement par leur famille (« Additifs : colorant, conservateur ») : 25/12/2026, méthode 2.31.
// Cas relevé sur une vraie fiche d'Open Pet Food Facts (baguettes pour rongeurs) : « Rien à signaler parmi celles qui sont nommées »
// s'affichait en vert alors qu'aucune n'était nommée, et le critère comptait 20 points sur 20.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const rex = { name: 'Rex', species: 'chien', ageMonths: 48, allergies: [] };
const friandise = (ingredientsText) => analyze({ code: '1', name: 'Biscuits pour chien', brand: 'X', categoriesTags: ['en:dog-treats'], ingredientsText }, rex);
const critere = (r) => r.criteria.find((c) => c.id === 'additifs');
const texte = (r) => JSON.stringify([r.strengths, r.weaknesses, r.criteria]);

test('Seulement des familles d\'additifs : pas de qualité, critère non compté', () => {
  const r = friandise('Farine de blé 60 %, viande de poulet 20 %, huile de tournesol, sucre. Additifs : colorant, conservateur.');
  assert.equal(r.status, 'scored');
  assert.equal(critere(r).evalue, false);
  assert.doesNotMatch(JSON.stringify(r.strengths), /Rien à signaler/);
  assert.match(texte(r), /cite seulement des familles \(conservateurs, colorants\)/);
  assert.ok(r.score <= 74, String(r.score));
});

test('Au moins un additif nommé : le critère reste compté', () => {
  const r = friandise('Farine de blé 60 %, viande de poulet 20 %, huile de tournesol. Additifs : colorant, vitamine E.');
  assert.equal(critere(r).evalue, true);
  assert.match(JSON.stringify(r.strengths), /Rien à signaler parmi celles qui sont nommées/);
});

test('Additif donné par son code : inchangé', () => {
  const r = friandise('Farine de blé 60 %, viande de poulet 20 %, huile de tournesol. Additifs : conservateur : sorbate de potassium (E202).');
  assert.equal(critere(r).evalue, true);
});

test('Onglet Composition : « non nommées », jamais « La fiche n\'en parle pas » quand des familles sont citées', async () => {
  const { pointsFiche } = await import('../src/ecrans/fiche-points.js');
  const tout = JSON.stringify(pointsFiche(friandise('Farine de blé 60 %, viande de poulet 20 %, huile de tournesol, sucre. Additifs : colorant, conservateur.')));
  assert.match(tout, /Substances ajoutées non nommées/);
  assert.doesNotMatch(tout, /n'en parle pas/);
});
