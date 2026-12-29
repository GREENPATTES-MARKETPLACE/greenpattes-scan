// Alternatives : une recette sans ingrédient d'origine animale n'a pas pour « même catégorie » des recettes à la viande (Natuli, 28/12)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOff } from '../src/data/normalize.js';
import { analyze } from '../src/scoring/engine.js';

const nut = { proteins_100g: 26, fat_100g: 12, 'crude-fibre_100g': 3, 'crude-ash_100g': 7, moisture_100g: 8 };
const off = (code, nom, compo) => ({ code, lang: 'fr', product_name_fr: nom, brands: 'Marque', categories_tags: ['en:dog-food', 'en:dry-dog-food'], ingredients_text_fr: compo, nutriments: nut });
const VIANDE = 'Poulet déshydraté 40 %, riz 20 %, graisse de poulet 10 %, pulpe de betterave 3 %, huile de poisson 2 %';
const PLANTE = 'Pois 30 %, riz 25 %, maïs 15 %, huile de tournesol 8 %, pulpe de betterave 3 %, levure 2 %';
const candidats = [
  off('3000000000201', 'Croquettes chien poulet A', VIANDE),
  off('3000000000202', 'Croquettes chien poulet B', VIANDE),
  off('3000000000203', 'Croquettes chien végétales', PLANTE),
  off('3000000000204', 'Croquettes chien graisses', 'Pois 30 %, riz 25 %, maïs 15 %, huiles et graisses 8 %, pulpe de betterave 3 %'),
];
globalThis.fetch = async (url) => {
  if (String(url).includes('greenpattes.json')) return new Response(JSON.stringify({ produits: [] }), { status: 200 });
  return new Response(JSON.stringify({ products: candidats }), { status: 200 });
};
const { alternatives, recetteVegetale } = await import('../src/data/recherche.js');
const FAIBLE_PLANTE = 'Céréales, sous-produits d\'origine végétale, protéines végétales, sucres, huile de tournesol';
const FAIBLE_VIANDE = 'Céréales, viandes et sous-produits animaux, sucres, huiles et graisses';

test('recette végétale : tous les ingrédients reconnus, aucun d\'origine animale ou incertaine', () => {
  const a = (compo) => analyze(normalizeOff(off('1', 'Croquettes chien', compo)), null);
  assert.equal(recetteVegetale(a(PLANTE)), true);
  assert.equal(recetteVegetale(a(VIANDE)), false);
  assert.equal(recetteVegetale(a('Pois 30 %, riz 25 %, huiles et graisses 8 %')), false, 'huiles et graisses : origine incertaine');
  assert.equal(recetteVegetale(a('Pois 30 %, riz 25 %, xyzine 8 %')), false, 'ingrédient inconnu : on ne sait pas');
});

test('recette végétale scannée : seules les recettes végétales sont proposées', async () => {
  const scanne = normalizeOff(off('3000000000001', 'Croquettes chien végétales premier prix', FAIBLE_PLANTE));
  const r = analyze(scanne, null);
  assert.ok(recetteVegetale(r) && Number.isFinite(r.score));
  const liste = await alternatives(scanne, r, null);
  assert.deepEqual(liste.map((e) => e.code), ['3000000000203']);
  assert.equal(liste.vegetale, true);
});

test('recette à la viande scannée : rien ne change, les recettes à la viande restent proposées', async () => {
  const scanne = normalizeOff(off('3000000000002', 'Croquettes chien premier prix', FAIBLE_VIANDE));
  const r = analyze(scanne, null);
  const liste = await alternatives(scanne, r, null);
  assert.ok(liste.some((e) => e.code === '3000000000201'));
  assert.equal(liste.vegetale, false);
});
