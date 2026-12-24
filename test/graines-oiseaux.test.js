// Séance du 24/12/2026, 9 h 47 : les graines des mélanges pour oiseaux (alpiste, niger, navette, chènevis, carthame,
// milo, dari) n'étaient pas reconnues. Un mélange pour canaris restait « En cours d'analyse », et la fiche réelle
// Gartenkrone « Streufutter » (Open Products Facts 4046806081955) disait « une partie des ingrédients n'a pas pu être lue ».
// Noms vérifiés dans le catalogue des matières premières (règlement (UE) 2017/1017, qui remplace l'annexe du 68/2013) :
// 1.3.1 Millet, 1.8.1 Sorgho [Milo], 2.10.1 Graines de niger, 2.14.1 Graines de colza, 2.15.1 Graines de carthame,
// 2.22.1 Graines de chanvre, 5.8.1 Graines d'alpiste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const coco = { name: 'Coco', species: 'oiseau', sexe: 'male', ageMonths: 24 };
const lignes = (txt) => analyze({ source: 'opff', name: 'Mélange', categoriesTags: ['en:bird-food'], ingredientsText: txt }, coco).composition.lignes;

test('graines des mélanges pour oiseaux reconnues, en français, en anglais et en allemand', () => {
  for (const txt of [
    'Alpiste, navette, millet, niger, chènevis, lin, carthame, dari, paddy, sorgho',
    'Canary seed, white millet, milo, safflower, niger seed, hemp seed, rapeseed, buckwheat, linseed',
    'Weizen, Sonnenblumenkerne, gelbe und weiße Hirse, Hafer, Erdnüsse, Milo, Gerste, Kanariensaat, Nigersaat, Hanfsaat, Distelsaat, Rübsen, Leinsaat',
  ]) {
    const inconnus = lignes(txt).filter((l) => !l.reconnu).map((l) => l.nom);
    assert.deepEqual(inconnus, [], txt);
  }
});

test('chaque graine est rangée au bon endroit', () => {
  const ids = Object.fromEntries(lignes('Alpiste, navette, niger, chènevis, carthame, milo, navets, huile de carthame, safflower oil').map((l) => [l.nom, l.id]));
  assert.equal(ids.Alpiste, 'alpiste');
  assert.equal(ids.navette, 'graines-ol'); // une graine de la famille du colza, pas un légume
  assert.equal(ids.navets, 'legume');
  assert.equal(ids.niger, 'graines-ol');
  assert.equal(ids['chènevis'], 'graines-ol');
  assert.equal(ids.carthame, 'graines-ol');
  assert.equal(ids.milo, 'cereale');
  assert.equal(ids['huile de carthame'], 'huile-vegetale');
  assert.equal(ids['safflower oil'], 'huile-vegetale');
});

test('« Aspergillus niger » (micro-organisme) n\'est pas pris pour la graine de niger', () => {
  const l = lignes('Maïs, Aspergillus niger').find((x) => /aspergillus/i.test(x.nom));
  assert.notEqual(l?.id, 'graines-ol');
});

test('mélange pour canaris : noté au lieu de « En cours d\'analyse », mêmes règles qu\'avant', () => {
  const r = analyze({ source: 'opff', name: 'Mélange pour canaris', categoriesTags: ['en:bird-food'], ingredientsText: 'Alpiste 50 %, navette, millet, niger, chènevis, lin', analysis: { protein: 15, fat: 9, fiber: 9, ash: 4, moisture: 12 } }, coco);
  assert.equal(r.status, 'scored');
  assert.equal(r.composition.partReconnue, 1);
  assert.equal(r.score, 74); // substances ajoutées non indiquées : limite habituelle
  assert.equal(r.plafond.cause, 'additifs');
});
