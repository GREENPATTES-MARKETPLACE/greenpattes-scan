// Litières : attapulgite (« hormite ») reconnue comme argile minérale, litières « pour animaux familiers » dans le classement chat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOff } from '../src/data/normalize.js';
import { analyze } from '../src/scoring/engine.js';
import { CATEGORIES } from '../src/data/recherche.js';

const litiere = (ingredients, nom = 'Litière pour animaux familiers') => normalizeOff({
  code: '3270190696650', product_name: nom, categories: 'Pet litter', categories_tags: ['en:pet-litter', 'en:pet-supplies'], ingredients_text_fr: ingredients,
}, 'opf');

test('litière en attapulgite : notée, matière minérale signalée (même règle que l\'argile)', () => {
  const a = analyze(litiere('Attapulgite 98 %, autre 2 %'));
  assert.equal(a.status, 'scored');
  assert.equal(a.family, 'litieres');
  const argile = analyze(litiere('Argile 98 %, autre 2 %'));
  assert.equal(a.score, argile.score);
  assert.match(JSON.stringify(a.criteria), /Matière minérale, sans la mention/);
});

test('litière « hormite » : notée ; « sans poussière » lève la pénalité', () => {
  const a = analyze(litiere('Hormite 80 %, bentonite 20 %', 'Litière agglomérante'));
  assert.equal(a.status, 'scored');
  const b = analyze(litiere('Hormite 100 %, 99 % sans poussière', 'Litière'));
  assert.ok(b.score > analyze(litiere('Hormite 100 %', 'Litière')).score);
});

test('litière sans matière connue : toujours « En cours d\'analyse »', () => {
  assert.equal(analyze(litiere('', 'Litière végétale absorbante')).status, 'insufficient');
});

test('classement « Litières pour chat » : lit aussi les litières pour animaux familiers, avec une note explicative', () => {
  const cat = CATEGORIES.find((c) => c.id === 'chat-litieres');
  assert.deepEqual(cat.tags, ['en:cat-litter', 'en:pet-litter']);
  assert.match(cat.note, /animaux familiers/);
});

test('doublons : accents et majuscules ignorés, compositions différentes gardées', async () => {
  const { cleDoublon } = await import('../src/data/recherche.js');
  const a = { brand: 'CARREFOUR', name: 'Hygiene non agglomerant', ingredientsText: 'Attapulgite 98,9 %' };
  const b = { brand: 'Carrefour', name: 'Hygiène Non agglomerant', ingredientsText: 'Attapulgite 98,9%' };
  assert.equal(cleDoublon(a, 'litieres'), cleDoublon(b, 'litieres'));
  // Hors litières : même marque et même nom = un seul produit, comme avant
  assert.equal(cleDoublon({ brand: 'Whiskas', name: 'Whiskas', ingredientsText: 'Viandes' }, 'alimentation'), cleDoublon({ brand: 'Whiskas', name: 'Whiskas' }, 'alimentation'));
  const argile = { brand: 'Auchan', name: 'Litière pour animaux familiers', ingredientsText: '100% argile verte' };
  const silice = { brand: 'Auchan', name: 'Litière pour animaux familiers', ingredientsText: 'Gel de silice 100%' };
  assert.notEqual(cleDoublon(argile, 'litieres'), cleDoublon(silice, 'litieres'));
  assert.equal(cleDoublon({ ...argile, ingredientsText: 'Composant : 100% argile verte' }, 'litieres'), cleDoublon(argile, 'litieres'));
});

test('liste : matières de la litière affichées après la marque, dans l\'ordre de la composition', async () => {
  const { matieresLitiere } = await import('../src/data/recherche.js');
  const { ligneProduit } = await import('../src/ecrans/favoris.js');
  assert.equal(matieresLitiere({ ingredientsText: 'Hormite 80%, bentonite 20%.' }), 'hormite, bentonite');
  assert.equal(matieresLitiere({ ingredientsText: 'Gel de silice 100%' }), 'silice');
  assert.equal(matieresLitiere({ ingredientsText: '' }), '');
  assert.match(ligneProduit({ code: '1', name: 'Litière', brand: 'Auchan', detail: 'argile', score: 85 }), /Auchan · argile/);
});
