// Croquettes ou pâtée d'après le nom (sert à proposer des produits comparables, jamais à noter).
// Mots dans rules.formatParMots. Relevé du 28/12/2026 : 12 aliments parmi les plus scannés en France, Belgique et Suisse
// sans format reconnu, donc sans « Produits notés de la même catégorie » sur leur fiche sans note.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatAliment } from '../src/data/recherche.js';
import rules from '../src/scoring/rules.js';

const chat = (name, categories = '') => ({ name, categories, categoriesTags: ['en:cat-food'] });

test('format : mots ajoutés (pluriels, barquette, mijoté, allemand, italien, néerlandais)', () => {
  assert.equal(formatAliment(chat('Pedigree chien (Les cuisinés en sauces)')), 'humide');
  assert.equal(formatAliment(chat('Chat barquette terrinne lapin petits pois')), 'humide');
  assert.equal(formatAliment(chat('Mijote Du Terroir')), 'humide');
  assert.equal(formatAliment(chat('Les succulentes - mousses aux viandes')), 'humide');
  assert.equal(formatAliment(chat('Trockenfutter 100% Fisch Lachs')), 'sec');
  assert.equal(formatAliment(chat('Whiskas pollo crocchette')), 'sec');
  assert.equal(formatAliment(chat('Perfect fit Senior 7+ kip', 'Droogvoer kat, Huisdier')), 'sec');
  assert.equal(formatAliment(chat('M/d Prescription Diet', 'Tierfutter Katze Nassfutter')), 'humide');
});

test('format : « brokjes » ne tranche pas, « brokjes in saus » est une pâtée', () => {
  assert.equal(formatAliment(chat('Whiskas Blik Adult Brokjes In Saus Kip')), 'humide');
  assert.equal(formatAliment(chat('Brokjes kip')), null);
});

test('format : mots incertains laissés de côté (friandise ou aliment complémentaire possible)', () => {
  for (const n of ['Sheba filet', 'Lait pour chat', 'Soupe pour chat', 'Poitrine de poulet mini', 'Bandes poulet']) assert.equal(formatAliment(chat(n)), null, n);
  for (const m of ['filets', 'morceaux', 'soupe', 'lait', 'brokjes']) {
    assert.ok(!rules.formatParMots.sec.includes(m) && !rules.formatParMots.humide.includes(m), m);
  }
});

test('format : les deux à la fois ne tranchent pas', () => {
  assert.equal(formatAliment(chat('Croquettes et pâtées, coffret découverte')), null);
});
