// Poids d'animal annoncé sur l'étiquette comparé au poids déclaré dans le profil (sans effet sur le score).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, poidsAnnonce } from '../src/scoring/engine.js';

test('poids annoncé : plages, plafonds et planchers lus ; contenance du sac ignorée', () => {
  assert.deepEqual(poidsAnnonce({ name: 'Medium Adult (11-25 kg)' }), { min: 11, max: 25, texte: 'de 11 à 25 kg' });
  assert.deepEqual(poidsAnnonce({ name: 'Croquettes chiens de 11 à 25 kg' }), { min: 11, max: 25, texte: 'de 11 à 25 kg' });
  assert.deepEqual(poidsAnnonce({ name: 'X-Small 1–4 kg' }), { min: 1, max: 4, texte: 'de 1 à 4 kg' });
  assert.equal(poidsAnnonce({ name: 'Mini adulte', description: 'Pour chiens jusqu\'à 10 kg' }).max, 10);
  assert.equal(poidsAnnonce({ name: 'Maxi Adult 25kg+' }).min, 25);
  assert.equal(poidsAnnonce({ name: 'Croquettes poulet sac de 12 kg' }), null);
  assert.equal(poidsAnnonce({ name: 'Pack 2 x 12 kg' }), null);
  assert.equal(poidsAnnonce({ name: 'Lot 15-200 kg' }), null); // pas un poids d'animal
});

const medium = { name: 'Medium Adult (11-25 kg)', categoriesTags: ['en:dog-food'], ingredientsText: 'Riz, poulet 20 %, maïs', analysis: { protein: 25, fat: 14 } };

test('poids hors de la plage annoncée → « à vérifier », score inchangé', () => {
  const sans = analyze(medium, null);
  const rex = analyze(medium, { name: 'Rex', species: 'chien', weightKg: 28 });
  assert.equal(rex.score, sans.score);
  const l = rex.compatibility.find((c) => /Étiquette/.test(c.text));
  assert.equal(l.type, 'verif');
  assert.equal(l.text, 'Étiquette : pour un animal de 11 à 25 kg ; Rex pèse 28 kg.');
});

test('poids dans la plage, dans la marge de 10 % ou non renseigné → rien', () => {
  for (const weightKg of [18, 26.5, 10.2, undefined]) {
    const r = analyze(medium, { name: 'Rex', species: 'chien', weightKg });
    assert.ok(!r.compatibility.some((c) => /Étiquette/.test(c.text)), String(weightKg));
  }
  // Chat qui regarde un aliment pour chien : déjà « Non adapté », pas de ligne de poids en plus
  const mina = analyze(medium, { name: 'Mina', species: 'chat', weightKg: 4 });
  assert.ok(!mina.compatibility.some((c) => /Étiquette/.test(c.text)));
});
