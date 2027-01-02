// 02/01/2027 : un désodorisant pour litière était présenté comme une litière (« Litière parfumée ») et comparé à des
// litières dans « Alternatives mieux notées ». Mêmes règles qu'une litière, mais il n'est comparé qu'à ses pareils.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { construireClassement, CATEGORIES } from '../src/data/recherche.js';

const deo = { source: 'opff', code: '3270190696711', name: 'DEODO Désodorisant pour litière', brand: 'Carrefour', categories: 'Animals pet supplies, Pet litter', categoriesTags: ['en:pet-litter'], ingredientsText: 'Sepiolite fine, parfum chèvrefeuille.' };
const litiere = { source: 'opf', code: '3596710478675', name: 'Litière végétale pour animaux familiers', brand: 'Auchan', categories: 'Pet litter', categoriesTags: ['en:pet-litter'], ingredientsText: 'Maïs' };
const litiereDeo = { ...litiere, code: '3000000000017', name: 'Litière agglomérante désodorisante pour chat' };

test('désodorisant pour litière : mêmes règles, mais dit « Produit parfumé »', () => {
  const r = analyze(deo, null);
  assert.equal(r.family, 'litieres');
  assert.equal(r.additifLitiere, true);
  assert.ok(JSON.stringify(r).includes('Produit parfumé'));
  assert.ok(!JSON.stringify(r).includes('Litière parfumée'));
});

test('une litière « désodorisante » reste une litière', () => {
  const r = analyze(litiereDeo, null);
  assert.equal(r.family, 'litieres');
  assert.equal(r.additifLitiere, false);
});

test('le désodorisant sort du classement des litières', () => {
  const cat = CATEGORIES.find((c) => c.id === 'chat-litieres');
  const liste = construireClassement(cat, [deo, litiere], []);
  assert.deepEqual(liste.map(({ p }) => p.code), ['3596710478675']);
});

test('page Méthode : la date affichée est celle de la version en cours', async () => {
  const { changelog } = await import('../src/scoring/versions.js');
  const rules = (await import('../src/scoring/rules.js')).default;
  const v = changelog.find((c) => c.version === rules.version);
  assert.ok(v, 'la version en cours est dans l\'historique');
  assert.equal(v.date, rules.date);
});
