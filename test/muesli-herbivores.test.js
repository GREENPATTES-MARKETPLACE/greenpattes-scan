// Séance du 24/12/2026, 18 h 47 : fiches réelles de lapins, cobayes et rongeurs d'Open Pet Food Facts relues.
// - Science Selective « Balanced Guinea Pig Food » (0730582000524), granulés : pris pour un « mélange de type muesli »
//   à cause de « flocons de petits pois », et le texte affiché pour un cobaye parlait du lapin.
// - « tourteau d'extraction de tournesol » ou « huile de tournesol » suffisaient aussi à conclure au muesli.
// - Le chinchilla était pénalisé avec une étude sur le lapin : règle retirée, faute de source.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from '../src/scoring/engine.js';

const caramel = { name: 'Caramel', species: 'cobaye', ageMonths: 24 };
const pompon = { name: 'Pompon', species: 'lapin', ageMonths: 24 };
const gris = { name: 'Gris', species: 'chinchilla', ageMonths: 24 };
const muesliNote = (r) => r.criteria.flatMap((c) => c.notes).find((n) => /muesli/i.test(n.text));

const scienceSelective = { source: 'opff', name: 'Balanced Guinea Pig Food', brand: 'Science Selective', categoriesTags: ['en:guinea-pig-food'], ingredientsText: 'farine de luzerne, blé, blé fourrager, pellicules de soja, farine de soja, flocons de petits pois, graines de lin, huile de soja, prébiotiques (MOS), fenouil séché, pissenlit séché.', analysis: { protein: 14, fat: 4, fiber: 18, moisture: 10 } };
const granulesLapin = (ing) => ({ source: 'opff', name: 'Granulés pour lapin nain', categoriesTags: ['en:rabbit-food'], ingredientsText: ing, analysis: { protein: 14, fat: 3, fiber: 18, moisture: 10 } });

test('granulés avec « flocons de petits pois » : pas un mélange de type muesli', () => {
  assert.equal(muesliNote(analyze(scienceSelective, caramel)), undefined);
});

test('tournesol transformé (huile, tourteau, farine) : pas un muesli', () => {
  for (const ing of [
    'luzerne, son de blé, tourteau d\'extraction de tournesol, pulpe de betterave',
    'foin de fléole, luzerne, huile de tournesol',
    'luzerne, farine de graines de tournesol, son de blé',
  ]) assert.equal(muesliNote(analyze(granulesLapin(ing), pompon)), undefined, ing);
});

test('vrais mélanges toujours reconnus : graines, céréales floconnées, granulés mêlés à des céréales entières', () => {
  for (const ing of [
    'Granulés lapin (son de blé, écales d\'avoine, aliment de tourteau d\'extraction de tournesol, luzerne déshydratée), blé, maïs, avoine, orge fourragère, caroube, extrudés (maïs, luzerne), huile de colza.',
    'luzerne, graines de tournesol, maïs, carottes',
    'luzerne, flocons d\'avoine, flocons de maïs, carottes',
  ]) assert.ok(muesliNote(analyze(granulesLapin(ing), pompon)), ing);
});

test('cobaye : texte propre au cobaye, avec la revue vétérinaire, sans affirmer ce qui n\'a été mesuré que chez le lapin', () => {
  const r = analyze({ ...scienceSelective, ingredientsText: 'luzerne, graines de tournesol, maïs soufflé, flocons d\'avoine, vitamine C' }, caramel);
  const n = muesliNote(r);
  assert.ok(n);
  assert.match(n.text, /cobaye/);
  assert.match(n.text, /mesuré chez le lapin, pas encore chez le cobaye/);
  assert.equal(n.source.key, 'keeble2023');
  const ligne = r.pourAnimal.lignes.find((l) => /muesli/i.test(l.texte));
  assert.ok(ligne && !/^Mélange de type muesli : le lapin/.test(ligne.texte));
});

test('chinchilla : plus de pénalité appuyée sur une étude du lapin', () => {
  const r = analyze({ source: 'opff', name: 'Mélange pour chinchilla', ingredientsText: 'luzerne, graines de tournesol, maïs soufflé, flocons d\'avoine', analysis: { protein: 15, fat: 4, fiber: 16, moisture: 10 } }, gris);
  assert.equal(muesliNote(r), undefined);
});
