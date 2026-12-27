// Petits animaux (27/12/2026) : « Lapin Toy » est une taille de race, pas un jouet, et « Nourriture pour poisson » est pour les poissons.
// Cas relevés sur Open Pet Food Facts ((c) contributeurs, licence ODbL).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeOff } from '../src/data/normalize.js';
import { analyze } from '../src/scoring/engine.js';

test('« Repas complet lapin toy » : un aliment, pas un jouet', () => {
  const p = normalizeOff({ code: '3469980014105', lang: 'fr', product_name: 'HAMPI FORME REPAS COMPLET LAPIN TOY', categories_tags: ['en:non-food-products', 'en:pet-food'] });
  const r = analyze(p, { species: 'lapin' });
  assert.equal(r.species, 'lapin');
  assert.equal(r.family, 'alimentation');
});

test('« Lapin Toy et lapereaux » avec protéines et matières grasses : un aliment', () => {
  const p = normalizeOff({ code: '3469980005257', lang: 'fr', product_name: 'Premium Optima Lapin Toy Et Lapereaux', nutriments: { proteins_100g: 14.5, fat_100g: 3.5 } });
  assert.equal(analyze(p, null).family, 'alimentation');
});

test('un vrai jouet reste un jouet', () => {
  const p = normalizeOff({ code: '4011905000001', lang: 'fr', product_name: 'Toy balle pour chien en caoutchouc', categories_tags: ['en:pet-toys'] }, 'opf');
  assert.equal(analyze(p, null).family, 'jouets');
  const q = normalizeOff({ code: '4011905000002', lang: 'fr', product_name: 'Dog toy rope', categories_tags: [] }, 'opf');
  assert.equal(analyze(q, null).family, 'jouets');
});

test('« Nourriture pour poisson » : pour les poissons', () => {
  for (const nom of ['Nourriture pour poisson', 'Granulés pour poisson', 'Aliment complet pour poisson', 'Nourriture pour poisson de 15 à 35 cm']) {
    const p = normalizeOff({ code: '3700602094281', lang: 'fr', product_name: nom });
    assert.equal(analyze(p, null).species, 'poisson', nom);
  }
});

test('« poisson » sans « pour » reste une saveur', () => {
  for (const nom of ['Croquettes au poisson', 'Stérilisé poisson', 'Patee Au Poisson Eco+ 410G']) {
    const p = normalizeOff({ code: '3450970015059', lang: 'fr', product_name: nom });
    assert.notEqual(analyze(p, null).species, 'poisson', nom);
  }
  const chat = normalizeOff({ code: '3560070822881', lang: 'fr', product_name: 'Terrine pour chat au poisson' });
  assert.equal(analyze(chat, null).species, 'chat');
});

test('profil chien sur une nourriture pour poisson : alerte d’espèce', () => {
  const p = normalizeOff({ code: '3180198070010', lang: 'fr', product_name: 'Aliment complet pour poisson' });
  const r = analyze(p, { species: 'chien', name: 'Rex' });
  assert.equal(r.pourAnimal.lignes[0].etat, 'attention');
});
