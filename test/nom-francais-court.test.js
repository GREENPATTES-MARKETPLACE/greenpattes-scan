// Séance du 30/12, 15 h 47 : dans une liste écrite dans une autre langue, « Salt » et « Potassium chloride » restaient sans nom français.
// « Sel » est trop court pour la règle des mots de 4 lettres, et « potassium » est commun aux deux langues.
// Le relevé a aussi montré deux erreurs de reconnaissance : « Trichoderma longibrachiatum » lu comme du chia,
// « L-ascorbyl-2-polyphosphate » (vitamine C) lu comme un phosphate de calcium.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const produit = (ingredientsText, ingredientsLang) => ({
  code: '0000000000001', name: 'Dog food', brand: 'Marque', categories: 'dog food', species: 'chien', family: 'alimentation',
  ingredientsText, ingredientsLang, analysis: { protein: 25, fat: 14, fibre: 3, ash: 7, moisture: 10 }, source: 'opff',
});
const lignes = (t, lang = 'en') => analyze(produit(t, lang), null).composition.lignes;
const ligne = (t, nom, lang = 'en') => lignes(t, lang).find((l) => l.nom.toLowerCase() === nom.toLowerCase());

test('nom français court : « Salt (sel) », « Water (eau) », « Natriumchlorid (sel) »', () => {
  assert.equal(ligne('chicken, rice, salt', 'salt').nomFr, 'sel');
  assert.equal(ligne('water, chicken, rice', 'water').nomFr, 'eau');
  assert.equal(ligne('Huhn, Reis, Natriumchlorid', 'Natriumchlorid', 'de').nomFr, 'sel');
  // Liste française : rien
  assert.equal(ligne('poulet, riz, sel', 'sel', 'fr').nomFr, '');
});

test('un mot commun ne suffit plus quand le mot lu n\'est pas français', () => {
  assert.equal(ligne('chicken, rice, potassium chloride', 'potassium chloride').nomFr, 'chlorure de potassium');
  // Mot lu écrit en français dans une liste allemande : rien
  assert.equal(ligne('Huhn (30 %), Reis, huile de colza', 'huile de colza', 'de').nomFr, '');
  // Tous les mots du nom français déjà présents : rien
  assert.equal(ligne('chicken, rice, dicalcium phosphate', 'dicalcium phosphate').nomFr, '');
  assert.equal(ligne('chicken, rice, taurine', 'taurine')?.nomFr ?? '', '');
});

test('« Trichoderma longibrachiatum » n\'est pas du chia, la vraie graine de chia reste reconnue', () => {
  const t = 'chicken, rice, dried Trichoderma longibrachiatum fermentation extract, chia seeds';
  assert.equal(ligne(t, 'dried Trichoderma longibrachiatum fermentation extract').reconnu, false);
  assert.equal(ligne(t, 'chia seeds').id, 'lin');
  assert.equal(ligne('Huhn, Reis, Chiasamen', 'Chiasamen', 'de').id, 'lin');
});

test('« L-ascorbyl-2-polyphosphate » n\'est pas un phosphate de calcium', () => {
  const t = 'chicken, rice, chicken fat, L-ascorbyl-2-polyphosphate (source of vitamin C), dicalcium phosphate';
  assert.ok(lignes(t).every((l) => !/ascorbyl/i.test(l.nom) || l.id !== 'phosphate-calcium'));
  assert.equal(ligne(t, 'dicalcium phosphate').id, 'phosphate-calcium');
});
