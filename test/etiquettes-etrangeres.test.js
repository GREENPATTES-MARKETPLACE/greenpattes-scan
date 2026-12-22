// Séance du 22/12, 12 h 47 : premier ingrédient animal écrit en allemand, néerlandais ou anglais, lanières de viande séchée.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const rex = { name: 'Rex', species: 'chien', ageMonths: 48 };
const mimi = { name: 'Mimi', species: 'chat', sexe: 'femelle', ageMonths: 60 };

test('« Hühnerbrust in Streifen » : friandise notée, premier ingrédient animal reconnu', () => {
  const r = analyze({ source: 'opff', name: 'Hühnerbrust in Streifen', categoriesTags: ['en:dog-food'], ingredientsText: '96,8 % Hühnerfleisch, Pflanzliche Nebenerzeugnisse, Mineralstoffe', analysis: { protein: 60, fat: 2.5, moisture: 10 } }, rex);
  assert.equal(r.family, 'friandises');
  assert.equal(r.status, 'scored');
  assert.ok(!r.pourAnimal.lignes.some((l) => /graisses/i.test(l.titre)), 'pas jugé comme un repas complet');
});

test('lanières « en sauce » : un repas, pas une friandise', () => {
  const r = analyze({ source: 'opff', name: 'Katzenfutter Streifen in Soße', categoriesTags: ['en:cat-food'] }, mimi);
  assert.notEqual(r.family, 'friandises');
});

test('« Entenbrustfilet », « Fresh carp » : premier ingrédient animal connu', () => {
  const r = analyze({ source: 'opff', name: 'Entenhausen in Streifen', categoriesTags: ['en:dog-food'], ingredientsText: '93 % Entenbrustfilet, Pflanzliche Nebenerzeugnisse, Mineralstoffe', analysis: { protein: 60, fat: 3, moisture: 12 } }, rex);
  assert.ok(!r.pourAnimal.lignes.some((l) => /Entenbrustfilet/.test(l.texte)), 'plus d\'ingrédient inconnu');
  const c = analyze({ source: 'opff', name: 'Fresh carp & trout for adult cats', categoriesTags: ['en:cat-food', 'en:dry-cat-food'], ingredientsText: 'Fresh carp 25%, Dried trout 20%, Dried salmon 12%, Pumpkin, Chicken fat, Peas', analysis: { protein: 34, fat: 16, moisture: 10 } }, mimi);
  assert.ok(!(c.missing || []).includes('mainIngredient'));
  assert.ok(c.strengths.some((s) => /vient d'un animal/.test(s.text)));
});

test('cacahuètes en premier (« peanuts ») : ingrédient connu, pas d\'ingrédient animal', () => {
  const r = analyze({ source: 'opff', name: 'Peanut butter for dogs', categoriesTags: ['en:dog-food'], ingredientsText: 'Peanuts (97.5%), salt' }, rex);
  assert.ok(!(r.missing || []).includes('mainIngredient'));
});
