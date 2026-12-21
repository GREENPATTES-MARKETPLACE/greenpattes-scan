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
  // « canin » dans la marque Royal Canin ne veut pas dire « chien » : les produits pour chat restent affichés
  assert.equal(especeDeRequete('royal canin'), null);
  assert.equal(especeDeRequete('Royal Canin chaton'), 'chat');
  assert.equal(especeDeRequete('royal canin chien'), 'chien');
  assert.equal(especeDeRequete('happy cat'), null);
});

test('résultats de recherche : compatibilité avec l\'animal actif, score inchangé', async () => {
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('greenpattes.json')) return new Response(JSON.stringify({ produits: [] }), { status: 200 });
    if (u.includes('openpetfoodfacts')) {
      return new Response(JSON.stringify({ products: [{
        code: '3000000000031', lang: 'fr', product_name_fr: 'Terrine au poulet pour chat', brands: 'Exemple', categories_tags: ['en:cat-food', 'en:wet-cat-food'],
        ingredients_text_fr: 'Viandes et sous-produits animaux (poulet 20 %), minéraux', nutriments: { proteins_100g: 10, fat_100g: 5, 'crude-fibre_100g': 0.5, 'crude-ash_100g': 2, moisture_100g: 80 },
      }] }), { status: 200 });
    }
    return new Response(JSON.stringify({ products: [] }), { status: 200 });
  };
  const { rechercher } = await import('../src/data/recherche.js');
  const sans = await rechercher('terrine exemple');
  const avec = await rechercher('terrine exemple', { name: 'Rex', species: 'chien', ageMonths: 48, allergies: ['poulet'] });
  assert.equal(sans.length, 1);
  assert.equal(sans[0].attention, undefined);
  assert.equal(avec[0].score, sans[0].score); // le score reste le même pour tous
  assert.equal(avec[0].attention, true);
  assert.equal(avec[0].profil, 'Rex');
  const chat = await rechercher('terrine exemple', { name: 'Mina', species: 'chat', ageMonths: 48, allergies: [] });
  assert.equal(chat[0].attention, false);
});

test('« Voir plus de résultats » : page des bases ouvertes agrandie, plafonnée', async () => {
  const tailles = [];
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('greenpattes.json')) return new Response(JSON.stringify({ produits: [] }), { status: 200 });
    const m = u.match(/search\.pl.*page_size=(\d+)/);
    if (m) tailles.push(Number(m[1]));
    return new Response(JSON.stringify({ products: [], count: 0 }), { status: 200 });
  };
  const { rechercher, PAGES_MAX } = await import('../src/data/recherche.js');
  await rechercher('pate exemple');
  assert.ok(tailles.length && tailles.every((t) => t === 24));
  tailles.length = 0;
  await rechercher('pate exemple', null, 2);
  assert.ok(tailles.length && tailles.every((t) => t === 48));
  tailles.length = 0;
  await rechercher('pate exemple', null, 99);
  assert.ok(tailles.every((t) => t === 24 * PAGES_MAX));
});
