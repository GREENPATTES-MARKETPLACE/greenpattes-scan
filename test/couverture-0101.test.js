// Couverture du 01/01/2027 : ingrédients bien réels que l'appli ne reconnaissait pas, relevés sur les produits des classements.
// Chacun limitait à tort la note à 74/100 (méthode 2.16). Source des textes : fiches Open Pet Food Facts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { norm } from '../src/scoring/texte.js';

const base = { source: 'opff', name: 'Croquettes pour chat', brand: 'X', species: 'chat', family: 'alimentation' };
const lire = (ingredientsText) => analyze({ ...base, ingredientsText }, null).composition;
const inconnus = (c) => (c?.lignes || []).filter((l) => !l.reconnu).map((l) => l.nom);
const ajouts = (c) => (c?.additifsAffiches || []).map((a) => a.nom);

test('césure invisible dans un mot (« miné\\u00ADrales ») : retirée à la lecture', () => {
  assert.equal(norm('miné\u00ADrales'), 'minerales');
  assert.equal(norm('pou\u200Blet'), 'poulet');
});

test('pâtée réelle avec « substances miné­rales » (césure) : plus limitée à 74/100', () => {
  // 3760325080220, William's, Pâtée pour chat au bœuf (Open Pet Food Facts)
  const p = { ...base, name: 'Pâtée pour Chat au Bœuf', brand: 'William\'s', categoriesTags: ['en:cat-food', 'en:wet-cat-food'],
    ingredientsText: 'Bœuf 65 % (cœurs de bœuf, viande de bœuf, foie de bœuf, poumons de bœuf), bouillon 33,8 %, substances miné\u00ADrales 1 %, huile de tournesol 0,2 %\r\nVitamines & Minéraux (par kg) : Vitamine D3 (3a671) 200 UI Zinc sous forme de sulfate de zinc monohydraté (3b605) 25 mg, Manganèse sous forme de sulfate manganeux monohydraté (3b503) 1,4 mg, Taurine (3a370) 1500 mg.',
    analysis: { protein: 10.6, fat: 9, fiber: 0.3, ash: 2.4, moisture: 75 } };
  const r = analyze(p, null);
  assert.deepEqual(inconnus(r.composition), []);
  assert.notEqual(r.plafond?.cause, 'inconnus');
  assert.ok(r.score > 74);
});

test('« Oméga 3 » et « Oméga 6 » (constituants analytiques) ne sont pas des noms commerciaux', () => {
  const c = lire('Poulet 40 %, riz. Additifs nutritionnels : vitamine A 1000 UI, sulfate de zinc 50 mg, Oméga 3 1,2 %, Oméga 6 3 %, Omega 31,56%');
  assert.deepEqual(c.additifsCommerciaux, []);
  // Un vrai nom commercial reste signalé
  assert.deepEqual(lire('Poulet 40 %, riz. Additifs technologiques : Aubygel TPF 43').additifsCommerciaux, ['Aubygel TPF 43']);
});

test('titre de rubrique « OLIGO-ÉLÉMENTS » et « potassium » seul : reconnus', () => {
  const c = lire('Poulet 40 %, riz, minéraux, potassium, VITAMINES, Vitamine A 1000 UI, OLIGO-ÉLÉMENTS, Zinc (sulfate de zinc) 50 mg');
  assert.deepEqual(inconnus(c), []);
  assert.equal(c.lignes.find((l) => l.nom === 'potassium')?.groupe, 'mineral');
});

test('« glycine » dans la recette : un acide aminé', () => {
  const c = lire('Dinde 56 %, bouillon 35 %, glycine 2 %, substances minérales, taurine');
  assert.deepEqual(inconnus(c), []);
  assert.ok(ajouts(c).includes('Acides aminés'));
});

test('glycine ou acides aminés d\'un chélate : un oligo-élément, pas un acide aminé ajouté', () => {
  for (const t of [
    'Poulet 60 %, riz. Additifs nutritionnels : chélate de zinc de l\'hydrate de glycine (3b606) 50 mg, chélate de cuivre de glycine hydraté 5 mg',
    'Poulet 60 %, riz. Additifs nutritionnels : Chélate de fer (II) de glycine hydraté 40 mg',
    'Poulet 60 %, riz. Additifs nutritionnels : chélate de zinc et d\'acides aminés hydraté 50 mg, chélate de manganèse d\'acides aminés hydraté 5 mg',
  ]) {
    const a = ajouts(lire(t));
    assert.ok(!a.includes('Acides aminés'), t);
    assert.ok(a.some((n) => /Minéraux/.test(n)), t);
  }
  // Un vrai acide aminé cité à côté reste compté
  assert.ok(ajouts(lire('Poulet 60 %, riz. Additifs nutritionnels : DL-méthionine 2000 mg, chélate de zinc de glycine hydraté 50 mg')).includes('Acides aminés'));
});

test('« lard » en tête de ligne : une graisse animale (et du porc pour les allergies)', () => {
  const c = lire('saumon 20 %, riz complet 11 %, lard (stabilisé avec des tocophérols naturels), pulpe de betterave, substances minérales');
  assert.deepEqual(inconnus(c), []);
  assert.equal(c.lignes.find((l) => l.nom === 'lard')?.groupe, 'gras');
  const r = analyze({ ...base, ingredientsText: 'saumon 20 %, riz, lard, substances minérales' }, { species: 'chat', allergies: ['porc'] });
  assert.ok(JSON.stringify(r.compatibility || r.pourAnimal || {}).match(/porc/i));
});
