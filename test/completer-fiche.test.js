// Fiche sans note faute de données : invitation visible à compléter avec des photos (backlog étape 1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/ecrans/fiche.js', import.meta.url), 'utf8');

test('la fiche « En cours d\'analyse » propose de compléter avec des photos, hors du repli « Un problème »', () => {
  assert.match(src, /function completerHtml\(produit, r\)/);
  assert.match(src, /\$\{completerHtml\(produit, r\)\}<\/div>/, 'appelée dans l\'onglet Composition');
  assert.match(src, /r\.status !== 'insufficient'/, 'seulement quand les données manquent');
  assert.match(src, /rules\.texts\.aCompleter\?\.\[x\]/, 'seulement pour ce qu\'une photo peut apporter');
  assert.match(src, /Compléter avec mes photos/);
});
