// Séance du 26/12, 21 h 47 : fruits à coque inconnus (friandises pour rongeurs et oiseaux), « lait de coco » présenté comme du lait d'animal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lireComposition } from '../src/scoring/composition.js';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

const ids = (texte, famille = 'friandises', espece = 'rongeur') =>
  Object.fromEntries(lireComposition({ ingredientsText: texte, name: 'x' }, famille, espece, rules).lignes.map((l) => [l.nom, l.reconnu ? l.id : null]));

test('fruits à coque reconnus en six langues', () => {
  const r = ids('noix (noisettes 0,5%), amandes, noix de cajou, pistaches, pignons de pin, noix de pécan, walnuts, hazelnuts, Haselnüsse, Walnusskerne, nocciole, mandorle, avellanas, nueces, hazelnoten');
  for (const [nom, id] of Object.entries(r)) assert.equal(id, 'fruit-coque', nom);
});

test('la noix de coco reste un fruit, les noix qui n\'en sont pas restent à part', () => {
  const r = ids('noix de coco, Kokosnuss, cocco, noix de muscade, noix de Saint-Jacques');
  assert.equal(r['noix de coco'], 'fruit');
  assert.equal(r.Kokosnuss, 'fruit');
  assert.equal(r.cocco, 'fruit');
  assert.notEqual(r['noix de muscade'], 'fruit-coque');
  assert.notEqual(r['noix de Saint-Jacques'], 'fruit-coque');
});

test('huile d\'amande : une huile, pas un fruit à coque', () => {
  assert.equal(ids('huile d\'amande douce', 'alimentation', 'chien')['huile d\'amande douce'], 'huile-vegetale');
});

test('lait de coco, de soja, d\'amande : jamais présenté comme du lait d\'animal', () => {
  const r = ids('lait de coco, lait de soja, lait d\'amande, lait d\'avoine, coconut milk, Kokosmilch, lait, lait écrémé en poudre', 'alimentation', 'chat');
  for (const n of ['lait de coco', 'lait de soja', 'lait d\'amande', 'lait d\'avoine', 'coconut milk', 'Kokosmilch']) assert.equal(r[n], 'lait-vegetal', n);
  assert.equal(r.lait, 'lait');
  assert.equal(r['lait écrémé en poudre'], 'lait');
});

test('Donut noisettes pour rongeurs : plus d\'ingrédient inconnu, alerte macadamia du chien gardée', () => {
  const donut = { source: 'opff', code: '3166780044553', name: 'Donut Noisettes', genericName: 'Aliment complémentaire pour rongeurs', categoriesTags: ['en:rodent-food'], ingredientsText: 'Céréales, oeufs et produits d\'oeufs, sucres, graines (sésame 0,5%), noix (noisettes 0,5%).' };
  const r = analyze(donut, { name: 'Noisette', species: 'rongeur', ageMonths: 12 });
  assert.ok(!r.pourAnimal.lignes.some((l) => /ne connaissons pas/.test(l.texte)));
  const chien = analyze({ source: 'opff', name: 'Biscuits pour chien', categoriesTags: ['en:dog-treats'], ingredientsText: 'Farine de blé, noix de macadamia, sucre' }, { name: 'Rex', species: 'chien', ageMonths: 36 });
  assert.ok(chien.alerts.some((a) => /macadamia/i.test(a.text || '')));
});

// Même séance : propylène glycol écrit dans une autre langue, catégories légales allemandes, espagnoles et tchèques
test('propylène glycol en espagnol, allemand, italien, néerlandais, portugais, polonais : alerte du chat', () => {
  for (const mot of ['propilenglicol', 'Propylenglykol', 'glicole propilenico', 'propyleenglycol', 'propilenoglicol', 'glikol propylenowy']) {
    const r = analyze({ source: 'opff', name: 'Snack', categoriesTags: ['en:cat-treats'], ingredientsText: `Cereales, carne, ${mot}, azúcares` }, { name: 'Mimi', species: 'chat', ageMonths: 60 });
    assert.ok(r.alerts.some((a) => /propylène glycol/.test(a.text || '')), mot);
    assert.ok(r.score <= 10, mot);
  }
});

test('« Fette und Öle », « Eiweissextrakte », « derivados vegetales », catégories tchèques : reconnues', () => {
  const r = ids('Fette und Öle, Pflanzliche Eiweissextrakte, derivados vegetales, oleje a tuky, zelenina', 'alimentation', 'chien');
  assert.deepEqual(Object.values(r).filter((x) => !x), []);
});
