// Gammes de friandises connues rangées avec les friandises même sans le mot « friandise » (relevé du 28/12/2026 :
// Whiskas Temptations, Felix Party Mix, Schmackos, Markies… étaient des « aliments », comparés à des repas complets).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (name, categoriesTags = ['en:cat-food'], ingredientsText = '') => ({ code: '123', name, brand: '', categoriesTags, ingredientsText, analysis: {} });

test('gammes de friandises : rangées avec les friandises', () => {
  for (const n of ['Whiskas Temptations', 'Felix party mix', 'Pedigree Schmackos', 'Markies original', 'Jumbone OS mini', 'Whiskas Dentabits', '150G Fun Tastix Jambon / Fromage Fido', 'Catisfaction', 'Pedigree Hondensnacks ranchos rund', 'Vitakraft Kattensnacks liquid zalm']) {
    assert.equal(analyze(produit(n)).family, 'friandises', n);
  }
});

test('gammes de friandises : les repas restent des aliments', () => {
  for (const n of ['Felix Tendres effilés en gelée', 'Whiskas croquettes stérilisé', 'Frolic mini', 'Pedigree Vital Protection']) {
    assert.equal(analyze(produit(n)).family, 'alimentation', n);
  }
});

test('gammes de friandises : Temptations noté avec la grille des friandises', () => {
  const r = analyze(produit('Whiskas Temptations', ['en:cat-food'], 'Céréales, sous-produits d\'origine végétale, huiles et graisses, viandes et sous-produits animaux, extraits de protéines végétales, substances minérales.'));
  assert.equal(r.family, 'friandises');
  assert.ok(Number.isFinite(r.score));
});
