// Alternatives : un produit sans note, sans liste d'ingrédients, dont ni le nom ni la catégorie ne disent ce qu'il est
// (croquettes, pâtée, friandise…), n'a pas de « même catégorie » connue : aucune alternative plutôt qu'un mauvais rayon.
// Cas réel du 23/12 : Markies (Pedigree), friandise rangée « dog-food », chiffres impossibles, comparée à des pâtées.
// Depuis le 28/12, Markies est reconnu comme friandise (rules.familyWords) : le test garde ses données sous un nom neutre.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOff } from '../src/data/normalize.js';
import { analyze } from '../src/scoring/engine.js';

const pate = {
  code: '3000000000031', lang: 'fr', product_name_fr: 'Pâtée chien bœuf', brands: 'Exemple', categories_tags: ['en:dog-food', 'en:wet-dog-food'], countries_tags: ['en:france'],
  ingredients_text_fr: 'Bœuf 60 %, bouillon de bœuf, carottes 4 %, minéraux', nutriments: { proteins_100g: 10, fat_100g: 6, 'crude-fibre_100g': 0.5, 'crude-ash_100g': 2, moisture_100g: 78 },
};
globalThis.fetch = async (url) => {
  if (String(url).includes('greenpattes.json')) return new Response(JSON.stringify({ produits: [] }), { status: 200 });
  if (/openpetfoodfacts/.test(String(url))) return new Response(JSON.stringify({ products: [pate], count: 1 }), { status: 200 });
  return new Response(JSON.stringify({ products: [] }), { status: 200 });
};
const { alternatives } = await import('../src/data/recherche.js');

const markies = normalizeOff({
  code: '5010394996587', lang: 'fr', product_name_fr: 'Original mix', brands: 'Exemple', categories_tags: ['en:dog-and-cat-food', 'en:dog-food', 'en:pet-food'],
  ingredients_text_fr: '', nutriments: { proteins_100g: 1.43, fat_100g: 1.07, carbohydrates_100g: 0.82, 'energy-kcal_100g': 625 },
});

test('type inconnu (ni note, ni ingrédients, ni mot du nom) : aucune alternative', async () => {
  const r = analyze(markies, null);
  assert.equal(r.family, 'alimentation');
  assert.ok(!Number.isFinite(r.score));
  assert.deepEqual([...await alternatives(markies, r, null)], []);
});

test('même fiche vide mais nom qui dit « pâtée » : les pâtées restent proposées', async () => {
  const p = normalizeOff({ ...markies._raw, code: '3000000000048', product_name_fr: 'Pâtée chien original', brands: 'Exemple2', categories_tags: ['en:dog-food'], ingredients_text_fr: '', nutriments: {} });
  const r = analyze(p, null);
  assert.ok(!Number.isFinite(r.score));
  const liste = await alternatives(p, r, null);
  assert.equal(liste.length, 1);
  assert.equal(liste[0].code, '3000000000031');
});

test('« pâté » dans le nom suffit à dire que c\'est un aliment humide', async () => {
  const p = normalizeOff({ code: '3000000000055', lang: 'fr', product_name_fr: 'Pâté chien', brands: 'Exemple3', categories_tags: ['en:dog-food'], ingredients_text_fr: '', nutriments: {} });
  const r = analyze(p, null);
  const liste = await alternatives(p, r, null);
  assert.equal(liste.length, 1);
});
