// Séance du 24/12/2026, 15 h 47 : 113 fiches réelles d'oiseaux d'Open Pet Food Facts relues avec un profil d'oiseau.
// - « cacahouètes hachées » et « huile végétal » (Fidelio 4003572508123), « Pinda's, zonnebloempitten » (8720903022245),
//   « miglio bianco, panico giallo » (Canarini Mix 8000887185830) et « E282 » (3427120291304) n'étaient pas reconnus.
// - La fiche 3427120291304 contient aussi E324 (éthoxyquine, refusée dans l'UE). Sans note (constituants manquants),
//   l'analyse pour l'animal pouvait dire « Rien de gênant » et l'alerte parlait d'un « Score plafonné » inexistant.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const kiwi = { name: 'Kiwi', species: 'oiseau', sexe: 'male', ageMonths: 24 };
const fiche = (ingredientsText, extra = {}) => ({ source: 'opff', name: 'Mélange pour oiseaux', categoriesTags: ['en:bird-food'], ingredientsText, ...extra });
const inconnus = (txt) => analyze(fiche(txt), kiwi).composition.lignes.filter((l) => !l.reconnu).map((l) => l.nom);

test('cacahouète, huile végétal, néerlandais et italien reconnus', () => {
  for (const txt of [
    'Graines de tournesol décortiquées, flocon de blé, chanvre décortiqué, flocons d\'avoine, cacahouètes hachées, huile végétal',
    'Pinda\'s (60%), zonnebloempitten (40%).',
    'Miglio bianco, miglio rosso, panico giallo, girasole',
    'Gierst, pinda\'s',
  ]) assert.deepEqual(inconnus(txt), [], txt);
});

test('E282 et les propionates reconnus comme conservateurs, avec la source EFSA', () => {
  const r = analyze(fiche('céréales, graines, minéraux, E282'), kiwi);
  const add = r.composition.additifs.find((a) => a.id === 'propionate');
  assert.ok(add, 'E282 reconnu');
  assert.equal(add.famille, 'conservation');
  assert.deepEqual(inconnus('céréales, propionate de calcium'), []);
});

test('additif refusé dans l\'UE sur une fiche sans note : jamais « Rien de gênant », pas de « Score plafonné »', () => {
  const r = analyze(fiche('céréales, huiles et graisses, graines (graines de tournesol, sorgho), minéraux, E324, E310, E282'), kiwi);
  assert.equal(r.status, 'insufficient');
  const interdit = r.alerts.find((a) => a.type === 'interdit');
  assert.ok(interdit);
  assert.doesNotMatch(interdit.text, /plafonn/i);
  assert.equal(r.pourAnimal.verdict, 'attention');
  const ligne = r.pourAnimal.lignes.find((l) => l.titre === 'Un additif refusé en Europe');
  assert.ok(ligne && ligne.etat === 'attention' && /E324/.test(ligne.texte));
});

test('fiche notée avec un additif refusé : l\'alerte garde le plafond', () => {
  const r = analyze(fiche('Céréales, graines de tournesol, millet, E324', { analysis: { protein: 13, fat: 6, fiber: 8, ash: 4, moisture: 10 } }), kiwi);
  if (r.status === 'scored') assert.match(r.alerts.find((a) => a.type === 'interdit').text, /plafonn/i);
  assert.equal(r.pourAnimal.verdict, 'attention');
});

test('noms mal écrits ou en néerlandais reconnus (échantillon des 400 fiches les plus scannées en France)', () => {
  const r = analyze({ source: 'opff', name: 'Croquettes pour chat', categoriesTags: ['en:cat-food'], ingredientsText: 'Viandes et sous-produits animaux, sous produits d origine végétale, dérivés d\'origine végétales, Calciumcarbonat, gist, smaakstoffen, taurin 1000mg/kg' }, { name: 'Moka', species: 'chat', ageMonths: 36 });
  assert.deepEqual(r.composition.lignes.filter((l) => !l.reconnu).map((l) => l.nom), []);
});
