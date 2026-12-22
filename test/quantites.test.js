// Quantité du premier ingrédient écrite avec un mot devant ou à côté (séance du 22/12, après-midi).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepare } from '../src/scoring/engine.js';
import { lireComposition } from '../src/scoring/composition.js';
import { normalizeOff } from '../src/data/normalize.js';
import rules from '../src/scoring/rules.js';

const premier = (ingredients_text) => lireComposition(prepare(normalizeOff({ code: '3000000000000', product_name: 'Test', categories_tags: ['en:dog-food'], ingredients_text }, 'opff'), rules), 'alimentation', 'chien', rules).premier;

test('« pommes de terre (séchées, 39 %) » : 39 % lu, « séchées » gardé en détail', () => {
  const p = premier('pommes de terre (séchées, 39%), amidon de pommes de terre (séché, 35,4%), glycérine végétale');
  assert.equal(p.percent, 39);
  assert.equal(p.detail, 'séchées');
});

test('« min 55 % » et « au total 95 % » : quantité totale de la catégorie', () => {
  assert.equal(premier('Viandes et sous-produits animaux (min 55% dont veau min 4%), céréales').percent, 55);
  assert.equal(premier('Viandes et sous-produits animaux (au total 95 %, dont bœuf naturel 26 %), minéraux').percent, 95);
});

test('quantité dans une parenthèse à part : « poulet (dont dos et coffre)(20 %) »', () => {
  assert.equal(premier('Poulet de haute qualité (dont dos et coffre)(20%), riz').percent, 20);
});

test('une partie nommée (« dont poulet 4 % ») ne devient jamais la quantité de la catégorie', () => {
  assert.equal(premier('Viandes et sous-produits animaux (dont poulet 4%), céréales').percent, undefined);
  assert.equal(premier('Poulet (dont poulet frais 10%, poulet déshydraté 35%), riz').percent, undefined);
  assert.equal(premier('Viandes (poulet, 4%), riz').percent, undefined);
});
