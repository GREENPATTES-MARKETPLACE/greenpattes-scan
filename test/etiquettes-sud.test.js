// Séance du 27/12, 18 h 47 : relevé de 826 fiches d'Espagne, du Portugal, d'Italie, du Brésil, du Mexique, d'Argentine,
// du Chili et de Colombie. Les vitamines, minéraux et acides aminés écrits en espagnol ou en portugais (« vitamina K3 »,
// « biotina », « cloreto de colina », « sulfato ferroso », « selenito de sodio ») restaient des ingrédients inconnus,
// comme les ingrédients courants (« gordura de frango », « farinha de vísceras de aves », « grasa de ave », « sal »).
// Les numéros E écrits avec un tiret (« E-200 ») n'étaient pas lus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import { numerosE } from '../src/scoring/texte.js';

const produit = (ingredientsText) => ({
  code: '0000000000000', name: 'Ração para cães adultos', brand: 'Marca', categories: 'dog food',
  species: ['chien'], family: 'alimentation', ingredientsText, analysis: { protein: 24, fat: 12, fibre: 3, ash: 7, moisture: 9 }, source: 'opff',
});
const lire = (t) => analyze(produit(t), { species: 'chien', name: 'Rex' }).composition;
const idDe = (t) => lire(`frango, ${t}`).lignes.find((l) => l.rang === 2)?.id || null;

test('vitamines, minéraux et acides aminés en espagnol et en portugais : rangés avec les substances ajoutées', () => {
  const c = lire('frango, arroz, vitamina K3, vitamina B12, biotina, ácido fólico, ácido pantotênico, tiamina, piridoxina, cloreto de colina, cloruro de colina, DL-metionina, L-lisina, sulfato ferroso, sulfato de cobre, iodato de cálcio, selenito de sodio, ácido propiônico, extrato de alecrim');
  assert.deepEqual(c.lignes.map((l) => l.id), ['viande', 'cereale']);
  const ids = c.additifs.map((a) => a.id);
  for (const id of ['vit-k', 'vit-b', 'choline', 'aa', 'fer', 'cuivre', 'iode', 'selenium', 'propionate', 'romarin-add']) assert.ok(ids.includes(id), id);
});

test('ingrédients courants en portugais, espagnol et italien : reconnus', () => {
  const attendus = {
    'gordura de frango': 'graisse-animale', 'sebo bovino': 'graisse-animale', 'grasa de ave': 'graisse-animale',
    'farinha de vísceras de aves': 'proteine-animale-seche', 'farinha de salmão': 'proteine-animale-seche', 'farinha de torresmo': 'cretons',
    'óleo de peixe': 'huile-poisson', 'aceite de pescado': 'huile-poisson', 'ovo em pó': 'oeuf', 'fígado de frango': 'abats',
    'hidrolisado de fígado de aves': 'hydrolysat-animal', 'polpa de beterraba': 'betterave', 'levedura de cerveja': 'levure',
    'milho integral moído': 'cereale', 'cevada': 'cereale', 'ervilhas': 'legumineuse', 'sal': 'sel', 'cloreto de sódio': 'sel',
    'cloreto de potássio': 'chlorure-potassium', 'fosfato bicálcico': 'phosphate-calcium', 'lignocelulose': 'cellulose',
    'bentonita': 'argile', 'lattuga': 'legume', 'hortelã': 'arome-plante', 'salmão': 'poisson',
  };
  for (const [t, id] of Object.entries(attendus)) assert.equal(idDe(t), id, t);
});

test('catégories d\'étiquetage en italien : nom français et catégorie', () => {
  const c = lire('Carni e derivati (7% di cui manzo 4%), Estratti di proteine vegetali, Pesci e sottoprodotti del pesci, grasso di origine animale');
  assert.deepEqual(c.lignes.map((l) => l.id), ['cat-viandes', 'cat-protveg', 'cat-poissons', 'cat-graisse-animale']);
});

test('« vitamina E (acétate de tocoferol) » est une vitamine, pas un conservateur', () => {
  const ids = lire('frango, arroz, vitamina E (acetato de dl-alfa-tocoferol)').additifs.map((a) => a.id);
  assert.ok(ids.includes('vit-e'));
  assert.ok(!ids.includes('tocopherols'));
});

test('numéros E avec un tiret (« E-200 ») lus, quantités de vitamine E écartées', () => {
  assert.deepEqual([...numerosE('conservantes: e-200, colorantes: e-133')], ['e200', 'e133']);
  assert.deepEqual([...numerosE('vitamina e-300 mg/kg')], []);
});

test('mots proches qui ne sont pas des ingrédients : « bajo », « alimenta », « sal » dans une phrase', () => {
  assert.equal(idDe('bajo en grasa'), null);
  assert.equal(idDe('salsa'), null);
});
