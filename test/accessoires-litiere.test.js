// 02/01/2027 : un bac à litière (« Cat Litter Pan », catégorie « Cat Litter Boxes ») et des sacs pour bac à litière étaient
// présentés comme des litières (« En cours d'analyse », matière manquante) et pouvaient entrer dans le classement des litières.
// Ce sont des accessoires. Une litière dont le nom parle aussi du bac reste une litière.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { construireClassement, CATEGORIES } from '../src/data/recherche.js';

const bac = { source: 'opf', code: '0079441004007', name: 'Cat Litter Pan', brand: '', categories: 'Cat Litter Boxes', categoriesTags: ['en:cat-litter-boxes'] };
const sacs = { source: 'opf', code: '3250391428946', name: '10 sachet bac à litière', brand: '', categories: 'Litière pour animaux', categoriesTags: ['en:pet-litter'] };
const litiere = { source: 'opf', code: '3596710478675', name: 'Litière végétale pour animaux familiers', brand: 'Auchan', categories: 'Pet litter', categoriesTags: ['en:pet-litter'], ingredientsText: 'Maïs' };

test('bac à litière et sacs pour bac : des accessoires, pas des litières', () => {
  for (const p of [bac, sacs]) {
    const r = analyze(structuredClone(p), null);
    assert.equal(r.family, 'jouets', p.name);
    assert.ok(!(r.missing || []).includes('material'), p.name);
  }
});

test('une litière dont le nom parle du bac reste une litière', () => {
  const r = analyze({ ...litiere, name: 'Litière agglomérante pour bac à litière' }, null);
  assert.equal(r.family, 'litieres');
  assert.equal(r.score, analyze(structuredClone(litiere), null).score);
});

test('la marque ne compte pas : un bac vendu par « World\'s Best Cat Litter » reste un accessoire', () => {
  const r = analyze({ ...bac, brand: "World's Best Cat Litter" }, null);
  assert.equal(r.family, 'jouets');
});

test('le bac à litière n\'entre pas dans le classement des litières', () => {
  const cat = CATEGORIES.find((c) => c.id === 'chat-litieres');
  const liste = construireClassement(cat, [bac, litiere], []);
  assert.ok(!liste.some(({ p }) => p.code === bac.code));
});
