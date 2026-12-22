// Relecture indépendante du 22/12 (nuit) : produits qui ne sont pas pour animaux, espèce devinée à tort,
// « vérifié » trop rapide, analyse hors sujet, accords.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { normalizeOff, decode } from '../src/data/normalize.js';
import rules from '../src/scoring/rules.js';

const T = rules.texts.animal;
const rex = { name: 'Rex', species: 'chien', ageMonths: 60, allergies: ['poulet'], sante: ['articulations'], silhouette: 'surpoids' };
const etat = (r, titre) => r.pourAnimal.lignes.filter((l) => l.titre === titre).map((l) => l.etat);

test('Open Products Facts : « Bref mon beau lapin » et « Les Lapins Crétins » ne sont pas des produits pour animal, aucune analyse pour Rex', () => {
  for (const raw of [
    { code: '3178041349178', product_name: 'Bref édition limitée mon beau lapin', brands: 'Henkel', categories_tags: [] },
    { code: '9782918771128', product_name: 'Les Lapins CrÃ©tins 04', categories_tags: ['en:snacks', 'en:sweet-snacks'] },
  ]) {
    const r = analyze(normalizeOff(raw, 'opf'), rex);
    assert.ok(r.missing.includes('notPet'), raw.product_name);
    assert.equal(r.pourAnimal, null);
  }
});

test('« Pedigree Lapin Carottes » sans catégorie : aliment pour chien (gamme), jamais « destiné au lapin »', () => {
  const r = analyze(normalizeOff({ code: '8001220135796', product_name: 'Pedigree Lapin Carottes 400 G', categories_tags: [] }, 'opff'), rex);
  assert.equal(r.species, 'chien');
  assert.ok(!r.pourAnimal.lignes.some((l) => /destiné au lapin/.test(l.texte)));
});

test('aliment pour lapin annoncé « pour lapin » : toujours reconnu, même dans Open Products Facts', () => {
  const r = analyze(normalizeOff({ code: '1', product_name: 'Granulés pour lapin nain', categories_tags: [] }, 'opf'), null);
  assert.equal(r.species, 'lapin');
});

test('texte mal encodé dans la base réparé', () => {
  assert.equal(decode('Les Lapins CrÃ©tins'), 'Les Lapins Crétins');
  assert.equal(decode('Café crème'), 'Café crème');
});

test('liste d\'ingrédients faite de valeurs nutritionnelles : aucun faux ingrédient, allergies impossibles à vérifier', () => {
  const r = analyze(normalizeOff({ code: '22128102', product_name: 'Aliment complet pour chien et chat', brands: 'canistar', categories_tags: ['en:dog-and-cat-food', 'en:cat-food', 'en:dog-food', 'en:pet-food'], ingredients_text: 'Glucides 17.25% - Sucres Totaux 0,62%' }, 'opff'), rex);
  assert.ok(!(r.composition?.lignes || []).length);
  // Depuis le 23/12 : allergies et substances réunies en une ligne quand la liste manque
  const une = r.pourAnimal.lignes.filter((l) => /^Ses allergies, ce qu'/.test(l.titre));
  assert.deepEqual(une.map((l) => l.etat), ['inconnu']);
  assert.match(une[0].texte, /impossible de savoir/);
});

const croq = (plus = {}) => ({ source: 'opff', name: 'Croquettes adulte pour chat', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: 'Poulet déshydraté 40 %, riz, graisse de poulet, pulpe de betterave. Additifs : vitamine A 15000 UI', analysis: { protein: 36, fat: 20, moisture: 8 }, ...plus });

test('chatte stérilisée : accord au féminin, et pas de « vérifié » sur les graisses au-dessus du repère', () => {
  const mimi = { name: 'Mimi', species: 'chat', sexe: 'femelle', ageMonths: 96, neutered: true };
  const r = analyze(croq(), mimi);
  assert.ok(r.pourAnimal.lignes.some((l) => /Mimi est stérilisée,/.test(l.texte)));
  assert.notEqual(etat(r, T.nutrition)[0], 'ok');
  const male = analyze(croq(), { ...mimi, name: 'Tom', sexe: 'male' });
  assert.ok(male.pourAnimal.lignes.some((l) => /Tom est stérilisé,/.test(l.texte)));
});

test('points de santé du profil : seulement ceux qui concernent la famille du produit', () => {
  const litiere = { source: 'opff', name: 'Litière minérale pour chat', species: 'chat', family: 'litieres', ingredientsText: 'Bentonite' };
  const mimi = { name: 'Mimi', species: 'chat', ageMonths: 96, sante: ['reins'] };
  assert.equal(etat(analyze(litiere, mimi), T.sante).length, 0);
  assert.equal(etat(analyze(croq(), mimi), T.sante).length, 1);
});

test('friandise pour une autre espèce : pas de conseil de quantité pour Rex', () => {
  const r = analyze({ source: 'opff', name: 'Snacks pour lapin', species: 'lapin', family: 'friandises', ingredientsText: 'Luzerne, blé, huile de colza, graisses végétales, sucre' }, rex);
  assert.ok(!r.pourAnimal.lignes.some((l) => /donnez-en peu/.test(l.texte)));
});
