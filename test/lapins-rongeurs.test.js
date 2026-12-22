// Séance du 22/12, 6 h 47 : foin rangé à la fois pour lapin et rongeurs, produits « pour tous les rongeurs » et cobaye.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const profil = (species) => ({ name: 'Noisette', species });
const ligneEspece = (r) => r.pourAnimal.lignes.find((l) => l.titre === 'Son espèce');
const foin = { source: 'opff', brand: 'mutifit', name: 'foin', categoriesTags: ['en:rabbit-food', 'en:rodent-food', 'en:pet-food'] };

test('foin rangé pour lapin et rongeurs : pas d\'alerte d\'espèce pour un hamster', () => {
  const r = analyze(foin, profil('rongeur'));
  assert.deepEqual(r.alsoSpecies, ['rongeur']);
  assert.equal(ligneEspece(r).etat, 'ok');
  assert.notEqual(r.pourAnimal.verdict, 'attention');
});

test('produit pour les rongeurs en général : « à vérifier » pour un cobaye ou un chinchilla, jamais « ok »', () => {
  for (const sp of ['cobaye', 'chinchilla']) {
    const r = analyze(foin, profil(sp));
    assert.equal(ligneEspece(r).etat, 'verif');
    assert.match(ligneEspece(r).texte, /rongeurs en général/);
  }
  const drops = { source: 'opff', brand: 'Vitakraft', name: 'Drops + Carotte', description: 'Aliment composé pour tous les rongeurs', categoriesTags: ['en:rodent-food'] };
  assert.equal(ligneEspece(analyze(drops, profil('cobaye'))).etat, 'verif');
});

test('produit pour hamster : l\'alerte d\'espèce reste pour un cobaye', () => {
  const r = analyze({ source: 'opff', brand: 'X', name: 'Menu hamsters', categoriesTags: ['en:rodent-food'] }, profil('cobaye'));
  assert.equal(ligneEspece(r).etat, 'attention');
});

test('« pour tous les rongeurs » avec une catégorie « lapin » ajoutée : l\'étiquette l\'emporte, pas de lapin', () => {
  const r = analyze({ source: 'opff', brand: 'Vitakraft', name: 'Drops + Carotte', description: 'Aliment composé pour tous les rongeurs', categoriesTags: ['en:rabbit-food', 'en:rodent-food'] }, profil('lapin'));
  assert.equal(r.species, 'rongeur');
  assert.ok(!r.alsoSpecies.includes('lapin'));
  assert.equal(ligneEspece(r).etat, 'attention');
});

test('les catégories ne se cumulent pas hors du groupe lapins et rongeurs (pâtée pour chat rangée aussi en « poisson »)', () => {
  const r = analyze({ source: 'opff', brand: 'X', name: 'Croquettes chat stérilisé anchois', categoriesTags: ['en:cat-food', 'en:fish-food'] }, null);
  assert.equal(r.species, 'chat');
  assert.deepEqual(r.alsoSpecies, []);
});

test('titre accordé : « Ce qu\'elle doit éviter » pour une femelle', () => {
  const r = analyze(foin, { ...profil('lapin'), sexe: 'femelle' });
  assert.ok(r.pourAnimal.lignes.some((l) => l.titre === 'Ce qu\'elle doit éviter'));
  assert.ok(analyze(foin, profil('lapin')).pourAnimal.lignes.some((l) => l.titre === 'Ce qu\'il doit éviter'));
});
