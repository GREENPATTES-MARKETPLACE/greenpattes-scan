import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, analysisImplausible, knownMoisture, prepare } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

// Énergie mal saisie dans la base ouverte (produits fictifs, aucune donnée réelle)
const chat = { name: 'Mimi', species: 'chat', ageMonths: 36, allergies: [] };
const base = { categoriesTags: ['en:cat-food'], ingredientsText: 'Viande de dinde fraîche 30 %, riz, huile de saumon' };

test('croquettes : énergie absurde (50 kcal) ignorée, analyse notée, note d\'information affichée', () => {
  const r = analyze({ ...base, name: 'Croquettes pour chat stérilisé', analysis: { protein: 37, fat: 13, fiber: 4, ash: 7.5, energyKcal: 50 } }, chat);
  assert.equal(r.status, 'scored');
  const sans = analyze({ ...base, name: 'Croquettes pour chat stérilisé', analysis: { protein: 37, fat: 13, fiber: 4, ash: 7.5 } }, chat);
  assert.equal(r.score, sans.score, 'l\'énergie ne compte jamais dans le score');
  const notes = r.criteria.flatMap((c) => c.notes || []);
  assert.ok(notes.some((n) => n.type === 'info' && /Énergie déclarée \(50 kcal pour 100 g\) incohérente/.test(n.text)));
});

test('humidité déclarée : énergie incohérente ignorée si l\'analyse en matière sèche est possible', () => {
  const r = analyze({ ...base, name: 'Gibier et canard pour chat', analysis: { protein: 9, fat: 5, fiber: 0.3, ash: 2.2, moisture: 82, energyKcal: 35.6 } }, chat);
  assert.equal(r.status, 'scored');
});

test('format inconnu ou analyse impossible en matière sèche : toujours pas de note', () => {
  // Terrine sans humidité déclarée : format seulement supposé → l'énergie reste un signal d'erreur
  const terrine = analyze({ ...base, name: 'Terrine chat', analysis: { protein: 11, fat: 14, energyKcal: 114 } }, chat);
  assert.equal(terrine.status, 'insufficient');
  assert.ok(terrine.missing.includes('implausible'));
  // Nom sans indication de format
  const inconnu = analyze({ ...base, name: 'Recette au poulet pour chat', analysis: { protein: 30, fat: 15, energyKcal: 40 } }, chat);
  assert.equal(inconnu.status, 'insufficient');
  // Humidité déclarée mais valeurs impossibles une fois ramenées à la matière sèche
  assert.equal(analysisImplausible({ protein: 40, fat: 20, fiber: 2, ash: 8, moisture: 45, energyKcal: 90 }, rules, 45), true);
  // « Croquettes en sauce » : mots sec et humide à la fois → format inconnu
  assert.equal(knownMoisture(prepare({ name: 'Croquettes en sauce', analysis: {} }, rules), rules), null);
});

test('énergie cohérente : rien n\'est signalé', () => {
  const r = analyze({ ...base, name: 'Croquettes chat', analysis: { protein: 34, fat: 16, energyKcal: 390 } }, chat);
  assert.equal(r.status, 'scored');
  assert.ok(!r.criteria.flatMap((c) => c.notes || []).some((n) => /Énergie déclarée/.test(n.text)));
});
