import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

// Cas relevés par la relecture indépendante du 17/12 (produits fictifs, aucune donnée réelle)
const chat = { name: 'Mimi', species: 'chat', ageMonths: 36, allergies: ['poulet'] };
const chien = { name: 'Rex', species: 'chien', ageMonths: 48, allergies: [] };
const base = {
  categoriesTags: ['en:cat-food'],
  ingredientsText: 'Viande de dinde fraîche 30 %, riz, huile de saumon',
};

test('analyse impossible (valeur au-dessus de 100 g pour 100 g, ou énergie incohérente) : pas de note', () => {
  const r = analyze({ ...base, name: 'Croquettes chat', analysis: { protein: 400, fat: 200 } }, chat);
  assert.equal(r.status, 'insufficient');
  assert.ok(r.missing.includes('implausible'));
  const r2 = analyze({ ...base, name: 'Terrine chat', analysis: { protein: 11, fat: 14, energyKcal: 114 } }, chat);
  assert.equal(r2.status, 'insufficient');
  const ok = analyze({ ...base, name: 'Croquettes chat', analysis: { protein: 34, fat: 16, energyKcal: 390 } }, chat);
  assert.equal(ok.status, 'scored');
});

test('composition qui est en fait une analyse : pas de note', () => {
  const r = analyze({ ...base, name: 'Pâtée chat', ingredientsText: 'Glucides 17.25% - Sucres Totaux 0,62%', analysis: { protein: 9, fat: 5 } });
  assert.equal(r.status, 'insufficient');
  assert.ok(r.missing.includes('ingredients'));
});

test('antiparasitaires (médicament ou biocide) : jamais notés', () => {
  for (const p of [
    { name: 'Collier 70 cm grand chien', brand: 'Seresto' },
    { name: 'Collier antiparasitaire chien' },
    { name: 'Poudre anti-parasites Poux rouges & puces', categoriesTags: ['en:disease-control'] },
  ]) {
    const r = analyze(p, chien);
    assert.equal(r.status, 'medicine', p.name);
    assert.equal(r.score, null);
  }
});

test('stade de vie : « Cat & Kitten » convient à tous les âges ; un collier « Junior » n\'est pas un aliment', () => {
  const r = analyze({ ...base, name: 'Orijen Cat & Kitten', analysis: { protein: 40, fat: 20 } }, { ...chat, allergies: [] });
  assert.ok(!r.compatibility.some((c) => /jeunes animaux/.test(c.text)));
  const col = analyze({ name: 'Junior collier chat nylon', categoriesTags: ['en:pet-collars-harnesses'] }, { ...chat, allergies: [] });
  assert.ok(!col.compatibility.some((c) => /jeunes animaux|Indiqué à partir/.test(c.text)));
});

test('aliment pour chien et chat : pas d\'alerte « non adapté » pour le chat', () => {
  const r = analyze({ name: 'Aliment complet pour chien et chat', categoriesTags: ['en:dog-food', 'en:cat-food'], ingredientsText: 'Viande de bœuf 40 %, riz', analysis: { protein: 9, fat: 5, moisture: 78 } }, { ...chat, allergies: [] });
  assert.ok(!r.compatibility.some((c) => /Non adapté/.test(c.text)));
  assert.match(r.speciesLabel, /Chien et Chat/);
});

test('allergie au poulet : « volaille » est à vérifier, pas une présence affirmée', () => {
  const r = analyze({ ...base, name: 'Croquettes chat bœuf', ingredientsText: 'Abats de bœuf 16 %, protéines de volaille déshydratées, blé', analysis: { protein: 37, fat: 13 } }, chat);
  assert.ok(!r.compatibility.some((c) => c.type === 'alerte' && /poulet/.test(c.text)));
  assert.ok(r.compatibility.some((c) => c.type === 'verif' && /volaille/.test(c.text)));
  const r2 = analyze({ ...base, name: 'Croquettes chat', ingredientsText: 'Poulet 30 %, riz', analysis: { protein: 34, fat: 16 } }, chat);
  assert.ok(r2.compatibility.some((c) => c.type === 'alerte' && /poulet/.test(c.text)));
});

test('le sorbitol (polyol) n\'est pas compté comme sucre ajouté', () => {
  const r = analyze({ name: 'Friandises canard pour chien', categoriesTags: ['en:dog-treats'], ingredientsText: 'Canard 86 %, glycérine, sorbitol' });
  assert.ok(!r.weaknesses.some((n) => /Sucres ajoutés/.test(n.text)));
});

test('fiche Open Products Facts sans catégorie animale (savon) : pas analysée comme un aliment', () => {
  const r = analyze({ source: 'opf', name: 'Savon de Marseille à l\'huile d\'olive', brand: 'Fer à cheval', categoriesTags: ['en:hygiene', 'en:soaps'] }, chien);
  assert.equal(r.status, 'insufficient');
  assert.deepEqual(r.missing, ['notPet']);
  const collier = analyze({ source: 'opf', name: 'Collier', categoriesTags: ['en:pet-supplies', 'en:pet-collars-harnesses'] }, chien);
  assert.ok(!collier.missing?.includes('notPet'));
});

test('analyse absente : pas de message « peu vraisemblable » en plus', () => {
  const r = analyze({ name: 'Graines pour perruches', categoriesTags: ['en:bird-food'], ingredientsText: 'Millet, alpiste', analysis: { fat: 300 } });
  assert.ok(r.missing.includes('analysis'));
  assert.ok(!r.missing.includes('implausible'));
});

test('fiche Open Products Facts sans catégorie : décidé d\'après le nom', () => {
  assert.deepEqual(analyze({ source: 'opf', name: 'Savon de marseille à l\'huile d\'olive', brand: 'Fer à cheval' }).missing, ['notPet']);
  assert.ok(!analyze({ source: 'opf', name: 'Jouet balle pour chien' }).missing?.includes('notPet'));
});
