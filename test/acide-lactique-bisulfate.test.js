// Séance du 28/12, 9 h 47 : relevé de 700 fiches parmi les plus scannées au Canada, aux États-Unis, au Mexique et en
// Argentine (Open Pet Food Facts). « Sodium bisulfate », « bisulfate de sodium », « bisulfato de sodio » et « lactic acid »
// revenaient souvent et étaient comptés comme des ingrédients inconnus (note limitée à 74/100, rien d'expliqué).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (ingredientsText) => ({
  code: '0000000000000', name: 'Dry dog food', brand: 'Marque', categories: 'dog food',
  species: ['chien'], family: 'alimentation', ingredientsText, analysis: { protein: 26, fat: 15, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
});
const lire = (t) => analyze(produit(t), { species: 'chien', name: 'Rex' }).composition;

test('acide lactique et bisulfate de sodium : additifs reconnus, plus des ingrédients inconnus', () => {
  for (const t of ['lactic acid', 'acide lactique', 'Milchsäure', 'sodium bisulfate', 'sodium bisulphate', 'bisulfate de sodium', 'bisulfato de sodio']) {
    const c = lire(`chicken, rice, ${t}, salt`);
    assert.equal(c.lignes.some((l) => !l.reconnu), false, t);
    const ids = c.additifs.map((a) => a.id);
    assert.ok(ids.includes('lactique') || ids.includes('bisulfate'), t);
  }
});

test('faux amis : bactéries lactiques et métabisulfite ne sont pas ces additifs', () => {
  const ids = lire('chicken, rice, dried lactic acid bacteria fermentation product, sodium metabisulfite').additifs.map((a) => a.id);
  assert.equal(ids.includes('lactique'), false);
  assert.equal(ids.includes('bisulfate'), false);
});
