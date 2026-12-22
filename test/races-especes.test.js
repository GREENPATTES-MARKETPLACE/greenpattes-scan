// Espèce lue dans la race ou la taille de race, friandises « jerkies » et « lanières » (séance du 22/12, soir).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { normalizeOff } from '../src/data/normalize.js';

const fiche = (product_name, plus = {}) => normalizeOff({ code: '3000000000017', product_name, categories_tags: ['en:pet-food'], ...plus }, 'opff');
const espece = (nom, plus) => analyze(fiche(nom, plus)).species;

test('race ou taille de race dans le nom : espèce reconnue', () => {
  assert.equal(espece('Pomeranian'), 'chien');
  assert.equal(espece('Chihuahua adult'), 'chien');
  assert.equal(espece('Senior petites races'), 'chien');
  assert.equal(espece('Maine Coon adult'), 'chat');
  assert.equal(espece('Gourmet Perle - Les Duos De Viandes'), 'chat');
});

test('la race ne l’emporte pas sur ce que disent les catégories ou le nom', () => {
  assert.equal(espece('Labrador', { categories_tags: ['en:cat-food'] }), 'chat');
  assert.equal(espece('Croquettes pour chat, saveur comme pour un labrador'), 'chat');
  assert.equal(espece('Aliment complet'), null); // rien ne dit l'espèce : on ne devine pas
});

test('« jerkies » et « lanières » : friandises, sauf en sauce ou en gelée', () => {
  const croq = { categories_tags: ['en:dog-food'], ingredients_text: 'Viandes et sous-produits animaux (au total 95 %, dont bœuf 26 %), substances minérales, huiles et graisses.' };
  assert.equal(analyze(fiche('Ranchos jerkies', croq)).family, 'friandises');
  assert.equal(analyze(fiche('Lanières de poulet séchées', croq)).family, 'friandises');
  assert.equal(analyze(fiche('Lanières en sauce au poulet', croq)).family, 'alimentation');
});
