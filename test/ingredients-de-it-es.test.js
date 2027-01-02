// Ingrédients en allemand, italien et espagnol : 25/12/2026, méthode 2.33.
// Relevé sur 470 fiches réelles d'Allemagne, d'Italie et d'Espagne (Open Pet Food Facts) : « Kartoffeln », « Bierhefe »,
// « Rübentrockenschnitzel », « lieviti », « fegato »… restaient « non reconnus ». « Olio di girasole » était pris pour du poisson
// (« sole »), « Hefehydrolysat » et « idrolizzato di lievito » pour des protéines animales.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { changelog } from '../src/scoring/versions.js';

const lignes = (texte, especes = 'chien') => analyze({ source: 'opff', name: 'Trockenfutter', brand: 'X', species: especes, family: 'alimentation', ingredientsText: texte, analysis: { protein: 26, fat: 14, moisture: 9 } }, null).composition.lignes;
const id = (texte) => lignes(texte)[0].id;

const attendus = {
  'Kartoffeln': 'pomme-terre', 'Süßkartoffel': 'pomme-terre', 'patate': 'pomme-terre', 'patata dulce': 'pomme-terre',
  'Bierhefe getrocknet': 'levure', 'lieviti': 'levure', 'Hefehydrolysat': 'levure', 'idrolizzato di lievito': 'levure', 'pared celular hidrolizada de levaduras': 'levure',
  'Rübentrockenschnitzel': 'betterave', 'pulpa de remolacha': 'betterave',
  'Brühe': 'bouillon', 'brodo di trota': 'bouillon',
  'Leber': 'abats', 'Putenherzen': 'abats', 'Pansen': 'abats', 'fegato di pollo': 'abats', 'cuore di manzo': 'abats', 'hígado': 'abats',
  'Tierfett': 'cat-graisse-animale', 'grasso di pollo': 'graisse-animale', 'grasa animal': 'cat-graisse-animale',
  'olio di girasole': 'huile-vegetale', 'Kokosnussöl': 'huile-vegetale', 'aceite de girasol': 'huile-vegetale',
  'semi di lino': 'lin', 'linaza': 'lin',
  'Kartoffelstärke': 'amidon', 'amido di mais': 'amidon', 'almidón de guisante': 'amidon',
  'Kartoffeleiweiß': 'proteine-vegetale', 'proteina di piselli': 'proteine-vegetale',
  'proteina di pollame disidratata': 'proteine-animale-seche', 'Geflügelprotein getrocknet': 'proteine-animale-seche', 'harina de pescado': 'proteine-animale-seche',
  'hydrolisiertes Tierprotein': 'hydrolysat-animal',
  'Maiskleberfutter': 'gluten', 'glutine di mais': 'gluten',
  'Kaninchen': 'viande', 'maiale': 'viande', 'anatra': 'viande', 'Frischhuhn': 'viande',
  'tonnetto': 'poisson', 'Merluzzo': 'poisson',
  'Volleipulver': 'oeuf', 'uova': 'oeuf', 'huevo en polvo': 'oeuf',
  'lignocellulosa': 'cellulose', 'Lignozellulose': 'cellulose',
  'getrocknete Algen': 'algues', 'algas': 'algues',
  'Kaliumchlorid': 'chlorure-potassium', 'carbonato di calcio': 'calcium',
  'Katzenminze': 'arome-plante', 'Brennnessel': 'arome-plante', 'erba gatta': 'arome-plante',
  'zanahoria': 'legume', 'spinaci': 'legume', 'Kürbis': 'legume', 'Holunderbeeren': 'fruit', 'mela disidratata': 'fruit',
  'Ortaggi': 'cat-legumes', 'Kräuter': 'cat-herbes', 'Bäckereierzeugnisse': 'cat-boulangerie', 'uova e prodotti a base di uova': 'cat-oeufs',
  'Trinkwasser': 'eau', 'agua': 'eau',
};

for (const [mot, attendu] of Object.entries(attendus)) {
  test(`« ${mot} » reconnu (${attendu})`, () => {
    assert.equal(id(`${mot}, Reis`), attendu);
  });
}

test('Les noms français ne changent pas', () => {
  assert.equal(id('pommes de terre, riz'), 'pomme-terre');
  assert.equal(id('levure de bière, riz'), 'levure');
  assert.equal(id('foie de poulet, riz'), 'abats');
  assert.equal(id('huile de tournesol, riz'), 'huile-vegetale');
  assert.equal(id('sole, riz'), 'poisson');
});

test('« Konservierungsmittel » seul : famille de substances, sans nom précis', () => {
  const r = analyze({ source: 'opff', name: 'Trockenfutter für Hunde', brand: 'X', species: 'chien', family: 'alimentation', ingredientsText: 'Huhn 30 %, Reis, Kartoffeln, Konservierungsmittel', analysis: { protein: 26, fat: 14, moisture: 9 } }, null);
  assert.ok(r.composition.additifs.some((a) => a.id === 'conservateurs'));
});

test('Méthode 2.33 dans l\'historique, une seule fois', () => {
  assert.equal(changelog.filter((h) => h.version === '2.33-provisoire').length, 1);
});

const additifs = (texte) => analyze({ source: 'opff', name: 'Pâtée pour chat', brand: 'X', species: 'chat', family: 'alimentation', ingredientsText: texte, analysis: { protein: 9, fat: 5, moisture: 80 } }, null);
const critere = (r) => r.criteria.find((c) => c.id === 'additifs');

for (const fam of ['Thickeners', 'Gelling Agents', 'addensanti e gelificanti', 'épaississants', 'Geliermittel']) {
  test(`« ${fam} » : famille de substances, pas un ingrédient inconnu`, () => {
    const r = additifs(`Poulet 40 %, eau, riz, ${fam}`);
    assert.ok(r.composition.additifs.some((a) => a.id === 'epaississants'));
    assert.ok(!r.composition.lignes.some((l) => !l.reconnu));
    assert.equal(critere(r).evalue, false);
  });
}

test('Famille citée avec une substance nommée : le critère reste noté', () => {
  const r = additifs('Poulet 40 %, eau, riz, gélifiants, gomme de guar');
  assert.notEqual(critere(r).evalue, false);
});
