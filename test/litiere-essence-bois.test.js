// Séance du 24/12/2026, 6 h 47 : litière « copeaux de bois » pour rongeurs notée 100/100 « Excellent » et « Rien de gênant »,
// alors que l'étiquette ne dit pas de quel bois il s'agit (le pin et le sapin sont déconseillés par précaution).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';
import rules from '../src/scoring/rules.js';
import { pointsFiche } from '../src/ecrans/fiche-points.js';

const noisette = { name: 'Noisette', species: 'rongeur', sexe: 'femelle', ageMonths: 12 };
const pompon = { name: 'Pompon', species: 'lapin', sexe: 'male', ageMonths: 12 };
const litiere = (ing, pour = 'rongeurs') => ({ source: 'opf', name: `Litière ${ing}`, categoriesTags: ['en:pet-litter'], ingredientsText: ing, description: `Litière pour ${pour}` });

test('copeaux de bois sans essence, pour un rongeur : jamais « Excellent », l\'analyse invite à vérifier', () => {
  // Fiche réelle Open Products Facts 3608143808537 (Carrefour) : « Litière à base de copeaux de bois »
  const r = analyze(litiere('Copeaux de bois'), noisette);
  assert.equal(r.score, rules.litter.plafondEssence);
  assert.equal(r.plafond.cause, 'essence');
  assert.equal(r.pourAnimal.verdict, 'verif');
  assert.ok(r.pourAnimal.lignes.some((l) => l.etat === 'verif' && /ne dit pas de quel bois/.test(l.texte)));
  assert.ok(!r.strengths.some((n) => /Rien dans notre liste/.test(n.text)));
  const v = pointsFiche(r).vigilances.find((p) => p.titre === 'Bois non précisé');
  assert.ok(v && /limitée à 74\/100/.test(v.court) && v.source);
});

test('même règle pour le lapin et pour la sciure', () => {
  assert.equal(analyze(litiere('Copeaux de bois', 'lapins'), pompon).score, 74);
  assert.equal(analyze(litiere('Sciure de bois'), noisette).score, 74);
});

test('bois nommé non résineux (hêtre, peuplier) : reconnu comme matière et noté', () => {
  for (const ing of ['Copeaux de hêtre', 'Copeaux de peuplier', 'Aspen shavings']) {
    const r = analyze(litiere(ing), noisette);
    assert.equal(r.status, 'scored', ing);
    assert.equal(r.score, 100, ing);
    assert.ok(!r.plafond, ing);
  }
});

test('épicéa : résineux sans source, on ne dit pas qu\'il convient', () => {
  const r = analyze(litiere('Copeaux d\'épicéa'), noisette);
  assert.equal(r.score, 74);
  assert.ok(r.pourAnimal.lignes.some((l) => l.etat === 'verif' && /épicéa/.test(l.texte) && /pas trouvé de source/.test(l.texte)));
});

test('« bois résineuxPouvoir absorbant » collé : le bois résineux est reconnu, pas « bois non précisé »', () => {
  // Fiche réelle Open Products Facts 3596710547340 (Auchan)
  const r = analyze({ source: 'opf', name: 'Litière végétale pour animaux familiers', categoriesTags: ['en:pet-litter'], ingredientsText: '88% bois résineuxPouvoir absorbant de la litière : 600%' }, noisette);
  const l = r.pourAnimal.lignes.find((x) => x.etat === 'verif');
  assert.ok(l && /Bois résineux/.test(l.texte) && !/ne dit pas de quel bois/.test(l.texte));
});

test('litière pour son espèce : les contre-indications sont aussi dites dans l\'analyse pour l\'animal', () => {
  const pin = analyze(litiere('Copeaux de pin'), noisette);
  assert.notEqual(pin.pourAnimal.verdict, 'ok');
  const blocs = analyze(litiere('Bentonite agglomérante', 'lapins'), pompon);
  assert.equal(blocs.pourAnimal.verdict, 'verif');
});

test('litière pour chat en bois sans essence : rien ne change pour le chat', () => {
  const r = analyze({ source: 'opf', name: 'Litière végétale chat', categoriesTags: ['en:pet-litter', 'en:cat-litter'], ingredientsText: 'Bois' }, { name: 'Moka', species: 'chat', ageMonths: 36 });
  assert.equal(r.score, 100);
  assert.ok(!r.plafond);
});
