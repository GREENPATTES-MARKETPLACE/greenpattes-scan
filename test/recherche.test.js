import { test } from 'node:test';
import assert from 'node:assert/strict';
import { corrigerRequete, distance } from '../src/data/correction.js';
import { especeDeRequete } from '../src/data/recherche.js';

test('recherche tolérante aux fautes', () => {
  assert.equal(distance('wiskas', 'whiskas'), 1);
  assert.equal(corrigerRequete('wiskas'), 'whiskas');
  assert.equal(corrigerRequete('Royal Cannin chaton'), 'royal canin chaton');
  assert.equal(corrigerRequete('pedigre'), 'pedigree');
  assert.equal(corrigerRequete('shampoing chien'), 'shampooing chien');
  assert.equal(corrigerRequete('croquettes chat'), 'croquettes chat'); // rien à corriger
  assert.equal(corrigerRequete('chien'), 'chien');
});

test('espèce nommée dans la recherche', () => {
  assert.equal(especeDeRequete('croquettes chien'), 'chien');
  assert.equal(especeDeRequete('pâtée pour chat'), 'chat');
  assert.equal(especeDeRequete('whiskas'), null);
});
