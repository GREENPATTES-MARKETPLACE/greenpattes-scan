// Séance du 27/12, 21 h 47 : relevé de 290 fiches parmi les plus scannées en Suède, Norvège, Danemark et Finlande
// (Open Pet Food Facts). 189 lignes non reconnues sur 571 : les ingrédients en norvégien, suédois et danois
// (« kylling », « laks », « kyllinglever », « fiskemel », « bruddris », « gjær ») et les catégories
// (« oljor och fetter », « grönsaker », « ägg och äggprodukter ») n'étaient pas lus. « Varav 14 % lever »
// (« dont 14 % de foie ») était compté comme un ingrédient de plus. Le raisin et le chocolat écrits en norvégien,
// suédois ou danois ne donnaient pas d'alerte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (ingredientsText, species = ['chat']) => ({
  code: '0000000000000', name: 'Kattemat', brand: 'Merke', categories: 'cat food',
  species, family: 'alimentation', ingredientsText, analysis: { protein: 31, fat: 13, fibre: 2, ash: 7, moisture: 9 }, source: 'opff',
});
const lire = (t, sp = 'chat') => analyze(produit(t, [sp]), { species: sp, name: 'Mia' });
const idDe = (t) => lire(`kylling, ${t}`).composition.lignes.find((l) => l.rang === 2)?.id || null;

test('ingrédients courants en norvégien, suédois et danois : reconnus', () => {
  const attendus = {
    kyllingkjøtt: 'viande', kyckling: 'viande', kalkun: 'viande', 'nötkött': 'viande', fasan: 'viande', 'fjørfe': 'viande',
    kyllinglever: 'abats', 'tørket fjørfelever': 'abats', lever: 'abats', laks: 'poisson', lax: 'poisson', tunfisk: 'poisson', reke: 'poisson',
    fiskemel: 'proteine-animale-seche', 'tørket kylling og kalkun': 'proteine-animale-seche', 'bearbeidet animalsk protein': 'proteine-animale-seche',
    fiskeolje: 'huile-poisson', lakseolje: 'huile-poisson', svinefett: 'graisse-animale', 'animalsk fett': 'graisse-animale', fettgrever: 'cretons',
    bruddris: 'cereale', ris: 'cereale', hvete: 'cereale', bygg: 'cereale', havre: 'cereale', majs: 'cereale',
    erter: 'legumineuse', 'torkade ärtor': 'legumineuse', potetstivelse: 'amidon', 'tørket betemasse': 'betterave',
    'tørket ølgjær': 'levure', gjær: 'levure', 'tørket løk': 'legume', gulrot: 'legume', solsikkeolje: 'huile-vegetale', 'linfröolja': 'huile-vegetale',
    melkepulver: 'lait', 'äggpulver': 'oeuf', krydder: 'arome-plante', gurkemeie: 'arome-plante', aroma: 'arome', sukker: 'sucre',
    dekstrose: 'sucre', maltodekstrin: 'maltodextrine', natriumklorid: 'sel', kalsiumkarbonat: 'calcium', buljong: 'bouillon',
    'fruktooligosakkarider': 'fos', glukosamin: 'glucosamine', eple: 'fruit',
  };
  for (const [t, id] of Object.entries(attendus)) assert.equal(idDe(t), id, t);
});

test('catégories d\'étiquetage en suédois, norvégien et danois : catégories, pas des ingrédients nommés', () => {
  const c = lire('Kött och animaliska biprodukter, Oljor och fetter, Vegetabiliska biprodukter, Grönsaker, Ägg och äggprodukter, Örtkryddor, Mjölk och mejeriprodukter').composition;
  assert.deepEqual(c.lignes.map((l) => l.id), ['cat-viandes', 'cat-gras', 'cat-sousveg', 'cat-legumes', 'cat-oeufs', 'cat-herbes', 'cat-lait']);
  const n = lire('Kjøtt og animaliske biprodukter, fisk og fiskbiprodukter, spannmål, mineraler').composition;
  assert.deepEqual(n.lignes.map((l) => l.id), ['cat-viandes', 'cat-poissons', 'cat-cereales', 'cat-mineraux']);
});

test('« varav 14 % lever » précise l\'ingrédient d\'avant : pas un ingrédient de plus', () => {
  const c = lire('47 % kött och animaliska biprodukter, Varav 14 % lever, - Varav 5 % nöt (nötkött), Oljor och fetter').composition;
  assert.deepEqual(c.lignes.map((l) => l.id), ['cat-viandes', 'cat-gras']);
});

test('raisin et chocolat en norvégien, danois et suédois : alerte pour le chien', () => {
  for (const mot of ['rosiner', 'russin', 'sjokolade', 'chokolade', 'choklad']) {
    const r = lire(`kylling, ris, ${mot}`, 'chien');
    assert.ok((r.alerts || []).length > 0, mot);
  }
  assert.equal((lire('kylling, ris, gulrot', 'chien').alerts || []).length, 0, 'aucune alerte sans ces mots');
});

test('mots proches qui ne doivent rien déclencher', () => {
  assert.notEqual(idDe('ris de veau'), 'cereale', '« ris de veau » n\'est pas du riz');
  assert.notEqual(idDe('Ziegenmilch'), 'viande', 'le lait de chèvre n\'est pas de la viande');
  assert.equal(idDe('Ziege'), 'viande');
  assert.equal(idDe('Möhrchen'), 'legume');
  assert.equal(idDe('herbe aux chats'), 'arome-plante');
});
