// Relevé du 02/01/2027 (18 h 49) : nourriture pour poissons et tortues faite d'un seul petit animal d'eau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { normalizeOff } from '../src/data/normalize.js';
import { changelog } from '../src/scoring/versions.js';
import rules from '../src/scoring/rules.js';

const lignes = (texte) => analyze(normalizeOff({ code: '3609231842778', product_name: 'Aliment pour poissons rouges', categories_tags: ['en:fish-food'], ingredients_text: texte, lang: 'fr' }, 'opff')).composition.lignes;

test('daphnies, gammares, artémias, mysis et tubifex sont reconnus', () => {
  for (const t of ['Daphnies.', 'Gammarus séchés', 'Artemia salina', 'Mysis', 'Tubifex', 'Daphnia']) {
    const [l] = lignes(t);
    assert.ok(l.reconnu, t);
    assert.match(JSON.stringify(l), /Petits animaux d'eau/, t);
  }
});

test('vers de vase et larves de chironomes sont des insectes', () => {
  for (const t of ['Vers de vase', 'Larves de chironomes', 'Dried bloodworms']) assert.match(JSON.stringify(lignes(t)[0]), /Insectes/, t);
});

test('l\'armoise (artemisia) n\'est pas prise pour des artémias', () => {
  assert.doesNotMatch(JSON.stringify(lignes('Artemisia')[0] || {}), /Petits animaux d'eau/);
});

test('le texte dit ce que c\'est, sans effet annoncé', () => {
  const l = lignes('Daphnies')[0];
  const txt = JSON.stringify(l);
  assert.doesNotMatch(txt, /prévien|traite|soulage|guéri|santé|immunit/i);
});

test('version 2.85 dans l\'historique', () => {
  assert.ok(changelog.some((v) => v.version === '2.85-provisoire'));
  assert.ok(/^2\.8[5-9]|^[3-9]/.test(rules.version));
});
