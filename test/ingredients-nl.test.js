// Étiquettes en néerlandais : 25/12/2026, méthode 2.34.
// Relevé sur de vraies fiches des Pays-Bas et de Belgique (Open Pet Food Facts) : « erwten », « aardappel », « biergist »,
// « eipoeder », « tarwe »… restaient « non reconnus ». Des consignes de l'emballage (« koel en droog bewaren »,
// « volledig diervoeder voor volwassen katten ») et les constituants (« ruwe celstof », « vocht ») étaient pris pour des ingrédients.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';

const lignes = (texte) => analyze({ source: 'opff', name: 'Droogvoer', brand: 'X', species: 'chien', family: 'alimentation', ingredientsText: texte, analysis: { protein: 26, fat: 14, moisture: 9 } }, null).composition.lignes;
const id = (texte) => lignes(texte)[0].id;

const attendus = {
  'gedroogde aardappel': 'pomme-terre', 'aardappelzetmeel': 'amidon', 'zetmeel': 'amidon',
  'tarwe': 'cereale', 'haver': 'cereale',
  'erwten': 'legumineuse', 'sojameel': 'legumineuse', 'Sojamehl': 'legumineuse',
  'biergist': 'levure', 'eipoeder': 'oeuf',
  'gedroogde appels': 'fruit', 'kiwi': 'fruit',
  'wortelen': 'legume', 'gedroogde tomaat': 'legume',
  'eend': 'viande', 'honing': 'sucre',
  'leverhydrolysaat': 'hydrolysat-animal', 'tierisches Fett': 'graisse-animale',
  'groente': 'cat-legumes', 'producten van plantaardige oorsprong': 'cat-sousveg', 'melk en melkbijproducten': 'cat-lait',
  'crustacés': 'cat-mollusques', 'beurre de cacahuètes': 'graines-ol',
};

for (const [mot, attendu] of Object.entries(attendus)) {
  test(`« ${mot} » reconnu (${attendu})`, () => {
    assert.equal(id(`${mot}, rijst`), attendu);
  });
}

test('Une famille néerlandaise compte comme un nom vague', () => {
  assert.equal(lignes('groente, rijst')[0].categorie, true);
  assert.equal(lignes('melk en melkbijproducten, rijst')[0].categorie, true);
});

test('« wortel » dans un mot composé (cichoreiwortel) n\'est pas une carotte', () => {
  assert.notEqual(id('cichoreiwortel, rijst'), 'legume');
});

test('Consignes de l\'emballage et constituants néerlandais : jamais des ingrédients', () => {
  const l = lignes('Kip 30 %, rijst, erwten, volledig diervoeder voor volwassen katten, koel en droog bewaren, zorg altijd voor voldoende vers drinkwater, niet geschikt voor puppy\'s jonger dan 4 maanden, ruwe celstof, vocht, een kat van 4 kg heeft 3 kuipjes per dag nodig');
  assert.deepEqual(l.map((x) => x.id), ['viande', 'cereale', 'legumineuse']);
  assert.ok(l.every((x) => x.reconnu));
});

test('Les noms français ne changent pas', () => {
  assert.equal(id('pommes de terre, riz'), 'pomme-terre');
  assert.equal(id('mollusques et crustacés, riz'), 'cat-mollusques');
  assert.equal(id('crevettes, riz'), 'poisson');
  assert.equal(id('arachides, riz'), 'graines-ol');
  assert.equal(id('vitamines, riz'), 'cat-vitamines');
});

test('Méthode 2.34 dans l\'historique, une seule fois, et version à jour', () => {
  assert.equal(rules.changelog.filter((h) => h.version === '2.34-provisoire').length, 1);
  assert.equal(rules.version, '2.34-provisoire');
});
