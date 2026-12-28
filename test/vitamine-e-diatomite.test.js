// Séance du 28/12, 21 h 47 : relevé de 413 fiches parmi les plus scannées (surtout en France). La vitamine E écrite sous
// son nom chimique (« acétate d'alpha-tocophéryle totalement racémique ») était un ingrédient inconnu, ou lue comme
// un conservateur (« acétate de dl-alpha-tocophérol »). « Diatomite », « protéines de légumineuses » et « herbes et
// épices » étaient aussi des ingrédients inconnus (note limitée à 74/100).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (ingredientsText) => ({
  code: '0000000000000', name: 'Croquettes chien adulte', brand: 'Marque', categories: 'dog food',
  species: ['chien'], family: 'alimentation', ingredientsText, analysis: { protein: 26, fat: 15, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
});
const lire = (t) => analyze(produit(t), { species: 'chien', name: 'Rex' }).composition;

test('vitamine E sous son nom chimique : une vitamine, ni un conservateur ni un ingrédient inconnu', () => {
  for (const t of ["acétate d'alpha-tocophéryle totalement racémique", 'acétate de dl-alpha-tocophérol', 'dl-alpha-tocopheryl acetate', 'all-rac-alpha-tocopheryl acetate']) {
    const c = lire(`poulet (30 %), riz, vitamine A, ${t}`);
    assert.equal(c.lignes.some((l) => !l.reconnu), false, t);
    const ids = c.additifs.map((a) => a.id);
    assert.ok(ids.includes('vit-e'), t);
    assert.equal(ids.includes('tocopherols'), false, t);
  }
});

test('les tocophérols ajoutés pour conserver restent des conservateurs', () => {
  const ids = lire('poulet (30 %), riz, antioxydants : extraits riches en tocophérols').additifs.map((a) => a.id);
  assert.ok(ids.includes('tocopherols'));
  assert.equal(ids.includes('vit-e'), false);
});

test('terre de diatomées, protéines de légumineuses, herbes et épices : reconnues', () => {
  const c = lire('poulet (30 %), riz, protéines de légumineuses, herbes et épices, diatomite');
  assert.equal(c.lignes.some((l) => !l.reconnu), false);
  assert.ok(c.additifs.some((a) => a.id === 'diatomite' && a.source));
  // « protéines de légumineuses » ne dit pas de quelle plante il s'agit : une catégorie, pas un ingrédient précis
  assert.ok(c.lignes.find((l) => l.id === 'cat-protplantes')?.categorie);
});
