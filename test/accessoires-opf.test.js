// Séance du 22/12, 12 h 47 : accessoires d'Open Products Facts pris pour des aliments, « spot on », marque lue comme une matière.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const mimi = { name: 'Mimi', species: 'chat', sexe: 'femelle', ageMonths: 120 };
const opf = (name, categoriesTags, plus = {}) => ({ source: 'opf', name, categoriesTags: ['en:animals-pet-supplies', 'en:pet-supplies', ...categoriesTags], ...plus });

test('harnais, chatière, tapis éducateur, gamelle : accessoires et non aliments', () => {
  for (const [nom, tags] of [
    ['Geschirr mit Leine', ['en:cat-supplies', 'en:cat-apparel']],
    ['Chatière avec puce électronique', ['en:pet-doors']],
    ['Training pads', ['en:pet-training-aids', 'en:pet-training-pads']],
    ['Perch with Food Bowl', ['en:pet-bowls-feeders-waterers']],
  ]) {
    const r = analyze(opf(nom, tags), mimi);
    assert.equal(r.family, 'jouets', nom);
    assert.ok(!r.pourAnimal.lignes.some((l) => /ingrédients/.test(l.texte)), `${nom} : pas de phrase sur les ingrédients`);
  }
});

test('« Spot on » sans trait d\'union : antiparasitaire, jamais noté', () => {
  const r = analyze(opf('Spot on für Hunde', ['en:dog-supplies']), mimi);
  assert.equal(r.status, 'medicine');
});

test('une marque n\'est pas une matière (« Vitakraft » n\'est pas du papier kraft)', () => {
  const r = analyze(opf('Geschirr mit Leine', ['en:cat-apparel'], { brand: 'Vitakraft' }), mimi);
  assert.ok(!r.matieres.some((m) => m.id === 'carton'));
  assert.notEqual(r.pourAnimal.verdict, 'ok', 'matières inconnues : jamais « rien de gênant »');
});

test('matière devinée d\'après le nom seulement : l\'analyse le dit', () => {
  const r = analyze(opf('Chatière avec puce électronique', ['en:pet-doors']), mimi);
  const l = r.pourAnimal.lignes.find((x) => x.titre === 'Les matières');
  assert.ok(l && l.etat === 'inconnu');
  assert.match(l.texte, /Seul le nom/);
});

test('« Copeaux de savon de Marseille » sans catégorie : pas un produit pour animal', () => {
  const r = analyze({ source: 'opf', name: 'Copeaux de savon de Marseille', ingredientsText: 'Savon : 30% et plus' }, mimi);
  assert.ok(r.missing.includes('notPet'));
  const lit = analyze({ source: 'opf', name: 'Litière copeaux de bois' }, mimi);
  assert.ok(!lit.missing?.includes('notPet'), 'une litière reste une litière');
});

test('une étiquette d\'aliment reste un aliment (« dry-food » n\'est pas un accessoire)', () => {
  const r = analyze(opf('Croquettes chat', ['en:cat-food', 'en:dry-cat-food']), mimi);
  assert.equal(r.family, 'alimentation');
});

test('une chatière est pour le chat', () => {
  const r = analyze(opf('Chatière avec puce électronique', ['en:pet-doors']), mimi);
  assert.equal(r.species, 'chat');
});
